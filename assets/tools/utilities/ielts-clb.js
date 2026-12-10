/* Stackpile tool: ielts-clb (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ielts-clb",{id:"ielts-clb",cat:"Utilities",name:"IELTS ⇄ CLB Converter",desc:"Convert between IELTS band scores and Canadian Language Benchmark (CLB) levels, per skill — the table IRCC publishes for immigration programmes. Listening, reading, writing and speaking each convert differently (a 6.0 in listening is not the same CLB as a 6.0 in reading), so pick the skill. Always confirm against the current official table before filing anything.",
 sample:"7.5",
 extras:'<div class="row"><div><label class="f" for="icSkill">Skill</label><select id="icSkill"><option value="listening">Listening</option><option value="reading">Reading</option><option value="writing">Writing</option><option value="speaking">Speaking</option></select></div></div><label class="check"><input type="checkbox" id="icRev"> Input is a CLB level — convert to the IELTS range instead</label>',
 run:function(inp){
   var skill=($("icSkill")&&$("icSkill").value)||"listening";
   // IRCC equivalency: CLB -> [min IELTS, max IELTS]
   var TABLE={
     listening:{10:[8.5,9.0],9:[8.0,8.0],8:[7.5,7.5],7:[6.0,7.0],6:[5.5,5.5],5:[5.0,5.0],4:[4.5,4.5]},
     reading:{10:[8.0,9.0],9:[7.0,7.5],8:[6.5,6.5],7:[6.0,6.0],6:[5.0,5.5],5:[4.0,4.5],4:[3.5,3.5]},
     writing:{10:[7.5,9.0],9:[7.0,7.0],8:[6.5,6.5],7:[6.0,6.0],6:[5.5,5.5],5:[5.0,5.0],4:[4.0,4.0]},
     speaking:{10:[7.5,9.0],9:[7.0,7.0],8:[6.5,6.5],7:[6.0,6.0],6:[5.5,5.5],5:[5.0,5.0],4:[4.0,4.0]}
   };
   var tab=TABLE[skill];
   if($("icRev")&&$("icRev").checked){
     var clb=parseInt(inp.trim(),10);
     if(!tab[clb])throw new Error("Enter a CLB level between 4 and 10.");
     var r=tab[clb];
     return "CLB "+clb+" ("+skill+") = IELTS "+(r[0]===r[1]?r[0].toFixed(1):r[0].toFixed(1)+" – "+r[1].toFixed(1));
   }
   var score=parseFloat(inp.trim());
   if(isNaN(score)||score<0||score>9)throw new Error("Enter an IELTS band score between 0 and 9 (halves like 7.5 are fine).");
   var found=null;
   Object.keys(tab).forEach(function(k){
     var r=tab[k];
     if(score>=r[0]&&score<=r[1])found=k;
   });
   if(!found)return "IELTS "+score.toFixed(1)+" in "+skill+" is below CLB 4 — it does not reach the lowest level on the IRCC table.";
   return "IELTS "+score.toFixed(1)+" ("+skill+") = CLB "+found+"\n\nPer the IRCC-published equivalency table; programmes set their own minimums per skill, and Express Entry uses all four skills separately.";
 }});
