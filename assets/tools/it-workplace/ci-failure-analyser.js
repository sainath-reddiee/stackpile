/* Stackpile tool: ci-failure-analyser (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ci-failure-analyser",{id:"ci-failure-analyser",cat:"IT & Workplace",name:"CI Failure Log Analyser",desc:"Paste a GitHub Actions, GitLab CI or Jenkins log to find the failing step, first real error, likely cause category and fix checklist — secrets masked for ticket sharing.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ciLog">CI log (paste the failing job output)</label><textarea id="ciLog" rows="13">Run npm ci\nadded 412 packages in 18s\nRun npm test\n> app@1.0.0 test\n> jest\nFAIL src/orders.test.js\n  ● createOrder rejects empty cart\n    expect(received).toBe(expected)\n    Expected: 400\n    Received: 500\n      at Object.toBe (src/orders.test.js:42:24)\nTest Suites: 1 failed, 9 passed, 10 total\nnpm ERR! Test failed. See above for more details.\n##[error]Process completed with exit code 1.</textarea></div></div><div class="row"><div><label class="f" for="ciPlatform">Platform</label><select id="ciPlatform"><option value="auto">Auto-detect</option><option value="github">GitHub Actions</option><option value="gitlab">GitLab CI</option><option value="jenkins">Jenkins</option><option value="generic">Generic / other</option></select></div></div><p class="mono">Tokens and secret-looking values are masked so the summary is safe to paste into a ticket. Heuristic triage — the first error in the log is still the ground truth.</p>',
 noInput:true,
 run:function(){
  var raw=($("ciLog").value||"");
  if(!raw.trim())throw new Error("Paste the failing CI job log — the more complete, the better the first-error detection.");
  var platform=($("ciPlatform")&&$("ciPlatform").value)||"auto";
  var text=raw.replace(/\u001b\[[0-9;]*m/g,"").replace(/\r/g,"");
  var lines=text.split(/\n/);
  if(platform==="auto"){
    if(/##\[(error|group|warning)\]|^Run \S/m.test(text))platform="github";
    else if(/Running with gitlab-runner|section_start|ERROR: Job failed/.test(text))platform="gitlab";
    else if(/\[Pipeline\]|Finished: FAILURE|hudson\.|Started by user/.test(text))platform="jenkins";
    else platform="generic";
  }
  function mask(s){return String(s)
    .replace(/(gh[pousr]_[A-Za-z0-9]{20,})/g,"***")
    .replace(/(AKIA[0-9A-Z]{16})/g,"***")
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi,"$1***")
    .replace(/((?:password|secret|token|api[_-]?key)\w*\s*[=:]\s*)\S+/gi,"$1***")
    .replace(/(https?:\/\/)[^@\s\/]+@/g,"$1***@");}
  var CATEGORIES=[
    {key:"tests",label:"Test failure",re:/(FAIL\s+\S+|Tests?:.*failed|AssertionError|expect\(received\)|FAILED \(|--- FAIL|test.*failed|BUILD FAILURE.*test)/i,
     fix:"Reproduce locally with the same command and seed/order. Check whether the test or the code changed last; flaky tests get quarantined with an owner, not silently retried."},
    {key:"deps",label:"Dependency / install failure",re:/(npm ERR!.*(404|ETARGET|ERESOLVE|peer)|Could not resolve dependencies|No matching distribution|ModuleNotFoundError|Cannot find module|package .* not found|lock file.*out of sync|frozen-lockfile)/i,
     fix:"Compare lockfile vs manifest, registry availability and private-registry auth. Pin versions; regenerate the lockfile in the same PR that changes dependencies."},
    {key:"compile",label:"Compile / type error",re:/(error TS\d+|SyntaxError|compilation failed|BUILD FAILED|error\[E\d+\]|undefined reference|Cannot find symbol|TypeError: .* is not a function)/i,
     fix:"Fix the first compiler error only — later ones are usually cascades. Run the same compiler/tsc version locally as CI (check the setup step)."},
    {key:"auth",label:"Auth / permission failure",re:/(403 Forbidden|401 Unauthorized|Permission denied|AccessDenied|authentication failed|invalid credentials|denied: requested access|insufficient.*permission)/i,
     fix:"Check which identity CI runs as (OIDC role, service account, registry token), its expiry, and whether the resource policy allows it. Never fix by widening to admin."},
    {key:"network",label:"Network / timeout / DNS",re:/(ECONNREFUSED|ETIMEDOUT|timed out|Could not resolve host|Name or service not known|connection reset|502 Bad Gateway|503 Service Unavailable|network is unreachable)/i,
     fix:"Distinguish flaky infrastructure from real breakage: retry once, check provider status, and add timeouts/retries with backoff to the flaky call. Repeated DNS failures usually mean a wrong hostname or missing service."},
    {key:"oom",label:"Out of memory / killed",re:/(OutOfMemory|Java heap space|Killed|exit code 137|OOMKilled|memory limit|Cannot allocate memory)/i,
     fix:"Raise the job memory or reduce parallelism (test workers, build concurrency). Exit 137 = SIGKILL, almost always OOM in CI. Check for memory leaks if it grows every run."},
    {key:"docker",label:"Docker build failure",re:/(failed to solve|executor failed running|COPY failed|no such file or directory.*(COPY|ADD)|manifest unknown|pull access denied|denied: requested access to the resource is denied)/i,
     fix:"Check build context and .dockerignore (the file may be excluded), base image tag existence, and registry auth. Reproduce with the exact docker build command and context CI uses."},
    {key:"lint",label:"Lint / format failure",re:/(eslint|prettier|flake8|golangci|rubocop|checkstyle|lint.*failed|would reformat)/i,
     fix:"Run the formatter/linter locally with autofix and commit the result. Pin linter versions so local and CI agree."},
    {key:"infra",label:"Infrastructure / runner failure",re:/(No space left on device|runner.*offline|The runner has received a shutdown signal|lost communication|disk quota|rate limit exceeded|API rate limit)/i,
     fix:"Usually not your code: check runner disk, cache size and provider status. Add cache pruning and disk-usage logging to the job."},
    {key:"config",label:"Configuration / missing env",re:/(environment variable .* (is )?not set|missing required|invalid configuration|KeyError: '[A-Z_]+'|ENOENT.*\.env|config file not found)/i,
     fix:"Compare CI variables/secrets with local .env. Fail fast with a clear message listing missing variables (names only, never values)."}
  ];
  var ERROR_RE=/(##\[error\]|ERROR:|error:|Error:|FAIL(ED|URE)?\b|npm ERR!|exit code [1-9]|Process completed with exit code [1-9]|BUILD FAILURE|Finished: FAILURE|Job failed|Traceback|Exception|fatal:)/;
  var errors=[],steps=[],currentStep="(unknown step)",exitCodes=[];
  lines.forEach(function(l,i){
    var gh=l.match(/^Run (.+)$/);if(gh){currentStep=gh[1].slice(0,80);steps.push({name:currentStep,line:i+1});}
    var grp=l.match(/##\[group\](.+)/);if(grp){currentStep=grp[1].slice(0,80);steps.push({name:currentStep,line:i+1});}
    var gl=l.match(/section_start:\d+:([A-Za-z0-9_-]+)/);if(gl){currentStep=gl[1];steps.push({name:currentStep,line:i+1});}
    var jk=l.match(/\[Pipeline\] (?:stage|sh|echo)(?:\s*\(.*\))?\s*(.*)$/);if(jk&&jk[1]){currentStep=jk[1].slice(0,80);steps.push({name:currentStep,line:i+1});}
    var ec=l.match(/exit code (\d+)/i);if(ec&&ec[1]!=="0")exitCodes.push(ec[1]);
    if(ERROR_RE.test(l))errors.push({line:i+1,step:currentStep,text:mask(l.trim()).slice(0,220)});
  });
  var catHits=CATEGORIES.map(function(c){
    var firstIdx=-1,count=0;
    lines.forEach(function(l,i){if(c.re.test(l)){count++;if(firstIdx<0)firstIdx=i;}});
    return {cat:c,count:count,firstLine:firstIdx+1};
  }).filter(function(h){return h.count>0;}).sort(function(a,b){return a.firstLine-b.firstLine;});
  var out=["=== CI failure analysis ===","Platform: "+platform+" (auto-detected patterns; override above if wrong)",
    "Log: "+lines.length+" lines, "+errors.length+" error-looking line(s)"+(exitCodes.length?", exit code(s): "+exitCodes.join(", "):""),
    "Steps seen: "+(steps.length?steps.map(function(s){return s.name;}).slice(-8).join("  ->  "):"(no step markers found)")];
  if(!errors.length&&!catHits.length){
    out.push("","No failure markers found. Either the job passed, the log is truncated before the failure, or the failure is silent (hang/timeout killed by the platform).",
      "Paste the tail of the log including the final summary lines, and check the job duration — a job that ran to the platform timeout leaves almost no error text.");
    return out.join("\n");
  }
  var firstErr=errors[0];
  out.push("","--- First real error (start here, ignore cascades) ---");
  if(firstErr){out.push("Line "+firstErr.line+" in step: "+firstErr.step);out.push("  "+firstErr.text);
    var ctx=lines.slice(Math.max(0,firstErr.line-4),firstErr.line+3);
    out.push("Context:");ctx.forEach(function(l){out.push("  "+mask(l).slice(0,200));});
  }
  if(catHits.length){
    out.push("","--- Likely cause categories (earliest evidence first) ---");
    catHits.forEach(function(h,i){
      out.push((i+1)+". "+h.cat.label+" — "+h.count+" matching line(s), first at line "+h.firstLine);
      out.push("   Fix path: "+h.cat.fix);
    });
  }
  // Test summary extraction
  var testSummary=lines.filter(function(l){return /Test Suites:|Tests:\s|tests? (passed|failed)|passed.*failed|BUILD (SUCCESS|FAILURE)/i.test(l);}).slice(0,4);
  if(testSummary.length){out.push("","--- Test/build summary lines ---");
    testSummary.forEach(function(l){out.push("  "+mask(l.trim()).slice(0,200));});}
  if(errors.length>1){
    out.push("","--- Other error lines (often cascades of the first) ---");
    errors.slice(1,9).forEach(function(e){out.push("Line "+e.line+" ["+e.step+"]: "+e.text);});
    if(errors.length>9)out.push("... and "+(errors.length-9)+" more error-looking lines.");
  }
  out.push("","--- Ticket-ready summary (masked) ---",
    "CI failure ("+platform+"): step '"+(firstErr?firstErr.step:"unknown")+"' failed"+
    (catHits.length?" — likely "+catHits[0].cat.label.toLowerCase():"")+
    (exitCodes.length?", exit code "+exitCodes[0]:"")+".",
    "First error (line "+(firstErr?firstErr.line:"?")+"): "+(firstErr?firstErr.text:"(none captured)"));
  out.push("","--- Debug checklist ---",
    "1. Reproduce locally with the exact CI command, runtime version and env names — most CI-only failures are version/env drift.",
    "2. Did it pass on the previous commit? Bisect or diff the setup steps, lockfiles and runner image.",
    "3. Flaky or deterministic? Re-run once. Flaky tests get an owner and a quarantine ticket, not blind retries.",
    "4. Cache poisoning: clear the dependency/build cache key once before deep-diving.",
    "5. Secrets/variables: names present in CI? Expired tokens present as 401/403 far from the real cause.");
  out.push("Limits: pattern-based triage on-device. It cannot see job configuration, caches or runner state, and categories can misfire on logs that merely mention errors. The first error line remains ground truth.");
  return out.join("\n");
 }});