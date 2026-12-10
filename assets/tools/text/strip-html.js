/* Stackpile tool: strip-html (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("strip-html",{id:"strip-html",cat:"Text",name:"Strip HTML Tags",desc:"Remove all HTML tags and decode entities, leaving readable plain text — block tags become line breaks.",sample:"<h1>Title</h1><p>Hello <b>world</b> &amp; friends</p><ul><li>One</li><li>Two</li></ul>",
 run:function(inp){var s=inp.replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)[^>]*>/gi,"\n").replace(/<li[^>]*>/gi,"• ").replace(/<[^>]+>/g,"");var ta=document.createElement("textarea");ta.innerHTML=s;s=ta.value;return s.split(/\n/).map(function(l){return l.trim();}).filter(function(l,i,a){return l||(a[i-1]&&a[i+1]);}).join("\n").trim();}});
