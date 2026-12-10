/* Stackpile tool: classical-ciphers (Security). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("classical-ciphers",{id:"classical-ciphers",cat:"Security",name:"Classical Ciphers (Vigenère · Atbash · ROT47)",desc:"The pre-computer cipher shelf in one tool: Vigenère (keyed polyalphabetic), Atbash (alphabet mirror) and ROT47 (printable-ASCII rotation). For puzzles and learning — none of these resist real cryptanalysis.",sample:"ATTACKATDAWN",
 extras:'<div class="row"><div><label class="f" for="ccMode">Cipher</label><select id="ccMode"><option value="vigenere">Vigenère</option><option value="atbash">Atbash</option><option value="rot47">ROT47</option></select></div><div><label class="f" for="ccKey">Vigenère key</label><input type="text" id="ccKey" value="LEMON"></div><div><label class="f" for="ccDir">Direction</label><select id="ccDir"><option value="enc">Encrypt</option><option value="dec">Decrypt</option></select></div></div>',
 run:function(inp){var mode=($("ccMode")&&$("ccMode").value)||"vigenere",dec=(($("ccDir")&&$("ccDir").value)==="dec");
 if(mode==="atbash"){return inp.replace(/[A-Za-z]/g,function(ch){var base=ch<="Z"?65:97;return String.fromCharCode(base+25-(ch.charCodeAt(0)-base));});}
 if(mode==="rot47"){return inp.replace(/[!-~]/g,function(ch){return String.fromCharCode(33+(ch.charCodeAt(0)-33+47)%94);});}
 var key=(($("ccKey")&&$("ccKey").value)||"").toUpperCase().replace(/[^A-Z]/g,"");if(!key)throw new Error("Enter a Vigenère key (letters only).");var ki=0;
 return inp.replace(/[A-Za-z]/g,function(ch){var base=ch<="Z"?65:97;var shift=key.charCodeAt(ki%key.length)-65;ki++;if(dec)shift=(26-shift)%26;return String.fromCharCode(base+(ch.charCodeAt(0)-base+shift)%26);});}});
