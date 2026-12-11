/* Stackpile tool: extract-contacts (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("extract-contacts",{id:"extract-contacts",cat:"Text",name:"Extract Emails, URLs, Phones & Hashtags",desc:"Pull every email, URL, phone number, hashtag and @mention out of messy text into clean lists.",
 sample:"Mail asha@example.com or visit https://example.com/jobs — call 98XXX XXXXX. #DataEngineering @example",
 run:function(inp){
   function grab(label,re){var seen={},list=[];(inp.match(re)||[]).forEach(function(x){if(!seen[x]){seen[x]=1;list.push(x);}});return label+" ("+list.length+"):\n"+(list.length?list.join("\n"):"  (none)");}
   return [grab("Emails",/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g),grab("URLs",/https?:\/\/[^\s)]+/g),grab("Phone numbers",/\+?\d[\d\s-]{8,}\d/g),grab("Hashtags",/#\w+/g),grab("Mentions",/@\w+/g)].join("\n\n");
 }});
