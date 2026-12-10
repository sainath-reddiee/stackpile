/* Stackpile tool: utm (Social & Marketing). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("utm",{id:"utm",cat:"Social & Marketing",name:"UTM Link Builder",desc:"Build campaign URLs with utm_source, utm_medium and utm_campaign for posts, newsletters and ads.",
 sample:"",
 extras:'<label class="f" for="utmUrl">Base URL</label><input type="text" id="utmUrl" value="https://dataengineerhub.blog/tools/"><div class="row"><div><label class="f" for="utmSrc">Source</label><input type="text" id="utmSrc" value="linkedin"></div><div><label class="f" for="utmMed">Medium</label><input type="text" id="utmMed" value="social"></div><div><label class="f" for="utmCamp">Campaign</label><input type="text" id="utmCamp" value="tools-hub-launch"></div></div>',
 noInput:true,
 run:function(){
   var base=($("utmUrl").value||"").trim(); if(!base)throw new Error("Enter a base URL.");
   var p=[["utm_source",$("utmSrc").value],["utm_medium",$("utmMed").value],["utm_campaign",$("utmCamp").value]].filter(function(x){return x[1].trim();}).map(function(x){return x[0]+"="+encodeURIComponent(x[1].trim().toLowerCase().replace(/\s+/g,"-"));});
   return base+(base.indexOf("?")>=0?"&":"?")+p.join("&");
 }});
