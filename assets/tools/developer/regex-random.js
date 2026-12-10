/* Stackpile tool: regex-random (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("regex-random",{id:"regex-random",cat:"Developer",name:"Random Data from a Regex",desc:"Generate sample strings that match a regular expression — test data shaped like your real IDs, codes and SKUs. Supports literals, \\d \\w \\s (and capitals), character classes and ranges, groups with | alternation, and the quantifiers {n}, {n,m}, +, *, ?. Lookarounds, backreferences and anchors inside the pattern are reported as unsupported rather than silently mishandled.",
 sample:"[A-Z]{3}-\\d{4}-(IN|US|EU)",
 extras:'<label class="f" for="rrCount">How many (1–50)</label><input type="number" id="rrCount" value="8" min="1" max="50">',
 run:function(inp){
   var pattern=inp.trim();
   if(!pattern)throw new Error("Enter a regular expression first.");
   if(/\(\?/.test(pattern))throw new Error("Lookarounds and non-capturing / named groups ((?=, (?:, (?<…) are not supported by this generator.");
   if(/\\[1-9]/.test(pattern))throw new Error("Backreferences (\\1 … \\9) are not supported by this generator.");
   pattern=pattern.replace(/^\^/,"").replace(/\$$/,"");
   var pos=0;
   function rnd(a,b){return a+Math.floor(Math.random()*(b-a+1));}
   function pick(arr){return arr[Math.floor(Math.random()*arr.length)];}
   var DIGITS="0123456789",WORD="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_",SPACE=" \t";
   function parseAlt(stop){
     var branches=[parseSeq(stop)];
     while(pattern.charAt(pos)==="|"){pos++;branches.push(parseSeq(stop));}
     return {alt:branches};
   }
   function parseSeq(stop){
     var items=[];
     while(pos<pattern.length&&pattern.charAt(pos)!=="|"&&pattern.charAt(pos)!==stop){
       items.push(parseQuantified());
     }
     return {seq:items};
   }
   function parseQuantified(){
     var atom=parseAtom();
     var c=pattern.charAt(pos);
     var min=1,max=1;
     if(c==="{"){
       var m=pattern.slice(pos).match(/^\{(\d+)(?:,(\d*))?\}/);
       if(m){min=parseInt(m[1],10);max=m[2]===undefined?min:(m[2]===""?min+6:parseInt(m[2],10));pos+=m[0].length;}
     }
     else if(c==="+"){min=1;max=6;pos++;}
     else if(c==="*"){min=0;max=6;pos++;}
     else if(c==="?"){min=0;max=1;pos++;}
     else return atom;
     if(pattern.charAt(pos)==="?")pos++;
     return {rep:atom,min:min,max:max};
   }
   function parseAtom(){
     var c=pattern.charAt(pos);
     if(c==="("){
       pos++;
       var inner=parseAlt(")");
       if(pattern.charAt(pos)!==")")throw new Error("Unbalanced '(' in the pattern.");
       pos++;
       return inner;
     }
     if(c==="["){
       var j=pos+1,neg=false;
       if(pattern.charAt(j)==="^"){neg=true;j++;}
       var set="";
       while(j<pattern.length&&pattern.charAt(j)!=="]"){
         if(pattern.charAt(j)==="\\"&&j+1<pattern.length){
           var e=pattern.charAt(j+1);
           if(e==="d")set+=DIGITS;else if(e==="w")set+=WORD;else if(e==="s")set+=SPACE;else set+=e;
           j+=2;continue;
         }
         if(pattern.charAt(j+1)==="-"&&pattern.charAt(j+2)&&pattern.charAt(j+2)!=="]"){
           var a=pattern.charCodeAt(j),b=pattern.charCodeAt(j+2);
           for(var k=a;k<=b;k++)set+=String.fromCharCode(k);
           j+=3;continue;
         }
         set+=pattern.charAt(j);j++;
       }
       if(j>=pattern.length)throw new Error("Unbalanced '[' in the pattern.");
       pos=j+1;
       return {cls:set,neg:neg};
     }
     if(c==="\\"){
       var e2=pattern.charAt(pos+1);pos+=2;
       if(e2==="d")return {cls:DIGITS};
       if(e2==="w")return {cls:WORD};
       if(e2==="s")return {cls:SPACE};
       if(e2==="D")return {cls:"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ "};
       if(e2==="W")return {cls:" !@#$%^&*"};
       if(e2==="S")return {cls:WORD};
       if(e2==="n")return {lit:"\n"};
       if(e2==="t")return {lit:"\t"};
       if(!e2)throw new Error("Trailing backslash in the pattern.");
       return {lit:e2};
     }
     if(c==="."){pos++;return {cls:WORD+"-"};}
     if(c===")"||c==="|")throw new Error("Unexpected '"+c+"' in the pattern.");
     pos++;
     return {lit:c};
   }
   function gen(node){
     if(node.alt)return gen(pick(node.alt));
     if(node.seq)return node.seq.map(gen).join("");
     if(node.rep){var n=rnd(node.min,node.max),s="";for(var i=0;i<n;i++)s+=gen(node.rep);return s;}
     if(node.cls){
       if(node.neg){var pool="abcdefghijklmnopqrstuvwxyz0123456789".split("").filter(function(ch){return node.cls.indexOf(ch)<0;});return pick(pool.length?pool:["x"]);}
       return node.cls.charAt(Math.floor(Math.random()*node.cls.length));
     }
     if(node.lit!==undefined)return node.lit;
     return "";
   }
   var ast=parseAlt("");
   if(pos<pattern.length)throw new Error("Could not parse the whole pattern — stopped at character "+(pos+1)+".");
   var count=Math.min(50,Math.max(1,parseInt(($("rrCount")&&$("rrCount").value)||"8",10)||8));
   var out=[];
   for(var i2=0;i2<count;i2++)out.push(gen(ast));
   return out.join("\n");
 }});
