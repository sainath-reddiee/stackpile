/* Stackpile tool: webhook-inspector (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("webhook-inspector",{id:"webhook-inspector",cat:"IT & Workplace",name:"Webhook Inspector + Signature & Replay Builder",desc:"Inspect a webhook payload and headers, verify its HMAC signature on-device, extract event and idempotency details, and build a safe masked replay command.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="whHeaders">Webhook headers (one per line)</label><textarea id="whHeaders" rows="5">content-type: application/json\nx-github-event: push\nx-github-delivery: 72d3162e-0000-1111-2222-333344445555\nx-hub-signature-256: sha256=REPLACE_WITH_SIGNATURE_FROM_THE_DELIVERY</textarea></div></div><div class="row"><div><label class="f" for="whBody">Raw request body exactly as received (signature checks need the exact bytes)</label><textarea id="whBody" rows="6">{"id":"evt_123","type":"payment.succeeded","amount":4999,"currency":"INR","customer":{"email":"buyer@example.com"}}</textarea></div></div><div class="row"><div><label class="f" for="whSecret">Signing secret (used on-device only, never shown in output)</label><input type="text" id="whSecret" value="whsec_example"></div><div><label class="f" for="whUrl">Your endpoint URL for the replay command</label><input type="text" id="whUrl" value="https://app.example.com/webhooks/payments"></div></div><div class="row"><div><label class="f" for="whScheme">Signature scheme</label><select id="whScheme"><option value="raw256">HMAC-SHA256 of raw body (GitHub style, sha256= prefix ok)</option><option value="stripe">HMAC-SHA256 of timestamp.body (Stripe style t=...,v1=...)</option><option value="raw1">HMAC-SHA1 of raw body (legacy)</option><option value="none">No signature — inspect only</option></select></div></div><p class="mono">Secrets, authorization and cookie values are masked in every output line. Guidance only — verify against your provider documentation; this is not a security certification.</p>',
 noInput:true,
 run:function(){
  var headersRaw=($("whHeaders").value||"").trim(),body=($("whBody").value||"");
  var secret=($("whSecret").value||""),url=($("whUrl").value||"").trim(),scheme=($("whScheme")&&$("whScheme").value)||"raw256";
  if(!body.trim())throw new Error("Paste the raw webhook body. For signature verification it must be byte-for-byte what the provider sent — re-serialised JSON will not verify.");
  if(url&&!/^https?:\/\/[^\s]+$/.test(url))throw new Error("Endpoint URL must look like https://app.example.com/webhooks/payments");
  if(scheme!=="none"&&!secret)throw new Error("Enter the signing secret to verify the signature, or choose the inspect-only scheme. The secret is used on-device and never printed.");
  var H={};
  headersRaw.split(/\n/).forEach(function(line,i){if(!line.trim())return;
    var m=line.match(/^\s*([A-Za-z0-9-]+)\s*:\s*(.*)$/);
    if(!m)throw new Error("Header line "+(i+1)+" is not name: value — fix it or remove the line.");
    H[m[1].toLowerCase()]=m[2].trim();});
  function utf8(s){var u=unescape(encodeURIComponent(s)),b=new Uint8Array(u.length);for(var i=0;i<u.length;i++)b[i]=u.charCodeAt(i);return b;}
  function sha256(bytes){
    var K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var Hh=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var l=bytes.length,total=((l+9+63)>>6)<<6,msg=new Uint8Array(total);msg.set(bytes);msg[l]=0x80;
    var dv=new DataView(msg.buffer);dv.setUint32(total-4,(l<<3)>>>0);dv.setUint32(total-8,Math.floor(l/536870912));
    function rr(x,n){return (x>>>n)|(x<<(32-n));}var w=new Uint32Array(64);
    for(var off=0;off<total;off+=64){for(var t=0;t<16;t++)w[t]=dv.getUint32(off+t*4);
      for(var t2=16;t2<64;t2++){var s0=rr(w[t2-15],7)^rr(w[t2-15],18)^(w[t2-15]>>>3),s1=rr(w[t2-2],17)^rr(w[t2-2],19)^(w[t2-2]>>>10);w[t2]=(w[t2-16]+s0+w[t2-7]+s1)>>>0;}
      var a=Hh[0],b=Hh[1],c=Hh[2],d=Hh[3],e=Hh[4],f=Hh[5],g=Hh[6],h=Hh[7];
      for(var t3=0;t3<64;t3++){var S1=rr(e,6)^rr(e,11)^rr(e,25),ch=(e&f)^(~e&g),t1=(h+S1+ch+K[t3]+w[t3])>>>0,S0=rr(a,2)^rr(a,13)^rr(a,22),mj=(a&b)^(a&c)^(b&c),t2b=(S0+mj)>>>0;h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2b)>>>0;}
      Hh=[(Hh[0]+a)>>>0,(Hh[1]+b)>>>0,(Hh[2]+c)>>>0,(Hh[3]+d)>>>0,(Hh[4]+e)>>>0,(Hh[5]+f)>>>0,(Hh[6]+g)>>>0,(Hh[7]+h)>>>0];}
    var out=new Uint8Array(32);var odv=new DataView(out.buffer);Hh.forEach(function(x,i){odv.setUint32(i*4,x);});return out;
  }
  function sha1(bytes){
    var Hh=[0x67452301,0xefcdab89,0x98badcfe,0x10325476,0xc3d2e1f0];
    var l=bytes.length,total=((l+9+63)>>6)<<6,msg=new Uint8Array(total);msg.set(bytes);msg[l]=0x80;
    var dv=new DataView(msg.buffer);dv.setUint32(total-4,(l<<3)>>>0);dv.setUint32(total-8,Math.floor(l/536870912));
    var w=new Uint32Array(80);
    for(var off=0;off<total;off+=64){for(var t=0;t<16;t++)w[t]=dv.getUint32(off+t*4);
      for(var t2=16;t2<80;t2++){var x=w[t2-3]^w[t2-8]^w[t2-14]^w[t2-16];w[t2]=((x<<1)|(x>>>31))>>>0;}
      var a=Hh[0],b=Hh[1],c=Hh[2],d=Hh[3],e=Hh[4];
      for(var t3=0;t3<80;t3++){var f,k;if(t3<20){f=(b&c)|(~b&d);k=0x5a827999;}else if(t3<40){f=b^c^d;k=0x6ed9eba1;}else if(t3<60){f=(b&c)|(b&d)|(c&d);k=0x8f1bbcdc;}else{f=b^c^d;k=0xca62c1d6;}
        var tmp=((((a<<5)|(a>>>27))>>>0)+f+e+k+w[t3])>>>0;e=d;d=c;c=((b<<30)|(b>>>2))>>>0;b=a;a=tmp;}
      Hh=[(Hh[0]+a)>>>0,(Hh[1]+b)>>>0,(Hh[2]+c)>>>0,(Hh[3]+d)>>>0,(Hh[4]+e)>>>0];}
    var out=new Uint8Array(20),odv=new DataView(out.buffer);Hh.forEach(function(x,i){odv.setUint32(i*4,x);});return out;
  }
  function hmac(hashFn,block,keyBytes,msgBytes){
    var key=keyBytes.length>block?hashFn(keyBytes):keyBytes;
    var ipad=new Uint8Array(block),opad=new Uint8Array(block),i;
    for(i=0;i<block;i++){var kb=i<key.length?key[i]:0;ipad[i]=kb^0x36;opad[i]=kb^0x5c;}
    var inner=new Uint8Array(block+msgBytes.length);inner.set(ipad);inner.set(msgBytes,block);
    var ih=hashFn(inner),outer=new Uint8Array(block+ih.length);outer.set(opad);outer.set(ih,block);
    return hashFn(outer);
  }
  function toHex(b){var s="";for(var i=0;i<b.length;i++)s+=("0"+b[i].toString(16)).slice(-2);return s;}
  function constEq(a,b){if(a.length!==b.length)return false;var d=0;for(var i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
  function maskVal(name,v){
    if(/authorization|cookie|secret|token|api[-_]?key/i.test(name))return "*** (masked)";
    return String(v).replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi,"$1***").replace(/([?&](?:token|key|secret)=)[^&\s]+/gi,"$1***");
  }
  var parsed=null,parseErr="";
  try{parsed=JSON.parse(body);}catch(e){parseErr=e.message;}
  var out=["=== Webhook inspection ==="];
  out.push("Body: "+utf8(body).length+" bytes, content-type: "+(H["content-type"]||"(not provided)"));
  out.push("Headers received: "+Object.keys(H).length);
  Object.keys(H).forEach(function(k){out.push("  "+k+": "+maskVal(k,H[k]));});
  var provider="unknown";
  if(H["x-github-event"]||H["x-hub-signature-256"])provider="GitHub";
  else if(H["stripe-signature"])provider="Stripe";
  else if(H["x-slack-signature"])provider="Slack";
  else if(H["x-shopify-hmac-sha256"])provider="Shopify";
  out.push("","Provider fingerprint: "+provider);
  if(parsed&&typeof parsed==="object"){
    var evType=H["x-github-event"]||parsed.type||parsed.event||parsed.event_type||(parsed.data&&parsed.data.type)||"(not found)";
    var evId=H["x-github-delivery"]||parsed.id||parsed.event_id||parsed.delivery_id||"(not found)";
    out.push("Event type: "+evType,"Event/delivery id: "+evId+"   <- store this as your idempotency key; providers retry and duplicates are normal.");
    var keys=Object.keys(parsed);
    out.push("Top-level fields ("+keys.length+"): "+keys.join(", "));
    var sensitive=keys.filter(function(k){return /password|secret|token|card|cvv|ssn|aadhaar|pan/i.test(k);});
    if(sensitive.length)out.push("WARNING: sensitive-looking fields present ("+sensitive.join(", ")+") — do not log this payload verbatim; redact before storing.");
    out.push("","Payload (pretty, sensitive values masked):");
    var clone=JSON.parse(JSON.stringify(parsed));
    (function scrub(o){if(o&&typeof o==="object")Object.keys(o).forEach(function(k){
      if(/password|secret|token|authorization|cvv|card_number/i.test(k))o[k]="***";else scrub(o[k]);});})(clone);
    out.push(JSON.stringify(clone,null,2).slice(0,4000));
  }else{
    out.push("","Body is not valid JSON ("+parseErr+"). That is fine for form-encoded webhooks — check content-type. Signature verification below still uses the exact raw bytes.");
    out.push("Body preview: "+maskVal("body",body.slice(0,300)));
  }
  out.push("","=== Signature verification ===");
  if(scheme==="none"){
    out.push("Skipped (inspect-only). WARNING: an unsigned webhook endpoint accepts forged events from anyone who finds the URL — enable provider signing before production.");
  }else{
    var sigHeader=H["x-hub-signature-256"]||H["x-hub-signature"]||H["stripe-signature"]||H["x-slack-signature"]||H["x-signature"]||H["x-webhook-signature"]||"";
    if(!sigHeader)throw new Error("No signature header found in the headers you pasted (looked for x-hub-signature-256, stripe-signature, x-slack-signature, x-signature). Paste it, or choose inspect-only.");
    var expected="",signedPayload=body,note="";
    if(scheme==="stripe"){
      var tm=sigHeader.match(/t=(\d+)/),vm=sigHeader.match(/v1=([a-f0-9]+)/i);
      if(!tm||!vm)throw new Error("Stripe signature header must look like t=1690000000,v1=abcdef... — paste the full stripe-signature header value.");
      signedPayload=tm[1]+"."+body;expected=vm[1].toLowerCase();
      var age=Math.floor(Date.now()/1000)-parseInt(tm[1],10);
      note="Timestamp age: "+age+"s. Reject outside a tolerance (Stripe default 300s) to block replay of captured deliveries.";
    }else{
      expected=sigHeader.replace(/^sha(256|1)=/i,"").trim().toLowerCase();
      if(!/^[a-f0-9]+$/.test(expected))out.push("Note: signature value is not plain hex after stripping the prefix — if your provider base64-encodes signatures (Shopify style), compare in that encoding instead.");
    }
    var computed=scheme==="raw1"?toHex(hmac(sha1,64,utf8(secret),utf8(signedPayload)))
      :toHex(hmac(sha256,64,utf8(secret),utf8(signedPayload)));
    var ok=constEq(computed,expected);
    out.push("Scheme: "+scheme+"   Computed HMAC: "+computed);
    out.push("Provided signature: "+expected.slice(0,16)+"... ("+expected.length+" hex chars)");
    out.push(ok?"RESULT: SIGNATURE VALID — body and secret match.":"RESULT: SIGNATURE MISMATCH — do not process this event.");
    if(note)out.push(note);
    if(!ok)out.push("Debug checklist: 1) Raw body byte-for-byte? JSON re-serialisation, added newline or framework body-parsing breaks HMAC. 2) Correct secret for this endpoint/environment (test vs live)? 3) Correct scheme (raw body vs timestamp.body)? 4) Hex vs base64 encoding? 5) Secret copied with stray whitespace?");
    out.push("In your handler: compare with a constant-time function (crypto.timingSafeEqual / hmac.compare_digest), never == on strings, and verify BEFORE parsing or acting on the payload.");
  }
  out.push("","=== Replay builder (masked, for your own staging endpoint) ===");
  if(url){
    out.push("curl -X POST '"+url+"' \\");
    out.push("  -H 'Content-Type: "+(H["content-type"]||"application/json")+"' \\");
    out.push("  -H 'X-Replay-Of: original-delivery' \\");
    out.push("  --data-raw '"+body.replace(/'/g,"'\\''").slice(0,2000)+"'");
    out.push("Re-sign replays with the staging secret (export it as an environment variable; never paste it into shell history, tickets or this output). Replaying to production can double-charge/double-ship — idempotency keys first.");
  }else out.push("Enter your endpoint URL above to generate a replay curl command.");
  out.push("","=== Handler checklist ===",
    "1. Verify signature on raw bytes, constant-time, with timestamp tolerance where provided.",
    "2. Return 2xx fast (under a few seconds); queue real work async — slow handlers cause provider retries and duplicates.",
    "3. Dedupe on event/delivery id with a unique constraint; make processing idempotent.",
    "4. Handle out-of-order events (payment.succeeded before payment.created happens) — fetch current state from the provider API when order matters.",
    "5. Log event id + type + result, never the full payload or secret; alert on signature-failure spikes.",
    "6. Retry schedule you should survive: providers typically retry for hours to days with backoff — your endpoint will see the same event again.");
  out.push("Limits: HMAC schemes covered are raw-body SHA256/SHA1 and Stripe-style timestamp.body. Providers with base64 or asymmetric signatures need their own SDK verification. Guidance, not certification.");
  return out.join("\n");
 }});