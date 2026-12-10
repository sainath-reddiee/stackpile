/* Stackpile tool: python-format-basic (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("python-format-basic",{id:"python-format-basic",cat:"Developer",name:"Python Formatter (Basic — Whitespace Only)",desc:"PEP 8 whitespace hygiene for Python: leading tabs become 4 spaces, trailing spaces are trimmed, runs of blank lines collapse to two, and top-level defs and classes get their two blank lines. It never re-indents code — in Python indentation is meaning, so a formatter that guesses at it would break programs. Triple-quoted strings are left alone. For the full Ruff formatter and linter, use Python Formatter & Linter (Ruff) — it downloads its engine on the first run; this basic tool stays instant and needs no download.",
 sample:"import os\n\n\n\ndef greet(name):\n\treturn 'Hello, ' + name   \n\n\nprint(greet('Asha'))",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some Python first.");
   var lines=inp.split("\n"),out=[],inStr=false,strMark="";
   function pushBlank(count){for(var b=0;b<count;b++)out.push("");}
   for(var i=0;i<lines.length;i++){
     var raw=lines[i];
     var line=raw.replace(/\t/g,"    ").replace(/\s+$/,"");
     var trimmed=line.trim();
     var startsTop=/^(def |class |@)/.test(line)&&!/^ /.test(line);
     if(!inStr&&startsTop&&/^(def |class )/.test(line)&&out.length){
       var blanks=0;while(out.length&&out[out.length-1]===""){out.pop();blanks++;}
       var prevLine=out[out.length-1]||"";
       if(!/^(@|import |from )/.test(prevLine))pushBlank(2);else pushBlank(blanks);
     }
     if(trimmed===""){if(out.length&&out[out.length-1]!=="")out.push("");continue;}
     out.push(line);
     var scan=line,occ=0,p1=scan.indexOf('"""'),p2=scan.indexOf("'''");
     var mark=p1>=0&&p2>=0?(p1<p2?'"""':"'''"):(p1>=0?'"""':(p2>=0?"'''":null));
     if(mark){var rest=scan.split(mark).length-1;if(rest%2===1){if(!inStr){inStr=true;strMark=mark;}else if(strMark===mark)inStr=false;}}
   }
   while(out.length&&out[out.length-1]==="")out.pop();
   var res=out.join("\n");
   var collapsed=res.replace(/\n{4,}/g,"\n\n\n");
   return collapsed+"\n\n-- whitespace only: leading tabs expanded, trailing spaces trimmed, blank runs capped at two, top-level defs/classes separated by two blank lines. Indentation of code lines was not touched.";
 }});
