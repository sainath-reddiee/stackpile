/* Stackpile tool: php-format (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("php-format",{id:"php-format",cat:"Developer",name:"PHP Formatter (Prettier)",desc:"Real PHP formatting with Prettier and its official PHP plugin (@prettier/plugin-php 0.19.7, MIT) — the same engine editors run: it re-flows arrays, aligns method chains, normalises quotes and brace style (PSR-2 or 1TBS), and reports parse errors with the line, column and the offending line. The first Run downloads Prettier and the plugin (~630 KB together) from the jsDelivr CDN; after that it runs entirely in this tab.",
 sample:"<?php\nfunction greet( $name ) { if( $name ) { echo 'Hello ' . $name; } else { echo 'Hello, guest'; } }\n$users = array( 'Asha', 'Ravi', 'Meera' );\nforeach( $users as $user ) { greet( $user ); }",
 engineDl:"Prettier + PHP plugin (~630 KB)",
 extras:'<div class="row"><div><label class="f" for="phpWidth">Print width</label><select id="phpWidth"><option value="80">80</option><option value="100">100</option><option value="120">120</option></select></div><div><label class="f" for="phpBrace">Brace style</label><select id="phpBrace"><option value="psr-2">PSR-2 (braces on their own line)</option><option value="1tbs">1TBS (braces on the same line)</option></select></div><div><label class="f" for="phpQuote">Quotes</label><select id="phpQuote"><option value="double">Double (plugin default)</option><option value="single">Single</option></select></div></div>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some PHP first.");
   var w=parseInt(($("phpWidth")&&$("phpWidth").value)||"80",10);
   var brace=($("phpBrace")&&$("phpBrace").value)||"psr-2";
   var single=($("phpQuote")&&$("phpQuote").value)==="single";
   return fmtPhpLib().then(function(){
     try{
       return window.prettier.format(inp,{parser:"php",plugins:[window.prettierPlugins.php],printWidth:w,braceStyle:brace,singleQuote:single});
     }catch(e){throw new Error("Prettier PHP — "+(e&&e.message?e.message:e));}
   });
 }});
