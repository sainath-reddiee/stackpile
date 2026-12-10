/* Stackpile tool: pin-gen (Security). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pin-gen",{id:"pin-gen",cat:"Security",name:"PIN Generator",desc:"Random numeric PINs — pick the length and count.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="pinLen">Digits</label><input type="number" id="pinLen" value="6" min="4" max="10"></div><div><label class="f" for="pinN">How many</label><input type="number" id="pinN" value="5" min="1" max="20"></div></div>',
 noInput:true,
 run:function(){var len=Math.min(10,Math.max(4,parseInt(($("pinLen")&&$("pinLen").value)||"6",10)||6)),n=Math.min(20,Math.max(1,parseInt(($("pinN")&&$("pinN").value)||"5",10)||5));var arr=new Uint32Array(len*n);crypto.getRandomValues(arr);var out=[];for(var i=0;i<n;i++){var s="";for(var j=0;j<len;j++)s+=String(arr[i*len+j]%10);out.push(s);}return out.join("\n");}});
