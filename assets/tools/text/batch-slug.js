/* Stackpile tool: batch-slug (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("batch-slug",{id:"batch-slug",cat:"Text",name:"Batch Slug Generator",desc:"Slugify many titles at once — one per line in, one clean URL slug per line out.",
 sample:"Snowflake Cost Guide\n10 dbt Tips & Tricks!\nHello, World — Again",
 run:function(inp){return inp.split(/\n/).map(function(l){return l.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");}).filter(Boolean).join("\n");}});
