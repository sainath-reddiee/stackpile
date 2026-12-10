/* Stackpile tool: privacy-policy-gen (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("privacy-policy-gen",{id:"privacy-policy-gen",cat:"Business & Finance",name:"Privacy Policy Generator",desc:"A plain-language privacy policy draft built from the data you actually collect and why — a starting template to review and complete, not legal advice.",
 sample:"Email address — account sign-in and receipts\nOrder history — fulfilling purchases and support\nDevice identifiers — fraud prevention",
 extras:'<div class="row"><div><label class="f" for="ppService">Service / app name</label><input type="text" id="ppService" value="My Service"></div><div><label class="f" for="ppCompany">Company / operator</label><input type="text" id="ppCompany" value="My Company"></div><div><label class="f" for="ppEmail">Privacy contact email</label><input type="text" id="ppEmail" value="privacy@example.com"></div></div><div class="row"><div><label class="f" for="ppDate">Effective date</label><input type="date" id="ppDate" value="2026-12-09"></div></div><label class="f" for="toolInput">Data you collect — one per line, as: data — purpose</label>',
 run:function(inp){
  function gv(id,d){var v=($(id)&&$(id).value||"").trim();return v||d;}
  var rows=inp.split("\n").map(function(x){return x.trim();}).filter(Boolean);
  if(!rows.length)throw new Error("List the data you collect, one per line: data — purpose.");
  var items=rows.map(function(r){var p=r.split(/\s+[—–-]\s+|\s*\|\s*/);return {d:p[0].trim(),why:(p.slice(1).join(" — ")||"providing the service").trim()};});
  var out=["PRIVACY POLICY — "+gv("ppService","My Service"),"Operated by "+gv("ppCompany","My Company")+" · Effective "+gv("ppDate","—"),"",
  "1. What we collect, and why","",items.map(function(it,i){return (i+1)+". "+it.d+" — "+it.why+".";}).join("\n"),"",
  "2. How we use it","We use the data above only for the purposes listed next to it. We do not sell personal data. [Edit this section if you share data with processors — analytics, payments, hosting — and name them here.]","",
  "3. How long we keep it","We keep personal data only as long as the purpose requires, then delete or anonymise it. [State your actual retention periods here.]","",
  "4. Your choices","You can ask us what data we hold about you, and ask for a copy, a correction, or deletion, by writing to "+gv("ppEmail","privacy@example.com")+". We reply within 30 days.","",
  "5. Changes","If this policy changes materially, we will update the effective date above and announce the change in the service.","",
  "— Template generated locally. It is a drafting starting point, not legal advice: have it reviewed against the privacy law that applies to your users (for example India's DPDP Act or the GDPR) before you publish it."];
  return out.join("\n");
 }});
