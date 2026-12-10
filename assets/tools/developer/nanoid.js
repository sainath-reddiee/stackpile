/* Stackpile tool: nanoid (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("nanoid",{id:"nanoid",cat:"Developer",name:"Nano ID / Random String Generator",desc:"Short, URL-safe random IDs (Nano ID style) and random strings for tokens, slugs and fixtures.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="niLen">Length</label><input type="number" id="niLen" value="21" min="4" max="64"></div><div><label class="f" for="niN">How many</label><input type="number" id="niN" value="5" min="1" max="50"></div></div>',
 noInput:true,
 run:function(){
   var len=Math.min(64,Math.max(4,parseInt(($("niLen")&&$("niLen").value)||"21",10)||21)),n=Math.min(50,Math.max(1,parseInt(($("niN")&&$("niN").value)||"5",10)||5));
   var alpha="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-",arr=new Uint32Array(len*n);crypto.getRandomValues(arr);var out=[];
   for(var i=0;i<n;i++){var s="";for(var j=0;j<len;j++)s+=alpha[arr[i*len+j]%alpha.length];out.push(s);}
   return out.join("\n");
 }});
