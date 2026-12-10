/* Stackpile tool: password (Security). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("password",{id:"password",cat:"Security",name:"Password Generator",desc:"Strong random passwords, memorable passphrases and PINs from the browser crypto API — pick the character classes, exclude look-alike characters, generate a batch of up to 20 at once, and see the entropy of what you made. For database users, service accounts and everything else.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="pwMode">Mode</label><select id="pwMode"><option value="random">Random password</option><option value="phrase">Passphrase (words)</option><option value="pin">PIN (digits only)</option></select></div><div><label class="f" for="pwLen">Length / words / digits</label><input type="number" id="pwLen" value="20" min="4" max="128"></div><div><label class="f" for="pwCount">How many to generate</label><select id="pwCount"><option value="1">1</option><option value="5">5</option><option value="10">10</option><option value="20">20</option></select></div></div>'
 +'<div class="sf-grid" style="margin-top:2px"><label class="check"><input type="checkbox" id="pwLower" checked> Lowercase a–z</label><label class="check"><input type="checkbox" id="pwUpper" checked> Uppercase A–Z</label><label class="check"><input type="checkbox" id="pwDigits" checked> Digits 0–9</label><label class="check"><input type="checkbox" id="pwSym" checked> Symbols</label><label class="check"><input type="checkbox" id="pwNoAmb"> Exclude look-alikes (O/0, l/1, I)</label><label class="check"><input type="checkbox" id="pwCap" checked> Passphrase: capitalise each word</label><label class="check"><input type="checkbox" id="pwSepDigit" checked> Passphrase: add a digit</label></div>'
 +'<div class="row"><div><label class="f" for="pwSep">Passphrase separator</label><select id="pwSep"><option value="-">Hyphen ( - )</option><option value="_">Underscore ( _ )</option><option value=".">Dot ( . )</option><option value=" ">Space</option></select></div></div>',
 noInput:true,
 run:function(){
   function rnd(n){var a=new Uint32Array(1);var lim=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(a);}while(a[0]>=lim);return a[0]%n;}
   function pick(s){return s[rnd(s.length)];}
   var mode=($("pwMode")&&$("pwMode").value)||"random";
   var count=parseInt(($("pwCount")&&$("pwCount").value)||"1",10)||1;
   var out=[],entropy=0;
   if(mode==="pin"){
     var plen=Math.min(12,Math.max(4,parseInt(($("pwLen")&&$("pwLen").value)||"6",10)||6));
     for(var c1=0;c1<count;c1++){var p="";for(var i1=0;i1<plen;i1++)p+=rnd(10);out.push(p);}
     entropy=plen*Math.log2(10);
     out.push("","Entropy: ~"+entropy.toFixed(1)+" bits. A PIN alone is weak — it only works behind lockouts and rate limits (bank cards, device unlock), never as a standalone password.");
   }else if(mode==="phrase"){
     var WORDS=("apple river stone cloud bridge garden market window silver copper meadow harbor lantern velvet cinder falcon juniper marble nectar onyx pepper quartz rocket saddle timber umbrella violet walnut anchor beacon cactus dagger ember fjord glacier heron island jungle karma lagoon magnet nomad oasis prairie quiver raven summit tundra urban vortex willow yarn zenith almond birch canyon desert eclipse forest granite harvest inkwell jasmine kettle lemon olive pioneer ridge solar temple unity wagon yonder atlas breeze cobalt dune flint grove haven iris jade koala lotus mesa nutmeg opal pearl quest topaz vale wave yoke zest mango papaya plum pear peach kiwi melon grape lime mint basil sage thyme clove anise fennel cumin sorrel chive dill kale chard okra beet corn rice wheat barley millet quinoa chestnut hazel acorn pine cedar maple alder aspen poplar spruce cypress bamboo laurel holly ivy fern moss kelp coral shell sand pebble boulder cliff cove strait channel delta marsh swamp moor heath steppe savanna outback scrub taiga iceberg drift snow rain hail sleet storm thunder lightning rainbow aurora comet meteor nebula galaxy cosmos orbit lunar twilight dawn dusk noon midnight").split(" ");
     var wc=Math.min(8,Math.max(3,parseInt(($("pwLen")&&$("pwLen").value)||"4",10)||4));
     var sep=($("pwSep")&&$("pwSep").value)||"-";
     var cap=$("pwCap")&&$("pwCap").checked,dig=$("pwSepDigit")&&$("pwSepDigit").checked;
     for(var c2=0;c2<count;c2++){var ws=[];for(var i2=0;i2<wc;i2++){var w=pick(WORDS);if(cap)w=w.charAt(0).toUpperCase()+w.slice(1);ws.push(w);}var ph=ws.join(sep);if(dig)ph+=sep+rnd(10);out.push(ph);}
     entropy=wc*Math.log2(WORDS.length)+(dig?Math.log2(10):0);
     out.push("","Entropy: ~"+entropy.toFixed(1)+" bits from "+wc+" words out of a "+WORDS.length+"-word list"+(dig?" plus a digit":"")+". Passphrases trade raw density for memorability — four or more words is the floor.");
   }else{
     var len=Math.min(128,Math.max(8,parseInt(($("pwLen")&&$("pwLen").value)||"20",10)||20));
     var pool="";
     if($("pwLower")&&$("pwLower").checked)pool+="abcdefghijklmnopqrstuvwxyz";
     if($("pwUpper")&&$("pwUpper").checked)pool+="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
     if($("pwDigits")&&$("pwDigits").checked)pool+="0123456789";
     if($("pwSym")&&$("pwSym").checked)pool+="!@#$%^&*()-_=+[]{}<>?";
     if($("pwNoAmb")&&$("pwNoAmb").checked)pool=pool.replace(/[O0l1I|`'"]/g,"");
     if(!pool)throw new Error("Tick at least one character class.");
     for(var c3=0;c3<count;c3++){var s="";for(var i3=0;i3<len;i3++)s+=pick(pool);out.push(s);}
     entropy=len*Math.log2(pool.length);
     out.push("","Entropy: ~"+entropy.toFixed(1)+" bits ("+len+" characters from a "+pool.length+"-character pool). 80+ bits is beyond any realistic brute force. Store it in a password manager, never in a ticket or chat.");
   }
   return out.join("\n");
 }});
