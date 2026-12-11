/* Stackpile tool: svg-viewer (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("svg-viewer",{id:"svg-viewer",cat:"Design",name:"SVG Viewer & Inspector",desc:"Paste an SVG and see it rendered safely (scripts, event handlers, external references and animation stripped first, so nothing is fetched), with its viewBox, dimensions, element counts and file size — the safe way to eyeball an icon or illustration you were handed.",
 sample:"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#f2517c\"/></svg>",
 extras:'<div id="svgPrev" class="md-preview" style="min-height:120px;display:flex;align-items:center;justify-content:center"><p style="margin:0;color:var(--ink-2)">The sanitised preview appears here when you run the tool.</p></div>',
 run:function(inp){
   if(!/<svg[\s>]/i.test(inp))throw new Error("Paste an <svg> document first.");
   if(/<!DOCTYPE[^>]*(\[|ENTITY|SYSTEM|PUBLIC)/i.test(inp))throw new Error("That SVG has a DOCTYPE with entities or an external DTD; remove it and paste the <svg> element only.");
   var doc=new DOMParser().parseFromString(inp,"image/svg+xml");
   if(doc.querySelector("parsererror"))throw new Error("That did not parse as SVG.");
   var root=doc.querySelector("svg");
   if(!root)throw new Error("That did not parse as SVG.");
   var counts={};
   doc.querySelectorAll("*").forEach(function(el){var tag=el.tagName.toLowerCase();counts[tag]=(counts[tag]||0)+1;});
   /* Allowlist scrub: the pasted SVG is untrusted and the preview is inline in this page, so nothing
      may run script, animate an href, or fetch a remote resource. <style> is removed outright (its
      selectors would apply to the whole page, not just the preview); presentation attributes and
      scrubbed inline style survive. <use>/<image> keep only same-document (#id) or embedded raster
      data: references. Element ids are namespaced so they cannot collide with the page's own ids. */
   var TAGS={svg:1,g:1,defs:1,desc:1,title:1,symbol:1,use:1,path:1,rect:1,circle:1,ellipse:1,line:1,
     polyline:1,polygon:1,text:1,tspan:1,textpath:1,marker:1,pattern:1,clippath:1,mask:1,
     lineargradient:1,radialgradient:1,stop:1,filter:1,image:1,a:1,switch:1,view:1,
     feblend:1,fecolormatrix:1,fecomponenttransfer:1,fecomposite:1,feconvolvematrix:1,
     fediffuselighting:1,fedisplacementmap:1,fedistantlight:1,fedropshadow:1,feflood:1,
     fefunca:1,fefuncb:1,fefuncg:1,fefuncr:1,fegaussianblur:1,femerge:1,femergenode:1,
     femorphology:1,feoffset:1,fepointlight:1,fespecularlighting:1,fespotlight:1,fetile:1,feturbulence:1};
   var ATTRS={id:1,viewbox:1,xmlns:1,"xmlns:xlink":1,width:1,height:1,x:1,y:1,x1:1,y1:1,x2:1,y2:1,
     cx:1,cy:1,r:1,rx:1,ry:1,d:1,points:1,transform:1,opacity:1,fill:1,"fill-opacity":1,"fill-rule":1,
     stroke:1,"stroke-width":1,"stroke-opacity":1,"stroke-linecap":1,"stroke-linejoin":1,
     "stroke-dasharray":1,"stroke-dashoffset":1,"stroke-miterlimit":1,"clip-rule":1,"clip-path":1,
     mask:1,filter:1,color:1,visibility:1,display:1,overflow:1,"font-family":1,"font-size":1,
     "font-weight":1,"font-style":1,"letter-spacing":1,"text-anchor":1,"dominant-baseline":1,
     "alignment-baseline":1,"baseline-shift":1,dx:1,dy:1,rotate:1,textlength:1,lengthadjust:1,
     startoffset:1,side:1,method:1,spacing:1,gradientunits:1,gradienttransform:1,spreadmethod:1,
     offset:1,"stop-color":1,"stop-opacity":1,clippathunits:1,maskunits:1,maskcontentunits:1,
     patternunits:1,patterncontentunits:1,patterntransform:1,markerwidth:1,markerheight:1,
     markerunits:1,refx:1,refy:1,orient:1,"marker-start":1,"marker-mid":1,"marker-end":1,
     preserveaspectratio:1,pathlength:1,"vector-effect":1,"shape-rendering":1,"text-rendering":1,
     "image-rendering":1,"color-interpolation":1,"color-interpolation-filters":1,"flood-color":1,
     "flood-opacity":1,"lighting-color":1,"xml:space":1,"aria-label":1,role:1,style:1,
     in:1,in2:1,result:1,mode:1,operator:1,k1:1,k2:1,k3:1,k4:1,scale:1,xchannelselector:1,
     ychannelselector:1,stddeviation:1,basefrequency:1,numoctaves:1,seed:1,stitchtiles:1,type:1,
     values:1,tablevalues:1,slope:1,intercept:1,amplitude:1,exponent:1,radius:1,kernelmatrix:1,
     kernelunitlength:1,divisor:1,bias:1,targetx:1,targety:1,edgemode:1,preservealpha:1,
     surfacescale:1,diffuseconstant:1,specularconstant:1,specularexponent:1,azimuth:1,elevation:1,
     pointsatx:1,pointsaty:1,pointsatz:1,limitingconeangle:1,"filterunits":1,"primitiveunits":1};
   function refOk(tag,v){
     var s=String(v).replace(/[\t\r\n]/g,"").trim();
     if(tag==="use"||tag==="textpath")return /^#[^\s]+$/.test(s)?s:null;
     if(tag==="image")return /^data:image\/(png|jpe?g|gif|webp|bmp|avif)\s*;/i.test(s)?s:null;
     if(tag==="a")return /^(https?:\/\/[^\s]+|mailto:[^\s]+|#[^\s]*)$/i.test(s)?s:null;
     return null;
   }
   function cssOk(style){
     var out=[];
     String(style).split(";").forEach(function(decl){
       var i=decl.indexOf(":");if(i<0)return;
       var prop=decl.slice(0,i).trim().toLowerCase(),val=decl.slice(i+1).trim();
       if(!/^[a-z-]+$/.test(prop)||!val)return;
       if(/expression\s*\(|javascript:|vbscript:|behavior|-moz-binding|@import|var\s*\(|[\\<>]|\/\*/i.test(val))return;
       var urls=val.match(/url\s*\([^)]*\)/gi)||[];
       for(var k=0;k<urls.length;k++)if(!/^url\s*\(\s*['"]?#[^)'"\s]+['"]?\s*\)$/i.test(urls[k]))return;
       if(/position\s*:\s*(fixed|absolute|sticky)/i.test(decl))return;
       out.push(prop+":"+val);
     });
     return out.join(";");
   }
   var idMap={};
   doc.querySelectorAll("[id]").forEach(function(el){
     var old=el.getAttribute("id");
     if(old&&!idMap[old])idMap[old]="spv-"+old.replace(/[^\w-]/g,"-");
   });
   function rewriteRefs(v){
     return String(v).replace(/url\(\s*(['"]?)#([^)'"\s]+)\1\s*\)/gi,function(m,q,id){
       return idMap[id]?"url(#"+idMap[id]+")":m;});
   }
   (function walk(node){
     Array.prototype.slice.call(node.childNodes).forEach(function(n){
       if(n.nodeType===8){n.remove();return;}
       if(n.nodeType!==1)return;
       var tag=n.tagName.toLowerCase();
       if(!TAGS[tag]){n.remove();return;} /* script, foreignObject, style, animate/set, iframe, ... */
       walk(n);
       Array.prototype.slice.call(n.attributes).forEach(function(a){
         var nm=a.name.toLowerCase(),v=a.value,keep=null;
         if(nm==="href"||nm==="xlink:href")keep=refOk(tag,v);
         else if(nm==="id")keep=idMap[v]||null;
         else if(nm==="style")keep=cssOk(v)||null;
         else if(ATTRS[nm]){
           keep=v;
           if(/url\s*\(/i.test(v)){ /* paint/clip/mask/filter refs: same-document only */
             var urls=v.match(/url\s*\([^)]*\)/gi)||[],bad=false;
             urls.forEach(function(u){if(!/^url\s*\(\s*['"]?#[^)'"\s]+['"]?\s*\)$/i.test(u))bad=true;});
             if(bad)keep=null;else keep=rewriteRefs(v);
           }
           if(keep!=null&&/javascript:|vbscript:|data:text/i.test(keep))keep=null;
         }
         /* everything else — on*, src, class, target, begin/values on animation, data-* — is dropped */
         if(keep==null)n.removeAttribute(a.name);else if(keep!==v)n.setAttribute(a.name,keep);
       });
       if(tag==="a"&&n.getAttribute("href")&&/^https?:/i.test(n.getAttribute("href"))){
         n.setAttribute("target","_blank");n.setAttribute("rel","noopener noreferrer");}
       var href=n.getAttribute("href");
       if(href&&href.charAt(0)==="#"&&idMap[href.slice(1)])n.setAttribute("href","#"+idMap[href.slice(1)]);
       var xh=n.getAttribute("xlink:href");
       if(xh&&xh.charAt(0)==="#"&&idMap[xh.slice(1)])n.setAttribute("xlink:href","#"+idMap[xh.slice(1)]);
       if(n.hasAttribute("style"))n.setAttribute("style",rewriteRefs(n.getAttribute("style")));
     });
   })(doc);
   var rootStyle=cssOk(root.getAttribute("style")||"");
   root.setAttribute("style",(rootStyle?rootStyle+";":"")+"max-width:100%;max-height:300px");
   var clean=new XMLSerializer().serializeToString(root);
   var prev=$("svgPrev");if(prev)prev.innerHTML=clean;
   var vb=root.getAttribute("viewBox")||"—",w=root.getAttribute("width")||"—",h=root.getAttribute("height")||"—";
   return ["SVG — viewBox: "+vb+" · width: "+w+" · height: "+h+" · size: "+(new Blob([inp]).size/1024).toFixed(2)+" KB","Elements: "+Object.keys(counts).map(function(k){return k+" ×"+counts[k];}).join(" · "),"","Preview above is the sanitised copy (scripts, event handlers, animation, style elements and external references removed; nothing was fetched)."].join("\n");
 }});
