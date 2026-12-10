/* Stackpile tool: gcd-lcm (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("gcd-lcm",{id:"gcd-lcm",cat:"Utilities",name:"GCD & LCM Calculator",desc:"Greatest common divisor and least common multiple for two or more whole numbers.",sample:"48, 180, 24",
 run:function(inp){var nums=(inp.match(/\d+/g)||[]).map(Number);if(nums.length<2)throw new Error("Enter at least two whole numbers.");function g(a,b){while(b){var t=b;b=a%b;a=t;}return a;}var gcd=nums.reduce(g);var lcm=nums.reduce(function(a,b){return a/g(a,b)*b;});return ["Numbers: "+nums.join(", "),"GCD: "+gcd,"LCM: "+lcm.toLocaleString()].join("\n");}});
