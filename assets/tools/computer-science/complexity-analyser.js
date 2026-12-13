/* Stackpile tool: complexity-analyser (Computer Science). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("complexity-analyser",{id:"complexity-analyser",cat:"Computer Science",name:"Algorithm Complexity Analyser",desc:"Growth-rate table from n=10 to 1,000,000, time estimates at your machine speed, and Master Theorem solving for divide-and-conquer recurrences.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="caN">Input size n</label><input type="number" id="caN" value="100000" min="1" step="1"></div><div><label class="f" for="caAlgo">Algorithm growth</label><select id="caAlgo"><option value="logn">O(log n) — binary search</option><option value="n">O(n) — linear scan</option><option value="nlogn" selected>O(n log n) — merge/quick sort avg</option><option value="n2">O(n^2) — bubble sort</option><option value="n3">O(n^3) — naive matrix multiply</option><option value="2n">O(2^n) — naive subsets / Fibonacci</option><option value="nfact">O(n!) — brute-force permutations (TSP)</option></select></div><div><label class="f" for="caOps">Operations per second</label><input type="number" id="caOps" value="100000000" min="1" step="any"></div></div><div class="row"><div><label class="f" for="caA">Recurrence T(n) = a·T(n/b) + n^k — a</label><input type="number" id="caA" value="2" min="1" step="any"></div><div><label class="f" for="caB">b</label><input type="number" id="caB" value="2" min="1" step="any"></div><div><label class="f" for="caK">k</label><input type="number" id="caK" value="1" min="0" step="any"></div></div><p class="mono">Default recurrence 2T(n/2)+n is merge sort. Try a=1,b=2,k=0 for binary search, or a=7,b=2,k=2 for Strassen.</p>',
 noInput:true,
 run:function(){
  var n=parseFloat($("caN").value),ops=parseFloat($("caOps").value);
  var a=parseFloat($("caA").value),b=parseFloat($("caB").value),k=parseFloat($("caK").value);
  var algo=($("caAlgo")&&$("caAlgo").value)||"nlogn";
  if(!(n>=1)||Math.floor(n)!==n)throw new Error("Input size n must be a whole number of at least 1.");
  if(!(ops>0))throw new Error("Operations per second must be above 0 (a typical CPU core does roughly 10^8 simple operations per second).");
  if(!(a>=1))throw new Error("Recurrence: a (number of subproblems) must be at least 1.");
  if(!(b>1))throw new Error("Recurrence: b (shrink factor) must be above 1 — T(n) = aT(n/b) + n^k needs b > 1 for the Master Theorem.");
  if(!(k>=0))throw new Error("Recurrence: k (exponent of the combine cost n^k) must be 0 or more. Use k=0 for constant combine work.");
  function log2(x){return Math.log(x)/Math.LN2;}
  var GROWTH={
    logn:{label:"O(log n)",fn:function(x){return log2(x);}},
    n:{label:"O(n)",fn:function(x){return x;}},
    nlogn:{label:"O(n log n)",fn:function(x){return x*log2(x);}},
    n2:{label:"O(n^2)",fn:function(x){return x*x;}},
    n3:{label:"O(n^3)",fn:function(x){return x*x*x;}},
    "2n":{label:"O(2^n)",fn:function(x){return Math.pow(2,x);}},
    nfact:{label:"O(n!)",fn:function(x){var r=1;for(var i=2;i<=x;i++){r*=i;if(!isFinite(r))return Infinity;}return r;}}
  };
  if(!GROWTH[algo])throw new Error("Pick a growth class.");
  function sci(x){
    if(!isFinite(x))return "overflow (astronomical)";
    if(x===0)return "0";
    if(Math.abs(x)>=10000||Math.abs(x)<0.01){var e=Math.floor(Math.log10(Math.abs(x)));return (Math.round(x/Math.pow(10,e)*100)/100)+" x 10^"+e;}
    return String(Math.round(x*100)/100);
  }
  function humanTime(sec){
    if(!isFinite(sec))return "longer than the age of the universe";
    if(sec<0.001)return sci(sec*1000)+" ms";
    if(sec<1)return sci(sec*1000)+" ms";
    if(sec<60)return sci(sec)+" seconds";
    if(sec<3600)return sci(sec/60)+" minutes";
    if(sec<86400)return sci(sec/3600)+" hours";
    if(sec<86400*365.25)return sci(sec/86400)+" days";
    var years=sec/(86400*365.25);
    if(years>1.38e10)return sci(years)+" years (older than the universe, ~1.38 x 10^10 years)";
    return sci(years)+" years";
  }
  var sizes=[10,100,1000,10000,100000,1000000];
  var out=["Algorithm complexity — n = "+n.toLocaleString("en-IN")+", machine speed "+sci(ops)+" operations/second","",
    "=== Growth table: operations at each n (constants dropped, as Big-O does) ===",
    "n           log n       n           n log n     n^2         n^3         2^n         n!"];
  sizes.forEach(function(s){
    var cells=[s.toLocaleString("en-IN")];
    ["logn","n","nlogn","n2","n3","2n","nfact"].forEach(function(g){cells.push(sci(GROWTH[g].fn(s)));});
    out.push(cells.map(function(c){return (c+"            ").slice(0,12);}).join(""));
  });
  out.push("","Read across: at n = 1,000,000 an O(n log n) algorithm does about 2 x 10^7 operations while O(n^2) does 10^12 — that gap, not clock speed, is why algorithm choice dominates at scale.","",
    "=== Your algorithm: "+GROWTH[algo].label+" at n = "+n.toLocaleString("en-IN")+" ===");
  var work=GROWTH[algo].fn(n);
  out.push("Operations (approx): "+sci(work),
    "Estimated time at "+sci(ops)+" ops/sec: "+humanTime(work/ops));
  if(algo==="2n"||algo==="nfact"){
    out.push("Exponential/factorial growth is why brute force dies young: each extra element roughly doubles (2^n) or worse (n!) the work, so a faster machine buys you only a handful more elements.");
  }
  out.push("","What if n doubles to "+(2*n).toLocaleString("en-IN")+"? Work becomes "+sci(GROWTH[algo].fn(2*n))+" operations ("+humanTime(GROWTH[algo].fn(2*n)/ops)+") — a factor of "+(isFinite(work)&&work>0?sci(GROWTH[algo].fn(2*n)/work):"an enormous amount")+" more.");
  // Master theorem
  var crit=Math.log(a)/Math.log(b);
  out.push("","=== Master Theorem: T(n) = "+a+"T(n/"+b+") + n^"+k+" ===",
    "Critical exponent: log_"+b+"("+a+") = "+(Math.round(crit*10000)/10000),
    "Compare k = "+k+" with "+(Math.round(crit*10000)/10000)+":");
  var eps=1e-9,verdict;
  if(k<crit-eps){
    verdict="Case 1 (k < log_b a): the leaves dominate. T(n) = Theta(n^"+(Math.round(crit*10000)/10000)+").";
    out.push("k is smaller, so the recursion tree's leaves do most of the work.",verdict);
  }else if(Math.abs(k-crit)<=eps){
    verdict="Case 2 (k = log_b a): every level does equal work, over log n levels. T(n) = Theta(n^"+k+" log n).";
    out.push("k equals the critical exponent, so all log n levels cost the same.",verdict);
  }else{
    verdict="Case 3 (k > log_b a): the root (combine step) dominates. T(n) = Theta(n^"+k+"), provided the regularity condition a·(n/b)^k <= c·n^k for some c < 1 holds — it does for polynomial combine costs when k > log_b a.";
    out.push("k is larger, so the combine work at the top dominates.",verdict);
  }
  var examples={"2,2,1":"That is merge sort: Theta(n log n).","1,2,0":"That is binary search: Theta(log n).","7,2,2":"That is Strassen matrix multiplication: Theta(n^2.807).","2,2,0":"That is like tree traversal with constant combine work: Theta(n)."};
  var key=a+","+b+","+k;
  if(examples[key])out.push(examples[key]);
  out.push("","Worked check at n = "+n.toLocaleString("en-IN")+": the recurrence's growth class gives roughly "+sci(Math.pow(n,Math.max(k,crit))*(Math.abs(k-crit)<=eps?log2(n):1))+" operations, i.e. about "+humanTime(Math.pow(n,Math.max(k,crit))*(Math.abs(k-crit)<=eps?log2(n):1)/ops)+" at your stated speed (constants ignored).",
    "","Limits: Big-O drops constants and lower-order terms, so small-n timings can rank algorithms differently; cache effects, memory bandwidth and parallelism are not modelled. Master Theorem here covers f(n)=n^k only — recurrences like T(n)=T(n-1)+n or T(n)=2T(n/2)+n log n need the extended case 2 / recursion-tree method.");
  return out.join("\n");
 }});
