/* Stackpile tool: pig-latin (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pig-latin",{id:"pig-latin",cat:"Text",name:"Pig Latin Translator",desc:"English to Pig Latin: consonant clusters move to the end with -ay, vowel-initial words take -way. Capitalisation follows the original word.",sample:"hello string apple",
 run:function(inp){return inp.replace(/[A-Za-z]+/g,function(w){var lower=w.toLowerCase();var out;if(/^[aeiou]/.test(lower))out=lower+"way";else{var m=lower.match(/^[^aeiou]+/);var cluster=m?m[0]:"";out=lower.slice(cluster.length)+cluster+"ay";}if(w[0]===w[0].toUpperCase()&&w.length>1&&w[1]===w[1].toUpperCase())return out.toUpperCase();if(w[0]===w[0].toUpperCase())return out[0].toUpperCase()+out.slice(1);return out;});}});
