/* Stackpile tool: ungoogle-link (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ungoogle-link",{id:"ungoogle-link",cat:"Developer",name:"Un-Google a Link",desc:"Paste a redirect-wrapped link — a Google /url?q=…, a DuckDuckGo uddg=…, a Facebook l.php?u=…, or any URL carrying url= / u= / target= / redirect= parameters — and get the real destination back, decoded. Links with no wrapper are returned unchanged with a note.",
 sample:"https://www.google.com/url?q=https%3A%2F%2Fdataengineerhub.blog%2Fposts%2Fdbt&sa=D&source=editors",
 run:function(inp){
   var s=inp.trim();
   if(!s)throw new Error("Paste a link first.");
   var u;
   try{u=new URL(s);}catch(e){throw new Error("That does not parse as a URL.");}
   var keys=["q","url","u","uddg","target","redirect","redirect_url","dest","destination","to"];
   function unwrap(urlObj,depth){
     for(var i=0;i<keys.length;i++){
       var v=urlObj.searchParams.get(keys[i]);
       if(v&&/^https?:\/\//i.test(v)){
         if(depth<3){try{var deeper=unwrap(new URL(v),depth+1);if(deeper)return deeper;}catch(e){}}
         return {target:v,from:urlObj.hostname,param:keys[i]};
       }
     }
     return null;
   }
   var found=unwrap(u,0);
   if(found)return found.target+"\n\nExtracted from the '"+found.param+"' parameter of "+found.from+".";
   return s+"\n\nNo redirect wrapper found — this link already points at its destination (or the wrapper uses a parameter this tool does not know).";
 }});
