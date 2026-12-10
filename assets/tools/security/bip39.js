/* Stackpile tool: bip39 (Security). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("bip39",{id:"bip39",cat:"Security",name:"BIP39 Mnemonic Generator & Validator",desc:"Generate a real BIP39 seed phrase (12 or 24 words) from your browser's secure random generator, or validate a phrase and recover its entropy. Uses the official 2,048-word English list from the BIP-0039 spec, verified against its published test vectors. Safety: a generated phrase IS a wallet seed — anyone who sees it controls the funds. Generate only on a device you trust, never type a real wallet's phrase into any website (use validation offline), and for real money use a hardware wallet.",
 sample:"abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about",
 extras:'<label>Words <select id="b39Len"><option value="128">12 words (128-bit)</option><option value="256">24 words (256-bit)</option></select></label> <span style="font-size:.85rem">Leave the input empty and press Run to generate; paste a phrase to validate it instead.</span>',
 run:function(inp){
  var wordsIn=inp.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if(wordsIn.length&&wordsIn[0]!==""){
    var idxs=[],bad=[];
    wordsIn.forEach(function(wd){var ix=BIP39W.indexOf(wd);if(ix<0)bad.push(wd);idxs.push(ix);});
    if(bad.length)throw new Error("Not BIP39 words: "+bad.join(", ")+" — check spelling (the list uses US spellings, e.g. \"behavior\" is not a BIP39 word, and only the 2,048 official words count).");
    if([12,15,18,21,24].indexOf(wordsIn.length)<0)throw new Error("A BIP39 phrase has 12, 15, 18, 21 or 24 words — this has "+wordsIn.length+".");
    var bits="";idxs.forEach(function(ix){bits+=("00000000000"+ix.toString(2)).slice(-11);});
    var csLen=bits.length/33,entBits=bits.slice(0,bits.length-csLen),csBits=bits.slice(bits.length-csLen);
    var ent=[];for(var i=0;i<entBits.length;i+=8)ent.push(parseInt(entBits.slice(i,i+8),2));
    return bip39Sha256(new Uint8Array(ent)).then(function(h){
      var hb=bip39Bits(h).slice(0,csLen);
      var ok=hb===csBits;
      var hex=ent.map(function(b){return ("0"+b.toString(16)).slice(-2);}).join("");
      return ["Phrase: "+wordsIn.length+" words",ok?"✓ Checksum VALID — this is a well-formed BIP39 mnemonic.":"✗ Checksum INVALID — a word is wrong, misspelt or out of order. No wallet will restore from this phrase as written.","Entropy ("+(ent.length*8)+" bits): "+hex,"","Reminder: validation ran entirely in this tab. Never paste a phrase that holds real funds into any website you do not fully control — including this one; use a hardware wallet or an offline copy for that."].join("\n");
    });
  }
  var entLen=(($("b39Len")&&$("b39Len").value)==="256")?32:16;
  var entB=new Uint8Array(entLen);
  if(!window.crypto||!crypto.getRandomValues)throw new Error("This browser has no secure random generator (crypto.getRandomValues) — refusing to generate a seed phrase from weak randomness.");
  crypto.getRandomValues(entB);
  return bip39Sha256(entB).then(function(h){
    var bits=bip39Bits(entB)+bip39Bits(h).slice(0,entLen*8/32);
    var out=[];
    for(var i=0;i<bits.length;i+=11)out.push(BIP39W[parseInt(bits.slice(i,i+11),2)]);
    return ["Your "+out.length+"-word BIP39 mnemonic (generated locally, never transmitted):","",out.map(function(wd,i){return (i+1)+". "+wd;}).join("   "),"","Entropy: "+Array.prototype.map.call(entB,function(b){return ("0"+b.toString(16)).slice(-2);}).join(""),"Write the phrase on paper, in order, and store it offline. Anyone with these words controls the wallet — this page cannot recover them for you, and neither can anyone else."].join("\n");
  });
 }});
