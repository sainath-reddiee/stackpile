/* Stackpile tool: smart-quotes (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("smart-quotes",{id:"smart-quotes",cat:"Text",name:"Smart Quotes to Straight Quotes",desc:"Convert curly quotes, apostrophes, en/em dashes and ellipses from Word or Docs into plain ASCII — safe for code, SQL and CSVs.",sample:"“It’s a ‘test’ — don’t break…”",
 run:function(inp){return inp.replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/–/g,"-").replace(/—/g,"--").replace(/…/g,"...").replace(/[«»]/g,'"').replace(/ /g," ");}});
