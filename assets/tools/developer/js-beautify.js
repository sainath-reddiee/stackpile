/* Stackpile tool: js-beautify (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("js-beautify",{id:"js-beautify",cat:"Developer",name:"JavaScript Beautifier",desc:"Re-indent JavaScript that arrives minified or flattened: braces, semicolons and blocks onto their own lines with 2-space indents. Strings, template literals and comments are preserved byte-for-byte (template ${…} expressions are kept as written, not re-formatted). A conservative formatter, not a full parser — deeply metaprogrammed code still deserves a real AST tool.",
 sample:"function total(rows){var s=0;for(var i=0;i<rows.length;i++){if(rows[i].paid){s+=rows[i].amount;}else{s-=1;}}return s;}",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some JavaScript first.");
   var out=[],indent=0,line="",i=0,n=inp.length,paren=0;
   function pushLine(){var t=line.trim();if(t)out.push(new Array(indent+1).join("  ")+t);line="";}
   while(i<n){
     var c=inp.charAt(i);
     if(c==='"'||c==="'"||c==="`"){
       var q=c;var str=c;i++;
       while(i<n){var ch=inp.charAt(i);str+=ch;if(ch==="\\"){if(i+1<n){str+=inp.charAt(i+1);i+=2;continue;}i++;break;}if(ch===q){i++;break;}i++;}
       line+=str;continue;
     }
     if(c==="/"&&inp.charAt(i+1)==="/"){var cm="";while(i<n&&inp.charAt(i)!=="\n"){cm+=inp.charAt(i);i++;}line+=cm;continue;}
     if(c==="/"&&inp.charAt(i+1)==="*"){var cb="";while(i<n&&!(inp.charAt(i)==="*"&&inp.charAt(i+1)==="/")){cb+=inp.charAt(i);i++;}cb+="*/";i+=2;line+=cb;continue;}
     if(c==="("){paren++;line+=c;i++;continue;}
     if(c===")"){paren=Math.max(0,paren-1);line+=c;i++;continue;}
     if(c==="{"){line+=" {";pushLine();indent++;i++;continue;}
     if(c==="}"){pushLine();indent=Math.max(0,indent-1);line="}";i++;
       var rest=inp.slice(i).match(/^\s*(else|catch|finally|while)\b/);
       if(rest){line+=" "+rest[1];i+=rest[0].length;if(inp.charAt(i)==="{"){line+=" {";pushLine();indent++;i++;}}
       else pushLine();
       continue;}
     if(c===";"&&paren===0){line+=";";pushLine();i++;continue;}
     if(/\s/.test(c)){if(line&&!/\s$/.test(line))line+=" ";i++;continue;}
     line+=c;i++;
   }
   pushLine();
   return out.join("\n");
 }});
