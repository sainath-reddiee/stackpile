/* Stackpile tool: post-counter (Social & Marketing). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("post-counter",{id:"post-counter",cat:"Social & Marketing",name:"Post Length Checker",desc:"Check a draft post against platform limits — X, LinkedIn and Instagram captions.",
 sample:"Shipping a tools hub for data engineers today — SQL formatter, cron explainer, Snowflake cost calculator and a full stack directory in one place.",
 run:function(inp){
   var n=inp.length;
   function line(name,limit){var left=limit-n;return name+": "+n+" / "+limit+(left>=0?" ("+left+" left)":" ("+Math.abs(left)+" OVER)");}
   return [line("X / Twitter",280),line("LinkedIn post",3000),line("Instagram caption",2200),line("Threads post",500)].join("\n");
 }});
