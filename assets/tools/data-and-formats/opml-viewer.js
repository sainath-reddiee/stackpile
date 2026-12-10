/* Stackpile tool: opml-viewer (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("opml-viewer",{id:"opml-viewer",cat:"Data & Formats",name:"OPML Viewer",desc:"Open an OPML file (feed-reader subscriptions, outline exports) as a readable indented outline — folders, feed names and URLs — plus a JSON view of the same tree. Paste the OPML; nothing is fetched.",
 sample:"<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<opml version=\"2.0\">\n  <head><title>My subscriptions</title></head>\n  <body>\n    <outline text=\"Data\">\n      <outline text=\"Data Engineering Weekly\" type=\"rss\" xmlUrl=\"https://example.com/feed.xml\" htmlUrl=\"https://example.com\"/>\n      <outline text=\"Warehouse Notes\" type=\"rss\" xmlUrl=\"https://blog.example.org/rss\"/>\n    </outline>\n    <outline text=\"News\">\n      <outline text=\"Morning Paper\" type=\"rss\" xmlUrl=\"https://news.example.net/feed\"/>\n    </outline>\n  </body>\n</opml>",
 run:function(inp){
   var doc=new DOMParser().parseFromString(inp.trim(),"text/xml");
   if(doc.getElementsByTagName("parsererror").length)throw new Error("That is not valid XML — OPML is XML, so check for unclosed tags or unescaped & characters.");
   var outlines=doc.getElementsByTagName("outline");
   if(!outlines.length)throw new Error("No <outline> elements found — that does not look like an OPML document.");
   var feeds=0,folders=0;
   function walk(node,depth,out){
     for(var i=0;i<node.children.length;i++){
       var el=node.children[i];
       if(el.tagName!=="outline")continue;
       var name=el.getAttribute("text")||el.getAttribute("title")||"(untitled)";
       var url=el.getAttribute("xmlUrl")||"";
       var kids=[];for(var k=0;k<el.children.length;k++)if(el.children[k].tagName==="outline")kids.push(el.children[k]);
       if(url)feeds++;else if(kids.length)folders++;
       out.push(new Array(depth+1).join("  ")+"- "+name+(url?"  <"+url+">":""));
       walk(el,depth+1,out);
     }
   }
   var body=doc.getElementsByTagName("body")[0];
   var lines=[];walk(body,0,lines);
   var titleEl=doc.getElementsByTagName("title")[0];
   return (titleEl?("OPML: "+titleEl.textContent+"\n"):"")+outlines.length+" outline(s): "+feeds+" feed(s), "+folders+" folder(s).\n\n"+lines.join("\n");
 }});
