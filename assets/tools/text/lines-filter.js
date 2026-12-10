/* Stackpile tool: lines-filter (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("lines-filter",{id:"lines-filter",cat:"Text",name:"Keep / Remove Lines Containing…",desc:"Filter a list by content: remove every line containing a word, keep only the lines that contain it, or remove the lines that do NOT contain it. Plain text or a real regular expression, case-sensitive or not — the line surgery that log files, exports and mailing lists always need.",
 sample:"INFO pipeline started\nERROR warehouse timeout\nINFO 42 rows loaded\nERROR disk full\nINFO done",
 extras:'<div class="row"><div><label class="f" for="lfText">Lines containing</label><input type="text" id="lfText" value="ERROR"></div><div><label class="f" for="lfMode">Action</label><select id="lfMode"><option value="remove">Remove matching lines</option><option value="keep">Keep only matching lines</option><option value="removeNot">Remove NON-matching lines (same as keep)</option></select></div></div><label class="check"><input type="checkbox" id="lfRegex"> Treat the text as a regular expression</label><label class="check"><input type="checkbox" id="lfCase"> Case-sensitive</label>',
 run:function(inp){
   var needle=(($("lfText")&&$("lfText").value)||"");
   if(!needle)throw new Error("Enter the text or pattern to match lines against.");
   var mode=($("lfMode")&&$("lfMode").value)||"remove";
   var caseSens=$("lfCase")&&$("lfCase").checked;
   var test;
   if($("lfRegex")&&$("lfRegex").checked){
     var re;
     try{re=new RegExp(needle,caseSens?"":"i");}
     catch(e){throw new Error("That is not a valid regular expression: "+e.message);}
     test=function(l){return re.test(l);};
   }else{
     var n2=caseSens?needle:needle.toLowerCase();
     test=function(l){return (caseSens?l:l.toLowerCase()).indexOf(n2)>=0;};
   }
   var lines=inp.split("\n");
   var kept=lines.filter(function(l){
     var m=test(l);
     return mode==="remove"?!m:m;
   });
   return kept.join("\n")+"\n\n— "+(lines.length-kept.length)+" line(s) removed, "+kept.length+" kept, of "+lines.length+".";
 }});
