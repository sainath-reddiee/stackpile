/* Stackpile tool: hashtags (Social & Marketing). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("hashtags",{id:"hashtags",cat:"Social & Marketing",name:"Hashtag Generator",desc:"Turn keywords into clean CamelCase hashtags for LinkedIn, X and Instagram posts.",
 sample:"data engineering, snowflake, dbt, sql tips",
 run:function(inp){var tags=inp.split(/[,\n]+/).map(function(k){return k.trim();}).filter(Boolean).map(function(k){return "#"+k.split(/\s+/).map(function(w){return w.charAt(0).toUpperCase()+w.slice(1);}).join("").replace(/[^A-Za-z0-9]/g,"");});if(!tags.length)throw new Error("Enter keywords, comma-separated.");return tags.join(" ")+"\n\n-- "+tags.length+" hashtag(s). On LinkedIn, 3–5 targeted tags beat 20 generic ones.";}});
