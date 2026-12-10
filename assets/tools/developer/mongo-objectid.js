/* Stackpile tool: mongo-objectid (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("mongo-objectid",{id:"mongo-objectid",cat:"Developer",name:"MongoDB ObjectId Generator",desc:"Fresh ObjectIds — 4-byte timestamp, 5-byte process random, 3-byte counter — plus a readout of the timestamp embedded in any ObjectId you paste.",sample:"",
 extras:'<div class="row"><div><label class="f" for="oidN">How many</label><input type="number" id="oidN" value="5"></div></div>',
 run:function(inp){var paste=inp.trim();if(/^[0-9a-fA-F]{24}$/.test(paste)){var secs=parseInt(paste.slice(0,8),16);return ["ObjectId: "+paste.toLowerCase(),"Embedded timestamp: "+new Date(secs*1000).toISOString()+" ("+secs+")","Random part: "+paste.slice(8,18).toLowerCase()+" · Counter: "+parseInt(paste.slice(18),16)].join("\n");}
 var n=Math.min(100,Math.max(1,parseInt(($("oidN")&&$("oidN").value),10)||5));var rand=new Uint8Array(5);crypto.getRandomValues(rand);var ctr=new Uint8Array(3);crypto.getRandomValues(ctr);var counter=(ctr[0]<<16)|(ctr[1]<<8)|ctr[2];var out=[];
 for(var i=0;i<n;i++){var secs2=Math.floor(Date.now()/1000);var hex=secs2.toString(16).padStart(8,"0")+Array.from(rand).map(function(b){return b.toString(16).padStart(2,"0");}).join("")+((counter+i)%0x1000000).toString(16).padStart(6,"0");out.push(hex);}return out.join("\n");}});
