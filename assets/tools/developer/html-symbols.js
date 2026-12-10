/* Stackpile tool: html-symbols (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("html-symbols",{id:"html-symbols",cat:"Developer",name:"HTML Symbols & Entities Chart",desc:"A reference chart of the symbols that come up in real markup — arrows, maths, currency, punctuation and misc marks — each with its named entity, decimal and hex codes, ready to copy. Pick a group and press Run.",
 sample:"",
 extras:'<label class="f" for="hsCat">Group</label><select id="hsCat"><option value="all">All groups</option><option value="arrows">Arrows</option><option value="math">Maths</option><option value="currency">Currency</option><option value="punct">Punctuation & typography</option><option value="misc">Misc marks</option></select>',
 noInput:true,
 run:function(){
   var which=($("hsCat")&&$("hsCat").value)||"all";
   var groups={
   arrows:[["←","left arrow","&larr;"],["→","right arrow","&rarr;"],["↑","up arrow","&uarr;"],["↓","down arrow","&darr;"],["↔","left-right arrow","&harr;"],["⇒","double right arrow","&rArr;"],["«","left guillemet","&laquo;"],["»","right guillemet","&raquo;"]],
   math:[["×","multiplication","&times;"],["÷","division","&divide;"],["±","plus-minus","&plusmn;"],["−","minus","&minus;"],["≤","less or equal","&le;"],["≥","greater or equal","&ge;"],["≠","not equal","&ne;"],["≈","approximately","&asymp;"],["∞","infinity","&infin;"],["√","square root","&radic;"],["∑","sum","&sum;"],["∏","product","&prod;"],["∫","integral","&int;"],["π","pi","&pi;"],["°","degree","&deg;"],["µ","micro","&micro;"],["½","one half","&frac12;"],["¼","one quarter","&frac14;"],["¾","three quarters","&frac34;"]],
   currency:[["€","euro","&euro;"],["£","pound","&pound;"],["¥","yen","&yen;"],["₹","Indian rupee","&#8377;"],["¢","cent","&cent;"],["¤","currency sign","&curren;"]],
   punct:[["©","copyright","&copy;"],["®","registered","&reg;"],["™","trademark","&trade;"],["§","section","&sect;"],["¶","paragraph","&para;"],["•","bullet","&bull;"],["·","middle dot","&middot;"],["…","ellipsis","&hellip;"],["—","em dash","&mdash;"],["–","en dash","&ndash;"],["‘","left single quote","&lsquo;"],["’","right single quote","&rsquo;"],["“","left double quote","&ldquo;"],["”","right double quote","&rdquo;"],[" ","non-breaking space","&nbsp;"],["&","ampersand","&amp;"],["<","less than","&lt;"],[">","greater than","&gt;"]],
   misc:[["★","star","&#9733;"],["☆","open star","&#9734;"],["♥","heart","&#9829;"],["✓","check mark","&#10003;"],["✗","ballot x","&#10007;"],["⚠","warning sign","&#9888;"],["☰","trigram (menu)","&#9776;"],["♻","recycle","&#9851;"],["⚖","scales","&#9878;"],["✉","envelope","&#9993;"],["☎","telephone","&#9742;"],["⌘","command key","&#8984;"],["⌥","option key","&#8997;"],["⇧","shift key","&#8679;"],["⏎","return key","&#9166;"]],
   };
   function decOf(ch){return ch.codePointAt(0);}
   function hexOf(ch){return "&#x"+ch.codePointAt(0).toString(16).toUpperCase()+";";}
   var keys=which==="all"?Object.keys(groups):[which];
   var out=[];
   keys.forEach(function(k){
     out.push("— "+k.toUpperCase()+" —");
     groups[k].forEach(function(row){
       out.push(row[0]+"  "+row[1].padEnd(22," ")+" named: "+row[2].padEnd(12," ")+" decimal: &#"+decOf(row[0])+";".padEnd(12," ")+" hex: "+hexOf(row[0]));
     });
     out.push("");
   });
   return out.join("\n").trim();
 }});
