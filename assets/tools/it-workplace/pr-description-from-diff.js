/* Stackpile tool: pr-description-from-diff (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pr-description-from-diff",{id:"pr-description-from-diff",cat:"IT & Workplace",name:"PR Description from Diff",desc:"Paste a git diff and get a pull-request description: summary, files by area, risk flags, a test checklist and a conventional-commit title.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="prIn">Git diff — output of git diff or git diff main...HEAD. Secrets in the diff are masked in the output.</label><textarea id="prIn" rows="12">diff --git a/src/orders/OrderService.java b/src/orders/OrderService.java\n--- a/src/orders/OrderService.java\n+++ b/src/orders/OrderService.java\n@@ -80,6 +80,9 @@ public class OrderService {\n+    if (customerName == null) {\n+        throw new IllegalArgumentException("customerName is required");\n+    }\n     return customerName.length();\ndiff --git a/src/orders/OrderServiceTest.java b/src/orders/OrderServiceTest.java\n--- a/src/orders/OrderServiceTest.java\n+++ b/src/orders/OrderServiceTest.java\n@@ -20,3 +20,8 @@ class OrderServiceTest {\n+    @Test void rejectsNullCustomerName() { }\ndiff --git a/db/migration/V42__add_orders_index.sql b/db/migration/V42__add_orders_index.sql\nnew file mode 100644\n--- /dev/null\n+++ b/db/migration/V42__add_orders_index.sql\n@@ -0,0 +1,2 @@\n+CREATE INDEX idx_orders_customer ON orders(customer_id);</textarea></div></div><div class="row"><div><label class="f" for="prTicket">Ticket / issue (optional)</label><input type="text" id="prTicket" value="ORD-1234"></div></div><p class="mono">On-device parsing of the diff structure. It describes what changed, not why — add the why yourself.</p>',
 noInput:true,
 run:function(){
  var raw=($("prIn").value||"");
  if(!raw.trim())throw new Error("Paste a git diff first — run git diff (or git diff main...HEAD) and paste the output.");
  if(!/^diff --git /m.test(raw))throw new Error("No diff --git headers found. Paste unified git diff output, not a file listing or a commit message.");
  var ticket=($("prTicket").value||"").trim();
  function mask(s){return s.replace(/\b(password|secret|token|api[_-]?key)\s*[:=]\s*\S+/gi,"$1=[MASKED]").replace(/\bBearer\s+\S+/gi,"Bearer [MASKED]").replace(/\bAKIA[0-9A-Z]{16}\b/g,"[MASKED-AWS-KEY]");}
  var files=[],cur=null;
  raw.split(/\r?\n/).forEach(function(l){
    var m=l.match(/^diff --git a\/(.+?) b\/(.+)$/);
    if(m){cur={path:m[2],add:0,del:0,isNew:false,isDeleted:false,renamed:m[1]!==m[2],addedLines:[]};files.push(cur);return;}
    if(!cur)return;
    if(/^new file mode/.test(l))cur.isNew=true;
    else if(/^deleted file mode/.test(l))cur.isDeleted=true;
    else if(/^\+/.test(l)&&!/^\+\+\+/.test(l)){cur.add++;if(cur.addedLines.length<40)cur.addedLines.push(l.slice(1));}
    else if(/^-/.test(l)&&!/^---/.test(l))cur.del++;
  });
  if(!files.length)throw new Error("Diff headers found but no files parsed — check the paste was not truncated.");
  function area(p){
    if(/(^|\/)(test|tests|__tests__|spec)(\/|$)|\.(test|spec)\.|Test\.java$|_test\.go$/.test(p))return "Tests";
    if(/migration|\.sql$|schema|alembic|flyway|liquibase/i.test(p))return "Database / migration";
    if(/\.md$|docs?\//i.test(p))return "Docs";
    if(/\.ya?ml$|\.toml$|\.ini$|\.env|config|Dockerfile|\.tf$/i.test(p))return "Config / infra";
    if(/\.(css|scss|html|tsx|jsx|vue)$|components?\//i.test(p))return "Frontend / UI";
    if(/auth|security|permission|login|token/i.test(p))return "Auth / security";
    return "Application code";
  }
  var byArea={},totAdd=0,totDel=0;
  files.forEach(function(f){f.area=area(f.path);byArea[f.area]=byArea[f.area]||[];byArea[f.area].push(f);totAdd+=f.add;totDel+=f.del;});
  var risks=[];
  files.forEach(function(f){
    if(f.area==="Database / migration")risks.push("Migration/schema change in "+f.path+" — check backward compatibility, lock time on big tables, and rollback.");
    if(f.area==="Auth / security")risks.push("Auth/security-sensitive file "+f.path+" — needs a careful reviewer, not a skim.");
    if(f.area==="Config / infra")risks.push("Config/infra change in "+f.path+" — confirm the same change exists in every environment.");
    if(f.isDeleted&&f.area==="Tests")risks.push("Test file deleted: "+f.path+" — intentional, or coverage quietly dropping?");
    if(f.add+f.del>400)risks.push("Large change in "+f.path+" ("+(f.add+f.del)+" lines) — consider splitting or guiding the reviewer.");
    f.addedLines.forEach(function(l){
      if(/\b(TODO|FIXME|XXX)\b/.test(l))risks.push("New TODO/FIXME added in "+f.path+": "+mask(l.trim()).slice(0,100));
      if(/console\.log|System\.out\.print|print\(/.test(l)&&f.area==="Application code")risks.push("Possible debug output left in "+f.path+": "+mask(l.trim()).slice(0,100));
      if(/\b(password|secret|api[_-]?key)\s*[:=]\s*["'][^"']+["']/i.test(l))risks.push("Possible hardcoded secret added in "+f.path+" (masked here) — move it to a secret store and rotate if real.");
    });
  });
  var hasTests=!!byArea["Tests"], onlyDocs=files.every(function(f){return f.area==="Docs";});
  var type=onlyDocs?"docs":(files.some(function(f){return f.isNew&&f.area==="Application code";})?"feat":(hasTests&&files.every(function(f){return f.area==="Tests";})?"test":"fix"));
  var scope=(files[0].path.split("/").filter(Boolean)[1]||files[0].path.split("/")[0]||"core").replace(/\.[^.]+$/,"");
  var out=["Pull request description — generated on-device from the diff. Edit the why before posting.","",
    "Suggested title: "+type+"("+scope+"): <one-line outcome>"+(ticket?" ["+ticket+"]":""),
    "  (type guessed from the change shape: "+type+". If this adds behaviour use feat, if it fixes use fix — the diff alone cannot tell.)","",
    "## Summary",
    "Changes "+files.length+" file(s): +"+totAdd+" / -"+totDel+" lines across "+Object.keys(byArea).join(", ")+".",
    "<Add: why this change, what user/system behaviour changes, and what deliberately does not change.>","",
    "## Files by area"];
  Object.keys(byArea).sort().forEach(function(a){out.push("### "+a);
    byArea[a].forEach(function(f){out.push("- "+f.path+" (+"+f.add+"/-"+f.del+(f.isNew?", new":"")+(f.isDeleted?", deleted":"")+(f.renamed?", renamed":"")+")");});});
  out.push("","## Risk areas");
  if(!risks.length)out.push("- No automatic risk flags. Still state the blast radius: who/what is affected if this is wrong.");
  risks.forEach(function(r){out.push("- "+r);});
  out.push("","## Test checklist",
    "- [ ] Existing test suite passes"+(hasTests?" (test files changed in this PR — list the new cases)":" — NOTE: no test files changed; say how this was verified"),
    "- [ ] Happy path exercised end to end",
    "- [ ] Edge/empty/null input checked",
    "- [ ] Failure path checked (downstream down, bad data)");
  if(byArea["Database / migration"])out.push("- [ ] Migration run against a production-sized copy; rollback or forward-fix stated");
  if(byArea["Frontend / UI"])out.push("- [ ] Screenshots/video attached for UI change (before + after)","- [ ] Checked on a narrow/mobile viewport");
  if(byArea["Config / infra"])out.push("- [ ] Config applied in staging first; deploy order vs code stated");
  out.push("- [ ] Logs/metrics: how we will know in production whether this worked","",
    "## Reviewer notes","<Point reviewers at the trickiest file first. Call out anything generated, vendored or mechanical so they can skip it.>",
    "","Limits: this reads diff structure and added lines only. It cannot judge correctness, and risk flags are heuristics — absence of a flag is not absence of risk.");
  return out.join("\n");
 }});
