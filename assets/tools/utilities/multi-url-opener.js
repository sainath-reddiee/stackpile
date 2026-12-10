/* Stackpile tool: multi-url-opener (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("multi-url-opener",{id:"multi-url-opener",cat:"Utilities",name:"Multiple URL Opener",desc:"Open many URLs at once — one per line — each in its own tab: the morning dashboard round, a list of docs to review, competitor pages to compare. Browsers limit how many tabs a single click may spawn (often around 10, and popup blockers vary), so the tool opens in order and tells you how many it attempted; anything blocked stays in the list for a second pass.",
 sample:"https://dataengineerhub.blog\nhttps://dbt.com\nhttps://snowflake.com",
 run:function(inp){
   var urls=inp.split("\n").map(function(l){return l.trim();}).filter(Boolean).map(function(l){
     return /^https?:\/\//i.test(l)?l:"https://"+l;
   });
   if(!urls.length)throw new Error("Paste at least one URL, one per line.");
   var opened=0;
   if(typeof window!=="undefined"&&window.open){
     urls.slice(0,20).forEach(function(u){
       var w=window.open(u,"_blank","noopener");
       if(w)opened++;
     });
   }
   return "Attempted "+Math.min(urls.length,20)+" URL(s); the browser accepted "+opened+" new tab(s).\n\n"+(opened<urls.length?"Your browser's popup blocker stopped the rest — allow popups for this page, or open the remaining ones from your list.\n\n":"")+urls.join("\n");
 }});
