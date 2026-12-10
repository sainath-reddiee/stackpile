/* Stackpile tool: team-generator (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("team-generator",{id:"team-generator",cat:"Utilities",name:"Random Team Generator",desc:"Shuffle a list of names into fair teams — one per line, pick how many teams, and the deal is round-robin so no team stacks the first picks.",
 sample:"Asha\nBala\nChitra\nDeepak\nEsha\nFarhan\nGita\nHari\nIra\nJaya",
 extras:'<label>Teams <input id="tgN" type="number" min="2" max="20" value="2" style="width:70px"></label>',
 run:function(inp){
  var names=inp.split(/\n/).map(function(x){return x.trim();}).filter(Boolean);
  var n=parseInt(($("tgN")&&$("tgN").value)||"2",10)||2;
  if(names.length<n)throw new Error("You need at least as many names as teams ("+names.length+" names, "+n+" teams).");
  var a=names.slice();
  for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}
  var teams=[];for(var k=0;k<n;k++)teams.push([]);
  a.forEach(function(name,idx){teams[idx%n].push(name);});
  return teams.map(function(t,idx){return "Team "+(idx+1)+" ("+t.length+"):\n"+t.map(function(x){return "  · "+x;}).join("\n");}).join("\n\n")+"\n\nPress Run again to re-shuffle.";
 }});
