/* Stackpile tool: age-calc (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("age-calc",{id:"age-calc",cat:"Utilities",name:"Age Calculator",desc:"Exact age from a date of birth — years, months, days, total days and the next birthday.",
 sample:"1995-06-15",
 run:function(inp){var dob=new Date(inp.trim());if(isNaN(dob))throw new Error("Enter a date like 1995-06-15.");var now=new Date();var years=now.getFullYear()-dob.getFullYear();var m=now.getMonth()-dob.getMonth();if(m<0||(m===0&&now.getDate()<dob.getDate()))years--;var days=Math.floor((now-dob)/86400000);var next=new Date(now.getFullYear(),dob.getMonth(),dob.getDate());if(next<now)next.setFullYear(now.getFullYear()+1);return ["Age: "+years+" years","Total days lived: "+days.toLocaleString(),"Next birthday: "+next.toDateString()+" (in "+Math.ceil((next-now)/86400000)+" days)"].join("\n");}});
