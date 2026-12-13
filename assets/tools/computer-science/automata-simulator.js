/* Stackpile tool: automata-simulator (Computer Science). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("automata-simulator",{id:"automata-simulator",cat:"Computer Science",name:"DFA / NFA Simulator",desc:"Simulate a DFA or NFA (with epsilon transitions) step by step, or build an NFA from a regular expression via Thompson construction and test strings against it.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="auMode">Define the machine by</label><select id="auMode"><option value="transitions">Transitions (DFA / NFA)</option><option value="regex">Regular expression</option></select></div><div><label class="f" for="auInput">Input string to test</label><input type="text" id="auInput" value="aa"></div></div><div class="row"><div><label class="f" for="auStart">Start state</label><input type="text" id="auStart" value="q0"></div><div><label class="f" for="auAccept">Accepting state(s)</label><input type="text" id="auAccept" value="q0"></div></div><div class="row"><div><label class="f" for="auTrans">Transitions — one per line: from, symbol, to (use eps for epsilon)</label><textarea id="auTrans" rows="5">q0,a,q1\nq1,a,q0\nq0,b,q0\nq1,b,q1</textarea></div></div><div class="row"><div><label class="f" for="auRegex">Regular expression (regex mode; supports | * + ? and brackets)</label><input type="text" id="auRegex" value="(a|b)*abb"></div></div><p class="mono">Default machine accepts strings over {a,b} with an even number of a\u2019s. In regex mode the transition fields are ignored.</p>',
 noInput:true,
 run:function(){
  var mode=($("auMode")&&$("auMode").value)||"transitions";
  var input=($("auInput").value||"");
  if(input.length>100)throw new Error("Input string is too long (max 100 symbols) for a readable trace.");
  var trans=[],start,acceptSet={},machineDesc="";
  if(mode==="regex"){
    var re=($("auRegex").value||"").trim();
    if(!re)throw new Error("Enter a regular expression, e.g. (a|b)*abb");
    if(re.length>60)throw new Error("Regular expression too long (max 60 characters) for a readable NFA.");
    // Thompson construction
    var counter=0;
    function newState(){return "s"+(counter++);}
    function addTrans(from,sym,to){trans.push({from:from,sym:sym,to:to});}
    var pos=0;
    function peek(){return re[pos];}
    function parseAlt(){
      var left=parseConcat();
      while(peek()==="|"){pos++;var right=parseConcat();
        var s=newState(),e=newState();
        addTrans(s,"eps",left.start);addTrans(s,"eps",right.start);
        addTrans(left.end,"eps",e);addTrans(right.end,"eps",e);
        left={start:s,end:e};
      }
      return left;
    }
    function parseConcat(){
      var frag=null;
      while(pos<re.length&&peek()!==")"&&peek()!=="|"){
        var f=parseRepeat();
        if(!frag)frag=f;
        else{addTrans(frag.end,"eps",f.start);frag={start:frag.start,end:f.end};}
      }
      if(!frag){var s=newState(),e=newState();addTrans(s,"eps",e);frag={start:s,end:e};}
      return frag;
    }
    function parseRepeat(){
      var f=parseAtom();
      while(pos<re.length&&"*+?".indexOf(peek())>=0){
        var op=re[pos++];
        var s=newState(),e=newState();
        if(op==="*"){addTrans(s,"eps",f.start);addTrans(s,"eps",e);addTrans(f.end,"eps",f.start);addTrans(f.end,"eps",e);}
        else if(op==="+"){addTrans(s,"eps",f.start);addTrans(f.end,"eps",f.start);addTrans(f.end,"eps",e);}
        else{addTrans(s,"eps",f.start);addTrans(s,"eps",e);addTrans(f.end,"eps",e);}
        f={start:s,end:e};
      }
      return f;
    }
    function parseAtom(){
      var ch=peek();
      if(ch==="("){pos++;var f=parseAlt();if(peek()!==")")throw new Error("Regular expression: missing closing bracket.");pos++;return f;}
      if(ch===undefined||"|)*+?".indexOf(ch)>=0)throw new Error("Regular expression: unexpected '"+(ch||"end of expression")+"' at position "+(pos+1)+".");
      pos++;var s=newState(),e=newState();addTrans(s,ch,e);return {start:s,end:e};
    }
    var frag=parseAlt();
    if(pos<re.length)throw new Error("Regular expression: unexpected '"+re[pos]+"' at position "+(pos+1)+" (unbalanced bracket?).");
    start=frag.start;acceptSet[frag.end]=1;
    machineDesc="NFA built from regex '"+re+"' by Thompson construction ("+counter+" states, "+trans.length+" transitions incl. epsilon).";
  }else if(mode==="transitions"){
    start=($("auStart").value||"").trim();
    if(!start)throw new Error("Enter the start state, e.g. q0");
    var acc=($("auAccept").value||"").split(/[\s,]+/).filter(Boolean);
    if(!acc.length)throw new Error("Enter at least one accepting state, e.g. q0");
    acc.forEach(function(s){acceptSet[s]=1;});
    var raw=($("auTrans").value||"").trim();
    if(!raw)throw new Error("Enter transitions, one per line: from, symbol, to. Example: q0,a,q1");
    raw.split(/\n/).forEach(function(line,i){
      line=line.trim();if(!line)return;
      var m=line.match(/^([\w'-]+)\s*(?:,|->|-|:)?\s*(eps|epsilon|ε|.)\s*(?:,|->|:)\s*([\w'-]+)$/i);
      var parts=line.split(/[,\s]+/).filter(Boolean);
      var from,sym,to;
      if(parts.length===3){from=parts[0];sym=parts[1];to=parts[2];}
      else if(m){from=m[1];sym=m[2];to=m[3];}
      else throw new Error("Transition line "+(i+1)+" ('"+line+"') must be: from, symbol, to — e.g. q0,a,q1 or q0,eps,q1 for epsilon.");
      if(/^(eps|epsilon|ε)$/i.test(sym))sym="eps";
      else if(sym.length!==1)throw new Error("Transition line "+(i+1)+": symbol '"+sym+"' must be a single character or eps.");
      trans.push({from:from,sym:sym,to:to});
    });
    if(trans.length>200)throw new Error("At most 200 transitions.");
    machineDesc="Machine defined by "+trans.length+" transition(s).";
  }else throw new Error("Choose transitions or regular expression mode.");
  var states={};states[start]=1;
  Object.keys(acceptSet).forEach(function(s){states[s]=1;});
  trans.forEach(function(t){states[t.from]=1;states[t.to]=1;});
  var stateList=Object.keys(states).sort();
  var alphabet={};trans.forEach(function(t){if(t.sym!=="eps")alphabet[t.sym]=1;});
  var hasEps=trans.some(function(t){return t.sym==="eps";});
  var nondet=hasEps,seenPair={};
  trans.forEach(function(t){var key=t.from+"|"+t.sym;if(seenPair[key]&&seenPair[key]!==t.to)nondet=true;seenPair[key]=t.to;});
  var missing=[];
  if(!nondet){
    stateList.forEach(function(s){Object.keys(alphabet).forEach(function(sym){
      if(!trans.some(function(t){return t.from===s&&t.sym===sym;}))missing.push("("+s+", "+sym+")");
    });});
  }
  function epsClosure(set){
    var have={};set.forEach(function(s){have[s]=1;});
    var changed=true;
    while(changed){changed=false;trans.forEach(function(t){if(t.sym==="eps"&&have[t.from]&&!have[t.to]){have[t.to]=1;changed=true;}});}
    return Object.keys(have).sort();
  }
  function move(set,sym){
    var out={};
    trans.forEach(function(t){if(t.sym===sym&&set.indexOf(t.from)>=0)out[t.to]=1;});
    return Object.keys(out).sort();
  }
  var current=epsClosure([start]);
  var trace=["Start: epsilon-closure({"+start+"}) = {"+current.join(", ")+"}"+(current.some(function(s){return acceptSet[s];})?"  (contains an accept state — empty string would be accepted)":"")];
  var dead=false;
  for(var i=0;i<input.length;i++){
    var sym=input[i],nextRaw=move(current,sym),next=epsClosure(nextRaw);
    trace.push("Read '"+sym+"' ("+(i+1)+"/"+input.length+"): {"+current.join(", ")+"} --"+sym+"--> {"+(nextRaw.join(", ")||"∅")+"}"+(hasEps?" --eps--> {"+(next.join(", ")||"∅")+"}":""));
    current=next;
    if(!current.length){dead=true;trace.push("  No live states remain — the machine is stuck; the rest of the input cannot revive it.");break;}
  }
  var accepted=!dead&&current.some(function(s){return acceptSet[s];});
  var out=["Automata simulator",machineDesc,
    "States: {"+stateList.join(", ")+"}   Start: "+start+"   Accept: {"+Object.keys(acceptSet).join(", ")+"}",
    "Alphabet: {"+Object.keys(alphabet).sort().join(", ")+"}",
    "Type: "+(nondet?"NFA"+(hasEps?" (with epsilon transitions)":""):"DFA"+(missing.length?" — incomplete: no transition for "+missing.join(", ")+"; those inputs reject (implicit dead state)":" (complete: every state/symbol pair defined)")),
    "","Input: '"+input+"'"+(input===""?" (empty string)":""),
    "","=== Step-by-step simulation (set of states the machine could be in) ==="];
  trace.forEach(function(t){out.push(t);});
  out.push("","Result: "+(accepted?"ACCEPT":"REJECT")+" — after consuming '"+input+"' the machine is in {"+(current.join(", ")||"∅")+"}, which "+(accepted?"contains":"does not contain")+" an accept state.",
    "","Why sets of states? An NFA can be in several states at once; it accepts if ANY path ends in an accept state. Simulating the whole set (subset construction, on the fly) is exactly how an NFA is converted to a DFA.",
    "","Limits: single-character symbols; regex mode supports | * + ? brackets and literal characters only (no character classes, anchors or backreferences — those last ones are not regular at all). No minimisation or DFA equivalence check; epsilon is written eps.");
  return out.join("\n");
 }});
