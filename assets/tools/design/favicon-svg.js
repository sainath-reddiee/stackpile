/* Stackpile tool: favicon-svg (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("favicon-svg",{id:"favicon-svg",cat:"Design",name:"Favicon SVG Generator",desc:"Generate an SVG favicon from a letter and two colours: Letter, background, foreground — comma-separated.",
 sample:"T, #26190E, #FFCF4D",
 run:function(inp){var p=inp.split(",").map(function(x){return x.trim();});var letter=(p[0]||"T").slice(0,1).toUpperCase(),bg=p[1]||"#26190E",fg=p[2]||"#FFFFFF";var svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="'+bg+'"/><text x="32" y="44" font-family="Arial, sans-serif" font-size="36" font-weight="700" fill="'+fg+'" text-anchor="middle">'+letter+"</text></svg>";return svg+"\n\nHTML:\n<link rel=\"icon\" type=\"image/svg+xml\" href=\"favicon.svg\">\n\nSave the SVG as favicon.svg. SVG favicons scale to every size; add a 180×180 PNG apple-touch-icon for older iOS.";}});
