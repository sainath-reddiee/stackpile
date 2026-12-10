/* Stackpile tool: svg-optimizer (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("svg-optimizer",{id:"svg-optimizer",cat:"Design",name:"SVG Optimizer (Basic)",desc:"Strip comments, editor metadata and excess whitespace from SVG markup — smaller files, same picture.",
 sample:'<!-- icon -->\n<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><circle cx="12" cy="12" r="10" fill="red"/></svg>',
 run:function(inp){var out=inp.replace(/<!--[\s\S]*?-->/g,"").replace(/<\?xml[\s\S]*?\?>/,"").replace(/<metadata>[\s\S]*?<\/metadata>/g,"").replace(/\s+/g," ").replace(/> </g,"><").trim();return out+"\n\n-- "+inp.length+" → "+out.length+" bytes (basic pass — always preview before shipping)";}});
