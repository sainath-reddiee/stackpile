/* Stackpile tool: linkedin-fmt (Social & Marketing). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("linkedin-fmt",{id:"linkedin-fmt",cat:"Social & Marketing",name:"LinkedIn Post Formatter",desc:"Format a LinkedIn post with Unicode bold headings and clean line breaks that survive LinkedIn's editor.",
 sample:"What I learned shipping a tools hub\nBatch work beats big-bang rewrites every time.",
 run:function(inp){function bold(t){return t.split("").map(function(ch){var c=ch.charCodeAt(0);if(c>=65&&c<=90)return String.fromCodePoint(0x1D5D4+(c-65));if(c>=97&&c<=122)return String.fromCodePoint(0x1D5EE+(c-97));if(c>=48&&c<=57)return String.fromCodePoint(0x1D7EC+(c-48));return ch;}).join("");}var lines=inp.split("\n");if(lines.length)lines[0]=bold(lines[0]);return lines.join("\n\n")+"\n\n— Formatted: first line bolded, blank lines doubled (LinkedIn collapses single breaks in some editors).";}});
