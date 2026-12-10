/* Stackpile tool: fancy-text (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("fancy-text",{id:"fancy-text",cat:"Text",name:"Fancy Text Generator",desc:"Convert text to 𝐛𝐨𝐥𝐝, 𝑖𝑡𝑎𝑙𝑖𝑐 and 𝚖𝚘𝚗𝚘𝚜𝚙𝚊𝚌𝚎 Unicode styles for social posts — all 8+ Jellykit fancy variants collapsed into one tool.",
 sample:"Data Engineer",
 run:function(inp){
   function style(text,upA,upA2,lowA,lowA2,dig,dig2){return text.split("").map(function(ch){var c=ch.charCodeAt(0);if(c>=65&&c<=90)return String.fromCodePoint(upA+(c-65));if(c>=97&&c<=122)return String.fromCodePoint(lowA+(c-97));if(c>=48&&c<=57&&dig)return String.fromCodePoint(dig+(c-48));return ch;}).join("");}
   var scriptExceptions={"B":0x212C,"E":0x2130,"F":0x2131,"H":0x210B,"I":0x2110,"L":0x2112,"M":0x2133,"R":0x211B,"e":0x212F,"g":0x210A,"o":0x2134};
   function scriptStyle(text){return text.split("").map(function(ch){if(scriptExceptions[ch])return String.fromCodePoint(scriptExceptions[ch]);var c=ch.charCodeAt(0);if(c>=65&&c<=90)return String.fromCodePoint(0x1D49C+(c-65));if(c>=97&&c<=122)return String.fromCodePoint(0x1D4B6+(c-97));return ch;}).join("");}
   function strike(text){return text.split("").map(function(ch){return ch+"̶";}).join("");}
   var flipMap={"a":"ɐ","b":"q","c":"ɔ","d":"p","e":"ǝ","f":"ɟ","g":"ƃ","h":"ɥ","i":"ᴉ","j":"ɾ","k":"ʞ","l":"l","m":"ɯ","n":"u","o":"o","p":"d","q":"b","r":"ɹ","s":"s","t":"ʇ","u":"n","v":"ʌ","w":"ʍ","x":"x","y":"ʎ","z":"z","A":"∀","B":"𐐒","C":"Ɔ","E":"Ǝ","F":"Ⅎ","G":"⅁","H":"H","J":"ſ","L":"˥","M":"W","N":"N","P":"Ԁ","R":"ᴚ","T":"⊥","U":"∩","V":"Λ","Y":"⅄",".":"˙",",":"'","'":",","\"":",,","!":"¡","?":"¿","(":")",")":"(","[":"]","]":"[","{":"}","}":"{","<":">",">":"<","&":"⅋","_":"‾"};
   function upside(text){return text.split("").reverse().map(function(ch){return flipMap[ch]||ch;}).join("");}
   var smallCapsMap={"a":"ᴀ","b":"ʙ","c":"ᴄ","d":"ᴅ","e":"ᴇ","f":"ꜰ","g":"ɢ","h":"ʜ","i":"ɪ","j":"ᴊ","k":"ᴋ","l":"ʟ","m":"ᴍ","n":"ɴ","o":"ᴏ","p":"ᴘ","q":"ǫ","r":"ʀ","s":"s","t":"ᴛ","u":"ᴜ","v":"ᴠ","w":"ᴡ","x":"x","y":"ʏ","z":"ᴢ"};
   function smallCaps(text){return text.toLowerCase().split("").map(function(ch){return smallCapsMap[ch]||ch;}).join("");}
   function bubble(text){return text.split("").map(function(ch){var c=ch.charCodeAt(0);if(c>=65&&c<=90)return String.fromCodePoint(0x24B6+(c-65));if(c>=97&&c<=122)return String.fromCodePoint(0x24D0+(c-97));if(c>=49&&c<=57)return String.fromCodePoint(0x2460+(c-49));if(ch==="0")return "⓪";return ch;}).join("");}
   return ["Bold:        "+style(inp,0x1D400,0,0x1D41A,0,0x1D7CE),"Italic:      "+style(inp,0x1D434,0,0x1D44E,0,0),"Bold Italic: "+style(inp,0x1D468,0,0x1D482,0,0),"Script:      "+scriptStyle(inp),"Monospace:   "+style(inp,0x1D670,0,0x1D68A,0,0x1D7F6),"Sans Bold:   "+style(inp,0x1D5D4,0,0x1D5EE,0,0x1D7EC),"Strikethrough: "+strike(inp),"Upside Down: "+upside(inp),"Small Caps:  "+smallCaps(inp),"Bubble:      "+bubble(inp)].join("\n")+"\n\nCopy any line into LinkedIn / X / Instagram — these are Unicode characters, not fonts, so they paste anywhere.";
 }});
