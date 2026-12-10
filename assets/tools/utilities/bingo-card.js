/* Stackpile tool: bingo-card (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("bingo-card",{id:"bingo-card",cat:"Utilities",name:"Bingo Card Generator",desc:"A fresh 5×5 bingo card — B 1–15, I 16–30, N 31–45, G 46–60, O 61–75, FREE in the middle — for game nights, classrooms and workshop icebreakers. Every Run deals a new card.",
 sample:"",
 noInput:true,
 run:function(){
  function pick(lo,n){var pool=[];for(var i=0;i<15;i++)pool.push(lo+i);var out=[];for(var j=0;j<n;j++)out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);return out;}
  var cols=[pick(1,5),pick(16,5),pick(31,5),pick(46,5),pick(61,5)];cols[2][2]="FREE";
  function pad(x){return String(x).padStart(5," ");}
  var out=[["B","I","N","G","O"].map(pad).join("")];
  for(var r=0;r<5;r++)out.push(cols.map(function(c){return pad(c[r]);}).join(""));
  out.push("","A standard 75-ball card: each column draws only from its own range, no number repeats, and the centre is free. Run again for the next player's card.");
  return out.join("\n");
 }});
