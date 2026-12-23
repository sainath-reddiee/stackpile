/* Stackpile tool: med-pcs-builder (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-pcs-builder",{id:"med-pcs-builder",cat:"Medical Coding",name:"ICD-10-PCS Builder (FY2027)",desc:"Build a 7-character inpatient procedure code one axis at a time: type the characters you have (start with a section, e.g. 0) and Run — the tool lists only the characters that can legally come next, counted from all 79,256 real FY2027 codes, so an invalid code cannot be built. A full 7 characters returns the official description.",
 sample:"0",
 run:function(inp){
  return medLoad(__MEDDATA_3,"MED_PCS27").then(function(){
   var idx=medPcsIndex();
   var raw=(inp||"").trim().toUpperCase();
   var toks=raw.split(/[\s,;]+/).filter(Boolean);
   if(toks.length>1)throw new Error("Paste ONE PCS code or partial code — you pasted "+toks.length+" tokens (“"+toks.join("”, “")+"”). Nothing was silently dropped or joined together; Run again with a single code.");
   var code=raw.replace(/[^A-Z0-9]/g,"");
   if(code.length>7)throw new Error("“"+raw+"” is "+code.length+" characters — an ICD-10-PCS code is exactly 7. It was NOT truncated to “"+code.slice(0,7)+"” and validated as a code you did not type. Check for two codes run together or an extra character, then Run again.");
   if(raw&&!/^[A-Z0-9]+$/.test(raw))throw new Error("“"+raw+"” contains characters that cannot appear in a PCS code — paste letters/digits only (PCS never uses the letters I or O). Nothing was silently stripped.");
   if(/[IO]/.test(code))throw new Error("ICD-10-PCS never uses the letters I or O (they are too easily confused with 1 and 0) — “"+code+"” cannot be a PCS code. Check whether an I is really a 1, or an O a 0.");
   var out=[MED_PCS_STAMP,""];
   if(code.length===7){
    if(idx.map[code]){out.push(code+" — "+idx.map[code]);out.push("");out.push("Axis breakdown:");for(var i=0;i<7;i++)out.push("  "+(i+1)+". "+MED_PCS_AXES[i]+": "+code[i]+(i===0&&MED_PCS_SECTIONS[code[0]]?" ("+MED_PCS_SECTIONS[code[0]]+")":"")+(i===2&&code[0]==="0"&&MED_PCS_ROOTOPS[code[2]]?" ("+MED_PCS_ROOTOPS[code[2]]+")":""));}
    else out.push(code+" is NOT a valid FY2027 ICD-10-PCS code — no code in the FY2027 file matches all 7 characters. Shorten it and Run again to see the legal next characters.");
    out.push("",MED_DISCLAIMER);return out.join("\n");
   }
   var matches=idx.list.filter(function(c){return c.indexOf(code)===0;});
   if(!matches.length){out.push("No FY2027 PCS code begins with “"+code+"”. Remove the last character and Run again.");out.push("",MED_DISCLAIMER);return out.join("\n");}
   out.push("So far: "+(code||"(nothing yet)")+" — "+matches.length.toLocaleString()+" FY2027 codes begin this way.");
   if(code.length===0)out.push("Type a section character in the Input box and Run again — or keep building here:");
   var pos=code.length;
   out.push("","Position "+(pos+1)+" of 7 — "+MED_PCS_AXES[pos]+". Add one of these to the Input box and Run again:");
   var counts={};matches.forEach(function(c){counts[c[pos]]=(counts[c[pos]]||0)+1;});
   Object.keys(counts).sort().forEach(function(ch){
    var label="";
    if(pos===0&&MED_PCS_SECTIONS[ch])label=" — "+MED_PCS_SECTIONS[ch];
    if(pos===2&&code[0]==="0"&&MED_PCS_ROOTOPS[ch])label=" — "+MED_PCS_ROOTOPS[ch];
    out.push("  "+ch+label+"  ("+counts[ch].toLocaleString()+" codes)");
   });
   if(code.length>=3)out.push("","Example completion under "+code+" (the first in file order — shown only to prove the shape, NOT a suggested code; pick each axis from the documentation): "+matches[0]+" — "+idx.map[matches[0]]);
   out.push("",MED_DISCLAIMER);return out.join("\n");
  });
 }});
