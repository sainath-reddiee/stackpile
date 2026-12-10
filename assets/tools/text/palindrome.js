/* Stackpile tool: palindrome (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("palindrome",{id:"palindrome",cat:"Text",name:"Palindrome & Anagram Checker",desc:"Is it a palindrome? What are its letter stats? Quick string play with real answers.",
 sample:"Never odd or even",
 run:function(inp){var clean=inp.toLowerCase().replace(/[^a-z0-9]/g,"");var pal=clean===clean.split("").reverse().join("");var freq={};clean.split("").forEach(function(c){freq[c]=(freq[c]||0)+1;});return ["Palindrome (letters/digits only): "+(pal?"YES ✓":"No"),"Cleaned: "+clean,"Length: "+clean.length,"Unique characters: "+Object.keys(freq).length,"","Anagram signature (sorted letters): "+clean.split("").sort().join("")+" — two phrases with the same signature are anagrams."].join("\n");}});
