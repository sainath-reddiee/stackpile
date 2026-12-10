/* Stackpile tool: chinese-zodiac (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("chinese-zodiac",{id:"chinese-zodiac",cat:"Utilities",name:"Chinese Zodiac Finder",desc:"The Chinese zodiac animal and element for a birth year: the 12-year animal cycle (Rat → Pig) crossed with the 10-year element cycle (Wood, Fire, Earth, Metal, Water). One honest caveat, stated rather than hidden: the zodiac year starts at Lunar New Year (late Jan / Feb), so January and early-February birthdays belong to the previous sign — the tool flags those years' edge.",
 sample:"1996",
 run:function(inp){
   var y=parseInt(inp.trim(),10);
   if(isNaN(y)||y<1900||y>2100)throw new Error("Enter a birth year between 1900 and 2100.");
   var animals=["Rat","Ox","Tiger","Rabbit","Dragon","Snake","Horse","Goat","Monkey","Rooster","Dog","Pig"];
   var elements=["Wood","Wood","Fire","Fire","Earth","Earth","Metal","Metal","Water","Water"];
   var animal=animals[(y-4)%12];
   var element=elements[(y-4)%10];
   var traits={Rat:"resourceful, quick-thinking, observant",Ox:"steady, patient, dependable",Tiger:"bold, confident, competitive",Rabbit:"gentle, diplomatic, artistic",Dragon:"energetic, ambitious, charismatic",Snake:"wise, intuitive, private",Horse:"independent, warm, restless",Goat:"kind, creative, empathetic",Monkey:"clever, playful, inventive",Rooster:"observant, precise, outspoken",Dog:"loyal, fair, protective",Pig:"generous, diligent, easygoing"};
   return ["Year: "+y,
     "Sign: "+element+" "+animal,
     "Often described as: "+traits[animal]+".",
     "",
     "Edge case: if the birthday falls in January or early February (before that year's Lunar New Year), the sign is the previous year's — "+elements[((y-1)-4)%10]+" "+animals[((y-1)-4)%12]+"."].join("\n");
 }});
