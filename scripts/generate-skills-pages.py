#!/usr/bin/env python3
"""Deterministic static generator for stackpile.dev/skills (60 DE agent skills).

Stdlib only. Zero Functions: emits plain static files meant to be served by
Cloudflare Pages static hosting with /skills and /skills/* excluded from
Functions in _routes.json (see plans/INTEGRATION-PLAN.md sections 1-3, 6-8).

Usage:
  generate-skills-pages.py --skills-dir skills \
      --mapping-json launch/prep/mapping-reconciled.json \
      --out-dir launch/prep/generated-preview \
      [--mapping-csv plans/catalog-mapping.csv] \
      [--verified-slugs plans/verified-tool-slugs.txt] \
      [--expected-count 60]

Mapping input: --mapping-json may point at a JSON file (list, {"skills": [...]},
or {name: {...}}) or at a .csv with catalog-mapping.csv columns. If the JSON
file does not exist yet, the generator falls back to --mapping-csv (default:
plans/catalog-mapping.csv relative to the skills dir's parent, then CWD).
A related-tool link is emitted ONLY for a slug whose status starts with "verified"
(slug_status / related_tool_status, or verified: true); if
--verified-slugs is given, the slug must also be in that list. Unverified or
status-less slugs render no tool link. Nothing is guessed.

Output (under --out-dir):
  skills/index.html              catalog, search + category filter (inline JS)
  skills/<name>/index.html  xN   full SKILL.md rendered to HTML
  assets/skills.css, assets/skills.js
  sitemap-skills.xml             N+1 URLs, canonical no-trailing-slash form
  llms-skills.txt                llms.txt section text

Deterministic: sorted inputs, no wall-clock timestamps (sitemap lastmod comes
from SKILL.md frontmatter `updated` when present). Same input -> same bytes.
Fails loud (exit 1) on name/folder mismatch, duplicate names, missing or
>1024-char descriptions, unexpected skill count, or broken internal links.
"""
import argparse
import csv
import html
import json
import re
import sys
from pathlib import Path

SITE = "https://stackpile.dev"
REPO = "sainath-reddiee/data-engineering-skills"
# Bump on any skills.css/skills.js change: assets serve max-age=86400 SWR,
# unversioned refs leave phones on stale CSS for 24h (27 Dec 2026 incident).
ASSET_VERSION = "20261227d"
GITHUB_BLOB = f"https://github.com/{REPO}/blob/main/skills"
NAME_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")
SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]*$")

# --------------------------------------------------------------------------
# Minimal safe Markdown -> HTML.
# HTML is escaped first; only the constructs below become markup. Raw HTML in
# a SKILL.md (mostly <placeholder> tokens) therefore renders as visible text.
# Supported: ATX headings, paragraphs, ordered/unordered/nested lists (incl.
# fenced code and sub-lists inside items, task-list checkboxes), tables,
# fenced code, blockquotes, hr, inline code, bold, italic (* and _), strike,
# links (http/https/mailto/absolute-path/fragment only), autolinks.
# Not supported (rendered as literal text): images, footnotes, setext
# headings, reference links, raw HTML, HTML entities pass through escaped.
# --------------------------------------------------------------------------

def esc(s):
    return html.escape(s, quote=True)


def _inline(text):
    """Inline formatting on raw (unescaped) text; escapes HTML first."""
    stash = []

    def keep(rendered):
        stash.append(rendered)
        return f"\x00{len(stash) - 1}\x00"

    # Code spans first: content is literal.
    text = re.sub(r"`([^`]+)`", lambda m: keep(f"<code>{esc(m.group(1))}</code>"), text)
    # Autolinks <https://...> before escaping eats the brackets.
    text = re.sub(r"<(https?://[^>\s]+)>",
                  lambda m: keep(f'<a href="{esc(m.group(1))}" rel="noopener">{esc(m.group(1))}</a>'),
                  text)
    text = esc(text)

    def link(m):
        label, url = m.group(1), m.group(2).strip()
        if not re.match(r"^(https?://|mailto:|/|#)", url) or '"' in url:
            return m.group(0)
        ext = ' rel="noopener"' if url.startswith("http") else ""
        return keep(f'<a href="{url}"{ext}>{label}</a>')

    text = re.sub(r"\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)", link, text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"__([^_]+)__", r"<strong>\1</strong>", text)
    text = re.sub(r"~~([^~]+)~~", r"<del>\1</del>", text)
    text = re.sub(r"(?<!\*)\*([^*\n]+)\*(?!\*)", r"<em>\1</em>", text)
    # _italic_ only at word boundaries so snake_case_names stay literal.
    text = re.sub(r"(?<![\w])_([^_\n]+)_(?![\w])", r"<em>\1</em>", text)
    return re.sub(r"\x00(\d+)\x00", lambda m: stash[int(m.group(1))], text)


FENCE_RE = re.compile(r"^(\s*)```([\w+-]*)\s*$")
HEADING_RE = re.compile(r"^(#{1,6})\s+(.*?)\s*#*\s*$")
HR_RE = re.compile(r"^\s{0,3}([-*_])(\s*\1){2,}\s*$")
UL_RE = re.compile(r"^(\s*)[-*+]\s+(.*)$")
OL_RE = re.compile(r"^(\s*)(\d{1,3})[.)]\s+(.*)$")
QUOTE_RE = re.compile(r"^\s{0,3}>\s?(.*)$")
TABLE_SEP_RE = re.compile(r"^\s*\|?[\s:|-]+\|?\s*$")


def _is_table_start(lines, i):
    return (i + 1 < len(lines) and "|" in lines[i]
            and TABLE_SEP_RE.match(lines[i + 1]) and "-" in lines[i + 1]
            and lines[i + 1].count("|") >= 1)


def _split_row(line):
    line = line.strip()
    if line.startswith("|"):
        line = line[1:]
    if line.endswith("|") and not line.endswith("\\|"):
        line = line[:-1]
    return [c.strip().replace("\\|", "|") for c in line.split("|")]


def _render_table(lines, i):
    header = _split_row(lines[i])
    aligns = []
    for cell in _split_row(lines[i + 1]):
        aligns.append("center" if cell.startswith(":") and cell.endswith(":")
                      else "right" if cell.endswith(":") else "left")
    i += 2
    rows = []
    while i < len(lines) and lines[i].strip() and "|" in lines[i]:
        rows.append(_split_row(lines[i]))
        i += 1
    def cells(tag, vals):
        out = []
        for n, v in enumerate(vals):
            a = aligns[n] if n < len(aligns) else "left"
            style = f' style="text-align:{a}"' if a != "left" else ""
            out.append(f"<{tag}{style}>{_inline(v)}</{tag}>")
        return "".join(out)
    body = "".join(f"<tr>{cells('td', r)}</tr>" for r in rows)
    return (f'<div class="table-wrap"><table><thead><tr>{cells("th", header)}</tr>'
            f"</thead><tbody>{body}</tbody></table></div>"), i


def _list_match(line):
    m = UL_RE.match(line)
    if m:
        return ("ul", len(m.group(1)), None, m.group(2))
    m = OL_RE.match(line)
    if m:
        return ("ol", len(m.group(1)), int(m.group(2)), m.group(3))
    return None


def _render_list(lines, i):
    """Render one list block. Items may contain sub-lists, continuation
    paragraphs and fenced code (the SKILL.md workflow shape: numbered step,
    blank line, ``` fence at column 0, next step)."""
    kind, base_indent, start, _ = _list_match(lines[i])
    items = []          # each: list of raw content lines (dedented)
    cur = None
    while i < len(lines):
        line = lines[i]
        m = _list_match(line)
        if m and m[1] == base_indent and m[0] == kind:
            cur = [m[3]]
            items.append(cur)
            i += 1
            continue
        if cur is None:
            break
        if not line.strip():
            # Blank: part of the item only if what follows still belongs to it.
            j = i + 1
            while j < len(lines) and not lines[j].strip():
                j += 1
            if j >= len(lines):
                i = j
                break
            nxt, nm = lines[j], _list_match(lines[j])
            if (nm and nm[1] == base_indent and nm[0] == kind) or FENCE_RE.match(nxt) \
                    or (nm and nm[1] > base_indent) or (len(nxt) - len(nxt.lstrip()) > base_indent):
                cur.append("")
                i += 1
                continue
            break
        if FENCE_RE.match(line):
            # Fenced code belongs to the current item even at column 0.
            cur.append(line)
            i += 1
            while i < len(lines):
                cur.append(lines[i])
                closed = FENCE_RE.match(lines[i]) and lines[i].strip() == "```"
                i += 1
                if closed:
                    break
            continue
        indent = len(line) - len(line.lstrip())
        if indent > base_indent:
            cur.append(line[base_indent + 2:] if len(line) > base_indent + 2 else line.lstrip())
            i += 1
            continue
        break
    rendered = []
    for item_lines in items:
        first, rest = item_lines[0], item_lines[1:]
        task = re.match(r"^\[([ xX])\]\s+(.*)$", first)
        prefix = ""
        if task:
            prefix = "☑ " if task.group(1).lower() == "x" else "☐ "
            first = task.group(2)
        inner = prefix + _inline(first)
        rest_html = render_markdown("\n".join(rest).strip("\n")) if any(l.strip() for l in rest) else ""
        rendered.append(f"<li>{inner}{rest_html}</li>")
    start_attr = f' start="{start}"' if kind == "ol" and start not in (None, 1) else ""
    return f"<{kind}{start_attr}>" + "".join(rendered) + f"</{kind}>", i


def render_markdown(md):
    lines = md.replace("\r\n", "\n").split("\n")
    out, i, n = [], 0, len(lines)
    while i < n:
        line = lines[i]
        if not line.strip():
            i += 1
            continue
        fence = FENCE_RE.match(line)
        if fence:
            lang = fence.group(2)
            i += 1
            buf = []
            while i < n and lines[i].strip() != "```":
                buf.append(lines[i])
                i += 1
            i += 1  # closing fence (or EOF)
            cls = f' class="language-{esc(lang)}"' if lang else ""
            out.append(f"<pre><code{cls}>{esc(chr(10).join(buf))}</code></pre>")
            continue
        heading = HEADING_RE.match(line)
        if heading:
            level = len(heading.group(1))
            out.append(f"<h{level}>{_inline(heading.group(2))}</h{level}>")
            i += 1
            continue
        if HR_RE.match(line):
            out.append("<hr>")
            i += 1
            continue
        if QUOTE_RE.match(line):
            buf = []
            while i < n and QUOTE_RE.match(lines[i]):
                buf.append(QUOTE_RE.match(lines[i]).group(1))
                i += 1
            out.append(f"<blockquote>{render_markdown(chr(10).join(buf))}</blockquote>")
            continue
        if _is_table_start(lines, i):
            table, i = _render_table(lines, i)
            out.append(table)
            continue
        if _list_match(line):
            lst, i = _render_list(lines, i)
            out.append(lst)
            continue
        buf = [line.strip()]
        i += 1
        while i < n and lines[i].strip() and not FENCE_RE.match(lines[i]) \
                and not HEADING_RE.match(lines[i]) and not HR_RE.match(lines[i]) \
                and not QUOTE_RE.match(lines[i]) and not _list_match(lines[i]) \
                and not _is_table_start(lines, i):
            buf.append(lines[i].strip())
            i += 1
        out.append(f"<p>{_inline(' '.join(buf))}</p>")
    return "\n".join(out)


# --------------------------------------------------------------------------
# Frontmatter (tiny YAML subset: key: value, one nested level under metadata:)
# --------------------------------------------------------------------------

def parse_skill(path):
    raw = path.read_text(encoding="utf-8")
    if not raw.startswith("---\n"):
        raise ValueError(f"{path}: missing frontmatter")
    end = raw.find("\n---", 4)
    if end < 0:
        raise ValueError(f"{path}: unterminated frontmatter")
    fm, parent = {}, None
    for line in raw[4:end].splitlines():
        if not line.strip():
            continue
        indented = line[:1] in " \t"
        m = re.match(r"^\s*([\w-]+):\s*(.*)$", line)
        if not m:
            continue
        key, val = m.group(1), m.group(2).strip().strip('"').strip("'")
        if indented and parent:
            fm.setdefault(parent, {})[key] = val
        elif val == "":
            parent = key
            fm[key] = {}
        else:
            parent = None
            fm[key] = val
    body = raw[end + 4:].lstrip("\n")
    return raw, fm, body


def fm_get(fm, key):
    if isinstance(fm.get(key), str) and fm[key]:
        return fm[key]
    meta = fm.get("metadata")
    if isinstance(meta, dict) and isinstance(meta.get(key), str):
        return meta[key]
    return ""


# --------------------------------------------------------------------------
# Mapping (reconciled JSON preferred; catalog-mapping.csv fallback)
# --------------------------------------------------------------------------

def _norm_row(row):
    name = row.get("skill_name") or row.get("name") or row.get("skill") or ""
    slug = (row.get("stackpile_tool_slug") or row.get("related_tool")
            or row.get("tool_slug") or row.get("tool") or "")
    status = (row.get("slug_status") or row.get("related_tool_status")
              or row.get("status") or "")
    # Reconciled mapping statuses: verified / verified-conflict-resolved /
    # verified-alternative-proposed all carry a slug checked against the
    # verified list; null-* rows carry no slug and never link.
    verified = status.startswith("verified") or row.get("verified") is True
    guide = (row.get("related_guide_url") or "").strip()
    if not guide.startswith("https://dataengineerhub.blog/"):
        guide = ""
    return {"name": name.strip(), "category": (row.get("category") or "").strip(),
            "slug": slug.strip(), "verified": verified, "guide_url": guide}


def load_mapping(mapping_json, mapping_csv, skills_dir):
    """Return (rows_by_name, source_description)."""
    candidates = []
    if mapping_json:
        candidates.append(Path(mapping_json))
    for path in candidates:
        if path.is_file():
            if path.suffix == ".csv":
                rows = [_norm_row(r) for r in csv.DictReader(path.open(encoding="utf-8"))]
                return {r["name"]: r for r in rows if r["name"]}, f"csv:{path}"
            data = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(data, dict) and isinstance(data.get("skills"), list):
                data = data["skills"]
            if isinstance(data, dict):
                rows = [_norm_row({**v, "name": k}) for k, v in data.items()
                        if isinstance(v, dict)]
            else:
                rows = [_norm_row(r) for r in data]
            return {r["name"]: r for r in rows if r["name"]}, f"json:{path}"
    # Fallback: catalog-mapping.csv (verified slugs only are ever linked).
    fallbacks = []
    if mapping_csv:
        fallbacks.append(Path(mapping_csv))
    fallbacks += [skills_dir.parent / "plans" / "catalog-mapping.csv",
                  Path("plans/catalog-mapping.csv")]
    for path in fallbacks:
        if path.is_file():
            rows = [_norm_row(r) for r in csv.DictReader(path.open(encoding="utf-8"))]
            return ({r["name"]: r for r in rows if r["name"]},
                    f"csv-fallback:{path} (mapping JSON not ready)")
    return {}, "none (no mapping file found)"


# --------------------------------------------------------------------------
# Assets: cream tokens adapted from prototype site/skills.css
# --------------------------------------------------------------------------

CSS = """:root{color-scheme:light;--bg:#faf1e2;--ink:#26190e;--orange:#fb8b24;--pink:#f2517c;--teal:#0e7a5f;--line:#e7d9bf;--border:2px solid #26190e;--card:#fffdf7;--panel:#fffdf7;--sidebar:#fdf8ec;--muted:#6b5b48;--body:#4d3d2c;--peach:#fdeeda;--mint:#e2f2ec;--shadow:5px 5px 0 rgba(38,25,14,.14);--shadow-sm:3px 3px 0 rgba(38,25,14,.14);--display:Nunito,Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-x:hidden;-webkit-font-smoothing:antialiased}
::selection{background:#ffd9a8;color:var(--ink)}
a{color:var(--teal)} .wrap{max-width:1100px;margin:0 auto;padding:0 16px}
h1,h2,h3{font-family:var(--display);letter-spacing:-.02em;text-wrap:balance}
.sp-head{background:var(--bg);border-bottom:1.5px solid var(--line)}
.sp-skip{position:fixed;top:10px;left:10px;z-index:500;background:var(--panel);border:var(--border);border-radius:999px;padding:10px 18px;font-weight:800;color:var(--ink);text-decoration:none;box-shadow:3px 3px 0 var(--ink);transform:translateY(-300%)}
.sp-skip:focus-visible{transform:none}
.sp-head-in{display:flex;align-items:center;gap:14px;padding-top:10px;padding-bottom:10px}
.sp-logo{display:inline-flex;align-items:center;gap:10px;min-height:44px;flex:0 0 auto;color:var(--ink);text-decoration:none;border-radius:12px}
.sp-mark{display:flex;align-items:center;justify-content:center;width:34px;height:34px;flex:0 0 34px;background:#fff;border:var(--border);border-radius:10px;box-shadow:3px 3px 0 rgba(38,25,14,.12)}
.sp-word{display:flex;flex-direction:column;line-height:1.05}
.sp-word b{font-family:var(--display);font-size:20px;font-weight:900;letter-spacing:-.02em}
.sp-word small{font-size:11.5px;font-weight:700;color:var(--muted)}
.sp-nav{display:flex;gap:8px;margin-left:auto;padding:4px 2px;overflow-x:auto;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none;scroll-padding:0 2px}
.sp-nav::-webkit-scrollbar{display:none}
.sp-pill{flex:0 0 auto;display:inline-flex;align-items:center;min-height:44px;padding:0 16px;background:var(--panel);color:var(--ink);border:var(--border);border-radius:999px;box-shadow:3px 3px 0 rgba(38,25,14,.12);font-size:14.5px;font-weight:800;text-decoration:none;white-space:nowrap}
.sp-pill[aria-current=page],.sp-pill.sp-active{background:var(--teal);color:#fff;border-color:#083d30}
@media(hover:hover){.sp-pill:hover{transform:translate(-1px,-1px);box-shadow:4px 4px 0 rgba(38,25,14,.16)}}
@media(max-width:700px){.sp-head-in{flex-wrap:wrap;gap:0 10px;padding-top:8px;padding-bottom:6px}.sp-nav{order:3;flex:1 1 calc(100% + 32px);margin:0 -16px;padding:6px 12px 8px;gap:5px;scroll-padding:0 12px}.sp-pill{padding:0 9px;font-size:13px;letter-spacing:-.01em}}
.hero{padding:42px 0 16px;max-width:820px}
.hero h1{font-size:clamp(33px,8vw,54px);font-weight:900;line-height:1.06;margin:0 0 16px}
.hero h1 .o{color:var(--orange)} .hero h1 .p{color:var(--pink)}
.hero p{max-width:62ch;color:var(--body);font-size:17.5px;line-height:1.62;margin:0 0 16px}
.badges{display:flex;flex-wrap:wrap;gap:9px;margin:16px 0}
.badge{border:var(--border);background:var(--card);border-radius:999px;box-shadow:var(--shadow-sm);padding:7px 14px;font-size:13.5px;font-weight:800;line-height:1.35}
.badge.primary{background:var(--mint);color:#0a5c47} .badge.warn{background:var(--peach);color:#7a3f00}
.controls{position:sticky;top:0;background:var(--bg);padding:10px 0 8px;z-index:5;border-bottom:2px solid var(--line)}
input[type=search]{width:100%;min-height:48px;font:600 16px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:12px 20px;border:var(--border);border-radius:999px;background:#fff;color:var(--ink);box-shadow:var(--shadow-sm);-webkit-appearance:none;appearance:none}
input[type=search]::placeholder{color:var(--muted);font-weight:500}
.chips{display:flex;flex-wrap:nowrap;gap:8px;margin-top:8px;padding:4px 2px;overflow-x:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;scrollbar-width:none;scroll-padding:0 2px}
.chips::-webkit-scrollbar{display:none}
.chip{flex:0 0 auto;white-space:nowrap;min-height:44px;padding:10px 15px;border-radius:999px;border:var(--border);background:var(--card);color:var(--ink);box-shadow:var(--shadow-sm);font:800 13.5px var(--display);cursor:pointer}
.chip[aria-pressed=true]{background:var(--teal);color:#fff;border-color:#083d30}
@media(hover:hover){.chip:hover{transform:translate(-1px,-1px);box-shadow:4px 4px 0 rgba(38,25,14,.16)}}
.chip:active{transform:translate(2px,2px);box-shadow:1px 1px 0 rgba(38,25,14,.14)}
.count{color:var(--muted);font-size:12.5px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;margin:6px 2px 0}
.grid{display:grid;grid-template-columns:1fr;gap:18px;padding:18px 0 30px}
@media(min-width:640px){.grid{grid-template-columns:1fr 1fr}}
section.block,.grid{scroll-margin-top:170px}
@media(min-width:960px){.grid{grid-template-columns:1fr 1fr 1fr}.chips{flex-wrap:wrap;overflow-x:visible}section.block,.grid{scroll-margin-top:320px}}
@media(max-height:500px){.controls{position:static}section.block,.grid{scroll-margin-top:16px}}
.card{background:var(--card);border:var(--border);border-radius:20px;box-shadow:var(--shadow);padding:20px;display:flex;flex-direction:column;gap:10px;min-width:0}
@media(hover:hover){.card{transition:transform .15s ease,box-shadow .15s ease}.card:hover{transform:translate(-2px,-2px);box-shadow:7px 7px 0 rgba(38,25,14,.16)}}
.card:focus-within{transform:translate(-2px,-2px);box-shadow:7px 7px 0 rgba(38,25,14,.16)}
.card h3{font-size:18.5px;font-weight:900;line-height:1.28;margin:0;overflow-wrap:anywhere}
.card h3 a{color:var(--ink);text-decoration:none;display:block;padding:9px 0 5px;margin:-9px 0 -5px}
.card h3 a:hover{color:#0a5c47;text-decoration:underline;text-decoration-color:var(--orange);text-decoration-thickness:3px;text-underline-offset:4px}
.card p{margin:0;color:var(--body);font-size:15px;line-height:1.62;flex:1}
.meta{display:flex;flex-wrap:wrap;gap:7px;font-size:12.5px;margin:0}
.tag{border:1.5px solid #e8b877;border-radius:999px;padding:4px 11px;font-weight:800;line-height:1.4;background:var(--peach);color:#7a3f00}
.tag.tool{background:var(--mint);border-color:#9fd3c2;color:#0a5c47;overflow-wrap:anywhere}
.open{align-self:flex-start;display:inline-flex;align-items:center;min-height:44px;padding:0 18px;margin-top:2px;background:var(--sidebar);color:var(--ink);border:var(--border);border-radius:999px;box-shadow:var(--shadow-sm);font:800 14px var(--display);text-decoration:none}
@media(hover:hover){.open:hover{background:var(--orange);transform:translate(-1px,-1px);box-shadow:4px 4px 0 rgba(38,25,14,.16)}}
.open:active{transform:translate(2px,2px);box-shadow:1px 1px 0 rgba(38,25,14,.14)}
section.block{padding:16px 0 26px}
section.block>h2{display:flex;align-items:flex-start;gap:12px;font-size:clamp(23px,5vw,29px);font-weight:900;line-height:1.18;margin:14px 0 4px}
section.block>h2::before{content:"";flex:0 0 auto;margin-top:.22em;width:14px;height:14px;border-radius:4px;background:var(--orange);border:var(--border);box-shadow:2px 2px 0 rgba(38,25,14,.18);transform:rotate(-6deg)}
section.block:nth-of-type(3n+2)>h2::before{background:var(--pink)}
section.block:nth-of-type(3n)>h2::before{background:var(--teal)}
.sp-foot{padding:42px 0 30px}
.sp-foot-card{background:var(--panel);border:var(--border);border-radius:24px;box-shadow:5px 5px 0 rgba(38,25,14,.14);padding:clamp(20px,3vw,32px) clamp(18px,3vw,34px) 18px}
.sp-foot-grid{display:grid;grid-template-columns:minmax(230px,1.6fr) repeat(3,minmax(120px,.8fr));gap:26px 32px}
.sp-fbrand{display:flex;flex-direction:column;align-items:flex-start;gap:10px;min-width:0}
.sp-fbrand .sp-word b{font-size:22px}
.sp-fbrand p{margin:0;color:var(--muted);font-size:14.5px;max-width:38ch}
.sp-badge{display:inline-flex;align-items:center;gap:8px;padding:6px 12px;border:1.5px solid var(--ink);border-radius:999px;background:var(--sidebar);box-shadow:var(--shadow-sm);font-size:12.5px;font-weight:800;color:var(--body)}
.sp-badge i{width:8px;height:8px;border-radius:50%;background:#22c55e}
.sp-fcol{display:flex;flex-direction:column;align-items:flex-start;min-width:0}
.sp-fcol>span{font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:6px}
.sp-fa{display:inline-flex;align-items:center;min-height:44px;font-size:15px;font-weight:700;color:var(--ink);text-decoration:none}
.sp-fa:hover{color:var(--pink);text-decoration:underline}
.sp-fa[aria-current=page],.sp-fa.sp-active{color:var(--teal)}
.sp-foot-base{display:flex;flex-wrap:wrap;gap:6px 18px;justify-content:space-between;border-top:2px solid var(--line);margin-top:16px;padding-top:14px;color:var(--muted);font-size:13.5px}
.sp-foot-base a{display:inline-flex;align-items:center;min-height:44px;font-weight:700;text-decoration:none}
.sp-foot-base a:hover{text-decoration:underline}
@media(max-width:860px){.sp-foot-grid{grid-template-columns:1fr 1fr}.sp-fbrand{grid-column:1/-1}}
@media(max-width:420px){.sp-foot-grid{gap:18px 16px}.sp-foot-card{border-radius:18px}}
pre{background:#241a10;color:#faf1e2;border:var(--border);border-radius:16px;box-shadow:var(--shadow);padding:16px 18px;margin:16px 0;overflow-x:auto;font-size:13.5px;line-height:1.62;white-space:pre-wrap;overflow-wrap:anywhere}
code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
pre code{white-space:pre-wrap;overflow-wrap:anywhere}
.btn{min-height:48px;padding:12px 20px;border-radius:999px;border:var(--border);background:var(--orange);color:var(--ink);box-shadow:var(--shadow-sm);font:800 15px var(--display);cursor:pointer}
.btn.secondary{background:var(--card)}
@media(hover:hover){.btn:hover{transform:translate(-1px,-1px);box-shadow:4px 4px 0 rgba(38,25,14,.16)}.btn.secondary:hover{background:var(--peach)}}
.btn:active{transform:translate(2px,2px);box-shadow:1px 1px 0 rgba(38,25,14,.14)}
.row{display:flex;flex-wrap:wrap;gap:11px;margin:14px 0}
.notice{border:var(--border);background:#fff6e8;border-radius:16px;box-shadow:var(--shadow-sm);padding:14px 18px;line-height:1.62}
.notice a{font-weight:700;overflow-wrap:anywhere}
.crumb{display:inline-flex;align-items:center;min-height:44px;font-weight:700;text-decoration:none}
:focus-visible{outline:3px solid var(--pink);outline-offset:2px}
.breadcrumb{font-size:14px;color:var(--muted);padding:12px 0 0;line-height:1.5}
.breadcrumb a{display:inline-flex;align-items:center;min-height:44px;font-weight:700;text-decoration:none}
.breadcrumb a:hover{text-decoration:underline;text-underline-offset:3px}
.breadcrumb [aria-current=page]{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px;font-weight:700;color:#7a3f00;background:var(--peach);border-radius:6px;padding:2px 7px;overflow-wrap:anywhere;-webkit-box-decoration-break:clone;box-decoration-break:clone}
article.skill{max-width:800px;padding-bottom:8px;font-size:16.5px;line-height:1.7;color:var(--body)}
article.skill h1{font-size:clamp(31px,7vw,45px);font-weight:900;line-height:1.1;color:var(--ink);margin:14px 0 14px;overflow-wrap:anywhere}
article.skill h2{display:flex;align-items:flex-start;gap:11px;font-size:24px;font-weight:900;line-height:1.22;color:var(--ink);margin:40px 0 12px;scroll-margin-top:24px}
article.skill h2::before{content:"";flex:0 0 auto;margin-top:.24em;width:12px;height:12px;border-radius:4px;background:var(--orange);border:var(--border);box-shadow:2px 2px 0 rgba(38,25,14,.18);transform:rotate(-6deg)}
article.skill h3{font-size:19px;font-weight:800;line-height:1.3;color:var(--ink);margin:28px 0 8px}
article.skill h4{font-family:var(--display);font-size:16.5px;font-weight:800;color:var(--ink);margin:22px 0 6px}
article.skill p{margin:0 0 14px;overflow-wrap:anywhere}
article.skill a{font-weight:600;text-underline-offset:3px}
article.skill ul,article.skill ol{margin:0 0 16px;padding-left:26px}
article.skill li{margin:7px 0;overflow-wrap:anywhere}
article.skill li::marker{color:var(--orange);font-weight:800}
article.skill li>p{margin:0 0 8px}
article.skill li>p:last-child{margin-bottom:0}
article.skill li>pre{margin:10px 0}
article.skill :not(pre)>code{background:var(--peach);border:1px solid #eccfa5;border-radius:6px;padding:1px 6px;font-size:.9em;color:#5c3400;overflow-wrap:anywhere}
article.skill blockquote{border:var(--border);border-left:7px solid var(--orange);background:#fff6e8;box-shadow:var(--shadow-sm);margin:18px 0;padding:8px 18px;border-radius:14px}
article.skill blockquote p{margin:8px 0}
article.skill hr{border:0;border-top:3px dotted #d9c49a;margin:34px 0}
.table-wrap{overflow-x:auto;margin:18px 0;border:var(--border);border-radius:16px;background:var(--card);box-shadow:var(--shadow-sm);-webkit-overflow-scrolling:touch}
.table-wrap table{border-collapse:collapse;width:100%;font-size:14.5px;line-height:1.55;color:var(--body)}
.table-wrap th,.table-wrap td{text-align:left;padding:11px 14px;border-bottom:1.5px solid var(--line);vertical-align:top}
.table-wrap thead th{background:var(--peach);color:var(--ink);font-family:var(--display);font-size:12.5px;font-weight:900;letter-spacing:.05em;text-transform:uppercase}
.table-wrap tbody tr:nth-child(even){background:#fdf6e9}
.table-wrap tbody tr:last-child td{border-bottom:0}
article.skill .table-wrap code{overflow-wrap:normal}
@media(max-width:700px){.table-wrap table{min-width:540px;font-size:14px}.table-wrap th,.table-wrap td{padding:10px 12px}}
.lede{color:var(--body);font-size:18px;line-height:1.62;max-width:62ch;margin:0 0 6px}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}.card,.btn,.chip,.open,.sp-pill{transition:none}}
[hidden]{display:none!important}
"""

JS = """/* Stackpile skills pages: copy buttons only. No framework, no tracking. */
(function () {
  "use strict";
  function done(btn, ok) {
    var old = btn.getAttribute("data-label") || btn.textContent;
    btn.setAttribute("data-label", old);
    btn.textContent = ok ? "Copied \\u2713" : "Copy failed \\u2014 select manually";
    setTimeout(function () { btn.textContent = old; }, 1800);
  }
  function copy(text, btn) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", "");
      ta.style.position = "absolute"; ta.style.left = "-9999px";
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta); done(btn, ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(btn, true); }, fallback);
    } else { fallback(); }
  }
  var nav = document.querySelector(".sp-nav");
  var cur = nav && nav.querySelector(".sp-pill.sp-active");
  if (nav && cur && nav.scrollWidth > nav.clientWidth) {
    var nr = nav.getBoundingClientRect(), cr = cur.getBoundingClientRect();
    if (cr.right > nr.right) { nav.scrollLeft += cr.right - nr.right + 8; }
  }
  document.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-copy-target],[data-copy-json]") : null;
    if (!btn) { return; }
    var id = btn.getAttribute("data-copy-target") || btn.getAttribute("data-copy-json");
    var el = document.getElementById(id);
    if (!el) { done(btn, false); return; }
    var text = el.textContent;
    if (btn.hasAttribute("data-copy-json")) {
      try { text = JSON.parse(text); } catch (err) { done(btn, false); return; }
    }
    copy(text, btn);
  });
})();
"""

CATALOG_JS = """(function(){"use strict";var q=document.getElementById("q"),count=document.getElementById("count"),chips=[].slice.call(document.querySelectorAll(".chip")),cards=[].slice.call(document.querySelectorAll(".card[data-category]")),sections=[].slice.call(document.querySelectorAll("section[data-category-section]")),cat="All";
function apply(){var needle=q.value.trim().toLowerCase(),shown=0;cards.forEach(function(c){var ok=(cat==="All"||c.getAttribute("data-category")===cat)&&(!needle||c.getAttribute("data-search").indexOf(needle)>-1);c.hidden=!ok;if(ok)shown++;});sections.forEach(function(s){s.hidden=!s.querySelector(".card:not([hidden])");});count.textContent=shown+" of "+cards.length+" skills shown";}
chips.forEach(function(chip){chip.addEventListener("click",function(){cat=chip.getAttribute("data-cat");chips.forEach(function(c){c.setAttribute("aria-pressed",c===chip?"true":"false");});apply();});});
q.addEventListener("input",apply);apply();})();"""


# --------------------------------------------------------------------------
# Page templates
# --------------------------------------------------------------------------

LOGO_SVG = """<svg viewBox="0 0 32 32" width="24" height="24" fill="none" aria-hidden="true"><rect x="3.5" y="22" width="25" height="6" rx="3" fill="#241a10"/><rect x="6" y="14.5" width="20" height="6" rx="3" fill="#fb8b24"/><rect x="8.5" y="7" width="15" height="6" rx="3" fill="#0e7a5f"/><circle cx="25.4" cy="10" r="2.2" fill="#f2517c"/></svg>"""


def header(current=False):
    # Non-sticky slim header mirroring the main site (logo mark + wordmark,
    # .hnav-style pills). Real routes only: Pipelines is /page/pipelines,
    # Suites is /page/suites (bare /pipelines and /suites 404 live).
    return ('<a class="sp-skip" href="#main">Skip to content</a>'
            '<header class="sp-head"><div class="wrap sp-head-in">'
            '<a class="sp-logo" href="/" aria-label="Stackpile home">'
            f'<span class="sp-mark" aria-hidden="true">{LOGO_SVG}</span>'
            '<span class="sp-word"><b>Stackpile</b><small>Data-stack toolkit</small></span></a>'
            '<nav class="sp-nav" aria-label="Main">'
            '<a class="sp-pill" href="/">Tools</a>'
            '<a class="sp-pill" href="/data-engineering">Data Engineering</a>'
            '<a class="sp-pill" href="/page/pipelines">Pipelines</a>'
            '<a class="sp-pill sp-active" href="/skills"'
            + (' aria-current="page"' if current else '') + '>Skills</a></nav>'
            "</div></header>")


def footer(current=False):
    # Main-site .fx footer card: brand + Explore/About/Help columns, every
    # href a verified live route (checked against the main index.html).
    return ('<footer class="sp-foot" id="sp-foot"><div class="wrap"><div class="sp-foot-card">'
            '<div class="sp-foot-grid">'
            '<div class="sp-fbrand">'
            '<a class="sp-logo" href="/" aria-label="Stackpile home">'
            f'<span class="sp-mark" aria-hidden="true">{LOGO_SVG}</span>'
            '<span class="sp-word"><b>Stackpile</b></span></a>'
            "<p>1,000+ free on-device tools and one-click pipelines for work and life. "
            "Your files and text stay on this device, with no account.</p>"
            '<span class="sp-badge"><i aria-hidden="true"></i>Nothing leaves this device</span>'
            "</div>"
            '<nav class="sp-fcol" aria-label="Explore"><span>Explore</span>'
            '<a class="sp-fa" href="/">Tools</a>'
            '<a class="sp-fa" href="/data-engineering">Data Engineering</a>'
            '<a class="sp-fa" href="/page/pipelines">1-Click Pipelines</a>'
            '<a class="sp-fa" href="/page/suites">Suites</a>'
            '<a class="sp-fa sp-active" href="/skills"'
            + (' aria-current="page"' if current else '') + '>DE Skills</a>'
            '<a class="sp-fa" href="/categories">Categories</a>'
            '<a class="sp-fa" href="/blog">Blog</a></nav>'
            '<nav class="sp-fcol" aria-label="About"><span>About</span>'
            '<a class="sp-fa" href="/page/about">About Stackpile</a>'
            '<a class="sp-fa" href="/page/coffee">Support Stackpile</a>'
            '<a class="sp-fa" href="/page/contact">Contact</a>'
            '<a class="sp-fa" href="/page/sponsors">Advertise</a></nav>'
            '<nav class="sp-fcol" aria-label="Help"><span>Help</span>'
            '<a class="sp-fa" href="/page/bug">Report a bug</a>'
            '<a class="sp-fa" href="/page/feature">Request a tool</a>'
            '<a class="sp-fa" href="/page/privacy">Privacy</a>'
            '<a class="sp-fa" href="/page/security">Security</a></nav>'
            "</div>"
            '<div class="sp-foot-base">'
            "<span><strong>Data Engineering Skills</strong> — English only, "
            "agent instructions install as-is. Copy-paste a SKILL.md into your agent.</span>"
            f'<span><a href="/skills">All 60 skills</a> · '
            f'<a href="https://github.com/{REPO}" rel="noopener">GitHub source</a></span>'
            "</div></div></div></footer>")


def json_ld(obj):
    return ('<script type="application/ld+json">'
            + json.dumps(obj, ensure_ascii=False, sort_keys=True).replace("</", "<\\/")
            + "</script>")


def head(title, description, canonical, asset_prefix, ld, current=False):
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(description)}">
<link rel="canonical" href="{esc(canonical)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Stackpile">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(description)}">
<meta property="og:url" content="{esc(canonical)}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(description)}">
<link rel="stylesheet" href="{asset_prefix}assets/skills.css?v={ASSET_VERSION}">
{ld}
</head><body>
{header(current)}
"""


def truncate(text, limit=300):
    text = " ".join(text.split())
    if len(text) <= limit:
        return text
    return text[:limit].rsplit(" ", 1)[0].rstrip(",;:") + "…"


def humanize(name):
    return " ".join(w.upper() if w in ("dbt", "sql", "aws", "cdc", "pii", "rag", "gsc", "s3")
                    else w.capitalize() for w in name.split("-"))


def breadcrumb_html(crumbs):
    parts = []
    for label, url in crumbs:
        parts.append(f'<a href="{esc(url)}">{esc(label)}</a>' if url
                     else f'<span aria-current="page">{esc(label)}</span>')
    return ('<nav class="breadcrumb" aria-label="Breadcrumb">'
            + " › ".join(parts) + "</nav>")


def breadcrumb_ld(crumbs):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": n + 1, "name": label,
         **({"item": SITE + url} if url and url.startswith("/") else {})}
        for n, (label, url) in enumerate(crumbs)]}


def skill_page(skill, related):
    name, desc, category = skill["name"], skill["description"], skill["category"]
    canonical = f"{SITE}/skills/{name}"
    title = f"{skill['title']} ({name}) — Data Engineering Agent Skill | Stackpile"
    meta_desc = truncate(desc)
    install = f"npx skills add {REPO} --skill {name}"
    cite = (f"Stackpile Data Engineering Skills — {name} ({category}). {desc} "
            f"{canonical} Source: {GITHUB_BLOB}/{name}/SKILL.md")
    crumbs = [("Home", "/"), ("Data Engineering", "/data-engineering"),
              ("Skills", "/skills"), (name, None)]
    ld = json_ld({"@context": "https://schema.org", "@graph": [
        {"@type": "TechArticle", "headline": skill["title"], "name": name,
         "description": meta_desc, "url": canonical, "inLanguage": "en",
         "author": {"@type": "Organization", "name": "Stackpile", "url": SITE},
         "publisher": {"@type": "Organization", "name": "Stackpile", "url": SITE},
         "isBasedOn": f"{GITHUB_BLOB}/{name}/SKILL.md",
         "about": category},
        breadcrumb_ld(crumbs)]})
    tool_html = ""
    if skill["tool_slug"]:
        tool_html = (f'<p>Related Stackpile tool: <a href="/tool/{esc(skill["tool_slug"])}">'
                     f'{esc(skill["tool_slug"])}</a> — run the check in your browser, '
                     "then hand this skill to your agent for the full workflow.</p>")
    guide_html = ""
    if skill.get("guide_url"):
        guide_html = (f'<p>Related guide on DataEngineer Hub: <a href="{esc(skill["guide_url"])}" '
                      'rel="noopener">read the practitioner guide</a> behind this skill.</p>')
    related_html = ""
    if related:
        cards = "".join(
            f'<article class="card"><h3><a href="/skills/{esc(r["name"])}">{esc(r["name"])}</a></h3>'
            f'<p>{esc(truncate(r["description"], 180))}</p>'
            f'<div class="meta"><span class="tag">{esc(r["category"])}</span></div>'
            f'<a class="open" href="/skills/{esc(r["name"])}">Open skill →</a></article>'
            for r in related)
        related_html = (f'<section class="block"><h2>Related skills — {esc(category)}</h2>'
                        f'<div class="grid">{cards}</div></section>')
    # Raw SKILL.md embedded as JSON text: exact bytes for copy, cannot break
    # out of the script element (< is unicode-escaped by json + replace).
    raw_json = json.dumps(skill["raw"], ensure_ascii=False).replace("<", "\\u003c")
    # Body H1 becomes the page H1 at the top; strip it from the rendered body.
    body_md = re.sub(r"^#\s+.+\n?", "", skill["body"], count=1, flags=re.M)
    body_html = render_markdown(body_md)
    return f"""{head(title, meta_desc, canonical, "../../", ld)}
<main class="wrap" id="main">
{breadcrumb_html(crumbs)}
<article class="skill">
<p class="meta"><span class="tag">{esc(category)}</span><span class="tag tool">{esc(name)}</span></p>
<h1>{esc(skill["title"])}</h1>
<p class="lede">{esc(desc)}</p>
<div class="badges"><span class="badge primary">English only — installs as-is</span><span class="badge">SKILL.md format</span></div>
<h2>Install</h2>
<pre><code id="install-cmd">{esc(install)}</code></pre>
<div class="row"><button type="button" class="btn" data-copy-target="install-cmd">Copy install command</button>
<button type="button" class="btn secondary" data-copy-json="skill-md-raw">Copy SKILL.md</button>
<a class="btn secondary" style="text-decoration:none;display:inline-flex;align-items:center" href="{GITHUB_BLOB}/{name}/SKILL.md" rel="noopener">View source on GitHub</a></div>
<p class="notice">No install needed: copy the SKILL.md above and paste it into your agent. Source of truth: <a href="{GITHUB_BLOB}/{name}/SKILL.md" rel="noopener">github.com/{REPO}/blob/main/skills/{name}/SKILL.md</a>.</p>
{tool_html}
{guide_html}
{body_html}
<h2>Cite this skill</h2>
<pre><code id="cite-text">{esc(cite)}</code></pre>
<div class="row"><button type="button" class="btn secondary" data-copy-target="cite-text">Copy citation</button></div>
<p><a class="crumb" href="/skills">← All 60 data engineering skills</a></p>
</article>
{related_html}
</main>
{footer()}
<script type="application/json" id="skill-md-raw">{raw_json}</script>
<script src="../../assets/skills.js?v={ASSET_VERSION}" defer></script>
</body></html>
"""


def catalog_page(skills, categories):
    canonical = f"{SITE}/skills"
    title = "Data Engineering Agent Skills — 60 SKILL.md files | Stackpile"
    desc = ("60 production-depth data engineering agent skills for Snowflake, dbt, "
            "Airflow, SQL, Spark, Kafka and AWS. Install from GitHub or copy-paste "
            "the SKILL.md into your agent.")
    crumbs = [("Home", "/"), ("Data Engineering", "/data-engineering"), ("Skills", None)]
    ld = json_ld({"@context": "https://schema.org", "@graph": [
        {"@type": "ItemList", "name": "Data Engineering Agent Skills",
         "numberOfItems": len(skills), "url": canonical,
         "itemListElement": [{"@type": "ListItem", "position": n + 1,
                              "name": s["name"], "url": f"{SITE}/skills/{s['name']}"}
                             for n, s in enumerate(skills)]},
        breadcrumb_ld(crumbs)]})
    chips = ['<button type="button" class="chip" data-cat="All" aria-pressed="true">All</button>']
    chips += [f'<button type="button" class="chip" data-cat="{esc(c)}" aria-pressed="false">{esc(c)}</button>'
              for c in categories]
    sections = []
    for cat in categories:
        cards = []
        for s in skills:
            if s["category"] != cat:
                continue
            tool = (f'<span class="tag tool">tool: {esc(s["tool_slug"])}</span>'
                    if s["tool_slug"] else "")
            search = esc(f'{s["name"]} {cat} {s["description"]} {s["tool_slug"]}'.lower())
            cards.append(
                f'<article class="card" data-category="{esc(cat)}" data-search="{search}">'
                f'<h3><a href="/skills/{esc(s["name"])}">{esc(s["name"])}</a></h3>'
                f'<p>{esc(truncate(s["description"], 200))}</p>'
                f'<div class="meta"><span class="tag">{esc(cat)}</span>{tool}</div>'
                f'<a class="open" href="/skills/{esc(s["name"])}">Open skill →</a></article>')
        anchor = re.sub(r"[^a-z0-9]+", "-", cat.lower()).strip("-")
        sections.append(f'<section class="block" id="{anchor}" data-category-section="{esc(cat)}">'
                        f"<h2>{esc(cat)}</h2><div class=\"grid\">{''.join(cards)}</div></section>")
    install_all = f"npx skills add {REPO}"
    return f"""{head(title, desc, canonical, "../", ld, current=True)}
<main class="wrap" id="main">
{breadcrumb_html(crumbs)}
<div class="hero"><h1>60 data engineering <span class="o">agent skills</span>, <span class="p">production-depth</span></h1>
<p>Real SKILL.md workflows for Snowflake, dbt, Airflow, SQL/modeling/DQ, Spark/Kafka/AWS and migration/career/GenAI — guardrails, exact commands, decision tables and verification steps, not prompt templates. Skills are in English — agent instructions install as-is.</p>
<div class="badges"><span class="badge primary">60 skills</span><span class="badge">English only</span><span class="badge warn">Source on GitHub</span></div>
<pre><code id="install-all">{esc(install_all)}</code></pre>
<div class="row"><button type="button" class="btn" data-copy-target="install-all">Copy install command</button>
<a class="btn secondary" style="text-decoration:none;display:inline-flex;align-items:center" href="https://github.com/{REPO}" rel="noopener">View on GitHub</a></div>
</div>
<div class="controls"><input type="search" id="q" placeholder="Search skills — try snowflake cost, dbt incremental, scd2…" aria-label="Search skills">
<div class="chips" id="chips">{''.join(chips)}</div>
<p class="count" id="count" role="status"></p></div>
{''.join(sections)}
</main>
{footer(current=True)}
<script src="../assets/skills.js?v={ASSET_VERSION}" defer></script>
<script>{CATALOG_JS}</script>
</body></html>
"""


def not_found_page(count):
    # Unknown /skills/<slug> must return a real HTTP 404, zero-CPU: Pages
    # serves the closest 404.html up the tree, so skills/404.html is the
    # live mechanism (no _redirects 404-status rule -- unsupported and
    # ignored; no top-level 404.html -- that disables SPA fallback).
    # skills-404.html is the same body at the root, kept as the direct /
    # fallback copy. Asset refs are absolute so both depths resolve.
    return f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Skill not found \u2014 Stackpile</title><meta name="robots" content="noindex">
<link rel="stylesheet" href="/assets/skills.css?v={ASSET_VERSION}"></head><body>
{header()}
<main class="wrap" id="main">
<div class="hero"><h1>Skill not found</h1><p>That data engineering skill does not exist (yet).</p>
<p><a class="crumb" href="/skills">Browse all {count} data engineering skills \u2192</a></p></div>
</main>
{footer()}
</body></html>
"""


def sitemap(skills):
    urls = [(f"{SITE}/skills", max((s["updated"] for s in skills if s["updated"]), default=""), "0.8")]
    urls += [(f"{SITE}/skills/{s['name']}", s["updated"], "0.6") for s in skills]
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, lastmod, priority in urls:
        lm = f"<lastmod>{esc(lastmod)}</lastmod>" if re.match(r"^\d{4}-\d{2}-\d{2}$", lastmod or "") else ""
        lines.append(f"  <url><loc>{esc(loc)}</loc>{lm}<changefreq>monthly</changefreq>"
                     f"<priority>{priority}</priority></url>")
    lines.append("</urlset>")
    return "\n".join(lines) + "\n"


def llms_section(skills, categories):
    lines = ["## Data Engineering Agent Skills", "",
             f"> {len(skills)} production-depth SKILL.md agent skills for data engineering "
             "(Snowflake, dbt, Airflow, SQL/modeling/DQ, Spark/Kafka/AWS, "
             "migration/career/GenAI). English only. Install: "
             f"`npx skills add {REPO}` or copy-paste a SKILL.md. "
             f"Source: https://github.com/{REPO}", "",
             f"- [Skills catalog]({SITE}/skills): searchable catalog of all {len(skills)} skills", ""]
    for cat in categories:
        lines.append(f"### {cat}")
        for s in skills:
            if s["category"] != cat:
                continue
            tool = f" Related Stackpile tool: {SITE}/tool/{s['tool_slug']}." if s["tool_slug"] else ""
            lines.append(f"- [{s['name']}]({SITE}/skills/{s['name']}): "
                         f"{truncate(s['description'], 220)}{tool}")
        lines.append("")
    return "\n".join(lines)


# --------------------------------------------------------------------------

def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--skills-dir", required=True)
    ap.add_argument("--mapping-json", default="")
    ap.add_argument("--mapping-csv", default="")
    ap.add_argument("--verified-slugs", default="")
    ap.add_argument("--out-dir", required=True)
    ap.add_argument("--expected-count", type=int, default=60,
                    help="fail if skill count differs (0 = any)")
    args = ap.parse_args(argv)

    skills_dir, out = Path(args.skills_dir), Path(args.out_dir)
    errors, warnings = [], []
    mapping, mapping_source = load_mapping(args.mapping_json, args.mapping_csv, skills_dir)
    verified_slugs = None
    if args.verified_slugs and Path(args.verified_slugs).is_file():
        verified_slugs = {l.strip() for l in Path(args.verified_slugs).read_text().splitlines()
                          if l.strip() and not l.startswith("#")}

    skills, seen = [], set()
    for folder in sorted(p for p in skills_dir.iterdir() if p.is_dir()):
        path = folder / "SKILL.md"
        if not path.is_file():
            errors.append(f"{folder}: no SKILL.md")
            continue
        try:
            raw, fm, body = parse_skill(path)
        except ValueError as e:
            errors.append(str(e))
            continue
        name = fm_get(fm, "name")
        desc = fm_get(fm, "description")
        if name != folder.name:
            errors.append(f"{path}: frontmatter name {name!r} != folder {folder.name!r}")
        if not NAME_RE.match(name or ""):
            errors.append(f"{path}: name {name!r} not [a-z0-9-]<=64")
        if name in seen:
            errors.append(f"{path}: duplicate name {name!r}")
        seen.add(name)
        if not desc:
            errors.append(f"{path}: missing description")
        elif len(desc) > 1024:
            errors.append(f"{path}: description {len(desc)} chars > 1024")
        row = mapping.get(name, {})
        category = row.get("category") or fm_get(fm, "category") or "Data Engineering"
        slug = row.get("slug", "")
        tool_slug = ""
        if slug and row.get("verified") and SLUG_RE.match(slug):
            if verified_slugs is None or slug in verified_slugs:
                tool_slug = slug
            else:
                warnings.append(f"{name}: slug {slug} marked verified but not in verified list; link dropped")
        elif slug and slug != "unverified":
            warnings.append(f"{name}: slug {slug} not verified in mapping; no tool link")
        h1 = re.search(r"^#\s+(.+)$", body, re.M)
        skills.append({"name": name, "description": desc, "category": category,
                       "tool_slug": tool_slug, "guide_url": row.get("guide_url", ""), "raw": raw, "body": body,
                       "title": h1.group(1).strip() if h1 else humanize(name),
                       "updated": fm_get(fm, "updated")})
    if args.expected_count and len(skills) != args.expected_count:
        errors.append(f"expected {args.expected_count} skills, found {len(skills)}")
    if errors:
        print("GENERATION FAILED:", file=sys.stderr)
        [print(f"  - {e}", file=sys.stderr) for e in errors]
        return 1

    # Catalog order: mapping category order of first appearance, then name.
    categories = []
    for s in sorted(skills, key=lambda s: s["name"]):
        if s["category"] not in categories:
            categories.append(s["category"])
    # Preserve mapping-file category order when available (CSV tranche order).
    mapping_cats = []
    for row in mapping.values():
        if row["category"] and row["category"] not in mapping_cats:
            mapping_cats.append(row["category"])
    categories = [c for c in mapping_cats if c in categories] + \
                 [c for c in categories if c not in mapping_cats]
    skills.sort(key=lambda s: (categories.index(s["category"]), s["name"]))

    (out / "skills").mkdir(parents=True, exist_ok=True)
    (out / "assets").mkdir(parents=True, exist_ok=True)
    written = {}
    def write(rel, content):
        p = out / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        written[rel] = len(content.encode("utf-8"))

    write("assets/skills.css", CSS)
    write("assets/skills.js", JS)
    write("skills/index.html", catalog_page(skills, categories))
    for s in skills:
        related = [r for r in skills if r["category"] == s["category"] and r["name"] != s["name"]]
        write(f"skills/{s['name']}/index.html", skill_page(s, related))
    write("skills/404.html", not_found_page(len(skills)))
    write("skills-404.html", not_found_page(len(skills)))
    write("sitemap-skills.xml", sitemap(skills))
    write("llms-skills.txt", llms_section(skills, categories))

    # Self-validation: internal /skills links resolve; titles/canonicals unique.
    names = {s["name"] for s in skills}
    broken, titles, canonicals = [], set(), set()
    for rel in written:
        if not rel.endswith(".html"):
            continue
        if rel in ("skills/404.html", "skills-404.html"):
            continue  # noindex 404 body: no canonical, shared title by design
        text = (out / rel).read_text(encoding="utf-8")
        for dead in ("/pipelines", "/suites"):
            if f'href="{dead}"' in text:
                broken.append(f"{rel} -> {dead} (dead route, use /page{dead})")
        for href in re.findall(r'href="(/skills(?:/([a-z0-9-]+))?)"', text):
            if href[1] and href[1] not in names:
                broken.append(f"{rel} -> {href[0]}")
        t = re.search(r"<title>(.*?)</title>", text, re.S)
        c = re.search(r'rel="canonical" href="([^"]+)"', text)
        if t:
            titles.add(t.group(1))
        if c:
            canonicals.add(c.group(1))
    html_count = sum(1 for r in written if r.endswith(".html")
                     and r not in ("skills/404.html", "skills-404.html"))
    print(f"mapping source: {mapping_source}")
    cat_counts = ", ".join(
        f"{c}={sum(1 for s in skills if s['category'] == c)}" for c in categories)
    print(f"skills: {len(skills)}  categories: {len(categories)} ({cat_counts})")
    print(f"verified tool links: {sum(1 for s in skills if s['tool_slug'])}/{len(skills)}")
    print(f"html pages: {html_count}  unique titles: {len(titles)}  unique canonicals: {len(canonicals)}")
    print(f"sitemap URLs: {len(skills) + 1}  total bytes: {sum(written.values())}")
    for rel in sorted(written):
        if not rel.startswith("skills/") or rel == "skills/index.html":
            print(f"  {rel}: {written[rel]} bytes")
    sizes = [v for k, v in written.items() if k.startswith("skills/")
             and k not in ("skills/index.html", "skills/404.html")]
    if sizes:
        print(f"  skill pages: min {min(sizes)} / max {max(sizes)} / avg {sum(sizes)//len(sizes)} bytes")
    for w in warnings:
        print(f"warning: {w}")
    if broken or len(titles) != html_count or len(canonicals) != html_count:
        print(f"VALIDATION FAILED: broken={broken} titles={len(titles)}/{html_count} "
              f"canonicals={len(canonicals)}/{html_count}", file=sys.stderr)
        return 1
    print("validation: OK (0 broken internal /skills links)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
