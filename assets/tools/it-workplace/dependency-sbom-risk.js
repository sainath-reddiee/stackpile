/* Stackpile tool: dependency-sbom-risk (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dependency-sbom-risk",{id:"dependency-sbom-risk",cat:"IT & Workplace",name:"Dependency & SBOM / Licence Risk",desc:"Parse package.json, requirements.txt or pom.xml into a CycloneDX-style SBOM with pinning, copyleft and unknown-licence flags. No vulnerability database is consulted offline.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="depManifest">Manifest: package.json, requirements.txt, or pom.xml</label><textarea id="depManifest" rows="12">{\n  "name": "orders-app",\n  "version": "1.4.0",\n  "license": "MIT",\n  "dependencies": {\n    "express": "^4.18.2",\n    "lodash": "*",\n    "left-pad": "latest"\n  },\n  "devDependencies": {\n    "jest": "^29.7.0",\n    "typescript": "~5.3.0"\n  }\n}</textarea></div></div><div class="row"><div><label class="f" for="depLicences">Known licences, one per line as name=Licence (optional; offline tool cannot look them up)</label><textarea id="depLicences" rows="4">express=MIT\nlodash=MIT\njest=MIT\ntypescript=Apache-2.0</textarea></div><div><label class="f" for="depType">Manifest type</label><select id="depType"><option value="auto">Auto-detect</option><option value="npm">package.json</option><option value="pip">requirements.txt</option><option value="maven">pom.xml</option></select></div></div><p class="mono">No vulnerability database is checked — this tool never claims a dependency is safe or vulnerable. Run npm audit / pip-audit / osv-scanner online for CVE data. Registry tokens in URLs are masked.</p>',
 noInput:true,
 run:function(){
  var raw=($("depManifest").value||"").trim(),licRaw=($("depLicences").value||"").trim();
  var type=($("depType")&&$("depType").value)||"auto";
  if(!raw)throw new Error("Paste a package.json, requirements.txt or pom.xml.");
  if(type==="auto"){
    if(raw.charAt(0)==="{")type="npm";
    else if(/<project|<dependencies|<dependency>/.test(raw))type="maven";
    else type="pip";
  }
  function maskUrl(s){return String(s).replace(/(https?:\/\/)[^@\s\/]+@/g,"$1***@").replace(/([?&](?:token|key)=)[^&\s]+/gi,"$1***");}
  var deps=[],appName="application",appVersion="",appLicence="";
  function pinning(v){
    v=String(v||"").trim();
    if(!v||v==="*"||v==="latest"||/^[xX]$/.test(v)||/\.x$/i.test(v))return "UNPINNED";
    if(/^\^/.test(v))return "caret range";
    if(/^~/.test(v))return "tilde range";
    if(/^(>=|>|<|<=|!=)/.test(v)||/\|\|/.test(v)||/\s-\s/.test(v))return "open range";
    if(/^==/.test(v))return "exact pin";
    if(/^\d+\.\d+\.\d+/.test(v))return "exact pin";
    if(/SNAPSHOT/i.test(v))return "SNAPSHOT (mutable)";
    if(/^(git\+|https?:|file:)/.test(v))return "URL/VCS dependency";
    return "range";
  }
  if(type==="npm"){
    var pkg;try{pkg=JSON.parse(raw);}catch(e){throw new Error("package.json is not valid JSON ("+e.message+"). Paste the file contents, not npm list output.");}
    appName=pkg.name||appName;appVersion=pkg.version||"";appLicence=pkg.license||"";
    [["dependencies","runtime"],["devDependencies","dev"],["peerDependencies","peer"],["optionalDependencies","optional"]].forEach(function(pair){
      var obj=pkg[pair[0]]||{};
      Object.keys(obj).forEach(function(n){deps.push({name:n,version:String(obj[n]),scope:pair[1],ecosystem:"npm"});});
    });
    if(!deps.length)throw new Error("No dependencies found in package.json (checked dependencies, devDependencies, peer and optional).");
  }else if(type==="pip"){
    raw.split(/\n/).forEach(function(l,i){
      var t=l.replace(/#.*$/,"").trim();if(!t||/^-/.test(t))return;
      var m=t.match(/^([A-Za-z0-9_.-]+)(\[[^\]]*\])?\s*(.*)$/);
      if(!m)throw new Error("requirements line "+(i+1)+" ('"+l.trim().slice(0,60)+"') could not be parsed. Expected name==version or name>=version.");
      deps.push({name:m[1],version:(m[3]||"").trim()||"(unpinned)",scope:"runtime",ecosystem:"PyPI"});
    });
    if(!deps.length)throw new Error("No packages found in requirements.txt.");
  }else if(type==="maven"){
    var re=/<dependency>([\s\S]*?)<\/dependency>/g,m2,found=0;
    while((m2=re.exec(raw))!==null){
      found++;var block=m2[1];
      function tag(n){var mm=block.match(new RegExp("<"+n+">([^<]+)</"+n+">"));return mm?mm[1].trim():"";}
      var g=tag("groupId"),a=tag("artifactId"),v=tag("version"),scope=tag("scope")||"compile";
      if(!g||!a)throw new Error("A <dependency> is missing groupId or artifactId — paste complete dependency blocks.");
      deps.push({name:g+":"+a,version:v||"(managed by parent/BOM)",scope:scope==="test"?"dev":scope,ecosystem:"Maven"});
    }
    if(!found)throw new Error("No <dependency> blocks found in the pom.xml text.");
  }else throw new Error("Pick a manifest type: package.json, requirements.txt or pom.xml.");
  var licences={};
  licRaw.split(/\n/).forEach(function(l){var m=l.match(/^\s*([^=]+?)\s*=\s*(.+?)\s*$/);if(m)licences[m[1].toLowerCase()]=m[2];});
  function licenceClass(lic){
    if(!lic)return "UNKNOWN";
    var L=lic.toUpperCase();
    if(/AGPL/.test(L))return "STRONG COPYLEFT (AGPL — network use triggers obligations)";
    if(/GPL/.test(L)&&!/LGPL/.test(L))return "STRONG COPYLEFT (GPL)";
    if(/LGPL/.test(L))return "WEAK COPYLEFT (LGPL)";
    if(/MPL|EPL|EUPL|CDDL/.test(L))return "WEAK COPYLEFT (file-level)";
    if(/MIT|APACHE|BSD|ISC|UNLICENSE|CC0|ZLIB|PYTHON|PSF/.test(L))return "PERMISSIVE";
    if(/PROPRIETARY|COMMERCIAL/.test(L))return "PROPRIETARY — check your agreement";
    return "REVIEW ("+lic+")";
  }
  var seen={},dupes=[];
  deps.forEach(function(d){
    d.licence=licences[d.name.toLowerCase()]||licences[d.name.split(":").pop().toLowerCase()]||"";
    d.licenceClass=licenceClass(d.licence);
    d.pinning=pinning(d.version);
    if(seen[d.name])dupes.push(d.name);seen[d.name]=1;
    d.risks=[];
    if(d.pinning==="UNPINNED")d.risks.push("unpinned version — any future release (or compromise) flows straight into your build");
    if(d.pinning==="open range")d.risks.push("open version range — builds are not reproducible without a lockfile");
    if(d.pinning==="SNAPSHOT (mutable)")d.risks.push("SNAPSHOT artefacts mutate — never ship them");
    if(d.pinning==="URL/VCS dependency")d.risks.push("URL/VCS dependency "+maskUrl(d.version)+" — pin a commit SHA and verify the source");
    if(d.licenceClass.indexOf("STRONG COPYLEFT")===0&&d.scope==="runtime")d.risks.push(d.licenceClass+" in a runtime dependency — legal review before distributing or offering as a service");
    if(d.licenceClass.indexOf("WEAK COPYLEFT")===0&&d.scope==="runtime")d.risks.push(d.licenceClass+" — keep notices, do not statically absorb without review");
    if(d.licenceClass==="UNKNOWN")d.risks.push("licence unknown offline — look it up and record it; unknown is not the same as permissive");
  });
  var counts={runtime:0,dev:0,other:0};
  deps.forEach(function(d){counts[d.scope==="runtime"?"runtime":d.scope==="dev"?"dev":"other"]++;});
  var unpinned=deps.filter(function(d){return d.pinning==="UNPINNED";}).length;
  var copyleft=deps.filter(function(d){return d.licenceClass.indexOf("COPYLEFT")>=0&&d.scope==="runtime";}).length;
  var unknownLic=deps.filter(function(d){return d.licenceClass==="UNKNOWN";}).length;
  var out=["=== Dependency & SBOM / licence risk ===",
    "Manifest: "+type+"   Application: "+appName+(appVersion?" "+appVersion:"")+(appLicence?" ("+appLicence+")":""),
    "Direct dependencies: "+deps.length+" ("+counts.runtime+" runtime, "+counts.dev+" dev, "+counts.other+" other scope)",
    "Flags: "+unpinned+" unpinned, "+copyleft+" copyleft runtime, "+unknownLic+" unknown licence"+(dupes.length?", duplicates: "+dupes.join(", "):""),
    "IMPORTANT: no vulnerability database was consulted. Absence of flags here says nothing about CVEs — run npm audit / pip-audit / osv-scanner / Dependabot for that.","",
    "--- Dependencies ---"];
  deps.forEach(function(d,i){
    out.push((i+1)+". "+d.name+"  "+maskUrl(d.version)+"  ["+d.scope+", "+d.pinning+", licence: "+(d.licence||"unknown")+" — "+d.licenceClass+"]");
    d.risks.forEach(function(r){out.push("   RISK: "+r);});
  });
  var sbom={bomFormat:"CycloneDX",specVersion:"1.5",version:1,
    metadata:{component:{type:"application",name:appName,version:appVersion||undefined,
      licenses:appLicence?[{license:{id:appLicence}}]:undefined},
      tools:[{vendor:"Stackpile",name:"dependency-sbom-risk",version:"1.0"}],
      note:"Direct dependencies only, generated offline from the manifest. Transitive dependencies require the lockfile / dependency tree."},
    components:deps.map(function(d){return {type:"library",name:d.name,
      version:d.version.replace(/^[\^~>=<\s]+/,""),scope:d.scope==="dev"?"optional":"required",
      licenses:d.licence?[{license:{id:d.licence}}]:undefined,
      purl:"pkg:"+(d.ecosystem==="npm"?"npm":d.ecosystem==="PyPI"?"pypi":"maven")+"/"+d.name.replace(":","/")+"@"+d.version.replace(/^[\^~>=<\s]+/,""),
      properties:[{name:"stackpile:pinning",value:d.pinning},{name:"stackpile:licenceClass",value:d.licenceClass}]};})};
  out.push("","--- CycloneDX SBOM (direct dependencies) ---",JSON.stringify(sbom,null,2));
  out.push("","--- Hygiene checklist ---",
    "1. Commit the lockfile (package-lock.json / poetry.lock / pip-tools output) — ranges plus lockfile give updates with reproducibility.",
    "2. Pin CI installs to the lockfile: npm ci, pip install --require-hashes where feasible, Maven dependency:go-offline with a BOM.",
    "3. Automate update PRs (Dependabot/Renovate) with tests gating merges; batch minor/patch, review majors.",
    "4. Record licences for every runtime dependency; route copyleft and unknown licences to legal review before distribution.",
    "5. Generate the real SBOM in CI from the resolved tree (syft, cyclonedx-npm, cyclonedx-py) and attach it to releases.",
    "6. Scan for vulnerabilities online (osv-scanner, npm audit, pip-audit) — this offline tool deliberately makes no CVE claims.");
  out.push("Limits: direct dependencies from one manifest, licences only where you supplied them. Transitive deps, licence texts and vulnerabilities need lockfile-aware tooling and an online database.");
  return out.join("\n");
 }});