/* Stackpile tool: gpa-calc (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("gpa-calc",{id:"gpa-calc",cat:"Utilities",name:"GPA Calculator",desc:"Weighted GPA on the US 4.0 scale from course, credit and grade lines — letter grades and percentages both accepted. Grading scales vary by school and country; the conversion used is printed with the result.",
 sample:"Data Structures, 4, A\nCalculus II, 4, B+\nEnglish Composition, 3, A-\nPhysics Lab, 1, 95",
 run:function(inp){
  var scale={"A+":4.0,"A":4.0,"A-":3.7,"B+":3.3,"B":3.0,"B-":2.7,"C+":2.3,"C":2.0,"C-":1.7,"D+":1.3,"D":1.0,"D-":0.7,"F":0.0};
  function pct(p){if(p>=93)return 4.0;if(p>=90)return 3.7;if(p>=87)return 3.3;if(p>=83)return 3.0;if(p>=80)return 2.7;if(p>=77)return 2.3;if(p>=73)return 2.0;if(p>=70)return 1.7;if(p>=67)return 1.3;if(p>=65)return 1.0;return 0.0;}
  var lines=inp.split(/\n/).map(function(x){return x.trim();}).filter(Boolean);
  var tp=0,tc=0,out=["Course — credits × grade points = quality points",""];
  lines.forEach(function(l){
    var p=l.split(/[,\t|]/).map(function(x){return x.trim();});
    if(p.length<3)throw new Error("Each line needs: course, credits, grade — e.g. \"Calculus, 4, B+\". Bad line: "+l);
    var cr=parseFloat(p[1]);if(!(cr>0))throw new Error("Credits must be a positive number: "+l);
    var g=p[2].toUpperCase().replace(/\s+/g,"");var pts;
    if(/^\d+(\.\d+)?%?$/.test(g))pts=pct(parseFloat(g));
    else if(scale[g]!==undefined)pts=scale[g];
    else throw new Error("Grade not recognised (use A, A-, B+, … or a percentage): "+p[2]);
    var q=cr*pts;tp+=q;tc+=cr;
    out.push(p[0]+" — "+cr+" × "+pts.toFixed(1)+" = "+q.toFixed(2));
  });
  if(!tc)throw new Error("No courses found.");
  var gpa=tp/tc;
  out.push("","Total credits: "+tc,"Total quality points: "+tp.toFixed(2),"GPA: "+gpa.toFixed(3)+"  (≈ "+gpa.toFixed(2)+" / 4.0)","","Scale used: A 4.0 · A- 3.7 · B+ 3.3 · B 3.0 · B- 2.7 · C+ 2.3 · C 2.0 · C- 1.7 · D+ 1.3 · D 1.0 · F 0. Percentages: 93+ = 4.0, 90 = 3.7, 87 = 3.3, 83 = 3.0, 80 = 2.7, 77 = 2.3, 73 = 2.0, 70 = 1.7, 67 = 1.3, 65 = 1.0. Your school's scale may differ — check its handbook before quoting this.");
  return out.join("\n");
 }});
