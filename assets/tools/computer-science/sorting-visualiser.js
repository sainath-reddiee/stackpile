/* Stackpile tool: sorting-visualiser (Computer Science). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sorting-visualiser",{id:"sorting-visualiser",cat:"Computer Science",name:"Sorting Algorithm Visualiser",desc:"Bubble, selection, insertion, merge and quick sort with pass-by-pass traces, comparison/swap counts and a complexity table.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="svArray">Numbers to sort (spaces or commas)</label><input type="text" id="svArray" value="64 34 25 12 22 11 90"></div></div><div class="row"><div><label class="f" for="svAlgo">Algorithm</label><select id="svAlgo"><option value="all">Compare all five</option><option value="bubble">Bubble sort</option><option value="selection">Selection sort</option><option value="insertion">Insertion sort</option><option value="merge">Merge sort</option><option value="quick">Quick sort</option></select></div><div><label class="f" for="svOrder">Order</label><select id="svOrder"><option value="asc">Ascending</option><option value="desc">Descending</option></select></div></div><p class="mono">Quick sort uses the last element as pivot (Lomuto partition). Bubble sort stops early after a pass with no swaps.</p>',
 noInput:true,
 run:function(){
  var raw=($("svArray").value||"").trim();
  if(!raw)throw new Error("Enter numbers to sort, e.g. 64 34 25 12 22 11 90");
  var input=raw.split(/[\s,]+/).filter(Boolean).map(Number);
  if(input.some(function(x){return !isFinite(x);}))throw new Error("Every entry must be a number. Check for stray letters in '"+raw+"'.");
  if(input.length<2)throw new Error("Enter at least 2 numbers so there is something to sort.");
  if(input.length>30)throw new Error("At most 30 numbers — pass-by-pass traces stop being readable beyond that. Use the complexity table for large n.");
  var algo=($("svAlgo")&&$("svAlgo").value)||"all";
  var desc=($("svOrder")&&$("svOrder").value)==="desc";
  function before(a,b){return desc?a>b:a<b;}
  function show(a){return "["+a.join(", ")+"]";}
  function bubble(src){
    var a=src.slice(),comp=0,swaps=0,trace=[];
    for(var i=0;i<a.length-1;i++){
      var swapped=false;
      for(var j=0;j<a.length-1-i;j++){comp++;if(before(a[j+1],a[j])){var t=a[j];a[j]=a[j+1];a[j+1]=t;swaps++;swapped=true;}}
      trace.push("Pass "+(i+1)+": "+show(a)+(swapped?"":"  (no swaps — already sorted, stop)"));
      if(!swapped)break;
    }
    return {a:a,comp:comp,swaps:swaps,trace:trace,swapLabel:"swaps"};
  }
  function selection(src){
    var a=src.slice(),comp=0,swaps=0,trace=[];
    for(var i=0;i<a.length-1;i++){
      var best=i;
      for(var j=i+1;j<a.length;j++){comp++;if(before(a[j],a[best]))best=j;}
      if(best!==i){var t=a[i];a[i]=a[best];a[best]=t;swaps++;}
      trace.push("Pass "+(i+1)+": picked "+a[i]+" for position "+(i+1)+" -> "+show(a));
    }
    return {a:a,comp:comp,swaps:swaps,trace:trace,swapLabel:"swaps"};
  }
  function insertion(src){
    var a=src.slice(),comp=0,moves=0,trace=[];
    for(var i=1;i<a.length;i++){
      var key=a[i],j=i-1;
      while(j>=0){comp++;if(before(key,a[j])){a[j+1]=a[j];moves++;j--;}else break;}
      a[j+1]=key;
      trace.push("Insert "+key+" into sorted prefix -> "+show(a));
    }
    return {a:a,comp:comp,swaps:moves,trace:trace,swapLabel:"shifts"};
  }
  function mergeSort(src){
    var comp=0,moves=0,trace=[];
    function ms(a,depth){
      if(a.length<=1)return a;
      var mid=Math.floor(a.length/2),left=ms(a.slice(0,mid),depth+1),right=ms(a.slice(mid),depth+1),out=[],i=0,j=0;
      while(i<left.length&&j<right.length){comp++;if(before(right[j],left[i]))out.push(right[j++]);else out.push(left[i++]);moves++;}
      while(i<left.length){out.push(left[i++]);moves++;}
      while(j<right.length){out.push(right[j++]);moves++;}
      trace.push("Merge "+show(left)+" + "+show(right)+" -> "+show(out));
      return out;
    }
    var a=ms(src.slice(),0);
    return {a:a,comp:comp,swaps:moves,trace:trace,swapLabel:"element moves"};
  }
  function quick(src){
    var a=src.slice(),comp=0,swaps=0,trace=[];
    function swap(i,j){if(i!==j){var t=a[i];a[i]=a[j];a[j]=t;swaps++;}}
    function qs(lo,hi){
      if(lo>=hi)return;
      var pivot=a[hi],i=lo;
      for(var j=lo;j<hi;j++){comp++;if(before(a[j],pivot)||a[j]===pivot){swap(i,j);i++;}}
      swap(i,hi);
      trace.push("Partition ["+lo+".."+hi+"] around pivot "+pivot+" -> "+show(a)+"  (pivot settled at index "+i+")");
      qs(lo,i-1);qs(i+1,hi);
    }
    qs(0,a.length-1);
    return {a:a,comp:comp,swaps:swaps,trace:trace,swapLabel:"swaps"};
  }
  var ALGOS={
    bubble:{label:"Bubble sort",fn:bubble,best:"O(n)",avg:"O(n^2)",worst:"O(n^2)",space:"O(1)",stable:"yes",note:"Repeatedly swaps adjacent out-of-order pairs; the largest unsorted element bubbles to the end each pass."},
    selection:{label:"Selection sort",fn:selection,best:"O(n^2)",avg:"O(n^2)",worst:"O(n^2)",space:"O(1)",stable:"no",note:"Each pass selects the extreme of the unsorted part. Always n(n-1)/2 comparisons, at most n-1 swaps — useful when writes are expensive."},
    insertion:{label:"Insertion sort",fn:insertion,best:"O(n)",avg:"O(n^2)",worst:"O(n^2)",space:"O(1)",stable:"yes",note:"Grows a sorted prefix one element at a time. Fast on nearly-sorted data; this is why real libraries use it for small runs."},
    merge:{label:"Merge sort",fn:mergeSort,best:"O(n log n)",avg:"O(n log n)",worst:"O(n log n)",space:"O(n)",stable:"yes",note:"Divide and conquer: sort halves, then merge. Guaranteed n log n, at the cost of extra memory."},
    quick:{label:"Quick sort (last-element pivot)",fn:quick,best:"O(n log n)",avg:"O(n log n)",worst:"O(n^2)",space:"O(log n) avg",stable:"no",note:"Partitions around a pivot. Fastest in practice on random data, but already-sorted input with a last-element pivot is its worst case — try it above."}
  };
  var keys=algo==="all"?["bubble","selection","insertion","merge","quick"]:[algo];
  if(!ALGOS[keys[0]])throw new Error("Pick bubble, selection, insertion, merge, quick, or compare all.");
  var out=["Sorting "+input.length+" number(s) "+(desc?"descending":"ascending")+": "+show(input),""];
  var results={};
  keys.forEach(function(k){
    var r=ALGOS[k].fn(input);results[k]=r;
    out.push("=== "+ALGOS[k].label+" ===",ALGOS[k].note,"");
    r.trace.forEach(function(t){out.push("  "+t);});
    out.push("","Sorted: "+show(r.a),
      "Comparisons: "+r.comp+"   "+r.swapLabel+": "+r.swaps,
      "Complexity — best "+ALGOS[k].best+", average "+ALGOS[k].avg+", worst "+ALGOS[k].worst+"; space "+ALGOS[k].space+"; stable: "+ALGOS[k].stable,"");
  });
  out.push("=== Complexity table (all five) ===",
    "Algorithm    Best        Average     Worst       Space       Stable");
  ["bubble","selection","insertion","merge","quick"].forEach(function(k){
    var a=ALGOS[k];
    out.push((a.label.split(" (")[0]+"            ").slice(0,13)+(a.best+"            ").slice(0,12)+(a.avg+"            ").slice(0,12)+(a.worst+"            ").slice(0,12)+(a.space+"            ").slice(0,12)+a.stable);
  });
  if(keys.length>1){
    out.push("","=== This input, by comparisons ===");
    keys.slice().sort(function(x,y){return results[x].comp-results[y].comp;}).forEach(function(k){
      out.push(ALGOS[k].label.split(" (")[0]+": "+results[k].comp+" comparisons, "+results[k].swaps+" "+results[k].swapLabel);
    });
    out.push("Counts on one small input do not rank algorithms in general — input shape (sorted, reversed, many duplicates) changes the winner, which is exactly what best/average/worst cases describe.");
  }
  out.push("","Limits: numbers only, n <= 30 for readable traces. Comparison counts follow the textbook versions named above; library sorts (TimSort, introsort) are hybrids and behave better than any single row here.");
  return out.join("\n");
 }});
