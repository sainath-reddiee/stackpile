/* Stackpile tool: security-headers-grader (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("security-headers-grader",{id:"security-headers-grader",cat:"IT & Workplace",name:"Security Headers + CSP/CORS Builder & Grader",desc:"Paste response headers for a grade with fixes, and generate a hardened header set with CSP and CORS for your site and API origins.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="shHeaders">Response headers to grade (paste from curl -I or browser dev tools; one header per line)</label><textarea id="shHeaders" rows="9">HTTP/2 200\ncontent-type: text/html; charset=utf-8\nserver: nginx/1.24.0\nx-powered-by: Express\naccess-control-allow-origin: *\naccess-control-allow-credentials: true\nset-cookie: session=abc123; Path=/</textarea></div></div><div class="row"><div><label class="f" for="shSite">Your site origin (for the generated CSP/CORS)</label><input type="text" id="shSite" value="https://app.example.com"></div><div><label class="f" for="shApi">API origin the browser may call (optional)</label><input type="text" id="shApi" value="https://api.example.com"></div></div><div class="row"><div><label class="f" for="shFrame">Framing policy</label><select id="shFrame"><option value="none">Never framed (recommended)</option><option value="self">Same origin only</option><option value="any">Must be embeddable anywhere</option></select></div><div><label class="f" for="shMode">Generated CSP mode</label><select id="shMode"><option value="report">Report-Only first (safe rollout)</option><option value="enforce">Enforce immediately</option></select></div></div><p class="mono">Cookie values and any token-like header values are masked in the output. Guidance only — not a security certification or penetration test.</p>',
 noInput:true,
 run:function(){
  var raw=($("shHeaders").value||"").trim();
  if(!raw)throw new Error("Paste at least one response header, one per line, for example: strict-transport-security: max-age=31536000");
  var site=($("shSite").value||"").trim(),api=($("shApi").value||"").trim();
  var frame=($("shFrame")&&$("shFrame").value)||"none",mode=($("shMode")&&$("shMode").value)||"report";
  function originOk(v,label){if(!v)return;if(!/^https?:\/\/[^\s\/]+(:\d+)?$/.test(v))throw new Error(label+" must be an origin like https://app.example.com — scheme and host only, no path.");}
  originOk(site,"Site origin");originOk(api,"API origin");
  if(site&&site.indexOf("http://")===0)throw new Error("Site origin uses http:// — HSTS and Secure cookies need HTTPS. Enter the https:// origin you will serve.");
  var H={},cookies=[],status="";
  raw.split(/\n/).forEach(function(line,i){
    line=line.replace(/\r$/,"");if(!line.trim())return;
    if(/^HTTP\//i.test(line.trim())){status=line.trim();return;}
    var m=line.match(/^\s*([A-Za-z0-9-]+)\s*:\s*(.*)$/);
    if(!m)throw new Error("Line "+(i+1)+" ('"+line.trim().slice(0,60)+"') is not a header. Use name: value, one per line (a leading HTTP/2 200 status line is fine).");
    var name=m[1].toLowerCase(),val=m[2].trim();
    if(name==="set-cookie")cookies.push(val);else H[name]=val;
  });
  if(!Object.keys(H).length&&!cookies.length)throw new Error("No headers found. Paste lines like x-content-type-options: nosniff");
  function mask(v){return String(v).replace(/([A-Za-z0-9_-]*(?:token|secret|password|session|auth)[A-Za-z0-9_-]*\s*=\s*)[^;\s]+/gi,"$1***").replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi,"$1***");}
  var findings=[]; // [severity, points lost, title, fix]
  function add(sev,pts,title,fix){findings.push({sev:sev,pts:pts,title:title,fix:fix});}
  var hsts=H["strict-transport-security"];
  if(!hsts)add("HIGH",15,"No Strict-Transport-Security (HSTS)","Add: Strict-Transport-Security: max-age=31536000; includeSubDomains — only once every subdomain serves HTTPS.");
  else{var ma=parseInt((hsts.match(/max-age\s*=\s*(\d+)/i)||[])[1],10);
    if(!(ma>=15552000))add("MEDIUM",7,"HSTS max-age is short ("+(isNaN(ma)?"missing":ma+"s")+")","Raise max-age to at least 15552000 (180 days); 31536000 (1 year) is the usual target.");
    if(!/includesubdomains/i.test(hsts))add("LOW",3,"HSTS without includeSubDomains","Add includeSubDomains after confirming all subdomains are HTTPS-only.");
    if(!/preload/i.test(hsts))add("INFO",0,"HSTS preload not set","Optional: add preload and submit to the browser preload list only when you are certain you will never serve plain HTTP again.");}
  var csp=H["content-security-policy"],cspRO=H["content-security-policy-report-only"];
  if(!csp&&cspRO)add("MEDIUM",8,"CSP is Report-Only, not enforced","Good for rollout. Review violation reports, then rename the header to Content-Security-Policy to enforce it.");
  if(!csp&&!cspRO)add("HIGH",18,"No Content-Security-Policy","Start with the generated Report-Only CSP below, fix violations, then enforce. CSP is your main defence-in-depth against XSS.");
  var cspVal=csp||cspRO||"";
  if(cspVal){
    if(/unsafe-inline/i.test(cspVal)&&!/nonce-|sha(256|384|512)-/i.test(cspVal))add("HIGH",10,"CSP allows unsafe-inline scripts/styles","Remove 'unsafe-inline'; use per-request nonces or hashes for the inline code you truly need.");
    if(/unsafe-eval/i.test(cspVal))add("MEDIUM",6,"CSP allows unsafe-eval","Remove 'unsafe-eval' — most frameworks can run without eval(); check template compilers and older libraries.");
    if(/(^|;)\s*(default-src|script-src)\s+[^;]*(\*|https:)/i.test(cspVal))add("HIGH",10,"CSP script/default source is a wildcard","Name exact origins instead of * or bare https: — a wildcard lets any site supply scripts.");
    if(!/default-src/i.test(cspVal))add("MEDIUM",5,"CSP has no default-src fallback","Add default-src 'self' so directives you forget still fail closed.");
    if(!/object-src/i.test(cspVal))add("LOW",3,"CSP has no object-src","Add object-src 'none' to block legacy plugin content.");
    if(!/base-uri/i.test(cspVal))add("LOW",3,"CSP has no base-uri","Add base-uri 'self' so an injected <base> tag cannot hijack relative URLs.");
    if(!/frame-ancestors/i.test(cspVal))add("MEDIUM",5,"CSP has no frame-ancestors (clickjacking)","Add frame-ancestors 'none' (or 'self' if you frame your own pages). This supersedes X-Frame-Options in modern browsers.");
  }
  if((H["x-content-type-options"]||"").toLowerCase()!=="nosniff")add("MEDIUM",6,"X-Content-Type-Options is not nosniff","Add: X-Content-Type-Options: nosniff — stops browsers guessing a different content type than you declared.");
  if(!H["x-frame-options"]&&!/frame-ancestors/i.test(cspVal))add("MEDIUM",6,"No clickjacking protection (X-Frame-Options / frame-ancestors)","Add X-Frame-Options: DENY (or SAMEORIGIN) for older browsers, plus frame-ancestors in CSP.");
  var ref=(H["referrer-policy"]||"").toLowerCase();
  if(!ref)add("LOW",4,"No Referrer-Policy","Add: Referrer-Policy: strict-origin-when-cross-origin (a safe modern default).");
  else if(ref==="unsafe-url"||ref==="no-referrer-when-downgrade")add("MEDIUM",5,"Referrer-Policy leaks full URLs ("+ref+")","Switch to strict-origin-when-cross-origin so paths and query strings stay on your origin.");
  if(!H["permissions-policy"])add("LOW",4,"No Permissions-Policy","Add a Permissions-Policy disabling features you do not use, e.g. camera=(), microphone=(), geolocation=().");
  if(!H["cross-origin-opener-policy"])add("INFO",0,"No Cross-Origin-Opener-Policy","Consider Cross-Origin-Opener-Policy: same-origin to isolate your browsing context (needed for some powerful web APIs).");
  var acao=H["access-control-allow-origin"],acac=(H["access-control-allow-credentials"]||"").toLowerCase();
  if(acao==="*"&&acac==="true")add("CRITICAL",20,"CORS wildcard origin WITH credentials","Access-Control-Allow-Origin: * plus Allow-Credentials: true is invalid for credentialed requests and signals a dangerous reflect-anything setup. Echo back only allowlisted origins and add Vary: Origin.");
  else if(acao==="*")add("MEDIUM",6,"CORS allows any origin (*)","Fine for truly public, unauthenticated data only. For anything user-specific, allowlist exact origins.");
  if(acao&&acao!=="*"&&!/^https?:\/\/[^\s]+$/.test(acao))add("MEDIUM",5,"Access-Control-Allow-Origin looks malformed ("+mask(acao)+")","It must be a single origin (scheme + host + optional port), never a path or a comma list — reflect one allowlisted origin per response.");
  if(acao&&acao!=="*"&&!/origin/i.test(H["vary"]||""))add("LOW",3,"CORS response without Vary: Origin","Add Vary: Origin so caches never serve one origin response to another.");
  if(H["server"]&&/\d/.test(H["server"]))add("LOW",2,"Server header reveals version ("+mask(H["server"])+")","Drop the version (or the header) — it helps attackers fingerprint known-vulnerable builds.");
  if(H["x-powered-by"])add("LOW",2,"X-Powered-By reveals your stack ("+mask(H["x-powered-by"])+")","Remove X-Powered-By (Express: app.disable('x-powered-by')).");
  cookies.forEach(function(c,idx){
    var nm=(c.split("=")[0]||"cookie").trim();
    if(!/;\s*secure/i.test(c))add("HIGH",8,"Cookie '"+nm+"' has no Secure flag","Add Secure so the cookie is never sent over plain HTTP.");
    if(!/;\s*httponly/i.test(c))add("MEDIUM",5,"Cookie '"+nm+"' has no HttpOnly flag","Add HttpOnly unless browser JavaScript genuinely must read this cookie — it limits XSS session theft.");
    if(!/;\s*samesite/i.test(c))add("MEDIUM",5,"Cookie '"+nm+"' has no SameSite attribute","Add SameSite=Lax (or Strict for sensitive cookies; None requires Secure and a cross-site need).");
    else if(/samesite\s*=\s*none/i.test(c)&&!/;\s*secure/i.test(c))add("HIGH",8,"Cookie '"+nm+"' uses SameSite=None without Secure","Browsers reject SameSite=None cookies without Secure. Add Secure or change SameSite.");
  });
  var lost=findings.reduce(function(s,f){return s+f.pts;},0);
  var score=Math.max(0,100-lost);
  var grade=score>=90?"A":score>=75?"B":score>=60?"C":score>=40?"D":"F";
  var order={CRITICAL:0,HIGH:1,MEDIUM:2,LOW:3,INFO:4};
  findings.sort(function(a,b){return order[a.sev]-order[b.sev]||b.pts-a.pts;});
  var connect=api?(" 'self' "+api):" 'self'";
  var frameAnc=frame==="none"?"'none'":frame==="self"?"'self'":"*";
  var cspGen="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src"+connect+"; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors "+frameAnc;
  var cspName=mode==="report"?"Content-Security-Policy-Report-Only":"Content-Security-Policy";
  var out=[];
  out.push("=== Security headers grade ===");
  if(status)out.push("Status line: "+status);
  out.push("Score: "+score+"/100   Grade: "+grade+"   ("+Object.keys(H).length+" headers, "+cookies.length+" cookie(s) analysed)");
  out.push("Scoring is a transparent checklist deduction (each finding shows its points), not an external rating service.");
  out.push("");
  if(!findings.length)out.push("No findings — every check in this tool passed. Still test the real site: headers on the homepage do not prove headers on API, error and redirect responses.");
  findings.forEach(function(f,i){out.push((i+1)+". ["+f.sev+(f.pts?" -"+f.pts:"")+"] "+f.title);out.push("   Fix: "+f.fix);});
  out.push("","=== Generated hardened header set ===");
  out.push("Strict-Transport-Security: max-age=31536000; includeSubDomains");
  out.push(cspName+": "+cspGen);
  out.push("X-Content-Type-Options: nosniff");
  out.push("X-Frame-Options: "+(frame==="none"?"DENY":frame==="self"?"SAMEORIGIN":"(omit — you chose embeddable; rely on frame-ancestors)"));
  out.push("Referrer-Policy: strict-origin-when-cross-origin");
  out.push("Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()");
  out.push("Cross-Origin-Opener-Policy: same-origin");
  out.push("Cross-Origin-Resource-Policy: same-site");
  out.push("","=== CORS (API responses) ===");
  if(site){out.push("Access-Control-Allow-Origin: "+site+"   (echo only if the request Origin exactly matches your allowlist)");
    out.push("Access-Control-Allow-Credentials: true   (only if cookies/Authorization must flow)");
    out.push("Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS");
    out.push("Access-Control-Allow-Headers: Content-Type, Authorization");
    out.push("Access-Control-Max-Age: 600");
    out.push("Vary: Origin");
  }else out.push("Enter your site origin above to generate an allowlist CORS block. Never reflect arbitrary Origin values, and never combine * with credentials.");
  out.push("","=== Cookie template ===","Set-Cookie: session=***; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=86400");
  out.push("","Rollout: ship CSP as Report-Only, watch violation reports for real traffic (including browser extensions noise), fix, then enforce. Re-check every route type — login, API, downloads, error pages — not just the homepage.");
  out.push("Limits: this grades the headers you pasted, on-device. It cannot see TLS configuration, redirect chains, or headers added later by a CDN/WAF, and it is guidance, not a security certification.");
  return out.join("\n");
 }});