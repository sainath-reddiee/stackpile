/* Stackpile tool: md-html (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("md-html",{id:"md-html",cat:"Text",name:"Markdown → HTML",desc:"Convert basic Markdown (headings, bold, lists, links, code) to HTML for docs and READMEs — locally, no server.",
 sample:"# Weekly report\n\nAll **pipelines** passed.\n\n- Snowflake\n- dbt\n\nSee [the hub](https://example.com)",
 run:function(inp){
   function escHtml(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;");}
   var lines=inp.split("\n"),out=[],inList=false;
   lines.forEach(function(l){
     var h=l.match(/^(#{1,3})\s+(.*)/);
     if(/^[-*]\s+/.test(l)){if(!inList){out.push("<ul>");inList=true;}out.push("<li>"+escHtml(l.replace(/^[-*]\s+/,""))+"</li>");return;}
     if(inList){out.push("</ul>");inList=false;}
     if(h)out.push("<h"+h[1].length+">"+escHtml(h[2])+"</h"+h[1].length+">");
     else if(l.trim())out.push("<p>"+escHtml(l)+"</p>");
   });
   if(inList)out.push("</ul>");
   return out.join("\n").replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/\[([^\]]+)\]\(([^)]+)\)/g,'<a href="$2">$1</a>').replace(/`([^`]+)`/g,"<code>$1</code>");
 }});
