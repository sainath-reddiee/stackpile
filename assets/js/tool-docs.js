"use strict";
/* Tool docs layer: Guide, Cheatsheet, Recipes, FAQ and Related tabs under every tool.
   Data comes from window.TOOL_DOCS (assets/js/docs/*.js). A tool with no entry still gets
   a generated Related strip. Loaded last, it wraps selectTool the same way studios-pro.js does. */
(function(){
  var host=null,curId="";

  function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
  function docsFor(t){return (window.__docsFor?window.__docsFor(t.id):(window.TOOL_DOCS&&window.TOOL_DOCS[t.id]))||null;}

  /* BYOK / cloud-AI exception. The templated basics block (buildHowTo in
     app-part-13.js + appendToolGuide in app-02.js) tells every tool's users
     "Nothing is uploaded" and "What does it cost? Nothing" — false for a
     bring-your-own-key tool, whose content goes from the browser to the
     provider the user chose and may be billed by that provider. Tools opt
     in with byok:true in their metadata; ai-settings is named explicitly
     until its tool definition carries the flag. fixBasics rewrites only
     those templated sentences, by exact match, so it is a no-op if the
     template wording ever changes. NOTE for prerender: generate-prerender.js
     extracts guideHtml by name and stacks the basics HTML separately, so it
     must also extract isByokTool/fixBasics and run fixBasics(t, how) —
     until then the typeof guard in guideHtml keeps prerender from breaking
     but the prerendered basics stay unpatched. */
  function isByokTool(t){return !!(t&&(t.byok===true||t.id==="ai-settings"));}
  function fixBasics(t,html){
    if(!html||!isByokTool(t))return html;
    function swap(from,to){html=html.split(from).join(to);}
    swap("No. This tool runs entirely in this browser tab — your text and files are processed locally and are gone when you close the tab. Nothing is uploaded, stored or tracked.",
      "Yes, in one specific case: when you run a cloud AI tool with your own key, the content you run is sent from your browser directly to the provider you chose. Stackpile never receives your key or your content, and your key is stored only on this device — session-only unless you tick Remember. The on-device AI tools send nothing at all.");
    swap("Nothing — no account, no sign-up, no per-use fee.",
      "Stackpile charges nothing. The provider may charge your account for the requests you make, at its own prices.");
    swap("Nothing is uploaded, and closing the tab leaves nothing behind.",
      "Your key stays on this device, and content goes only to the provider you chose when you run a cloud AI tool.");
    return html;
  }

  function relatedFor(t,d){
    var out=[],seen={};seen[t.id]=1;
    function add(x){if(x&&!seen[x.id]&&out.length<8){seen[x.id]=1;out.push(x);}}
    if(d&&d.related)d.related.forEach(function(id){add(toolById(id));});
    var tags=toolTags(t);
    function score(x){return toolTags(x).filter(function(g){return tags.indexOf(g)>=0;}).length;}
    var same=TOOLS.filter(function(x){return x.cat===t.cat&&!seen[x.id];})
      .map(function(x){return {x:x,s:score(x)};}).sort(function(a,b){return b.s-a.s;});
    /* Richer recommendations: mostly same-category neighbours, plus up
       to two cross-category workflow neighbours sharing 2+ tags (e.g.
       Merge PDF -> Compress Image), then same-category fill. */
    same.slice(0,Math.max(0,6-out.length)).forEach(function(r){add(r.x);});
    TOOLS.filter(function(x){return x.cat!==t.cat&&!seen[x.id];})
      .map(function(x){return {x:x,s:score(x)};})
      .filter(function(r){return r.s>=3;})
      .sort(function(a,b){return b.s-a.s;})
      .slice(0,2).forEach(function(r){add(r.x);});
    same.forEach(function(r){add(r.x);});
    return out;
  }

  var SKILL_FOR_TOOL={"airflow-connection-uri-builder": "airflow-connections-hygiene", "airflow-dag": "airflow-dag-design", "airflow-data-interval-calculator": "airflow-scheduling-data-intervals", "airflow-retry-timeout": "airflow-retries-sla", "airflow-validator": "airflow-dag-validation-review", "anomaly-threshold-calculator": "anomaly-detection-data-quality", "avro-schema": "schema-registry-avro-evolution", "backfill-planner": "airflow-backfill-replay", "copy-into": "snowflake-copy-into-ingestion", "dag-dependency-visualiser": "airflow-sensors-dependencies", "data-contract": "data-contracts-schema-evolution", "dbt-ci": "dbt-slim-ci", "dbt-jinja-macro-playground": "dbt-macros-jinja", "dbt-manifest-lineage": "dbt-lineage-impact", "dbt-model": "dbt-model-creation", "dbt-tests": "dbt-tests-and-contracts", "debezium-gen": "debezium-cdc-setup", "freshness-sla": "dbt-sources-freshness", "iceberg-maint": "iceberg-table-maintenance", "incident-postmortem": "data-pipeline-incident-postmortem", "incremental-gen": "dbt-incremental-models", "interview-prep-from-jd": "de-system-design-interview", "kafka-lag": "kafka-consumer-lag-triage", "kafka-topic": "kafka-topic-design", "log-triage-studio": "airflow-failure-triage", "parity-runner": "reconciliation-source-target", "pii-scan-mask": "pii-masking-governance", "pipeline-cost-per-run": "de-cost-benchmark-report", "pyspark-template": "pyspark-job-design", "resume-builder": "de-resume-project-story", "scd2-merge": "scd2-dimensional-modeling", "slow-query-checklist": "snowflake-query-optimization", "snowflake-cortex-ai-cost": "snowflake-cortex-ai-pipeline", "snowflake-cost": "snowflake-cost-audit", "snowflake-credit-cost": "snowflake-account-usage-report", "snowflake-merge": "snowflake-merge-upsert", "snowflake-rbac": "snowflake-rbac-least-privilege", "snowflake-sizer": "snowflake-warehouse-sizing", "snowflake-time-travel-cost": "snowflake-time-travel-recovery", "soda-gen": "data-quality-sodacl", "spark-skew-shuffle-estimator": "spark-performance-tuning", "sql-anti-pattern-linter": "sql-query-review", "sql-dialect": "sql-dialect-migration", "sql-lineage": "lineage-blast-radius", "sql-playground": "de-sql-interview-drill", "star-schema": "data-modeling-star-schema", "streaming-gen": "streaming-watermarks-state"};
  function relatedHtml(list,t){
    var sk=(t&&t.cat==="Data Engineering"&&SKILL_FOR_TOOL[t.id])?SKILL_FOR_TOOL[t.id]:null;
    var chip=sk?'<a class="td-rel-card" href="/skills/'+esc(sk)+'" style="--cc:'+esc(catColor(t.cat))+'"><b>Agent skill: '+esc(sk)+'</b><span>Installable SKILL.md workflow for this job \u2014 copy into Muse or install from GitHub.</span></a>':"";
    if(!list.length)return chip?'<div class="td-rel">'+chip+'</div>':"";
    return '<div class="td-rel">'+chip+list.map(function(x){
      return '<a class="td-rel-card" href="/tool/'+esc(x.id)+'" data-td-goto="'+esc(x.id)+'" style="--cc:'+esc(catColor(x.cat))+'">'+(typeof spToolIcon==="function"?spToolIcon(x,"cat-ico"):"")+'<b>'+esc(tName(x))+'</b><span>'+esc((function(d){return d.length>92?d.slice(0,90).replace(/\s+\S*$/,"")+"…":d;})(typeof tDesc==="function"?tDesc(x):x.desc))+'</span></a>';
    }).join("")+'</div>';
  }

  function list(items,cls){return '<ul class="'+cls+'">'+items.map(function(s){return "<li>"+esc(s)+"</li>";}).join("")+"</ul>";}

  function guideHtml(t,d,basics){
    var h='<p class="td-lead">'+esc(d.lead)+'</p>';
    if(d.steps)h+='<h5>How to use it</h5><ol class="td-steps">'+d.steps.map(function(s){return "<li>"+esc(s)+"</li>";}).join("")+"</ol>";
    if(d.compare&&d.compare.length)h+='<div class="td-box"><h5>How it compares</h5><p>'+d.compare.map(function(c){var p=(typeof window.comparePair==="function")?window.comparePair(c):(typeof c==="string"?[c,c]:c);return '<a class="lnk" href="/blog/'+esc(p[1])+'" data-article="'+esc(p[1])+'">'+esc(p[0])+'</a>';}).join(" · ")+'</p></div>';
    if(d.tips)h+='<div class="td-two"><div class="td-box td-tip"><h5>Good habits</h5>'+list(d.tips,"td-list")+"</div>"+(d.traps?'<div class="td-box td-trap"><h5>Watch out for</h5>'+list(d.traps,"td-list")+"</div>":"")+"</div>";
    else if(d.traps)h+='<div class="td-box td-trap"><h5>Watch out for</h5>'+list(d.traps,"td-list")+"</div>";
    if(basics)h+='<details class="td-basics"><summary>Basics for this kind of tool</summary>'+(typeof fixBasics==="function"?fixBasics(t,basics):basics)+"</details>";
    return h;
  }

  function cheatHtml(d){
    var h='<div class="td-cs-bar"><input type="search" class="td-cs-q" placeholder="Filter this cheatsheet…" aria-label="Filter cheatsheet"><span class="td-cs-hint">Click a first column cell to copy it</span></div>';
    d.cheat.forEach(function(sec){
      h+='<section class="td-cs-sec"><h5>'+esc(sec.t)+'</h5><table class="td-table"><thead><tr>'+sec.c.map(function(c){return "<th>"+esc(c)+"</th>";}).join("")+"</tr></thead><tbody>"
        +sec.r.map(function(r){return "<tr>"+r.map(function(c,i){
            var linked=null;
            try{linked=(typeof TOOLS!=="undefined")?TOOLS.filter(function(x){return x.id===c;})[0]:null;}catch(e){}
            var inner=linked?'<a class="lnk" href="/tool/'+esc(linked.id)+'" data-td-goto="'+esc(linked.id)+'">'+esc(typeof tName==="function"?tName(linked):linked.name)+"</a>":esc(c);
            return "<td"+(i===0&&!linked?' class="td-copy mono" tabindex="0" title="Copy" data-copy="'+esc(c)+'"':"")+' data-h="'+esc(sec.c[i]==null?"":sec.c[i])+'">'+inner+"</td>";
          }).join("")+"</tr>";}).join("")
        +"</tbody></table></section>";
    });
    return h+'<p class="td-empty" hidden>No rows match that filter.</p>';
  }

  function recipesHtml(d){
    return '<div class="td-recipes">'+d.recipes.map(function(r,i){
      var prev=(r.input==="@sample")?"The tool's own sample":(r.input||(r.set?Object.keys(r.set).map(function(k){return k+": "+r.set[k];}).join(", "):""));
      return '<article class="td-recipe"><h5>'+esc(r.t)+'</h5>'+(r.note?"<p>"+esc(r.note)+"</p>":"")
        +(prev?'<code class="td-pre">'+esc(prev.length>110?prev.slice(0,108)+"…":prev)+"</code>":"")
        +'<button type="button" class="act2 td-try" data-td-recipe="'+i+'">Try it</button></article>';
    }).join("")+"</div>";
  }

  function faqHtml(d){
    return d.faq.map(function(q){var a=(typeof window!=="undefined"&&window.faqRichText)?window.faqRichText(q[1]):esc(q[1]);return '<details class="faq"><summary>'+esc(q[0])+"</summary><p>"+a+"</p></details>";}).join("");
  }

  function applyRecipe(t,r){
    var inp=$("toolInput");
    if(r.set)Object.keys(r.set).forEach(function(id){
      var c=$(id);if(!c)return;var v=r.set[id];
      if(c.type==="checkbox")c.checked=!!v;else c.value=v;
      c.dispatchEvent(new Event("input",{bubbles:true}));c.dispatchEvent(new Event("change",{bubbles:true}));
    });
    if(r.input!=null&&inp){
      inp.value=(r.input==="@sample")?(t.sample||""):r.input;
      inp.dispatchEvent(new Event("input",{bubbles:true}));
    }
    var rb=$("runBtn");
    if(r.run!==false&&rb&&rb.style.display!=="none")rb.click();
    var nm=$("toolName");if(nm&&nm.scrollIntoView)nm.scrollIntoView({behavior:"instant",block:"start"});
  }

  function copyText(txt){
    var done=function(){if(typeof toast==="function")toast("Copied: "+txt);};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,function(){fallbackCopy(txt);done();});
    else{fallbackCopy(txt);done();}
  }

  var TABS=[["guide","Guide"],["cheat","Cheatsheet"],["recipes","Recipes"],["faq","FAQ"],["related","Related"]];

  function render(){
    var t=activeTool;if(!t)return;
    var panel=document.querySelector("#workbench .panel");if(!panel)return;
    if(!host||host.parentNode!==panel){host=el("section","tdocs");host.id="toolDocs";host.setAttribute("aria-label","Tool documentation");panel.appendChild(host);}
    curId=t.id;
    var d=docsFor(t),howto=$("howTo"),rel=relatedFor(t,d);
    headMeta(t,rel.length>0);
    host.style.setProperty("--cc",catColor(t.cat));
    if(!d){
      if(howto)howto.style.display="";
      host.className="tdocs tdocs-lite";
      host.innerHTML=(rel.length||SKILL_FOR_TOOL[t.id])?'<h4 class="td-lite-h">Related tools</h4>'+relatedHtml(rel,t):"";
      host.hidden=!(rel.length||SKILL_FOR_TOOL[t.id]);
      return;
    }
    host.hidden=false;host.className="tdocs";
    var basics=howto?howto.innerHTML:"";
    if(howto)howto.style.display="none";
    var avail={guide:1,cheat:!!(d.cheat&&d.cheat.length),recipes:!!(d.recipes&&d.recipes.length),faq:!!(d.faq&&d.faq.length),related:rel.length>0};
    var tabs=TABS.filter(function(x){return avail[x[0]];});
    var h='<div class="td-tabs" role="tablist" aria-label="'+esc(tName(t))+' documentation">'+tabs.map(function(x,i){
      return '<button type="button" role="tab" class="td-tab td-t-'+x[0]+(i===0?" on":"")+'" id="tdt-'+x[0]+'" aria-controls="tdp-'+x[0]+'" aria-selected="'+(i===0)+'" tabindex="'+(i===0?0:-1)+'" data-td-tab="'+x[0]+'">'+x[1]+(x[0]==="recipes"?' <i>'+d.recipes.length+"</i>":"")+"</button>";
    }).join("")+"</div>";
    var bodies={guide:guideHtml(t,d,basics),cheat:avail.cheat?cheatHtml(d):"",recipes:avail.recipes?recipesHtml(d):"",faq:avail.faq?faqHtml(d):"",related:relatedHtml(rel,t)};
    h+=tabs.map(function(x,i){return '<div class="td-panel td-p-'+x[0]+'" role="tabpanel" id="tdp-'+x[0]+'" aria-labelledby="tdt-'+x[0]+'"'+(i===0?"":" hidden")+">"+bodies[x[0]]+"</div>";}).join("");
    host.innerHTML=h;
  }

  /* Local badge + guide link + Related shortcut under the tool title.
     Every tool has a blog guide at /blog/<tool-id>, docs entry or not, so the
     guide anchor is rendered for every tool and its href refreshed per render. */
  function headMeta(t,hasRel){
    var title=$("toolName");if(!title||!title.parentNode)return;
    var m=title.parentNode.querySelector(".td-meta");
    if(!m){
      m=el("div","td-meta");
      m.innerHTML='<span class="td-local" title="This tool runs in your browser. Your input is not uploaded."><i aria-hidden="true"></i>Runs on your device — nothing uploaded</span><a class="td-relbtn td-guidebtn" href="/blog/'+esc(t.id)+'" data-article="'+esc(t.id)+'">Read the guide</a><button type="button" class="td-relbtn" data-td-related>Related</button>';
      title.parentNode.insertBefore(m,title.nextSibling);
    }
    var g=m.querySelector(".td-guidebtn");
    if(!g){
      g=el("a","td-relbtn td-guidebtn","Read the guide");
      var rb=m.querySelector("[data-td-related]");
      if(rb)m.insertBefore(g,rb);else m.appendChild(g);
    }
    g.setAttribute("href","/blog/"+t.id);
    g.setAttribute("data-article",t.id);
    /* The badge is created once and reused across tools, so its wording is
       refreshed per render: BYOK tools must not claim "nothing uploaded". */
    var badge=m.querySelector(".td-local");
    if(badge){
      if(isByokTool(t)){
        badge.title="Your key stays on this device. Content goes from your browser directly to the provider you chose; Stackpile never sees it.";
        badge.innerHTML='<i aria-hidden="true"></i>Your key, your provider — Stackpile sees neither';
      }else{
        badge.title="This tool runs in your browser. Your input is not uploaded.";
        badge.innerHTML='<i aria-hidden="true"></i>Runs on your device — nothing uploaded';
      }
    }
    var b=m.querySelector("[data-td-related]");if(b)b.hidden=!hasRel;
  }
  document.addEventListener("click",function(e){
    var b=e.target&&e.target.closest&&e.target.closest("[data-td-related]");if(!b||!host)return;
    if(host.querySelector("#tdt-related"))showTab("related");
    host.scrollIntoView({behavior:"smooth",block:"start"});
  });

  function showTab(name){
    if(!host)return;
    Array.prototype.forEach.call(host.querySelectorAll(".td-tab"),function(b){var on=b.getAttribute("data-td-tab")===name;b.classList.toggle("on",on);b.setAttribute("aria-selected",on);b.tabIndex=on?0:-1;});
    Array.prototype.forEach.call(host.querySelectorAll(".td-panel"),function(p){p.hidden=(p.id!=="tdp-"+name);});
  }

  document.addEventListener("click",function(e){
    var n=e.target&&e.target.closest?e.target:null;if(!n||!host||!host.contains(n))return;
    var tab=n.closest("[data-td-tab]");if(tab){showTab(tab.getAttribute("data-td-tab"));return;}
    var g=n.closest("[data-td-goto]");if(g){if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button)return;e.preventDefault();gotoTool(g.getAttribute("data-td-goto"));return;}
    var c=n.closest("[data-copy]");if(c){copyText(c.getAttribute("data-copy"));return;}
    var r=n.closest("[data-td-recipe]");if(r){var d=docsFor(activeTool);if(d&&d.recipes)applyRecipe(activeTool,d.recipes[+r.getAttribute("data-td-recipe")]);}
  });
  document.addEventListener("keydown",function(e){
    var n=e.target;if(!n||!host||!host.contains(n))return;
    if(n.classList.contains("td-copy")&&(e.key==="Enter"||e.key===" ")){e.preventDefault();copyText(n.getAttribute("data-copy"));return;}
    if(n.classList.contains("td-tab")&&(e.key==="ArrowRight"||e.key==="ArrowLeft")){
      var tabs=Array.prototype.slice.call(host.querySelectorAll(".td-tab")),i=tabs.indexOf(n);
      var nx=tabs[(i+(e.key==="ArrowRight"?1:tabs.length-1))%tabs.length];showTab(nx.getAttribute("data-td-tab"));nx.focus();e.preventDefault();
    }
  });
  document.addEventListener("input",function(e){
    var q=e.target;if(!q||!q.classList||!q.classList.contains("td-cs-q"))return;
    var v=q.value.toLowerCase(),any=false;
    Array.prototype.forEach.call(host.querySelectorAll(".td-cs-sec"),function(sec){
      var shown=0;
      Array.prototype.forEach.call(sec.querySelectorAll("tbody tr"),function(tr){var m=!v||tr.textContent.toLowerCase().indexOf(v)>=0;tr.hidden=!m;if(m)shown++;});
      sec.hidden=!shown;if(shown)any=true;
    });
    var em=host.querySelector(".td-empty");if(em)em.hidden=any;
  });

  if(typeof selectTool==="function"){
    var prev=selectTool;
    selectTool=function(id){
      var same=!!(activeTool&&activeTool.id===id&&curId===id&&host&&host.firstChild);
      var r=prev.apply(this,arguments);
      if(same)return r;
      try{render();}catch(err){if(typeof console!=="undefined")console.error("tool-docs failed:",err);}
      return r;
    };
  }
  /* Catch-up render for a tool selected before this script loaded. On the home view
     the tool panel is hidden, so rendering would only pull the docs chunk through a
     synchronous XHR (deprecated API) for nothing; gotoTool() -> selectTool() renders
     it the moment a tool actually opens. */
  try{if(activeTool&&document.body.classList.contains("focus"))render();}catch(err){}
})();
