/* Stackpile tool: dbms-normalisation (Computer Science). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dbms-normalisation",{id:"dbms-normalisation",cat:"Computer Science",name:"DBMS Normalisation Checker",desc:"Attribute closure, candidate keys, prime attributes and 2NF/3NF/BCNF violation checks from your functional dependencies.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="dbAttrs">Attributes (space or comma separated)</label><input type="text" id="dbAttrs" value="A B C D"></div><div><label class="f" for="dbClosureOf">Closure of (optional)</label><input type="text" id="dbClosureOf" value="A"></div></div><div class="row"><div><label class="f" for="dbFds">Functional dependencies — one per line</label><textarea id="dbFds" rows="5">A -> B\nB -> C\nA -> D</textarea></div></div><p class="mono">Single-letter attributes can be written compactly: AB -&gt; C means {A,B} determines C. Multi-letter names need spaces/commas: StudentID, CourseID -&gt; Grade.</p>',
 noInput:true,
 run:function(){
  function parseAttrs(s,what){
    s=(s||"").trim();if(!s)return [];
    var parts;
    if(/[\s,]/.test(s))parts=s.split(/[\s,]+/).filter(Boolean);
    else parts=s.split("");
    var seen={},out=[];
    parts.forEach(function(p){if(!seen[p]){seen[p]=1;out.push(p);}});
    return out;
  }
  var attrs=parseAttrs($("dbAttrs").value,"attributes");
  if(attrs.length<2)throw new Error("Enter at least 2 attributes, e.g. A B C D");
  if(attrs.length>12)throw new Error("At most 12 attributes — candidate-key search checks every subset (2^n).");
  var attrSet={};attrs.forEach(function(a){attrSet[a]=1;});
  var raw=($("dbFds").value||"").trim();
  if(!raw)throw new Error("Enter at least one functional dependency, e.g. A -> B");
  var fds=[];
  raw.split(/\n/).forEach(function(line,i){
    line=line.trim();if(!line)return;
    var halves=line.split(/->|→|=>/);
    if(halves.length!==2)throw new Error("Line "+(i+1)+" ('"+line+"') must look like X -> Y.");
    var lhs=parseAttrs(halves[0]),rhs=parseAttrs(halves[1]);
    if(!lhs.length||!rhs.length)throw new Error("Line "+(i+1)+" ('"+line+"') has an empty side.");
    lhs.concat(rhs).forEach(function(a){if(!attrSet[a])throw new Error("Attribute '"+a+"' in line "+(i+1)+" is not in your attribute list ("+attrs.join(", ")+").");});
    rhs.forEach(function(r){if(lhs.indexOf(r)<0)fds.push({lhs:lhs,rhs:r,src:line});});
  });
  if(!fds.length)throw new Error("All your FDs are trivial (X -> X). Add a dependency that determines something new.");
  function closure(seed){
    var have={};seed.forEach(function(a){have[a]=1;});
    var changed=true,steps=[];
    while(changed){
      changed=false;
      fds.forEach(function(fd){
        if(!have[fd.rhs]&&fd.lhs.every(function(a){return have[a];})){
          have[fd.rhs]=1;changed=true;
          steps.push("  "+fd.lhs.join("")+" -> "+fd.rhs+" fires, add "+fd.rhs+"  => {"+attrs.filter(function(a){return have[a];}).join(", ")+"}");
        }
      });
    }
    return {set:attrs.filter(function(a){return have[a];}),steps:steps};
  }
  function isSuperkey(seed){return closure(seed).set.length===attrs.length;}
  function subsets(arr){
    var out=[[]];
    arr.forEach(function(a){var cur=out.slice();cur.forEach(function(s){out.push(s.concat([a]));});});
    return out;
  }
  var allSubsets=subsets(attrs).filter(function(s){return s.length;})
    .sort(function(x,y){return x.length-y.length;});
  var keys=[];
  allSubsets.forEach(function(s){
    if(keys.some(function(k){return k.every(function(a){return s.indexOf(a)>=0;});}))return;
    if(isSuperkey(s))keys.push(s);
  });
  var prime={};keys.forEach(function(k){k.forEach(function(a){prime[a]=1;});});
  var primeList=attrs.filter(function(a){return prime[a];});
  var nonPrime=attrs.filter(function(a){return !prime[a];});
  var out=["Relation R("+attrs.join(", ")+")","FDs: "+fds.map(function(f){return f.lhs.join("")+" -> "+f.rhs;}).join("   "),"",
    "=== Candidate keys ===",
    "A candidate key determines every attribute and is minimal. Checked all "+allSubsets.length+" non-empty subsets via closure:",
    keys.map(function(k){return "{"+k.join(", ")+"}";}).join("   "),
    "Prime attributes (in some candidate key): "+(primeList.join(", ")||"none"),
    "Non-prime attributes: "+(nonPrime.join(", ")||"none")];
  var closureSeed=parseAttrs($("dbClosureOf").value);
  if(closureSeed.length){
    closureSeed.forEach(function(a){if(!attrSet[a])throw new Error("Closure attribute '"+a+"' is not in your attribute list.");});
    var cl=closure(closureSeed);
    out.push("","=== Closure of {"+closureSeed.join(", ")+"} ===","Start: {"+closureSeed.join(", ")+"}");
    cl.steps.forEach(function(s){out.push(s);});
    out.push("{"+closureSeed.join(", ")+"}+ = {"+cl.set.join(", ")+"}"+(cl.set.length===attrs.length?"  — determines everything, so it is a superkey.":"  — does not determine "+attrs.filter(function(a){return cl.set.indexOf(a)<0;}).join(", ")+"."));
  }
  // Violations. Check every FD X->A (non-trivial, A non-prime etc.) plus partial deps from key subsets.
  var v2=[],v3=[],vB=[];
  fds.forEach(function(fd){
    var superkey=isSuperkey(fd.lhs);
    if(!superkey)vB.push(fd.lhs.join("")+" -> "+fd.rhs+" : {"+fd.lhs.join(", ")+"} is not a superkey");
    if(!superkey&&!prime[fd.rhs])v3.push(fd.lhs.join("")+" -> "+fd.rhs+" : LHS is not a superkey and "+fd.rhs+" is non-prime");
  });
  // 2NF: non-prime attribute determined by a proper subset of some candidate key
  var seenV2={};
  keys.forEach(function(key){
    subsets(key).filter(function(s){return s.length&&s.length<key.length;}).forEach(function(sub){
      var cl=closure(sub).set;
      cl.forEach(function(a){
        if(!prime[a]&&sub.indexOf(a)<0){
          var msg="{"+sub.join(", ")+"} -> "+a+" : partial dependency on candidate key {"+key.join(", ")+"} ("+a+" is non-prime)";
          if(!seenV2[msg]){seenV2[msg]=1;v2.push(msg);}
        }
      });
    });
  });
  out.push("","=== Normal form checks ===",
    "1NF: assumed — every attribute holds one atomic value. This tool cannot verify that from FDs; repeating groups / multi-valued cells would break 1NF regardless of the checks below.");
  function section(name,viol,okText){
    out.push("",name+": "+(viol.length?"VIOLATED":"satisfied"));
    if(viol.length)viol.forEach(function(v){out.push("  - "+v);});
    else out.push("  "+okText);
  }
  section("2NF (no partial dependency of a non-prime attribute on part of a key)",v2,
    keys.every(function(k){return k.length===1;})?"All candidate keys are single attributes, so partial dependency is impossible.":"No non-prime attribute is determined by a proper subset of any candidate key.");
  section("3NF (for every X -> A: X is a superkey, or A is prime)",v3,"Every FD either has a superkey on the left or determines a prime attribute.");
  section("BCNF (for every X -> A: X is a superkey)",vB,"Every determinant is a superkey — no redundancy from FDs remains.");
  var highest=v2.length?"1NF":(v3.length?"2NF":(vB.length?"3NF":"BCNF"));
  out.push("","Highest normal form satisfied: "+highest);
  if(highest!=="BCNF"){
    out.push("","What to do next:",
      v2.length?"  2NF fix: move each partially-dependent attribute into its own relation keyed by the subset that determines it.":null,
      v3.length?"  3NF fix: split off the violating determinant — e.g. for X -> A create R1(X, A) and keep X as a foreign key in the original. This removes transitive redundancy while preserving dependencies.":null,
      (!v3.length&&vB.length)?"  BCNF fix: decompose on the violating FD X -> A into R1(X, A) and R2(R - {A}). Warning: BCNF decomposition can lose dependency preservation — check that every original FD is still enforceable in one relation.":null
    );
    out=out.filter(function(l){return l!==null;});
  }else{
    out.push("This schema is in BCNF: every determinant is a candidate key, so FD-based redundancy (update/insert/delete anomalies from these FDs) is eliminated.");
  }
  out.push("","Limits: checks the FDs you listed (and what they imply via closure for keys/2NF); it does not compute a minimal cover, a full decomposition, or 4NF/5NF (multivalued/join dependencies). If an FD is missing from your list, the verdict can be too generous — the tool can only judge the dependencies it is given.");
  return out.join("\n");
 }});
