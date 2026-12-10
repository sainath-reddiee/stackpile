/* Stackpile tool: stats-calc (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("stats-calc",{id:"stats-calc",cat:"Utilities",name:"Statistics Calculator",desc:"Mean, median, mode, standard deviation and percentiles for a list of numbers — quick data sanity checks.",
 sample:"12, 45, 7, 89, 23, 45, 67, 3, 45, 91",
 run:function(inp){
   var nums=inp.split(/[\s,]+/).map(Number).filter(function(n){return !isNaN(n);});
   if(nums.length<2)throw new Error("Enter at least two numbers, separated by commas or spaces.");
   var sorted=nums.slice().sort(function(a,b){return a-b;}),sum=nums.reduce(function(a,b){return a+b;},0),mean=sum/nums.length;
   var med=sorted.length%2?sorted[(sorted.length-1)/2]:(sorted[sorted.length/2-1]+sorted[sorted.length/2])/2;
   var variance=nums.reduce(function(a,b){return a+Math.pow(b-mean,2);},0)/nums.length;
   function pct(p){return sorted[Math.min(sorted.length-1,Math.ceil(p/100*sorted.length)-1)];}
   var freq={},mode=sorted[0];nums.forEach(function(n){freq[n]=(freq[n]||0)+1;if(freq[n]>(freq[mode]||0))mode=n;});
   function f(x){return Math.round(x*1000)/1000;}
   return ["Count:  "+nums.length,"Sum:    "+f(sum),"Min:    "+sorted[0],"Max:    "+sorted[sorted.length-1],"Mean:   "+f(mean),"Median: "+f(med),"Mode:   "+mode,"Std dev (population): "+f(Math.sqrt(variance)),"P90:    "+pct(90),"P95:    "+pct(95)].join("\n");
 }});
