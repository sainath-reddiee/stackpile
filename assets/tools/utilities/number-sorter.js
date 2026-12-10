/* Stackpile tool: number-sorter (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("number-sorter",{id:"number-sorter",cat:"Utilities",name:"Number Sorter & Range Generator",desc:"Two number chores in one: sort a pile of numbers found anywhere in pasted text (prices, IDs, measurements — real numeric order, not the alphabetical 1, 10, 2 trap), with count / min / max / sum / mean / median; or generate an integer range with a step.",
 sample:"42\n7\n19\n3\n19\n105",
 extras:'<div class="row"><div><label class="f" for="nsMode">Mode</label><select id="nsMode"><option value="sort">Sort numbers from the input</option><option value="range">Generate an integer range</option></select></div><div><label class="f" for="nsFrom">Range from</label><input type="number" id="nsFrom" value="1"></div><div><label class="f" for="nsTo">Range to</label><input type="number" id="nsTo" value="20"></div><div><label class="f" for="nsStep">Step</label><input type="number" id="nsStep" value="2"></div></div><label class="check"><input type="checkbox" id="nsDesc"> Sort descending</label>',
 run:function(inp){
   var mode=($("nsMode")&&$("nsMode").value)||"sort";
   if(mode==="range"){
     var from=parseInt(($("nsFrom")&&$("nsFrom").value)||"1",10);
     var to=parseInt(($("nsTo")&&$("nsTo").value)||"20",10);
     var step=Math.max(1,Math.abs(parseInt(($("nsStep")&&$("nsStep").value)||"1",10)||1));
     if(isNaN(from)||isNaN(to))throw new Error("Enter numeric range bounds.");
     if(Math.abs(to-from)/step>10000)throw new Error("That range would produce over 10,000 numbers — narrow it or raise the step.");
     var vals=[];
     if(from<=to){for(var v=from;v<=to;v+=step)vals.push(v);}
     else{for(var v2=from;v2>=to;v2-=step)vals.push(v2);}
     return vals.join("\n")+"\n\n— "+vals.length+" number(s), "+from+" → "+to+" by "+step+".";
   }
   var nums=(inp.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);
   if(!nums.length)throw new Error("No numbers found in the input.");
   var desc=$("nsDesc")&&$("nsDesc").checked;
   var sorted=nums.slice().sort(function(a,b){return desc?b-a:a-b;});
   var sum=nums.reduce(function(a,b){return a+b;},0);
   var mid=nums.slice().sort(function(a,b){return a-b;});
   var median=mid.length%2?mid[(mid.length-1)/2]:(mid[mid.length/2-1]+mid[mid.length/2])/2;
   return sorted.join("\n")+"\n\n— Count: "+nums.length+" · Min: "+Math.min.apply(null,nums)+" · Max: "+Math.max.apply(null,nums)+" · Sum: "+sum+" · Mean: "+(sum/nums.length).toFixed(4).replace(/\.?0+$/,"")+" · Median: "+median;
 }});
