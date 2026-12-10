/* Stackpile tool: print-size (Images). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("print-size",{id:"print-size",cat:"Images",name:"Image DPI & Paper Size Calculator",desc:"What physical size will an image give at 300 / 150 DPI, and what pixel dimensions do you need for a target sheet size?",
 sample:"3000 | 2000",
 run:function(inp){var p=inp.split("|").map(function(x){return parseFloat(x);});if(p.length<2||!p[0]||!p[1])throw new Error("Use: pixel width | pixel height — e.g. 3000 | 2000");function cm(px,dpi){return (px/dpi*2.54).toFixed(1);}return ["Image: "+p[0]+" × "+p[1]+" px","","At 300 DPI (photo quality): "+cm(p[0],300)+" × "+cm(p[1],300)+" cm","At 150 DPI (poster / large): "+cm(p[0],150)+" × "+cm(p[1],150)+" cm","At 72 DPI (screen):          "+cm(p[0],72)+" × "+cm(p[1],72)+" cm","","For an A4 sheet at 300 DPI you need 2480 × 3508 px."].join("\n");}});
