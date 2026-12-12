/* Stackpile tool: yaml-json (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("yaml-json",{id:"yaml-json",cat:"Data & Formats",name:"YAML → JSON",desc:"Convert YAML to JSON — nested maps, lists, quoted scalars, nulls and block scalars, parsed with the same in-house YAML parser as YAML → CSV. Anchors/aliases and multi-document files are not supported and error instead of converting silently.",
 sample:"name: nightly_etl\nretries: 2\nowner:\n  team: data\n  active: true",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste YAML first.");
   if(/^---\s*$/m.test(inp)&&inp.trim().indexOf("---")!==0)throw new Error("Multi-document YAML (--- separators) is not supported — convert one document at a time.");
   if(/(^|\s)[&*][A-Za-z_]/.test(inp.replace(/"[^"]*"|'[^']*'/g,"")))throw new Error("YAML anchors/aliases (&name / *name) are not supported by this parser — expand them first so nothing is silently dropped.");
   var obj=SPX.parseYAML(inp.replace(/^---\s*\n/,""));
   return JSON.stringify(obj,null,2);
 }});
