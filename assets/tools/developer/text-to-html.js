/* Stackpile tool: text-to-html (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("text-to-html",{id:"text-to-html",cat:"Developer",name:"Text → HTML",desc:"Turn plain text into clean HTML paragraphs: blank lines split paragraphs, lines starting with # become headings, and runs of - lines become bullet lists. **bold**, *italic* and [text](url) links are honoured; everything else is escaped, so the output is safe to paste into a page.",
 sample:"# Weekly notes\n\nAll pipelines **green** this week.\n\n- Warehouse spend down\n- Two new sources landed\n\nSee [the dashboard](https://example.com) for detail.",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some text first.");
   function escT(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
   function inline(s){
     return escT(s)
       .replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>")
       .replace(/\*([^*]+)\*/g,"<em>$1</em>")
       .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2">$1</a>');
   }
   var blocks=inp.replace(/\r\n?/g,"\n").split(/\n{2,}/),out=[];
   blocks.forEach(function(block){
     var lines=block.split("\n").map(function(l){return l.trim();}).filter(Boolean);
     if(!lines.length)return;
     if(lines.every(function(l){return /^[-*]\s+/.test(l);})){
       out.push("<ul>\n"+lines.map(function(l){return "  <li>"+inline(l.replace(/^[-*]\s+/,""))+"</li>";}).join("\n")+"\n</ul>");
       return;
     }
     if(lines.length===1&&/^#{1,3}\s+/.test(lines[0])){
       var lvl=lines[0].match(/^#+/)[0].length;
       out.push("<h"+lvl+">"+inline(lines[0].replace(/^#+\s+/,""))+"</h"+lvl+">");
       return;
     }
     out.push("<p>"+lines.map(inline).join("<br>\n")+"</p>");
   });
   return out.join("\n");
 }});
