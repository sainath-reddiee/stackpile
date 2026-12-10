/* Stackpile tool: regex-escape (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("regex-escape",{id:"regex-escape",cat:"Developer",name:"Regex Escape",desc:"Escape a plain string so it can be pasted into a regular expression literally — dots, brackets, stars and all.",sample:"price is $5.00 (approx.) [v2.0]*",
 run:function(inp){return inp.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");}});
