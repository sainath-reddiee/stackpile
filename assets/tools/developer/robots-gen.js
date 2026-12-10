/* Stackpile tool: robots-gen (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("robots-gen",{id:"robots-gen",cat:"Developer",name:"robots.txt Generator",desc:"A robots.txt from the paths you want crawlers kept out of (one per line), with an optional sitemap declaration.",sample:"/admin\n/internal-search\n/checkout",
 extras:'<div class="row"><div><label class="f" for="rbMap">Sitemap URL (optional)</label><input type="text" id="rbMap" value="https://example.com/sitemap.xml"></div></div>',
 run:function(inp){var paths=inp.split(/\n/).map(function(s){return s.trim();}).filter(Boolean);var out=["User-agent: *"];paths.forEach(function(p){out.push("Disallow: "+(p[0]==="/"?p:"/"+p));});var map=(($("rbMap")&&$("rbMap").value)||"").trim();if(map)out.push("","Sitemap: "+map);return out.join("\n");}});
