/* Stackpile tool: html-to-pdf (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("html-to-pdf",{id:"html-to-pdf",cat:"Developer",name:"HTML to PDF",desc:"Turn an HTML snippet into a clean, text-faithful PDF — headings, paragraphs, lists and links become readable text pages (layout and styling are not preserved; for that, a browser print pipeline is the honest tool). Built locally with pdf-lib.",
 sample:"<h1>Release notes</h1><p>Version 2.4 ships the new loader.</p><ul><li>Retry logic for the API source</li><li>dbt 1.9 support</li></ul><p>See <a href='https://example.com/docs'>the docs</a> for details.</p>",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some HTML first.");
   if(typeof SPX==="undefined"||!SPX.textToPdfBytes)throw new Error("The PDF engine didn't load — reload the page.");
   var titleM=inp.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
   var title=titleM?titleM[1].replace(/<[^>]+>/g,"").trim():"HTML document";
   var html=inp.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<!--[\s\S]*?-->/g," ");
   html=html.replace(/<br\s*\/?>/gi,"\n").replace(/<\/(p|div|section|article|header|footer|tr|table|ul|ol|blockquote|pre|h[1-6])>/gi,"\n\n")
     .replace(/<li[^>]*>/gi,"\n  • ").replace(/<h([1-6])[^>]*>/gi,function(m,l){return "\n\n"+"=".repeat(7-l)+" ";})
     .replace(/<\/h[1-6]>/gi," "+"=".repeat(3)+"\n")
     .replace(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,"$2 [$1]")
     .replace(/<[^>]+>/g,"");
   html=html.replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#(\d+);/g,function(m,d){return String.fromCharCode(+d);});
   var lines=html.split("\n").map(function(l){return l.replace(/[ \t]+/g," ").trim();}).filter(function(l,i,a){return l!==""||(a[i-1]&&a[i-1]!=="");});
   while(lines.length&&lines[0]==="")lines.shift();
   if(!lines.length)throw new Error("No readable text was found in that HTML.");
   var outName=(title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60)||"html-document")+".pdf";
   return SPX.textToPdfBytes(lines,title).then(function(bytes){
     var blob=new Blob([bytes],{type:"application/pdf"});
     dlBlob(blob,outName);
     var words=(lines.join(" ").match(/\S+/g)||[]).length;
     return "Built "+outName+" — "+lines.length+" text line(s), "+words+" words from '"+title+"' ("+Math.max(1,Math.round(blob.size/1024))+" KB), text-faithful (layout and styling are not preserved). It is staged on the Download bar below.";
   });
 }});
