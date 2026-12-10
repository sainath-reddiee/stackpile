/* Stackpile tool: svg-viewer (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("svg-viewer",{id:"svg-viewer",cat:"Design",name:"SVG Viewer & Inspector",desc:"Paste an SVG and see it rendered (scripts and event handlers stripped first), with its viewBox, dimensions, element counts and file size — the safe way to eyeball an icon or illustration you were handed.",
 sample:"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#f2517c\"/></svg>",
 extras:'<div id="svgPrev" class="md-preview" style="min-height:120px;display:flex;align-items:center;justify-content:center"><p style="margin:0;color:var(--ink-2)">The sanitised preview appears here when you run the tool.</p></div>',
 run:function(inp){
   if(!/<svg[\s>]/i.test(inp))throw new Error("Paste an <svg> document first.");
   var doc=new DOMParser().parseFromString(inp,"image/svg+xml");
   var root=doc.querySelector("svg");
   if(!root)throw new Error("That did not parse as SVG.");
   var counts={};
   doc.querySelectorAll("*").forEach(function(el){
     var tag=el.tagName.toLowerCase();counts[tag]=(counts[tag]||0)+1;
     Array.prototype.slice.call(el.attributes||[]).forEach(function(a){if(/^on/i.test(a.name)||(/^(href|xlink:href)$/.test(a.name)&&/^\s*javascript:/i.test(a.value)))el.removeAttribute(a.name);});
   });
   doc.querySelectorAll("script,foreignObject,iframe,object,embed").forEach(function(el){el.remove();});
   var clean=new XMLSerializer().serializeToString(root);
   var prev=$("svgPrev");if(prev)prev.innerHTML=clean.replace("<svg","<svg style=\"max-width:100%;max-height:300px\"");
   var vb=root.getAttribute("viewBox")||"—",w=root.getAttribute("width")||"—",h=root.getAttribute("height")||"—";
   return ["SVG — viewBox: "+vb+" · width: "+w+" · height: "+h+" · size: "+(new Blob([inp]).size/1024).toFixed(2)+" KB","Elements: "+Object.keys(counts).map(function(k){return k+" ×"+counts[k];}).join(" · "),"","Preview above is the sanitised copy (scripts, event handlers and javascript: links removed)."].join("\n");
 }});
