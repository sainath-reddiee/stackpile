/* Stackpile tool: blob-css (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("blob-css",{id:"blob-css",cat:"Design",name:"CSS Blob Generator",desc:"Organic blob shapes from four corner radii — the eight-value border-radius trick, computed for you.",sample:"",
 extras:'<div class="row"><div><label class="f" for="blA">Top (%)</label><input type="number" id="blA" value="38"></div><div><label class="f" for="blB">Right (%)</label><input type="number" id="blB" value="62"></div><div><label class="f" for="blC">Bottom (%)</label><input type="number" id="blC" value="55"></div><div><label class="f" for="blD">Left (%)</label><input type="number" id="blD" value="45"></div></div>',
 noInput:true,
 run:function(){var a=parseFloat($("blA").value)||38,b=parseFloat($("blB").value)||62,c=parseFloat($("blC").value)||55,d=parseFloat($("blD").value)||45;var br=a+"% "+(100-a)+"% "+c+"% "+(100-c)+"% / "+d+"% "+b+"% "+(100-b)+"% "+(100-d)+"%";return [".blob {","  width: 320px; height: 320px;","  background: linear-gradient(135deg, #2563eb, #7c3aed);","  border-radius: "+br+";","}","","border-radius: "+br+";"].join("\n");}});
