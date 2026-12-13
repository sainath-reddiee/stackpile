/* Stackpile tool: release-notes-studio (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("release-notes-studio",{id:"release-notes-studio",cat:"IT & Workplace",name:"Release Notes Studio",desc:"Commits or change lines in, three versions out: user-facing release notes, internal changelog, and a Slack announcement — with semver bump and breaking-change callouts.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="rnProduct">Product</label><input type="text" id="rnProduct" value="Stackpile"></div><div><label class="f" for="rnVersion">Current version</label><input type="text" id="rnVersion" value="2.4.1"></div><div><label class="f" for="rnDate">Release date</label><input type="date" id="rnDate" value="2026-12-13"></div></div><div class="row"><div><label class="f" for="rnChanges">Changes — one per line. Conventional commits work (feat(scope): message), or prefix with feat/fix/perf/security/breaking/docs</label><textarea id="rnChanges" rows="9">feat(pipelines): one-click pipelines page with 24 workflows\nfix(pdf): merge no longer drops rotated pages\nperf(search): tool search responds twice as fast\nsecurity: strip tokens from shared HAR files by default\nbreaking(api): /v1/export removed, use /v2/export with cursor pagination\nfeat: dark mode toggle in the header\ndocs: warehouse cost guide with worked example\nchore: bump build dependencies</textarea></div></div><p class="mono">On-device only. User-facing notes hide scopes and chore noise; the internal version keeps everything. Breaking changes are never buried — they lead every version.</p>',
 noInput:true,
 run:function(){
  var product=($("rnProduct").value||"").trim()||"Product",version=($("rnVersion").value||"").trim(),date=($("rnDate").value||"").trim();
  var vm=/^v?(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if(!vm)throw new Error("Current version must look like 2.4.1 (major.minor.patch) so the next version can be computed.");
  var raw=($("rnChanges").value||"").trim();
  if(!raw)throw new Error("Add at least one change line, e.g. feat(search): faster tool search");
  var TYPES={feat:"New features",feature:"New features",fix:"Fixes",bugfix:"Fixes",perf:"Performance",security:"Security",
    breaking:"Breaking changes",docs:"Documentation",chore:"Internal",refactor:"Internal",test:"Internal",ci:"Internal",build:"Internal",style:"Internal"};
  var items=[],unknown=[];
  raw.split(/\n/).forEach(function(line,i){line=line.trim();if(!line)return;
    var m=/^([a-zA-Z]+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/.exec(line);
    if(!m){items.push({type:"Other",scope:"",msg:line,breaking:false});unknown.push(line);return;}
    var key=m[1].toLowerCase(),group=TYPES[key];
    if(!group){group="Other";unknown.push(line);}
    var breaking=!!m[3]||key==="breaking"||/BREAKING/i.test(m[4]);
    if(breaking)group="Breaking changes";
    items.push({type:group,scope:m[2]||"",msg:m[4].trim(),breaking:breaking});});
  if(items.length>200)throw new Error("At most 200 change lines — split mega-releases, readers stop after the first screen anyway.");
  var hasBreaking=items.some(function(x){return x.breaking;});
  var hasFeat=items.some(function(x){return x.type==="New features";});
  var bump=hasBreaking?"major":(hasFeat?"minor":"patch");
  var next=bump==="major"?(Number(vm[1])+1)+".0.0":bump==="minor"?vm[1]+"."+(Number(vm[2])+1)+".0":vm[1]+"."+vm[2]+"."+(Number(vm[3])+1);
  var ORDER=["Breaking changes","New features","Fixes","Performance","Security","Documentation","Other","Internal"];
  function cap(s){return s.charAt(0).toUpperCase()+s.slice(1);}
  function userLine(x){var s=cap(x.msg.replace(/\.$/,""));return "- "+s+".";}
  function internalLine(x){return "- "+(x.scope?"["+x.scope+"] ":"")+cap(x.msg)+(x.breaking?" (BREAKING)":"");}
  var counts={};items.forEach(function(x){counts[x.type]=(counts[x.type]||0)+1;});
  var out=["Release notes studio — "+product+" "+version+" -> "+next+" ("+bump+" bump"+(hasBreaking?", breaking change present":hasFeat?", new features present":", fixes only")+")",
    items.length+" changes: "+ORDER.filter(function(g){return counts[g];}).map(function(g){return counts[g]+" "+g.toLowerCase();}).join(", ")+".","",
    "========== 1. USER-FACING RELEASE NOTES (Markdown) ==========","",
    "# "+product+" "+next+(date?" — "+date:""),""];
  if(hasBreaking)out.push("> **Action needed:** this release contains breaking changes. Read that section before upgrading.","");
  ORDER.filter(function(g){return g!=="Internal"&&counts[g];}).forEach(function(g){
    out.push("## "+g,"");items.filter(function(x){return x.type===g;}).forEach(function(x){out.push(userLine(x));});out.push("");});
  if(hasBreaking){out.push("## Upgrading","","- Back up / snapshot before upgrading.",
    "- Follow each breaking item above; where a replacement is named, migrate to it before upgrading, not after.",
    "- If you automate against this product, run your test suite against "+next+" in staging first.","");}
  out.push("========== 2. INTERNAL CHANGELOG (everything, with scopes) ==========","",
    "## ["+next+"]"+(date?" - "+date:""),"");
  ORDER.filter(function(g){return counts[g];}).forEach(function(g){
    out.push("### "+g,"");items.filter(function(x){return x.type===g;}).forEach(function(x){out.push(internalLine(x));});out.push("");});
  var highlights=items.filter(function(x){return x.type==="New features"||x.breaking;}).slice(0,3);
  out.push("========== 3. SLACK / ANNOUNCEMENT VERSION ==========","",
    ":rocket: *"+product+" "+next+" is live*"+(date?" ("+date+")":""));
  if(highlights.length){out.push("Highlights:");highlights.forEach(function(x){out.push("• "+cap(x.msg));});}
  var fixCount=counts["Fixes"]||0;
  if(fixCount)out.push("Plus "+fixCount+" fix"+(fixCount===1?"":"es")+(counts["Performance"]?" and performance work":"")+". Full notes: [link]");
  if(hasBreaking)out.push(":warning: Contains breaking changes — check the upgrade notes before you pull this version.");
  if(unknown.length){out.push("","Unrecognised lines (filed under Other — add a feat/fix/perf/security/breaking/docs prefix to classify):");
    unknown.forEach(function(u){out.push("- "+u);});}
  out.push("","Semver rule applied: breaking = major, feature = minor, otherwise patch. If your team versions differently (CalVer, 0.x rules), treat "+next+" as a suggestion and set your own.",
    "Writing check: user-facing lines should say what changed for the reader, not which file moved. Rewrite any line a customer would not understand.");
  return out.join("\n");
 }});
