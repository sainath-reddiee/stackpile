/* Stackpile tool: leet (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("leet",{id:"leet",cat:"Text",name:"Leetspeak Converter",desc:"Text to classic 1337 leetspeak (a→4, e→3, o→0, s→5, t→7…) — for CTF warm-ups, gamer tags and nostalgia.",sample:"hello leet world",
 run:function(inp){var map={a:"4",b:"8",e:"3",g:"6",i:"1",l:"1",o:"0",s:"5",t:"7",z:"2"};return inp.replace(/[a-z]/gi,function(ch){var k=ch.toLowerCase();return map[k]||ch;});}});
