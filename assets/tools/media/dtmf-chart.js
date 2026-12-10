/* Stackpile tool: dtmf-chart (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dtmf-chart",{id:"dtmf-chart",cat:"Media",name:"DTMF Tone Chart",desc:"The dual-tone frequencies behind phone keypad digits — type digits (0-9, *, #, A-D) and get each tone pair.",
 sample:"1800",
 run:function(inp){var rows={"1":[697,1209],"2":[697,1336],"3":[697,1477],"A":[697,1633],"4":[770,1209],"5":[770,1336],"6":[770,1477],"B":[770,1633],"7":[852,1209],"8":[852,1336],"9":[852,1477],"C":[852,1633],"*":[941,1209],"0":[941,1336],"#":[941,1477],"D":[941,1633]};var chars=inp.trim().toUpperCase().split("").filter(function(c){return c.trim();});if(!chars.length||chars.some(function(c){return !rows[c];}))throw new Error("Type keypad characters only: 0-9, *, #, A-D.");return chars.map(function(c){return c+": "+rows[c][0]+" Hz + "+rows[c][1]+" Hz";}).join("\n")+"\n\nDTMF = one low-group + one high-group sine played together (~70 ms per digit in classic telephony).";}});
