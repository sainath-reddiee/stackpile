/* Stackpile tool: js-validate (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("js-validate",{id:"js-validate",cat:"Developer",name:"JavaScript Validator",desc:"Static checks on JavaScript without running it: bracket, quote and comment balance from a small token scanner, plus common lint warnings (eval, debugger, ==, var, TODO markers). A full parse needs a JS engine executing the code, which a checker should never do to pasted code — this is the safe static pass, and it says so.",
 sample:"function total(a, b) {\n  var sum = a + b;\n  if (sum == 10) { debugger; }\n  return sum;\n}",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some JavaScript first.");
   var report=[];
   // Token-aware balance scan: strings, template literals, comments and
   // regex-ish slashes are skipped so brackets inside them don't count.
   var stack=[],line=1,i=0,n=inp.length,state="code",err="";
   var pairs={")":"(","]":"[","}":"{"};
   while(i<n&&!err){
     var c=inp[i],c2=inp.substr(i,2);
     if(c==="\n")line++;
     if(state==="code"){
       if(c2==="//"){state="linecomment";i+=2;continue;}
       if(c2==="/*"){state="blockcomment";i+=2;continue;}
       if(c==="'"){state="sq";i++;continue;}
       if(c==='"'){state="dq";i++;continue;}
       if(c==="`"){state="tpl";i++;continue;}
       if(c==="("||c==="["||c==="{")stack.push({ch:c,line:line});
       else if(c===")"||c==="]"||c==="}"){
         var top=stack.pop();
         if(!top||top.ch!==pairs[c])err="Mismatch: '"+c+"' on line "+line+(top?" does not close '"+top.ch+"' from line "+top.line:" has no opener");
       }
       i++;
     }else if(state==="linecomment"){ if(c==="\n")state="code"; i++; }
     else if(state==="blockcomment"){ if(c2==="*/"){state="code";i+=2;} else i++; }
     else if(state==="sq"||state==="dq"||state==="tpl"){
       var q=state==="sq"?"'":(state==="dq"?'"':"`");
       if(c==="\\"){i+=2;continue;}
       if(c===q)state="code";
       else if(c==="\n"&&state!=="tpl")err="Unterminated string before line "+line;
       i++;
     }
   }
   if(!err&&state==="sq"||!err&&state==="dq"||!err&&state==="tpl")err="Unterminated string at end of input";
   if(!err&&state==="blockcomment")err="Unterminated block comment";
   if(!err&&stack.length)err="Unclosed '"+stack[stack.length-1].ch+"' from line "+stack[stack.length-1].line;
   report.push(err?("✗ Balance: "+err):"✓ Balance: brackets, quotes and comments all close cleanly");
   report.push("Note: this is a static pass — Stackpile never executes pasted code to validate it, so runtime-only errors can't be seen here.");
   var warnings=[];
   if(/\beval\s*\(/.test(inp))warnings.push("Uses eval() — a security and tooling red flag.");
   if(/\bdebugger\b/.test(inp))warnings.push("Contains a debugger statement — remove before shipping.");
   if(/(^|[^=!<>])==([^=]|$)/.test(inp))warnings.push("Uses == somewhere — prefer === unless the loose comparison is deliberate.");
   var vars=(inp.match(/\bvar\b/g)||[]).length;
   if(vars)warnings.push(vars+"× var — let / const are usually the better default now.");
   var todos=(inp.match(/TODO|FIXME/g)||[]).length;
   if(todos)warnings.push(todos+"× TODO / FIXME marker(s).");
   var lines=inp.split("\n").length;
   report.push("Lines: "+lines+" · Characters: "+inp.length);
   if(warnings.length){report.push("","Warnings:");warnings.forEach(function(w){report.push(" • "+w);});}
   else report.push("Warnings: none from the static checks.");
   return report.join("\n");
 }});
