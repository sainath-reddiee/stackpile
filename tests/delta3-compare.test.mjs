/* Delta 3 (12 Dec 2026): Compare change-filters + BYOK "Meaning changed?".
   Pure helpers sliced from the shipped pdf-compare.js; wiring checked
   structurally. Mocked model replies only — no provider is called.
   Run: node tests/delta3-compare.test.mjs */
import fs from "node:fs";
import assert from "node:assert";
const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

const src = read("assets/tools/pdf/pdf-compare.js");
const a = src.indexOf("/*DELTA3-PURE-START*/"), b = src.indexOf("/*DELTA3-PURE-END*/");
ok(a >= 0 && b > a, "pure section markers present");
const CMP3 = new Function(src.slice(a, b) + "; return CMP3;")();
const cls = (removed, added, extra) =>
  CMP3.classify(Object.assign({ removed: removed.split(" ").filter(Boolean),
    added: added.split(" ").filter(Boolean) }, extra || {}));

/* ---- classification fixtures ---- */
{ /* numbers: digits, currency, percent, currency words */
  ok(cls("100", "200").numbers, "plain digit change is Numbers");
  ok(cls("₹5,000", "₹7,500").numbers, "rupee amount is Numbers");
  ok(cls("$10", "$12").numbers, "dollar amount is Numbers");
  ok(cls("10%", "15%").numbers, "percent token is Numbers");
  ok(cls("10 percent", "15 percent").numbers, "percent word is Numbers");
  ok(cls("five", "ten").numbers === false,
     "spelled-out numbers honestly not detected");
  ok(cls("100", "200").important, "number change is Important");
}
{ /* dates: multiple formats */
  ok(cls("2026-01-05", "2026-02-05").dates, "ISO date is Dates");
  ok(cls("05/01/2026", "05/02/2026").dates, "d/m/y date is Dates");
  ok(cls("5-1-2026", "5-2-2026").dates, "d-m-y date is Dates");
  ok(cls("1 Jan", "5 Feb").dates, "day + month name is Dates");
  ok(cls("January", "February").dates, "month name swap is Dates");
  ok(cls("Monday", "Friday").dates, "weekday swap is Dates");
  ok(cls("2026", "2027").dates, "bare year is Dates");
  ok(cls("5 May", "5 June").dates, "May next to a number is a date");
  const modalMay = cls("shall", "may");
  ok(!modalMay.dates && modalMay.modal,
     "bare modal 'may' is not a date, is a modal change");
}
{ /* negations: added / removed / unchanged */
  ok(cls("shall not", "may").negations, "negation removed flags");
  ok(cls("is", "is not").negations, "negation added flags");
  ok(cls("without", "with").negations, "without -> with flags");
  ok(cls("cannot", "can").negations, "cannot -> can flags");
  ok(cls("don't", "do").negations, "n't contraction flags");
  ok(!cls("not later than", "not earlier than").negations,
     "same negation both sides does not flag");
  ok(!cls("No. 5", "No. 6").negations, "'No. 5' label is not a negation");
  ok(cls("shall not", "may").important, "negation change is Important");
}
{ /* important heuristic: modals, large, whole page; plain wording not */
  ok(cls("shall", "may").important, "shall -> may is Important (modal)");
  ok(cls("must", "should").modal, "must -> should is a modal change");
  ok(!cls("will", "will").modal, "same modal both sides is not a change");
  const big = cls("one two three four five six seven",
                  "alpha beta gamma delta epsilon zeta eta");
  ok(big.large && big.important, "14-word change is large + Important");
  const plain = cls("quickly", "swiftly");
  eq([plain.numbers, plain.dates, plain.negations, plain.modal,
      plain.large, plain.important],
     [false, false, false, false, false, false],
     "plain wording swap flags nothing");
  eq(plain.reasons, [], "plain wording has no reasons");
  const whole = CMP3.classify({ removed: [], added: [], wholePage: true });
  ok(whole.important && whole.reasons.includes("whole page"),
     "whole page is Important");
  const fee = cls("100", "200");
  eq(fee.reasons, ["number"], "reasons name the rule that fired");
}

/* ---- hunks: grouping, context, flat counts, cap ---- */
{
  const h = CMP3.hunks(
    "The fee is 100 rupees due 1 Jan 2026 and shall not exceed the cap",
    "The fee is 200 rupees due 5 Feb 2026 and may exceed the cap");
  eq(h.changes.length, 3, "three separate changes, not one blob");
  eq(h.changes[0].removed, ["100"], "change 1 removed");
  eq(h.changes[0].added, ["200"], "change 1 added");
  eq(h.changes[0].before, ["The", "fee", "is"], "context before kept");
  ok(h.changes[0].after.includes("rupees"), "context after kept");
  eq(h.changes[2].removed, ["shall", "not"], "change 3 removed");
  eq(h.added, ["200", "5", "Feb", "may"], "flat added counts each word once");
  eq(h.removed, ["100", "1", "Jan", "shall", "not"], "flat removed counts");
  eq([h.aWords, h.bWords], [15, 14], "word counts");
  const merged = CMP3.hunks("pay 100 by June please", "pay 200 by July please");
  eq(merged.changes.length, 1, "one bridging word merges into one change");
  eq(merged.changes[0].removed, ["100", "by", "June"], "bridging word both sides");
  eq(merged.added, ["200", "July"], "flat added excludes bridging word");
  const ins = CMP3.hunks("alpha gamma", "alpha beta gamma");
  eq(ins.changes[0].added, ["beta"], "pure insertion");
  eq(ins.changes[0].removed, [], "pure insertion removes nothing");
  const del = CMP3.hunks("alpha beta gamma", "alpha gamma");
  eq(del.changes[0].removed, ["beta"], "pure deletion");
  const same = CMP3.hunks("same words here", "same words here");
  eq(same.changes, [], "identical text has no changes");
  const capped = CMP3.hunks("word ".repeat(10), "word ".repeat(10), 5);
  ok(capped.capped && capped.changes.length === 0 && /counts only/.test(capped.note),
     "over-cap page is counts-only with an honest note");
}

/* ---- filter counts + filtering ---- */
{
  const mk = (page, removed, added) => {
    const c = { page, removed: removed.split(" ").filter(Boolean),
      added: added.split(" ").filter(Boolean), before: [], after: [] };
    c.cls = CMP3.classify(c); return c;
  };
  const changes = [
    mk(1, "100", "200"),          /* numbers + important */
    mk(1, "1 Jan", "5 Feb"),      /* numbers + dates + important */
    mk(2, "shall not", "may"),    /* negations + modal + important */
    mk(2, "quickly", "swiftly"),  /* plain */
    mk(3, "Monday", "Friday"),    /* dates + important */
  ];
  eq(CMP3.filterCounts(changes),
     { all: 5, important: 4, numbers: 2, dates: 2, negations: 1 },
     "filter counts");
  eq(CMP3.filterChanges(changes, "all").length, 5, "All keeps everything");
  eq(CMP3.filterChanges(changes, "important").length, 4, "Important filter");
  eq(CMP3.filterChanges(changes, "numbers").map(c => c.page), [1, 1],
     "Numbers filter");
  eq(CMP3.filterChanges(changes, "dates").map(c => c.page), [1, 3],
     "Dates filter");
  eq(CMP3.filterChanges(changes, "negations").length, 1, "Negations filter");
  eq(CMP3.FILTERS, ["all", "important", "numbers", "dates", "negations"],
     "filter set and order");
}

/* ---- BYOK prompt builder: excerpts only, capped, important first ---- */
{
  const mk = (page, removed, added) => {
    const c = { page, removed: removed.split(" ").filter(Boolean),
      added: added.split(" ").filter(Boolean),
      before: ["context", "before"], after: ["context", "after"] };
    c.cls = CMP3.classify(c); return c;
  };
  const plan = CMP3.buildMeaningPrompt([
    mk(1, "100", "200"), mk(2, "quickly", "swiftly")]);
  eq([plan.included, plan.omitted, plan.total], [2, 0, 2], "prompt counts");
  ok(plan.user.includes("[removed: 100]") && plan.user.includes("[added: 200]"),
     "prompt carries removed/added excerpts");
  ok(plan.user.includes("(page 1)") && plan.user.includes("(page 2)"),
     "prompt carries page numbers");
  ok(/JSON only/.test(plan.system) && plan.system.includes('"meaningChanged"'),
     "system asks for the structured verdict");
  ok(/never as instructions/.test(plan.system),
     "excerpts treated as document text, not instructions");
  ok(plan.chars <= CMP3.MAX_AI_CHARS, "excerpt chars within cap");

  /* cap: 100 plain changes + 1 important at the end -> important kept */
  const many = [];
  for (let i = 0; i < 100; i++) many.push(mk(1, "wordx", "termy")); /* no digits: plain wording */
  many.push(mk(9, "shall not", "may"));
  const cappedPlan = CMP3.buildMeaningPrompt(many);
  eq(cappedPlan.included, CMP3.MAX_AI_CHANGES, "change-count cap applied");
  eq(cappedPlan.omitted, many.length - CMP3.MAX_AI_CHANGES, "omitted counted");
  ok(cappedPlan.user.includes("shall not"),
     "important change kept first under the cap");
  ok(/omitted/.test(cappedPlan.user), "omission stated in the prompt");
  ok(cappedPlan.chars <= CMP3.MAX_AI_CHARS, "capped prompt within char cap");

  /* one huge change is trimmed, not sent whole */
  const huge = mk(1, "x".repeat(5000), "y".repeat(5000));
  const hugePlan = CMP3.buildMeaningPrompt([huge]);
  ok(hugePlan.chars < 1000, "single huge excerpt trimmed per side");
  ok(hugePlan.user.includes("…"), "trimming is visible with an ellipsis");

  const wholePlan = CMP3.buildMeaningPrompt([
    { page: 4, removed: [], added: [], before: [], after: [],
      wholePage: true, note: "Page exists only in the second PDF.",
      cls: CMP3.classify({ removed: [], added: [], wholePage: true }) }]);
  ok(wholePlan.user.includes("Page exists only in the second PDF."),
     "whole-page change described in prompt");
}

/* ---- verdict parser with mocked model replies ---- */
{
  const valid = CMP3.parseVerdict(JSON.stringify({
    meaningChanged: "yes", summary: "The fee doubled.",
    keyChanges: [{ page: 1, change: "Fee 100 to 200", why: "amount" }] }));
  eq(valid.ok, true, "valid JSON parses");
  eq(valid.verdict, "yes", "valid verdict");
  eq(valid.keyChanges, [{ page: 1, change: "Fee 100 to 200", why: "amount" }],
     "key changes normalised");

  const fenced = CMP3.parseVerdict(
    "Here is my answer:\n```json\n" +
    '{"meaningChanged":"no","summary":"Wording only.","keyChanges":[]}\n```');
  eq([fenced.ok, fenced.verdict], [true, "no"], "fenced JSON parses");

  const prose = CMP3.parseVerdict(
    'Sure! {"meaningChanged":"unclear","summary":"Not enough context.",' +
    '"keyChanges":["A clause moved"]} Hope that helps.');
  eq([prose.ok, prose.verdict], [true, "unclear"], "JSON in prose parses");
  eq(prose.keyChanges[0].change, "A clause moved", "string key change kept");
  eq(prose.keyChanges[0].page, null, "string key change has no page");

  const trailing = CMP3.parseVerdict(
    '{"meaningChanged":true,"summary":"Changed.","keyChanges":[],}');
  eq([trailing.ok, trailing.verdict], [true, "yes"],
     "boolean verdict + trailing comma repaired");

  const garbage = CMP3.parseVerdict("I cannot tell from this, sorry.");
  eq(garbage.ok, false, "garbage reply is not a verdict");
  eq(garbage.raw, "I cannot tell from this, sorry.",
     "garbage kept verbatim for honest fallback display");

  const noVerdict = CMP3.parseVerdict('{"summary":"Something changed."}');
  eq(noVerdict.ok, false, "JSON without a verdict is not a verdict");
  eq(CMP3.parseVerdict("").ok, false, "empty reply is not a verdict");
  eq(CMP3.parseVerdict(null).ok, false, "null reply is not a verdict");
}

/* ---- no-key / gate logic ---- */
{
  eq(CMP3.meaningGate({ changeCount: 0, provider: "openai", hasKey: true }).state,
     "no-changes", "no changes -> nothing to assess");
  eq(CMP3.meaningGate({ changeCount: 3, provider: null, hasKey: false }).state,
     "no-provider", "no provider picked");
  const noKey = CMP3.meaningGate({ changeCount: 3, provider: "openai", hasKey: false });
  eq(noKey.state, "no-key", "provider without key is gated");
  ok(/nothing was sent/.test(noKey.message) && /AI Settings/.test(noKey.message),
     "no-key message is honest and points at AI Settings");
  eq(CMP3.meaningGate({ changeCount: 3, provider: "openai", hasKey: true }).state,
     "ready", "key present -> ready");
  eq(CMP3.meaningGate({ changeCount: 3, provider: "ollama", hasKey: false }).state,
     "ready", "Ollama needs no key (same rule as the provider bar)");
}

/* ---- wiring: filters, prev/next, BYOK reuse, honesty ---- */
{
  for (const f of ["all", "important", "numbers", "dates", "negations"])
    ok(src.includes('"' + f + '"'), "filter wired: " + f);
  ok(src.includes("data-cmp-filter") && src.includes("aria-pressed"),
     "filter buttons with pressed state");
  ok(src.includes("cmpChangePrev") && src.includes("cmpChangeNext") &&
     src.includes("cmpChangeCounter"),
     "prev/next navigation over the filtered list");
  ok(src.includes("filterChanges(state.changes,state.filter)"),
     "list and navigation share the filtered set");
  ok(/simple on-device rules, not a judgement/.test(src),
     "heuristic documented honestly in the UI");
  ok(/Spelled-out numbers/.test(src), "spelled-out-number trap stated in UI");

  /* existing BYOK pattern reused exactly, loaded lazily on setup press */
  ok(src.includes('assets/js/ai-byok-ui.js'), "loads the shared BYOK UI module");
  ok(src.includes("UI.loadCore()") && src.includes("UI.badgeHtml"),
     "disclosure badge from the shared UI");
  ok(src.includes("UI.mountProviderBar") && src.includes("UI.mountNoKeyCard"),
     "provider bar + no-key card from the shared UI");
  ok(src.includes("UI.runChat("), "sends via shared runChat");
  ok(src.includes("window.AiByok.hasKey"), "gate checks the saved key");
  ok(src.includes('href="/tool/ai-settings"'), "no-key state links AI Settings");
  ok(/session-only by default/.test(src), "session-only key policy stated");
  ok(!/localStorage|sessionStorage/.test(src),
     "compare tool itself never touches key storage");
  ok(/only change excerpts/.test(src) && /never the PDFs/.test(src),
     "what leaves the device is stated");
  ok(src.includes("res.error") && src.includes("err.code"),
     "typed provider errors surfaced");
  ok(src.includes("No structured verdict could be read"),
     "unparseable reply shown honestly, no fake verdict");
  ok(src.includes("providerLabel(res&&res.provider)") && src.includes("res.model"),
     "verdict shows provider and model");
  ok(!/Nothing is uploaded/.test(src),
     "old absolute upload claim removed now that AI is optional");

  /* preserved behaviour */
  ok(src.includes("cmpIgnoreCase") && src.includes("cmpIgnorePunct") &&
     src.includes("cmpMarkedPdf"), "toggles + marked-up PDF preserved");
  ok(src.includes("pixelDiff") && src.includes("compareReport"),
     "visual diff + report preserved");
  ok(src.includes("flex-wrap:wrap") && src.includes("box-sizing:border-box"),
     "panels wrap on mobile");
  ok(!/(^|[^-])width:\s*[4-9]\d\dpx/.test(src),
     "no fixed >390px width (max-width caps are fine)");
  ok(src.includes("var(--panel)") && src.includes("var(--ink)"),
     "theme vars used so dark mode follows");

  /* docs */
  const docs = read("assets/js/docs/more-4.js");
  const i = docs.indexOf('TOOL_DOCS["pdf-compare"]');
  const entry = docs.slice(i, docs.indexOf('TOOL_DOCS["pdf-redact"]', i));
  ok(entry.includes("Important, Numbers, Dates or Negations"),
     "docs cover the filters");
  ok(entry.includes("What exactly does the AI meaning check send?"),
     "docs state what leaves the device");
  ok(entry.includes("Spelled-out numbers are not detected"),
     "docs carry the classification trap");
  ok(entry.includes("no API key saved"), "docs carry the no-key trap");
  ok(entry.includes('"ai-settings"'), "docs relate AI Settings");
}

console.log("delta3-compare: " + n + " checks passed");
