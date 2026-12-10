/* Stackpile tool: ascii-codes (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ascii-codes",{id:"ascii-codes",cat:"Developer",name:"Text to ASCII / Unicode Codes",desc:"Show every character with its decimal and hex code point — or paste space-separated codes to decode them back to text.",sample:"Hello!",
 run:function(inp){var s=inp.trim();if(/^[\d\s,]+$/.test(s)&&/\d/.test(s)){var codes=s.split(/[\s,]+/).filter(Boolean).map(Number);return "Decoded: "+codes.map(function(c){return String.fromCodePoint(c);}).join("");}var out=["char  dec   hex"];Array.prototype.forEach.call(s,function(ch){var cp=ch.codePointAt(0);out.push((ch===" "?"␣":ch).padEnd(5," ")+" "+String(cp).padEnd(5," ")+" 0x"+cp.toString(16).toUpperCase());});return out.join("\n");}});
