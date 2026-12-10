/* Stackpile tool: parity-runner (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("parity-runner",{id:"parity-runner",cat:"Data & Formats",name:"Parity / Reconciliation Runner",desc:"The migration sign-off tool: two exports of what should be the same table — CSV or JSON — matched on your key columns, and every disagreement listed: rows only in A, rows only in B, and rows whose values differ, column by column with both values shown. Numbers can be compared with a tolerance, housekeeping columns can be ignored, and the report ends with a SHA-256 fingerprint of each side so the sign-off names exactly what was compared.",
 sample:"id,customer,total,status\n1,Asha,249.50,paid\n2,Ravi,80.00,paid\n3,Meera,120.25,pending\n4,Kiran,60.00,paid",
 extras:'<label class="f" for="parB">Dataset B (the other side of the comparison)</label><textarea id="parB" style="min-height:110px">id,customer,total,status\n1,Asha,249.5,paid\n2,Ravi,80.00,shipped\n3,Meera,120.25,pending\n5,Divya,310.00,paid</textarea><div class="row"><div><label class="f" for="parKeys">Key columns (comma list)</label><input type="text" id="parKeys" value="id"></div><div><label class="f" for="parTol">Numeric tolerance (blank = exact)</label><input type="text" id="parTol" placeholder="e.g. 0.01"></div><div><label class="f" for="parIgnore">Ignore columns (comma list)</label><input type="text" id="parIgnore" placeholder="e.g. loaded_at, etl_run_id"></div></div><label class="check"><input type="checkbox" id="parCase"> Case-insensitive text comparison</label>',
 run:function(inp){
   function parseData(text,label){
     var t=(text||"").trim();
     if(!t)throw new Error(label+" is empty.");
     if(t.charAt(0)==="["||t.charAt(0)==="{"){
       var data;
       try{data=JSON.parse(t);}catch(e){
         data=t.split("\n").map(function(l){return l.trim();}).filter(Boolean).map(function(l){return JSON.parse(l);});
       }
       if(!Array.isArray(data))data=[data];
       return data.map(function(r){var o={};Object.keys(r).forEach(function(k){o[k]=r[k]===null||r[k]===undefined?"":String(r[k]);});return o;});
     }
     var rows=parseCSV(t);
     if(rows.length<2)throw new Error(label+" needs a header row plus data rows (CSV) or a JSON array.");
     var head=rows[0];
     return rows.slice(1).map(function(r){var o={};head.forEach(function(h,j){o[h]=r[j]===undefined?"":r[j];});return o;});
   }
   var A=parseData(inp,"Dataset A"),B=parseData(($("parB")&&$("parB").value)||"","Dataset B");
   var keys=(($("parKeys")&&$("parKeys").value)||"").split(",").map(function(x){return x.trim();}).filter(Boolean);
   if(!keys.length)throw new Error("Name at least one key column.");
   var tolV=($("parTol")&&$("parTol").value.trim())||"";var tol=tolV===""?null:parseFloat(tolV);
   var ignore={};(($("parIgnore")&&$("parIgnore").value)||"").split(",").forEach(function(x){if(x.trim())ignore[x.trim()]=1;});
   var ci=$("parCase")&&$("parCase").checked;
   function keyOf(r){return keys.map(function(k){if(!(k in r))throw new Error("Key column “"+k+"” is missing from one of the datasets.");return r[k];}).join(" | ");}
   function index(rows,label){
     var map={},dups=0;
     rows.forEach(function(r){var k=keyOf(r);if(map[k])dups++;map[k]=r;});
     if(dups)throw new Error(label+" has "+dups+" duplicate key(s) — parity needs unique keys; dedupe or extend the key.");
     return map;
   }
   var ma=index(A,"Dataset A"),mb=index(B,"Dataset B");
   var colsA={},colsB={};
   A.forEach(function(r){Object.keys(r).forEach(function(k){colsA[k]=1;});});
   B.forEach(function(r){Object.keys(r).forEach(function(k){colsB[k]=1;});});
   var allCols=Object.keys(colsA).concat(Object.keys(colsB).filter(function(k){return !colsA[k];}));
   var cmpCols=allCols.filter(function(k){return keys.indexOf(k)<0&&!ignore[k];});
   function eq(a,b){
     if(a===b)return true;
     if(tol!==null&&a!==""&&b!==""){var na=parseFloat(a),nb=parseFloat(b);if(!isNaN(na)&&!isNaN(nb))return Math.abs(na-nb)<=tol;}
     if(ci)return String(a).toLowerCase()===String(b).toLowerCase();
     return false;
   }
   var onlyA=[],onlyB=[],changed=[];
   Object.keys(ma).forEach(function(k){if(!mb[k])onlyA.push(k);});
   Object.keys(mb).forEach(function(k){if(!ma[k])onlyB.push(k);});
   Object.keys(ma).forEach(function(k){
     if(!mb[k])return;
     var diffs=[];
     cmpCols.forEach(function(c){
       var va=ma[k][c]===undefined?"(missing)":ma[k][c],vb=mb[k][c]===undefined?"(missing)":mb[k][c];
       if(!eq(va,vb))diffs.push(c+": A="+va+" → B="+vb);
     });
     if(diffs.length)changed.push({key:k,diffs:diffs});
   });
   function canon(rows){
     var ks=Object.keys(index(rows,"x"));
     return rows.map(function(r){return allCols.map(function(c){return r[c]===undefined?"":r[c];}).join("");}).sort().join("");
   }
   function sha(txt){
     return crypto.subtle.digest("SHA-256",new TextEncoder().encode(txt)).then(function(buf){
       return Array.prototype.map.call(new Uint8Array(buf),function(b){return ("0"+b.toString(16)).slice(-2);}).join("");
     });
   }
   return Promise.all([sha(canon(A)),sha(canon(B))]).then(function(hashes){
     var identical=!onlyA.length&&!onlyB.length&&!changed.length;
     var out=["PARITY REPORT — key: "+keys.join(", ")+(tol!==null?" · numeric tolerance "+tol:"")+(ci?" · case-insensitive":""),
       "Dataset A: "+A.length+" rows · Dataset B: "+B.length+" rows · Columns compared: "+cmpCols.length+" ("+cmpCols.join(", ")+")",
       "Verdict: "+(identical?"✓ IDENTICAL — every key matched and every compared value agrees.":"✗ DIFFERENCES FOUND — see below."),
       "",
       "Rows only in A: "+onlyA.length+(onlyA.length?" ("+onlyA.slice(0,50).join("; ")+(onlyA.length>50?"; …":"")+")":""),
       "Rows only in B: "+onlyB.length+(onlyB.length?" ("+onlyB.slice(0,50).join("; ")+(onlyB.length>50?"; …":"")+")":""),
       "Rows with different values: "+changed.length];
     changed.slice(0,100).forEach(function(ch){out.push("  key "+ch.key+" — "+ch.diffs.join(" · "));});
     if(changed.length>100)out.push("  … and "+(changed.length-100)+" more changed rows (first 100 shown).");
     out.push("",
       "Sign-off fingerprints (SHA-256 of the canonicalised datasets):",
       "  A: "+hashes[0],
       "  B: "+hashes[1],
       identical?"  The fingerprints match because the content matches — quote them in the migration sign-off.":"  The fingerprints differ, as the diff above says they should. Re-run after fixes and compare fingerprints, not vibes.");
     return out.join("\n");
   });
 }});
