/* Stackpile tool: molar-mass (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("molar-mass",{id:"molar-mass",cat:"Utilities",name:"Molar Mass Calculator",desc:"The molar mass of a chemical formula — brackets, subscripts and hydrates (CuSO4·5H2O) included — with the per-element breakdown, from standard atomic weights.",
 sample:"C6H12O6",
 run:function(inp){
  var M={H:1.008,He:4.003,Li:6.94,Be:9.012,B:10.81,C:12.011,N:14.007,O:15.999,F:18.998,Ne:20.18,Na:22.99,Mg:24.305,Al:26.982,Si:28.085,P:30.974,S:32.06,Cl:35.45,Ar:39.948,K:39.098,Ca:40.078,Cr:51.996,Mn:54.938,Fe:55.845,Co:58.933,Ni:58.693,Cu:63.546,Zn:65.38,Br:79.904,Ag:107.87,Sn:118.71,I:126.9,Ba:137.33,Pt:195.08,Au:196.97,Hg:200.59,Pb:207.2,Ti:47.867,V:50.942,Se:78.971,Sr:87.62,Mo:95.95,Cd:112.41,Sb:121.76,W:183.84,Bi:208.98,U:238.03};
  var s=(inp||"").replace(/\s+/g,"");
  if(!s)throw new Error("Enter a formula, e.g. C6H12O6 or Ca(OH)2.");
  function parseSegment(seg){
   var i=0;
   function num(){var st="";while(i<seg.length&&/\d/.test(seg[i]))st+=seg[i++];return st?parseInt(st,10):1;}
   function group(){var counts={};
    while(i<seg.length&&seg[i]!==")"){
     if(seg[i]==="("){i++;var sub=group();if(seg[i]!==")")throw new Error("Unbalanced brackets in "+seg);i++;var m=num();Object.keys(sub).forEach(function(k){counts[k]=(counts[k]||0)+sub[k]*m;});}
     else{var el=seg[i++];if(seg[i]&&/[a-z]/.test(seg[i]))el+=seg[i++];if(!M[el])throw new Error("Element not in this tool's table: "+el);var n=num();counts[el]=(counts[el]||0)+n;}
    }
    return counts;}
   var coef=num();var counts=group();
   if(i<seg.length)throw new Error("Could not parse: "+seg);
   Object.keys(counts).forEach(function(k){counts[k]*=coef;});
   return counts;
  }
  var total={};
  s.split(/[·.]/).filter(Boolean).forEach(function(seg){var c=parseSegment(seg);Object.keys(c).forEach(function(k){total[k]=(total[k]||0)+c[k];});});
  var mass=0,lines=[];
  Object.keys(total).sort().forEach(function(el){var part=total[el]*M[el];mass+=part;lines.push("  "+el+" × "+total[el]+" = "+part.toFixed(3));});
  return ["Molar mass of "+s+": "+mass.toFixed(3)+" g/mol","","Breakdown:"].concat(lines).concat(["","Standard atomic weights, rounded to three decimals. Hydrates: join the parts with a middle dot, as in CuSO4·5H2O."]).join("\n");
 }});
