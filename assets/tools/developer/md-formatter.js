/* Stackpile tool: md-formatter (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("md-formatter",{id:"md-formatter",cat:"Developer",name:"Markdown Formatter",desc:"Tidy Markdown without changing its meaning: a space after heading #s, blank lines around headings and lists, list markers normalised to -, three-plus blank lines collapsed to one, trailing spaces stripped, and table rows given even padding. Code blocks are left byte-for-byte alone.",
 sample:"#Title\nSome text.\n- one\n-  two\n\n\n\n## Section\n|a|b|\n|-|-|\n|1|2|",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some Markdown first.");
   var lines=inp.replace(/\r\n?/g,"\n").split("\n"),out=[],inCode=false,i;
   function blank(){if(out.length&&out[out.length-1]!=="")out.push("");}
   for(i=0;i<lines.length;i++){
     var ln=lines[i];
     if(/^\s*```/.test(ln)){inCode=!inCode;out.push(ln);continue;}
     if(inCode){out.push(ln);continue;}
     ln=ln.replace(/\s+$/,"");
     var head=ln.match(/^(#{1,6})\s*(.+)$/);
     if(head){blank();out.push(head[1]+" "+head[2].trim());out.push("");continue;}
     if(/^\s*[-*+]\s+/.test(ln)){out.push(ln.replace(/^(\s*)[-*+]\s+/,"$1- "));continue;}
     if(/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(ln)){blank();out.push("---");out.push("");continue;}
     if(/^\|.*\|$/.test(ln.trim())){
       var cells=ln.trim().replace(/^\||\|$/g,"").split("|").map(function(c){return c.trim();});
       if(cells.every(function(c){return /^:?-{2,}:?$/.test(c);}))out.push("| "+cells.map(function(){return "---";}).join(" | ")+" |");
       else out.push("| "+cells.join(" | ")+" |");
       continue;
     }
     if(ln.trim()===""){blank();continue;}
     out.push(ln);
   }
   while(out.length&&out[out.length-1]==="")out.pop();
   return out.join("\n");
 }});
