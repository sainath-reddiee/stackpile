/* Stackpile tool: pw-strength (Security). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pw-strength",{id:"pw-strength",cat:"Security",name:"Password Strength Checker",desc:"Score a password locally — length, character classes and estimated entropy. The password never leaves the tab.",
 sample:"correct-horse-battery-staple",
 run:function(inp){if(!inp)throw new Error("Enter a password to check.");var size=0;if(/[a-z]/.test(inp))size+=26;if(/[A-Z]/.test(inp))size+=26;if(/\d/.test(inp))size+=10;if(/[^A-Za-z0-9]/.test(inp))size+=33;var ent=Math.round(inp.length*Math.log2(size||2));var label=ent<40?"Weak":ent<60?"Fair":ent<80?"Strong":"Excellent";return ["Length:  "+inp.length+" characters","Entropy: ~"+ent+" bits","Rating:  "+label,"","Tips: 16+ characters, a passphrase of 4+ words, and a unique password per account (use a manager)."].join("\n");}});
