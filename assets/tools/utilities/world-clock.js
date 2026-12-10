/* Stackpile tool: world-clock (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("world-clock",{id:"world-clock",cat:"Utilities",name:"World Clock",desc:"The current time in the cities data teams actually span — Hyderabad to San Francisco — computed from your own clock.",sample:"",
 noInput:true,
 run:function(){var zones=[["Hyderabad / IST","Asia/Kolkata"],["Dubai","Asia/Dubai"],["London","Europe/London"],["Berlin","Europe/Berlin"],["New York","America/New_York"],["Chicago","America/Chicago"],["Denver","America/Denver"],["San Francisco","America/Los_Angeles"],["Singapore","Asia/Singapore"],["Tokyo","Asia/Tokyo"],["Sydney","Australia/Sydney"],["UTC","UTC"]];var now=new Date();return zones.map(function(z){return z[0].padEnd(20," ")+new Intl.DateTimeFormat("en-GB",{timeZone:z[1],weekday:"short",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(now);}).join("\n");}});
