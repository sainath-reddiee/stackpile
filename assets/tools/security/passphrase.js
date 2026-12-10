/* Stackpile tool: passphrase (Security). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("passphrase",{id:"passphrase",cat:"Security",name:"Passphrase Generator",desc:"Memorable passphrases from random words — easier to type than random characters, strong at 4+ words.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ppWords">Words</label><input type="number" id="ppWords" value="4" min="3" max="8"></div><div><label class="f" for="ppSep">Separator</label><input type="text" id="ppSep" value="-"></div></div>',
 noInput:true,
 run:function(){
   var words=["river","falcon","copper","meadow","harbor","velvet","cinder","orbit","maple","tundra","quartz","saddle","beacon","harvest","cobalt","willow","summit","pepper","lantern","mosaic","timber","voyage","cactus","ember","fjord","granite","hazel","ivory","juniper","karma","lagoon","magnet","nectar","onyx","prairie","riddle","saffron","topaz","umbra","zephyr"];
   var n=Math.min(8,Math.max(3,parseInt(($("ppWords")&&$("ppWords").value)||"4",10)||4)),sep=($("ppSep")&&$("ppSep").value)||"-";
   var arr=new Uint32Array(n);crypto.getRandomValues(arr);var out=[];for(var i=0;i<n;i++)out.push(words[arr[i]%words.length]);
   return out.join(sep)+"\n\n~"+Math.round(n*Math.log2(words.length))+" bits from the word list alone — lengthen it or add a number/symbol for high-value accounts.";
 }});
