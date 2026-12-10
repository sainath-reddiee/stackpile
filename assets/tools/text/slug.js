/* Stackpile tool: slug (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("slug",{id:"slug",cat:"Text",name:"Slug Generator",desc:"Turn a title into a clean URL slug for blog posts, docs pages and file names.",
 sample:"Snowflake Cost Optimisation: 10 Fixes That Actually Work!",
 run:function(inp){
   return inp.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
 }});
