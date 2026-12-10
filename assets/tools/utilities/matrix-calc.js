/* Stackpile tool: matrix-calc (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("matrix-calc",{id:"matrix-calc",cat:"Utilities",name:"Matrix Calculator",desc:"Add, subtract and multiply matrices, or transpose, determinant and inverse of one matrix. Write rows separated by semicolons; put the second matrix after a --- line.",
 sample:"1; 2; 3\n4; 5; 6\n---\n7; 8\n9; 10\n11; 12",
 extras:'<label>Operation <select id="mxOp"><option value="mul">A × B (multiply)</option><option value="add">A + B (add)</option><option value="sub">A − B (subtract)</option><option value="trans">Transpose of A</option><option value="det">Determinant of A</option><option value="inv">Inverse of A</option></select></label>',
 run:function(inp){
  function parse(block){
    return block.split(/\n/).map(function(r){return r.trim();}).filter(Boolean).map(function(r){
      return r.split(/[;,\s]+/).filter(function(x){return x!=="";}).map(function(x){var v=parseFloat(x);if(isNaN(v))throw new Error("Not a number: "+x);return v;});
    });
  }
  var parts=inp.split(/\n\s*---\s*\n/);
  var A=parse(parts[0]);if(!A.length)throw new Error("Matrix A is empty.");
  var cols=A[0].length;A.forEach(function(r){if(r.length!==cols)throw new Error("Matrix A rows must all have the same length.");});
  var op=($("mxOp")&&$("mxOp").value)||"mul";
  function fmt(M){return M.map(function(r){return r.map(function(v){return (Math.abs(v)<1e-10?0:v).toFixed(4).replace(/\.?0+$/,"");}).join("  ");}).join("\n");}
  if(op==="trans")return "Transpose of A ("+cols+"×"+A.length+"):\n"+fmt(A[0].map(function(_,c){return A.map(function(r){return r[c];});}));
  if(op==="det"||op==="inv"){
    if(A.length!==cols)throw new Error("Determinant / inverse need a square matrix.");
    var n=A.length,M=A.map(function(r){return r.slice();}),det=1,sign=1;
    for(var c=0;c<n;c++){
      var piv=c;for(var r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[piv][c]))piv=r;
      if(Math.abs(M[piv][c])<1e-12){det=0;break;}
      if(piv!==c){var t=M[c];M[c]=M[piv];M[piv]=t;sign=-sign;}
      det*=M[c][c];
      for(var r2=c+1;r2<n;r2++){var f=M[r2][c]/M[c][c];for(var k=c;k<n;k++)M[r2][k]-=f*M[c][k];}
    }
    det*=sign;
    if(op==="det")return "det(A) = "+(Math.round(det*1e10)/1e10);
    if(Math.abs(det)<1e-12)throw new Error("This matrix is singular (det = 0) — it has no inverse.");
    var aug=A.map(function(r,i){return r.concat(A.map(function(_,j){return i===j?1:0;}));});
    for(var c2=0;c2<n;c2++){
      var p2=c2;for(var r3=c2+1;r3<n;r3++)if(Math.abs(aug[r3][c2])>Math.abs(aug[p2][c2]))p2=r3;
      var tmp=aug[c2];aug[c2]=aug[p2];aug[p2]=tmp;
      var d=aug[c2][c2];for(var k2=0;k2<2*n;k2++)aug[c2][k2]/=d;
      for(var r4=0;r4<n;r4++){if(r4===c2)continue;var f2=aug[r4][c2];for(var k3=0;k3<2*n;k3++)aug[r4][k3]-=f2*aug[c2][k3];}
    }
    return "Inverse of A (det = "+(Math.round(det*1e10)/1e10)+"):\n"+fmt(aug.map(function(r){return r.slice(n);}));
  }
  if(parts.length<2)throw new Error("This operation needs matrix B — add a --- line, then B's rows.");
  var B=parse(parts[1]);var bcols=B[0].length;B.forEach(function(r){if(r.length!==bcols)throw new Error("Matrix B rows must all have the same length.");});
  if(op==="add"||op==="sub"){
    if(A.length!==B.length||cols!==bcols)throw new Error("Add/subtract need both matrices the same size.");
    return (op==="add"?"A + B":"A − B")+":\n"+fmt(A.map(function(r,i){return r.map(function(v,j){return op==="add"?v+B[i][j]:v-B[i][j];});}));
  }
  if(cols!==B.length)throw new Error("Cannot multiply: A's columns ("+cols+") must equal B's rows ("+B.length+").");
  return "A × B ("+A.length+"×"+bcols+"):\n"+fmt(A.map(function(r){return B[0].map(function(_,j){return r.reduce(function(s,v,k){return s+v*B[k][j];},0);});}));
 }});
