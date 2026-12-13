/* Stackpile tool: compiler-first-follow (Computer Science). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("compiler-first-follow",{id:"compiler-first-follow",cat:"Computer Science",name:"FIRST / FOLLOW & LL(1) Table",desc:"Compute FIRST and FOLLOW sets for a context-free grammar, build the LL(1) parsing table and flag conflicts and left recursion.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ffGrammar">Grammar — one rule per line, alternatives separated by |</label><textarea id="ffGrammar" rows="7">E -> T X\nX -> + T X | eps\nT -> F Y\nY -> * F Y | eps\nF -> ( E ) | id</textarea></div></div><p class="mono">Separate symbols with spaces (id is one terminal above). eps means epsilon (empty). The first rule\u2019s left side is the start symbol; $ is added to its FOLLOW set. Compact form like E-&gt;E+T also works for single-character symbols.</p>',
 noInput:true,
 run:function(){
  var raw=($("ffGrammar").value||"").trim();
  if(!raw)throw new Error("Enter a grammar, one rule per line, e.g. E -> T X");
  var productions=[],nonterms={},order=[];
  function tokenize(s){
    s=s.trim();
    if(!s)return [];
    if(/\s/.test(s))return s.split(/\s+/).filter(Boolean);
    if(s==="eps"||s==="ε")return ["eps"];
    // A bare word that is not a string of known non-terminals is one terminal (id, num).
    if(/^[A-Za-z][A-Za-z0-9_]*$/.test(s)&&!s.split("").every(function(c){return nonterms[c];}))return [s];
    // compact: each char a symbol, but keep X' together
    var toks=[],i=0;
    while(i<s.length){
      if(s.slice(i,i+3)==="eps"){toks.push("eps");i+=3;continue;}
      var ch=s[i];
      if(s[i+1]==="'"){toks.push(ch+"'");i+=2;}else{toks.push(ch);i++;}
    }
    return toks;
  }
  raw.split(/\n/).forEach(function(line){var h=line.split(/->|→|::=/);if(h.length===2){var l=h[0].trim();if(l&&!/\s/.test(l)&&!nonterms[l]){nonterms[l]=1;order.push(l);}}});
  raw.split(/\n/).forEach(function(line,li){
    line=line.trim();if(!line)return;
    var halves=line.split(/->|→|::=/);
    if(halves.length!==2)throw new Error("Line "+(li+1)+" ('"+line+"') must look like: E -> T X | id");
    var lhs=halves[0].trim();
    if(!lhs||/\s/.test(lhs))throw new Error("Line "+(li+1)+": left side '"+lhs+"' must be a single non-terminal.");
    if(!nonterms[lhs]){nonterms[lhs]=1;order.push(lhs);}
    halves[1].split("|").forEach(function(alt){
      var rhs=tokenize(alt);
      if(!rhs.length)throw new Error("Line "+(li+1)+": empty alternative — write eps for epsilon.");
      if(rhs.indexOf("eps")>=0&&rhs.length>1)throw new Error("Line "+(li+1)+": eps cannot be mixed with other symbols in one alternative.");
      productions.push({lhs:lhs,rhs:rhs});
    });
  });
  if(productions.length>60)throw new Error("At most 60 productions.");
  var start=order[0];
  var terminals={};
  productions.forEach(function(p){p.rhs.forEach(function(s){if(s!=="eps"&&!nonterms[s])terminals[s]=1;});});
  var FIRST={},FOLLOW={},nullable={};
  order.forEach(function(nt){FIRST[nt]={};FOLLOW[nt]={};});
  function firstOfSeq(seq){
    var out={},allNullable=true;
    for(var i=0;i<seq.length;i++){
      var s=seq[i];
      if(s==="eps"){continue;}
      if(!nonterms[s]){out[s]=1;allNullable=false;break;}
      Object.keys(FIRST[s]).forEach(function(t){if(t!=="eps")out[t]=1;});
      if(!nullable[s]){allNullable=false;break;}
    }
    if(allNullable)out["eps"]=1;
    return out;
  }
  var changed=true,guard=0;
  while(changed&&guard++<500){
    changed=false;
    productions.forEach(function(p){
      var f=firstOfSeq(p.rhs);
      Object.keys(f).forEach(function(t){if(!FIRST[p.lhs][t]){FIRST[p.lhs][t]=1;changed=true;}});
      if(f["eps"]&&!nullable[p.lhs]){nullable[p.lhs]=1;changed=true;}
    });
  }
  FOLLOW[start]["$"]=1;
  changed=true;guard=0;
  while(changed&&guard++<500){
    changed=false;
    productions.forEach(function(p){
      for(var i=0;i<p.rhs.length;i++){
        var s=p.rhs[i];if(!nonterms[s])continue;
        var rest=p.rhs.slice(i+1),f=firstOfSeq(rest);
        Object.keys(f).forEach(function(t){if(t!=="eps"&&!FOLLOW[s][t]){FOLLOW[s][t]=1;changed=true;}});
        if(!rest.length||f["eps"]){
          Object.keys(FOLLOW[p.lhs]).forEach(function(t){if(!FOLLOW[s][t]){FOLLOW[s][t]=1;changed=true;}});
        }
      }
    });
  }
  function setText(set){var ks=Object.keys(set).sort(function(x,y){if(x==="$")return 1;if(y==="$")return -1;if(x==="eps")return 1;if(y==="eps")return -1;return x<y?-1:1;});return "{ "+ks.join(", ")+" }";}
  function prodText(p){return p.lhs+" -> "+p.rhs.join(" ");}
  // LL(1) table
  var table={},conflicts=[];
  order.forEach(function(nt){table[nt]={};});
  productions.forEach(function(p){
    var f=firstOfSeq(p.rhs),targets={};
    Object.keys(f).forEach(function(t){if(t!=="eps")targets[t]=1;});
    if(f["eps"])Object.keys(FOLLOW[p.lhs]).forEach(function(t){targets[t]=1;});
    Object.keys(targets).forEach(function(t){
      if(table[p.lhs][t]&&table[p.lhs][t]!==prodText(p)){
        conflicts.push("Cell ["+p.lhs+", "+t+"] wants both '"+table[p.lhs][t]+"' and '"+prodText(p)+"'");
        table[p.lhs][t]+="  /  "+prodText(p);
      }else table[p.lhs][t]=prodText(p);
    });
  });
  var leftRec=[];
  productions.forEach(function(p){if(p.rhs[0]===p.lhs)leftRec.push(prodText(p));});
  var termList=Object.keys(terminals).sort().concat(["$"]);
  var out=["Grammar ("+productions.length+" productions, start symbol "+start+"):"];
  productions.forEach(function(p){out.push("  "+prodText(p));});
  out.push("Non-terminals: "+order.join(", ")+"    Terminals: "+Object.keys(terminals).sort().join(", "),
    "Nullable (can derive eps): "+(order.filter(function(nt){return nullable[nt];}).join(", ")||"none"),
    "","=== FIRST sets (terminals that can begin a string derived from the non-terminal) ===");
  order.forEach(function(nt){out.push("FIRST("+nt+") = "+setText(FIRST[nt]));});
  out.push("","=== FOLLOW sets (terminals that can appear immediately after the non-terminal) ===");
  order.forEach(function(nt){out.push("FOLLOW("+nt+") = "+setText(FOLLOW[nt]));});
  out.push("","Rules used: FIRST of a sequence walks symbols while they are nullable; FOLLOW(B) gains FIRST of what follows B, plus FOLLOW of the left side when the rest can vanish. $ (end of input) seeds FOLLOW("+start+").",
    "","=== LL(1) parsing table ===",
    "Row \\ Col   "+termList.map(function(t){return (t+"                ").slice(0,16);}).join(""));
  order.forEach(function(nt){
    out.push((nt+"            ").slice(0,12)+termList.map(function(t){return ((table[nt][t]||"—")+"                ").slice(0,16);}).join(""));
  });
  out.push("");
  if(conflicts.length){
    out.push("LL(1) conflicts ("+conflicts.length+") — this grammar is NOT LL(1):");
    conflicts.forEach(function(c){out.push("  - "+c);});
    out.push("A predictive parser with one lookahead symbol cannot choose between those productions. Left-factor common prefixes, or remove left recursion, then recompute.");
  }else{
    out.push("No conflicts: every table cell holds at most one production, so this grammar IS LL(1) — a predictive recursive-descent parser can parse it with one lookahead symbol.");
  }
  if(leftRec.length){
    out.push("","Left recursion detected: "+leftRec.join(" ; "),
      "A top-down parser would loop forever on these. Rewrite A -> A alpha | beta as A -> beta A' and A' -> alpha A' | eps.");
  }
  out.push("","Limits: FIRST/FOLLOW and the table are exact for the grammar as written, but LL(1)-ness also assumes no ambiguity beyond table conflicts; indirect left recursion (A =>+ A ...) is not separately flagged — it shows up as conflicts/non-termination in practice. Symbols are whitespace-separated tokens; eps is the only epsilon spelling besides ε in compact form.");
  return out.join("\n");
 }});
