/* Stackpile tool: whitespace-viz (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("whitespace-viz",{id:"whitespace-viz",cat:"Text",name:"Whitespace Visualizer",desc:"Make the invisible visible: spaces become ·, tabs become →, line ends get ¶ — find trailing spaces and mixed indentation.",sample:"def f():\n\treturn  42  ",
 run:function(inp){var lines=inp.split(/\r?\n/);var trail=0;var out=lines.map(function(l){if(/ $/.test(l)||/\t$/.test(l))trail++;return l.replace(/\t/g,"→").replace(/ /g,"·")+"¶";});out.push("","Lines: "+lines.length+" · lines with trailing whitespace: "+trail+" · tabs: "+(inp.split("\t").length-1)+" · spaces: "+(inp.split(" ").length-1));return out.join("\n");}});
