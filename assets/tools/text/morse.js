/* Stackpile tool: morse (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("morse",{id:"morse",cat:"Text",name:"Morse Code Translator",desc:"Text to Morse code, or decode Morse (letters separated by spaces, words by /) back to text.",
 sample:"DATA ENGINEER",
 extras:'<label class="check"><input type="checkbox" id="moDecode"> Decode Morse instead</label>',
 run:function(inp){
   var map={"A":".-","B":"-...","C":"-.-.","D":"-..","E":".","F":"..-.","G":"--.","H":"....","I":"..","J":".---","K":"-.-","L":".-..","M":"--","N":"-.","O":"---","P":".--.","Q":"--.-","R":".-.","S":"...","T":"-","U":"..-","V":"...-","W":".--","X":"-..-","Y":"-.--","Z":"--..","0":"-----","1":".----","2":"..---","3":"...--","4":"....-","5":".....","6":"-....","7":"--...","8":"---..","9":"----.",".":".-.-.-",",":"--..--","?":"..--.."};
   if($("moDecode")&&$("moDecode").checked){var rev={};Object.keys(map).forEach(function(k){rev[map[k]]=k;});return inp.trim().split(/\s*\/\s*/).map(function(w){return w.split(/\s+/).map(function(c){return rev[c]||"?";}).join("");}).join(" ");}
   return inp.toUpperCase().split("").map(function(ch){return ch===" "?" / ":(map[ch]||ch);}).join(" ");
 }});
