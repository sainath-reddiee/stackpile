/* Stackpile tool: nato (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("nato",{id:"nato",cat:"Text",name:"NATO Phonetic Alphabet",desc:"Spell text in the NATO phonetic alphabet — reading IDs, tail numbers and codes over the phone without errors.",
 sample:"dbt-2026",
 run:function(inp){var M={"A":"Alfa","B":"Bravo","C":"Charlie","D":"Delta","E":"Echo","F":"Foxtrot","G":"Golf","H":"Hotel","I":"India","J":"Juliett","K":"Kilo","L":"Lima","M":"Mike","N":"November","O":"Oscar","P":"Papa","Q":"Quebec","R":"Romeo","S":"Sierra","T":"Tango","U":"Uniform","V":"Victor","W":"Whiskey","X":"X-ray","Y":"Yankee","Z":"Zulu","0":"Zero","1":"One","2":"Two","3":"Three","4":"Four","5":"Five","6":"Six","7":"Seven","8":"Eight","9":"Nine","-":"Dash"," ":"(space)"};return inp.toUpperCase().split("").map(function(ch){return M[ch]||ch;}).join(" · ");}});
