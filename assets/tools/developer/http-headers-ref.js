/* Stackpile tool: http-headers-ref (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("http-headers-ref",{id:"http-headers-ref",cat:"Developer",name:"HTTP Headers Reference",desc:"A searchable pocket reference for the HTTP headers that actually show up in API work — what each one does, which side sends it, and the gotcha that bites. Type to filter; leave the input empty for the full table.",
 sample:"cache",
 run:function(inp){
   var rows=[
["Accept","Request","Content negotiation: the media types the client can read (application/json, text/html…).","Sending Accept: application/json is the polite way to ask an API for JSON instead of its HTML error page."],
["Accept-Encoding","Request","Compression the client supports: gzip, br, deflate.","If you set this manually in some clients, you become responsible for decompressing the body."],
["Authorization","Request","Credentials: Bearer <token>, Basic <base64>, or a scheme-specific value.","Never log it. A leaked Bearer token is a leaked session until it expires."],
["Cache-Control","Both","Caching policy: no-store, no-cache, max-age=60, private, immutable.","no-cache means 'revalidate before reuse', not 'do not store' — that is no-store."],
["Content-Type","Both","The media type of the body: application/json; charset=utf-8.","APIs reject perfectly good JSON sent as text/plain. This header is the label on the box."],
["Content-Length","Both","Body size in bytes. Chunked responses omit it.","Do not set it by hand when your client computes it — a wrong value truncates or hangs the request."],
["Cookie","Request","Cookies the browser/client sends for the domain.","In browser fetch, cookies need credentials:'include' cross-origin, plus CORS permission."],
["Set-Cookie","Response","Asks the client to store a cookie; carries HttpOnly, Secure, SameSite attributes.","SameSite=Lax is the modern default; cross-site cookies need SameSite=None; Secure."],
["ETag","Response","A version fingerprint of the resource, quoted: \"abc123\".","Send it back as If-None-Match and an unchanged resource answers 304 with no body."],
["If-None-Match","Request","Conditional GET using a previously received ETag.","The cheapest bandwidth saver in HTTP — most APIs support it, few clients use it."],
["If-Modified-Since","Request","Conditional GET by timestamp, the older sibling of ETag.","One-second resolution and clock skew make ETag the safer choice when both exist."],
["Location","Response","Where to go next: the target of a 3xx redirect, or the URL of a resource a 201 just created.","A POST that creates should return 201 + Location of the new resource."],
["Retry-After","Response","How long to wait before retrying a 429 or 503 — seconds, or an HTTP date.","Honour it. Hammering a rate-limited API turns a pause into a ban."],
["User-Agent","Request","Identifies the client software. Servers use it for stats, quirks and (sadly) blocking.","Some APIs 403 the default library agents — set a descriptive one for your integration."],
["X-Request-Id","Both","A correlation id for one request, echoed and logged end-to-end.","Generate one per request in your client and log it — debugging across services becomes possible."],
["X-RateLimit-Remaining","Response","Calls left in the current rate-limit window (de-facto standard naming).","Read the X-RateLimit-* family instead of discovering the limit by hitting it."],
["Access-Control-Allow-Origin","Response","CORS: which origins may read this response from a browser.","'*' does not work with credentials. The server must echo your exact origin for credentialed calls."],
["Origin","Request","The origin that initiated a browser request; sent on CORS and POST requests.","Servers compare it (and Referer) against allow-lists for CSRF defence."],
["Referer","Request","The page that linked or submitted here. (Yes, the header name is misspelled — since 1996.)","Privacy tools strip it; never build security logic that requires it."],
["WWW-Authenticate","Response","Sent with 401: the auth scheme expected, e.g. Bearer realm=\"api\".","A 401 without this header is technically incomplete — and much harder to debug."],
["Content-Disposition","Response","attachment; filename=\"report.pdf\" tells the browser to download rather than display.","The filename here is a suggestion; sanitise it before trusting it server-side."],
["Range","Request","Ask for part of a resource: bytes=0-1023 — resumable downloads, video seeking.","The answer should be 206 Partial Content with a Content-Range header."],
["Host","Request","The virtual host being addressed; mandatory in HTTP/1.1, comes from the URL in HTTP/2.","Proxies and CDNs route on it — a wrong Host behind a CDN gives someone else's site."],
["Vary","Response","Lists request headers that change the response (Accept-Encoding, Accept…) so caches key correctly.","A missing Vary: Accept-Encoding once served gzipped bytes to clients that could not read them. Classic."]];
   var q=inp.trim().toLowerCase();
   var hits=rows.filter(function(r){return !q||(r[0]+" "+r[1]+" "+r[2]+" "+r[3]).toLowerCase().indexOf(q)>=0;});
   if(!hits.length)throw new Error("No header matches '"+inp.trim()+"' — try 'cache', 'auth', 'cors' or 'cookie'.");
   return hits.map(function(r){return r[0]+"  ("+r[1]+")\n  "+r[2]+"\n  → "+r[3];}).join("\n\n")+"\n\n"+hits.length+" of "+rows.length+" headers shown.";
 }});
