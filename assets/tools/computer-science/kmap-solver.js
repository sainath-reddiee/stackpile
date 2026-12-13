/* Stackpile tool: kmap-solver (Computer Science). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("kmap-solver",{id:"kmap-solver",cat:"Computer Science",name:"Karnaugh Map Solver",desc:"2-4 variable K-map with minterms and don't cares: prime implicants, grouping, and minimised SOP and POS expressions.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="kmVars">Variables</label><select id="kmVars"><option value="2">2 (A, B)</option><option value="3" selected>3 (A, B, C)</option><option value="4">4 (A, B, C, D)</option></select></div><div><label class="f" for="kmMinterms">Minterms where F = 1</label><input type="text" id="kmMinterms" value="1 3 5 7"></div><div><label class="f" for="kmDont">Don\u2019t cares (optional)</label><input type="text" id="kmDont" value=""></div></div><p class="mono">A is the most significant bit: minterm 5 in 3 variables is 101 = A B\u2019 C. Example above simplifies to F = C.</p>',
 noInput:true,
 run:function(){
  var n=parseInt(($("kmVars")&&$("kmVars").value)||"3",10);
  if(!(n>=2&&n<=4))throw new Error("Variables must be 2, 3 or 4.");
  var names=["A","B","C","D"].slice(0,n),max=Math.pow(2,n);
  function parseList(raw,what){
    raw=(raw||"").trim();if(!raw)return [];
    var vals=raw.split(/[\s,]+/).filter(Boolean).map(Number);
    vals.forEach(function(v){
      if(!isFinite(v)||Math.floor(v)!==v||v<0||v>=max)throw new Error(what+": '"+v+"' is not a valid cell for "+n+" variables (allowed 0-"+(max-1)+").");
    });
    return vals.filter(function(v,i){return vals.indexOf(v)===i;}).sort(function(x,y){return x-y;});
  }
  var minterms=parseList($("kmMinterms").value,"Minterms");
  var dont=parseList($("kmDont").value,"Don't cares");
  var overlap=minterms.filter(function(v){return dont.indexOf(v)>=0;});
  if(overlap.length)throw new Error("Cell(s) "+overlap.join(", ")+" listed as both minterm and don't care — pick one.");
  var zeros=[];for(var i=0;i<max;i++)if(minterms.indexOf(i)<0&&dont.indexOf(i)<0)zeros.push(i);
  function bits(v){var s=v.toString(2);while(s.length<n)s="0"+s;return s;}
  // Quine-McCluskey prime implicants for a set of required cells + don't cares
  function primeImplicants(required,dc){
    var terms=required.concat(dc).map(function(v){return {bits:bits(v),cells:[v],used:false};});
    var primes=[];
    while(terms.length){
      var next=[],seenNext={};
      terms.forEach(function(t){t.used=false;});
      for(var i=0;i<terms.length;i++)for(var j=i+1;j<terms.length;j++){
        var x=terms[i].bits,y=terms[j].bits,diff=-1,ok=true;
        for(var b=0;b<n;b++)if(x[b]!==y[b]){if(diff>=0||x[b]==="-"||y[b]==="-"){ok=false;break;}diff=b;}
        if(ok&&diff>=0){
          terms[i].used=terms[j].used=true;
          var nb=x.slice(0,diff)+"-"+x.slice(diff+1);
          if(!seenNext[nb]){seenNext[nb]=1;next.push({bits:nb,cells:terms[i].cells.concat(terms[j].cells).filter(function(v,idx,arr){return arr.indexOf(v)===idx;}),used:false});}
        }
      }
      terms.forEach(function(t){if(!t.used)primes.push(t);});
      terms=next;
    }
    // keep only primes covering at least one required cell
    return primes.filter(function(p){return p.cells.some(function(c){return required.indexOf(c)>=0;});});
  }
  function termText(p,negateAll){
    var parts=[];
    for(var b=0;b<n;b++){
      if(p.bits[b]==="-")continue;
      var isOne=p.bits[b]==="1";
      if(negateAll)isOne=!isOne;
      parts.push(names[b]+(isOne?"":"'"));
    }
    return parts.length?parts.join(""):"1";
  }
  function literals(p){return p.bits.split("").filter(function(c){return c!=="-";}).length;}
  function solve(required,dc){
    if(!required.length)return {expr:"0",groups:[],primes:[]};
    var primes=primeImplicants(required,dc);
    // exact minimum cover: fewest terms, then fewest literals (search is tiny for <=4 vars)
    var best=null;
    function search(idx,chosen,covered){
      if(best&&(chosen.length>best.length))return;
      if(required.every(function(c){return covered[c];})){
        var lit=chosen.reduce(function(s,p){return s+literals(p);},0);
        if(!best||chosen.length<best.length||(chosen.length===best.length&&lit<best.lit))best={list:chosen.slice(),length:chosen.length,lit:lit};
        return;
      }
      if(idx>=primes.length)return;
      if(best&&chosen.length>=best.length)return;
      var p=primes[idx],newCov={};Object.keys(covered).forEach(function(k){newCov[k]=1;});
      p.cells.forEach(function(c){newCov[c]=1;});
      chosen.push(p);search(idx+1,chosen,newCov);chosen.pop();
      search(idx+1,chosen,covered);
    }
    search(0,[],{});
    var groups=best.list.map(function(p){
      return {term:termText(p,false),cells:p.cells.filter(function(c){return required.indexOf(c)>=0;}).sort(function(x,y){return x-y;}),
        dcCells:p.cells.filter(function(c){return dc.indexOf(c)>=0;}),size:p.cells.length};
    }).sort(function(x,y){return y.size-x.size;});
    var expr=best.list.map(function(p){return termText(p,false);}).join(" + ");
    if(expr==="1"||best.list.some(function(p){return literals(p)===0;}))expr="1";
    return {expr:expr,groups:groups,primes:primes,chosen:best.list};
  }
  var sop=solve(minterms,dont);
  // POS: solve for F' over the zero cells, then apply De Morgan
  var posExpr,posGroups=[];
  if(!zeros.length){posExpr="1";}
  else if(!minterms.length&&!dont.length){posExpr="0";}
  else{
    var comp=solve(zeros,dont);
    if(comp.expr==="1")posExpr="0";
    else{
      posExpr=comp.chosen.map(function(p){
        var lits=[];
        for(var b=0;b<n;b++){if(p.bits[b]==="-")continue;lits.push(names[b]+(p.bits[b]==="1"?"'":""));}
        return lits.length===1?lits[0]:"("+lits.join(" + ")+")";
      }).join(" · ");
      posGroups=comp.groups;
    }
  }
  // K-map grid in Gray-code order
  function gray(k){return k^(k>>1);}
  function cellChar(v){return minterms.indexOf(v)>=0?"1":(dont.indexOf(v)>=0?"X":"0");}
  var rowVars=n===2?1:2,colVars=n-rowVars;
  var rowNames=names.slice(0,rowVars).join(""),colNames=names.slice(rowVars).join("");
  var grid=["      "+colNames+" = "+Array.apply(null,{length:Math.pow(2,colVars)}).map(function(_,c){var s=gray(c).toString(2);while(s.length<colVars)s="0"+s;return s;}).join("   ")];
  for(var r=0;r<Math.pow(2,rowVars);r++){
    var rb=gray(r).toString(2);while(rb.length<rowVars)rb="0"+rb;
    var cells=[];
    for(var c2=0;c2<Math.pow(2,colVars);c2++){
      var v=(gray(r)<<colVars)|gray(c2);
      cells.push(cellChar(v)+" (m"+v+")");
    }
    grid.push(rowNames+"="+rb+"   "+cells.join("  "));
  }
  var out=["Karnaugh map — "+n+" variables ("+names.join(", ")+"), A = most significant bit",
    "F = Σm("+minterms.join(", ")+")"+(dont.length?" + Σd("+dont.join(", ")+")":""),
    "Zero cells: "+(zeros.length?zeros.join(", "):"none"),"",
    "=== Map (Gray-code order, so neighbours differ in one bit; edges wrap around) ==="];
  grid.forEach(function(g){out.push(g);});
  out.push("","=== Grouping (largest groups first; don't cares may be used but need not be covered) ===");
  if(!minterms.length)out.push("No minterms: F is identically 0 (don't cares alone cannot make it 1).");
  sop.groups.forEach(function(g,i){
    out.push("Group "+(i+1)+": cells {"+g.cells.join(", ")+"}"+(g.dcCells.length?" + don't care {"+g.dcCells.join(", ")+"}":"")+"  (size "+g.size+")  ->  "+g.term);
  });
  if(sop.primes&&sop.primes.length){
    out.push("","All prime implicants: "+sop.primes.map(function(p){return termText(p,false);}).join(", "),
      "Chosen cover is minimum: fewest product terms, then fewest literals (exact search, not greedy).");
  }
  out.push("","=== Minimised expressions ===",
    "SOP:  F = "+sop.expr,
    "POS:  F = "+posExpr);
  if(posGroups.length){
    out.push("","POS came from grouping the 0-cells (F' = "+posGroups.map(function(g){return g.term;}).join(" + ")+") and applying De Morgan: each product term becomes a sum with every literal complemented.");
  }
  out.push("","Check: substitute any minterm's bits into the SOP — at least one product term must be 1; substitute any zero cell — every term must be 0.",
    "","Limits: 2-4 variables, single output. Minimum cover can have ties (different groupings, same cost) — this shows one minimum. Don't cares are treated as free choices; if a don't-care input can actually occur, it must be specified as 0 or 1 instead.");
  return out.join("\n");
 }});
