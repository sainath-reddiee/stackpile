/* Stackpile tool: js-obfuscate (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("js-obfuscate",{id:"js-obfuscate",cat:"Developer",name:"JavaScript Obfuscator (Basic)",desc:"Light obfuscation for a pasted snippet: comments stripped, string literals rewritten as hex escapes, whitespace collapsed. It raises the reading effort, nothing more — anyone determined can undo it in minutes, so never treat obfuscation as protection for secrets. API keys do not belong in client-side code, obfuscated or not.",
 sample:"// greet the user\nvar msg = \"Hello, data team!\";\nconsole.log(msg);",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some JavaScript first.");
   var out="",i=0,n=inp.length;
   while(i<n){
     var c=inp.charAt(i);
     if(c==='"'||c==="'"||c==="`"){
       var q=c,str="",j=i+1;
       while(j<n){var ch=inp.charAt(j);if(ch==="\\"){str+=ch+(inp.charAt(j+1)||"");j+=2;continue;}if(ch===q)break;str+=ch;j++;}
       if(q==="`"){out+=q+str+q;}
       else{
         var decoded;
         try{decoded=q==='"'?JSON.parse('"'+str.replace(/"/g,'\\"')+'"'):str.replace(/\\'/g,"'").replace(/\\\\/g,"\\");}
         catch(e){decoded=str;}
         var enc=Array.prototype.map.call(decoded,function(ch2){var cp=ch2.codePointAt(0);return cp<128?"\\x"+cp.toString(16).padStart(2,"0"):"\\u"+cp.toString(16).padStart(4,"0");}).join("");
         out+='"'+enc+'"';
       }
       i=j+1;continue;
     }
     if(c==="/"&&inp.charAt(i+1)==="/"){while(i<n&&inp.charAt(i)!=="\n")i++;continue;}
     if(c==="/"&&inp.charAt(i+1)==="*"){i+=2;while(i<n&&!(inp.charAt(i)==="*"&&inp.charAt(i+1)==="/"))i++;i+=2;continue;}
     out+=c;i++;
   }
   return out.replace(/\s+/g," ").replace(/\s*([{}();,])\s*/g,"$1").trim();
 }});
