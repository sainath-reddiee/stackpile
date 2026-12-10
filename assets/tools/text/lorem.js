/* Stackpile tool: lorem (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("lorem",{id:"lorem",cat:"Text",name:"Lorem Ipsum Generator",desc:"Placeholder paragraphs for mockups, templates and layout tests.",
 sample:"",
 extras:'<label class="f" for="lorN">Paragraphs</label><input type="number" id="lorN" value="3" min="1" max="10">',
 noInput:true,
 run:function(){
   var n=Math.min(10,Math.max(1,parseInt(($("lorN")&&$("lorN").value)||"3",10)||3));
   var s=["Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.","Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.","Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.","Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.","Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam."];
   var out=[];for(var i=0;i<n;i++)out.push(s[i%s.length]+" "+s[(i+2)%s.length]);
   return out.join("\n\n");
 }});
