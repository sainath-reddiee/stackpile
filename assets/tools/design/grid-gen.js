/* Stackpile tool: grid-gen (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("grid-gen",{id:"grid-gen",cat:"Design",name:"CSS Grid Generator",desc:"Generate production CSS Grid — a fixed-column layout plus the responsive auto-fit variant that usually replaces it a week later.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="grCols">Columns</label><input type="number" id="grCols" value="3" min="1" max="12"></div><div><label class="f" for="grGap">Gap (px)</label><input type="number" id="grGap" value="16" min="0" max="64"></div><div><label class="f" for="grMin">Responsive min item (px)</label><input type="number" id="grMin" value="260" min="120" max="600"></div></div>',
 noInput:true,
 run:function(){
   var c=Math.min(12,Math.max(1,parseInt($("grCols").value,10)||3)),g=parseInt($("grGap").value,10)||16,m=parseInt($("grMin").value,10)||260;
   return [".grid {","  display: grid;","  grid-template-columns: repeat("+c+", 1fr);","  gap: "+g+"px;","}","","/* Responsive variant — columns wrap automatically, no media queries: */",".grid-auto {","  display: grid;","  grid-template-columns: repeat(auto-fit, minmax("+m+"px, 1fr));","  gap: "+g+"px;","}","","/* Stack on small screens if you keep the fixed version: */","@media (max-width: 700px) {","  .grid { grid-template-columns: 1fr; }","}"].join("\n");
 }});
