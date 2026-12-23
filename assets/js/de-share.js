/*
 * Stackpile DE tools: shareable state.
 *
 * Encodes a DE tool / DE Studio setup ({toolId, prompt, chainId,
 * input, tab}) into a URL-safe string so an engineer can share the
 * exact setup with a teammate instead of describing it.
 *
 * Format: "v1." + base64url(UTF-8 JSON), no padding. The version
 * prefix lets the format evolve without breaking old links; unknown
 * versions fail loudly instead of decoding to garbage.
 * Async variant: "v1z." + base64url(gzip(UTF-8 JSON)) when the
 * platform CompressionStream exists and actually shrinks the payload;
 * otherwise it falls back to the plain v1. form. Sync is primary.
 *
 * Validation is loud: garbage, tampered payloads, wrong types and
 * oversize states throw with guidance. Unknown keys are dropped on
 * both encode and decode (forward compatibility), known keys must
 * be strings. Encoded length is capped at 8000 chars — beyond that
 * URLs get truncated by chat tools and proxies, so we refuse rather
 * than mint a link that silently breaks.
 *
 * Pure functions, no DOM, no network, no external deps.
 * UMD: window.DeShare in browser, module.exports in Node tests.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DeShare = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var VERSION = "v1";
  var VERSION_Z = "v1z";
  var MAX_ENCODED_LENGTH = 8000;
  var PARAM = "s";
  var ALLOWED_KEYS = ["toolId", "prompt", "chainId", "input", "tab"];
  var ID_RE = /^[a-z0-9][a-z0-9_-]*$/i;

  // ------------------------------------------------------------ validation

  function isPlainObject(v) {
    return v != null && typeof v === "object" && !Array.isArray(v);
  }

  /*
   * Keep only known keys, type-check them. Unknown keys dropped
   * (a newer link opened on an older build degrades, not breaks).
   * Known key with a non-string value is tampering or a bug: loud.
   */
  function sanitizeState(state, what) {
    if (!isPlainObject(state)) {
      throw new Error(what + ": state must be an object like {toolId, prompt, chainId, input, tab}.");
    }
    var out = {};
    for (var i = 0; i < ALLOWED_KEYS.length; i++) {
      var key = ALLOWED_KEYS[i];
      if (!(key in state) || state[key] == null) continue;
      var v = state[key];
      if (typeof v !== "string") {
        throw new Error(what + ": '" + key + "' must be a string, got " + typeof v + ".");
      }
      if (v === "") continue; // empty carries no state; drop, don't mint noise
      if ((key === "toolId" || key === "chainId") && !ID_RE.test(v)) {
        throw new Error(what + ": '" + key + "' value " + JSON.stringify(v) +
          " is not a valid id (letters, digits, '-' and '_' only).");
      }
      if (key === "tab" && v.length > 64) {
        throw new Error(what + ": 'tab' is implausibly long (" + v.length + " chars).");
      }
      out[key] = v;
    }
    if (Object.keys(out).length === 0) {
      throw new Error(what + ": nothing to share — provide at least one of " +
        ALLOWED_KEYS.join(", ") + " with a non-empty value.");
    }
    return out;
  }

  function guardLength(encoded) {
    if (encoded.length > MAX_ENCODED_LENGTH) {
      throw new Error(
        "Share link too long: encoded state is " + encoded.length + " chars (limit " +
        MAX_ENCODED_LENGTH + "). Long links get truncated by chat tools and proxies. " +
        "Shorten the input/prompt, share the prompt instead of a large pasted artifact, " +
        "or download the project zip and share that file instead.");
    }
    return encoded;
  }

  // ------------------------------------------------------------ UTF-8 codec
  // Hand-rolled so the module is identical in browser and Node and
  // decoding is fatal on invalid sequences (tamper detection).

  function utf8Encode(str) {
    var bytes = [];
    for (var i = 0; i < str.length; i++) {
      var cp = str.codePointAt(i);
      if (cp > 0xffff) i++; // consume low surrogate
      if (cp >= 0xd800 && cp <= 0xdfff) {
        throw new Error("Cannot encode lone surrogate in state text.");
      }
      if (cp < 0x80) bytes.push(cp);
      else if (cp < 0x800) bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
      else if (cp < 0x10000) bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      else bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    }
    return new Uint8Array(bytes);
  }

  function utf8Decode(bytes) {
    var out = "";
    var i = 0;
    while (i < bytes.length) {
      var b = bytes[i];
      var cp, extra;
      if (b < 0x80) { cp = b; extra = 0; }
      else if (b >= 0xc2 && b <= 0xdf) { cp = b & 0x1f; extra = 1; }
      else if (b >= 0xe0 && b <= 0xef) { cp = b & 0x0f; extra = 2; }
      else if (b >= 0xf0 && b <= 0xf4) { cp = b & 0x07; extra = 3; }
      else throw new Error("Invalid UTF-8 in share payload (link may be corrupted or tampered with).");
      if (i + extra >= bytes.length) {
        throw new Error("Truncated UTF-8 in share payload (link may be cut off).");
      }
      for (var j = 1; j <= extra; j++) {
        var cb = bytes[i + j];
        if ((cb & 0xc0) !== 0x80) {
          throw new Error("Invalid UTF-8 in share payload (link may be corrupted or tampered with).");
        }
        cp = (cp << 6) | (cb & 0x3f);
      }
      // Overlong forms and out-of-range code points are invalid.
      var min = extra === 0 ? 0 : extra === 1 ? 0x80 : extra === 2 ? 0x800 : 0x10000;
      if (cp < min || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) {
        throw new Error("Invalid UTF-8 in share payload (link may be corrupted or tampered with).");
      }
      out += String.fromCodePoint(cp);
      i += extra + 1;
    }
    return out;
  }

  // ------------------------------------------------------------ base64url

  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  var B64_REV = {};
  for (var bi = 0; bi < B64.length; bi++) B64_REV[B64[bi]] = bi;

  function base64UrlEncode(bytes) {
    var out = "";
    for (var i = 0; i < bytes.length; i += 3) {
      var a = bytes[i];
      var hasB = i + 1 < bytes.length;
      var hasC = i + 2 < bytes.length;
      var b = hasB ? bytes[i + 1] : 0;
      var c = hasC ? bytes[i + 2] : 0;
      out += B64[a >> 2];
      out += B64[((a & 3) << 4) | (b >> 4)];
      if (hasB) out += B64[((b & 15) << 2) | (c >> 6)];
      if (hasC) out += B64[c & 63];
    }
    return out;
  }

  function base64UrlDecode(str) {
    if (!/^[A-Za-z0-9_-]+$/.test(str)) {
      throw new Error("Share payload is not valid base64url (link may be corrupted or tampered with).");
    }
    if (str.length % 4 === 1) {
      throw new Error("Share payload has an impossible base64url length (link may be truncated).");
    }
    var bytes = [];
    for (var i = 0; i < str.length; i += 4) {
      var chunk = str.slice(i, i + 4);
      var vals = [];
      for (var j = 0; j < chunk.length; j++) vals.push(B64_REV[chunk[j]]);
      // Reject non-canonical trailing bits (tamper evidence): the
      // unused low bits of the final char must be zero.
      if (chunk.length === 2 && (vals[1] & 0x0f) !== 0) {
        throw new Error("Share payload is not canonical base64url (link may be tampered with).");
      }
      if (chunk.length === 3 && (vals[2] & 0x03) !== 0) {
        throw new Error("Share payload is not canonical base64url (link may be tampered with).");
      }
      bytes.push((vals[0] << 2) | (vals[1] >> 4));
      if (chunk.length > 2) bytes.push(((vals[1] & 15) << 4) | (vals[2] >> 2));
      if (chunk.length > 3) bytes.push(((vals[2] & 3) << 6) | vals[3]);
    }
    return new Uint8Array(bytes);
  }

  // ------------------------------------------------------------ core encode/decode

  function stateToJsonBytes(state) {
    return utf8Encode(JSON.stringify(sanitizeState(state, "encodeState")));
  }

  function jsonBytesToState(bytes, what) {
    var text = utf8Decode(bytes);
    var parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      throw new Error(what + ": share payload is not valid JSON (link may be corrupted or tampered with).");
    }
    return sanitizeState(parsed, what);
  }

  function encodeState(state) {
    return guardLength(VERSION + "." + base64UrlEncode(stateToJsonBytes(state)));
  }

  function splitVersion(str, what) {
    if (typeof str !== "string" || str === "") {
      throw new Error(what + ": expected a non-empty share string like 'v1.…'.");
    }
    var dot = str.indexOf(".");
    if (dot <= 0) {
      throw new Error(what + ": share string has no version prefix (expected 'v1.…'); " +
        "the link may be truncated or not a Stackpile share link.");
    }
    var version = str.slice(0, dot);
    var payload = str.slice(dot + 1);
    if (version !== VERSION && version !== VERSION_Z) {
      throw new Error(what + ": unsupported share version '" + version +
        "' — this build understands '" + VERSION + "' and '" + VERSION_Z +
        "'. The link may come from a newer Stackpile.");
    }
    if (payload === "") {
      throw new Error(what + ": share payload is empty (link may be truncated).");
    }
    if (str.length > MAX_ENCODED_LENGTH) {
      throw new Error(what + ": share string is " + str.length + " chars (limit " +
        MAX_ENCODED_LENGTH + "); refusing to decode an oversize payload.");
    }
    return { version: version, payload: payload };
  }

  function decodeState(str) {
    var parts = splitVersion(str, "decodeState");
    if (parts.version === VERSION_Z) {
      throw new Error("decodeState: this link is compressed ('v1z.…'); use decodeStateAsync() to open it.");
    }
    return jsonBytesToState(base64UrlDecode(parts.payload), "decodeState");
  }

  // ------------------------------------------------------------ async compression

  function streamThrough(bytes, TransformCtor, format) {
    var stream = new TransformCtor(format);
    var writer = stream.writable.getWriter();
    var reader = stream.readable.getReader();
    var chunks = [];
    var readAll = (function pump() {
      return reader.read().then(function (r) {
        if (r.done) return;
        chunks.push(r.value);
        return pump();
      });
    })();
    return writer.write(bytes)
      .then(function () { return writer.close(); })
      .then(function () { return readAll; })
      .then(function () {
        var total = 0;
        chunks.forEach(function (c) { total += c.length; });
        var out = new Uint8Array(total);
        var off = 0;
        chunks.forEach(function (c) { out.set(c, off); off += c.length; });
        return out;
      });
  }

  /*
   * Compressed when CompressionStream exists AND wins; plain v1.
   * otherwise. Either way the result decodes with decodeStateAsync,
   * and plain results also decode with sync decodeState.
   */
  function encodeStateAsync(state) {
    var bytes;
    try {
      bytes = stateToJsonBytes(state);
    } catch (e) {
      return Promise.reject(e);
    }
    var plain = VERSION + "." + base64UrlEncode(bytes);
    if (typeof CompressionStream === "undefined") {
      return Promise.resolve().then(function () { return guardLength(plain); });
    }
    return streamThrough(bytes, CompressionStream, "gzip").then(function (zipped) {
      var compressed = VERSION_Z + "." + base64UrlEncode(zipped);
      return guardLength(compressed.length < plain.length ? compressed : plain);
    }, function () {
      return guardLength(plain); // compression failed; plain still works
    });
  }

  function decodeStateAsync(str) {
    var parts;
    try {
      parts = splitVersion(str, "decodeStateAsync");
    } catch (e) {
      return Promise.reject(e);
    }
    if (parts.version === VERSION) {
      return Promise.resolve().then(function () { return decodeState(str); });
    }
    if (typeof DecompressionStream === "undefined") {
      return Promise.reject(new Error(
        "decodeStateAsync: this link is compressed ('v1z.…') but this browser has no " +
        "DecompressionStream; open it in a current browser."));
    }
    var bytes;
    try {
      bytes = base64UrlDecode(parts.payload);
    } catch (e) {
      return Promise.reject(e);
    }
    return streamThrough(bytes, DecompressionStream, "gzip").then(function (raw) {
      return jsonBytesToState(raw, "decodeStateAsync");
    }, function () {
      throw new Error("decodeStateAsync: compressed share payload could not be decompressed " +
        "(link may be corrupted or tampered with).");
    });
  }

  // ------------------------------------------------------------ URL helpers

  /*
   * buildShareUrl(base, state): base may be absolute
   * ("https://stackpile.dev/tool/dbt-model") or relative
   * ("/tool/dbt-model"). Existing query params are preserved, an
   * existing 's' param is replaced, hash is kept.
   */
  function buildShareUrl(base, state) {
    if (typeof base !== "string" || base === "") {
      throw new Error("buildShareUrl: base must be a non-empty URL string.");
    }
    var encoded = encodeState(state);
    var hash = "";
    var hashIdx = base.indexOf("#");
    if (hashIdx >= 0) {
      hash = base.slice(hashIdx);
      base = base.slice(0, hashIdx);
    }
    var qIdx = base.indexOf("?");
    var path = qIdx >= 0 ? base.slice(0, qIdx) : base;
    var query = qIdx >= 0 ? base.slice(qIdx + 1) : "";
    var pairs = query === "" ? [] : query.split("&").filter(function (p) {
      return p !== "" && p.split("=")[0] !== PARAM;
    });
    pairs.push(PARAM + "=" + encoded);
    return path + "?" + pairs.join("&") + hash;
  }

  /*
   * parseShareUrl(url): returns decoded state, or null when the URL
   * carries no 's' param (ordinary visit, not an error). A present
   * but garbage 's' throws. A bare 'v1.…'/ 'v1z.…' string is also
   * accepted. Compressed links throw here — use parseShareUrlAsync.
   */
  function extractParam(url, what) {
    if (typeof url !== "string" || url === "") {
      throw new Error(what + ": expected a non-empty URL string.");
    }
    if (url.indexOf(VERSION + ".") === 0 || url.indexOf(VERSION_Z + ".") === 0) return url;
    var qIdx = url.indexOf("?");
    if (qIdx < 0) return null;
    var query = url.slice(qIdx + 1);
    var hashIdx = query.indexOf("#");
    if (hashIdx >= 0) query = query.slice(0, hashIdx);
    var pairs = query.split("&");
    for (var i = 0; i < pairs.length; i++) {
      var eq = pairs[i].indexOf("=");
      var name = eq >= 0 ? pairs[i].slice(0, eq) : pairs[i];
      if (name === PARAM) {
        var raw = eq >= 0 ? pairs[i].slice(eq + 1) : "";
        try {
          return decodeURIComponent(raw);
        } catch (e) {
          throw new Error(what + ": share param is not valid percent-encoding (link may be corrupted).");
        }
      }
    }
    return null;
  }

  function parseShareUrl(url) {
    var encoded = extractParam(url, "parseShareUrl");
    if (encoded == null) return null;
    return decodeState(encoded);
  }

  function parseShareUrlAsync(url) {
    var encoded;
    try {
      encoded = extractParam(url, "parseShareUrlAsync");
    } catch (e) {
      return Promise.reject(e);
    }
    if (encoded == null) return Promise.resolve(null);
    return decodeStateAsync(encoded);
  }

  return {
    encodeState: encodeState,
    decodeState: decodeState,
    encodeStateAsync: encodeStateAsync,
    decodeStateAsync: decodeStateAsync,
    buildShareUrl: buildShareUrl,
    parseShareUrl: parseShareUrl,
    parseShareUrlAsync: parseShareUrlAsync,
    ALLOWED_KEYS: ALLOWED_KEYS.slice(),
    MAX_ENCODED_LENGTH: MAX_ENCODED_LENGTH,
    PARAM: PARAM
  };
});
