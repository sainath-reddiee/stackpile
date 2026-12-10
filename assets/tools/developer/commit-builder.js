/* Stackpile tool: commit-builder (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("commit-builder",{id:"commit-builder",cat:"Developer",name:"Conventional Commit Builder",desc:"Build a Conventional Commits header — type(scope): subject — with the two mistakes that get PRs bounced (overlong header, trailing full stop) flagged.",
 sample:"add freshness check to orders pipeline",
 extras:'<div class="row"><div><label class="f" for="cmType">Type</label><select id="cmType"><option>feat</option><option>fix</option><option>docs</option><option>refactor</option><option>perf</option><option>test</option><option>build</option><option>ci</option><option>chore</option><option>style</option><option>revert</option></select></div><div><label class="f" for="cmScope">Scope (optional)</label><input type="text" id="cmScope" value="dbt"></div></div>',
 run:function(inp){
   var type=($("cmType")&&$("cmType").value)||"feat",scope=(($("cmScope")&&$("cmScope").value)||"").trim();
   var subject=inp.trim().split("\n")[0]; if(!subject)throw new Error("Type the commit subject — imperative mood, no full stop.");
   var head=type+(scope?"("+scope+")":"")+": "+subject.charAt(0).toLowerCase()+subject.slice(1);
   var warns=[];
   if(head.length>72)warns.push("Warning: header is "+head.length+" characters — many teams cap at 50-72.");
   if(/\.$/.test(subject))warns.push("Warning: subject ends with a full stop — the convention drops it.");
   if(/^(added|adds|adding|fixed|fixes|changed|changes)\b/i.test(subject))warns.push("Warning: subject reads past-tense — use imperative (\"add\", not \"added\").");
   return head+"\n\n"+(warns.length?warns.join("\n"):"Header follows Conventional Commits: type(scope): subject, imperative, no full stop.")+"\n\nfeat = user-facing feature · fix = bug fix · docs/refactor/perf/test/build/ci/chore/style/revert for everything else. Breaking changes get a \"!\" after the type and a BREAKING CHANGE: footer.";
 }});
