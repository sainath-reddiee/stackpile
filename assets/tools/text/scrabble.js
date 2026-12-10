/* Stackpile tool: scrabble (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("scrabble",{id:"scrabble",cat:"Text",name:"Scrabble Score Calculator",desc:"The board score of a word in English Scrabble letter values — no premium squares, just the tiles. Useful for settling Words With Friends arguments too.",sample:"quiz",
 run:function(inp){var vals={a:1,b:3,c:3,d:2,e:1,f:4,g:2,h:4,i:1,j:8,k:5,l:1,m:3,n:1,o:1,p:3,q:10,r:1,s:1,t:1,u:1,v:4,w:4,x:8,y:4,z:10};var w=inp.trim().toLowerCase();if(!/^[a-z]+$/.test(w))throw new Error("Enter one word, letters only.");var total=0,parts=[];w.split("").forEach(function(c){total+=vals[c];parts.push(c.toUpperCase()+" "+vals[c]);});return [w.toUpperCase()+" scores "+total,parts.join(" · ")].join("\n");}});
