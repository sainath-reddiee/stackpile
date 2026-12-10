/* Stackpile tool: terms-gen (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("terms-gen",{id:"terms-gen",cat:"Business & Finance",name:"Terms of Service Generator",desc:"A plain terms-of-service draft for a small service — acceptable use, accounts, intellectual property, liability and changes — as a template to have reviewed, not legal advice.",
 sample:"Scraping the service or probing it for vulnerabilities\nReselling access without written permission\nUploading content you do not have the rights to",
 extras:'<div class="row"><div><label class="f" for="tosService">Service name</label><input type="text" id="tosService" value="My Service"></div><div><label class="f" for="tosCompany">Company / operator</label><input type="text" id="tosCompany" value="My Company"></div><div><label class="f" for="tosJurisdiction">Governing law (place)</label><input type="text" id="tosJurisdiction" value="India"></div></div><div class="row"><div><label class="f" for="tosEmail">Contact email</label><input type="text" id="tosEmail" value="support@example.com"></div></div><label class="f" for="toolInput">Prohibited uses — one per line (blank lines fine; a standard set is used if you add none)</label>',
 run:function(inp){
  function gv(id,d){var v=($(id)&&$(id).value||"").trim();return v||d;}
  var bad=inp.split("\n").map(function(x){return x.trim();}).filter(Boolean);
  if(!bad.length)bad=["Breaking the law or infringing anyone's rights","Interfering with the service or other users' access","Uploading malware or content you do not have the rights to"];
  var out=["TERMS OF SERVICE — "+gv("tosService","My Service"),"Operated by "+gv("tosCompany","My Company"),"",
  "1. The service","By using "+gv("tosService","the service")+" you agree to these terms. If you do not agree, do not use it. [Describe what the service does, who may use it, and any age or account requirements here.]","",
  "2. Acceptable use","You must not:",bad.map(function(b){return "• "+b;}).join("\n"),"",
  "3. Your content","You keep ownership of content you submit. You grant us the licence needed to store, process and display it to provide the service — nothing more. [Adjust if your service publishes or shares user content.]","",
  "4. Availability and liability","The service is provided as-is. We work to keep it available and correct, but we do not warrant that it will be uninterrupted or error-free, and our liability is limited to the maximum extent the law allows. [Have this clause reviewed — liability wording is jurisdiction-specific.]","",
  "5. Changes and contact","We may update these terms; material changes will be announced in the service with a new effective date. These terms are governed by the law of "+gv("tosJurisdiction","India")+". Questions: "+gv("tosEmail","support@example.com")+".","",
  "— Template generated locally; a drafting starting point, not legal advice."];
  return out.join("\n");
 }});
