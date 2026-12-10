/* Stackpile tool: nda-gen (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("nda-gen",{id:"nda-gen",cat:"Business & Finance",name:"NDA Template Generator",desc:"A mutual non-disclosure agreement draft from the parties, purpose, term and the categories of information it covers — a template to have reviewed before anyone signs, not legal advice.",
 sample:"Product roadmap and unreleased features\nSource code and system architecture\nCustomer lists and pricing",
 extras:'<div class="row"><div><label class="f" for="ndaA">Party A</label><input type="text" id="ndaA" value="Company A Pvt Ltd"></div><div><label class="f" for="ndaB">Party B</label><input type="text" id="ndaB" value="Company B LLP"></div><div><label class="f" for="ndaPurpose">Purpose of the discussions</label><input type="text" id="ndaPurpose" value="evaluating a potential partnership"></div></div><div class="row"><div><label class="f" for="ndaYears">Confidentiality term (years)</label><input type="number" id="ndaYears" value="3" min="1" max="10"></div><div><label class="f" for="ndaJur">Governing law (place)</label><input type="text" id="ndaJur" value="India"></div></div><label class="f" for="toolInput">Categories of confidential information — one per line</label>',
 run:function(inp){
  function gv(id,d){var v=($(id)&&$(id).value||"").trim();return v||d;}
  var cats=inp.split("\n").map(function(x){return x.trim();}).filter(Boolean);
  if(!cats.length)throw new Error("List at least one category of confidential information.");
  var out=["MUTUAL NON-DISCLOSURE AGREEMENT","",
  "Between: "+gv("ndaA","Party A")+" and "+gv("ndaB","Party B")+" (each a \"Party\"), for the purpose of "+gv("ndaPurpose","their discussions")+".","",
  "1. Confidential Information means non-public information disclosed by either Party in connection with that purpose, including:",cats.map(function(c){return "• "+c;}).join("\n"),"",
  "2. Each Party will: use the other's Confidential Information only for the purpose above; protect it with at least the care it uses for its own confidential information; and share it only with representatives who need to know it and are bound by obligations at least as strict.","",
  "3. Exclusions: information that is or becomes public without fault, was already known, is received lawfully from a third party, is developed independently, or must be disclosed by law (with prompt notice to the other Party where lawful).","",
  "4. Term: disclosures are covered for "+gv("ndaYears","3")+" years from the date of disclosure. On request, each Party will return or destroy the other's Confidential Information.","",
  "5. This agreement is governed by the law of "+gv("ndaJur","India")+". It creates no obligation to proceed with any transaction and transfers no intellectual-property rights.","",
  "Signed: ______________________ ("+gv("ndaA","Party A")+")      Date: __________","","Signed: ______________________ ("+gv("ndaB","Party B")+")      Date: __________","",
  "— Template generated locally; a drafting starting point, not legal advice. Have it reviewed before signing."];
  return out.join("\n");
 }});
