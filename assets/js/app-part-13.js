"use strict";
var dirState={cat:"",q:"",price:""};
function dirCats(){var counts={};DIR.forEach(function(d){counts[d[1]]=(counts[d[1]]||0)+1;});return CATORDER.filter(function(c){return counts[c];}).map(function(c){return [c,counts[c]];});}
function renderChips(){
  var html='<button type="button" class="chip'+(dirState.cat===""?" active":"")+'" data-cat="">'+esc(tStr("allCats"))+" · "+DIR.length+'</button>';
  dirCats().forEach(function(c){html+='<button type="button" class="chip'+(dirState.cat===c[0]?" active":"")+'" data-cat="'+esc(c[0])+'">'+esc(tCat(c[0]))+" · "+c[1]+"</button>";});
  $("catChips").innerHTML=html;
  Array.prototype.forEach.call(document.querySelectorAll("[data-cat]"),function(b){
    b.addEventListener("click",function(){dirState.cat=b.getAttribute("data-cat");renderChips();renderDir();});
  });
}
var pgTool=null;
function stackTemplate(d,obj,cols,dest){
  var name=d[0],cat=d[1],colList=cols.join(", ");
  var head="# "+name+" — in-house starter\n# Category: "+cat+"  ·  Object: "+obj+"  ·  Destination: "+dest+"\n# Generated in your browser. Replace secrets with env vars / your vault.\n\n";
  if(name==="dbt")return head+"-- models/"+obj+".sql\n{{ config(materialized='table') }}\nselect "+colList+"\nfrom {{ source('raw', '"+obj+"') }}\n\n-- schema.yml: add not_null + unique on "+cols[0];
  if(name==="Apache Airflow")return head+"# DAG for "+obj+"\nfrom airflow import DAG\nfrom airflow.operators.python import PythonOperator\nfrom datetime import datetime, timedelta\n\nwith DAG('"+obj+"_daily', schedule='0 2 * * *', start_date=datetime(2026,1,1), catchup=False, default_args={'retries':2,'retry_delay':timedelta(minutes=5)}) as dag:\n    PythonOperator(task_id='load_"+obj+"', python_callable=lambda **c: print(c['ds']))";
  if(name==="Snowflake")return head+"-- Run in Snowflake\nCREATE OR REPLACE TABLE "+dest+"."+obj+" (\n  "+cols.map(function(c){return c+" VARCHAR";}).join(",\n  ")+"\n);\n-- Start small, auto-suspend = 60s\nCREATE WAREHOUSE IF NOT EXISTS COMPUTE_WH WAREHOUSE_SIZE='XSMALL' AUTO_SUSPEND=60 AUTO_RESUME=TRUE;";
  if(name==="Apache Kafka"||name==="Debezium"||name==="Kafka Connect")return head+"{\n  \"name\": \""+obj+"-cdc\",\n  \"config\": {\n    \"connector.class\": \"io.debezium.connector.postgresql.PostgresConnector\",\n    \"topic.prefix\": \""+obj+"\",\n    \"table.include.list\": \"public."+obj+"\",\n    \"plugin.name\": \"pgoutput\",\n    \"snapshot.mode\": \"initial\"\n  }\n}\n-- Columns flowing: "+colList;
  if(name==="Apache Spark")return head+"from pyspark.sql import SparkSession\nspark = SparkSession.builder.appName('"+obj+"').getOrCreate()\ndf = spark.read.parquet('s3://lake/raw/"+obj+"')\ndf.select("+cols.map(function(c){return "'"+c+"'";}).join(", ")+").write.mode('overwrite').partitionBy('"+cols[cols.length-1]+"').parquet('"+dest+"/"+obj+"')";
  if(name==="Terraform")return head+"resource \"snowflake_table\" \""+obj+"\" {\n  database = \""+dest.split('.')[0].toUpperCase()+"\"\n  name     = \""+obj.toUpperCase()+"\"\n"+cols.map(function(c){return "  column { name = \""+c.toUpperCase()+"\" type = \"VARCHAR\" }";}).join("\n")+"\n}";
  if(name==="Docker")return head+"# docker-compose.yml — local "+obj+" stack\nservices:\n  "+obj+":\n    image: postgres:16\n    environment: {POSTGRES_DB: analytics}\n    ports: ['5432:5432']\n    volumes: ['./data:/var/lib/postgresql/data']";
  if(cat==="Data Engineering")return head+"# "+name+" pipeline — "+obj+"\nsource: "+obj+"  # columns: "+colList+"\ndestination: "+dest+"\nschedule: '0 2 * * *'\nmode: incremental  # watermark on "+cols[cols.length-1]+"\nretries: 3\ntasks:\n  - extract_"+obj+"\n  - transform_"+obj+"\n  - load_to: "+dest+"\n# Next: map this config into "+name+", add a Soda / dbt test on "+cols[0]+", and alert on row_count = 0.";
  if(cat==="SQL & Databases")return head+"-- "+name+" starter\nCREATE TABLE IF NOT EXISTS "+dest+"."+obj+" (\n  "+cols.map(function(c){return c+" VARCHAR";}).join(",\n  ")+"\n);\nSELECT "+colList+" FROM "+dest+"."+obj+" LIMIT 100;";
  if(cat==="Business & Finance")return head+"-- Paste into "+name+" (SQL / dataset query)\nSELECT "+colList+", COUNT(*) AS rows_\nFROM "+dest+"."+obj+"\nGROUP BY "+colList+"\nORDER BY rows_ DESC\nLIMIT 100;\n-- Chart first: trend on "+cols[cols.length-1]+", breakdown by "+(cols[1]||cols[0]);
  if(cat==="AI Tools")return head+"# "+name+" starter — RAG / feature prep for "+obj+"\nimport os\n# 1) Load "+colList+" from "+dest+"."+obj+"\n# 2) Chunk / embed text columns, store vectors with "+cols[0]+" as the key\n# 3) Evaluate on a held-out set before shipping\nprint('pipeline scaffold for "+obj+" via "+name+"')";
  if(cat==="Developer")return head+"# "+name+" scaffold for "+obj+"\n# Object: "+obj+" → "+dest+"\n# Columns / fields: "+colList+"\n# Next steps: put this in Git, add CI (sqlfluff + tests), deploy dev → prod with the same file.";
  if(cat==="Data & Formats")return head+"-- "+name+" table / layout for "+obj+"\nCREATE TABLE "+dest+"."+obj+" (\n  "+cols.map(function(c){return c+" VARCHAR";}).join(",\n  ")+"\n)"+(name.indexOf("Iceberg")>=0||name.indexOf("Delta")>=0||name.indexOf("Hudi")>=0?"\nPARTITIONED BY ("+cols[cols.length-1]+")":"")+"\n-- Keep Parquet files 128MB–1GB, partition on "+cols[cols.length-1];
  if(cat==="Files")return head+"# "+name+" storage layout for "+obj+"\nbucket: "+dest.replace(/\./g,"/")+"\nprefix: "+obj+"/  # objects land here, partitioned by "+cols[cols.length-1]+"\n# Columns / fields carried per object: "+colList+"\n# Next: set a lifecycle rule, version the bucket, and log access.";
  return head+"# "+name+" starter for "+obj+"\nobject: "+obj+"\ndestination: "+dest+"\ncolumns: ["+colList+"]\n# What it does: "+d[4]+"\n# Best for: "+d[5];
}
var PG_TOOL_LINKS={"dbt":["dbt-model","dbt-schema","dbt-tests","dbt-lineage"],"Apache Airflow":["airflow-dag","cron-airflow"],"Snowflake":["snowflake-cost","snowflake-merge","snowflake-sizer","cost-per-query"],"Apache Kafka":["kafka-config","kafka-partitions","kafka-lag"],"Debezium":["kafka-config","api-pipeline"],"Kafka Connect":["kafka-config","api-pipeline"],"Apache Spark":["pyspark-template"],"Soda":["soda-gen","dq-sql-gen"],"Terraform":["terraform-gen"],"Apache Iceberg":["iceberg-table","parquet-designer"],"Apache Avro":["avro-schema","avro-jsonschema"],"Fivetran":["api-pipeline","copy-into"],"Airbyte":["api-pipeline"],"dlt":["api-pipeline"],"DuckDB":["csv-profile","sql-format"],"Great Expectations":["ge-generator","dq-sql-gen"],"dbt Cloud":["dbt-model","dbt-tests"]};
function openPlayground(idx){
  var d=DIR[idx]; if(!d)return; pgTool=d;
  $("stackPlayground").hidden=false;
  $("pgName").textContent=d[0]+" — in-house";
  $("pgDesc").textContent=d[4]+" Best for: "+d[5];
  $("pgMeta").innerHTML='<span class="badge">'+esc(tCat(d[1]))+'</span> <span class="badge">'+esc(d[2])+'</span> <span class="badge">Runs in this hub — nothing is linked out</span>';
  var links=PG_TOOL_LINKS[d[0]]||[];
  var real=links.map(function(id){return toolById(id);}).filter(Boolean);
  $("pgTools").innerHTML=real.length?'<div style="font-weight:700;font-size:.9rem;margin-bottom:6px">Full working tools for '+esc(d[0])+' — open one and run it here:</div><div class="row">'+real.map(function(t){return '<div><button type="button" class="act2" style="width:100%" data-pg-tool="'+t.id+'">'+esc(t.name)+'</button></div>';}).join("")+"</div>":"";
  Array.prototype.forEach.call($("pgTools").querySelectorAll("[data-pg-tool]"),function(b){b.addEventListener("click",function(){gotoTool(b.getAttribute("data-pg-tool"));});});
  $("pgOutput").value=""; $("pgMsg").textContent="";
  document.getElementById("stackPlayground").scrollIntoView({behavior:"instant",block:"start"});
  generatePlayground();
}
function generatePlayground(){
  if(!pgTool)return;
  var obj=($("pgObject").value||"orders").trim().replace(/\s+/g,"_")||"orders";
  var dest=($("pgDest").value||"analytics.public").trim()||"analytics.public";
  var cols=($("pgCols").value||"").split(",").map(function(c){return c.trim();}).filter(Boolean);
  if(!cols.length)cols=["id","created_at"];
  $("pgOutput").value=stackTemplate(pgTool,obj,cols,dest);
  $("pgMsg").textContent="Generated locally for "+pgTool[0]+"."; $("pgMsg").className="msg ok";
}
function renderDir(){
  var q=dirState.q.toLowerCase(),shown=0,html="";
  DIR.forEach(function(d,idx){
    if(dirState.cat&&d[1]!==dirState.cat)return;
    if(dirState.price&&d[2]!==dirState.price)return;
    if(q&&(d[0]+" "+d[1]+" "+tCat(d[1])+" "+d[2]+" "+d[4]+" "+d[5]+" "+d[6]).toLowerCase().indexOf(q)<0)return;
    shown++;
    var free=(d[2]==="Open source"||d[2]==="Free tier")?" free":"";
    html+='<article class="card"><div class="top"><div class="title-wrap">'+spCatIcon(d[1],'ticon')+'<h3>'+esc(d[0])+'</h3></div><span class="badge'+free+'">'+esc(d[2])+'</span></div>'
      +'<p>'+esc(d[4])+'</p><p class="best"><b>'+esc(tStr("bestFor"))+'</b> '+esc(d[5])+'</p>'
      +'<p class="verdict">'+esc(d[6])+'</p>'
      +'<button type="button" class="use-btn" data-use="'+idx+'">'+esc(tStr("useInHouse"))+'</button>'
      +'<div class="meta"><span class="cat">'+esc(tCat(d[1]))+'</span><a class="visit" href="'+d[3]+'" target="_blank" rel="noopener">Official site ↗</a></div></article>';
  });
  $("dirGrid").innerHTML=html;
  $("dirEmpty").hidden=shown>0;
  if(!shown){$("dirEmpty").innerHTML=esc(tStr("dirEmptyT"))+' <button type="button" class="fclear" id="dirClearFilters">Clear all filters</button>';var dcf=$("dirClearFilters");if(dcf)dcf.addEventListener("click",function(){dirState={cat:"",q:"",price:""};var pf=$("priceFilter");if(pf)pf.value="";var ts=$("topSearch");if(ts)ts.value="";renderChips();renderDir();});}
  var dc=$("dirCount");if(dc)dc.textContent=shown+" of "+DIR.length+" tools";
  Array.prototype.forEach.call(document.querySelectorAll("[data-use]"),function(b){
    b.addEventListener("click",function(){openPlayground(parseInt(b.getAttribute("data-use"),10));});
  });
}
$("priceFilter").addEventListener("change",function(){dirState.price=$("priceFilter").value;renderDir();});
$("pgRun").addEventListener("click",generatePlayground);
$("pgClose").addEventListener("click",function(){$("stackPlayground").hidden=true;});
$("pgCopy").addEventListener("click",function(){
  var v=$("pgOutput").value; if(!v){$("pgMsg").textContent="Generate the starter first.";$("pgMsg").className="msg err";return;}
  function done(){$("pgMsg").textContent="Copied.";$("pgMsg").className="msg ok";}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(v).then(done,function(){$("pgOutput").select();document.execCommand("copy");done();});}
  else{$("pgOutput").select();document.execCommand("copy");done();}
});
var CATCOLORS={"Data & Formats":"#d9f99d","Data Engineering":"#a5f3fc","SQL & Databases":"#bfdbfe","Developer":"#ddd6fe","Text":"#fde68a","Images":"#a7f3d0","Media":"#fda4af","Files":"#d6d3cd","PDF":"#fecaca","Security":"#99f6e4","Design":"#fbcfe8","Social & Marketing":"#f9a8d4","Business & Finance":"#e7d8bd","Utilities":"#ffedd5","Medical Coding":"#bbf7d0","Civil & Construction":"#fdba74","VLSI Design":"#f5d0a9","AI Tools":"#ddd6fe","Agent Skills":"#fcd34d","Money":"#34d399","Health":"#fb7185","Students":"#38bdf8","Productivity":"#fb923c"};
var CATGLYPHS={"Data & Formats":"{}","Data Engineering":"DE","SQL & Databases":"SQL","Developer":"</>","Text":"T","Images":"IMG","Media":"\u25b6","Files":"\u25a3","PDF":"PDF","Security":"*","Design":"\u25d0","Social & Marketing":"@","Business & Finance":"%","Utilities":"\u2261","Medical Coding":"MC","Civil & Construction":"CIV","VLSI Design":"VL","AI Tools":"AI","Agent Skills":"SK","Money":"$","Health":"\u2764","Students":"A+","Productivity":"\u2713"};
function catColor(c){return CATCOLORS[c]||"#e7e2d2";}
function catGlyph(c){return CATGLYPHS[c]||initials(c);}
function initials(n){var w=String(n).replace(/^(Apache|The)\s+/,"").split(/\s+/);return (w.length>1?(w[0][0]+w[1][0]):w[0].slice(0,2)).toUpperCase();}
function toolById(id){var f=null;TOOLS.forEach(function(t){if(t.id===id)f=t;});return f;}
function gotoTool(id){if(typeof spSetToolState==="function"&&typeof SP_TOOLQ!=="undefined"&&SP_TOOLQ.tool!==id)spSetToolState(id,{});if(!NAVRESTORING&&!(document.body.classList.contains("focus")&&activeTool&&activeTool.id===id))pushNav();selectTool(id);enterFocus();if(typeof syncRoute==="function")syncRoute();}
function toolCats(){var seen=[],counts={};TOOLS.forEach(function(t){if(!counts[t.cat]){counts[t.cat]=0;seen.push(t.cat);}counts[t.cat]++;});var ordered=CATORDER.filter(function(c){return counts[c];});seen.forEach(function(c){if(ordered.indexOf(c)<0)ordered.push(c);});return ordered.map(function(c){return [c,counts[c]];});}
var favorites=[];
try{
  var _sf=JSON.parse(localStorage.getItem("stackpile_favorites_v1")||"[]");
  if(Array.isArray(_sf))favorites=_sf.filter(function(x){return typeof x==="string";}).slice(0,200);
}catch(e){}
function saveFavorites(){try{localStorage.setItem("stackpile_favorites_v1",JSON.stringify(favorites.slice(0,200)));}catch(e){}}
var recentIds=[];
try{
  var _sr=localStorage.getItem("stackpile_recent_v1");
  if(_sr){var _arr=JSON.parse(_sr);if(Array.isArray(_arr))recentIds=_arr.filter(function(x){return typeof x==="string";}).slice(0,12);}
}catch(e){}
function saveRecentStorage(){try{localStorage.setItem("stackpile_recent_v1",JSON.stringify(recentIds.slice(0,12)));}catch(e){}}
function syncFavBtn(){var b=$("favBtn");if(!b||!activeTool)return;var on=favorites.indexOf(activeTool.id)>=0;b.classList.toggle("on",on);b.textContent=on?"\u2605":"\u2606";}
function libRow(t,star){
  return '<button type="button" class="trow" data-lib-tool="'+t.id+'">'+spToolIcon(t,'cat-ico')+'<b>'+(star?"\u2605 ":"")+esc(t.name)+'</b><span>'+esc(t.cat)+'</span></button>';
}
function renderLibrary(){
  var r=$("libRecent"),f=$("libFav");if(!r||!f)return;
  r.innerHTML=recentIds.length?recentIds.map(function(id){var t=toolById(id);return t?libRow(t,false):"";}).join(""):'<p class="lib-empty">'+esc(tStr("libEmptyRecent"))+'</p>';
  f.innerHTML=favorites.length?favorites.map(function(id){var t=toolById(id);return t?libRow(t,true):"";}).join(""):'<p class="lib-empty">'+esc(tStr("libEmptyFav"))+'</p>';
  Array.prototype.forEach.call(document.querySelectorAll("[data-lib-tool]"),function(b){
    b.addEventListener("click",function(){gotoTool(b.getAttribute("data-lib-tool"));});
  });
}
function renderFavs(){renderLibrary();}
function trackRecent(id){
  if(!id)return;
  var i=recentIds.indexOf(id);if(i>=0)recentIds.splice(i,1);
  recentIds.unshift(id);if(recentIds.length>12)recentIds.length=12;
  saveRecentStorage();
  renderLibrary();
}
function noteRecent(name){
  if(activeTool)trackRecent(activeTool.id);
}
var NAVHIST=[],NAVRESTORING=false,CURPAGE=null;
function viewSnapshot(){
  var cl=document.body.classList;
  if(cl.contains("focus")&&activeTool)return {v:"tool",id:activeTool.id};
  if(cl.contains("settings"))return {v:"settings"};
  if(cl.contains("library"))return {v:"library",which:(typeof navLib!=="undefined"?navLib:"recent")};
  if(cl.contains("pagev")&&CURPAGE)return CURPAGE;
  if(cl.contains("blogv"))return {v:"blog"};
  if(cl.contains("catv")&&CATVIEW.cat)return {v:"cat",cat:CATVIEW.cat};
  if(cl.contains("catsv"))return {v:"cats"};
  if(cl.contains("discv"))return {v:"disc"};
  if(cl.contains("dirv"))return {v:"dir"};
  if(cl.contains("wb"))return {v:"wb"};
  return {v:"home"};
}
function pushNav(){
  if(NAVRESTORING)return;
  var s=viewSnapshot(),l=NAVHIST[NAVHIST.length-1];
  if(l&&JSON.stringify(l)===JSON.stringify(s))return;
  NAVHIST.push(s);if(NAVHIST.length>50)NAVHIST.shift();
}
function openSnapshot(s){
  NAVRESTORING=true;
  try{
    if(!s||s.v==="home")goHome();
    else if(s.v==="tool")gotoTool(s.id);
    else if(s.v==="cat")openCategory(s.cat);
    else if(s.v==="wb")openWorkbench();
    else if(s.v==="cats")openCategories();
    else if(s.v==="disc")openDiscovery();
    else if(s.v==="dir")openDirectory();
    else if(s.v==="blog")openBlog();
    else if(s.v==="page"&&s.article)openArticle(s.article);
    else if(s.v==="page")openPage(s.key);
    else if(s.v==="settings")openSettings();
    else if(s.v==="library")openLibrary(s.which||"recent");
    else goHome();
  }finally{NAVRESTORING=false;}
  if(typeof syncNav==="function")syncNav();
}
function goBack(){
  /* One history: in-app Back = browser Back (swipe-back) whenever this
     session has an in-app entry to return to, so the two never diverge
     or double-step. The NAVHIST stack below is only the fallback for a
     first entry with no parent beneath it. */
  if(typeof window.__spHistBack==="function"&&window.__spHistBack())return;
  var s=NAVHIST.pop();
  if(!s){goHome();if(typeof syncNav==="function")syncNav();return;}
  openSnapshot(s);
}
document.addEventListener("click",function(e){
  if(e.target&&typeof e.target.closest==="function"&&e.target.closest("[data-back]")){e.preventDefault();goBack();}
});
function openCategories(){
  pushNav();exitFocus();closeSettings();closeLibrary();clearViews();
  /* Batch 32: mark the state so the Categories pill — not Home — is
     the highlighted tab while the deck is the destination. */
  document.body.classList.add("catsv");
  if(typeof renderMostUsed==="function")renderMostUsed();
  if(typeof syncNav==="function")syncNav();
  window.scrollTo({top:0,behavior:"instant"});
}
/* Categories = popup panel (Jellykit-style): grid of categories with
   counts; tap one to open it. Distinct from Home — no duplicate deck. */
function openCategoriesPopup(){
  if(window.StackpileShell&&typeof window.StackpileShell.openBrowse==="function"){window.StackpileShell.openBrowse();return;}
  openCategories();
}
var DISC_PICKS=["snowflake-cost","dbt-model","airflow-dag","soda-gen","kafka-partitions","api-pipeline"];
var DISC_THEMES=[
  ["Getting data in","APIs, files and change data capture from production databases.",["api","cdc","debezium","ingest","pipeline","copy into","webhook"]],
  ["Streaming & events","Kafka and event pipelines: partitions, lag, schemas and throughput.",["kafka","stream","lag","partition","avro"]],
  ["Transformation & modeling","dbt, SQL and Spark: models, schemas, tests and merges.",["dbt","pyspark","spark","merge","model","schema y"]],
  ["Orchestration & workflow","Airflow DAGs, cron schedules and the calendars pipelines run on.",["airflow","dag","cron","schedul"]],
  ["Warehouses & lakehouses","Snowflake and Iceberg: cost, sizing and table design.",["snowflake","iceberg","warehouse","cost"]],
  ["Data quality & testing","SodaCL checks and generated DQ SQL — catch bad data before dashboards do.",["soda","quality","dq ","test"]],
  ["Dimensional modeling","Star schemas, surrogate keys and slowly changing dimensions — warehouse history done right.",["scd","slowly changing","star schema","dimensional","surrogate"]],
  ["DataOps & local stacks","CI for dbt, local Docker stacks and chunked backfills — the unglamorous work that keeps pipelines trustworthy.",["docker","compose","github actions","backfill"]],
  ["Access & governance","Roles, grants, contracts and PII tagging — least-privilege access and catalog hygiene.",["grant","privilege","contract","masking","catalog"]],
  ["Spark & batch compute","Executor sizing and batch plumbing — Spark jobs that fit the cluster they run on.",["spark","executor"]]
];
function openDiscovery(){
  pushNav();exitFocus();closeSettings();closeLibrary();clearViews();
  document.body.classList.add("discv");renderDiscovery();
  window.scrollTo({top:0,behavior:"instant"});
  if(typeof syncNav==="function")syncNav();
}
function renderDiscovery(){
  var picks=$("discPicks");
  if(picks){picks.innerHTML=DISC_PICKS.map(function(id){var x=toolById(id);return x?catCardHTML(x):"";}).join("");}
  var used={},tw=$("discThemes");
  if(tw){
    tw.innerHTML=DISC_THEMES.map(function(th){
      var scored=[];
      TOOLS.forEach(function(x){
        if(used[x.id])return;
        if(["Data Engineering","SQL & Databases","Data & Formats"].indexOf(x.cat)<0)return;
        var hay=(x.name+" "+x.desc+" "+x.id).toLowerCase(),score=0;
        th[2].forEach(function(k){if(hay.indexOf(k)>=0)score++;});
        if(score)scored.push([score,x]);
      });
      scored.sort(function(a,b){return b[0]-a[0];});
      var top=scored.slice(0,4).map(function(s){used[s[1].id]=1;return s[1];});
      if(top.length<3){
        /* Batch 31: a theme never renders as a stub. Cross-theme dedup
           starved the later themes (Spark showed 2 cards) even though
           more matching tools exist — top the theme up to 3 with its
           best remaining matches; a tool may appear in two themes
           rather than a theme showing one or two cards. */
        var inTop={};top.forEach(function(x){inTop[x.id]=1;});
        var rest=[];
        TOOLS.forEach(function(x){
          if(inTop[x.id])return;
          if(["Data Engineering","SQL & Databases","Data & Formats"].indexOf(x.cat)<0)return;
          var hay=(x.name+" "+x.desc+" "+x.id).toLowerCase(),score=0;
          th[2].forEach(function(k){if(hay.indexOf(k)>=0)score++;});
          if(score)rest.push([score,x]);
        });
        rest.sort(function(a,b){return b[0]-a[0];});
        rest.slice(0,3-top.length).forEach(function(s){top.push(s[1]);});
      }
      if(!top.length)return "";
      return '<div class="disc-theme"><h3>'+esc(th[0])+'</h3><p>'+esc(th[1])+'</p><div class="feat-grid">'+top.map(catCardHTML).join("")+'</div></div>';
    }).join("");
  }
  var g=$("discGuides");
  if(g&&typeof ARTICLES!=="undefined"){
    var arts=ARTICLES.filter(function(a){return !a.cat||a.cat==="Data Engineering";}).slice(0,6);
    g.innerHTML='<div class="blog-grid">'+arts.map(function(a){
      var href=(typeof spLocaleUrl==="function")?spLocaleUrl("/blog/"+a.slug):"/blog/"+a.slug;
      return '<a class="blog-card" style="text-decoration:none" href="'+esc(href)+'" data-article="'+a.slug+'"><span class="bc-tag">Guide</span><b>'+esc(a.title)+'</b><span class="bc-ex">'+esc(a.excerpt)+'</span><span class="bc-meta">'+a.mins+' min read</span></a>';
    }).join("")+'</div>';
  }
  var dv=$("discView");if(dv)wireDeckLinks(dv);
  if(typeof spLocaleizeAnchors==="function")spLocaleizeAnchors(dv||document.getElementById("discView"));
  var db=$("discDirBtn");
  if(db&&!db.getAttribute("data-wired")){db.setAttribute("data-wired","1");db.addEventListener("click",function(){openDirectory();});}
}
function openLibrary(which){
  which=(which==="fav"||which==="favorites"||which==="favourites")?"fav":"recent";
  pushNav();
  navLib=which;
  exitFocus();closeSettings();clearViews();
  document.body.classList.remove("lib-recent","lib-fav");
  document.body.classList.add("library",which==="fav"?"lib-fav":"lib-recent");
  renderLibrary();
  var title=$("libViewTitle");
  if(title){
    var key=which==="fav"?"favH":"recentH";
    title.setAttribute("data-i18n",key);
    title.textContent=typeof tStr==="function"?tStr(key):(which==="fav"?"Favorites":"Recent");
  }
  window.scrollTo(0,0);
}
function closeLibrary(){document.body.classList.remove("library","lib-recent","lib-fav");}
function clearViews(){document.body.classList.remove("wb","dirv","catv","blogv","pagev","catsv","discv");}
function openWorkbench(){pushNav();exitFocus();closeSettings();closeLibrary();clearViews();document.body.classList.add("wb");var _wt=document.querySelector("#wbHead .sec-title");if(_wt)_wt.textContent="Tool";window.scrollTo({top:0,behavior:"instant"});}
function openSearch(){pushNav();exitFocus();closeSettings();closeLibrary();clearViews();var _wt=document.querySelector("#wbHead .sec-title");if(_wt)_wt.textContent="Search";if(ROUTEQ){SEARCHF.tags=ROUTEQ.tags||[];if(ROUTEQ.sort)SEARCHF.sort=ROUTEQ.sort;if(typeof ROUTEQ.q==="string"){toolQuery=ROUTEQ.q;dirState.q=ROUTEQ.q;var _ts=$("topSearch");if(_ts)_ts.value=ROUTEQ.q;}ROUTEQ=null;renderToolList();}document.body.classList.add("wb");window.scrollTo({top:0,behavior:"instant"});/* Restoring via Back/swipe must not pop the mobile keyboard. */if(!NAVRESTORING)setTimeout(function(){var s=$("topSearch");if(s){s.focus();try{s.setSelectionRange(s.value.length,s.value.length);}catch(e){}}},70);if(typeof syncNav==="function")syncNav();}
function openDirectory(){pushNav();exitFocus();closeSettings();closeLibrary();clearViews();document.body.classList.add("dirv");window.scrollTo({top:0,behavior:"instant"});}
var pageFrom="home";
function openBlog(){pushNav();exitFocus();closeSettings();closeLibrary();clearViews();document.body.classList.add("blogv");renderBlog();window.scrollTo({top:0,behavior:"instant"});}
function openPage(key){pushNav();exitFocus();closeSettings();closeLibrary();clearViews();document.body.classList.add("pagev");renderPage(key);window.scrollTo({top:0,behavior:"instant"});}
function openArticle(slug){pushNav();exitFocus();closeSettings();closeLibrary();clearViews();document.body.classList.add("pagev");renderArticle(slug);window.scrollTo({top:0,behavior:"instant"});}
var PAGES={
privacy:{title:"Privacy",desc:"What Stackpile collects (nothing about you or your files), what your browser stores, what leaves your device in the BYOK AI tools and P2P rooms, and which third parties the site contacts.",body:'<p class="art-meta">Last updated 12 December 2026</p><p>Stackpile is a website of tools that run in your browser. There is no account system, and no Stackpile server receives your files or text. Three features contact a server on purpose and are explained in full below: the BYOK AI tools (your content goes to a provider you choose, with your own key), P2P rooms (our server only introduces browsers to each other; files, whiteboards and chat travel directly between them), and fetching a web address in HTML to PDF (your browser contacts the site you name, directly). This page explains what that means in practice.</p><h3>In short</h3><ul><li>Your files and text are processed on your device and are not uploaded to Stackpile. The exceptions are named: the BYOK AI tools, where you choose to send content to an AI provider using your own API key; P2P Share / whiteboard rooms, where content goes directly to the people you invite and our server only makes the introduction; and HTML to PDF fetch-by-address, where your browser requests the page you name from that site directly, with no cookies or login sent, and the markup lands in the tool for your review before anything is converted. All three are explained below.</li><li>There are no accounts, no advertising cookies and no analytics scripts.</li><li>A few features contact third parties, such as the font host, a code library host or a model host. Each case is listed in the table below. Apart from the BYOK AI tools and DNS Lookup, none of them carries your files or text.</li></ul><h3>What Stackpile collects</h3><p>Nothing about you or your work. The site has no sign-up, no tracking pixels and no analytics. Nothing you type, paste or open in a tool is sent to Stackpile; the only server-side records are the short-lived P2P room introductions and, if you book a sponsor slot, the booking record described below — neither contains your tool files or text. In a BYOK AI tool your content goes from your browser straight to the provider you chose — it does not pass through Stackpile. If you email the maintainer, your message and address arrive through your own email provider and are used only to reply.</p><h3>Hosting</h3><p>The site is served by Cloudflare Pages. As with any web host, the host and its network process standard request data, such as your IP address, browser type and the page requested, to deliver the site and protect it from abuse. Stackpile does not add its own logging or analytics on top of that. Cloudflare&rsquo;s own privacy policy covers that processing.</p><h3>Stored in your browser</h3><p>To remember your place, Stackpile keeps a small amount of data in your browser (localStorage and IndexedDB). It stays on your device, and you can remove it at any time by clearing site data for stackpile.dev in your browser settings.</p><ul><li>Recently opened tools, most-used counts and your theme choice.</li><li>Whether the sidebar is expanded, whether you dismissed a notice, and when the occasional support reminder was last shown, so it appears at most once a week.</li><li>The optional recent-files shelf. It is off until you turn it on in Settings, and it stores only file names, sizes and small thumbnails, never the files themselves.</li><li>Crash-recovery drafts. Some studios autosave work in progress to IndexedDB so a refresh does not lose it. The drafts stay on this device.</li><li>BYOK AI settings. If you use the BYOK AI tools, your chosen provider and model are remembered in this browser. Your API key is kept in session storage by default, so it is gone when the tab session ends; it is kept in local storage only if you explicitly tick &ldquo;Remember&rdquo;. Remove a key any time in <a href="/tool/ai-settings" data-open-tool="ai-settings">AI Settings</a>, or remove everything with Clear data in Settings.</li></ul><p>Favourites, settings and your interface language are remembered in this browser so they survive a reload. On a shared device that means the next person using this browser profile can see your favourites and recent tools — use Clear data in Settings before handing the device over. These items are functional, not tracking, and Stackpile sets no cookies, so there is no cookie banner.</p><h3>Offline storage (installable app)</h3><p>Stackpile can be installed as an app and works offline. To do that, your browser stores a copy of the app itself on your device: after your first online visit, a service worker caches the app shell (the page and its boot code, about 5 MB — the same files that first load already downloaded). Tool files, engines, libraries and AI models are added to that on-device cache only after you use the tool that needs them, and downloaded model/engine files are kept under a size cap with the oldest removed first. This cache holds Stackpile&rsquo;s own code and downloads, never your files, inputs or results. Nothing in it is sent anywhere; it is read back by your browser when you open Stackpile without a connection. Sponsor and P2P signalling requests are never cached. You can remove the downloaded tool/model files with <b>Clear offline downloads</b> in Settings (the app shell stays, so Stackpile still opens offline), remove everything including the shell with <b>Clear data</b> in Settings, or delete site data for stackpile.dev in your browser settings. Uninstalling the app also removes its storage on most platforms.</p><h3>Your files and text</h3><p>Files and text are processed on your device, in this tab — except in the BYOK AI tools described next, where sending your content to a provider you chose is the whole point. Downloads a tool produces are generated locally and saved by your browser like any other download.</p><h3>P2P Share and Whiteboard rooms</h3><p>When you create a room, our server (Cloudflare, on stackpile.dev) stores a short room code and passes connection details (the technical addresses your browsers need to find each other) between you and the people you invite. That is all it does. Your files, your whiteboard, and your chat travel directly between browsers over an encrypted WebRTC connection and never pass through our server, so we cannot see, store, or recover them. The server does see that a room was created, when, and the network addresses of the browsers joining it — that is unavoidable for connecting you — and room records are deleted when the room closes or expires. Anyone with your room code can ask to join, which is why every join needs your approval; links with a # key in them are stronger than the code alone, so share links, not just codes, for anything sensitive. Browsers first try a direct path (public STUN servers from Google and Cloudflare help find it and see your IP address while doing so). If no direct path exists (symmetric NAT or a strict corporate/mobile network), a TURN relay fallback (Cloudflare) carries the same DTLS-encrypted traffic so the connection still works. The relay sees IP addresses, connection timing and byte volume, but content stays encrypted end to end — it cannot read your files, whiteboard or chat, and nothing is stored. The tool tells you when a relay is in use. Manual mode exchanges connection codes without room signalling; it may still fetch short-lived relay credentials from Stackpile so strict networks can connect. Room records hold hashed tokens, display names and connection details in transit; hashed network addresses are kept briefly for rate limiting. No file is ever stored server-side.</p><h3>AI tools: two kinds</h3><p><b>On-device AI tools</b> run open models on your device and need no key. The first time one runs, it downloads its model file from Hugging Face&rsquo;s CDN — that is a download of the model only; your content is never sent. After the download, the tool works offline. Each on-device AI tool states its model size before it runs.</p><p><b>BYOK AI tools</b> (bring your own key) are different, and they say so on the tool. When you press Run in one — and only then — your browser sends the content you gave that tool, together with your own API key, directly to the AI provider you chose: Gemini, OpenAI, Anthropic, OpenRouter, Groq, Mistral or DeepSeek. If you choose Ollama, the content goes to Ollama running on your own machine instead and does not leave it. Stackpile never sees your content or your key, has no server in between, and takes no cut of your provider bill. Opening a BYOK tool or saving a key sends nothing; pressing Test key sends the key to that provider so it can be checked. What the provider does with your content — how long it keeps it, and whether it may use it to improve its models — is governed by your account and plan with that provider, so check their terms before sending anything sensitive. Some free tiers may use prompts to improve models. Never send patient data, production secrets or anyone else&rsquo;s confidential material to a BYOK tool.</p><h3>What leaves your device</h3><table class="cg-table"><thead><tr><th>Feature</th><th>When</th><th>What is sent</th><th>To whom</th></tr></thead><tbody><tr><td data-h="Feature"><b>BYOK AI tools</b></td><td data-h="When">Only when you press Run (or Test key) in one</td><td data-h="What is sent">The content you gave that tool and your API key, sent from your browser directly to the provider you chose. With Ollama, to Ollama on your own machine.</td><td data-h="To whom">That provider, under its own terms and privacy policy. Never Stackpile.</td></tr><tr><td data-h="Feature"><b>HTML to PDF fetch-by-address</b></td><td data-h="When">Only when you paste an address and press Fetch page</td><td data-h="What is sent">A plain page request from your browser to the site you named — no cookies, no login, no credentials, and nothing of yours beyond what any visit reveals (such as your IP address). The returned markup stays in the tool for your review; conversion is on-device. Most sites block cross-site reading (CORS), in which case nothing is fetched.</td><td data-h="To whom">The site you named, under its own terms. Never Stackpile.</td></tr><tr><td data-h="Feature">On-device AI tools</td><td data-h="When">First run only</td><td data-h="What is sent">A request to download the model file. Your content is not sent.</td><td data-h="To whom">Hugging Face&rsquo;s CDN (download only); after that the tool works offline.</td></tr><tr><td data-h="Feature">Fonts and libraries</td><td data-h="When">Page load, and first use of some tools</td><td data-h="What is sent">Font files from Google Fonts; some tools fetch an open-source library or engine from a public CDN such as jsDelivr. No files or text.</td><td data-h="To whom">Google or the CDN host. Like any web request, it reveals your IP address to them.</td></tr><tr><td data-h="Feature"><b>P2P Share / Whiteboard rooms</b></td><td data-h="When">Only when you create or join a room</td><td data-h="What is sent">Room code, display name and connection details (SDP/ICE) to our signalling service on stackpile.dev, so browsers can find each other. Files, board contents and chat go directly browser-to-browser, encrypted — never to the server. Public STUN servers see your IP address while helping find a direct path. There is no relay.</td><td data-h="To whom">Cloudflare (hosting/signalling) for the introduction only; the people you invite for the content itself.</td></tr><tr><td data-h="Feature">DNS Lookup</td><td data-h="When">When you run it</td><td data-h="What is sent">The hostname you type.</td><td data-h="To whom">A public DNS-over-HTTPS resolver — that is the whole point of the tool.</td></tr><tr><td data-h="Feature">Sponsor, support and directory links</td><td data-h="When">Only if you click one</td><td data-h="What is sent">Nothing until you click. Following a sponsor, PayPal, Buy Me a Coffee, Gumroad or official-site link leaves Stackpile.</td><td data-h="To whom">That site, under its own policy. Payment details never reach Stackpile.</td></tr><tr><td data-h="Feature">Hosting</td><td data-h="When">Every page load</td><td data-h="What is sent">Standard request data, such as your IP address, browser type and the page requested, to deliver the site.</td><td data-h="To whom">Cloudflare Pages, the host.</td></tr></tbody></table><h3>Medical coding tools</h3><p>The Medical Coding category bundles public CMS/CDC datasets (ICD-10-CM, ICD-10-PCS, HCPCS) into the page. Lookups happen locally against those files. Never enter patient-identifiable information into any tool here — the category is a coding reference, not a system of record, and it is not connected to any EHR or billing system.</p><h3>Libraries, fonts and lookups</h3><p>The page loads its fonts from Google Fonts. Some tools fetch an open-source library or engine from a public CDN the first time you use them (for example code formatters, OCR, Python in the browser). DNS Lookup sends the hostname you type to a public DNS-over-HTTPS resolver, because that is the whole point of the tool. Apart from DNS Lookup&rsquo;s hostname and the BYOK AI tools above, none of these requests include your files or text, but like any request on the web they reveal your IP address to the provider that serves them, and that provider&rsquo;s own privacy policy applies.</p><h3>Links out</h3><p>The Directory keeps a small official-site link per tool for documentation and sign-up. Following one leaves the hub, and that site&rsquo;s own privacy policy applies. The same goes for the optional support buttons (PayPal and Buy Me a Coffee) and the Gumroad kit link: payment is handled entirely by that provider, and Stackpile never sees your payment details. Links from AI Settings to a provider&rsquo;s key page likewise take you to that provider.</p><h3>Sponsor bookings and payments</h3><p>If you enquire about a sponsor slot by email, your details travel in that email. When a booking is submitted through online checkout, Stackpile stores the booking details you submit — brand, one-line description, link, logo address, contact name and email, slot, dates, price and booking status — in a database hosted by Cloudflare, so the booking can be checked, approved, run and refunded if needed. A hashed form of your network address may be kept briefly to prevent abuse. Payment itself is handled by Dodo Payments as payment processor and Merchant of Record on its hosted checkout: your card and payment details go to Dodo, never to Stackpile, and Dodo may collect taxes and send receipts under its own privacy policy. Stackpile receives the payment status and identifiers needed to match a payment to a booking. Booking records are kept while a placement runs and afterwards for accounting, refund and dispute handling; email <a href="mailto:contact@stackpile.dev">contact@stackpile.dev</a> to ask what is held about your booking or to request deletion where the law allows.</p><h3>Email</h3><p>Mail to <a href="mailto:hello@stackpile.dev">hello@stackpile.dev</a> (general and sponsorship enquiries) and <a href="mailto:contact@stackpile.dev">contact@stackpile.dev</a> (problems, privacy and payment questions) is routed through Cloudflare Email Routing to the maintainer&rsquo;s mailbox. Your message and address are used only to reply and to handle the matter you raised; they are never sold or added to a marketing list.</p><h3>Fetching AI model lists</h3><p>In AI Settings you can fetch the full model list from a provider. That request goes from your browser directly to that provider with your key, exactly like a BYOK run; the returned model names are cached in your browser so every BYOK tool can offer them. No content of yours is sent with a model-list fetch.</p><h3>Children</h3><p>Stackpile is a general-purpose toolkit and is not directed at children. It does not knowingly collect personal data from anyone.</p><h3>Your rights</h3><p>Because Stackpile does not collect or store personal data about its visitors, there is normally nothing to access, correct or delete. If you have emailed the maintainer and want that correspondence deleted, ask through the Contact page.</p><h3>Changes and questions</h3><p>When this page changes, the &ldquo;last updated&rdquo; date at the top changes with it. Questions about privacy go through the<a href="/page/contact" data-nav-page="contact" style="background:none;border:0;padding:0;font:inherit;font-weight:700;color:inherit;text-decoration:underline;cursor:pointer">Contact page</a>.</p>'},
security:{title:"Security",desc:"How Stackpile is built so your data stays on your device — except in BYOK AI tools you connect with your own key — what it does not protect against, and how to report a problem.",body:'<p class="art-meta">Last updated 12 December 2026</p><p>Stackpile&rsquo;s security model follows from its architecture: a static page, no server, no accounts, no stored data. Most of the usual risks of an online tool — uploads sitting on someone else&rsquo;s disk, a breached user database — do not exist here because your data stays on your device. The exception is the BYOK AI tools, where you choose to send content to an AI provider with your own key; there, that provider&rsquo;s security and terms apply to what you send.</p><h3>How processing works</h3><ul><li>Every tool runs in your browser tab. File parsers and generators execute locally; there is no Stackpile upload endpoint. BYOK AI tools are the exception: on Run, your browser calls the provider you chose directly, with your own key.</li><li>The heavy libraries ship inside the hub itself: pdf-lib, PDF.js and JSZip are bundled with the page. A few specialist libraries (QR/barcode rendering, OCR, KaTeX) load from the jsDelivr CDN, and on-device AI models download from Hugging Face&rsquo;s CDN on first use — code and models come in, and your data does not go out with those requests.</li><li>Your work lives in the open tab. Favourites, settings, interface language, theme, recent tools, most-used counts and sidebar state are remembered in this browser across visits, and the optional recent-files shelf and crash-recovery drafts use IndexedDB on this device. Clear data in Settings removes them all — worth doing on a shared device. The <a href="/page/privacy" data-nav-page="privacy" class="lnk">Privacy page</a> lists each one. Clear them any time from your browser&rsquo;s site data settings.</li><li>Anyone with access to your device and browser profile can see what your browser stores for this site, as with any website. Use a private window on a shared computer.</li></ul><h3>What never happens here</h3><ul><li>No passwords or accounts exist, so none can be stored or leaked.</li><li>The only keys any tool asks for are your own AI provider keys, in the BYOK AI tools and AI Settings — stored only in this browser (session-only unless you tick Remember) and sent only to that provider. No tool asks for credentials, API keys for your warehouse, or patient data — and you should never paste those into any browser tool, including this one, or send them to a BYOK provider.</li><li>Generated code (SQL, Python, Terraform, connector configs) is a starting point: read it before you run it, the same as code from anywhere else.</li></ul><h3>Medical coding tools</h3><p>The coding datasets are the public CMS/CDC releases, version-stamped on every result. The tools are reference aids, not coding or payment advice, and CPT is never bundled — it is AMA-copyrighted, so the CPT tool works by link-out or with your own licensed file, held in memory for the session only.</p><h3>Sponsor bookings</h3><p>The one server-side record Stackpile keeps is a sponsor booking (brand, description, link, contact details, slot, dates and status) in a Cloudflare-hosted database, plus short-lived P2P room introductions. Card payments never touch Stackpile: sponsor checkout is hosted by Dodo Payments as Merchant of Record, and support payments by PayPal, Buy Me a Coffee or Gumroad.</p><h3>Reporting a problem</h3><p>Found something that looks wrong — a tool mishandling a file, a wrong price, a dataset out of date? Email <a href="mailto:contact@stackpile.dev">contact@stackpile.dev</a> with the tool name and what happened. Please do not include real patient data, production secrets or anyone&rsquo;s credentials in the report.</p>'},
contact:{title:"Contact",desc:"How to reach the person behind Stackpile: bug reports, tool requests and sponsorship enquiries.",body:'<p>Stackpile is built and maintained by one person — Sainath, a data engineer — alongside the Data Engineer Hub blog. The fastest way to reach me is email.</p><h3>Email</h3><p><a href="mailto:hello@stackpile.dev">hello@stackpile.dev</a></p><p>Useful things to send: a tool that produced a wrong result (tool name, your input shape, what you expected), a price or dataset that has gone stale, a tool you wish existed, or an article you want written. Screenshots help; real patient data, production secrets and credentials never do — please keep those out of email too.</p><p>For problems, privacy or payment questions, <a href="mailto:contact@stackpile.dev">contact@stackpile.dev</a> reaches the same person — use hello@ for general and sponsorship enquiries and contact@ for anything that needs sorting out.</p><h3>Elsewhere</h3><ul><li>The blog: <a href="https://dataengineerhub.blog" target="_blank" rel="noopener">dataengineerhub.blog</a> — longer-form data engineering writing.</li><li>Sponsorship and advertising: the <a href="/page/sponsors" data-nav-page="sponsors" style="background:none;border:0;padding:0;font:inherit;font-weight:700;color:inherit;text-decoration:underline;cursor:pointer">Sponsors page</a> has the slots and the rules.</li><li>Supporting the hub: the <a href="/page/coffee" data-nav-page="coffee" style="background:none;border:0;padding:0;font:inherit;font-weight:700;color:inherit;text-decoration:underline;cursor:pointer">Support page</a>.</li></ul><p>There is no support desk and no response-time promise — I read everything and reply when I can, usually within a few days.</p>'},
coffee:{title:"Support Stackpile",desc:"Every Stackpile tool is free. Optional ways to support the project: PayPal, Buy Me a Coffee and the Data Engineer Kit.",body:'<p>Every tool in the pile is free — no account, no watermark, no per-file limits, and no ads ranked above the tools. The hub costs time to build and maintain, and a little hosting. If it saved you time today, this is how you can say thanks.</p><div id="supportLinks" hidden><h3>Chip in directly</h3><p>Two ways to send a one-off thank-you: PayPal, or Buy Me a Coffee if you prefer to chip in the price of a coffee. Both are handled entirely by the provider you choose — Stackpile never sees your card or payment details, and support never unlocks anything.</p></div><h3>The Data Engineer Kit</h3><p>Another way to support Stackpile is the <a href="https://sainath34.gumroad.com/l/dataengineer_kit" target="_blank" rel="noopener">Data Engineer Kit on Gumroad</a> — my data-engineering reference kit, priced at $20+ on a pay-what-you-want basis. Buying it funds the next batch of tools and articles, and you get a kit worth having in return. Think of the amount above $20 as your thank-you.</p><h3>For companies</h3><p>If your team uses the hub and your company wants to support it — or reach the data engineers and medical coders who read here — the <a href="/page/sponsors" data-nav-page="sponsors" style="background:none;border:0;padding:0;font:inherit;font-weight:700;color:inherit;text-decoration:underline;cursor:pointer">Sponsors page</a> has labelled slots and the rules I hold them to.</p><p>Support is voluntary and unlocks nothing; it is not a purchase of the tools, which stay free regardless. Payments are processed by PayPal, Buy Me a Coffee or Gumroad under their own terms, including any taxes they handle, and Stackpile never sees your card details. Sent support by mistake? See the <a href="/page/refunds" data-nav-page="refunds" class="lnk">Refund Policy</a>. Either way: thank you.</p>'},
sponsors:{title:"Sponsors",desc:"Sponsor a slot on Stackpile — four labelled placements, fixed 30 or 90 day terms, online booking via Dodo hosted checkout, manual approval, no influence on tool rankings.",body:'<div class="spx-show"><p class="spx-lede">Put your brand inside the toolbox people open to get work done — <b>1,186 free on-device tools, 60 one-click pipelines, 27 categories</b>, from PDF and GST to data engineering and IT. No uploads, no accounts: your slot sits next to tools people already trust with their files.</p><div class="spx-terms">Prices in USD, plus any tax Dodo adds at checkout. Book online via Dodo hosted checkout; every sponsor is manually approved before going live and refunded in full if rejected — the full rules are in Policies below.</div><h3>Where your brand appears</h3><p class="spx-sub">Every placement shows on phone and desktop. Pick a surface, choose 30 or 90 days — approval usually within two business days.</p><h4 class="spx-h">Home</h4><p class="spx-sub">The front door: hero, search and the sponsored row every visitor scrolls past.</p><div class="spx-frames"><div class="spx-frame"><div class="spx-bar"><span class="spx-dot"></span><span class="spx-dot"></span><span class="spx-dot"></span>&nbsp;stackpile.dev</div><div class="spx-screen"><div class="spx-nav"><span><span class="spx-logo">S</span> Stackpile</span><span>Support</span></div><div class="spx-hero">Every tool for work and life.<br>One pile, on your device.</div><div class="spx-search">Search 1,186 tools…</div><div class="spx-tiles"><div class="spx-tile spx-ad-tile">Northwind<small>Home strip · Sponsored</small></div><div class="spx-tile spx-ad-tile">Your brand here<small>Home tile · Sponsored</small></div><div class="spx-tile">Merge PDF<small>Documents</small></div><div class="spx-tile">GST Calculator<small>Business</small></div></div></div></div><div class="spx-frame spx-mobile"><div class="spx-bar"><span class="spx-dot"></span><span class="spx-dot"></span><span class="spx-dot"></span>&nbsp;phone</div><div class="spx-screen"><div class="spx-nav"><span><span class="spx-logo">S</span> Stackpile</span><span>Support</span></div><div class="spx-hero">Every tool for work and life.</div><div class="spx-search">Search tools…</div><div class="spx-tiles"><div class="spx-tile spx-ad-tile">Northwind<small>Sponsored</small></div><div class="spx-tile">Merge PDF<small>Documents</small></div></div></div></div></div><div class="spx-rows"><div class="spx-row"><div><h4>Home strip</h4><p>A compact tile at the front of the Sponsored row on the Home page, right after Quick tools — the first sponsored spot every visitor sees, on phone and desktop. Both sponsors always show, no rotation.</p><div class="spx-slots">2 units · always shown</div></div><div class="spx-price">$79 / 30 days<small>$199 / 90 days · save $38</small></div></div><div class="spx-row"><div><h4>Home tile</h4><p>A tool-card-sized tile in the Sponsored row, same size and shape as the tools around it. All four tiles always show — no rotation.</p><div class="spx-slots">4 units · always shown</div></div><div class="spx-price">$49 / 30 days<small>$119 / 90 days · save $28</small></div></div></div><h4 class="spx-h">Inside the tools</h4><p class="spx-sub">Where the work happens — next to the workspace, never blocking it.</p><div class="spx-frames"><div class="spx-frame"><div class="spx-bar"><span class="spx-dot"></span><span class="spx-dot"></span><span class="spx-dot"></span>&nbsp;stackpile.dev/tool/snowflake-cost</div><div class="spx-screen"><div class="spx-nav"><span><span class="spx-logo">S</span> Stackpile</span><span>Support</span></div><div class="spx-hero spx-hero-sm">Snowflake Cost Calculator</div><div class="spx-ghost spx-m"></div><div class="spx-ghost"></div><div class="spx-ad"><span class="spx-tag">TOOL STRIP · SPONSORED</span><b>Northwind Analytics</b><p>See what every query really costs →</p></div><div class="spx-ghost"></div><div class="spx-ghost spx-s"></div></div></div><div class="spx-frame spx-mobile"><div class="spx-bar"><span class="spx-dot"></span><span class="spx-dot"></span><span class="spx-dot"></span>&nbsp;phone</div><div class="spx-screen"><div class="spx-hero spx-hero-sm">Snowflake Cost Calculator</div><div class="spx-ghost"></div><div class="spx-ghost spx-m"></div><div class="spx-ad"><span class="spx-tag">SPONSORED</span><b>Northwind</b><p>Query costs, explained →</p></div><div class="spx-ghost spx-s"></div></div></div></div><div class="spx-rows"><div class="spx-row"><div><h4>Tool strip</h4><p>Inside tool pages beside the workspace — seen at the exact moment someone is solving the problem your product solves. Our highest-intent surface.</p><div class="spx-slots">2 units · daily rotation</div></div><div class="spx-price">$99 / 30 days<small>$249 / 90 days · save $48</small></div></div></div><h4 class="spx-h">Guides &amp; categories</h4><p class="spx-sub">Readers learning a workflow, and browsers exploring a whole category or suite.</p><div class="spx-frames"><div class="spx-frame"><div class="spx-bar"><span class="spx-dot"></span><span class="spx-dot"></span><span class="spx-dot"></span>&nbsp;stackpile.dev/blog/…</div><div class="spx-screen"><div class="spx-hero spx-hero-sm">How to reconcile GSTR-2B</div><div class="spx-ghost"></div><div class="spx-ghost spx-m"></div><div class="spx-ad"><span class="spx-tag">GUIDE / CATEGORY · SPONSORED</span><b>Northwind Analytics</b><p>Close your books faster →</p></div><div class="spx-ghost"></div><div class="spx-ghost spx-s"></div></div></div><div class="spx-frame spx-mobile"><div class="spx-bar"><span class="spx-dot"></span><span class="spx-dot"></span><span class="spx-dot"></span>&nbsp;phone</div><div class="spx-screen"><div class="spx-hero spx-hero-sm">GST Business Suite</div><div class="spx-tiles"><div class="spx-tile">GSTR-1 Summary<small>Pipeline</small></div><div class="spx-tile spx-ad-tile">Northwind<small>Sponsored</small></div></div><div class="spx-ghost spx-m"></div></div></div></div><div class="spx-rows"><div class="spx-row"><div><h4>Guide / category</h4><p>After the intro of tool guides and on category and suite pages — readers in learning mode, matched to the topic they came for. Both sponsors always show, no rotation.</p><div class="spx-slots">2 units · always shown</div></div><div class="spx-price">$59 / 30 days<small>$149 / 90 days · save $28</small></div></div></div><p class="spx-sub">Sample brand shown for illustration. Enquire with the form below — it pre-fills an email — or email <a href="mailto:hello@stackpile.dev?subject=Stackpile%20sponsorship">hello@stackpile.dev</a></p></div><h3>Availability &amp; booking</h3><p class="spx-sub">10 placements in total. Indicative availability, the next 14 days and the price for your term are in the form — pick a slot, term and start date, preview your card, then book online via Dodo hosted checkout. Booking holds your dates for 45 minutes while you pay; your sponsor goes live only after manual approval, and a rejected booking is refunded in full. Questions or checkout trouble: email hello@stackpile.dev.</p><div id="spBookRoot"><p>Loading the booking form… If it does not appear, email <a href="mailto:hello@stackpile.dev?subject=Stackpile%20sponsorship">hello@stackpile.dev</a> with the slot, term, start date, your brand, a one-line description, your link and logo.</p></div><h3>Policies</h3><ul><li><b>Manual approval.</b> Every booking is approved and set up by hand by the owner, usually within 2 business days — a placement never goes live automatically. If a paid booking is rejected or cannot run as agreed, it is refunded in full to the original payment method (see the <a href="/page/refunds" data-nav-page="refunds" class="lnk">Refund Policy</a>).</li><li><b>Content rules.</b> Placements must be truthful, lawful and yours to use: no misleading claims, illegal or harmful products, malware, deceptive landing pages, or imitating Stackpile. A placement that breaks the rules can be paused or removed.</li><li><b>Always labelled, never influential.</b> Every placement carries a visible &ldquo;Sponsored&rdquo; label and its outbound link uses rel=&quot;sponsored nofollow&quot; (<code>?ref=stackpile</code> appended so you can see your visits). Sponsorship buys visibility only — no ranking credit and no dofollow links — and never changes search, rankings or recommendations, comes with no user data, and adds no click tracking or third-party ad script.</li><li><b>Fixed term.</b> 30 or 90 days, one-time USD payment; any applicable tax is added at Dodo checkout and shown before you pay. No subscription, no auto-renewal, no silent extension — when the term ends the card comes down unless you book again. To cancel or change dates, brand, link or logo, email <a href="mailto:hello@stackpile.dev?subject=Stackpile%20sponsorship">hello@stackpile.dev</a></li><li><b>Payment &amp; privacy.</b> Dodo Payments is the processor and Merchant of Record on its hosted checkout and may add applicable taxes; Stackpile never sees card details. Booking details are stored only to run the placement, as explained in the <a href="/page/privacy" data-nav-page="privacy" class="lnk">Privacy page</a>.</li></ul><h3>Sponsor questions</h3><details class="sp-faq-item"><summary>What does the price include?</summary><p>The slot for 30 or 90 days at the price shown above, in USD. Book online via Dodo hosted checkout. Dodo Payments may convert to your local currency and add tax such as GST in India; the exact total is shown before you pay. Manual approval happens before your sponsor goes live, and a rejected booking is refunded in full.</p></details><details class="sp-faq-item"><summary>Who charges me and sends the invoice?</summary><p>Dodo Payments is the Merchant of Record: it takes payment on its hosted checkout and issues the invoice/receipt. Stackpile never sees your card details.</p></details>'},
about:{title:"About Stackpile",desc:"Stackpile is one free workspace of 1,000+ on-device tools and 60 one-click pipelines for work and life — documents, images, AI, data, business, career, money, study, health, design and more. Files are processed on your device and never uploaded, except in BYOK AI tools you connect with your own key.",body:'<p>Stackpile is a workspace of 1,000+ browser-based tools for data engineers, analysts, medical coders, developers and anyone who needs to process a file or a piece of text quickly and privately. There is no account and no paywall.</p><h3>Who makes it</h3><p>Stackpile is built and maintained by Sainath, a data engineer, and published alongside the Data Engineer Hub blog. The official site is stackpile.dev. Sites at other addresses that use the Stackpile name are not affiliated with it.</p><h3>How it is funded</h3><p>Using the tools costs nothing. The project is supported by optional purchases of the Data Engineer Kit (see <a href="/page/coffee" data-nav-page="coffee" class="lnk">Support page</a>) and by labelled sponsor slots, booked online via Dodo hosted checkout (see <a href="/page/sponsors" data-nav-page="sponsors" class="lnk">Sponsors</a>). Neither affects what a tool does or how tools are ranked.</p><h3>How it works</h3><p>The site is a static page. Most tools run in your browser tab, so your files and text stay on your device. The BYOK AI tools are the exception: they send your content from your browser directly to an AI provider you choose, using your own key, and they say so on the tool. A few tools download a library, engine or model the first time you use them, and the page loads fonts from Google Fonts. The <a href="/page/privacy" data-nav-page="privacy" class="lnk">Privacy page</a> lists exactly what leaves your device and when.</p><h3>Built on open source</h3><p>Office editing uses SheetJS Community Edition, Mammoth and PptxGenJS; PDF tools use pdf-lib and PDF.js; OCR uses Tesseract.js. Each is used under its own licence.</p><h3>Accuracy</h3><p>Tools are tested, but outputs are your responsibility to check, especially for money, medical codes, legal text and anything that goes to production. See the <a href="/page/terms" data-nav-page="terms" class="lnk">Terms</a>.</p><h3>Get in touch</h3><p><a href="/page/bug" data-nav-page="bug" class="lnk">Report a bug</a> · <a href="/page/feature" data-nav-page="feature" class="lnk">Request a tool or feature</a> · <a href="/page/contact" data-nav-page="contact" class="lnk">Contact</a> · <a href="/page/sponsors" data-nav-page="sponsors" class="lnk">Advertise</a></p>'},
bug:{title:"Report a bug",desc:"Report a bug in a Stackpile tool — what to include so it can be reproduced, and what happens next.",body:'<p>Something gave a wrong result, crashed or looked broken? Tell us — a tool you cannot trust is worse than no tool, and most fixes start with one clear report. Stackpile is maintained by one person, so the reports that get fixed fastest are the ones that can be reproduced without a round of questions.</p><p><a class="act" data-ctx-mail="bug" href="mailto:contact@stackpile.dev?subject=Stackpile%20bug%20report">Write a bug report</a></p><p>The button opens your email app with the tool you were last using, your browser and your screen size filled in so we can reproduce it. You can edit or delete any of it before sending.</p><h3>What to include</h3><ul><li><b>The tool</b> — its name or the page address, for example <code>stackpile.dev/tool/pdf-merge</code>.</li><li><b>What you did</b> — the input in shape if not in substance: file type and rough size, or the text pattern, plus any options you changed from the defaults.</li><li><b>What you expected</b> — the result you were counting on, and how you know it is right if you checked it another way.</li><li><b>What happened instead</b> — the wrong number, the error message word for word, the blank page, the mangled download. A screenshot helps for anything visual.</li><li><b>Where</b> — browser and device, if the pre-filled details are wrong or you are writing from somewhere else. Phone-only and browser-only bugs are real and common.</li></ul><h3>Before you write</h3><p>Two checks save everyone time. First, hard-refresh the page (Ctrl+F5, or pull to refresh on a phone): after an update, a stale cached file is the single most common cause of a tool behaving strangely. Second, try the tool&rsquo;s built-in sample — if the sample works and your input does not, say so, because that narrows the problem to the shape of your data. If you are not sure whether something is a bug or a misunderstanding, report it anyway and say that; the <a href="/blog" data-nav-page="blog">tool guides</a> may already answer it, and if they do not, the guide needs fixing too.</p><h3>Please leave out</h3><p>Real patient data, passwords, API keys, production secrets and anything confidential. Describe the shape of the data instead, for example &ldquo;a CSV with 5 columns and a blank header&rdquo; or &ldquo;a 40-page scanned PDF&rdquo;. Nothing you email is published, and your address is used only to reply.</p><h3>What happens next</h3><p>Your report is read by the person who builds the tools. There is no ticket system and no promised response time — Stackpile is a one-person project — but reproducible wrong-result reports go to the front of the queue, ahead of new features. If a fix needs more information, you will get a reply asking for it; if it is fixed, the fix ships in a normal site update. For anything that is not a bug, the <a href="/page/contact" data-nav-page="contact">Contact page</a> lists the other routes.</p>'},
feature:{title:"Request a tool or feature",desc:"Request a new Stackpile tool or feature — describe the job you need done in your browser.",body:'<p>Missing a converter, a calculator or an option? Describe the job you are trying to get done, not just the tool name. That helps decide whether it belongs in an existing tool, needs a new one, or is already hiding in the pile under a name you did not guess. A good share of requests turn out to be the third kind, and pointing you at the existing tool is the fastest possible fix.</p><p><a class="act" data-ctx-mail="feature" href="mailto:contact@stackpile.dev?subject=Stackpile%20tool%20or%20feature%20request">Write a request</a></p><h3>Useful details</h3><ul><li><b>The job, end to end.</b> What you start with (file type, rough size, where it comes from) and what you want at the end, ready to paste, download or send.</li><li><b>How often.</b> A job you do daily and a job you do once a year argue for different amounts of polish.</li><li><b>What you use today.</b> The site or app you are working around — especially if it uploads your files, caps your use or charges for the one feature you need. That is exactly the gap Stackpile exists to fill.</li><li><b>Constraints.</b> Whether it must work offline, on a phone, with very large files, or without the data ever leaving the device.</li><li><b>An example.</b> A small sample input and the output you would expect, with anything private replaced by invented values of the same shape.</li></ul><h3>What fits Stackpile</h3><p>Tools that run entirely in the browser, do one job completely, and need no account. If a request needs a server, a database of other people&rsquo;s data, or an API key, it probably cannot be built here — say so in the request anyway if the job matters, because sometimes a local version of the job is possible. Browse the <a href="/blog" data-nav-page="blog">tool guides</a> and the categories first: the pile holds over a thousand tools, and the neighbouring tool to the one you want often already exists. The <a href="/page/about" data-nav-page="about">About page</a> explains how the hub is built and funded.</p><h3>What happens next</h3><p>Requests are read by the maker. There is no promised response time and no public roadmap — a one-person project that promises dates stops shipping — but requests are the main source of new tools, and the common ones get built. If your request is really a bug in an existing tool, the <a href="/page/bug" data-nav-page="bug">bug report page</a> is the faster route; for sponsorship or anything else, see the <a href="/page/contact" data-nav-page="contact">Contact page</a>.</p>'},
terms:{title:"Terms of use",desc:"The terms for using Stackpile: free use, no warranty, not professional advice, acceptable use and how the terms can change.",body:'<p class="art-meta">Last updated 12 December 2026</p><p>These terms apply to your use of stackpile.dev (&ldquo;Stackpile&rdquo; or &ldquo;the site&rdquo;). By using the site you agree to them. If you do not agree, please do not use it.</p><h3>Using the tools</h3><p>Stackpile is free to use for personal and commercial work. No account is needed. You may link to the site and to individual tools.</p><h3>No warranty</h3><p>The site and its tools are provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without warranties of any kind, whether express or implied. That includes accuracy, fitness for a particular purpose, availability and non-infringement. Tools are tested, but they can still contain mistakes. You are responsible for checking a result before you rely on it, especially for money, medical codes, legal text and anything that goes to production.</p><h3>Not professional advice</h3><p>Calculators, medical coding references, legal and policy generators, and finance tools give general information only. They are not medical, legal, tax, financial or coding-compliance advice. Medical coding tools are a lookup aid, not a system of record. Never enter patient-identifiable information, passwords or production secrets into any tool.</p><h3>Limitation of liability</h3><p>To the extent the law allows, the maintainer of Stackpile is not liable for any indirect, incidental or consequential loss, or for loss of data, profit or business, arising from your use of the site or your inability to use it. Nothing in these terms limits liability that cannot be limited by law.</p><h3>Your content</h3><p>Your files and text stay yours. Tools process them in your browser, and Stackpile does not receive or store them, so these terms grant Stackpile no licence over your content. In a BYOK AI tool, the content you run is sent by your browser to the provider you chose under that provider&rsquo;s terms; Stackpile is not a party to that. You are responsible for having the right to process the files you open.</p><h3>Acceptable use</h3><p>Do not use the site to break the law, to attack or probe other systems, or to overload it with automated requests. Do not try to interfere with how the site works, and do not present the site or its tools as your own work or resell them as such.</p><h3>Intellectual property and open source</h3><p>The Stackpile name, design and original text belong to its maintainer. Bundled open-source libraries keep their own licences, listed on the <a href="/page/about" data-nav-page="about" class="lnk">About page</a> and in the vendor folder. Third-party product names and trademarks belong to their owners, and naming them is not an endorsement.</p><h3>Third-party services and links</h3><p>Some tools load a library, engine or model from a third party, BYOK AI tools call the AI provider you chose with your own key (your provider account and bill are yours), and the Directory links to other websites. Optional support is processed by PayPal or Buy Me a Coffee and the Data Engineer Kit is sold through Gumroad; those purchases and payments are between you and that provider. Those services are not controlled by Stackpile, their own terms and privacy policies apply, and Stackpile is not responsible for them.</p><h3>Sponsors</h3><p>Sponsor placements, if any are active, are labelled as sponsored and their outbound links use rel=&quot;sponsored nofollow&quot;. Sponsorship buys visibility only — no ranking credit and no dofollow links — and sponsors do not influence how tools are ranked or listed. Four fixed placements are offered at fixed one-time USD prices — Home strip $79 / 30 days or $199 / 90 days, Home tile $49 / $119, Tool strip $99 / $249, Guides &amp; categories card $59 / $149 — with no subscription or auto-renewal. Every booking is subject to manual owner approval; if a booking is not approved or cannot run, it is refunded in full. Book online via Dodo hosted checkout on the <a href="/page/sponsors" data-nav-page="sponsors" class="lnk">Sponsors page</a>.</p><h3>Who may use Stackpile</h3><p>You must be old enough to agree to these terms where you live; if you are under 18, use the site only with a parent or guardian&rsquo;s permission. Sponsor bookings and payments may only be made by someone legally able to enter a contract.</p><h3>BYOK AI tools and model lists</h3><p>Bring-your-own-key tools run on your account with the provider you choose (Gemini, OpenAI, Anthropic, OpenRouter, Groq, Mistral, DeepSeek, or Ollama on your own machine). Your key is stored only in your browser — session-only unless you tick Remember — and is sent directly to that provider when you run a tool, test the key, or fetch its model list. Stackpile never receives your key or content and is not responsible for provider charges, limits, model availability or output. You are responsible for your key&rsquo;s security and for complying with the provider&rsquo;s terms; revoke a key with the provider if you think it has leaked.</p><h3>P2P Share and Whiteboard</h3><p>Rooms connect browsers directly; Stackpile only introduces them and cannot see, store or recover what you share. Only share with people you trust, approve joins carefully, and do not use rooms for anything unlawful. A room can be closed or rate-limited to prevent abuse.</p><h3>Sponsor content rules</h3><p>Sponsor material must be truthful, lawful and yours to use; it must not be misleading, infringe anyone&rsquo;s rights, promote illegal or harmful products, imitate Stackpile, or link to malware, phishing or deceptive pages. The owner may reject, pause or remove any placement that breaks these rules or no longer fits the site; if a paid placement is removed through no fault of the sponsor, the unused part is refunded or replaced. Sponsors are responsible for their own landing pages, offers and claims.</p><h3>Payments, Dodo Payments and taxes</h3><p>Payment for sponsor bookings is taken on Dodo Payments&rsquo; hosted checkout. Dodo Payments acts as payment processor and Merchant of Record for those transactions: it handles card processing, receipts, applicable sales taxes/VAT/GST and payment disputes under its own terms, and the price shown may have tax added by Dodo where required. Stackpile never sees or stores card details. For questions or checkout trouble, email hello@stackpile.dev. Voluntary support (PayPal, Buy Me a Coffee) and the Data Engineer Kit (Gumroad) are handled by those providers as Merchant of Record or processor for their own transactions.</p><h3>Governing law</h3><p>These terms are governed by the laws of India. Courts in India have jurisdiction over disputes, without limiting any consumer rights you have where you live. If any part of these terms is unenforceable, the rest still applies. These terms, with the Privacy, Cookie and Refund policies, are the whole agreement for using Stackpile.</p><h3>Availability and changes</h3><p>Tools may be changed, moved or removed at any time, and the site may be unavailable from time to time. These terms may be updated, and the &ldquo;last updated&rdquo; date above changes when they are. Using the site after a change means you accept the updated terms. Questions go through the <a href="/page/contact" data-nav-page="contact" class="lnk">Contact page</a>.</p>'},
cookies:{title:"Cookie Policy",desc:"Stackpile sets no cookies. What your browser stores instead — including BYOK API keys — what third parties may set, and how to clear it.",body:'<p class="art-meta">Last updated 12 December 2026</p><p>Stackpile sets no cookies. There is no cookie banner because there is nothing to consent to: no tracking cookies, no analytics cookies and no advertising cookies.</p><h3>What your browser stores instead</h3><p>To remember your place, Stackpile keeps a small amount of data in your browser using localStorage and IndexedDB. It stays on your device and is never sent to a Stackpile server, because there is no server that receives it.</p><ul><li>Recently opened tools, most-used counts and your theme choice.</li><li>Whether the sidebar is expanded, whether you dismissed a notice, and when the occasional support reminder was last shown.</li><li>The optional recent-files shelf. It is off until you turn it on in Settings, and it stores only file names, sizes and small thumbnails, never the files themselves.</li><li>Crash-recovery drafts. Some studios autosave work in progress to IndexedDB so a refresh does not lose it.</li><li>The offline app cache. After your first visit your browser stores the Stackpile app shell (about 5 MB) plus tool, engine and model files you have actually used, so the installed app opens and runs without a connection. It contains Stackpile&rsquo;s code and downloads, never your files or inputs. Clear offline downloads or Clear data in Settings removes it.</li><li>BYOK AI settings and keys. Your chosen provider and model are remembered in local storage. Your API key is kept in session storage by default and is gone when the tab session ends; it moves to local storage only if you explicitly tick &ldquo;Remember&rdquo;. Keys are never sent to Stackpile — only to the provider you chose, when you run a BYOK tool or test the key.</li></ul><p>Favourites, settings and your interface language are remembered in this browser so they survive a reload; on a shared device, Clear data in Settings removes them.</p><h3>AI model lists</h3><p>Model names fetched from your AI provider in AI Settings are cached in local storage so every BYOK tool can offer the full list. The cache holds model identifiers and labels only — never your key or content — and Clear data removes it.</p><h3>Third parties</h3><p>Sponsor checkout happens on Dodo Payments&rsquo; hosted pages, which may set their own cookies for payment and fraud prevention under Dodo&rsquo;s policy; Stackpile sets none for checkout.</p><p>The page loads its fonts from Google Fonts, and some tools download a library, engine or model from a public CDN the first time you use them. Those providers may set their own cookies under their own policies; Stackpile does not control them. BYOK AI tools call your chosen provider&rsquo;s API directly from your browser, carrying your content and key under that provider&rsquo;s terms; Stackpile sets no cookie for this and never sees either.</p><p> Following a link out — to the blog, to Gumroad, to PayPal, to Buy Me a Coffee or to a tool&rsquo;s official site — takes you to that provider&rsquo;s own cookie rules.</p><h3>Clearing it</h3><p>Remove a single API key in <a href="/tool/ai-settings" data-open-tool="ai-settings">AI Settings</a>, or remove everything Stackpile stored — including remembered API keys — with Clear data in Settings, or by clearing site data for stackpile.dev in your browser settings. The site keeps working afterwards; it simply forgets your preferences, recent tools and keys. See the <a href="/page/privacy" data-nav-page="privacy" class="lnk">Privacy page</a> for the full picture.</p>'},
refunds:{title:"Refund Policy",desc:"Stackpile tools are free, so there is nothing to refund here. How refunds work for the Data Engineer Kit and for sponsorships.",body:'<p class="art-meta">Last updated 12 December 2026</p><p>Every tool on Stackpile is free to use, with no purchase or subscription for tool access. Sponsor bookings are paid online via Dodo hosted checkout and are covered below.</p><h3>The Data Engineer Kit</h3><p>The Data Engineer Kit is sold through Gumroad on a pay-what-you-want basis, starting at $20. Stackpile does not process that payment and never sees your payment details. Refunds for the kit follow Gumroad&rsquo;s own refund policy — request one through Gumroad, or email <a href="mailto:hello@stackpile.dev">hello@stackpile.dev</a> and you will be pointed to the right place.</p><h3>Voluntary support</h3><p>Support sent through PayPal or Buy Me a Coffee is a voluntary thank-you, not a purchase: it does not unlock anything, and every tool stays free either way. Stackpile does not process those payments and never sees your payment details. If you sent support by mistake, ask for a refund through the provider you used — PayPal or Buy Me a Coffee — or email <a href="mailto:hello@stackpile.dev">hello@stackpile.dev</a> and you will be pointed to the right place.</p><h3>Sponsorships</h3><p>Sponsor placements are fixed-price, one-time USD bookings (Home strip $79 / 30 days or $199 / 90 days, Home tile $49 / $119, Tool strip $99 / $249, Guides &amp; categories card $59 / $149; no subscription or auto-renewal), booked online via Dodo hosted checkout. If a booking is not approved, or a placement did not run as agreed, it is refunded in full — email <a href="mailto:contact@stackpile.dev">contact@stackpile.dev</a> and it will be sorted out, including a replacement slot where one is preferred.</p><h3>How sponsor refunds are paid</h3><p>For bookings paid through Dodo Payments, approved sponsor refunds are returned through Dodo to the original payment method; how long the money takes to appear depends on your bank or card issuer. Taxes collected by Dodo as Merchant of Record are adjusted by Dodo with the refund. If a placement ran partly and then could not continue through no fault of the sponsor, the unused part is refunded or replaced with an equivalent slot, whichever the sponsor prefers. A placement removed for breaking the sponsor content rules is not refunded for time already run. Chargebacks should be a last resort — email <a href="mailto:contact@stackpile.dev">contact@stackpile.dev</a> first and it will be sorted out.</p><h3>Questions</h3><p>Anything else about payments goes through the <a href="/page/contact" data-nav-page="contact" class="lnk">Contact page</a>.</p>'},
pipelines:{title:"1-Click Pipelines",desc:"All 60 Stackpile 1-click pipelines in one place: scanned PDF to CSV, merge-compress-redact-protect, invoice to CSV and SQL, image to PDF, résumé JD match, CSV report — plus guides.",body:'<div id="sppPageCards"></div><section class="spp-de-chains"><h2>Data engineering click pipelines</h2><p>The 60 pipelines above are file chains. DE Studio adds 15 text and artifact chains for data engineers, running in the Click pipelines tab of DE Studio on any of the 105 data-engineering tools: paste DDL, SQL, a CSV header or plain English, edit every step output before it feeds the next, then run all and download the pack. Nothing is uploaded. Prefer your agent to run it? <a href="/skills">60 DE agent skills</a> cover the same ground as installable SKILL.md workflows.</p><ul><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Table onboarding</strong></a> — DDL or CSV in — data contract, dbt model, dbt tests, Soda checks and docs out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>New dbt model</strong></a> — Prompt or SQL in — dbt model, schema tests, Soda checks and CI workflow out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Pipeline from scratch</strong></a> — Plain English in — Airflow DAG, dbt model, Soda checks and README out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Migration to dbt</strong></a> — Stored-procedure SQL or description in — dbt model, reconciliation checks and Soda checks out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Incident checks</strong></a> — Table + SLA in plain English — freshness verdict, Soda checks and alert SQL out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Warehouse cost review</strong></a> — Usage figures in — Snowflake credit cost, auto-suspend savings, BigQuery compare and per-run cost out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Airflow pipeline setup</strong></a> — Connection + schedule in — connection URI (masked), data interval, retry/timeout budget and SLA deadline out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>SQL quality review</strong></a> — SQL in — anti-pattern lint, query explanation, naming lint and referential-integrity checks out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Access &amp; security review</strong></a> — Access matrix CSV in — access audit, network policy and retention purge SQL out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Cloud cost comparison</strong></a> — Usage figures in — Azure Fabric, Databricks, Redshift, Snowflake Cortex AI, BI dashboard and egress costs side by side.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Ingestion &amp; storage cost</strong></a> — Volumes in — ingestion tool, Snowpipe, S3 storage, lifecycle savings and Snowflake time-travel costs out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>SQL authoring</strong></a> — Sectioned paste in — CASE WHEN, IN list, join preview, date spine and date-format conversion out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Data quality &amp; observability</strong></a> — Sectioned paste in — anomaly thresholds, CSV format detection, checksum verification, grok log pattern and OpenLineage event out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Dev utilities</strong></a> — Sectioned paste in — cURL to Python, NDJSON conversion, pandas dtypes to DDL, DAG layers, Kubernetes pod sizing and Spark skew estimate out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>dbt platform</strong></a> — Macro template + platform figures in — rendered Jinja, dbt CI workflow and dbt Cloud cost out.</li></ul><p><a class="spp-btn" href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Open DE Studio on the dbt Model Generator</strong></a> <a href="/page/suite-data-engineering" data-nav-page="suite-data-engineering">Data Engineering Suite</a></p></section><details style="margin:22px 0 8px"><summary style="font-size:1.15rem;font-weight:900;cursor:pointer">Pipeline guides</summary><ul><li><a href="/blog/pipeline-scanned-pdf-ocr-tables-csv">Scanned PDF → OCR → Tables → CSV — guide</a></li><li><a href="/blog/pipeline-camera-scan-ocr-searchable-pdf">Camera Scan → Edges → OCR → Searchable PDF — guide</a></li><li><a href="/blog/pipeline-merge-compress-redact-protect-pdf">Merge → Compress → Redact → Protect — guide</a></li><li><a href="/blog/pipeline-invoice-extract-csv-sql">Invoice → AI Extract → CSV → SQL — guide</a></li><li><a href="/blog/pipeline-image-compress-convert-pdf">Image → Compress → Convert → PDF — guide</a></li><li><a href="/blog/pipeline-resume-ats-jd-match-cover-letter">Résumé → ATS → JD match → Tailor → Cover letter — guide</a></li><li><a href="/blog/pipeline-csv-clean-chart-pdf-report">CSV → Clean → Chart → PDF report — guide</a></li><li><a href="/blog/pipeline-photos-pdf-album">Photos to a PDF album in one tap</a></li><li><a href="/blog/pipeline-pdf-pages-images-zip">PDF pages to images, zipped, in one tap</a></li><li><a href="/blog/pipeline-batch-images-resize-zip">Batch-resize images and download one ZIP</a></li><li><a href="/blog/pipeline-sign-flatten-protect-pdf">Sign, flatten and password-protect a PDF in one chain</a></li><li><a href="/blog/pipeline-split-pdf-bookmarks-zip">Split a PDF by its bookmarks into a ZIP of sections</a></li><li><a href="/blog/pipeline-passport-photo-print-sheet">Passport photo to an A4 print sheet</a></li><li><a href="/blog/pipeline-product-photo-bg-marketplace-sizes-zip">Product Photo to Marketplace Sizes in One Tap (Plain Background Removed, ZIP Out)</a></li><li><a href="/blog/pipeline-logo-favicon-og-brand-kit-zip">Logo to Favicon, OG Image and Brand Kit ZIP in One Tap</a></li><li><a href="/blog/pipeline-excel-clean-chart-pdf-report">Excel to Clean Chart and PDF Report in One Tap</a></li><li><a href="/blog/pipeline-merge-excel-csv-dedupe-summary">Merge Excel and CSV Files, Dedupe, and Get a Summary in One Tap</a></li><li><a href="/blog/pipeline-receipts-expense-report-xlsx">Receipts to Expense Report XLSX in One Tap</a></li><li><a href="/blog/pipeline-gst-invoices-gstr1-summary-checklist">GST Invoices to GSTR-1 Summary and Filing Checklist in One Tap</a></li><li><a href="/blog/pipeline-json-schema-mock-data-ddl">1-Click Pipeline: JSON to schema, mock data and SQL DDL</a></li><li><a href="/blog/pipeline-csv-dq-profile-parquet-sql">1-Click Pipeline: CSV data-quality profile, typed export and SQL</a></li><li><a href="/blog/pipeline-sql-to-dbt-model-tests">1-Click Pipeline: turn a SQL query into a dbt model with tests</a></li><li><a href="/blog/pipeline-notes-pdf-docx-slides">1-Click Pipeline: notes to PDF, Word document and slides</a></li><li><a href="/blog/pipeline-lecture-notes-flashcards-quiz">1-Click Pipeline: lecture notes to flashcards and a quiz</a></li><li><a href="/blog/pipeline-audio-transcribe-srt-subtitles">1-Click Pipeline: audio to transcript and SRT subtitles</a></li><li><a href="/blog/pipeline-csv-snowflake-load-pack-sodacl-dbt">CSV or Excel to a Snowflake load pack with SodaCL checks and a dbt source</a></li><li><a href="/blog/pipeline-sql-format-lineage-dbt-model-tests">SQL to formatted lineage, dbt model, schema and tests</a></li><li><a href="/blog/pipeline-dbt-manifest-lineage-impact-report">dbt manifest.json to lineage and a blast-radius impact report</a></li><li><a href="/blog/pipeline-snowflake-account-usage-cost-savings-report">Snowflake ACCOUNT_USAGE export to a cost and savings report</a></li><li><a href="/blog/pipeline-medallion-bronze-silver-gold-dbt-soda">source DDL or CSV header to a bronze/silver/gold medallion pack</a></li><li><a href="/blog/pipeline-airflow-dag-validate-schedule-hardening">Airflow DAG validation, schedule explanation and a hardening pack</a></li></ul></details>'},
install:{title:"Install Stackpile",desc:"Install Stackpile as an app on Android, iPhone, iPad or desktop — clear steps for Chrome, Safari and Edge, plus what works offline.",body:'<p>Stackpile installs like an app — no app store, no account, nothing to pay. You get a home-screen icon (the stacked-layers Stackpile mark), full-screen opening, shortcuts to Compress PDF, Merge PDF, QR Code and P2P Share, and offline use after your first online visit. Pick your device below.</p><div id=\"installGuideAction\"><p><b>Install on this device:</b> on Android or desktop Chrome/Edge use the Install prompt or browser menu; on iPhone/iPad tap Share, then Add to Home Screen — Apple does not allow websites to show an install prompt there. Full steps for each device are below.</p></div><h3>Android (Chrome)</h3><ol><li>Open <b>stackpile.dev</b> in Chrome and use any tool once, so the offline shell is stored.</li><li>Tap the <b>Install</b> prompt if it appears — or tap the <b>⋮ three-dot menu</b> (top right).</li><li>Tap <b>Install app</b> (on some phones: <b>Add to Home screen</b>).</li><li>Confirm <b>Install</b>. The Stackpile icon appears on your home screen and in your app drawer.</li></ol><h3>iPhone &amp; iPad (Safari)</h3><ol><li>Open <b>stackpile.dev</b> in <b>Safari</b> (Chrome on iOS works too, via its Share menu). Apple does not allow websites to show an install prompt on iPhone/iPad, so there is no Install button — the Share menu is the way.</li><li>Tap the <b>Share</b> icon — the square with an arrow pointing up, at the bottom of the screen (top right on iPad).</li><li>Scroll down in the share sheet and tap <b>Add to Home Screen</b> (the icon is a square with a <b>+</b>).</li><li>Tap <b>Add</b> (top right). The Stackpile icon is now on your home screen and opens full-screen, without Safari bars.</li></ol><h3>Desktop (Chrome / Edge)</h3><ol><li>Open <b>stackpile.dev</b> in Chrome or Edge.</li><li>Click the <b>install icon</b> at the right end of the address bar (a monitor with a down arrow), or open the <b>⋮ / … menu → Save and share / Apps → Install Stackpile</b>.</li><li>Click <b>Install</b>. Stackpile opens in its own window and gets a desktop / Start-menu / Dock shortcut.</li></ol><h3>What works offline</h3><ul><li>After one online visit the app shell (about 5 MB) is stored on your device: home, categories, search, guides and tool pages open with no connection.</li><li>Tools you have used once keep working offline. A tool, engine or language/AI model you have never opened still needs one online download first — the tool says so before downloading.</li><li>Your files never upload: installed or not, tools run on your device. BYOK AI tools are the named exception — they send content to the provider you chose, only when you press Run.</li></ul><h3>FAQ</h3><p><b>Is it free? Does it need an account?</b> Free, no account, no app-store download. Installing just adds the icon and offline storage.</p><p><b>I do not see an Install option.</b> On iPhone/iPad there never is one — Apple does not allow install prompts there; use Share → Add to Home Screen. On Android/desktop, use the site once first, then check the browser menu; if you dismissed the prompt earlier, the menu option still works. Already installed? The option disappears — check your home screen.</p><p><b>How do updates work?</b> Automatically: when you open Stackpile online, a new version downloads in the background and an update notice appears. Nothing to reinstall.</p><p><b>How do I remove it?</b> Long-press the icon → Remove / Uninstall, like any app. To clear offline downloads only, use Settings → Offline &amp; install → Clear offline downloads.</p><p>Longer read: <a href=\"/blog/stackpile-offline-install-guide\">Stackpile offline: install the app, keep working without a connection</a>.</p>'},
"suite-data-engineering":{title:"Data Engineering Suite",desc:"Snowflake, dbt, SodaCL and Airflow workflows in one place: load packs, lineage impact, cost reports, medallion packs and DQ checks, free on-device.",body:'<p class="art-meta">Stackpile Suite · Free · On-device · No account</p><p>For data engineers who live in Snowflake, dbt, SQL and Airflow. The Data Engineering Suite packages Stackpile pipelines, generators and guides into the jobs you actually repeat: onboard a source, prove impact before a change, cut warehouse cost, and ship checks with the model. Your manifests, usage exports and SQL never leave this device.</p><div class="spp-stats"><span>105 DE tools</span><span>15 click pipelines</span><span>49 scenarios</span><span>43 examples</span><span>Files stay on this device</span><span>No sign-up</span></div><h2>Start with a workflow</h2><ol><li><strong>Onboard a source:</strong> CSV or Excel to profile, SodaCL checks, clean data, Snowflake DDL and COPY, dbt source.</li><li><strong>Change safely:</strong> SQL or dbt manifest to lineage and a blast-radius impact report before you merge.</li><li><strong>Cut cost:</strong> ACCOUNT_USAGE export to idle and savings report, then size the warehouse properly.</li></ol><h2>1-click pipelines in this suite</h2><p>Tap Run and the whole chain carries your file through every step.</p><div data-suite-pipelines="de"></div><h2>DE Studio: prompt to code, click pipelines, audit, migrate</h2><p>Every data-engineering tool carries DE Studio, a collapsed panel under the tool. Prompt to code turns plain English into a dbt model, schema.yml tests, Soda checks, an Airflow DAG, Snowflake SQL and PySpark, with assumptions and TODO placeholders listed and the whole dbt project downloadable as a zip. The Click pipelines tab runs 15 end-to-end chains over the tools themselves, each step editable before it feeds the next. Audit scores a pasted dbt project or manifest.json and previews fixes; Migrate turns stored-procedure SQL into a dbt model with reconciliation checks. 49 worked scenarios and 43 try-it examples load a real case in one tap. Deterministic mode runs on this device; optional AI uses your own key, previews the exact prompt, and sends only on your click.</p><p><a class="spp-btn" href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Open DE Studio on the dbt Model Generator</strong></a></p><h3>The 15 click pipelines</h3><ul><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Table onboarding</strong></a> — DDL or CSV in — data contract, dbt model, dbt tests, Soda checks and docs out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>New dbt model</strong></a> — Prompt or SQL in — dbt model, schema tests, Soda checks and CI workflow out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Pipeline from scratch</strong></a> — Plain English in — Airflow DAG, dbt model, Soda checks and README out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Migration to dbt</strong></a> — Stored-procedure SQL or description in — dbt model, reconciliation checks and Soda checks out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Incident checks</strong></a> — Table + SLA in plain English — freshness verdict, Soda checks and alert SQL out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Warehouse cost review</strong></a> — Usage figures in — Snowflake credit cost, auto-suspend savings, BigQuery compare and per-run cost out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Airflow pipeline setup</strong></a> — Connection + schedule in — connection URI (masked), data interval, retry/timeout budget and SLA deadline out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>SQL quality review</strong></a> — SQL in — anti-pattern lint, query explanation, naming lint and referential-integrity checks out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Access &amp; security review</strong></a> — Access matrix CSV in — access audit, network policy and retention purge SQL out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Cloud cost comparison</strong></a> — Usage figures in — Azure Fabric, Databricks, Redshift, Snowflake Cortex AI, BI dashboard and egress costs side by side.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Ingestion &amp; storage cost</strong></a> — Volumes in — ingestion tool, Snowpipe, S3 storage, lifecycle savings and Snowflake time-travel costs out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>SQL authoring</strong></a> — Sectioned paste in — CASE WHEN, IN list, join preview, date spine and date-format conversion out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Data quality &amp; observability</strong></a> — Sectioned paste in — anomaly thresholds, CSV format detection, checksum verification, grok log pattern and OpenLineage event out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>Dev utilities</strong></a> — Sectioned paste in — cURL to Python, NDJSON conversion, pandas dtypes to DDL, DAG layers, Kubernetes pod sizing and Spark skew estimate out.</li><li><a href="/tool/dbt-model" data-open-tool="dbt-model"><strong>dbt platform</strong></a> — Macro template + platform figures in — rendered Jinja, dbt CI workflow and dbt Cloud cost out.</li></ul><h2>Curated tools</h2><ul><li><a href="/tool/snowflake-cost" data-open-tool="snowflake-cost">Snowflake Cost Calculator</a></li><li><a href="/tool/dbt-manifest-lineage" data-open-tool="dbt-manifest-lineage">dbt Manifest Lineage</a></li><li><a href="/tool/sql-lineage" data-open-tool="sql-lineage">Lineage Diagrammer (SQL and dbt)</a></li><li><a href="/tool/soda-gen" data-open-tool="soda-gen">SodaCL Checks Generator</a></li><li><a href="/tool/dq-rule-gen" data-open-tool="dq-rule-gen">Data Quality Rule Generator</a></li><li><a href="/tool/airflow-validator" data-open-tool="airflow-validator">Airflow DAG Validator</a></li><li><a href="/tool/copy-into" data-open-tool="copy-into">Snowflake COPY INTO Generator</a></li><li><a href="/tool/snowflake-rbac" data-open-tool="snowflake-rbac">Snowflake RBAC Grants Generator</a></li><li><a href="/tool/csv-profile" data-open-tool="csv-profile">CSV Profiler</a></li><li><a href="/tool/schema-converter" data-open-tool="schema-converter">Schema Converter</a></li><li><a href="/tool/sql-anti-pattern-linter" data-open-tool="sql-anti-pattern-linter">SQL Anti-Pattern Linter</a></li><li><a href="/tool/sql-query-explainer" data-open-tool="sql-query-explainer">SQL Query Explainer</a></li><li><a href="/tool/dbt-jinja-macro-playground" data-open-tool="dbt-jinja-macro-playground">dbt Jinja Macro Playground</a></li><li><a href="/tool/airflow-retry-timeout" data-open-tool="airflow-retry-timeout">Airflow Retry and Timeout Calculator</a></li><li><a href="/tool/pipeline-sla-freshness-deadline" data-open-tool="pipeline-sla-freshness-deadline">Pipeline SLA Freshness Deadline Calculator</a></li><li><a href="/tool/snowflake-auto-suspend" data-open-tool="snowflake-auto-suspend">Warehouse Auto-Suspend Savings Calculator</a></li><li><a href="/tool/access-matrix-auditor" data-open-tool="access-matrix-auditor">Access Matrix Auditor</a></li><li><a href="/tool/naming-convention-linter" data-open-tool="naming-convention-linter">Naming Convention Linter</a></li></ul><p>More from the 105-tool bench: <a href="/data-engineering">all data-engineering tools</a>, and the 15 DE Studio chains are also listed on the <a href="/page/pipelines" data-nav-page="pipelines">1-Click Pipelines page</a>.</p><h2>Data engineering skills</h2><p>Prefer your agent to run the workflow? <a href="/skills">60 free data-engineering agent skills</a> for Snowflake, dbt, Airflow, SQL, Spark, Kafka and AWS — copy a SKILL.md into Muse, or install from GitHub. Distinct from the <a href="/agent-skills" data-nav-cat="Agent Skills">Agent Skills category</a> of in-browser skill tools.</p>1-Click Pipelines page</a>.</p><h2>Templates and checklists</h2><p>Download a starter file, fill it in, then run the matching pipeline. Templates are generated in your browser.</p><p><button type="button" class="spp-run" data-suite-template="de-source-onboarding">Source onboarding checklist (.md)</button> <button type="button" class="spp-run" data-suite-template="de-dq-starter">DQ checks starter (.yml)</button> </p><h2>Guides</h2><ul><li><a href="/blog/pipeline-csv-snowflake-load-pack-sodacl-dbt">CSV to Snowflake load pack with SodaCL and dbt</a></li><li><a href="/blog/pipeline-dbt-manifest-lineage-impact-report">dbt manifest lineage and impact report</a></li><li><a href="/blog/pipeline-snowflake-account-usage-cost-savings-report">Snowflake cost and savings report</a></li><li><a href="/blog/suite-data-engineering-guide">Data Engineering Suite guide</a></li></ul><h2>Limits, honestly</h2><ul><li>Static analysis only: lineage and DAG checks read code and manifests, they do not connect to Snowflake, dbt Cloud or Airflow.</li><li>Generated DDL, checks and grants are drafts. Review names, types and privileges before running them anywhere.</li><li>Snowflake prices change. Verify rates against the current consumption table before budgeting.</li></ul><section class="spp-cta"><h2>Reach this audience</h2><p>Sponsors reach working data engineers at the moment they onboard sources, review lineage or cut Snowflake cost. Suite sponsorship is labelled, never influences tool rankings, and booking is manual-approved. Prices are on the Advertise page; book online via Dodo hosted checkout, with manual approval before going live.</p><p><a class="spp-btn" href="/page/sponsors" data-nav-page="sponsors">See sponsor slots</a> <a href="/page/suites" data-nav-page="suites">All Stackpile Suites</a></p></section><h2>Questions</h2><details><summary>Are my manifest and usage files uploaded?</summary><p>No. Pipelines and tools in this suite run in your browser. Nothing is sent to Stackpile.</p></details><details><summary>Does this replace dbt or Soda?</summary><p>No. It generates and checks the artefacts around them: sources, tests, checks, lineage and reports you review and commit yourself.</p></details>'},
"suite-gst-business":{title:"GST Business Suite",desc:"GST invoice, GSTR-1 summary, receipts, expenses and bank-statement workflows for Indian small businesses, free and on-device.",body:'<p class="art-meta">Stackpile Suite · Free · On-device · No account</p><p>For Indian founders, freelancers, shops and CA teams. The GST Business Suite joins invoicing, filing prep, receipts, expenses and bank statements into one monthly rhythm, without uploading books to another dashboard. Figures stay on this device; you verify and file on the portal yourself.</p><div class="spp-stats"><span>Curated workflows</span><span>Files stay on this device</span><span>No sign-up</span></div><h2>Start with a workflow</h2><ol><li><strong>Bill correctly:</strong> GST invoice with place-of-supply split, then a clean copy for the customer and your books.</li><li><strong>Close the month:</strong> invoice sheet to B2B, B2C and rate-wise GSTR-1 summary with duplicate and GSTIN flags.</li><li><strong>See the cash:</strong> receipts and bank statement CSV to categorised spend and expense reports.</li></ol><h2>1-click pipelines in this suite</h2><p>Tap Run and the whole chain carries your file through every step.</p><div data-suite-pipelines="gst"></div><h2>Curated tools</h2><ul><li><a href="/tool/gst-invoice" data-open-tool="gst-invoice">GST Invoice Generator</a></li><li><a href="/tool/gst-filing" data-open-tool="gst-filing">GST Filing Prep (GSTR-1 Summary)</a></li><li><a href="/tool/gst-calc" data-open-tool="gst-calc">GST Calculator</a></li><li><a href="/tool/invoice-gen" data-open-tool="invoice-gen">Invoice Generator</a></li><li><a href="/tool/proforma-invoice" data-open-tool="proforma-invoice">Proforma Invoice Generator</a></li><li><a href="/tool/purchase-order" data-open-tool="purchase-order">Purchase Order Generator</a></li><li><a href="/tool/pos-bill" data-open-tool="pos-bill">POS Bill Generator</a></li><li><a href="/tool/expense-report" data-open-tool="expense-report">Expense Report Builder</a></li><li><a href="/tool/doc-data-extractor" data-open-tool="doc-data-extractor">Invoice and Receipt Data Extractor</a></li><li><a href="/tool/receipt-gen" data-open-tool="receipt-gen">Receipt Generator</a></li></ul><h2>Templates and checklists</h2><p>Download a starter file, fill it in, then run the matching pipeline. Templates are generated in your browser.</p><p><button type="button" class="spp-run" data-suite-template="gst-invoice-register">Invoice register template (.csv)</button> <button type="button" class="spp-run" data-suite-template="gst-month-close">Month-close checklist (.md)</button> </p><h2>Guides</h2><ul><li><a href="/blog/pipeline-gst-invoices-gstr1-summary-checklist">GST invoices to GSTR-1 summary and checklist</a></li><li><a href="/blog/pipeline-receipts-expense-report-xlsx">Receipts to expense report</a></li><li><a href="/blog/pipeline-bank-statement-categorise-spend-report">Bank statement to spend report</a></li><li><a href="/blog/suite-gst-business-guide">GST Business Suite guide</a></li></ul><h2>Limits, honestly</h2><ul><li>Summary and checklist only: this suite does not generate the GSTR-1 JSON upload file and does not file anything for you.</li><li>GST rates, slabs and rules change. Verify the rate and place of supply for your supply before invoicing or filing.</li><li>Bank categorisation is rule-based on narration text. Review uncategorised and large rows yourself.</li></ul><section class="spp-cta"><h2>Reach this audience</h2><p>Sponsors reach Indian small-business owners and finance operators during invoicing and month-close, a high-intent moment. Suite sponsorship is labelled, never influences rankings, and booking is manual-approved. Prices are on the Advertise page; book online via Dodo hosted checkout, with manual approval before going live.</p><p><a class="spp-btn" href="/page/sponsors" data-nav-page="sponsors">See sponsor slots</a> <a href="/page/suites" data-nav-page="suites">All Stackpile Suites</a></p></section><h2>Questions</h2><details><summary>Is my invoice or bank data uploaded?</summary><p>No. Everything runs in your browser on this device, with no account.</p></details><details><summary>Can I file GSTR-1 from here?</summary><p>No. You get a checked summary and checklist to enter and verify on the GST portal.</p></details>'},
"suite-it-incident":{title:"IT Incident Suite",desc:"HAR redaction, log triage, incident postmortems, env diffs, OpenAPI breaking changes and SBOM risk in one on-device suite.",body:'<p class="art-meta">Stackpile Suite · Free · On-device · No account</p><p>For support, SRE, QA and platform teams who get handed a HAR file, a log dump or a broken deploy. The IT Incident Suite turns raw evidence into a vendor ticket, a timeline and a blameless postmortem, with secrets masked before anything is shared. Evidence stays on this device.</p><div class="spp-stats"><span>Curated workflows</span><span>Files stay on this device</span><span>No sign-up</span></div><h2>Start with a workflow</h2><ol><li><strong>Prove the slow API:</strong> HAR to redacted evidence, slowest endpoints ranked, vendor-ready ticket drafted.</li><li><strong>Run the incident:</strong> logs to grouped errors, timeline, actions and a postmortem people will actually read.</li><li><strong>Prevent the repeat:</strong> env diff, OpenAPI breaking changes, dependency and SBOM risk before the next deploy.</li></ol><h2>1-click pipelines in this suite</h2><p>Tap Run and the whole chain carries your file through every step.</p><div data-suite-pipelines="it"></div><h2>Curated tools</h2><ul><li><a href="/tool/har-analyser" data-open-tool="har-analyser">HAR Analyser and Redactor</a></li><li><a href="/tool/log-triage-studio" data-open-tool="log-triage-studio">Log Triage Studio</a></li><li><a href="/tool/incident-postmortem" data-open-tool="incident-postmortem">Incident Timeline and Postmortem</a></li><li><a href="/tool/ticket-bug-builder" data-open-tool="ticket-bug-builder">Ticket and Bug Report Builder</a></li><li><a href="/tool/env-config-diff" data-open-tool="env-config-diff">Env and Config Diff with Masking</a></li><li><a href="/tool/openapi-breaking-diff" data-open-tool="openapi-breaking-diff">OpenAPI Breaking Changes Diff</a></li><li><a href="/tool/dependency-sbom-risk" data-open-tool="dependency-sbom-risk">Dependency and SBOM Risk</a></li><li><a href="/tool/ci-failure-analyser" data-open-tool="ci-failure-analyser">CI Failure Log Analyser</a></li><li><a href="/tool/security-headers-grader" data-open-tool="security-headers-grader">Security Headers Grader</a></li><li><a href="/tool/cloud-cost-bill-analyser" data-open-tool="cloud-cost-bill-analyser">Cloud Cost and Bill Analyser</a></li></ul><h2>Templates and checklists</h2><p>Download a starter file, fill it in, then run the matching pipeline. Templates are generated in your browser.</p><p><button type="button" class="spp-run" data-suite-template="it-incident-timeline">Incident timeline template (.md)</button> <button type="button" class="spp-run" data-suite-template="it-postmortem">Blameless postmortem template (.md)</button> </p><h2>Guides</h2><ul><li><a href="/blog/pipeline-it-har-redact-ticket">HAR to redacted vendor ticket</a></li><li><a href="/blog/pipeline-it-logs-incident-postmortem">Logs to incident postmortem</a></li><li><a href="/blog/pipeline-it-env-diff-deploy">Env diff to deploy checklist</a></li><li><a href="/blog/suite-it-incident-guide">IT Incident Suite guide</a></li></ul><h2>Limits, honestly</h2><ul><li>Redaction masks known secret patterns. Always eyeball the output before sharing, because unusual token formats can survive any pattern list.</li><li>SBOM output flags pinning and licence risk only. It makes no vulnerability-database claim.</li><li>Postmortems are drafts from your evidence. Owners, times and root cause still need human confirmation.</li></ul><section class="spp-cta"><h2>Reach this audience</h2><p>Sponsors reach IT, support and platform practitioners while they debug production evidence. Suite sponsorship is labelled, never influences rankings, and booking is manual-approved. Prices are on the Advertise page; book online via Dodo hosted checkout, with manual approval before going live.</p><p><a class="spp-btn" href="/page/sponsors" data-nav-page="sponsors">See sponsor slots</a> <a href="/page/suites" data-nav-page="suites">All Stackpile Suites</a></p></section><h2>Questions</h2><details><summary>Are HAR files and logs uploaded?</summary><p>No. Analysis and redaction run in your browser. Share only the redacted output you have reviewed.</p></details><details><summary>Does the SBOM check vulnerabilities?</summary><p>No. It lists components and flags pinning and licence risk; use your vulnerability scanner for CVEs.</p></details>'},
"suite-medical-coding":{title:"Medical Coding Suite",desc:"ICD-10-CM, CPT and HCPCS lookup and validation, 835 remittance and denial workflows, coding audit and revenue-cycle pipelines in one on-device suite.",body:'<p class="art-meta">Stackpile Suite · Free · On-device · No account</p><p>For medical coders, billers and revenue-integrity teams: 36 Medical Coding tools plus 8 one-click pipelines that turn remit files, denial exports and code lists into worklists you can act on. Files are processed in your browser and never uploaded — still, treat any file containing patient information under your own privacy policy.</p><div class="spp-stats"><span>36 coding tools</span><span>8 pipelines</span><span>Files stay on this device</span><span>No sign-up</span></div><h2>Start with a workflow</h2><ol><li><strong>Work the denials:</strong> 835 remittance to CARC Pareto to appeal checklist, or a denial CSV to a prioritised tracker.</li><li><strong>Code with confidence:</strong> look up and validate ICD-10-CM, CPT and HCPCS, build your own codebook, and diff code lists when the code set updates.</li><li><strong>Audit and recover:</strong> sample charts for audit, score accuracy, and rank underpaid lines and aging worklist balances.</li></ol><h2>1-click pipelines in this suite</h2><p>Tap Run and the whole chain carries your file through every step.</p><div data-suite-pipelines="med"></div><h2>Curated tools</h2><ul><li><a href="/tool/med-cm-lookup" data-open-tool="med-cm-lookup">ICD-10-CM Lookup</a></li><li><a href="/tool/med-validator" data-open-tool="med-validator">ICD-10 Validator</a></li><li><a href="/tool/med-icd-booklet" data-open-tool="med-icd-booklet">ICD-10 Booklet</a></li><li><a href="/tool/med-my-codebook" data-open-tool="med-my-codebook">My Codebook</a></li><li><a href="/tool/med-cpt" data-open-tool="med-cpt">CPT Lookup</a></li><li><a href="/tool/med-hcpcs-lookup" data-open-tool="med-hcpcs-lookup">HCPCS Lookup</a></li><li><a href="/tool/med-modifier-guide" data-open-tool="med-modifier-guide">Modifier Guide</a></li><li><a href="/tool/med-835-reader" data-open-tool="med-835-reader">835 Remittance Reader</a></li><li><a href="/tool/med-denial-decoder" data-open-tool="med-denial-decoder">Denial Decoder (CARC/RARC)</a></li><li><a href="/tool/med-denial-analyzer" data-open-tool="med-denial-analyzer">Denial Analyzer</a></li></ul><p><a href="/medical-coding">All 36 Medical Coding tools</a></p><h2>Templates and checklists</h2><p>Download a starter file, fill it in, then run the matching pipeline. Templates are generated in your browser.</p><p><button type="button" class="spp-run" data-suite-template="med-denial-tracker">Denial appeal tracker template (.csv)</button> <button type="button" class="spp-run" data-suite-template="med-coding-audit-checklist">Coding audit checklist (.md)</button> </p><h2>Guides</h2><ul><li><a href="/blog/pipeline-med-835-denial-pareto">835 remittance to denial Pareto</a></li><li><a href="/blog/pipeline-med-denial-worklist-appeal">Denial worklist to appeal tracker</a></li><li><a href="/blog/pipeline-med-codelist-clean-validate">Clean and shape-check a code list</a></li><li><a href="/blog/suite-medical-coding-guide">Medical Coding Suite guide</a></li></ul><h2>Limits, honestly</h2><ul><li>Reference and worklist aids only. Confirm codes against the current fiscal-year code sets, coding guidelines and payer policy before submitting a claim.</li><li>Pipeline shape-checks flag code format, not validity: a well-shaped code can still be truncated, deleted or wrong for the encounter.</li><li>Appeal deadlines are payer-specific and are never assumed here; verify timely filing for every denial.</li><li>Nothing is uploaded, but downloaded reports can contain whatever your input file contained — store and share them under your privacy policy.</li></ul><section class="spp-cta"><h2>Reach this audience</h2><p>Sponsors reach medical coders, billers and revenue-cycle practitioners while they work denials and audits. Suite sponsorship is labelled, never influences rankings, and booking is manual-approved. Prices are on the Advertise page; book online via Dodo hosted checkout, with manual approval before going live.</p><p><a class="spp-btn" href="/page/sponsors" data-nav-page="sponsors">See sponsor slots</a> <a href="/page/suites" data-nav-page="suites">All Stackpile Suites</a></p></section><h2>Questions</h2><details><summary>Are remit files or denial exports uploaded?</summary><p>No. Parsing and reporting run in your browser; only the downloads you choose leave this tab.</p></details><details><summary>Does the suite assign codes for me?</summary><p>No. It looks up, validates and organises codes and worklists. Code assignment stays with the coder and the documentation.</p></details>'},
suites:{title:"Stackpile Suites",desc:"Vertical suites for data engineering, GST business, IT incidents and medical coding: curated pipelines, tools, templates and guides, free on-device.",body:'<p class="art-meta">Stackpile Suites · Free · On-device · No account</p><p>Suites package the pile by job, not by file type: curated pipelines, tools, templates and guides for one audience, with honest limits and a sponsor surface that names who is reached.</p><h2>Data Engineering Suite</h2><p>Snowflake, dbt, SodaCL and Airflow: source onboarding, lineage impact, cost savings and medallion packs.</p><p><a class="spp-btn" href="/page/suite-data-engineering" data-nav-page="suite-data-engineering">Open Data Engineering Suite</a></p><h2>GST Business Suite</h2><p>Indian invoicing and month-close: GST invoices, GSTR-1 summary, receipts, expenses and bank spend.</p><p><a class="spp-btn" href="/page/suite-gst-business" data-nav-page="suite-gst-business">Open GST Business Suite</a></p><h2>IT Incident Suite</h2><p>Production evidence to action: HAR redaction, log triage, postmortems, env and OpenAPI diffs, SBOM risk.</p><p><a class="spp-btn" href="/page/suite-it-incident" data-nav-page="suite-it-incident">Open IT Incident Suite</a></p><h2>Medical Coding Suite</h2><p>ICD-10-CM, CPT and HCPCS lookup and validation, 835 remittance and denial workflows, audit sampling and revenue-cycle worklists.</p><p><a class="spp-btn" href="/page/suite-medical-coding" data-nav-page="suite-medical-coding">Open Medical Coding Suite</a></p><section class="spp-cta"><h2>Sponsor a suite audience</h2><p>Labelled placements, manual approval, no ranking influence. Reach data engineers, Indian small businesses, IT practitioners, or medical coders by name.</p><p><a class="spp-btn" href="/page/sponsors" data-nav-page="sponsors">See sponsor slots</a></p></section>'},
};
function resetPageChrome(isArt404,blogHome){
  var rail=$("artRail");if(rail){rail.hidden=true;rail.innerHTML="";}
  var rm=$("pageReadMeta");if(rm){rm.hidden=true;rm.textContent="";}
  var tr=$("pageTrail");
  if(tr){
    tr.innerHTML=isArt404?'<a class="art-trail-pill" href="'+esc(blogHome||"/blog")+'" data-nav-page="blog">All guides</a>':"";
  }
}
function syncArticleChrome(a,date,isLoc){
  var pb=$("pageBody");
  var rawCat=(a&&a.cat)||"Data Engineering";
  var t=a&&a.tool?toolById(a.tool):null;
  var catDisp=(typeof tCat==="function")?tCat(rawCat):rawCat;
  var readDisp=date+" · "+((a&&a.mins)||3)+" min read";
  var metaEl=pb&&pb.querySelector?pb.querySelector(".art-meta"):null;
  if(metaEl&&metaEl.textContent&&metaEl.textContent.indexOf(" · ")>=0){
    var mParts=metaEl.textContent.split(" · ");
    if(mParts.length>=3){
      catDisp=mParts[1].trim()||catDisp;
      readDisp=mParts.slice(2).join(" · ").trim()||readDisp;
      metaEl.innerHTML='<span class="ed-cat-pill">'+esc(catDisp)+'</span><span class="ed-meta-txt">'+esc(readDisp)+'</span>';
    }
  }
  var blogHome=(typeof spLocaleUrl==="function")?spLocaleUrl("/blog"):"/blog";
  var allLbl=(isLoc&&typeof tStr==="function"&&tStr("navBlog"))?tStr("navBlog"):"All guides";
  var tr=$("pageTrail");
  if(tr){
    var catLinkHtml="";
    if(rawCat==="Pipelines"){
      var pHref=(typeof spLocaleUrl==="function")?spLocaleUrl("/page/pipelines"):"/page/pipelines";
      catLinkHtml='<span class="art-trail-sep hide-mob" aria-hidden="true">›</span><a class="art-trail-pill hide-mob" href="'+esc(pHref)+'" data-nav-page="pipelines">'+esc(catDisp)+'</a>';
    }else{
      var navCat=(rawCat==="Compare"&&t&&t.cat)?t.cat:(rawCat!=="Compare"?rawCat:"");
      if(navCat){
        var cLbl=(navCat===rawCat)?catDisp:((typeof tCat==="function")?tCat(navCat):navCat);
        catLinkHtml='<span class="art-trail-sep hide-mob" aria-hidden="true">›</span><a class="art-trail-pill hide-mob" href="'+esc(artCatHref(navCat))+'" data-nav-cat="'+esc(navCat)+'">'+esc(cLbl)+'</a>';
      }
    }
    tr.innerHTML='<a class="art-trail-pill" href="'+esc(blogHome)+'" data-nav-page="blog">'+esc(allLbl)+'</a>'+catLinkHtml;
  }
  var rm=$("pageReadMeta");
  if(rm){rm.textContent=readDisp;rm.hidden=false;}
  var ctaWrap=pb&&pb.querySelector?pb.querySelector(".art-cta"):null;
  var ctaLink=ctaWrap&&ctaWrap.querySelector?ctaWrap.querySelector("a.act"):null;
  if(!isLoc&&ctaWrap&&ctaLink&&ctaLink.textContent&&t&&!(ctaWrap.querySelector&&ctaWrap.querySelector(".ed-cta-copy"))){
    var copyDiv=document.createElement("div");
    copyDiv.className="ed-cta-copy";
    copyDiv.innerHTML="<b>Ready to run "+esc(t.name)+"?</b><span>"+(artIsByok(t)?"Uses your own API key in your browser — Stackpile never sees your data.":"Runs in your browser tab — no upload, no account.")+"</span>";
    ctaWrap.insertBefore(copyDiv,ctaLink);
  }
  var rail=$("artRail");
  if(!rail)return;
  var railHtml="";
  if(t){
    var toolHref=(typeof spLocaleUrl==="function")?spLocaleUrl("/tool/"+t.id):"/tool/"+t.id;
    var byok=artIsByok(t);
    var kicker=isLoc?"Stackpile":(byok?"BYOK · Your API key":"100% On-device");
    var btnTxt=(ctaLink&&ctaLink.textContent&&ctaLink.textContent.trim())?ctaLink.textContent.trim():("Open "+tName(t)+" →");
    var tDesc=(typeof toolI18nEntry==="function"&&toolI18nEntry(t))?toolI18nEntry(t)[1]:(t.desc||"");
    var pipeBtn="";
    if(a&&a.slug&&a.slug.indexOf("pipeline-")===0){
      var pipeHref=(typeof spLocaleUrl==="function")?spLocaleUrl("/page/pipelines"):"/page/pipelines";
      pipeBtn='<a class="act2 rail-sec-btn" href="'+esc(pipeHref)+'" data-nav-page="pipelines">1-Click Pipelines →</a>';
    }
    railHtml+='<div class="rail-card"><div class="rail-card-kicker'+(byok?" is-byok":"")+'">'+esc(kicker)+'</div><h4>'+esc(tName(t))+'</h4>'+(tDesc?'<p>'+esc(artTrunc(tDesc,115))+'</p>':'')+'<a class="act" href="'+esc(toolHref)+'" data-open-tool="'+esc(t.id)+'">'+esc(btnTxt)+'</a>'+pipeBtn+'</div>';
  }
  var ab=pb&&pb.querySelector?pb.querySelector(".art-body"):null;
  var heads=ab&&ab.querySelectorAll?Array.prototype.slice.call(ab.querySelectorAll("h2")):[];
  if(!heads.length&&ab&&ab.querySelectorAll){
    heads=Array.prototype.slice.call(ab.querySelectorAll("h3")).filter(function(h){return !(h.closest&&h.closest(".art-related"));});
  }
  var relH=ab&&ab.querySelector?ab.querySelector(".art-related h3"):null;
  if(relH&&relH.textContent&&heads.indexOf(relH)<0)heads.push(relH);
  heads=heads.filter(function(h){return h&&h.textContent&&h.textContent.trim();});
  if(heads.length>=2){
    heads.forEach(function(h,idx){if(!h.id)h.id="art-sec-"+idx;});
    var tocTitle=isLoc?"§":"On this page";
    railHtml+='<div class="rail-card"><div class="rail-toc-head">'+esc(tocTitle)+'</div><ul class="toc-list">'+heads.map(function(h,idx){
      return '<li><a href="#'+esc(h.id)+'" data-art-jump="'+esc(h.id)+'"'+(idx===0?' class="active"':'')+'>'+esc(h.textContent.trim())+'</a></li>';
    }).join("")+'</ul></div>';
  }
  rail.innerHTML=railHtml;
  rail.hidden=!railHtml;
}
function renderPage(key){
  var p=PAGES[key];if(!p)return;
  CURPAGE={v:"page",key:key};
  pageFrom="home";
  resetPageChrome(false);
  $("pageBody").innerHTML='<h1 style="font-size:1.5rem;font-weight:900;letter-spacing:-.02em;margin:0 0 6px">'+esc(p.title)+'</h1>'+p.body;
  if(typeof spLocaleizeAnchors==="function")spLocaleizeAnchors($("pageBody"));
  if(key==="coffee"&&typeof window.fillSupportLinks==="function")window.fillSupportLinks();
}
function articleBySlug(slug){
  if(typeof articleIndex==="function"){var ix=articleIndex();if(ix[slug])return ix[slug];}
  var a=null;ARTICLES.forEach(function(x){if(x.slug===slug)a=x;});
  return a;
}
function renderArticle(slug){
  var a=articleBySlug(slug);
  var blogHome=(typeof spLocaleUrl==="function")?spLocaleUrl("/blog"):"/blog";
  if(!a){
    /* Unknown slug (bad link, or a stale bundle after an update): show a
       plain not-found page and KEEP the URL. The old fallback opened the
       blog index, which rewrote the deep link to /blog and made the
       article unreachable until a hard refresh. */
    pageFrom="blog";
    CURPAGE={v:"page",article:slug};
    resetPageChrome(true,blogHome);
    $("pageBody").innerHTML='<p class="art-meta">Blog</p><h1 style="font-size:1.5rem;margin:0 0 6px">That article is not here</h1><div class="art-body"><p>There is no article at /blog/'+esc(slug)+' — the link may be from before the article moved, or the page may have loaded with files from before the latest update. A hard refresh (Ctrl+F5) usually fixes the second case.</p><p><a class="act" href="'+esc(blogHome)+'" data-nav-page="blog">Browse all guides →</a></p></div>';
    return;
  }
  pageFrom="blog";
  CURPAGE={v:"page",article:slug};
  var t=toolById(a.tool);
  var date=a.date||(a.slug.indexOf("vs-")===0?"11 Dec 2026":"9 Dec 2026");
  var body=a.body; /* builds lazily; also settles a.mins to the exact count */
  /* Batch 3: localized article pack swaps the body. Skip the English
     full-body write when a locale pack is expected — that flash fought
     edge HTML and queued page-translate on a throwaway English DOM. */
  var loc=window.__SP_LOCALE;
  var locOk=!!(loc&&{ar:1,de:1,es:1,fr:1,id:1,it:1,ja:1,ko:1,nl:1,pl:1,pt:1,ru:1,tr:1,uk:1,vi:1,zh:1}[loc]);
  var PT=window.StackpilePageTranslate;
  var paintEn=function(){
    /* Pack miss / non-edge locale: fail open to English body. Pause the
       translate observer around the wholesale replace so we do not queue
       every child as its own translate root (Russian→Blog thrash). */
    var toolHref=t?((typeof spLocaleUrl==="function")?spLocaleUrl("/tool/"+t.id):"/tool/"+t.id):"";
    if(PT&&PT.pauseWatch)PT.pauseWatch();
    try{
      $("pageBody").innerHTML='<p class="art-meta">Blog · '+esc(a.cat||"Data Engineering")+' · '+esc(date)+' · '+a.mins+' min read</p><h1 style="font-size:1.5rem;margin:0 0 6px">'+esc(a.title)+'</h1><div class="art-body">'+body+(t?'<div class="art-cta"><a class="act" href="'+esc(toolHref)+'" data-open-tool="'+esc(t.id)+'">Open the '+esc(t.name)+' →</a></div>':"")+artRelatedBoxHtml(a)+'</div>';
      syncArticleChrome(a,date,false);
      if(typeof spLocaleizeAnchors==="function")spLocaleizeAnchors($("pageBody"));
    }finally{
      if(PT&&PT.resumeWatch)PT.resumeWatch();
    }
  };
  if(!locOk)paintEn();
  else{
    var pb=$("pageBody");
    var edgeKeep=pb&&pb.childNodes.length&&pb.querySelector&&pb.querySelector(".art-body,h1");
    if(!edgeKeep){
      $("pageBody").innerHTML='<p class="art-meta">Blog · '+esc(a.cat||"Data Engineering")+' · '+esc(date)+'</p><h1 style="font-size:1.5rem;margin:0 0 6px">'+esc(a.title)+'</h1><div class="art-body" data-sp-art-pending></div>';
    }
    syncArticleChrome(a,date,true);
  }
  if(locOk){
    /* Error 1102/bandwidth fix: fetch only the part whose sorted-slug
       range holds this article and extract just its array from the
       part text — never download/parse the whole 13-24MB locale pack.
       Cache is per-article, bounded. */
    window.__SP_BLOG_ART=window.__SP_BLOG_ART||{};
    var apply=function(art){
      if(!art||!CURPAGE||CURPAGE.article!==slug)return;
      if(PT&&PT.pauseWatch)PT.pauseWatch();
      try{
        $("pageBody").innerHTML=art[2];
        document.title=art[0]+" — Stackpile";
        syncArticleChrome(a,date,true);
        if(typeof spLocaleizeAnchors==="function")spLocaleizeAnchors($("pageBody"));
      }finally{
        if(PT&&PT.resumeWatch)PT.resumeWatch();
      }
    };
    var extractArt=function(text){
      var needle=JSON.stringify(slug)+":[";
      var at=text.indexOf(needle);if(at<0)return null;
      var i=at+needle.length-1,depth=0,inStr=false,esc=false;
      for(;i<text.length;i++){var c=text[i];
        if(inStr){if(esc)esc=false;else if(c==="\\")esc=true;else if(c==='"')inStr=false;continue;}
        if(c==='"')inStr=true;
        else if(c==="{"||c==="[")depth++;
        else if(c==="}"||c==="]"){depth--;if(depth===0){try{return JSON.parse(text.slice(at+needle.length-1,i+1));}catch(e){return null;}}}}
      return null;
    };
    var cacheKey=loc+"/"+slug;
    if(window.__SP_BLOG_ART[cacheKey])apply(window.__SP_BLOG_ART[cacheKey]);
    else fetch("/assets/i18n-blog/"+loc+".json").then(function(r){return r.ok?r.json():null;})
      .then(function(man){
        if(!man)return null;
        if(man.articles)return man.articles[slug]||null;
        if(!man.parts)return null;
        var parts=man.parts;
        if(man.ranges&&man.ranges.length===man.parts.length){
          var idx=-1;
          for(var i=0;i<man.ranges.length;i++){if(slug>=man.ranges[i][0]&&slug<=man.ranges[i][1]){idx=i;break;}}
          parts=idx>=0?[man.parts[idx]]:[];
        }
        var chain=Promise.resolve(null);
        parts.forEach(function(part){
          chain=chain.then(function(found){
            if(found)return found;
            return fetch("/assets/i18n-blog/"+part).then(function(r){return r.ok?r.text():null;})
              .then(function(text){return text?extractArt(text):null;});
          });
        });
        return chain;
      }).then(function(art){
        if(!art){paintEn();return;}
        var keys=Object.keys(window.__SP_BLOG_ART);
        if(keys.length>=20)delete window.__SP_BLOG_ART[keys[0]];
        window.__SP_BLOG_ART[cacheKey]=art;
        apply(art);
      }).catch(function(){paintEn();});
  }
}
var BLOG_FILTER="",BLOG_CAT="";
function renderBlog(){
  var wrap=$("blogList");if(!wrap)return;
  var rawAll=getAllArticles();
  /* Identical-title cards (duplicate-tool guide twins) show once. */
  var seenTitle={};
  var all=rawAll.filter(function(a){var k=String(a.title||"").toLowerCase();if(seenTitle[k])return false;seenTitle[k]=1;return true;});
  var catCounts={};
  all.forEach(function(a){var c=a.cat||"Data Engineering";catCounts[c]=(catCounts[c]||0)+1;});
  var chipsEl=$("blogCatChips");
  if(chipsEl){
    var orderedCats=[];
    if(catCounts["Pipelines"])orderedCats.push("Pipelines");
    if(typeof CATORDER!=="undefined"){
      CATORDER.forEach(function(c){if(catCounts[c]&&orderedCats.indexOf(c)<0)orderedCats.push(c);});
    }
    Object.keys(catCounts).forEach(function(c){if(orderedCats.indexOf(c)<0)orderedCats.push(c);});
    var allLbl=(typeof tStr==="function"&&tStr("allCats"))?tStr("allCats"):"All";
    chipsEl.innerHTML='<button type="button" class="bchip'+(BLOG_CAT===""?" on":"")+'" data-blog-cat="">'+esc(allLbl)+' <span class="cnt">'+all.length+'</span></button>'+
      orderedCats.map(function(c){
        var lbl=(typeof tCat==="function")?tCat(c):c;
        return '<button type="button" class="bchip'+(BLOG_CAT===c?" on":"")+'" data-blog-cat="'+esc(c)+'">'+esc(lbl)+' <span class="cnt">'+catCounts[c]+'</span></button>';
      }).join("");
    if(!chipsEl.getAttribute("data-wired")){
      chipsEl.setAttribute("data-wired","1");
      chipsEl.addEventListener("click",function(e){
        var b=e.target&&e.target.closest?e.target.closest("[data-blog-cat]"):null;
        if(!b)return;
        BLOG_CAT=b.getAttribute("data-blog-cat")||"";
        renderBlog();
      });
    }
  }
  var q=(BLOG_FILTER||"").toLowerCase().trim();
  var list=all.filter(function(a){
    if(BLOG_CAT&&(a.cat||"Data Engineering")!==BLOG_CAT)return false;
    if(!q)return true;
    var hay=(a.title+" "+(a.excerpt||"")+" "+(a.cat||"")+" "+a.slug).toLowerCase();
    return hay.indexOf(q)>=0;
  });
  var bc=$("blogCount");if(bc)bc.textContent=list.length+" guide"+(list.length===1?"":"s");
  var PT=window.StackpilePageTranslate;
  var lang=(typeof CUR_LANG!=="undefined"&&CUR_LANG)||window.__SP_LOCALE||"en";
  if(PT&&PT.pauseWatch)PT.pauseWatch();
  try{
    wrap.innerHTML=list.length?'<div class="blog-grid">'+list.map(function(a,i){
      var href=(typeof spLocaleUrl==="function")?spLocaleUrl("/blog/"+a.slug):"/blog/"+a.slug;
      return '<a class="blog-card'+(i===0&&!q&&!BLOG_CAT?" feat":"")+'" style="text-decoration:none" href="'+esc(href)+'" data-article="'+a.slug+'"><span class="bc-tag">'+esc(a.cat||"Data Engineering")+'</span><b>'+esc(a.title)+'</b><span class="bc-ex">'+esc(a.excerpt)+'</span><span class="bc-meta">'+(a.auto?"Guide · ":"")+a.mins+' min read</span></a>';
    }).join("")+'</div>':'<div class="empty" role="status">No guides match. <button type="button" class="fclear" id="blogClearFilter">Clear filter</button></div>';
  }finally{
    if(PT&&PT.resumeWatch)PT.resumeWatch();
  }
  if(typeof spLocaleizeAnchors==="function")spLocaleizeAnchors(wrap);
  /* One intentional pass after the wholesale grid replace — avoids the
     MutationObserver queuing every card as its own translate root. */
  if(lang!=="en"&&PT&&PT.translatePage)PT.translatePage(lang,wrap,{quiet:true});
  var bcf=$("blogClearFilter");if(bcf)bcf.addEventListener("click",function(){BLOG_FILTER="";BLOG_CAT="";var bf2=$("blogFilter");if(bf2)bf2.value="";renderBlog();});
  var bf=$("blogFilter");
  if(bf&&!bf.getAttribute("data-wired")){
    bf.setAttribute("data-wired","1");
    bf.addEventListener("input",function(){BLOG_FILTER=bf.value;renderBlog();});
  }
}
document.addEventListener("click",function(e){
  if(!e.target||typeof e.target.closest!=="function")return;
  var jmp=e.target.closest("[data-art-jump]");
  if(jmp){
    e.preventDefault();
    var tid=jmp.getAttribute("data-art-jump");
    var sec=tid?document.getElementById(tid):null;
    if(sec&&sec.scrollIntoView)sec.scrollIntoView({behavior:"smooth",block:"start"});
    var rl=$("artRail");
    if(rl&&rl.querySelectorAll){
      Array.prototype.forEach.call(rl.querySelectorAll(".toc-list a"),function(x){x.classList.toggle("active",x===jmp);});
    }
    return;
  }
  var a=e.target.closest("[data-article],[data-open-tool],[data-nav-page],[data-nav-view],[data-nav-cat]");
  if(!a)return;
  /* Real anchors now: let ctrl/cmd/shift/alt and middle clicks do what the
     browser does with a link (new tab/window); plain left click stays SPA. */
  if(e.button&&e.button!==0)return;
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  if(a.hasAttribute("data-article"))openArticle(a.getAttribute("data-article"));
  else if(a.hasAttribute("data-open-tool"))gotoTool(a.getAttribute("data-open-tool"));
  else if(a.hasAttribute("data-nav-cat")){openCategory(a.getAttribute("data-nav-cat"));if(typeof syncNav==="function")syncNav();}
  else if(a.hasAttribute("data-nav-page")){var k=a.getAttribute("data-nav-page");if(k==="blog")openBlog();else openPage(k);syncNav();}
  else if(a.hasAttribute("data-nav-view")){var w=a.getAttribute("data-nav-view");
    if(w==="disc")openDiscovery();
    else if(w==="dir")openDirectory();
    else if(w==="settings")openSettings();
    else if(w==="fav")openLibrary("fav");
    else if(w==="recent")openLibrary("recent");
    syncNav();}
});
(function wireArtTocScroll(){
  var ticking=false;
  window.addEventListener("scroll",function(){
    if(ticking||!document.body||!document.body.classList.contains("pagev"))return;
    var rl=$("artRail");if(!rl||rl.hidden)return;
    ticking=true;
    requestAnimationFrame(function(){
      ticking=false;
      var links=rl.querySelectorAll?Array.prototype.slice.call(rl.querySelectorAll(".toc-list a[data-art-jump]")):[];
      if(!links.length)return;
      var active=links[0];
      for(var i=0;i<links.length;i++){
        var id=links[i].getAttribute("data-art-jump");
        var h=id?document.getElementById(id):null;
        if(h&&h.getBoundingClientRect&&h.getBoundingClientRect().top<=120)active=links[i];
      }
      links.forEach(function(l){l.classList.toggle("active",l===active);});
    });
  },{passive:true});
})();
$("pageBack").addEventListener("click",function(){goBack();});
/* ===== Article enrichment (W2-A) =====
   Auto and helper articles are built from window.TOOL_DOCS (assets/js/docs/*.js,
   loaded after this file) plus the tool registry. Helper articles are enriched
   lazily on first articleIndex()/getAllArticles() call, by which time the docs
   have loaded; auto articles are only built then too. The excerpt formula below
   mirrors scripts/generate-route-meta.js exactly, so the runtime meta
   description matches the edge meta description byte for byte. */
var _ART_TOOLMAP=null,_ART_TOOLMAP_N=-1,_ART_SAMECAT=null;
/* BYOK AI tools: content + the user's own key go browser -> chosen provider
   on Run. Their generated guides must never claim on-device processing.
   On-device AI tools and every other tool keep the original wording. */
var ART_BYOK_TOOLS={"ai-settings":1,"ai-chatpdf-key":1,"ai-summarize-key":1,"ai-translate-key":1,"ai-rewrite-key":1,"ai-extract-key":1,"ai-vision-key":1,"ai-sheet-key":1,"ai-code-key":1};
function artIsByok(t){return !!(t&&t.id&&ART_BYOK_TOOLS[t.id]);}
function artHash(s){var h=0,i;for(i=0;i<String(s).length;i++){h=((h<<5)-h+String(s).charCodeAt(i))|0;}return Math.abs(h);}
function artPick(arr,seed,off){return arr[(seed+(off||0))%arr.length];}
function artTrunc(s,n){
  s=String(s||"").replace(/\s+/g," ").trim();
  if(s.length<=n)return s;
  var cut=s.slice(0,n-1),sp=cut.lastIndexOf(" ");
  if(sp>0)cut=cut.slice(0,sp);
  return cut.replace(/[\s.,;:!?…]+$/,"")+"…";
}
function artWords(html){
  var txt=String(html||"").replace(/<[^>]*>/g," ").replace(/&[a-z]+;|&#\d+;/g," ");
  var m=txt.match(/\S+/g);return m?m.length:0;
}
function artMins(html){return Math.max(2,Math.round(artWords(html)/200));}
function artDocs(t){if(typeof window==="undefined"||!t)return null;return window.__docsMini?window.__docsMini(t.id):((window.TOOL_DOCS&&window.TOOL_DOCS[t.id])||null);}
function artDocsFull(t){return (typeof window!=="undefined"&&t&&window.__docsFor)?window.__docsFor(t.id):artDocs(t);}
function artToolMap(){
  if(typeof TOOLS==="undefined")return {};
  if(_ART_TOOLMAP&&_ART_TOOLMAP_N===TOOLS.length)return _ART_TOOLMAP;
  _ART_TOOLMAP={};_ART_TOOLMAP_N=TOOLS.length;
  TOOLS.forEach(function(t){_ART_TOOLMAP[t.id]=t;});
  return _ART_TOOLMAP;
}
function artTool(id){var m=artToolMap();return m[id]||null;}
function artCatHref(cat){
  var p="/"+(typeof catSlug==="function"?catSlug(cat):String(cat).toLowerCase().replace(/[^a-z0-9]+/g,"-"));
  return (typeof spLocaleUrl==="function")?spLocaleUrl(p):p;
}
function artToolLink(t,text){
  var href=(typeof spLocaleUrl==="function")?spLocaleUrl("/tool/"+t.id):"/tool/"+t.id;
  return '<a href="'+esc(href)+'" data-open-tool="'+esc(t.id)+'">'+esc(text||t.name)+"</a>";
}
function artGuideLink(t,text){
  var href=(typeof spLocaleUrl==="function")?spLocaleUrl("/blog/"+t.id):"/blog/"+t.id;
  return '<a href="'+esc(href)+'" data-article="'+esc(t.id)+'">'+esc(text||t.name)+"</a>";
}
function artCatLink(cat){return '<a href="'+esc(artCatHref(cat))+'" data-nav-cat="'+esc(cat)+'">'+esc(cat)+"</a>";}
function artExcerpt(t,d){
  var byok=artIsByok(t);
  var toolDesc=t.desc||(byok?("Use "+t.name+" on Stackpile with your own API key: your content goes from your browser directly to the provider you choose."):("Use "+t.name+" free in your browser on Stackpile. No account, no upload."));
  var lead=d&&d.lead?String(d.lead).replace(/\s+/g," ").trim():"";
  var excerpt=lead||(byok?("How to use "+t.name+": steps, tips, common mistakes and answers — a BYOK AI tool that sends your content to your chosen provider with your own key."):("How to use "+t.name+": steps, tips, common mistakes and answers — free in your browser, nothing uploaded."));
  if(artTrunc(excerpt,155)===artTrunc(toolDesc,155))excerpt="How to use "+t.name+": "+excerpt;
  return artTrunc(excerpt,155);
}
function artRelatedTools(t,count){
  var out=[],seen={};seen[t.id]=1;
  var d=artDocs(t);
  if(d&&d.related)d.related.forEach(function(id){
    var x=artTool(id);
    if(x&&!seen[x.id]&&out.length<count){seen[x.id]=1;out.push(x);}
  });
  if(out.length<count&&typeof TOOLS!=="undefined"){
    if(!_ART_SAMECAT||_ART_SAMECAT.n!==TOOLS.length){
      _ART_SAMECAT={n:TOOLS.length,byCat:{}};
      TOOLS.forEach(function(x){(_ART_SAMECAT.byCat[x.cat]=_ART_SAMECAT.byCat[x.cat]||[]).push(x);});
    }
    var same=(_ART_SAMECAT.byCat[t.cat]||[]).filter(function(x){return !seen[x.id];});
    if(same.length){
      var start=artHash(t.id)%same.length,i,x;
      for(i=0;i<same.length&&out.length<count;i++){
        x=same[(start+i)%same.length];
        if(!seen[x.id]){seen[x.id]=1;out.push(x);}
      }
    }
  }
  if(out.length<count&&typeof TOOLS!=="undefined"){
    var start2=artHash(t.id+"x")%TOOLS.length,j,y;
    for(j=0;j<TOOLS.length&&out.length<count;j++){
      y=TOOLS[(start2+j)%TOOLS.length];
      if(!seen[y.id]){seen[y.id]=1;out.push(y);}
    }
  }
  return out;
}
function artType(t){
  var hay=(t.id+" "+t.name+" "+(t.desc||"")).toLowerCase();
  if(t.cat==="Medical Coding")return "medical";
  if(t.cat==="Money"||t.cat==="Business & Finance"||/calculat|emi|interest|tax|loan|salary|mortgage|sip|ppf|gst|budget|invoice/.test(hay))return "calculator";
  if(/convert|converter|oc-|-to-|2pdf|to-pdf|format converter/.test(hay))return "converter";
  if(/generat|builder|maker|creator|template|scaffold/.test(hay))return "generator";
  if(/check|valid|lint|verif|test|audit|inspect|profile|analy[sz]/.test(hay))return "checker";
  if(/studio|editor|edit|design|draw|paint/.test(hay))return "editor";
  if(/viewer|reader|preview|explorer|browser|lookup|search/.test(hay))return "viewer";
  if(/format|beautif|minif|prett/.test(hay))return "formatter";
  return "tool";
}
function artLowerFirst(s){s=String(s||"");return (s.length>1&&/[a-z]/.test(s.charAt(1)))?s.charAt(0).toLowerCase()+s.slice(1):s;}
function artSentence(s){
  s=String(s||"").trim();
  if(!s)return "";
  return /[.!?…]$/.test(s)?s:s+".";
}
function artStepNote(step,seed,i,t){
  if(artIsByok(t)){
    var bs=String(step).toLowerCase();
    if(/press run|click run|run the|press the|click the|generate|calculate|convert/.test(bs))return "Pressing Run sends this content from your browser directly to the provider you chose, using your own key.";
    if(/upload|drop|choose.*file|open.*file|select.*file|add.*file|paste|enter|type/.test(bs))return "Only send content you are happy for your chosen provider to process under its terms.";
  }
  var s=String(step).toLowerCase();
  var pools=[
    [/upload|drop|choose.*file|open.*file|select.*file|add.*file/,[
      "The file is read by the tab itself, so a private document stays private.",
      "Large files take a moment to read on-device — that pause is normal.",
      "Work on a copy, so the original stays untouched whatever you try."]],
    [/\b(drag|move|reorder|remove|delete|add)\b/,[
      "A quick scan of the final sequence saves a second run.",
      "Remove anything doubtful and add it back deliberately.",
      "Work top down, so the list matches the result you will get."]],
    [/press run|click run|run the|press the|click the|generate|calculate|convert/,[
      "The work happens in the tab, with no round trip to a server.",
      "If nothing happens, look for a highlighted field first.",
      "Run once before changing anything, so you have a baseline."]],
    [/\b(copy|download|save|export)\b/,[
      "Check the result where it will actually be used, not just in preview.",
      "Name the download something you will recognise later.",
      "Keep the input too, in case one value needs changing."]],
    [/\b(check|review|read|compare|verify)\b/,[
      "This step separates a result from a trustworthy result.",
      "One hand-checked case validates the whole run.",
      "Look at the edges: first and last rows, largest value, empty case."]],
    [/enter|type the|input the|fill/,[
      "Check the units before the digits — most wrong answers are unit errors.",
      "Keep the original safe until the result checks out.",
      "Use your real figures, not round ones, once the shape is clear."]],
    [/paste/,[
      "A small, real example surfaces formatting quirks immediately.",
      "Keep the original safe until the result checks out.",
      "Stray whitespace is the usual culprit when the first attempt looks off."]],
    [/\b(set|choose|select|pick|adjust|option)\b/,[
      "Change one setting at a time while learning what each does.",
      "Defaults show the shape of the answer; they are not a recommendation.",
      "Try unfamiliar options on the sample and watch what changes."]]];
  for(var k=0;k<pools.length;k++)if(pools[k][0].test(s))return artPick(pools[k][1],seed,i);
  return artPick([
    "Take this slowly the first time; most mistakes start here.",
    "Use the feedback the tool shows as you go.",
    "If the result surprises you, revisit this step first."],seed,i);
}
function artStepsHtml(t,d,type,seed){
  var steps=(d&&d.steps&&d.steps.length)?d.steps:null;
  if(!steps){
    var fileish=(t.special==="image"||t.special==="file"||t.imgMode||/file|pdf|image|photo/.test((t.id+" "+t.cat).toLowerCase()));
    steps=[
      "Open the "+t.name+" and look at what it starts with — the sample or defaults show the expected shape of the input.",
      fileish?(artIsByok(t)?"Choose your file. When you press Run, its content is sent from your browser directly to the provider you chose, using your own key.":"Choose your file. It is read in the tab, and downloads are generated in the browser."):"Replace the sample with your own text or numbers, keeping the same shape as the example.",
      "Run it once and read the whole result, not just the headline number or first line.",
      "Copy or download the result, then check it where it will actually be used."];
  }
  var heads={
    calculator:["Working through it, step by step","How to run the numbers","Using it without guessing"],
    converter:["Converting, step by step","How the conversion goes","From input to output"],
    generator:["Generating, step by step","How to get a clean result","Building it in order"],
    checker:["Checking, step by step","How to run the check","Reading what it tells you"],
    editor:["Editing, step by step","How a session usually goes","Working through the edit"],
    viewer:["Looking around, step by step","How to explore it","Finding what you came for"],
    formatter:["Formatting, step by step","How to tidy it up","From messy to readable"],
    medical:["Working through it, step by step","How to use it carefully","Using it in order"],
    tool:["How to use it, step by step","Using it, in order","The short version, with the details"]
  };
  var h="<h2>"+esc(artPick(heads[type]||heads.tool,seed,1))+"</h2><ol>";
  steps.forEach(function(step,i){
    h+="<li><strong>"+esc(artSentence(step))+"</strong> "+esc(artStepNote(step,seed,i,t))+"</li>";
  });
  return h+"</ol>";
}
function artCheatHtml(d,seed){
  if(!d||!d.cheat||!d.cheat.length)return "";
  var intros=[
    "Keep this table open the first few times you use the tool — it is the reference the steps above assume you have.",
    "This is the part worth bookmarking: the values, names or rules you will look up again.",
    "Most repeat visits are really visits to this table, so it is reproduced here in full."];
  var h="<h2>Reference</h2><p>"+esc(artPick(intros,seed,2))+"</p>";
  d.cheat.forEach(function(sec){
    if(!sec||!sec.r||!sec.r.length)return;
    var cols=sec.c||[];
    h+="<h3>"+esc(sec.t||"Reference")+'</h3><div class="art-table-wrap"><table><thead><tr>'
      +cols.map(function(c){return "<th>"+esc(c)+"</th>";}).join("")
      +"</tr></thead><tbody>"
      +sec.r.map(function(r){
        return "<tr>"+r.map(function(c,i){
          var cell=String(c==null?"":c),linked=artTool(cell);
          var inner=linked?artGuideLink(linked):esc(cell);
          return '<td data-h="'+esc(cols[i]==null?"":cols[i])+'">'+inner+"</td>";
        }).join("")+"</tr>";
      }).join("")
      +"</tbody></table></div>";
  });
  return h;
}
function artListCallout(cls,heading,items){
  if(!items||!items.length)return "";
  return '<div class="'+cls+'"><h3>'+esc(heading)+"</h3><ul>"
    +items.map(function(x){return "<li>"+esc(artSentence(x))+"</li>";}).join("")+"</ul></div>";
}
function artRecipesHtml(t,d,type,seed){
  if(d&&d.recipes&&d.recipes.length){
    var h="<h2>"+esc(artPick(["Worked examples to try","Try these first","Examples worth running"],seed,3))+"</h2>"
      +"<p>Each example below is a real starting point in the "+artToolLink(t)+". Run one unchanged first, then change a single value and watch what moves — that contrast teaches more than any description.</p>";
    d.recipes.forEach(function(r){
      h+="<h3>"+esc(r.t||"Example")+"</h3>";
      if(r.note)h+="<p>"+esc(artSentence(r.note))+"</p>";
      if(r.input&&r.input!=="@sample")h+="<pre><code>"+esc(String(r.input).slice(0,600))+"</code></pre>";
      else if(r.input==="@sample")h+="<p>Start from the tool's own sample input, exactly as it loads.</p>";
      if(r.set){
        var vals=Object.keys(r.set).map(function(k){return String(r.set[k]);});
        if(vals.length)h+="<p>Set the fields, in order, to <strong>"+esc(vals.join(", "))+"</strong>, then run it and read the full result before changing anything.</p>";
      }
    });
    return h;
  }
  var firstRun={
    calculator:["A sensible first run","Open the "+artToolLink(t)+" and run it with the starting values. Then change exactly one input — amount, rate or period — and run again. That difference shows which input the result is sensitive to. Only then enter your real numbers, when you know how to read what comes back."],
    converter:["A sensible first run","Open the "+artToolLink(t)+" and convert a small file you do not care about. Open the result in the app that will consume it and check the awkward parts — tables, special characters, page breaks. Once a small file survives, the real one is a formality."],
    generator:["A sensible first run","Open the "+artToolLink(t)+", generate once with the sample values, and read the output before copying anything. That first read shows which built-in opinions match your project and which you will edit every time. Then generate with your real names."],
    checker:["A sensible first run","Open the "+artToolLink(t)+" and feed it something you know is wrong in one specific way. A checker you have watched catch a known problem can be trusted on unknown ones. Then run your real input."],
    editor:["A sensible first run","Open the "+artToolLink(t)+" with a copy, not the only original. Make one obvious change, export, and open the export elsewhere to confirm it survived. That round trip validates the whole workflow."],
    viewer:["A sensible first run","Open the "+artToolLink(t)+" with a file whose contents you already know, and find one thing you know is in there. That calibrates how it labels and searches before you open the unfamiliar file."],
    formatter:["A sensible first run","Open the "+artToolLink(t)+" and format the sample first. Formatting should change layout, never meaning — same values, same order, same names. Once you trust that, paste your real input."],
    medical:["A sensible first run","Open the "+artToolLink(t)+" and look up a code you already know well. Check the descriptions and version stamps against the official source. That known-answer check makes it safe for the cases you do not know."],
    tool:["A sensible first run","Open the "+artToolLink(t)+" and run the sample or defaults exactly as they load. Seeing the expected output shape first makes your own input much easier to judge. Then swap in your real input, one piece at a time."]
  };
  var fr=firstRun[type]||firstRun.tool;
  return "<h2>"+esc(fr[0])+"</h2><p>"+fr[1]+"</p>";
}
function artCheckHtml(t,type,seed){
  var pools={
    calculator:["Recompute one figure by hand, or a second way, before quoting it.","Move the period and the rate separately; the answer should move as you expect both times.","Confirm whether you need the headline result or a component — totals, interest and instalments are easy to confuse.","Note the assumptions, so a later reader knows what would change the figure."],
    converter:["Open the result in its destination app, not just a preview.","Check what converters mangle: tables, footnotes, special characters, images, page breaks.","Compare counts — pages, rows, sheets — between source and result.","Keep the source until the converted file has been accepted."],
    generator:["Read the output once, fully, before pasting it anywhere.","Rename placeholders now, while you remember what they stand for.","Check generated names against your project conventions.","Delete generated parts you do not need; unused scaffolding becomes confusion."],
    checker:["Fix findings in order and re-run; later ones often vanish.","For every finding you dismiss, be able to say why.","The clean re-run is the evidence — keep it.","If the checker and your expectation disagree, investigate once."],
    editor:["Export and reopen the result in a different app.","Zoom into changed details; differences hide at fit-to-page size.","Keep the original until the edit has been accepted.","Compare file size and page or slide count with the original."],
    viewer:["Confirm totals against the source system before quoting.","Search for one known value to prove you see the whole file.","Note any truncation or sampling the viewer discloses.","Copy out only what you need; files carry more than intended."],
    formatter:["Confirm meaning held: same values, order and names.","Check strings and comments — contents should be untouched.","Run the result through whatever consumes it before committing.","If the diff is huge, commit formatting separately from real changes."],
    medical:["Confirm the code-set version matches the date of service.","Read the full descriptor and notes, not just the short title.","Check for required additional codes, modifiers or exclusions.","Verify against official CMS/CDC sources before submitting."],
    tool:["Compare against one case you can verify by hand.","Check the edges: largest, smallest, emptiest, strangest inputs.","Make sure you are reading the final output, not a preview.","Keep the input until the output has been accepted."]
  };
  var items=(pools[type]||pools.tool).slice();
  var rot=seed%items.length;
  items=items.slice(rot).concat(items.slice(0,rot));
  return "<h2>"+esc(artPick(["Checking the result","Before you trust the output","A quick verification pass"],seed,4))+"</h2>"
    +"<p>"+esc(artPick([
      "The "+t.name+" does the mechanical work; this pass makes the result yours to stand behind.",
      "Thirty seconds of checking beats an hour of unpicking:",
      "How you would verify any "+t.cat+" result before relying on it:"],seed,5))+"</p><ul>"
    +items.map(function(x){return "<li>"+esc(x)+"</li>";}).join("")+"</ul>";
}
/* FAQ answer links (B9): allowlist syntax [[tool:id|label]],
   [[blog:slug|label]], [[page:key|label]] parsed AFTER escaping, so
   no author-supplied href/attributes/external URL can reach the page
   and literal example markup in an answer stays literal. Label is
   optional (defaults to the id). faqPlainText is the schema form:
   the same text with the syntax stripped to its label, so JSON-LD
   equals the visible answer. Validator rejects unknown targets. */
function faqRichText(answer){
  return esc(answer).replace(/\[\[(tool|blog|page):([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g,function(m,kind,id,label){
    var text=label||id;
    var path=kind==="tool"?"/tool/"+id:kind==="blog"?"/blog/"+id:"/page/"+id;
    var href=(typeof spLocaleUrl==="function")?spLocaleUrl(path):path;
    if(kind==="tool")return '<a href="'+href+'" data-open-tool="'+id+'">'+text+"</a>";
    if(kind==="blog")return '<a href="'+href+'" data-article="'+id+'">'+text+"</a>";
    return '<a href="'+href+'" data-nav-page="'+id+'">'+text+"</a>";
  });
}
function faqPlainText(answer){
  return String(answer==null?"":answer).replace(/\[\[(?:tool|blog|page):[a-z0-9-]+(?:\|([^\]]+))?\]\]/g,function(m,label){return label||m.slice(2,-2).split(":")[1];});
}
if(typeof window!=="undefined"){window.faqRichText=faqRichText;window.faqPlainText=faqPlainText;}
function artFaqHtml(t,d,cat,type,seed){
  var pairs=(d&&d.faq)?d.faq.slice():[];
  var privacyQ=artIsByok(t)?artPick([
    ["Does the "+t.name+" upload my files or text?","Yes — to the AI provider you choose, and only when you press Run. This is a BYOK (bring your own key) tool: your browser sends your content and your own API key directly to that provider, under its terms. Stackpile never sees your content or key. If you choose Ollama, the content goes to Ollama on your own machine instead."],
    ["Is my data sent anywhere?","When you press Run, your content is sent from your browser directly to the provider you chose, using your own API key. There is no Stackpile server in between and Stackpile never sees it. Your key is stored only in this browser — session-only unless you tick Remember in AI Settings."],
    ["Can I use it with private or work data?","Only if your provider account and its terms allow it: on Run, your content goes to that provider. Check its retention and training terms first, and never send patient data or production secrets. The on-device AI tools need no key and send nothing."]],seed,6):artPick([
    ["Does the "+t.name+" upload my files or text?","No. Stackpile is a static site and this tool runs in your browser tab, so what you open or type stays on your device. The Privacy page lists the few third-party requests the site makes, and none carries your files or text."],
    ["Is my data sent anywhere?","It is processed on your device, in this tab. There is no Stackpile server to send it to, no account and no analytics. A library or model download, where one is needed, contains no part of your input."],
    ["Can I use it with private or work data?","That is the point of the design: processing is local, so private files and text never leave the device. Still check the output before production use — privacy and correctness are separate questions."]],seed,6);
  pairs.push(privacyQ);
  pairs.push(["Where does it fit among the other "+cat+" tools?",
    "It sits in the "+cat+" pile. The category page lists every neighbour, and the related guides below cover the closest alternatives if this tool is almost, but not quite, your job."]);
  var h="<h2>"+esc(artPick(["Questions people ask","Common questions","Worth knowing"],seed,7))+"</h2>";
  pairs.forEach(function(qa){
    if(!qa||!qa[0])return;
    h+="<h3>"+esc(qa[0])+"</h3><p>"+faqRichText(artSentence(qa[1]||""))+"</p>";
  });
  return h;
}
function artPrivacyHtml(t,cat,type,seed){
  if(artIsByok(t)){
    var byokBodies=[
      "The "+t.name+" is a BYOK (bring your own key) AI tool. When you press Run — and only then — your browser sends the content you gave it, together with your own API key, directly to the provider you chose (Gemini, OpenAI, Anthropic, OpenRouter, Groq, Mistral or DeepSeek), under that provider's terms. With Ollama, the content goes to Ollama on your own machine instead. Stackpile never sees your content or key and has no server in between. Your key is stored only in this browser: session-only by default, or in local storage only if you tick Remember in AI Settings, where you can also remove it. The <a href=\"/page/privacy\" data-nav-page=\"privacy\">Privacy page</a> lists exactly what leaves your device and when. The on-device AI tools are different: they need no key and send nothing.",
      "This tool does not run on your device. It uses your own API key: on Run, your content goes from your browser straight to the AI provider you chose, and what that provider keeps or learns from it is governed by your account and plan with them — check before sending anything sensitive, and never send patient data or production secrets. Stackpile never receives your content or key. Keys live only in this browser (session-only unless you tick Remember) and can be removed in AI Settings or with Clear data. Details: the <a href=\"/page/privacy\" data-nav-page=\"privacy\">Privacy page</a>.",
      "No Stackpile server sits between you and your provider here: the "+t.name+" calls the provider you chose directly from your browser, with your own key, only when you press Run. That keeps Stackpile out of your content and your bill — but it means your content does leave your device, under your provider's terms. Prefer nothing to leave? Use the on-device AI tools instead; they download a model once and send nothing. The <a href=\"/page/privacy\" data-nav-page=\"privacy\">Privacy page</a> has the full list."];
    return "<h2>"+esc(artPick(["Uses your API key","Your content, your provider","No Stackpile server in between"],seed,8))+"</h2><p>"+artPick(byokBodies,seed,9)+"</p>";
  }
  var bodies=[
    "Stackpile has no server side for tools like this: the page, the code and your input meet in your browser tab, and the result is generated there. No account, no watermark, no per-file limit. The <a href=\"/page/privacy\" data-nav-page=\"privacy\">Privacy page</a> lists what the site does contact — fonts, and sometimes a library or model download — and confirms none of it carries your files or text.",
    "Everything the "+t.name+" does happens on your device. That is structural, not a policy promise: the site is static files, so there is nowhere for input to be uploaded to. Downloads are generated locally. The <a href=\"/page/privacy\" data-nav-page=\"privacy\">Privacy page</a> lists the handful of third-party requests and what each is for.",
    "Because the "+t.name+" runs in the tab, your files and text stay where they started, and it keeps working once loaded. No sign-up, no tracking, no analytics. A slow first run on a heavy tool is its engine arriving, not your data leaving. Details: the <a href=\"/page/privacy\" data-nav-page=\"privacy\">Privacy page</a>."];
  var h="<h2>"+esc(artPick(["Private by design","Runs on your device","No upload, no account"],seed,8))+"</h2><p>"+artPick(bodies,seed,9)+"</p>";
  if(cat==="Money"||cat==="Business & Finance")
    h+='<div class="art-warn"><p><strong>Reference only.</strong> Figures here are estimates built on the rates, slabs and rules stamped on the tool itself. Rates and tax rules change, so confirm them with an official source or an adviser before relying on a number for a filing, a loan or an investment decision.</p></div>';
  else if(cat==="Health")
    h+='<div class="art-warn"><p><strong>Reference only.</strong> Health numbers here use published reference ranges to give context, not a diagnosis. Anything that affects treatment or medication belongs with a clinician who knows your history.</p></div>';
  else if(cat==="Medical Coding")
    h+='<div class="art-warn"><p><strong>Reference only.</strong> Code data is bundled from official CMS/CDC sources and version-stamped on every result. Verify against the current official code set and your payer rules before submitting a claim, and never enter patient data.</p></div>';
  return h;
}
/* Compare entries are [label, slug] pairs; 62 older entries are bare
   slug strings, which rendered as href "/blog/s" label "v" before B9.
   Normalise both forms everywhere compare links are built. */
function comparePair(c){
  if(typeof c==="string"){
    var a=(typeof articleBySlug==="function")?articleBySlug(c):null;
    return [a&&a.title?a.title:c,c];
  }
  return c;
}
window.comparePair=comparePair;
function artCompareHtml(d,selfSlug){
  if(!d||!d.compare||!d.compare.length)return "";
  var links=d.compare.map(comparePair).filter(function(c){return c&&c[1]&&c[1]!==selfSlug;})
    .map(function(c){return '<a href="/blog/'+esc(c[1])+'" data-article="'+esc(c[1])+'">'+esc(c[0])+"</a>";});
  if(!links.length)return "";
  return '<div class="art-callout"><p><strong>How it compares.</strong> If you are weighing Stackpile against the tools you already use, read '+links.join(" and ")+" — verified facts, honest verdicts, including where the other tool wins.</p></div>";
}
function artWhereFitsHtml(t,cat,related,seed){
  if(!related.length)return "";
  var openers=[
    "Tools are easiest to judge against their neighbours. ",
    "If this is not quite the job you have, one of its neighbours probably is. ",
    "The "+cat+" pile is built so these tools hand over to each other. "];
  var h="<h2>"+esc(artPick(["Where it fits in the pile","Neighbouring tools worth knowing","If this is not quite it"],seed,10))+"</h2><p>"+esc(artPick(openers,seed,11));
  related.slice(0,5).forEach(function(x,i){
    var desc=artTrunc(String(x.desc||"").replace(/\s+/g," ").trim(),86);
    if(i===0)h+="Start with the "+artGuideLink(x)+" guide";
    else if(i===related.length-1||i===4)h+="and keep the "+artGuideLink(x)+" guide in mind";
    else h+="the "+artGuideLink(x)+" guide covers the adjacent job";
    if(desc)h+=" — "+esc(artLowerFirst(desc));
    h+=" ";
  });
  h+="Browse the whole "+artCatLink(cat)+" category when you want the full picture, or open the "+artToolLink(t)+" and try the sample first.</p>";
  return h;
}
function artBuildBody(t,opts){
  opts=opts||{};
  var d=artDocsFull(t),cat=t.cat||opts.cat||"Utilities",seed=artHash(t.id),type=artType(t);
  var lead=d&&d.lead?String(d.lead).trim():(t.desc||"");
  var purpose=(typeof CATPURPOSE!=="undefined"&&CATPURPOSE[cat])?CATPURPOSE[cat]:"";
  var related=artRelatedTools(t,5);
  var h="";
  if(opts.intro){
    h+='<p class="art-lead">'+esc(opts.intro)+"</p>";
  }else{
    var ctx=[
      "The "+artToolLink(t)+" is part of Stackpile's "+artCatLink(cat)+" pile"+(purpose?" — "+esc(artLowerFirst(purpose)):"")+" This guide explains what it does, how to use it well, and what to check before you trust the result.",
      "You will find the "+artToolLink(t)+" in the "+artCatLink(cat)+" category"+(purpose?", where the tools "+esc(artLowerFirst(purpose).replace(/\.$/,"")):"")+". Below: what it does, the steps that matter, the traps, and the neighbouring tools.",
      "This is the guide to the "+artToolLink(t)+", one of Stackpile's "+artCatLink(cat)+" tools. It covers the job the tool does, a step-by-step run, reference tables where they help, and the mistakes worth avoiding."];
    h+='<p class="art-lead">'+esc(artSentence(lead))+"</p><p>"+artPick(ctx,seed,0)+"</p>";
  }
  var whatHeads={
    calculator:["What the "+t.name+" actually computes","What it does, in plain terms"],
    converter:["What the "+t.name+" converts — and what it does not","What it does, in plain terms"],
    generator:["What the "+t.name+" generates","What it does, in plain terms"],
    checker:["What the "+t.name+" checks","What it does, in plain terms"],
    editor:["What the "+t.name+" lets you change","What it does, in plain terms"],
    viewer:["What the "+t.name+" shows you","What it does, in plain terms"],
    formatter:["What the "+t.name+" tidies up","What it does, in plain terms"],
    medical:["What the "+t.name+" is for","What it does, in plain terms"],
    tool:["What the "+t.name+" does","What it does, in plain terms"]};
  h+="<h2>"+esc(artPick(whatHeads[type]||whatHeads.tool,seed,12))+"</h2>";
  var desc=String(t.desc||"").trim();
  if(desc&&lead.indexOf(desc.slice(0,40))<0&&desc.indexOf(lead.slice(0,40))<0)
    h+="<p>"+esc(artSentence(desc))+"</p>";
  var typeParas={
    calculator:"A calculator is only as good as its assumptions, so read this one backwards: start from the result, then ask which input would move it. The steps name every input, the reference shows the formula or rules, and the traps list what the number leaves out.",
    converter:"Conversion is translation, and every translation loses something. The question is whether what this converter preserves is what your destination needs, and whether what it drops is anything you will miss. One small test file answers that better than any promise.",
    generator:"Generated output earns its keep through consistency — same shape, same naming, every time — so real decisions stand out from boilerplate. The generator handles the repetitive part; the names, values and judgement calls stay yours.",
    checker:"A checker's value is not the clean run; it is the specific, located complaint on the run that is not clean. Used well, it moves a class of mistakes from “found in production” to “found in the tab”.",
    editor:"Editing in the browser trades desktop depth for immediacy: no install, no upload, no account. For everyday jobs — fix, trim, annotate, rearrange, export — that trade usually wins. The export check at the end proves the result opens cleanly elsewhere.",
    viewer:"Most files are opened to answer one question: what is in here, and is it what I expected? A good viewer answers in seconds, then gets out of the way — including being honest about what a preview cannot show.",
    formatter:"Formatting looks cosmetic and is not. Consistent layout makes diffs readable, reviews possible and mistakes visible. The promise to verify is that layout is all it changes.",
    medical:"Medical coding tools live or die on provenance: which code set, which version, effective when, from which official source. This one bundles public CMS/CDC data and stamps the version on results. Look up and cross-check here; verify officially before submitting.",
    tool:"Small tools like this exist because the job comes up constantly and the alternatives — a half-remembered spreadsheet formula, an ad-plastered website, a script you would have to write — all cost more than the job is worth."};
  h+="<p>"+esc(artIsByok(t)?"This is a BYOK AI tool: it works through an AI provider you choose, using your own API key, so on Run your content is sent from your browser directly to that provider. Stackpile never sees your content or key. The steps below name what is sent and when, and the traps list what to check before you trust the result.":(typeParas[type]||typeParas.tool))+"</p>";
  if(opts.use)h+="<h2>When to use it</h2><p>"+esc(opts.use)+"</p>";
  if(opts.tip)h+='<div class="art-callout"><p><strong>Good to know.</strong> '+esc(opts.tip)+"</p></div>";
  var sections={
    steps:artStepsHtml(t,d,type,seed),
    example:artRecipesHtml(t,d,type,seed),
    check:artCheckHtml(t,type,seed),
    cheat:artCheatHtml(d,seed),
    tips:artListCallout("art-tip",artPick(["Habits that help","Tips from regular use","Small things, big difference"],seed,13),d&&d.tips),
    traps:artListCallout("art-warn",artPick(["Watch out for","Traps and edge cases","Where people go wrong"],seed,14),d&&d.traps),
    faq:artFaqHtml(t,d,cat,type,seed),
    privacy:artPrivacyHtml(t,cat,type,seed),
    compare:artCompareHtml(d,t.id),
    fits:artWhereFitsHtml(t,cat,related,seed)
  };
  var orders=[
    ["steps","example","check","cheat","tips","traps","faq","privacy","compare","fits"],
    ["steps","cheat","example","tips","traps","check","faq","compare","privacy","fits"],
    ["steps","example","tips","traps","cheat","check","faq","privacy","compare","fits"]];
  artPick(orders,seed,15).forEach(function(k){h+=sections[k];});
  return h;
}
function artRelatedBoxHtml(a){
  var t=a&&a.tool?artTool(a.tool):null;
  var cat=t?t.cat:(a&&a.cat&&a.cat!=="Compare"?a.cat:null);
  var items=[];
  if(t)items.push({href:"/tool/"+t.id,attr:'data-open-tool="'+esc(t.id)+'"',name:"Open the "+t.name,desc:t.desc||""});
  if(cat)items.push({href:artCatHref(cat),attr:'data-nav-cat="'+esc(cat)+'"',name:"All "+cat+" tools",desc:(typeof CATPURPOSE!=="undefined"&&CATPURPOSE[cat])||("Browse every "+cat+" tool on Stackpile.")});
  if(t)artRelatedTools(t,4).forEach(function(x){
    if(x.id!==a.slug)items.push({href:"/blog/"+x.id,attr:'data-article="'+esc(x.id)+'"',name:x.name+": how to use it",desc:x.desc||""});
  });
  var d=t?artDocs(t):null;
  if(d&&d.compare)d.compare.map(comparePair).forEach(function(c){
    if(c&&c[1]&&c[1]!==a.slug)items.push({href:"/blog/"+c[1],attr:'data-article="'+esc(c[1])+'"',name:c[0],desc:"Verified facts and an honest verdict, including where the other tool wins."});
  });
  if(!items.length)items.push({href:"/blog",attr:'data-nav-page="blog"',name:"Browse all guides",desc:"How-to guides for every Stackpile tool."});
  return '<div class="art-related"><h3>Related guides</h3><ul>'
    +items.map(function(x){
      return '<li><a href="'+esc(x.href)+'" '+x.attr+">"+esc(x.name)
        +(x.desc?"<span>"+esc(artTrunc(x.desc,110))+"</span>":"")+"</a></li>";
    }).join("")+"</ul></div>";
}
function artEstimateMins(t,extraWords){
  var d=artDocs(t),w=extraWords||0;
  function add(x){if(x)w+=String(x).length/6; /* ~words, estimate only */}
  add(t.desc);
  if(d&&typeof d.w==="number"&&!d.steps){w+=d.w;}
  else if(d){
    add(d.lead);
    (d.steps||[]).forEach(add);(d.tips||[]).forEach(add);(d.traps||[]).forEach(add);
    (d.faq||[]).forEach(function(qa){add(qa[0]);add(qa[1]);});
    (d.cheat||[]).forEach(function(sec){add(sec.t);(sec.r||[]).forEach(function(r){r.forEach(add);});});
    (d.recipes||[]).forEach(function(r){add(r.t);add(r.note);});
  }
  /* Fixed allowance for the article sections around the docs content
     (headings, checking pass, privacy, neighbouring tools), calibrated
     against measured bodies: median estimate lands on the median body. */
  return Math.max(2,Math.round((w+575)/200));
}
/* Bodies are built lazily: articleIndex() creates ~940 article objects for
   the blog list, which needs only title/excerpt/mins. Building every body
   up front froze the tab for over a second. First read of .body builds and
   caches it, and replaces the estimated mins with the exact word count. */
function artLazyBody(article,t,opts){
  var built=null;
  Object.defineProperty(article,"body",{
    enumerable:true,configurable:true,
    get:function(){
      if(built===null){built=artBuildBody(t,opts);article.mins=artMins(built);}
      return built;
    },
    set:function(v){built=v;}
  });
  return article;
}
function enrichHelperArticles(){
  if(typeof ARTICLES==="undefined")return;
  var hasDocs=typeof window!=="undefined"&&window.DOCS_MINI&&Object.keys(window.DOCS_MINI).length;
  ARTICLES.forEach(function(a){
    if(!a.date)a.date=a.slug.indexOf("vs-")===0?"11 Dec 2026":"9 Dec 2026";
    if(!a.helper||a._enriched||!hasDocs)return;
    var t=artTool(a.tool);
    if(!t)return;
    a.cat=a._cat||t.cat;
    a.mins=artEstimateMins(t,artWords(a._intro+" "+a._use+" "+a._tip));
    artLazyBody(a,t,{intro:a._intro,use:a._use,tip:a._tip,cat:a.cat});
    a._enriched=1;
  });
}
function deArticle(toolId,title,intro,use,tip,mins){
  return {slug:toolId,tool:toolId,cat:"Data Engineering",title:title,excerpt:artTrunc(intro,155),mins:mins||3,date:"9 Dec 2026",helper:1,_intro:intro,_use:use,_tip:tip,
   body:'<p class="art-lead">'+esc(intro)+"</p><h2>When to use it</h2><p>"+esc(use)+'</p><div class="art-callout"><p><strong>Good to know.</strong> '+esc(tip)+"</p></div>"};
}
function finArticle(toolId,title,intro,use,tip,mins,cat){
  return {slug:toolId,tool:toolId,cat:cat||"Business & Finance",_cat:cat||"Business & Finance",title:title,excerpt:artTrunc(intro,155),mins:mins||3,date:"9 Dec 2026",helper:1,_intro:intro,_use:use,_tip:tip,
   body:'<p class="art-lead">'+esc(intro)+"</p><h2>When to use it</h2><p>"+esc(use)+'</p><div class="art-callout"><p><strong>Good to know.</strong> '+esc(tip)+"</p></div>"};
}

function civilArticle(toolId,title,intro,use,tip,mins){
  return {slug:toolId,tool:toolId,cat:"Civil & Construction",_cat:"Civil & Construction",title:title,excerpt:artTrunc(intro,155),mins:mins||3,date:"13 Dec 2026",helper:1,_intro:intro,_use:use,_tip:tip,
   body:'<p class="art-lead">'+esc(intro)+"</p><h2>When to use it</h2><p>"+esc(use)+'</p><div class="art-callout"><p><strong>Good to know.</strong> '+esc(tip)+"</p></div>"};
}
var ARTICLES=[
civilArticle("civil-concrete-quantity","Concrete Quantity Calculator (Cement, Sand, Aggregate): formula and worked example","Nominal-mix concrete quantity: cement bags, sand and aggregate for a slab, beam or footing volume, with wastage and your own rates. IS 456 nominal proportions; preliminary estimate only. Worked example: 10 m x 10 m x 0.15 m M20 slab, 0% wastage: wet 15 m3, dry 23.10 m3, cement 120.96 bags, sand 6.30 m3, aggregate 12.60 m3.","Open the Concrete Quantity Calculator (Cement, Sand, Aggregate), enter dimensions in the labelled units, set wastage to your site practice and add your own rates only if you want a cost line. Formula: Dry volume = wet x 1.54; split by mix parts; bags = cement m3 x 1440 / 50.","Preliminary estimation only, not structural design. Rates are yours - Stackpile supplies no market rate. Verify with a licensed engineer and current IS codes before ordering.",3),
civilArticle("civil-brick-masonry","Brick Masonry Calculator (Bricks, Cement, Sand): formula and worked example","Bricks, mortar cement and sand for a wall, with openings, mortar ratio, wastage and your own rates. Preliminary estimate only. Worked example: 10 m x 3 m x 0.23 m wall, no openings, 1:6 mortar, 0% wastage: volume 6.90 m3, 3450 bricks, cement 8.51 bags, sand 1.77 m3.","Open the Brick Masonry Calculator (Bricks, Cement, Sand), enter dimensions in the labelled units, set wastage to your site practice and add your own rates only if you want a cost line. Formula: Bricks = wall m3 / 0.002; mortar dry = wet mortar x 1.30, split by ratio.","Preliminary estimation only, not structural design. Rates are yours - Stackpile supplies no market rate. Verify with a licensed engineer and current IS codes before ordering.",3),
civilArticle("civil-plaster-quantity","Plaster Quantity Calculator (Cement & Sand): formula and worked example","Cement bags and sand for wall/ceiling plaster by area, thickness and mortar ratio, with wastage and your own rates. Worked example: 100 m2 at 12 mm, 1:6, 0% wastage: wet mortar 1.20 m3, dry 1.56 m3, cement 6.42 bags, sand 1.34 m3.","Open the Plaster Quantity Calculator (Cement & Sand), enter dimensions in the labelled units, set wastage to your site practice and add your own rates only if you want a cost line. Formula: Wet = area x thickness; dry = wet x 1.30; split by mortar ratio.","Preliminary estimation only, not structural design. Rates are yours - Stackpile supplies no market rate. Verify with a licensed engineer and current IS codes before ordering.",3),
civilArticle("civil-tiles-flooring","Tiles & Flooring Calculator (Tiles and Boxes): formula and worked example","Floor/wall tiles and boxes to order from room size, tile size, wastage and tiles per box, with your own box rate. Worked example: 5 m x 4 m room, 600x600 mm tiles, 10% wastage, 4 per box: 62 tiles, 16 boxes.","Open the Tiles & Flooring Calculator (Tiles and Boxes), enter dimensions in the labelled units, set wastage to your site practice and add your own rates only if you want a cost line. Formula: Tiles = area / tile area x (1 + wastage), rounded up to whole boxes.","Preliminary estimation only, not structural design. Rates are yours - Stackpile supplies no market rate. Verify with a licensed engineer and current IS codes before ordering.",3),
civilArticle("civil-paint-quantity","Paint & Putty Quantity Calculator: formula and worked example","Paint litres, primer and putty from wall area, coats and the coverage printed on your product, with your own rates. Worked example: 100 m2 less 10 m2 openings, 2 coats at 10 m2/L/coat: 18.0 litres.","Open the Paint & Putty Quantity Calculator, enter dimensions in the labelled units, set wastage to your site practice and add your own rates only if you want a cost line. Formula: Litres = net area x coats / coverage.","Preliminary estimation only, not structural design. Rates are yours - Stackpile supplies no market rate. Verify with a licensed engineer and current IS codes before ordering.",3),
civilArticle("civil-excavation","Excavation & Earthwork Calculator (Volume, Loose Soil, Truck Loads): formula and worked example","Bank volume, loose volume after bulking and truck loads for a pit, trench or footing excavation. Worked example: 10 m x 5 m x 1.5 m, 25% bulking, 6 m3 truck: bank 75 m3, loose 93.75 m3, 16 loads.","Open the Excavation & Earthwork Calculator (Volume, Loose Soil, Truck Loads), enter dimensions in the labelled units, set wastage to your site practice and add your own rates only if you want a cost line. Formula: Bank = L x W x D; loose = bank x (1 + bulking).","Preliminary estimation only, not structural design. Rates are yours - Stackpile supplies no market rate. Verify with a licensed engineer and current IS codes before ordering.",3),
civilArticle("civil-pcc-quantity","PCC Quantity Calculator (Plain Cement Concrete): formula and worked example","Cement, sand and aggregate for PCC bedding/levelling concrete (M7.5/M10/M15 nominal mixes), with wastage and your rates. Worked example: 10 m x 10 m x 0.10 m M10 PCC, 0% wastage: wet 10 m3, cement 44.35 bags, sand 4.62 m3, aggregate 9.24 m3.","Open the PCC Quantity Calculator (Plain Cement Concrete), enter dimensions in the labelled units, set wastage to your site practice and add your own rates only if you want a cost line. Formula: Dry = wet x 1.54; split by nominal mix parts.","Preliminary estimation only, not structural design. Rates are yours - Stackpile supplies no market rate. Verify with a licensed engineer and current IS codes before ordering.",3),
civilArticle("civil-house-cost","House Construction Cost Estimator (Your Rate per Sq Ft): formula and worked example","Budget estimate from built-up area and YOUR rate per sq ft, with contingency and GST you enter. No market rate is supplied or implied. Worked example: 1000 sq ft at YOUR entered Rs 2,000/sq ft with 5% contingency: base Rs 20,00,000, total Rs 21,00,000. The Rs 2,000 is an arithmetic example, not a market rate.","Open the House Construction Cost Estimator (Your Rate per Sq Ft), enter dimensions in the labelled units, set wastage to your site practice and add your own rates only if you want a cost line. Formula: Total = area x your rate x (1 + contingency) x (1 + GST).","Preliminary estimation only, not structural design. Rates are yours - Stackpile supplies no market rate. Verify with a licensed engineer and current IS codes before ordering.",3),
civilArticle("civil-rebar-weight","Steel Rebar Weight Calculator (D2/162): formula and worked example","Weight per metre, per bar and total steel quantity from bar diameter, length and count, with your rate per kg. Worked example: 12 mm bar: 0.888 kg/m; one 12 m bar = 10.65 kg.","Open the Steel Rebar Weight Calculator (D2/162), enter dimensions in the labelled units, set wastage to your site practice and add your own rates only if you want a cost line. Formula: kg/m = D x D / 162.2.","Preliminary estimation only, not structural design. Rates are yours - Stackpile supplies no market rate. Verify with a licensed engineer and current IS codes before ordering.",3),
civilArticle("civil-cutting-length","Bar Cutting Length Calculator (Hooks & Bend Deductions): formula and worked example","Cutting length of a straight bar with end hooks and bend deductions, ready to check against your BBS. Worked example: 5000 mm member, 25 mm cover, 12 mm bar, 2 hooks, 2 bends at 90 degrees: 4950 + 216 - 48 = 5118 mm.","Open the Bar Cutting Length Calculator (Hooks & Bend Deductions), enter dimensions in the labelled units, set wastage to your site practice and add your own rates only if you want a cost line. Formula: Cut = L - 2cover + 9D/hooks - 2D per 90-degree bend.","Preliminary estimation only, not structural design. Rates are yours - Stackpile supplies no market rate. Verify with a licensed engineer and current IS codes before ordering.",3),
civilArticle("civil-stirrup-length","Stirrup Cutting Length Calculator (Rectangular Link): formula and worked example","Centreline cutting length and weight of a rectangular stirrup/link from beam size, cover and stirrup diameter. Worked example: 230x450 mm beam, 25 mm cover, 8 mm stirrup: centreline 172x392 mm, hook 80 mm, cutting length 1288 mm.","Open the Stirrup Cutting Length Calculator (Rectangular Link), enter dimensions in the labelled units, set wastage to your site practice and add your own rates only if you want a cost line. Formula: Cut = 2[(b-2c-d)+(d-2c-d)] + 2 x max(10D, 75).","Preliminary estimation only, not structural design. Rates are yours - Stackpile supplies no market rate. Verify with a licensed engineer and current IS codes before ordering.",3),
civilArticle("civil-lap-development","Lap & Development Length Calculator (IS 456): formula and worked example","Development length Ld and lap length from bar diameter, steel grade, concrete grade and lap condition, per IS 456 clause 26.2. Worked example: 12 mm Fe500 in M20: tau_bd = 1.92 N/mm2, Ld = 680 mm (56.6D).","Open the Lap & Development Length Calculator (IS 456), enter dimensions in the labelled units, set wastage to your site practice and add your own rates only if you want a cost line. Formula: Ld = phi x 0.87fy / (4 x tau_bd), deformed-bar tau_bd = plain + 60%.","Preliminary estimation only, not structural design. Rates are yours - Stackpile supplies no market rate. Verify with a licensed engineer and current IS codes before ordering.",3),
civilArticle("civil-plot-area","Plot Area Calculator (Rectangle & Four Sides): formula and worked example","Plot area in sq ft, sq m, cents, gunthas and acres - rectangle, or an irregular four-sided plot split by a diagonal. Worked example: 30 ft x 40 ft plot: 1200 sq ft = 111.48 sq m = 2.755 cent = 1.102 guntha = 0.0275 acre.","Open the Plot Area Calculator (Rectangle & Four Sides), enter dimensions in the labelled units, set wastage to your site practice and add your own rates only if you want a cost line. Formula: Rectangle L x W, or Heron on two diagonal triangles.","Preliminary estimation only, not structural design. Rates are yours - Stackpile supplies no market rate. Verify with a licensed engineer and current IS codes before ordering.",3),
civilArticle("civil-land-unit-converter","Land Unit Converter (Sq Ft, Cent, Guntha, Acre): formula and worked example","Convert land area between sq ft, sq m, sq yd, cent, guntha, acre and hectare. Bigha is excluded because it varies by state. Worked example: 1 acre = 43560 sq ft = 4046.86 sq m = 100 cent = 40 guntha = 0.4047 hectare.","Open the Land Unit Converter (Sq Ft, Cent, Guntha, Acre), enter dimensions in the labelled units, set wastage to your site practice and add your own rates only if you want a cost line. Formula: Convert through sq ft with fixed factors.","Preliminary estimation only, not structural design. Rates are yours - Stackpile supplies no market rate. Verify with a licensed engineer and current IS codes before ordering.",3),
civilArticle("civil-slope-gradient","Slope & Gradient Calculator (Rise, Run, Ratio, Degrees): formula and worked example","Gradient percent, 1-in-x ratio, angle and slope length from rise and run - for ramps, roads, drains and roofs. Worked example: Rise 1 over run 20: 5.00% gradient, 1 in 20, 2.86 degrees, slope length 20.025.","Open the Slope & Gradient Calculator (Rise, Run, Ratio, Degrees), enter dimensions in the labelled units, set wastage to your site practice and add your own rates only if you want a cost line. Formula: Gradient = rise/run; angle = atan(rise/run).","Preliminary estimation only, not structural design. Rates are yours - Stackpile supplies no market rate. Verify with a licensed engineer and current IS codes before ordering.",3),
{slug:"pipeline-civil-boq-quantity-cost-estimate",tool:"civil-concrete-quantity",cat:"Civil & Construction",title:"1-Click Pipeline: room dimensions to BOQ and cost estimate at your rates",excerpt:"One CSV of dimensions in, a BOQ pack out: quantities, amounts at your rates, Excel/CSV/Markdown estimate. Blank rates stay blank and flagged.",mins:4,date:"13 Dec 2026",body:"<p>Estimating a room or a small building usually means a spreadsheet rebuilt from scratch every time. The <strong>Room dims to BOQ</strong> pipeline takes one CSV of items and dimensions, computes quantities, applies <strong>your</strong> rates, and downloads a BOQ pack: BOQ CSV, Excel workbook when the spreadsheet engine loads, a Markdown estimate summary, a sample input and a README. Everything runs on this device; nothing uploads.</p><h2>Input format</h2><p>Header row: <code>item,type,length_m,width_m,height_m,quantity,rate</code>. Types: <code>concrete</code>, <code>brick</code>, <code>pcc</code> and <code>excavation</code> use L x W x H (m3); <code>plaster</code> and <code>paint</code> use L x H (m2); <code>tiles</code> uses L x W (m2); <code>steel</code> takes the quantity column as kg; <code>generic</code> takes quantity as-is. The quantity column is also the count multiplier for dimension rows.</p><h2>Worked example</h2><p>The sample input in the pack prices a 10x10x0.15 m slab (15 m3 at your Rs 6,500/m3 = Rs 97,500), plaster, tiles, excavation and 850 kg steel, and leaves the brickwork rate blank on purpose: the BOQ flags it as unpriced and the subtotal (Rs 2,37,450 on the sample) excludes it. Stackpile never fills a blank rate with an invented market rate.</p><h2>Limits, honestly</h2><ul><li>Preliminary estimation only - not structural design, mix design or a tender BOQ.</li><li>GST, contingency and escalation are not added unless your rates include them.</li><li>Quantity rules are stated in the estimate; measurement conventions follow the spirit of IS 1200 - confirm against your contract.</li></ul><p>Pair it with the <a href=\"/civil-construction\">Civil &amp; Construction calculators</a> for cement bags, brick counts, steel weight and plot area, then verify the whole estimate with a licensed engineer.</p>"},
{slug:"pipeline-scanned-pdf-ocr-tables-csv",tool:"ocr",cat:"PDF",title:"1-Click Pipeline: scanned PDF to CSV with on-device OCR and table extraction",excerpt:"One tap runs the whole chain: render pages, OCR on your device, read the tables, download CSV. No upload, no step-by-step tool hopping.",mins:6,date:"13 Dec 2026",body:"<p>A scanned statement or report is a picture of data. Getting it into a spreadsheet usually means three tools and two downloads. The <strong>Scanned PDF \u2192 CSV</strong> pipeline on the Stackpile home page does it in one tap: pick the PDF and the chain runs itself, with progress per step and a cancel button.</p><h2>What runs, in order</h2><ol><li><strong>Read PDF pages</strong> \u2014 pages render locally.</li><li><strong>OCR (on-device)</strong> \u2014 Tesseract reads every page in your browser; nothing uploads. The same engine powers the <a href=\"/tool/ocr\">OCR tool</a> if you want language control.</li><li><strong>Extract tables</strong> \u2014 rows are rebuilt from the recognised text, like <a href=\"/tool/pdf-tables\">PDF Tables</a>.</li><li><strong>Build CSV</strong> \u2014 one download, ready for <a href=\"/tool/csv-studio\">CSV Studio</a> or <a href=\"/tool/sql-playground\">SQL Playground</a>.</li></ol><h2>Worked example</h2><p>A fictional 6-page scanned bank statement: the pipeline OCRs all pages, finds the transaction table, and returns a CSV you can open in <a href=\"/tool/csv-studio\">CSV Studio</a>, clean, and query. Numbers that OCR misread stay visible as text \u2014 check totals before trusting them, exactly as with any OCR.</p><h2>Limits, honestly</h2><ul><li>English OCR in the pipeline, 20-page cap; other languages via the <a href=\"/tool/ocr\">OCR tool</a>.</li><li>Handwriting and very skewed scans degrade accuracy.</li><li>Tables without clear row structure come out as text rows \u2014 the <a href=\"/tool/pdf-tables\">PDF Tables</a> tool gives finer control.</li></ul><h2>Related pipelines</h2><p>Tables in hand? Continue with <a href=\"/blog/pipeline-csv-clean-chart-pdf-report\">CSV \u2192 Clean \u2192 Chart \u2192 PDF report</a>. Sensitive scan? Run <a href=\"/blog/pipeline-merge-compress-redact-protect-pdf\">Merge \u2192 Compress \u2192 Redact \u2192 Protect</a> first. Browse all <a href=\"/pdf\">PDF tools</a> or build your own chain in <a href=\"/tool/workflow-builder\">Workflow Builder</a>.</p>"},
{slug:"pipeline-camera-scan-ocr-searchable-pdf", tool:"scan-pdf", cat:"PDF", title:"1-Click Pipeline: camera scan to searchable PDF with edge detection and OCR", excerpt:"Photograph paper pages with your phone camera: edges are detected and straightened, the page is enhanced, OCR runs on your device, and you download a searchable PDF plus text — and a CSV when a table is found.", mins:6, date:"13 Dec 2026", body:"<p>Paper still arrives as paper: a signed form, a printed statement, notes from a whiteboard. The <strong>Camera Scan → Searchable PDF</strong> pipeline on the <a href=\"/page/pipelines\">1-Click Pipelines page</a> turns phone photos of those pages into a proper document in one chain — no scanner app, no upload, no account.</p><h2>What runs, in order</h2><ol><li><strong>Capture pages</strong> — open the camera in the panel and take one photo per page, or upload photos you already have. Retake any page, delete it, or reorder pages with the arrow buttons before running. Camera permission denied? Upload is the same chain, not a lesser one.</li><li><strong>Detect edges &amp; straighten</strong> — the document outline is found on this device and perspective-corrected, the same engine as <a href=\"/tool/scan-pdf\">Scan to PDF</a>. If a page's edges look uncertain, the step note says so instead of pretending — retake that page flatter and better lit.</li><li><strong>Enhance page</strong> — pick Clean grey (default), Colour, Black &amp; white or Original. Clean grey usually OCRs best; black &amp; white can eat faint print.</li><li><strong>OCR (on-device)</strong> — Tesseract reads every page in your browser, like the <a href=\"/tool/ocr\">OCR tool</a>. The engine downloads once and is cached; your photos never leave the device.</li><li><strong>Build searchable PDF</strong> — each straightened page image gets an invisible text layer, so find, selection and copy work, like <a href=\"/tool/ocr-search-pdf\">OCR → Searchable PDF</a>. You also get the plain text as a .txt, and when the pages contain a clear table, a CSV of its rows for <a href=\"/tool/csv-studio\">CSV Studio</a>.</li></ol><h2>Worked example</h2><p>A fictional three-page printed bank statement photographed on a desk: edges straighten each page, OCR reads the transaction rows, and the downloads are a searchable PDF you can find a payee in, the full text, and a CSV of the table. Check totals against the paper — OCR misreads are searchable misreads.</p><h2>Limits, honestly</h2><ul><li>English OCR in the pipeline and 20 pages per run; other languages and corner-by-corner control live in <a href=\"/tool/scan-pdf\">Scan to PDF</a>.</li><li>Edge detection can miss on busy backgrounds, white-on-white, or glare — the pipeline flags uncertain pages rather than guessing silently.</li><li>Handwriting reads poorly. Flat, well-lit, frame-filling photos read best.</li><li>A CSV appears only when most lines form a clear multi-column table; prose pages give PDF + text, stated in the result note.</li></ul><h2>Related pipelines</h2><p>Already have a scanned PDF? <a href=\"/blog/pipeline-scanned-pdf-ocr-tables-csv\">Scanned PDF → OCR → Tables → CSV</a>. Sensitive pages? Then <a href=\"/blog/pipeline-merge-compress-redact-protect-pdf\">Merge → Compress → Redact → Protect</a>. Browse all <a href=\"/pdf\">PDF tools</a> or build your own chain in <a href=\"/tool/workflow-builder\">Workflow Builder</a>.</p>"},
{slug:"pipeline-merge-compress-redact-protect-pdf",tool:"pdf-merge",cat:"PDF",title:"1-Click Pipeline: merge, compress, redact and password-protect a PDF",excerpt:"Combine PDFs, shrink them, black out emails, phones, cards, PAN and Aadhaar, then lock with AES-256 \u2014 one tap, all on your device.",mins:6,date:"13 Dec 2026",body:"<p>Sending documents out usually needs four passes: merge the parts, shrink the file, hide personal data, lock it. The <strong>Merge \u2192 Protect</strong> pipeline chains all four. Pick one or more PDFs, set the password when asked, and the rest runs itself.</p><h2>What runs, in order</h2><ol><li><strong>Merge</strong> \u2014 same engine as <a href=\"/tool/pdf-merge\">Merge PDF</a>.</li><li><strong>Compress</strong> \u2014 lossless re-save and metadata strip; deeper shrinking lives in <a href=\"/tool/pdf-compress\">Compress PDF</a>.</li><li><strong>Redact personal data</strong> \u2014 emails, phones, card numbers (Luhn-checked), PAN, Aadhaar (Verhoeff-checked), IFSC, UPI and SSN patterns are found and the affected pages rebuilt as pictures with boxes burned in, so the text is truly gone \u2014 verify any redaction with the redaction checker in <a href=\"/tool/pdf-redact\">Redact PDF</a>.</li><li><strong>Password protect</strong> \u2014 AES-256 via qpdf, like <a href=\"/tool/pdf-protect\">Protect PDF</a>.</li></ol><h2>Worked example</h2><p>Three fictional payslip PDFs merge into one, shrink, have PAN and bank details blacked out, and lock behind a password you share separately. The recipient opens one tidy file; the personal data is not hiding in the text layer.</p><h2>Limits, honestly</h2><ul><li>Pattern redaction catches structured IDs, not every name or address \u2014 review before sending, or use <a href=\"/tool/pdf-redact\">Redact PDF</a> for name/address heuristics and OCR of scans.</li><li>Compression here is lossless-only; image-heavy files shrink more in <a href=\"/tool/pdf-compress\">Compress PDF</a>.</li><li>Forget the password and the file stays locked \u2014 there is no recovery.</li></ul><h2>Related</h2><p>Scanned documents first? <a href=\"/blog/pipeline-scanned-pdf-ocr-tables-csv\">Scanned PDF \u2192 CSV</a>. More in <a href=\"/pdf\">PDF tools</a>; custom chains in <a href=\"/tool/workflow-builder\">Workflow Builder</a>.</p>"},
{slug:"pipeline-invoice-extract-csv-sql",tool:"ai-extract-key",cat:"Business & Finance",title:"1-Click Pipeline: invoice PDF to CSV and SQL, with optional AI extraction",excerpt:"Extract invoice fields and line items to CSV plus ready-to-run SQL. Local extraction by default; your own AI key only if you saved one, disclosed up front.",mins:6,date:"13 Dec 2026",body:"<p>Accounts-payable data trapped in invoice PDFs is a weekly chore. The <strong>Invoice \u2192 CSV + SQL</strong> pipeline reads the invoice, extracts fields and line items, and hands you both a spreadsheet-ready CSV and SQL inserts.</p><h2>What runs, in order</h2><ol><li><strong>Read invoice text</strong> from the PDF text layer.</li><li><strong>Extract fields</strong> \u2014 vendor, invoice number, dates, GSTIN, totals and line items. With a saved key in AI Settings, extraction uses <a href=\"/tool/ai-extract-key\">AI Extract (your key)</a> and the text goes directly to your provider \u2014 disclosed before you pick the file. Without a key, a local extractor runs on-device and the step note says so.</li><li><strong>Build CSV</strong> for <a href=\"/tool/csv-studio\">CSV Studio</a>.</li><li><strong>Build SQL</strong> inserts you can run in <a href=\"/tool/sql-playground\">SQL Playground</a> or your warehouse.</li></ol><h2>Worked example</h2><p>A fictional GST invoice from a stationery vendor becomes one header row plus four line-item rows; the SQL creates the table and inserts them, totals cross-checked against the printed grand total.</p><h2>Limits, honestly</h2><ul><li>Scanned invoices have no text layer \u2014 run <a href=\"/blog/pipeline-scanned-pdf-ocr-tables-csv\">Scanned PDF \u2192 CSV</a> or <a href=\"/tool/ocr\">OCR</a> first.</li><li>AI extraction quality depends on your provider/model; local extraction is pattern-based. Always eyeball totals.</li><li>Creating invoices instead? <a href=\"/tool/gst-invoice\">GST Invoice Generator</a>.</li></ul><h2>Related</h2><p>Clean and chart the result with <a href=\"/blog/pipeline-csv-clean-chart-pdf-report\">CSV \u2192 PDF report</a>. Browse <a href=\"/business-finance\">Business &amp; Finance tools</a>.</p>"},
{slug:"pipeline-image-compress-convert-pdf",tool:"image-compress",cat:"Images",title:"1-Click Pipeline: image to a tidy PDF, compressed and converted",excerpt:"Shrink a photo, convert it to an efficient format, and wrap it in a fitted A4 PDF \u2014 one tap, on your device.",mins:6,date:"13 Dec 2026",body:"<p>Portals that demand 'PDF under 200 KB' turn a simple photo into three chores. The <strong>Image \u2192 PDF</strong> pipeline caps the image at 1600px, converts to WebP (JPEG fallback), and places it on a fitted A4 page.</p><h2>What runs, in order</h2><ol><li><strong>Load image</strong> \u2014 any common format.</li><li><strong>Compress</strong> \u2014 like <a href=\"/tool/image-compress\">Image Compressor</a>, sized for documents not billboards.</li><li><strong>Convert format</strong> \u2014 WebP where supported.</li><li><strong>Build PDF</strong> \u2014 the <a href=\"/tool/jpg-pdf\">Image to PDF</a> step, fitted with margins.</li></ol><h2>Worked example</h2><p>A fictional 4 MB phone photo of a certificate becomes a ~180 KB one-page PDF that uploads first try \u2014 no account, no watermark, nothing sent to a server.</p><h2>Limits, honestly</h2><ul><li>One image per run; batches belong in <a href=\"/tool/jpg-pdf\">Image to PDF</a> or <a href=\"/tool/pdf-studio\">PDF Studio</a>.</li><li>Need the background gone first? <a href=\"/tool/img-bgremove\">Background Remover</a>, then run the pipeline on the result.</li><li>Print-grade quality: keep the original; this pipeline optimises for sharing.</li></ul><h2>Related</h2><p>Several documents to lock down? <a href=\"/blog/pipeline-merge-compress-redact-protect-pdf\">Merge \u2192 Protect</a>. Browse <a href=\"/images\">Image tools</a>.</p>"},
{slug:"pipeline-resume-ats-jd-match-cover-letter",tool:"resume-builder",cat:"Productivity",title:"1-Click Pipeline: r\u00e9sum\u00e9 ATS check, job-description match, tailoring and cover letter",excerpt:"Import your r\u00e9sum\u00e9, check ATS basics, match it against a job description with weighted must-haves, tailor by reordering only, and draft a cover letter \u2014 local by default.",mins:6,date:"13 Dec 2026",body:"<p>Tailoring a r\u00e9sum\u00e9 per application is where good candidates lose evenings. The <strong>R\u00e9sum\u00e9 pipeline</strong> opens <a href=\"/tool/resume-builder\">R\u00e9sum\u00e9 Builder</a> Match &amp; Pipelines: import PDF, DOCX, TXT or JSON, then one button runs the chain.</p><h2>What runs, in order</h2><ol><li><strong>ATS check</strong> \u2014 parse-safe structure across 15 templates, 10 of them ATS-labelled.</li><li><strong>JD match</strong> \u2014 paste the job description; recognised skills are weighted must-have vs nice-to-have, and evidenced experience counts more than a skills-list mention. The score is coverage against that JD, honestly labelled \u2014 not a guaranteed ATS score.</li><li><strong>Tailor</strong> \u2014 reorders what you already have toward the JD. Missing skills are listed, never inserted: the pipeline will not invent experience.</li><li><strong>Cover letter</strong> drafted from your real bullets.</li><li><strong>Export</strong> PDF, DOCX, TXT or JSON.</li></ol><h2>AI, only if you want it</h2><p>Matching is fully local. Optional deeper analysis uses your own key via <a href=\"/tool/ai-extract-key\">AI tools (your key)</a> \u2014 disclosed before anything is sent, and the prompt forbids inventing skills or metrics.</p><h2>Worked example</h2><p>A fictional data-engineer r\u00e9sum\u00e9 against a Snowflake/dbt JD: must-have coverage 8 of 10, Airflow evidenced only in skills, two bullets reordered up, cover letter naming the matched projects. The gaps list tells you what to learn or evidence \u2014 truthfully.</p><h2>Related</h2><p>Other chains: <a href=\"/blog/pipeline-invoice-extract-csv-sql\">Invoice \u2192 CSV + SQL</a>, <a href=\"/blog/pipeline-scanned-pdf-ocr-tables-csv\">Scanned PDF \u2192 CSV</a>. Build custom flows in <a href=\"/tool/workflow-builder\">Workflow Builder</a>.</p>"},
{slug:"pipeline-csv-clean-chart-pdf-report",tool:"csv-studio",cat:"Data & Formats",title:"1-Click Pipeline: CSV to a clean charted PDF report",excerpt:"Trim, dedupe and repair headers, aggregate and chart the numbers, and download a one-page PDF report \u2014 one tap, on your device.",mins:6,date:"13 Dec 2026",body:"<p>A raw CSV export is rarely shareable. The <strong>CSV \u2192 PDF report</strong> pipeline cleans it, charts the numeric columns, and produces a one-page report you can send as-is.</p><h2>What runs, in order</h2><ol><li><strong>Read CSV</strong> (TSV too).</li><li><strong>Clean rows</strong> \u2014 trim whitespace, drop exact duplicates, repair blank/duplicate headers, with counts of what changed. Deeper cleaning lives in <a href=\"/tool/csv-studio\">CSV Studio</a>.</li><li><strong>Chart numbers</strong> \u2014 aggregation over the numeric columns.</li><li><strong>Build PDF report</strong> \u2014 summary, chart and sample rows on one page.</li></ol><h2>Worked example</h2><p>A fictional monthly sales export with duplicate rows and padded headers becomes a clean report: totals by category charted, duplicates removed and counted, ready for a manager who will never open the raw file. Want to query instead? <a href=\"/tool/sql-playground\">SQL Playground</a> and <a href=\"/tool/csv-sql\">CSV to SQL</a> take it further; columnar files belong in <a href=\"/tool/parquet-viewer\">Parquet Viewer</a>.</p><h2>Limits, honestly</h2><ul><li>Cleaning is conservative \u2014 it will not guess that 'N/A' means zero.</li><li>One chart, one page by design; dashboards belong in <a href=\"/tool/csv-studio\">CSV Studio</a>.</li><li>Messy nested JSON? Flatten first in <a href=\"/tool/json-studio\">JSON Studio</a>.</li></ul><h2>Related</h2><p>Get data in with <a href=\"/blog/pipeline-scanned-pdf-ocr-tables-csv\">Scanned PDF \u2192 CSV</a> or <a href=\"/blog/pipeline-invoice-extract-csv-sql\">Invoice \u2192 CSV + SQL</a>. Browse <a href=\"/data-formats\">Data &amp; Formats tools</a>.</p>"},
{"slug": "pipeline-photos-pdf-album", "tool": "workflow-builder", "cat": "Pipelines", "title": "Photos to a PDF album in one tap", "excerpt": "Batch photos become one captioned A4 PDF album, resized on your device.", "mins": 4, "date": "13 Dec 2026", "body": "<p>Open <a href=\"/page/pipelines\">1-Click Pipelines</a> and choose <strong>Photos → PDF album</strong>, then pick up to 50 photos. Each photo is resized to at most 1600 pixels on its long side, compressed as JPEG and placed one per A4 page — landscape photos get landscape pages — with the file name as a caption. The result is a single <strong>photo-album.pdf</strong> that is easy to email, archive or print.</p>\n<h3>Why resize first?</h3><p>Phone photos are often 4000 pixels wide and several megabytes each. Fifty of them in a PDF would be a huge file that mail servers reject, while 1600 pixels still looks sharp on screen and prints well at A4. Resizing and PDF building both happen in your browser; nothing is uploaded.</p>\n<h3>Honest limits</h3><p>HEIC/HEIF photos only work if your browser can decode them (Safari usually can; many other browsers cannot) — convert those first with <a href=\"/tool/image-convert\">Image Convert</a>. Transparency becomes white, animated images keep only the first frame, and the caption is the file name, so rename files first if you want meaningful captions. For one photo at full size use <a href=\"/tool/jpg-pdf\">JPG to PDF</a>; to shrink photos without a PDF use <a href=\"/tool/image-compress\">Image Compress</a>.</p>\n<h3>FAQ</h3><p><strong>Are my photos uploaded?</strong> No, the whole chain runs on this device. <strong>Can I reorder pages?</strong> Pages follow the order you picked the files; re-pick in order, or reorder afterwards with <a href=\"/tool/pdf-extract-pages\">Extract PDF Pages</a> tools.</p>"},
{"slug": "pipeline-pdf-pages-images-zip", "tool": "workflow-builder", "cat": "Pipelines", "title": "PDF pages to images, zipped, in one tap", "excerpt": "Every PDF page rendered to a JPEG at about 150 dpi and packed into one ZIP.", "mins": 4, "date": "13 Dec 2026", "body": "<p>Choose <strong>PDF → Images ZIP</strong> on <a href=\"/page/pipelines\">1-Click Pipelines</a> and pick a PDF. Every page is rendered to a JPEG at about 150 dpi, named <em>name-page-001.jpg</em>, <em>name-page-002.jpg</em> and so on, and downloaded as one ZIP. It is the quick route when a form, portal or chat app wants pictures instead of a PDF.</p>\n<h3>What 150 dpi means</h3><p>An A4 page becomes roughly 1240×1754 pixels — readable on screen and fine for most uploads, but not print-sharp. For a single page at higher quality use the standalone <a href=\"/tool/pdf-jpg\">PDF to JPG</a> tool instead.</p>\n<h3>Honest limits</h3><p>Pages become pictures: text in the images is no longer selectable or searchable, and links and form fields disappear. The pipeline renders at most the first 100 pages and says so in its progress note if your PDF is longer. A password-protected PDF must be unlocked first with <a href=\"/tool/pdf-protect\">Protect / Unlock PDF</a>. Everything runs on this device; the PDF is never uploaded.</p>\n<h3>FAQ</h3><p><strong>Why JPEG, not PNG?</strong> Much smaller files for scanned and photographic pages. <strong>Need the text back?</strong> Run the scanned-PDF OCR pipeline from the same <a href=\"/page/pipelines\">pipelines page</a>.</p>"},
{"slug": "pipeline-batch-images-resize-zip", "tool": "workflow-builder", "cat": "Pipelines", "title": "Batch-resize images and download one ZIP", "excerpt": "Resize up to 100 images to 1600 px, convert to JPEG, one ZIP download.", "mins": 4, "date": "13 Dec 2026", "body": "<p>Choose <strong>Batch images → ZIP</strong> on <a href=\"/page/pipelines\">1-Click Pipelines</a> and pick up to 100 images. Each is resized to at most 1600 pixels on the long side — smaller images are never enlarged — converted to JPEG, and packed into <strong>images-resized.zip</strong>. Duplicate names are kept apart automatically (<em>a.jpg</em>, <em>a (2).jpg</em>).</p>\n<h3>When this is the right size</h3><p>1600 pixels suits listings, blogs, documents and messaging while typically cutting phone photos to a fraction of their original size. Need an exact width or another format? The standalone <a href=\"/tool/batch-image\">Batch Image Processor</a> and <a href=\"/tool/image-resize\">Image Resize</a> tools give you those controls.</p>\n<h3>Honest limits</h3><p>JPEG has no transparency, so transparent areas become white — keep PNG originals if that matters. Animated GIF/WebP files keep only the first frame. HEIC photos only work if your browser can decode them. Metadata such as location is not carried into the resized copies, which is usually a privacy plus. All processing is on this device.</p>\n<h3>FAQ</h3><p><strong>Will quality drop?</strong> Slightly, from JPEG compression at a high quality setting; keep originals for print. <strong>Want a PDF instead?</strong> Use the Photos → PDF album pipeline.</p>"},
{"slug": "pipeline-sign-flatten-protect-pdf", "tool": "workflow-builder", "cat": "Pipelines", "title": "Sign, flatten and password-protect a PDF in one chain", "excerpt": "Typed signature, flattened form fields and a password — with the limits stated plainly.", "mins": 4, "date": "13 Dec 2026", "body": "<p>Choose <strong>Sign → Flatten → Protect PDF</strong> on <a href=\"/page/pipelines\">1-Click Pipelines</a>, pick the PDF and set a password. The chain then pauses and asks for your signature: type your name, choose the first, last or every page, and pick a corner. It stamps the typed signature, flattens any fillable form fields so they can no longer be edited, and locks the result with your password using 256-bit encryption.</p>\n<h3>What a typed signature is — and is not</h3><p>It is a visual mark, like signing with a pen image. It is <strong>not</strong> a cryptographic digital signature: it carries no certificate, proves nothing about who signed, and shows no tamper evidence. For contracts that need certified signing, use a proper signing service. For a drawn or image signature, the standalone <a href=\"/tool/pdf-sign\">Sign PDF</a> tool offers more; <a href=\"/tool/pdf-flatten\">Flatten PDF</a> and <a href=\"/tool/pdf-protect\">Protect PDF</a> do the later steps individually.</p>\n<h3>Honest limits</h3><p>Typed signatures support plain Latin letters only in this pipeline. Flattening is one-way — keep the original if anyone must edit the form again. If you forget the password, Stackpile cannot recover it; the encryption is real. Everything runs on this device and the password never leaves it.</p>\n<h3>FAQ</h3><p><strong>No form fields?</strong> The chain says so and simply signs and protects. <strong>Same password to open and edit?</strong> Yes, one password is used for both.</p>"},
{"slug": "pipeline-split-pdf-bookmarks-zip", "tool": "workflow-builder", "cat": "Pipelines", "title": "Split a PDF by its bookmarks into a ZIP of sections", "excerpt": "One named PDF per top-level bookmark, pages copied untouched.", "mins": 4, "date": "13 Dec 2026", "body": "<p>Choose <strong>Split by bookmarks → ZIP</strong> on <a href=\"/page/pipelines\">1-Click Pipelines</a> and pick a PDF. The chain reads the document outline — the bookmarks a PDF reader shows in its sidebar — cuts at every top-level bookmark, and downloads one PDF per section, named from the bookmark titles, in a single ZIP. Pages before the first bookmark are kept as a <em>Front matter</em> part rather than dropped.</p>\n<h3>Why bookmarks beat page ranges</h3><p>Chapter boundaries are already recorded in the file, so there is nothing to count or mistype, and section names come from the document itself. Pages are copied untouched, so text stays selectable and quality is unchanged.</p>\n<h3>Honest limits</h3><p>If the PDF has no bookmarks, this pipeline cannot run — headings that merely look like chapters are not detected, and it will tell you so instead of guessing. Only top-level bookmarks cut; nested sub-bookmarks stay inside their section. For level-2 cuts, text-search splits or page ranges, use <a href=\"/tool/pdf-split-bookmark\">Split by Bookmarks</a> or the full <a href=\"/tool/pdf-split\">Split PDF</a> tool, and add an outline first with <a href=\"/tool/pdf-bookmarks\">PDF Bookmarks</a> if your file has none. Splitting happens on this device.</p>\n<h3>FAQ</h3><p><strong>Duplicate chapter names?</strong> Files are numbered, so nothing overwrites. <strong>Bookmarks pointing nowhere?</strong> Unresolvable entries are skipped and reported.</p>"},
{"slug": "pipeline-passport-photo-print-sheet", "tool": "workflow-builder", "cat": "Pipelines", "title": "Passport photo to an A4 print sheet", "excerpt": "Centre-crop to 35×45 mm and tile copies on A4 — print at 100%.", "mins": 4, "date": "13 Dec 2026", "body": "<p>Choose <strong>Passport photo → Print sheet</strong> on <a href=\"/page/pipelines\">1-Click Pipelines</a> and pick one portrait photo. It is centre-cropped to the 35×45 mm ratio used for passports and IDs in India, the UK and much of Europe, then tiled with cutting guides on an A4 sheet — up to 20 copies — ready for a home printer or a print shop.</p>\n<h3>Printing correctly</h3><p>Print at <strong>100% / Actual size</strong>, never “Fit to page”, or every copy will be slightly the wrong size. Measure one printed copy with a ruler: it should be 35 mm wide and 45 mm tall. Glossy photo paper gives the closest result to a studio print.</p>\n<h3>Honest limits</h3><p>This pipeline does a centre crop only. There is no face detection, no background removal and no check against any authority's official specification — head size, background colour, expression and recency rules are yours to confirm, and a rejected photo is still possible. If your head is off-centre, crop first with <a href=\"/tool/img-crop\">Image Crop</a>, or use the dedicated <a href=\"/tool/passport-photo\">Passport Photo</a> tool for more control. Your photo is processed on this device and never uploaded.</p>\n<h3>FAQ</h3><p><strong>Different size needed?</strong> Some countries use 2×2 inches; this sheet is 35×45 mm only. <strong>Blurry print?</strong> Start from the highest-resolution original you have.</p>"},
{"slug": "pipeline-product-photo-bg-marketplace-sizes-zip", "tool": "workflow-builder", "cat": "Pipelines", "title": "Product Photo to Marketplace Sizes in One Tap (Plain Background Removed, ZIP Out)", "excerpt": "Key out a plain or white product background on your device, fit Amazon, Shopify, eBay and Etsy sizes, and download one ZIP. Colour key, not AI — busy backgrounds need the AI remover.", "mins": 5, "date": "13 Dec 2026", "body": "<p>Key out a plain or white product background on your device, fit Amazon, Shopify, eBay and Etsy sizes, and download one ZIP. Colour key, not AI — busy backgrounds need the AI remover.</p><h2>What runs, in order</h2><ol><li>Load photo</li><li>Remove plain background (colour key)</li><li>Marketplace sizes</li><li>Build ZIP</li></ol><h2>Limits, honestly</h2><ul><li>Colour-key only: works on plain/white backgrounds, not busy scenes, hair or glass.</li><li>Sizes are contain-fit with padding, never cropped or stretched.</li><li>Check marketplace rules for your category before uploading.</li></ul><h2>Related</h2><ul><li><a href=\"/page/pipelines\">All 1-click pipelines</a></li><li><a href=\"/tool/ai-bgremove\">AI Background Removal (busy backgrounds)</a></li><li><a href=\"/tool/img-bgremove\">Background Remover (Colour Key) with sliders</a></li><li><a href=\"/tool/social-sizer\">Social Platform Sizer</a></li><li><a href=\"/tool/image-resize\">Image Resizer</a></li><li><a href=\"/blog/pipeline-logo-favicon-og-brand-kit-zip\">Logo to brand kit ZIP</a></li><li><a href=\"/page/pipelines\">All 1-click pipelines</a></li></ul>"},
{"slug": "pipeline-logo-favicon-og-brand-kit-zip", "tool": "workflow-builder", "cat": "Pipelines", "title": "Logo to Favicon, OG Image and Brand Kit ZIP in One Tap", "excerpt": "From one logo image: favicons, apple-touch and Android icons, a 1200x630 OG image, a web manifest and the HTML snippet, in one ZIP made on your device.", "mins": 5, "date": "13 Dec 2026", "body": "<p>From one logo image: favicons, apple-touch and Android icons, a 1200x630 OG image, a web manifest and the HTML snippet, in one ZIP made on your device.</p><h2>What runs, in order</h2><ol><li>Load logo</li><li>Icon sizes</li><li>OG image + manifest</li><li>Build ZIP</li></ol><h2>Limits, honestly</h2><ul><li>Start from the largest square logo you have; small sources soften at 512px.</li><li>Contain-fit with padding — a wide wordmark will sit small in square icons.</li><li>Edit site.webmanifest name/theme colours after download.</li></ul><h2>Related</h2><ul><li><a href=\"/page/pipelines\">All 1-click pipelines</a></li><li><a href=\"/tool/favicon-set\">Favicon Set Generator (includes favicon.ico)</a></li><li><a href=\"/tool/og-image-gen\">Open Graph Image Generator</a></li><li><a href=\"/tool/social-image-maker\">Social Image Maker</a></li><li><a href=\"/blog/pipeline-product-photo-bg-marketplace-sizes-zip\">Product photo to marketplace sizes</a></li><li><a href=\"/page/pipelines\">All 1-click pipelines</a></li></ul>"},
{"slug": "pipeline-excel-clean-chart-pdf-report", "tool": "workflow-builder", "cat": "Pipelines", "title": "Excel to Clean Chart and PDF Report in One Tap", "excerpt": "Read the first sheet of an XLSX or CSV, clean empty and duplicate rows, chart and pivot the numbers, and download a PDF report plus the cleaned CSV — all on your device.", "mins": 5, "date": "13 Dec 2026", "body": "<p>Read the first sheet of an XLSX or CSV, clean empty and duplicate rows, chart and pivot the numbers, and download a PDF report plus the cleaned CSV — all on your device.</p><h2>What runs, in order</h2><ol><li>Read spreadsheet</li><li>Clean rows</li><li>Chart + pivot</li><li>Build PDF report</li></ol><h2>Limits, honestly</h2><ul><li>First sheet only; values only, formulas are read as their last calculated values.</li><li>Chart = first column labels, first mostly-numeric column summed per label, top 12.</li><li>Check totals against your source before sharing the report.</li></ul><h2>Related</h2><ul><li><a href=\"/page/pipelines\">All 1-click pipelines</a></li><li><a href=\"/tool/xlsx-csv\">Excel (XLSX) to CSV</a></li><li><a href=\"/tool/csv-pivot\">CSV Pivot Table Generator</a></li><li><a href=\"/tool/csv-charts\">CSV Charts</a></li><li><a href=\"/tool/csv-profile\">CSV Profiler</a></li><li><a href=\"/blog/pipeline-merge-excel-csv-dedupe-summary\">Merge Excel/CSV, dedupe, summary</a></li><li><a href=\"/page/pipelines\">All 1-click pipelines</a></li></ul>"},
{"slug": "pipeline-merge-excel-csv-dedupe-summary", "tool": "workflow-builder", "cat": "Pipelines", "title": "Merge Excel and CSV Files, Dedupe, and Get a Summary in One Tap", "excerpt": "Merge several Excel/CSV exports with columns matched by header name, drop duplicate rows, and download the merged CSV with a per-file summary. Nothing leaves your device.", "mins": 5, "date": "13 Dec 2026", "body": "<p>Merge several Excel/CSV exports with columns matched by header name, drop duplicate rows, and download the merged CSV with a per-file summary. Nothing leaves your device.</p><h2>What runs, in order</h2><ol><li>Read files</li><li>Merge by header</li><li>Dedupe rows</li><li>Summary + download</li></ol><h2>Limits, honestly</h2><ul><li>Headers must mean the same thing across files; renamed columns become separate columns.</li><li>Dedupe is exact after trim/case-folding — near-duplicates with typos survive.</li><li>A _source column records which file each row came from.</li></ul><h2>Related</h2><ul><li><a href=\"/page/pipelines\">All 1-click pipelines</a></li><li><a href=\"/tool/csv-dedupe\">CSV Dedupe and Clean</a></li><li><a href=\"/tool/csv-profile\">CSV Profiler</a></li><li><a href=\"/tool/oc-csv-xlsx\">CSV to XLSX</a></li><li><a href=\"/blog/pipeline-excel-clean-chart-pdf-report\">Excel to PDF report</a></li><li><a href=\"/blog/pipeline-gst-invoices-gstr1-summary-checklist\">GST invoices to GSTR-1 summary</a></li><li><a href=\"/page/pipelines\">All 1-click pipelines</a></li></ul>"},
{"slug": "pipeline-receipts-expense-report-xlsx", "tool": "workflow-builder", "cat": "Pipelines", "title": "Receipts to Expense Report XLSX in One Tap", "excerpt": "Drop receipt PDFs or photos, extract date, vendor and total from each on your device, see totals by vendor and month, and download an expense XLSX plus CSV.", "mins": 5, "date": "13 Dec 2026", "body": "<p>Drop receipt PDFs or photos, extract date, vendor and total from each on your device, see totals by vendor and month, and download an expense XLSX plus CSV.</p><h2>What runs, in order</h2><ol><li>Read receipts</li><li>Extract fields</li><li>Totals by vendor/month</li><li>Build expense file</li></ol><h2>Limits, honestly</h2><ul><li>Local pattern extract, not AI: faded or unusual receipts may miss the total — those are flagged, never guessed.</li><li>Dates read as DD/MM/YYYY for month grouping; check ambiguous dates.</li><li>Verify every total before submitting a claim.</li></ul><h2>Related</h2><ul><li><a href=\"/page/pipelines\">All 1-click pipelines</a></li><li><a href=\"/tool/expense-report\">Expense Report Builder</a></li><li><a href=\"/tool/expense-tracker\">Expense Tracker</a></li><li><a href=\"/tool/invoice-gen\">Invoice Generator</a></li><li><a href=\"/blog/pipeline-gst-invoices-gstr1-summary-checklist\">GST invoices to GSTR-1 summary</a></li><li><a href=\"/page/pipelines\">All 1-click pipelines</a></li></ul>"},
{"slug": "pipeline-gst-invoices-gstr1-summary-checklist", "tool": "workflow-builder", "cat": "Pipelines", "title": "GST Invoices to GSTR-1 Summary and Filing Checklist in One Tap", "excerpt": "Summarise outward GST invoices from Excel/CSV into B2B, B2C and rate-wise totals, with duplicate invoice, GSTIN checksum and cross-foot flags, plus a filing checklist.", "mins": 5, "date": "13 Dec 2026", "body": "<p>Summarise outward GST invoices from Excel/CSV into B2B, B2C and rate-wise totals, with duplicate invoice, GSTIN checksum and cross-foot flags, plus a filing checklist.</p><h2>What runs, in order</h2><ol><li>Read invoices</li><li>Validate GSTINs + dupes</li><li>B2B/B2C + rate summary</li><li>Checklist + download</li></ol><h2>Limits, honestly</h2><ul><li>Summary and checklist only — this is NOT the GSTR-1 JSON upload file for the portal.</li><li>Credit/debit notes, HSN summary and document series still need portal entry.</li><li>Verify every figure against your books before filing.</li></ul><h2>Related</h2><ul><li><a href=\"/page/pipelines\">All 1-click pipelines</a></li><li><a href=\"/tool/gst-filing\">GST Filing Prep (GSTR-1 Summary)</a></li><li><a href=\"/tool/gst-invoice\">GST Invoice Generator</a></li><li><a href=\"/tool/gst-calc\">GST Calculator</a></li><li><a href=\"/blog/pipeline-merge-excel-csv-dedupe-summary\">Merge Excel/CSV, dedupe, summary</a></li><li><a href=\"/blog/pipeline-receipts-expense-report-xlsx\">Receipts to expense report</a></li><li><a href=\"/page/pipelines\">All 1-click pipelines</a></li></ul>"},
{"slug": "pipeline-json-schema-mock-data-ddl", "tool": "json-schema", "cat": "Data & Formats", "title": "1-Click Pipeline: JSON to schema, mock data and SQL DDL", "excerpt": "Drop in a JSON sample and get an inferred JSON Schema, deterministic mock rows, and Postgres plus Snowflake DDL in one ZIP — all on your device.", "mins": 6, "date": "13 Dec 2026", "body": "<p>An API response lands in your inbox and three chores follow: document its shape, invent test rows, and create the table. The <strong>JSON → Schema → Mock → DDL</strong> pipeline on the <a href=\"/page/pipelines\">1-Click Pipelines page</a> does all three in one tap.</p><h2>How the chain runs</h2><p>Pick a <code>.json</code> file — an object or an array of objects. The pipeline infers a <a href=\"/tool/json-schema\">JSON Schema</a> (draft 2020-12) from every element, so a field present in all rows becomes <code>required</code> and mixed integer/number values widen to <code>number</code>. Dates, timestamps and emails are detected by format. It then generates 20 mock rows from that schema. The mock generator is seeded from your file name, so the same file always produces the same rows — handy when a test fixture must not drift between runs. Finally it writes <code>CREATE TABLE</code> DDL for PostgreSQL and Snowflake and packs schema, mock JSON, DDL and a README into one ZIP.</p><h2>Honest limits</h2><p>The schema is only as good as the sample: a field that is always null in your file infers as <code>null</code>, and nested objects or arrays become <code>JSONB</code>/<code>VARIANT</code> columns rather than flattened tables. Mock values are plausible shapes, not realistic business data — names and emails are invented. Review the DDL before running it anywhere that matters.</p><h2>Related tools</h2><p>Validate a document against the generated schema with <a href=\"/tool/json-schema\">JSON Schema</a>, shape ad-hoc test data in <a href=\"/tool/mock-data\">Mock Data</a>, convert between schema dialects with <a href=\"/tool/schema-converter\">Schema Converter</a>, or turn existing JSON rows into inserts with <a href=\"/tool/json-sql\">JSON to SQL</a>. Coming from a spreadsheet instead? The <a href=\"/blog/pipeline-csv-dq-profile-parquet-sql\">CSV DQ pipeline</a> profiles and types tabular data the same way.</p>"},
{"slug": "pipeline-csv-dq-profile-parquet-sql", "tool": "csv-profile", "cat": "Data & Formats", "title": "1-Click Pipeline: CSV data-quality profile, typed export and SQL", "excerpt": "Profile a CSV for nulls, duplicates and inferred types, export typed data with a DQ report and DDL — and an honest note on why it is NDJSON, not Parquet, today.", "mins": 6, "date": "13 Dec 2026", "body": "<p>Before a CSV becomes a table, someone has to answer: how many rows, what is empty, what repeats, and what type is each column really? The <strong>CSV → DQ → Typed data → SQL</strong> pipeline on the <a href=\"/page/pipelines\">1-Click Pipelines page</a> answers in one tap and packs the evidence.</p><h2>What you get</h2><p>A data-quality report (Markdown) with per-column inferred type, null count and percentage, distinct count, and min/max for numeric columns, plus flags for mostly-empty columns, constant columns, id-looking columns that repeat, and exact duplicate rows. Alongside it: PostgreSQL DDL built from the profile (<code>NOT NULL</code> only where the sample truly has no nulls) and a typed export where numbers are numbers and booleans are booleans, not strings.</p><h2>Why NDJSON, not Parquet — stated plainly</h2><p>Stackpile can <em>read</em> Parquet in the <a href=\"/tool/parquet-viewer\">Parquet Viewer</a>, but it does not bundle a Parquet <em>writer</em> yet. Rather than hand you a file named <code>.parquet</code> that is not really Parquet, the pipeline includes typed NDJSON (one JSON object per row) and labels it a fallback in the step note and the pack README, with the one-line DuckDB command to convert it. If a writer ships later, the same pipeline will emit real <code>.parquet</code> automatically.</p><h2>Related tools</h2><p>Dig deeper with <a href=\"/tool/csv-profile\">CSV Profile</a>, clean and chart instead via the <a href=\"/blog/pipeline-csv-clean-chart-pdf-report\">CSV to PDF report pipeline</a>, generate warehouse DQ checks with <a href=\"/tool/dq-sql-gen\">DQ SQL Generator</a>, or convert rows to inserts with <a href=\"/tool/csv-sql\">CSV to SQL</a>.</p>"},
{"slug": "pipeline-sql-to-dbt-model-tests", "tool": "dbt-model", "cat": "Data Engineering", "title": "1-Click Pipeline: turn a SQL query into a dbt model with tests", "excerpt": "Wrap a SELECT as a dbt model with source() placeholders, a schema.yml with name-suggested tests, and singular tests — ZIP ready for your dbt project.", "mins": 6, "date": "13 Dec 2026", "body": "<p>Every dbt model starts life as a query someone ran by hand. The <strong>SQL → dbt model + tests</strong> pipeline on the <a href=\"/page/pipelines\">1-Click Pipelines page</a> does the wrapping: save your <code>SELECT</code> as a <code>.sql</code> file, run the pipeline, and download a ZIP with <code>models/</code> and <code>tests/</code> folders ready to copy into a project.</p><h2>What the chain does</h2><p>It parses the query's output columns (aliases respected, top-level commas only, so function arguments do not split columns), replaces literal <code>FROM</code>/<code>JOIN</code> table names with <code>{{ source('raw', '…') }}</code> placeholders, and adds a <code>materialized='table'</code> config. The generated <code>schema.yml</code> lists each column and suggests tests from names: <code>id</code> and <code>*_id</code> columns get <code>unique</code> + <code>not_null</code>, timestamp-like columns get <code>not_null</code>. Two singular tests check for duplicate ids and an empty model.</p><h2>What you must still do</h2><p>The suggestions are exactly that — suggestions. A foreign key named <code>customer_id</code> repeats legitimately and would fail <code>unique</code>; delete or adjust tests before committing. Point <code>source('raw', …)</code> at your real source definition, or swap in <code>ref()</code> for upstream models. A <code>SELECT *</code> query produces a model but no column tests, and the YAML says why: list columns explicitly and re-run.</p><h2>Related tools</h2><p>Build models interactively in <a href=\"/tool/dbt-model\">dbt Model</a>, author YAML in <a href=\"/tool/dbt-schema\">dbt Schema</a>, explore test patterns in <a href=\"/tool/dbt-tests\">dbt Tests</a>, and profile the source data first with the <a href=\"/blog/pipeline-csv-dq-profile-parquet-sql\">CSV DQ pipeline</a>.</p>"},
{"slug": "pipeline-notes-pdf-docx-slides", "tool": "md-pdf", "cat": "Productivity", "title": "1-Click Pipeline: notes to PDF, Word document and slides", "excerpt": "Markdown or text notes become a PDF, a DOCX and a PPTX slide deck in one ZIP. Headings become sections and slides; everything runs on your device.", "mins": 5, "date": "13 Dec 2026", "body": "<p>Meeting notes usually need to exist three times: a PDF to share, a Word file someone can edit, and slides for the room. The <strong>Notes → PDF + DOCX + Slides</strong> pipeline on the <a href=\"/page/pipelines\">1-Click Pipelines page</a> produces all three from one <code>.md</code> or <code>.txt</code> file.</p><h2>How structure carries over</h2><p>Headings (<code>#</code>, <code>##</code>, <code>###</code>) become sections in the PDF and DOCX and one slide each in the deck; lines under a heading become paragraphs and slide bullets. No headings? The whole file becomes a single section, so plain text still works. The three files, plus a README, arrive as one ZIP. The PDF is built with the same on-device engine as the other pipelines, the DOCX with Stackpile's office writer, and the deck with its slide writer — nothing is uploaded.</p><h2>Honest limits</h2><p>This is a faithful structural conversion, not a design pass: no themes beyond the default slide layout, no images carried over, and very long bullets stay long. If an engine is not loaded on the page, that format is replaced by a clearly labelled HTML or Markdown-outline fallback inside the ZIP rather than failing the whole chain — re-run from the pipelines page for native files.</p><h2>Related tools</h2><p>Convert single formats with <a href=\"/tool/md-pdf\">Markdown to PDF</a>, <a href=\"/tool/pdf-to-docx\">PDF to DOCX</a> and <a href=\"/tool/pdf-pptx\">PDF to PPTX</a>. Studying from the same notes? The <a href=\"/blog/pipeline-lecture-notes-flashcards-quiz\">flashcards and quiz pipeline</a> reads the identical file.</p>"},
{"slug": "pipeline-lecture-notes-flashcards-quiz", "tool": "flashcard-maker", "cat": "Students", "title": "1-Click Pipeline: lecture notes to flashcards and a quiz", "excerpt": "Definitions are extracted from your notes into Anki-ready flashcards and a multiple-choice quiz with answer key. Extractive and local — nothing is invented.", "mins": 5, "date": "13 Dec 2026", "body": "<p>Revision works when it is active: cards you flip and questions you answer. The <strong>Lecture notes → Flashcards + Quiz</strong> pipeline on the <a href=\"/page/pipelines\">1-Click Pipelines page</a> builds both from one notes file, on your device.</p><h2>How extraction works</h2><p>The pipeline reads definition-shaped lines — <code>Term: definition</code>, <code>Term — definition</code>, and <code>Term is/means …</code> — plus each heading with the first line under it. Every card's back is your own sentence, verbatim. Flashcards download as an Anki-importable TSV (front, tab, back) and a CSV. The quiz asks “What is <em>term</em>?” with the correct definition and three distractors drawn from your other cards, shuffled deterministically, with an answer key at the end of the Markdown file and a JSON version for other tools.</p><h2>Honest limits</h2><p>There is no AI in this chain and nothing is paraphrased or invented — which also means vague notes make vague cards. If fewer than two definitions are found, the pipeline stops and tells you the formats it understands instead of padding the deck. Skim the answer key before sharing the quiz; a distractor can occasionally also be true.</p><h2>Related tools</h2><p>Author cards by hand in <a href=\"/tool/flashcard-maker\">Flashcard Maker</a>, turn the same notes into documents with the <a href=\"/blog/pipeline-notes-pdf-docx-slides\">notes to PDF/DOCX/slides pipeline</a>, or transcribe the lecture recording first with the <a href=\"/blog/pipeline-audio-transcribe-srt-subtitles\">audio to SRT pipeline</a> and feed the transcript in.</p>"},
{"slug": "pipeline-audio-transcribe-srt-subtitles", "tool": "ai-whisper", "cat": "AI Tools", "title": "1-Click Pipeline: audio to transcript and SRT subtitles", "excerpt": "Whisper transcribes on your device — model downloads only when you run it — and you get SRT, VTT and a plain transcript in one ZIP. Audio is never uploaded.", "mins": 6, "date": "13 Dec 2026", "body": "<p>Captions, searchable transcripts and quotable text all start with speech-to-text. The <strong>Audio → Transcript + SRT</strong> pipeline on the <a href=\"/page/pipelines\">1-Click Pipelines page</a> runs OpenAI's Whisper model entirely in your browser: pick an MP3, WAV, M4A, OGG, WebM or FLAC file, run the chain, and download a ZIP with <code>.srt</code> and <code>.vtt</code> subtitles plus a plain-text transcript.</p><h2>Privacy and downloads, plainly</h2><p>Your audio never leaves the device. The one download is the Whisper model itself (the tiny English model is about 39 MB), and it starts only when you press Run — not when the page opens and not when you choose the file. Long recordings are transcribed in overlapping chunks and stitched back together, so a full lecture works; it simply takes a while on modest hardware.</p><h2>Honest limits</h2><p>Timestamps are per transcription chunk (roughly 28-second windows), not per word — good for captions and search, not frame-exact editing. Small models mishear names, numbers and accented speech; proofread before publishing, and use the <a href=\"/tool/ai-whisper\">Audio Transcribe tool</a> directly when you want a larger model or a different spoken language.</p><h2>Related tools</h2><p>Transcribe with full controls in <a href=\"/tool/ai-whisper\">Audio Transcribe (Whisper)</a>, then turn the transcript into study material with the <a href=\"/blog/pipeline-lecture-notes-flashcards-quiz\">flashcards and quiz pipeline</a> or documents with the <a href=\"/blog/pipeline-notes-pdf-docx-slides\">notes pipeline</a>.</p>"},
{"slug": "pipeline-csv-snowflake-load-pack-sodacl-dbt", "tool": "copy-into", "cat": "Data Engineering", "title": "1-Click Pipeline: CSV or Excel to a Snowflake load pack with SodaCL checks and a dbt source", "excerpt": "Profile a CSV/Excel file, generate SodaCL checks from what the data actually looks like, clean it, and download Snowflake DDL + COPY INTO plus a dbt source YAML — on your device.", "mins": 6, "date": "13 Dec 2026", "body": "<p>Loading a new file into Snowflake is five small jobs: look at the data, decide types, write DDL, write the COPY, then declare the dbt source and its tests. The <strong>CSV → Snowflake load pack</strong> pipeline on the <a href=\"/page/pipelines\">1-Click Pipelines page</a> chains all five. Pick a CSV, TSV or Excel file and download one ZIP.</p><h2>What runs, in order</h2><ol><li><strong>Read file</strong> — CSV/TSV directly, Excel via the on-device spreadsheet engine (first sheet).</li><li><strong>Profile + SodaCL checks</strong> — nulls, distinct counts, ranges and inferred types per column, like <a href=\"/tool/soda-gen\">SodaCL Generator</a> but driven by your actual data: missing-count checks only where the sample is complete, duplicate checks only where an id column really is unique in the sample.</li><li><strong>Clean rows</strong> — trim, drop empty and exact-duplicate rows, normalise headers to snake_case, with counts.</li><li><strong>Snowflake DDL + COPY</strong> — typed CREATE TABLE, a CSV file format, and a COPY INTO with the stage path left as an explicit TODO, like <a href=\"/tool/copy-into\">COPY INTO Generator</a>.</li><li><strong>dbt source + ZIP</strong> — sources YAML with suggested not_null/unique tests, the cleaned CSV, profile report and a README.</li></ol><h2>Worked example</h2><p>A fictional orders.csv with order_id, customer, amount and ordered_at, one duplicated row: the pack returns the deduped CSV, NUMBER/FLOAT/DATE-typed DDL, a SodaCL file asserting order_id has no duplicates or missing values, and a dbt source ready to drop into models/.</p><h2>Limits, honestly</h2><ul><li>Types and NOT NULL are inferred from this sample — a column that is complete today can arrive empty tomorrow. Review before running.</li><li>SodaCL thresholds are starting points, not your SLA.</li><li>Excel reads the first sheet only; split multi-sheet workbooks first.</li></ul><h2>Related</h2><p>Design the layers it lands in with the <a href=\"/blog/pipeline-medallion-bronze-silver-gold-dbt-soda\">medallion pack pipeline</a>, or profile-only with <a href=\"/blog/pipeline-csv-dq-profile-parquet-sql\">CSV DQ profile</a>. Browse <a href=\"/data-engineering\">Data Engineering tools</a>.</p>"},
{"slug": "pipeline-sql-format-lineage-dbt-model-tests", "tool": "dbt-model", "cat": "Data Engineering", "title": "1-Click Pipeline: SQL to formatted lineage, dbt model, schema and tests", "excerpt": "Format a SELECT, map upstream tables and output columns, and download a dbt pack — model with source(), schema.yml with suggested tests, and a lineage/impact note.", "mins": 6, "date": "13 Dec 2026", "body": "<p>Every dbt project starts with a query someone already wrote. The <strong>SQL → lineage → dbt pack</strong> pipeline on the <a href=\"/page/pipelines\">1-Click Pipelines page</a> turns that .sql file into a reviewable dbt starting point in one tap.</p><h2>What runs, in order</h2><ol><li><strong>Read SQL</strong> — a SELECT or WITH … SELECT file.</li><li><strong>Format SQL</strong> — clause-per-line formatting; string literals are protected and left untouched, like <a href=\"/tool/sql-format\">SQL Formatter</a>.</li><li><strong>Lineage + impact</strong> — upstream FROM/JOIN tables (CTEs excluded), output columns, functions, filter/aggregation flags, in the spirit of <a href=\"/tool/sql-lineage\">SQL Lineage</a>.</li><li><strong>dbt model + schema</strong> — table references become source('raw', …) placeholders, like <a href=\"/tool/dbt-model\">dbt Model Generator</a>; schema.yml suggests unique/not_null on id and date columns, like <a href=\"/tool/dbt-schema\">dbt Schema Generator</a>.</li><li><strong>Tests + ZIP</strong> — a singular not-empty test plus the lineage/impact note.</li></ol><h2>Worked example</h2><p>A fictional daily-revenue query joining raw.orders to a paid-payments CTE: the pack names raw.orders and raw.payments as upstream, lists customer_id and revenue as outputs, and the model swaps both tables to source() calls you then point at your real sources — or ref() if they are models.</p><h2>Limits, honestly</h2><ul><li>Parsing is heuristic: exotic syntax can mislead table/column detection. Verify against warehouse lineage.</li><li>Downstream impact cannot be known from one SQL file — the note says exactly what to check, and the <a href=\"/blog/pipeline-dbt-manifest-lineage-impact-report\">manifest impact pipeline</a> answers it properly.</li><li>SELECT * gets no column tests; list columns explicitly.</li></ul><h2>Related</h2><p>The lighter chain is <a href=\"/blog/pipeline-sql-to-dbt-model-tests\">SQL to dbt model + tests</a>; browse <a href=\"/data-engineering\">Data Engineering tools</a>.</p>"},
{"slug": "pipeline-dbt-manifest-lineage-impact-report", "tool": "dbt-manifest-lineage", "cat": "Data Engineering", "title": "1-Click Pipeline: dbt manifest.json to lineage and a blast-radius impact report", "excerpt": "Drop target/manifest.json and get lineage, the models with the most downstream dependents, untested and orphan models, and a docs ZIP — no dbt install, nothing uploaded.", "mins": 6, "date": "13 Dec 2026", "body": "<p>Before you change a dbt model, the question is what breaks. The answer already sits in target/manifest.json. The <strong>dbt manifest → impact report</strong> pipeline on the <a href=\"/page/pipelines\">1-Click Pipelines page</a> reads it on your device — the manifest never uploads, which matters because it contains your whole project graph.</p><h2>What runs, in order</h2><ol><li><strong>Parse manifest</strong> — models, tests, sources, seeds and snapshots from the nodes graph, like <a href=\"/tool/dbt-manifest-lineage\">dbt Manifest Lineage</a>.</li><li><strong>Build lineage graph</strong> — depends_on edges walked both ways, transitively.</li><li><strong>Impact report</strong> — models ranked by downstream model count (blast radius), models with no tests, and leaf/orphan models with nothing downstream in the manifest.</li><li><strong>Docs pack ZIP</strong> — impact report, lineage listing, models CSV and a graph JSON.</li></ol><h2>Worked example</h2><p>A fictional shop project where stg_orders feeds fct_orders and a unique test: stg_orders tops the blast-radius table, the change checklist suggests dbt build --select stg_orders+ before merging, and any untested mart is named.</p><h2>Limits, honestly</h2><ul><li>Dashboards and exposures outside the manifest are invisible — blast radius is a floor, not a ceiling.</li><li>The manifest is only as fresh as your last dbt compile/parse.</li><li>Column-level lineage needs compiled SQL; this is model-level, stated in the report.</li></ul><h2>Related</h2><p>Generate the model first with <a href=\"/blog/pipeline-sql-format-lineage-dbt-model-tests\">SQL → lineage → dbt pack</a>, or explore interactively in <a href=\"/tool/dbt-lineage\">dbt Lineage</a>.</p>"},
{"slug": "pipeline-snowflake-account-usage-cost-savings-report", "tool": "file-cost-analysis", "cat": "Data Engineering", "title": "1-Click Pipeline: Snowflake ACCOUNT_USAGE export to a cost and savings report", "excerpt": "Drop a WAREHOUSE_METERING_HISTORY or QUERY_HISTORY export: exact credits by warehouse and day, idle/oversize/queue flags, and a PDF + Markdown report. Your rate, not an assumed one.", "mins": 6, "date": "13 Dec 2026", "body": "<p>Snowflake cost reviews usually start with an ACCOUNT_USAGE export and a spreadsheet. The <strong>ACCOUNT_USAGE → savings report</strong> pipeline on the <a href=\"/page/pipelines\">1-Click Pipelines page</a> does the first pass on your device — no Snowflake connection, nothing uploaded, which matters because query history contains your SQL.</p><h2>What runs, in order</h2><ol><li><strong>Parse export</strong> — CSV or JSON. WAREHOUSE_METERING_HISTORY (CREDITS_USED) and QUERY_HISTORY (QUERY_ID, EXECUTION_TIME) are recognised by their columns; anything else is rejected with the columns found.</li><li><strong>Cost analysis</strong> — metering: exact total/compute/cloud-services credits by warehouse and day. Query history: counts by warehouse/user, execution vs queued time, failures, longest queries — the same territory as <a href=\"/tool/file-cost-analysis\">Warehouse Cost Analysis</a> and <a href=\"/tool/snowflake-cost\">Snowflake Cost Calculator</a>.</li><li><strong>Idle/oversize flags</strong> — cloud-services share above the 10% allowance pattern, one warehouse dominating spend, queue time above 20% of execution, sub-5-second queries on Large+ warehouses.</li><li><strong>Report</strong> — PDF plus Markdown in one ZIP.</li></ol><h2>Money, honestly</h2><p>Credits from metering history are exact. Dollars are not assumed: the report tells you to multiply by your edition/region credit price, with one clearly-labelled illustrative rate. QUERY_HISTORY carries no credits at all, and the report says so instead of inventing an attribution.</p><h2>Limits, honestly</h2><ul><li>Idle-warehouse proof needs both exports; metering alone cannot prove a warehouse sat idle, and the flag says that.</li><li>Flags are heuristics — verify before resizing or suspending anything.</li></ul><h2>Related</h2><p>Size the fix in <a href=\"/tool/snowflake-sizer\">Snowflake Warehouse Sizer</a>; browse <a href=\"/data-engineering\">Data Engineering tools</a>.</p>"},
{"slug": "pipeline-medallion-bronze-silver-gold-dbt-soda", "tool": "dbt-model", "cat": "Data Engineering", "title": "1-Click Pipeline: source DDL or CSV header to a bronze/silver/gold medallion pack", "excerpt": "From a CREATE TABLE or a CSV header: bronze raw DDL, silver typed-and-deduped DDL, a gold starter aggregate, three dbt models and SodaCL checks in one ZIP.", "mins": 6, "date": "13 Dec 2026", "body": "<p>Medallion scaffolding is boilerplate with opinions. The <strong>medallion pack</strong> pipeline on the <a href=\"/page/pipelines\">1-Click Pipelines page</a> generates it from what you already have: a CREATE TABLE DDL file, or a CSV whose header and sample rows describe the source.</p><h2>What runs, in order</h2><ol><li><strong>Parse source schema</strong> — columns and types from DDL, or inferred from the CSV sample.</li><li><strong>Bronze/Silver/Gold DDL</strong> — bronze keeps every column as VARCHAR plus load metadata; silver casts with TRY_TO_NUMBER / TRY_TO_DATE / TRY_TO_TIMESTAMP_TZ and dedupes on the *_id column with QUALIFY ROW_NUMBER; gold starts as a daily row-count aggregate you replace with your business grain.</li><li><strong>dbt models</strong> — bronze view over source(), silver table over ref(bronze), gold table over ref(silver), ready for <a href=\"/tool/dbt-model\">dbt Model</a> conventions.</li><li><strong>Soda checks + ZIP</strong> — row-count, missing-count and duplicate checks for silver, like <a href=\"/tool/soda-gen\">SodaCL Generator</a>.</li></ol><h2>Worked example</h2><p>A fictional raw.customers DDL with customer_id, email, signup_date and lifetime_value: silver dedupes on customer_id keeping the latest load, casts signup_date to DATE, and the Soda file asserts customer_id is present and unique in silver.</p><h2>Limits, honestly</h2><ul><li>TRY_TO_* turns bad values into NULL instead of failing — count NULLs after the first load, as the README says.</li><li>No *_id column means no dedupe key; the pack leaves an explicit TODO instead of guessing.</li><li>Gold is a starter aggregate, not your business logic.</li></ul><h2>Related</h2><p>Land the file first with <a href=\"/blog/pipeline-csv-snowflake-load-pack-sodacl-dbt\">CSV → Snowflake load pack</a>; browse <a href=\"/data-engineering\">Data Engineering tools</a>.</p>"},
{"slug": "pipeline-airflow-dag-validate-schedule-hardening", "tool": "airflow-validator", "cat": "Data Engineering", "title": "1-Click Pipeline: Airflow DAG validation, schedule explanation and a hardening pack", "excerpt": "Static-check a DAG file for retries, catchup, dynamic start_date, SLA and timeouts; explain its cron schedule in plain words; download a report plus merge-by-hand snippets. Never executed.", "mins": 6, "date": "13 Dec 2026", "body": "<p>Most Airflow incidents are configuration, not code: no retries, catchup backfilling a year on first deploy, a dynamic start_date, no SLA so late data is silent. The <strong>Airflow DAG hardening</strong> pipeline on the <a href=\"/page/pipelines\">1-Click Pipelines page</a> static-checks your .py file on your device — it is never imported or executed.</p><h2>What runs, in order</h2><ol><li><strong>Read DAG code</strong> — any .py DAG file.</li><li><strong>Validate checks</strong> — dag_id, schedule presence, retries/retry_delay, catchup, dynamic start_date, max_active_runs, SLA, failure callback, execution_timeout, depends_on_past — the same territory as <a href=\"/tool/airflow-validator\">Airflow DAG Validator</a>.</li><li><strong>Explain schedule</strong> — @presets and 5-field cron in plain words, including Airflow's end-of-interval rule: a @daily DAG for Monday runs after Monday ends. Deeper cron work lives in <a href=\"/tool/cron-airflow\">Cron ↔ Airflow</a>.</li><li><strong>Hardening pack ZIP</strong> — findings report plus default_args snippets (retries with exponential backoff, timeout, SLA) to merge by hand.</li></ol><h2>Worked example</h2><p>A fictional etl_daily DAG scheduled 0 6 * * * with catchup=True and no retries: the report warns about the backfill storm and the missing retries, explains the schedule as 06:00 DAG time, and the snippets file carries the fixes with TODOs for owner and alert channel.</p><h2>Limits, honestly</h2><ul><li>Static pattern checks only — values imported from other modules are invisible, and the report says so.</li><li>Snippets are merge-by-hand, never an auto-patched DAG: silently rewriting production orchestration would be worse than the findings.</li><li>Validate with airflow dags list-import-errors before deploying.</li></ul><h2>Related</h2><p>Generate a DAG from scratch in <a href=\"/tool/airflow-dag\">Airflow DAG Generator</a>; browse <a href=\"/data-engineering\">Data Engineering tools</a>.</p>"},
{slug:"stackpile-offline-install-guide",tool:"pdf-compress",cat:"Files",title:"Stackpile offline: install the app, keep working without a connection",excerpt:"After one online visit the app shell (about 5 MB) is stored on your device: Stackpile installs, opens offline, and tools you have used keep working. What still needs a first download, how updates behave, and how to clear it.",mins:5,date:"12 Dec 2026",body:"<p>Stackpile is now installable and works offline. After your first online visit, your browser stores the app shell on your device \u2014 about 5 MB, which is simply the page and boot code that first load already downloaded \u2014 so Stackpile opens with no connection, and every tool in the shell runs exactly as it does online: on your device, with nothing uploaded. Installing is optional; the offline shell works in a normal tab too.</p>\n<h2>Install it</h2>\n<p>On Android and desktop Chrome or Edge, use the <strong>Install</strong> prompt when it appears, the install icon in the address bar, or <strong>Settings &rarr; Offline &amp; install &rarr; Install app</strong>. On iPhone and iPad, Safari has no install prompt: tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>. The installed app opens full-screen with shortcuts to Compress PDF, Merge PDF, QR Code and P2P Share, and it is the same Stackpile \u2014 same tools, same favourites, no account.</p>\n<h2>Step by step, by device</h2>\n<h3>Android (Chrome)</h3><ol><li>Open stackpile.dev in Chrome and use any tool once.</li><li>Tap the <strong>Install</strong> prompt, or the <strong>\u22ee three-dot menu</strong> (top right).</li><li>Tap <strong>Install app</strong> (some phones: <strong>Add to Home screen</strong>).</li><li>Confirm <strong>Install</strong> \u2014 the stacked-layers Stackpile icon lands on your home screen and in the app drawer.</li></ol>\n<h3>iPhone &amp; iPad (Safari)</h3><ol><li>Open stackpile.dev in <strong>Safari</strong> \u2014 on iOS only Safari can install.</li><li>Tap <strong>Share</strong> (square with an up arrow, bottom of the screen; top right on iPad).</li><li>Scroll and tap <strong>Add to Home Screen</strong> (square with a +).</li><li>Tap <strong>Add</strong>. Stackpile now opens full-screen from its home-screen icon.</li></ol>\n<h3>Desktop (Chrome / Edge)</h3><ol><li>Open stackpile.dev in Chrome or Edge.</li><li>Click the <strong>install icon</strong> at the right end of the address bar (monitor with a down arrow), or the browser menu \u2192 <strong>Install Stackpile</strong>.</li><li>Click <strong>Install</strong> \u2014 it opens in its own window with a desktop/Start/Dock shortcut.</li></ol>\n<p>Prefer a one-page checklist? The <a href=\"/page/install\">Install Stackpile guide</a> has the same steps with an Install button.</p>\n<h2>What works offline, exactly</h2>\n<ul>\n<li><strong>The app itself:</strong> home, categories, search, settings, blog guides and tool pages all open offline after the first visit. Deep links work too \u2014 open a bookmarked tool URL on a plane and it renders from the stored shell.</li>\n<li><strong>Tools in the shell</strong> (the great majority, including the PDF, image, text, data and developer benches) run offline immediately.</li>\n<li><strong>Lazy tool files, engines and models</strong> are stored after you use that tool once online. A worked example: open <a href=\"/tool/pdf-compress\">Compress PDF</a> at home, shrink a fictional 8 MB report to under 2 MB, then repeat it offline on the train \u2014 the tool file is already on the device. But a tool you have <em>never</em> opened, or an AI model you have never downloaded (sizes are stated on each AI tool), still needs that one online download first. The tool says so instead of failing silently.</li>\n<li><strong>Online by nature:</strong> P2P Share and whiteboard rooms, cloud AI with your own key, DNS Lookup, the API/WebSocket testers and sponsor slots need a connection while you use them. Their requests are never cached.</li>\n</ul>\n<h2>Updates, without surprises</h2>\n<p>When a new version is ready you get a small toast: <strong>A new version of Stackpile is ready \u2014 Reload / Later</strong>. Nothing swaps under your open tab. Reload applies the whole new build at once (finish or export open work first \u2014 it is not carried over); Later keeps the current build running coherently until your next natural reload. This matters because mixing a fresh page with stale tool code is how deep links used to fall back to Home.</p>\n<h2>Storage, and clearing it</h2>\n<p>The shell is about 5 MB. Downloaded engines and models sit in a separate capped store (oldest removed first when it fills), so a large model download cannot grow without bound. <strong>Settings &rarr; Offline &amp; install &rarr; Clear offline downloads</strong> removes downloaded tool, engine and model files while keeping the shell, so Stackpile still opens offline. <strong>Clear data</strong> in Settings removes everything Stackpile keeps in the browser, shell included. The cache holds Stackpile&rsquo;s own code and downloads \u2014 never your files, inputs or results; the <a href=\"/page/privacy\">Privacy page</a> spells this out.</p>\n<h2>Troubleshooting</h2>\n<ul>\n<li><strong>No Install button:</strong> your browser may not offer one (Safari on iOS uses Share &rarr; Add to Home Screen), you may have dismissed it once, or the app is already installed. The offline shell works either way.</li>\n<li><strong>A tool asks for a connection offline:</strong> it needs a file or model you have not downloaded yet. Open it once online, let it finish loading, and it is kept for offline use.</li>\n<li><strong>Offline open shows an old version:</strong> that is the Later choice doing its job. Reconnect, then accept the update toast or reload.</li>\n<li><strong>Storage full on a low-end phone:</strong> if the browser refuses the shell download, Stackpile simply keeps working online as before \u2014 offline is an enhancement, never a requirement. Clear offline downloads to reclaim space.</li>\n</ul>\n<h2>FAQ</h2>\n<p><strong>Does offline change privacy?</strong> No \u2014 processing was already on your device; offline just removes the need to fetch the app. <strong>Does it sync between devices?</strong> No, each device stores its own copy and there is no account. <strong>Can I turn it off?</strong> Yes: Clear data in Settings, or delete site data for stackpile.dev in your browser.</p>"},
{slug:"p2p-share-browser-to-browser",tool:"p2p-share",cat:"Files",title:"P2P Share: send files browser-to-browser, no upload",excerpt:"Create a room, share the code, link or QR, approve joiners, and send files directly between browsers \u2014 compressed or password-encrypted if you like. No server copy, no relay, manual mode with no server at all.",mins:6,date:"12 Dec 2026",body:"<p>To send a file straight from your browser to someone else's \u2014 no upload, no account, no server copy \u2014 open <a href=\"/tool/p2p-share\">P2P Share</a>, choose the files, press <strong>Create room</strong>, and share the link, 6-character code or QR. When the other person asks to join, approve them by name under <strong>People</strong>, wait for <em>connected</em>, then press <strong>Send files</strong> next to their name. They accept the offer and download; a checksum confirms the file arrived intact. Keep your tab open until it finishes: the file exists only on your device until their browser has it.</p>\n<h2>What the server does, and what it never sees</h2>\n<p>When you create a room, our server (Cloudflare, on stackpile.dev) stores a short room code and passes connection details \u2014 the technical addresses your browsers need to find each other \u2014 between you and the people you invite. That is all it does. Your files travel directly between browsers over an encrypted WebRTC connection and never pass through our server, so we cannot see, store, or recover them. The server does see that a room was created, when, and the network addresses of the browsers joining it; room records are deleted when the room closes or expires after 15 minutes idle. The key in a share link sits after the # in the URL, which browsers do not send to servers, and joiners prove they hold it without sending it.</p>\n<h2>Codes, links and per-receiver links</h2>\n<p>A 6-character code is easy to read aloud, and anyone holding it can <em>ask</em> to join \u2014 which is why every join needs your approval, and why you should reject names you do not expect. A full link with its # key is stronger. Best of all for several people: create a <strong>per-receiver link</strong> for each person, single-use by default. Revoking one removes that person without disturbing anyone else, so a forwarded link stops being a problem you cannot undo.</p>\n<h2>Compress and encrypt before sending</h2>\n<p><strong>Compress before sending</strong> gzips the file in your browser and keeps the smaller version only when it actually shrinks \u2014 text and CSV shrink well, video and JPEG barely move. <strong>Encrypt with a password</strong> wraps the file in AES-256-GCM; the receiver types the password when accepting. Tell them the password through a separate channel, never in the room, and know there is no recovery if it is forgotten. A fictional example: a 40 MB site video sent to two receivers travels twice, once per person, at each connection's own speed \u2014 there is no server copy to share from, which is exactly why nothing can leak from a server.</p>\n<h2>Manual mode: no server at all</h2>\n<p>If room signalling is unavailable \u2014 or you simply prefer none \u2014 manual mode exchanges connection codes directly. One side presses <strong>Create my code</strong> and sends the offer code (or its QR) to the other device; that side pastes it under <em>Answer a manual connection</em> and sends the answer code back; the first side pastes the answer and the browsers connect. Nothing is sent to Stackpile in this mode.</p>\n<h2>When it cannot connect</h2>\n<p>There is deliberately no relay (TURN) service: a relay would see connection metadata and turn your file transfer into someone else's bandwidth bill. Public STUN servers help browsers find a direct path and see your IP address while doing so. On some networks \u2014 symmetric NAT, strict corporate or mobile networks \u2014 no direct path exists, and the tool says so honestly instead of routing your file through a server. Try a phone hotspot, home Wi-Fi, or manual mode on the same network.</p>\n<h2>Troubleshooting</h2>\n<ul>\n<li><strong>Joiner waiting forever:</strong> the host has not approved them, or the host tab closed and the room expired. Approve by name, or create a fresh room.</li>\n<li><strong>Transfer stopped midway:</strong> a tab closed or a connection dropped. Nothing is stored anywhere to resume from; resend the file.</li>\n<li><strong>Cannot decrypt:</strong> wrong password. Confirm it separately and resend.</li>\n<li><strong>Very large file on a phone:</strong> the receiver holds the file in memory before download. Split it first with <a href=\"/tool/file-splitter\">File Splitter</a>.</li>\n</ul>\n<p>Related: <a href=\"/tool/whiteboard\">Whiteboard</a> rooms draw together over the same connection, <a href=\"/tool/file-encrypt\">Encrypt File</a> locks a file before any transfer, and the share button on kept <a href=\"/recent\">recent files</a> and <strong>Share PDF via P2P</strong> in <a href=\"/tool/gst-invoice\">GST Invoice</a> hand files straight into this tool. The <a href=\"/page/privacy\">Privacy page</a> lists exactly what leaves your device.</p>\n<h2>FAQ</h2>\n<p><strong>Is there a size limit?</strong> No server cap; practical limits are tabs staying open and receiver memory. <strong>Does the receiver need an account?</strong> No \u2014 link, name, approve, accept, download. <strong>Can I send to several people?</strong> Yes, up to 10 receivers, each transfer confirmed separately.</p>"},
{slug:"whiteboard-collaboration-rooms",tool:"whiteboard",cat:"Design",title:"Whiteboard rooms: draw together live, peer to peer",excerpt:"Presence, live cursors, chat and a laser pointer over an encrypted browser-to-browser connection. Host approval, PDF backgrounds, 8 people, and a manual mode with no server.",mins:5,date:"12 Dec 2026",body:"<p>To draw together live, open the <a href=\"/tool/whiteboard\">Whiteboard</a>, press <strong>Create room</strong> under <em>Draw together</em>, and share the link, 6-character code or QR. Approve each joiner by name and you get presence avatars, live cursors with name tags, room chat and a laser pointer, for up to 8 people. Everything you draw travels directly browser-to-browser over an encrypted WebRTC connection. Our server only introduces you \u2014 it stores the room code and passes connection details while people join, and never sees the board, the chat or your cursors. Rooms expire after 15 minutes idle, and the host tab must stay open.</p>\n<h2>What syncs, exactly</h2>\n<p>Pen, highlighter and eraser strokes sync segment by segment; rectangles, ellipses, lines and arrows sync when you release; text and sticky notes sync where you place them; clearing a page clears it for everyone. Inserted images up to about 1.2 MB sync to the room; larger ones stay on your board only, and the status line says so. Open a <strong>PDF background</strong> and the first 20 pages are shared as the board background so everyone annotates the same pages, each page keeping its own marks. A late joiner receives a snapshot of the current board when the host approves them.</p>\n<h2>Presence, cursors, chat, laser</h2>\n<p>The presence row shows who is in the room and who is still waiting for approval. Cursors move live with name tags, so you can see where someone is pointing before they draw. The <strong>laser pointer</strong> tool leaves a glowing dot that fades \u2014 made for walking through a diagram without marking it up. Chat sits under the board, travels peer-to-peer, and is never stored anywhere; when the room closes, it is gone.</p>\n<h2>Undo, honestly</h2>\n<p>Solo, undo and redo run 40 steps deep. In a room they are disabled on purpose: a raster undo would restore a whole-page snapshot and wipe other people's marks along with yours. Erase your own work instead. Clearing a page in a room clears it for everyone, and the status line says so before you wonder.</p>\n<h2>Manual mode and connection limits</h2>\n<p>The no-server manual connection exchanges offer and answer codes directly, one peer at a time, with nothing sent to Stackpile. There is no relay service: public STUN servers help browsers find a direct path and see your IP address while doing so, and a network that blocks peer-to-peer connections will fail honestly rather than routing your board through a server. A phone hotspot or the same Wi-Fi usually fixes it. A fictional session: a host sketches a flow at Stroke 4, a guest circles a step with the laser, a third person adds a sticky note, and the host exports <strong>Download PDF (all pages)</strong> \u2014 everyone keeps the same file, and nothing was ever uploaded.</p>\n<h2>Troubleshooting</h2>\n<ul>\n<li><strong>Guest cannot join:</strong> the host must approve them by name; a code alone only asks. Check the presence row.</li>\n<li><strong>Cursors but no drawing:</strong> the laser pointer and cursors do not mark the board. Switch back to Pen.</li>\n<li><strong>PDF background missing for a guest:</strong> only the first 20 pages sync, and only when the PDF is opened while in the room. Reopen it after everyone joins.</li>\n<li><strong>Room vanished:</strong> the host tab closed or the room sat idle for 15 minutes. Create a new room; export first if the board matters.</li>\n</ul>\n<p>Related: <a href=\"/tool/p2p-share\">P2P Share</a> sends the exported PNG or PDF browser-to-browser, and the <a href=\"/page/privacy\">Privacy page</a> explains the introduction-only server in full.</p>\n<h2>FAQ</h2>\n<p><strong>How many people?</strong> Up to 8 in a room. <strong>Is the board saved?</strong> Only if you tick the keep box, in your browser; export PNG or PDF to share a copy. <strong>Can guests export?</strong> Yes \u2014 anyone can download the board as they see it.</p>"},

{slug:"gst-filing-annexure-purchase-register-batch-ocr",tool:"gst-filing",cat:"Business & Finance",title:"GST Filing Prep: annexure schedules, purchase register and batch OCR",excerpt:"Batch-OCR up to 20 invoice images into flagged draft rows, group outward supplies into cross-footed annexure schedules, and keep a purchase register with ITC marks you decide. Prep only, on-device.",mins:6,date:"12 Dec 2026",body:"<p>To prepare a filing period without re-typing every invoice, open <a href=\"/tool/gst-filing\">GST Filing Prep</a>, enter your seller GSTIN and return period, then bring invoices in the way you already have them: CSV or JSON import, pasted lines, typed rows, or <strong>Batch OCR invoice images</strong> \u2014 pick up to 20 photos at once and each becomes a draft row named by its file. Fix whatever the review flags, check the <strong>Annexure</strong> schedules, record purchases in the <strong>Purchase register</strong>, then export Excel or CSV. It is a prep aid only: nothing is filed, nothing is uploaded, and every figure must be verified against your books and the GST portal before filing.</p>\n<h2>Batch OCR: drafts with duplicate and error flags</h2>\n<p>Batch OCR reads images one by one on your device, with progress and a Cancel button. From each invoice it pulls what it can find \u2014 GSTIN, invoice number, the largest amount as invoice value, and the GST rate \u2014 backs the taxable value out of the total, and fills the CGST/SGST or IGST split from the place of supply. Every draft then faces the same checks as a typed row: a second photo of the same invoice is flagged as a possible duplicate, a misread GSTIN fails its checksum, and tax that does not match the rate is named with both figures. One unreadable image is reported and skipped; it does not stop the batch. OCR is a draft, never a reading you can file from \u2014 review every extracted value.</p>\n<h2>Annexure mode</h2>\n<p>The <strong>Annexure</strong> tab groups outward invoices into schedules by B2B or B2C, place of supply and rate, each with invoice count, taxable value and the CGST, SGST and IGST split. The schedules cross-foot to the summary \u2014 the annexure sheet prints the check and says MATCH only when taxable and tax agree to the paise \u2014 so a row edited after exporting cannot quietly desync the totals. Download it as its own CSV or as a sheet in the Excel workbook.</p>\n<h2>Purchase register and ITC marks</h2>\n<p>The <strong>Purchase register</strong> records supplier invoices with the same duplicate, GSTIN-checksum, tax-maths and wrong-head checks, mirrored for purchases: a supplier in your state should normally charge CGST + SGST, one outside it IGST. Each row carries an ITC mark \u2014 <strong>eligible</strong>, <strong>ineligible</strong> or <strong>review</strong> \u2014 that you set. The tool only adds up what you marked; it never decides eligibility, and imported purchases all start at review so nothing is claimed by default. The summary shows outward tax less the ITC you marked eligible as a simple arithmetic difference, labelled as not a filing computation because no tax-head offset order is applied.</p>\n<h2>Worked example (fictional)</h2>\n<p>The demo loads three outward invoices \u2014 inter-state B2B taxable 50,000 at 18% IGST 9,000, same-state B2B 20,000 with CGST and SGST 1,800 each, and a B2C sale of 1,200 at 5% \u2014 totalling taxable 71,200 and tax 12,660 across three annexure schedules. Its two demo purchases carry tax of 1,800 marked eligible and 600 still to review, so the simple difference reads 12,660 \u2212 1,800 = 10,860, with the 600 waiting on your decision. All names and GSTINs are invented.</p>\n<h2>If something looks wrong</h2>\n<p><strong>A batch row is flagged duplicate:</strong> the same invoice number and buyer GSTIN already exist \u2014 often the same photo twice. Delete the copy or renumber a genuinely reissued invoice. <strong>Tax does not match the rate:</strong> invoice value including tax was probably entered as taxable; enter the before-tax value or use Fill tax split from rate and verify. <strong>Wrong tax head:</strong> place of supply and your state imply the other head; correct the place of supply if it is wrong, otherwise move the tax. <strong>Exports disabled:</strong> the outward table is empty; add at least one row.</p>\n<h2>Privacy and limits</h2>\n<p>Rows live in the tab only and OCR runs on-device; closing the tab discards everything, so download the JSON backup (now including purchases) to resume later. Rates are the ones on your invoices \u2014 verify the current slab on the GST portal before acting, because no rate in the tool is stamped as current law. Related: <a href=\"/tool/gst-invoice\">GST Invoice Generator</a> creates the invoices, and <a href=\"/tool/pos-bill\">POS Bill Generator</a> runs the counter.</p>\n<h2>FAQ</h2>\n<p><strong>Does this file my return?</strong> No \u2014 no portal connection; filing happens on the official GST portal. <strong>Who decides ITC eligibility?</strong> You, per row; the tool sums your marks. <strong>How many images per OCR batch?</strong> Up to 20; run a second batch for more. <strong>Is anything stored?</strong> No.</p>"},
{slug:"pos-barcode-scan-escpos-printer",tool:"pos-bill",cat:"Business & Finance",title:"POS billing with camera barcode scanning and ESC/POS thermal printing",excerpt:"Scan products into the bill with the camera (manual, image and hardware-scanner fallbacks), then print ESC/POS receipts to a .bin file, WebUSB or Web Serial thermal printer.",mins:6,date:"12 Dec 2026",body:"<p>To bill faster at the counter, open <a href=\"/tool/pos-bill\">POS Bill Generator</a>, set each product's barcode once in the Catalogue tab, then scan instead of tapping: <strong>Start camera scan</strong> reads barcodes with your browser's own BarcodeDetector and adds the product to the bill. When the bill is done, <strong>Send to printer (ESC/POS)</strong> prints to a thermal printer directly, or keep using browser print and PDF. The starter catalogue and its DEMO-BC barcodes are fictional; saving stays off unless you turn it on, and nothing is uploaded.</p>\n<h2>Scanning, and the fallbacks when the camera cannot</h2>\n<p>Camera scanning needs a browser with BarcodeDetector and camera permission (Chrome and Edge, including Android). Each code adds its product once \u2014 holding the same barcode in view does not add it repeatedly \u2014 and an unknown code is named in the message so you can add the product or fix its barcode. Out-of-stock products refuse with the reason. Without a detector, three fallbacks remain: <strong>Scan from image</strong> decodes a photo where the browser supports it, the <strong>Barcode or SKU</strong> box takes a typed code plus Enter, and a USB or Bluetooth hardware scanner works as-is because it types the code and Enter for you. Search also matches barcodes, and Enter on an exact SKU or barcode adds it.</p>\n<h2>ESC/POS printing and printer settings</h2>\n<p>In Settings, <strong>Receipt printer</strong> chooses how receipts print: browser print or PDF (the default), an <strong>ESC/POS .bin file</strong> you send with your printer utility, <strong>WebUSB</strong> for a USB thermal printer, or <strong>Web Serial</strong> for serial and Bluetooth-SPP printers with a baud-rate setting (9600 by default). Paper width \u2014 58mm or 80mm \u2014 sets the ESC/POS line width too. Two switches add a partial paper cut after the receipt and a cash-drawer kick. WebUSB and Web Serial exist only in some browsers and ask you to pick the printer each session; the .bin file works everywhere. Printer dialects vary, so test with one small bill before a busy hour.</p>\n<h2>Worked example (fictional)</h2>\n<p>Scan DEMO-BC-001 twice for two masala dosas at 120, then the water at 20 with a 10% line discount: subtotal 258 with prices including GST. A 10% bill discount takes off 25.80 and rounding settles the total at 232. Take 500 cash and the payment line shows 268 change before you complete. Send it to an 80mm ESC/POS printer and the same receipt text travels as printer bytes \u2014 initialise, lines, feed, cut \u2014 instead of a browser print dialog.</p>\n<h2>If something looks wrong</h2>\n<p><strong>Camera scan unavailable:</strong> the browser has no BarcodeDetector or permission was refused; use image scan, typing, or a hardware scanner. <strong>Unknown code:</strong> that barcode is not on any product yet \u2014 set it in the Catalogue tab. <strong>Printer silent over WebUSB:</strong> the picked device may not be the printer, or another app holds it; try the .bin file to prove the bytes, then re-pick the device. <strong>Garbled characters:</strong> ESC/POS output is plain ASCII (rupee signs print as Rs.); if lines wrap early, match the paper-width setting to the printer.</p>\n<h2>Privacy and limits</h2>\n<p>Camera frames are decoded on-device and never uploaded; the camera stops when you press Stop camera. Catalogue, settings (including printer choice), held bills and history save only with Remember on this device. This is a counter bill, not a formal tax invoice \u2014 for buyer GSTIN and place of supply use the <a href=\"/tool/gst-invoice\">GST Invoice Generator</a>, and summarise the period in <a href=\"/tool/gst-filing\">GST Filing Prep</a>.</p>\n<h2>FAQ</h2>\n<p><strong>Which browsers scan?</strong> Those exposing BarcodeDetector plus camera; others get the fallbacks, stated in the tool. <strong>Bluetooth printer?</strong> Bluetooth-SPP models appear through Web Serial in supporting browsers; BLE-only printers need the .bin file route. <strong>Does scanning need the internet?</strong> No, after the page loads. <strong>Is shop data saved?</strong> Only if you turn saving on.</p>"},
{slug:"audio-to-transcript-pdf-whisper",tool:"ai-whisper",cat:"AI Tools",title:"Transcribe a full recording to a PDF transcript with Whisper, on your device",excerpt:"Long audio no longer stops at 30 seconds: chunked Whisper transcription with model and language pickers, timestamps, and transcript downloads as PDF, TXT or SRT, all on-device.",mins:6,date:"12 Dec 2026",body:"<p>To transcribe a whole meeting, lecture or voice note, open <a href=\"/tool/ai-whisper\">AI Speech to Text</a>, choose the audio file, pick a model and the spoken language, then press the transcribe button. The recording is split into 28-second chunks with a short overlap, each chunk is transcribed on your device, and the pieces are stitched back together with the repeated overlap words removed, so a one-hour recording transcribes end to end. Nothing is uploaded, and the model downloads only when you press transcribe, never when the page opens.</p>\n<h2>Picking a model and language</h2>\n<p>Whisper tiny (about 39 MB) is fastest and fine for clear speech. Base (about 74 MB) is noticeably better with accents and background noise. Small (about 244 MB) is the most accurate and the slowest, best left running on a plugged-in laptop. English-only models are a little stronger at English; pick a multilingual model for Hindi, Telugu, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Urdu and other languages, then set the spoken language so the model does not have to guess.</p>\n<h2>Timestamps and downloads</h2>\n<p>Leave <strong>Include timestamps</strong> ticked and every chunk is labelled, for example [04:12–04:40], which makes finding a moment in the original recording easy. Timestamps mark chunks, not individual words, and the tool says so. Download the result as a <strong>PDF</strong> to share, a <strong>.txt</strong> to edit, or <strong>.srt</strong> subtitles to drop into a video editor. Copy puts the same text on your clipboard.</p>\n<h2>Worked example</h2>\n<p>A fictional 42-minute project call in English with two speakers: base English-only model, timestamps on. The tool reports about 97 chunks, and the transcript PDF runs to roughly nine pages. Names of people and tools are the usual errors, so a quick find-and-replace pass for the two or three names that matter is worth it before sharing.</p>\n<h2>If something looks wrong</h2>\n<p><strong>Transcript is gibberish in the right language:</strong> the model is too small for the audio quality, or the wrong spoken language is selected. Move up one model size and check the language. <strong>It is taking very long:</strong> small model plus long audio is genuinely slow in a browser; tiny or base is several times faster. <strong>Cancel</strong> stops after the current chunk and the model stays cached, so restarting does not download again.</p>\n<h2>Privacy and limits</h2>\n<p>Audio never leaves the device and the Web Speech API, which streams audio to a server, is deliberately not used. Whisper still mishears mumbling, music, overlapping speakers and rare names, and it does not label who said what. Proofread anything you will quote. Related: <a href=\"/tool/pdf-to-audio\">PDF to Audio</a> goes the other way, and <a href=\"/tool/kokoro-tts\">Kokoro Text to Speech</a> reads any pasted text aloud.</p>\n<h2>FAQ</h2>\n<p><strong>Is there a length limit?</strong> No fixed cap: length costs time, not a refusal. <strong>Does it work offline?</strong> After the model has downloaded once, yes, while the page stays loaded. <strong>Which format should I share?</strong> PDF for reading, TXT for editing, SRT for video.</p>"},
{slug:"pdf-to-audio-kokoro-wav-mp3",tool:"pdf-to-audio",cat:"PDF",title:"Turn a PDF into spoken audio (WAV or MP3) with Kokoro, on your device",excerpt:"Pick pages, preview and trim the text, then Kokoro neural speech reads the PDF aloud in chunks. Scanned PDFs use an on-device OCR pre-step. Download WAV or MP3.",mins:6,date:"12 Dec 2026",body:"<p>To listen to a report, chapter or paper instead of reading it, open <a href=\"/tool/pdf-to-audio\">PDF to Audio</a>, choose the PDF, and press <strong>Extract text preview</strong> to see exactly what will be read. Trim headers, footers and page numbers in the editable box, pick a voice and speed, then press <strong>Speak this PDF</strong>. The text is split into sentence-sized chunks, spoken by the Kokoro neural voice on your device, and stitched into one audio file you can play or download as WAV or MP3. The PDF and its text are never uploaded, and the roughly 117 MB of models download once, only on that press.</p>\n<h2>Pages, voices and formats</h2>\n<p>The page range accepts forms like 1,3-5, so a long document can become several shorter listens. Voices cover US and UK English plus French, Spanish and Japanese. WAV plays everywhere and is the safe default; MP3 is much smaller and uses your browser's built-in MP3 encoder where one exists, and the tool tells you plainly if your browser has none instead of handing you a mislabelled file. The same long-text chunking now applies in <a href=\"/tool/kokoro-tts\">Kokoro Text to Speech</a>, which no longer stops at 2,000 characters.</p>\n<h2>Scanned PDFs</h2>\n<p>If the preview comes back empty, the PDF is probably scanned images with no text layer. Tick <strong>Run OCR first</strong> and extract again: OCR runs on the device (up to 20 pages per pass, so use the page range for longer scans) and the recognised text lands in the same editable box. Proofread names and numbers there, because the voice will faithfully read whatever OCR produced.</p>\n<h2>Worked example</h2>\n<p>A fictional 14-page quarterly report, pages 2 to 9, Heart voice at 1.1x: about 3,800 words become roughly 24 minutes of audio. Deleting the repeated page footer in the preview first saves hearing it eight times.</p>\n<h2>If something looks wrong</h2>\n<p><strong>It reads symbols and table debris:</strong> the text layer includes them; edit the preview or narrow the page range. <strong>MP3 is refused:</strong> your browser has no built-in MP3 encoder; download WAV or use a Chromium-based browser. <strong>Speech is slow to generate:</strong> long documents are many chunks; a smaller page range per file keeps each listen manageable, and Cancel stops after the current part.</p>\n<h2>Privacy and limits</h2>\n<p>Everything runs in the tab. Kokoro is a small on-device voice, so unusual names, abbreviations and numbers can be pronounced oddly; respelling a name phonetically in the preview box fixes it. Related: <a href=\"/tool/ai-whisper\">AI Speech to Text</a> turns audio back into a transcript PDF.</p>\n<h2>FAQ</h2>\n<p><strong>How long can the PDF be?</strong> Text extraction reads up to 200 pages per pass and says so if it stopped; use ranges beyond that. <strong>Can I listen offline?</strong> The downloaded audio file plays anywhere, offline included.</p>"},
{slug:"workflow-ai-steps-ocr-translate-summarise",tool:"workflow-builder",cat:"Productivity",title:"Workflow Builder AI steps: OCR, translate and summarise in one recipe",excerpt:"Chain OCR into summarise, or extract text into translate, inside Workflow Builder. On-device models download only on Run, or use your own API key with session-only storage.",mins:7,date:"12 Dec 2026",body:"<p>The <a href=\"/tool/workflow-builder\">Workflow Builder</a> now has AI steps alongside its PDF and image steps, 29 step types in all. <strong>OCR scanned PDF to text</strong> and <strong>OCR image to text</strong> turn scans into text, <strong>AI translate text</strong> and <strong>AI summarise text</strong> transform it, and <strong>AI custom instruction</strong> applies your own instruction with your own API key. Because steps are typed, the builder checks the chain for you: a PDF step produces a PDF, extract-text and OCR produce text, and AI steps consume and produce text, so an invalid order is flagged before anything runs.</p>\n<h2>Two engines, stated plainly</h2>\n<p>On-device steps download their model once, only when you press Run, and each step hint states the size: OCR language data is a few MB, OPUS-MT translation is about 100 MB per language pair (English to Spanish, Spanish to English, English to German, English to French), and DistilBART summarisation is about 271 MB with long text chunked and combined. Nothing leaves the device. Bring-your-own-key steps instead send only that step's text from your browser directly to the provider you pick in the AI panel, with your key. The key is session-only by default and forgotten when the tab closes unless you tick Remember, and it is never written into saved or exported workflow JSON, so a shared recipe never carries a secret.</p>\n<h2>Worked example</h2>\n<p>The preset <strong>Scanned PDF to summary</strong> chains OCR (English, up to 20 pages) into an on-device standard summary: drop in a batch of scanned fictional invoices and each file produces its own summary text file, with one bad file failing in the log without stopping the batch. <strong>PDF to translated text</strong> chains extract-text into English-to-Spanish translation. Swap either AI step's engine to your API key when you need a language pair or quality the on-device models do not cover, for example summarising in Hindi.</p>\n<h2>If something looks wrong</h2>\n<p><strong>Chain problem message:</strong> a step needs text but the previous step produces a PDF; insert Extract text or OCR between them. <strong>BYOK step asks for a key:</strong> add it in the AI panel, or switch the step engine to On-device. <strong>OCR output is messy:</strong> pick the correct OCR language and a clearer scan; summarising messy OCR gives a fluent summary of the wrong words, so check the intermediate text by ending a test chain at the OCR step.</p>\n<h2>Privacy and limits</h2>\n<p>On-device recipes are fully private. BYOK recipes send text to your provider under that provider's terms and pricing, and each file in a batch is its own request on your key. Saved workflows store step choices only, never keys or file contents.</p>\n<h2>FAQ</h2>\n<p><strong>Can AI steps sit mid-chain?</strong> Yes, text steps chain into further text steps; split and pages-to-images remain final steps. <strong>Do presets download models?</strong> No, downloads start only when you press Run.</p>"},
{slug:"chat-with-pdf-10-documents-byok",tool:"ai-chatpdf-key",cat:"AI Tools",title:"Chat with up to 10 PDFs using your own API key",excerpt:"Load up to ten documents, inspect the extracted text before adding any key, then ask questions with page citations. Your key and documents go only to your provider.",mins:5,date:"12 Dec 2026",body:"<p><a href=\"/tool/ai-chatpdf-key\">Chat with PDF, your API key</a> now accepts up to <strong>10 documents</strong> at once, up from five, so a contract plus its annexures, or a set of quarterly reports, can be questioned together. Load the PDFs, text or Markdown files first: text is extracted on your device and you can inspect it before adding any key. Nothing is sent anywhere until you ask a question, and then your question and the relevant pages go from your browser directly to the provider you chose, with answers citing pages as [p.N] so you can check them against the source.</p>\n<h2>Keys, models and cost</h2>\n<p>Bring a key from Gemini, OpenRouter, Groq, Anthropic, OpenAI, Mistral, DeepSeek or a local Ollama. Keys are session-only by default and remembered on the device only if you explicitly opt in; Stackpile never sees the key, the documents or the answers. More documents means more context per question, so the tool estimates tokens and asks before sending a large request on your key. There is no automatic retry, so a failed request never silently bills you twice.</p>\n<h2>Worked example</h2>\n<p>A fictional set of eight monthly statements plus two summary reports: ask which month the warehouse bill doubled, and the answer cites the statement page it came from. Removing a document is one click and does not clear your key or the other documents.</p>\n<h2>If something looks wrong</h2>\n<p><strong>A scanned PDF extracts no text:</strong> run it through <a href=\"/tool/ocr-search-pdf\">Searchable OCR</a> first, or summarise it with the on-device <a href=\"/tool/ai-summarize\">AI Summariser</a>, which now loads files and runs an OCR pre-step itself. <strong>Answers feel vague:</strong> ask about one document or page range at a time; ten documents is a ceiling, not a recommendation for every question.</p>\n<h2>Privacy and limits</h2>\n<p>Prefer no key at all? The on-device Chat with PDF tool runs entirely in the browser. With a key, your provider's privacy and pricing terms apply to what you send. Citations help verification but do not guarantee correctness, so open the cited page before acting on a number.</p>\n<h2>FAQ</h2>\n<p><strong>Does the 10-document limit cost more?</strong> Only if the extra text is actually sent; watch the token estimate. <strong>Are keys stored?</strong> Session-only unless you opt to remember, and Clear data wipes them.</p>"},
{slug:"pdf-to-word-headings-tables-images",tool:"pdf-word",cat:"PDF",title:"PDF to Word with headings, tables and images kept",excerpt:"Convert a PDF to an editable .docx where headings use real Heading styles, tables stay tables with merged cells kept, images are embedded, several files convert at once, and scanned pages are OCR'd in the same tool.",mins:6,date:"12 Dec 2026",body:"<p>To turn a PDF into a Word document you can actually edit, open <a href=\"/tool/pdf-word\">PDF to Word</a>, choose one PDF or several, and convert. Headings come through as real Word Heading 1 to 3 styles, tables as real Word tables with merged header cells kept merged, lists as list paragraphs, and embedded pictures as pictures in the document. Several files at once each download on their own, plus one ZIP holding all of them. Nothing is uploaded: the reading, the optional OCR and the .docx assembly all happen in your browser tab.</p>\n<h2>How the rebuilding works</h2>\n<p>A PDF does not store paragraphs, headings or tables. It stores positioned glyphs: this letter, at this size, at these coordinates. The converter reads those positions back into structure. Font size against the page's body size decides headings, so a 22 pt title over 11 pt prose becomes Heading 1 and lands in Word's navigation pane. Rows of aligned cells become tables, whether the PDF drew ruled lines or only left whitespace columns. A header cell whose text spans several columns with empty neighbours stays a merged cell in Word. Wrapped prose lines are rejoined into paragraphs, and bullet and numbered lines become list paragraphs.</p>\n<h2>A worked example</h2>\n<p>Take a fictional six-page quarterly report: a big title, two paragraphs, three bullet actions, and a sales table headed by one merged cell, \"Sales by region\", over Region, Q1 and Q2 columns. The .docx you get has one Heading 1, the paragraphs rejoined, the bullets as a list, and a Word table whose first row is a single cell spanning all three columns, with North, 120, 135 and South, 98, 104 beneath it. The result card reports the counts it found, headings, paragraphs, tables, merged cells and images, so you can sanity-check the conversion before opening the file.</p>\n<h2>Scanned pages: OCR fallback, in the same tool</h2>\n<p>If a page has no text layer, the old behaviour was a dead end: go and run OCR somewhere else, then come back. Now the <strong>OCR fallback</strong> checkbox, ticked by default, reads scanned pages inside this conversion. Pick the <strong>OCR language</strong> the pages are written in, 22 languages including Hindi, Tamil and Telugu, and those pages are recognised and converted with the rest. The engine and language data download once on first use; after that recognition runs on your device. The honest limits: up to <strong>20 scanned pages per run</strong>, at roughly 10 to 60 seconds each, and OCR is weakest exactly on names, numbers and totals, so proofread those pages. The result card names which pages were OCR'd.</p>\n<h2>Settings worth knowing</h2>\n<ul>\n<li><strong>Pages</strong>: type a range like 2, 4-5 to convert part of a long document. The range applies to every file in a batch.</li>\n<li><strong>OCR fallback</strong>: untick it when you only want the text pages and do not want to wait for recognition.</li>\n<li><strong>OCR language</strong>: match the page, not your interface. The engine cannot reliably auto-detect it.</li>\n</ul>\n<p>Want a page break kept per PDF page instead of continuous flow? <a href=\"/tool/pdf-to-docx\">PDF to DOCX (Page Breaks Kept)</a> is the same engine with that one difference, handy for contracts and forms.</p>\n<h2>When it looks wrong</h2>\n<ul>\n<li><strong>A table arrives as plain lines.</strong> Its columns were too irregular for spacing detection, usually wrapped cell text. Use <a href=\"/tool/pdf-tables\">PDF to Excel</a> for the data, or rebuild that one table in Word.</li>\n<li><strong>Columns interleave.</strong> Two-column magazine layouts are the hard case for every converter; the result is a clean re-layout, not a photocopy, and exact fonts and floating boxes can differ.</li>\n<li><strong>A scan stops at page 20.</strong> That is the OCR cap per run. Convert a page range, or split the PDF and convert the parts.</li>\n<li><strong>Names or totals are wrong on scanned pages.</strong> That is OCR error, named on the result card. Correct them in Word; there is no setting that makes OCR proofread itself.</li>\n</ul>\n<h2>Questions</h2>\n<p><strong>Is my PDF uploaded?</strong> No. Conversion and OCR run locally; only the one-time OCR engine and language download touches the network.</p>\n<p><strong>How many images carry over?</strong> Embedded raster pictures, up to 50 per file, placed near their page position. Vector art is not an embedded image and does not carry.</p>\n<p><strong>Can I go back to PDF?</strong> Yes, <a href=\"/tool/docx-pdf\">Word to PDF</a> converts the edited document back, with themes and paper sizes.</p>"},
{slug:"pdf-to-excel-merged-cells-ocr",tool:"pdf-tables",cat:"PDF",title:"PDF to Excel: merged cells kept, typed values, OCR for scans",excerpt:"Extract PDF tables into a real .xlsx where merged header cells stay merged, numbers and dates calculate, sheets organise per table, page or combined, and scanned pages are OCR'd in-tool.",mins:6,date:"12 Dec 2026",body:"<p>Open <a href=\"/tool/pdf-tables\">PDF to Excel</a>, choose a PDF with tables, and convert. You get a real .xlsx workbook: tables detected from ruled lines or whitespace columns, <strong>merged header cells kept as real Excel merges</strong>, and numbers, money, percents and dates stored as typed values Excel can calculate with. Scanned pages are read by the in-tool OCR fallback instead of producing an empty sheet. Everything runs in your browser; the file is never uploaded.</p>\n<h2>Merged cells, finally emitted</h2>\n<p>The classic failure of PDF table extraction is the merged title row: \"Sales by region\" stretched over Region, Q1 and Q2 arrives as text in the first cell and blanks after it, or worse, smeared across columns. Here, a cell whose text spans several columns while its neighbours are empty is detected from the page geometry and written as an actual Excel merge, A1:C1 in that example, in every sheet layout. The result card tells you how many merged cells were kept, so you can verify against the PDF at a glance.</p>\n<h2>A worked example</h2>\n<p>A fictional one-page sales summary with that merged header and rows North, 120, 135 and South, 98, 104 converts, in the default one-sheet-per-table layout, to a sheet named P1 Table 1. The header is one merged cell, the figures are numbers, and a SUM over Q1 returns 218 without any cleanup. Switch the layout to one sheet per page to keep page context, or one combined sheet when you want a single long table to filter. CSV downloads sit beside the workbook: the first sheet alone, or every sheet as a ZIP of CSVs.</p>\n<h2>Settings that matter</h2>\n<ul>\n<li><strong>Sheets</strong>: per table for analysis, per page for context, combined for filtering.</li>\n<li><strong>Table detection</strong>: Automatic uses ruled lines when the PDF draws them, whitespace otherwise. Choose Whitespace only if ruled detection grabs header rules or page furniture.</li>\n<li><strong>Typed values</strong>: keep ticked so money, percents and dates calculate. Untick only when you need the exact printed strings, leading zeros and all.</li>\n<li><strong>Include prose</strong>: keeps non-table lines on their own sheets, useful for titles and footnotes.</li>\n<li><strong>OCR fallback and language</strong>: scanned pages are recognised in this tool, up to 20 scanned pages per run. Pick the page language; proofread figures afterwards.</li>\n</ul>\n<h2>When it scrambles</h2>\n<ul>\n<li><strong>Borderless, wrapped cells.</strong> Spacing detection struggles when cell text wraps to two lines. Compare the whitespace-only setting, and check totals before trusting them.</li>\n<li><strong>A header did not merge.</strong> Merging needs empty neighbours. If the next column holds text on that row, the header is not a merge in the source either.</li>\n<li><strong>OCR figures are off by a digit.</strong> Recognition error on scanned pages, named on the result card. There is no substitute for checking the totals row.</li>\n<li><strong>Prose vanished.</strong> It is left out by default; tick Include prose to keep it.</li>\n</ul>\n<h2>Questions</h2>\n<p><strong>Does it work on a scanned statement?</strong> Yes, through OCR fallback, with the 20 scanned page cap and proofreading caveat above. For a scan you need to keep as a document, <a href=\"/tool/ocr-search-pdf\">OCR to Searchable PDF</a> is the better tool.</p>\n<p><strong>Only need the words?</strong> <a href=\"/tool/pdf-text\">PDF to Text</a> in Layout mode keeps columns side by side as plain text.</p>\n<p><strong>Is anything uploaded?</strong> No. Detection, OCR and workbook building are local; the OCR engine and language data download once on first use.</p>"},
{slug:"ocr-fallback-searchable-pdf",tool:"ocr-search-pdf",cat:"PDF",title:"OCR fallback everywhere, and searchable PDFs in any script",excerpt:"Scanned pages are now OCR'd inside PDF to Word, Excel and Extract Text, the page cap rises from 5 to 20, and the searchable PDF text layer carries real characters so Hindi, Tamil and Arabic search and copy correctly.",mins:6,date:"12 Dec 2026",body:"<p>Three changes make scanned documents first-class here. PDF to Word, PDF to Excel and Extract Text now read scanned pages with an <strong>OCR fallback inside the tool</strong>, instead of handing you off to OCR and back. The OCR page cap rises from 5 to <strong>20 pages per run</strong>, stated plainly with the time it takes. And <a href=\"/tool/ocr-search-pdf\">OCR to Searchable PDF</a> writes its invisible text layer with real Unicode characters, so Hindi, Tamil, Arabic, Chinese and other scripts search and copy as themselves. Recognition always runs on your device; only the engine and language data download, once.</p>\n<h2>The fallback, unified</h2>\n<p>Mixed documents are the common case: a report whose text pages are fine and whose signed appendix is a scan. Previously the appendix silently contributed nothing, or the whole conversion stopped at a \"this looks scanned\" card. Now each converter checks page by page. Pages with a text layer convert as before; pages without one are rendered and recognised on the spot, in the <strong>OCR language</strong> you pick from 22, and their words join the same Word document, workbook or text file. The result card names the OCR'd pages so you know where to proofread.</p>\n<h2>The cap, raised honestly</h2>\n<p>OCR is slow because your device does it: roughly 10 to 60 seconds a page. The old cap of 5 pages protected you from a long wait by quietly truncating documents. The cap is now 20 scanned pages per run in the converters, and the first 20 pages in the OCR and searchable-PDF tools, with progress shown page by page. Past the cap, the result says exactly which pages were skipped and what to do: convert a page range, or split the PDF and run the parts. No silent truncation either way.</p>\n<h2>Searchable PDFs in any script</h2>\n<p>The searchable PDF keeps the scanned page as the visible image and hides recognised words over it in an invisible layer, so find, selection and copy work. That layer used to be written in a Latin font, which meant a Hindi notice could be recognised correctly and still search as nothing. The layer is now a Unicode-mapped font: each recognised character, Devanagari, Tamil, Arabic, Chinese, carries its real code point. A fictional three-page Hindi notice becomes a PDF where searching the Devanagari word for notice finds it, and copying a line pastes Devanagari text.</p>\n<h2>A worked example</h2>\n<p>A fictional 24-page loan file: 18 text pages, then a 6-page scanned agreement. Converted with <a href=\"/tool/pdf-word\">PDF to Word</a> and OCR fallback ticked, the 18 pages convert from their text layer, the 6 scanned pages are recognised in about three minutes, and the result card lists pages 19 to 24 as OCR'd. Names and amounts on those pages get a proofread; the rest needs none. The same file in <a href=\"/tool/pdf-tables\">PDF to Excel</a> would OCR the scanned statement pages and detect their tables, and in <a href=\"/tool/pdf-text\">PDF to Text</a> the recognised words land in Reading or Layout mode like any other text.</p>\n<h2>When OCR disappoints</h2>\n<ul>\n<li><strong>Find locates nothing in a searchable PDF.</strong> Usually the wrong language was picked, or the scan is faint or rotated. Pick the page language, straighten the scan, rerun.</li>\n<li><strong>Names and totals are wrong.</strong> OCR is weakest exactly there. The tools name the OCR'd pages; check those against the scan.</li>\n<li><strong>Pages past 20 are missing.</strong> The cap, stated on the result. Split or use a page range.</li>\n<li><strong>The first run is slow to start.</strong> The engine and language data download once, a few MB, then your browser caches them.</li>\n</ul>\n<h2>Questions</h2>\n<p><strong>Is my scan uploaded for OCR?</strong> No. Recognition and document building happen in your browser tab.</p>\n<p><strong>Which tool for a scan?</strong> Editable document: PDF to Word. Figures: PDF to Excel. Plain words: Extract Text. A document that stays a document, now searchable: OCR to Searchable PDF.</p>\n<p><strong>Can I turn the fallback off?</strong> Yes, untick it in any converter to convert text pages only and skip the wait.</p>"},
{slug:"merge-pdf-pages-in-order",tool:"pdf-merge",cat:"PDF",title:"Merge PDFs in the right order: drag, page ranges and page sizes",excerpt:"Combine several PDFs into one file in exactly the order you want — drag cards to reorder, take only some pages from a file, and spot a landscape page before it lands in the middle.",mins:6,date:"12 Dec 2026",body:'<p>To merge PDFs in a chosen order, open <a href="/tool/pdf-merge">Merge PDF</a>, add your files, drag each card by its <strong>Drag to reorder</strong> handle until the numbered cards read in the order you want, then press <strong>Merge PDFs</strong>. If you only want part of a file, type a range such as <strong>2-4</strong> in that card’s <strong>Pages from this file</strong> box and leave the others blank. Everything runs in your browser tab; the files are never uploaded.</p><h3>What each card tells you</h3><p>Every queued file gets a card with its first-page thumbnail, page count, file size and first-page size in millimetres with the paper name when it matches a standard — “210 × 297 mm (A4)”, for example. That last detail earns its keep when one input is US Letter among A4 pages, or a landscape appendix hiding among portrait pages: you see it before merging, not after printing. The header above the cards totals the files, pages and bytes in the queue.</p><h3>A worked example</h3><p>Say you are assembling an application pack from three fictional files: a 3-page cover letter, a 6-page report where only pages 2–4 are relevant, and a 2-page appendix. Add all three, drag the appendix card after the report, type <strong>2-4</strong> in the report card’s range box, and merge. The result is one 8-page PDF — 3 + 3 + 2 — named after the cover letter with a merged suffix, and the result card lists exactly which pages came from each file so you can audit the pack before sending it.</p><h3>Settings that matter</h3><p>Start with two decisions: queue order and per-file ranges. Ranges accept commas and dashes (<strong>1-3,5</strong>) and keep the order you type within that file. Blank means the whole file. Earlier and Later buttons do the same job as dragging for keyboard and small-screen use, and Remove drops a card without touching the others. Pages are copied, not re-rendered, so text stays selectable and images keep their quality; the merged size is roughly the inputs combined.</p><h3>When it goes wrong</h3><p><strong>Symptom:</strong> “report.pdf: Page 9 isn’t in this PDF — it has 6 pages.” <strong>Cause:</strong> that card’s range runs past the end of its file. <strong>Fix:</strong> correct the range on the named card, or clear it to take every page. <strong>Symptom:</strong> the merge stops saying a file is password-protected. <strong>Cause:</strong> one queued PDF needs its open password. <strong>Fix:</strong> run that file through <a href="/tool/pdf-unlock">Unlock PDF</a> and queue the unlocked copy in its place. <strong>Symptom:</strong> pages in the wrong order. <strong>Cause:</strong> output order is queue order, always. <strong>Fix:</strong> drag the cards and re-check the numbered names.</p><h3>Privacy and limits</h3><p>Thumbnails, ranges and page copying all happen on your device. Bookmarks and form fields from source files may not carry into the merged copy, and there is no stated file-count cap — the practical ceiling is your tab’s memory, so very large sets merge more safely in two batches. If the result is too big to email, <a href="/tool/pdf-compress">Compress PDF</a> can aim at a target size, and <a href="/tool/pdf-extract-pages">Extract PDF Pages</a> pulls pages back out. Related reading: <a href="/blog/compress-pdf-under-2mb">compress a PDF under 2 MB</a> and <a href="/blog/split-pdf-every-mode">every split mode explained</a>.</p><h3>FAQ</h3><p><strong>Can I take pages from a file in a different order?</strong> Within one card, yes — type 5,2-3 and those pages land in that order. <strong>Does merging shrink anything?</strong> No; it copies pages untouched. <strong>Alternate pages instead of whole files?</strong> Use <a href="/tool/pdf-altmerge">Alternate-Merge</a> or <a href="/tool/pdf-interleave">Interleave</a> for front-and-back scans. <strong>Can I crop one file as it merges?</strong> Yes — <strong>Crop sides</strong> on its card opens a draggable box over the first-page preview with Left, Right, Top and Bottom sliders in percent, a uniform-inset preset, and a choice of all pages or page 1 only. Sides are measured as the page will appear after that file’s Rotate setting, and with page-size unify the crop lands first, so fit, fill and stretch place the cropped region. Crop trims the visible area only; the trimmed content stays in the file, so never crop to hide anything secret.</p>'},
{slug:"compress-pdf-under-2mb",tool:"pdf-compress",cat:"PDF",title:"Compress a PDF under 2 MB (or any upload limit) without guessing",excerpt:"Target-size compression with Under 1, 2, 5 and 10 MB presets, a side-by-side quality preview with zoom, a Cancel button, and an honest answer when the target cannot be met.",mins:6,date:"12 Dec 2026",body:'<p>To compress a PDF under a specific size, open <a href="/tool/pdf-compress">Compress PDF</a>, choose the <strong>Target size</strong> level, pick <strong>Under 2 MB</strong> (or 1, 5 or 10 MB, or type your own MB/KB number), check the side-by-side preview, and press <strong>Compress to under 2 MB</strong>. The tool tries quality levels best-first — 220 DPI down to 40 DPI — and stops at the first result that fits. It runs entirely on your device.</p><h3>Levels versus target size</h3><p>The four classic levels still exist: <strong>Lossless</strong> only tidies the file structure and keeps text selectable; <strong>Screen</strong> re-renders at 100 DPI, <strong>Balanced</strong> at 150 DPI and <strong>Press quality</strong> at 220 DPI. Whichever you pick, the lossless re-save is always tried too and the smallest honest result wins, so a quality level sometimes hands you back a lossless copy with its text intact. Target size simply automates the re-running: instead of guessing Screen, checking, and guessing again, it searches the ladder for you.</p><h3>Check quality before you commit</h3><p>The preview shows the same page as the original and as a simulated re-encode at the chosen level, side by side. Page through the document and zoom from 50% to 200% to judge small print and photo detail. For Target size the preview simulates the likely level and labels itself as a simulation, because the exact level depends on the search. A long run can be stopped with the <strong>Cancel</strong> button; no file is made and the original is untouched.</p><h3>A worked example</h3><p>Imagine a fictional 18-page scanned report at 6.4 MB that a portal rejects over 2 MB. Under 2 MB tries 220, 200, 180 and 150 DPI, each still over, then fits at 110 DPI with a 1.8 MB result — the card reports the percentage saved and the DPI used, and warns that text is now part of the page image. If the same file were text-only at 1.6 MB, the card would instead say it is already under 2 MB and lead with keeping your original.</p><h3>When the target cannot be met</h3><p><strong>Symptom:</strong> “Smallest honest result: 2.4 MB — still over 2 MB.” <strong>Cause:</strong> every level down to 40 DPI was tried and the pages cannot shrink further without becoming unreadable. <strong>Fix:</strong> accept the smallest copy, remove pages first with <a href="/tool/pdf-delete">Delete PDF Pages</a>, or split it into parts under the limit with <a href="/tool/pdf-split-size">Split PDF by File Size</a> — the result card offers that handoff. <strong>Symptom:</strong> text no longer selectable. <strong>Cause:</strong> a re-encode won. <strong>Fix:</strong> use Lossless and accept a larger file, or compress a copy and keep the original for searching.</p><h3>Privacy and limits</h3><p>Preview, rendering and the size search run in your browser; contracts and ID scans never leave the device. Re-encoded pages lose selectable text and links, and a file that is already optimised will not shrink — the tool says so instead of offering a bigger download. See also <a href="/blog/split-pdf-every-mode">split modes</a> and the <a href="/tool/pdf-size-analyzer">PDF Size Analyzer</a> for where the bytes sit.</p><h3>FAQ</h3><p><strong>Which preset for email?</strong> Under 5 MB is a safe habit; Under 2 MB suits most portals. <strong>Can I set 500 KB?</strong> Yes — custom target 500 with the KB unit. <strong>Does target mode always hit the number?</strong> No tool honestly can; this one reports the floor it reached instead of pretending.</p>'},
{slug:"split-pdf-every-mode",tool:"pdf-split",cat:"PDF",title:"Split a PDF every way: Pick, ranges, by size, bookmarks and text",excerpt:"One Split PDF tool with ten modes — tap-to-pick pages, custom ranges with cut points, equal parts, halves, parts under a size target, chapters by bookmark, and sections by text search.",mins:7,date:"12 Dec 2026",body:'<p>Open <a href="/tool/pdf-split">Split PDF</a> and choose a <strong>Split mode</strong>: extract a range, <strong>Pick pages by tapping</strong>, custom ranges, equal parts, every page on its own, fixed-size parts, two halves, <strong>by file size</strong>, <strong>by bookmarks</strong> or <strong>by text search</strong>. The live list under the page grid always shows the files you will get, and multi-file results download individually (up to 12) plus as a ZIP. Pages are copied untouched, on your device.</p><h3>The grid modes</h3><p><strong>Extract a page range</strong> takes typed pages such as 1-3,5 — or tap thumbnails and the box fills in. <strong>Pick mode</strong> is the visual route: tap pages, or use Select odd, even or blank, Select all and Invert, then take one PDF or one per picked page. <strong>Custom ranges</strong> makes one file per comma-separated range, and clicking <strong>✂ Cut after</strong> on a thumbnail sets cut points that write the ranges for you. <strong>Equal parts</strong> and <strong>Fixed-size parts</strong> chunk by count, <strong>Every page</strong> explodes the file, and <strong>Two halves</strong> gives the first half the extra page on odd counts. Grid zoom makes thumbnails bigger when you are judging scans.</p><h3>The variant modes</h3><p>Under <strong>Variant options</strong>: <strong>By file size</strong> packs pages into parts under a preset (500 KB to 25 MB) or custom target, flagging any single page that alone exceeds it. <strong>By bookmarks</strong> cuts at top-level bookmarks, down to level 2, or every level, naming parts from section titles, with pages before the first bookmark kept, attached or dropped as you choose. <strong>By text search</strong> takes comma-separated terms with optional regular expressions and exact-case matching, and either extracts matching pages or splits at each match so a new file starts on every matching page.</p><h3>A worked example</h3><p>A fictional 12-page invoice bundle mentions “invoice” on pages 2, 5 and 9. By text in extract mode gives one 3-page PDF. Switch to split at each match with pre-match pages kept, and you get four files: page 1, pages 2–4, pages 5–8 and pages 9–12 — one per invoice, each downloadable plus a ZIP. The same bundle in Pick mode with pages 2, 5 and 9 tapped gives the extract result visually.</p><h3>When it goes wrong</h3><p><strong>Symptom:</strong> “Page 30 isn’t in this PDF.” <strong>Cause:</strong> a typed range runs past the end. <strong>Fix:</strong> correct the number; nothing is silently dropped. <strong>Symptom:</strong> By bookmarks finds nothing to cut. <strong>Cause:</strong> the PDF has no outline, whatever its headings look like. <strong>Fix:</strong> split by text on the heading words. <strong>Symptom:</strong> by-text matches nothing in a scan. <strong>Cause:</strong> no text layer. <strong>Fix:</strong> run OCR first; the tool flags scanned pages rather than guessing.</p><h3>Privacy, limits and standalone tools</h3><p>Splitting reads and rebuilds the file in your browser; the original is unchanged. The same engines power the standalone <a href="/tool/pdf-extract-pages">Extract PDF Pages</a>, <a href="/tool/pdf-split-size">Split by File Size</a> (with a live measured part preview), <a href="/tool/pdf-split-bookmark">Split by Bookmarks</a> and <a href="/tool/pdf-split-text">Split by Text Search</a> tools if you prefer a dedicated page. Related: <a href="/blog/delete-or-extract-pdf-pages">delete or extract pages</a> and <a href="/blog/merge-pdf-pages-in-order">merge in order</a>.</p><h3>FAQ</h3><p><strong>Which mode for an upload cap?</strong> By file size. <strong>For chapters?</strong> By bookmarks. <strong>Does splitting hurt quality?</strong> No — pages are copied, text stays selectable.</p>'},
{slug:"delete-or-extract-pdf-pages",tool:"pdf-extract-pages",cat:"PDF",title:"Delete or extract PDF pages: odd, even and blank shortcuts",excerpt:"Tap pages, type ranges, or mark odd, even and blank pages in one press — with Select all, Invert and grid zoom — whether you are removing pages or pulling them out.",mins:5,date:"12 Dec 2026",body:'<p>To remove pages, open <a href="/tool/pdf-delete">Delete PDF Pages</a>; to pull pages out into a new file, open <a href="/tool/pdf-extract-pages">Extract PDF Pages</a>. Both show the same tappable page grid with <strong>Odd</strong>, <strong>Even</strong> and <strong>Blank</strong> shortcuts, <strong>Select all</strong>, <strong>Invert selection</strong>, <strong>Clear</strong> and grid zoom. Tap pages or type numbers such as 2,4-5 — the typed box and the grid always show the same selection — then run. Everything happens on your device.</p><h3>Choosing the right tool</h3><p>Delete keeps everything except the marked pages. Extract keeps exactly the marked pages, as one combined PDF or one PDF per page with a ZIP. The shortcuts flip meaning with the tool: Delete odd pages is the classic duplex-scan cleanup, while Select odd pages in Extract is how you take the fronts. Invert is the bridge between the two mindsets — mark the few pages you care about, invert, and the selection becomes everything else.</p><h3>Blank-page detection, honestly</h3><p>The Blank shortcut renders every page small and measures non-white pixels, using the same threshold as <a href="/tool/pdf-remove-blank">Remove Blank Pages</a>. A page with a faint footer, stamp or show-through from the next sheet can read as blank or not depending on how light it is, so the marked thumbnails are shown for your judgement before anything runs. If no page qualifies, the tool says “No blank pages found” and marks nothing, rather than guessing.</p><h3>A worked example</h3><p>A fictional 12-page scan has blank backs on pages 2, 4, 6, 8, 10 and 12. In Delete, one press of <strong>Delete blank pages</strong> marks all six; the footer confirms 6 will remain, and the result is a 6-page PDF. In Extract, <strong>Select odd pages</strong> marks 1, 3, 5, 7, 9, 11 and One PDF gives the same six pages as a fresh file — same outcome, opposite framing, whichever matches how you think about the job.</p><h3>When it goes wrong</h3><p><strong>Symptom:</strong> “That would delete every page — keep at least one.” <strong>Cause:</strong> the marks cover the whole document, often after Select all. <strong>Fix:</strong> untap a page or Clear and mark again. <strong>Symptom:</strong> the Extract button will not press. <strong>Cause:</strong> nothing is selected yet, and the hint says so. <strong>Fix:</strong> tap pages or use a shortcut. <strong>Symptom:</strong> a range like 5-2 is refused. <strong>Cause:</strong> ranges run small to large. <strong>Fix:</strong> write 2-5.</p><h3>Privacy and limits</h3><p>Surviving and extracted pages are copied untouched, so text stays selectable and quality is unchanged; the original file is never modified or uploaded. Thumbnails render for the first 60 pages of very long documents, while shortcuts and typed ranges still cover every page. For whole-document cuts see <a href="/blog/split-pdf-every-mode">every split mode</a>, and for reordering what remains, <a href="/tool/pdf-reorder">Reorder PDF Pages</a>.</p><h3>FAQ</h3><p><strong>Can I extract one PDF per page?</strong> Yes, under Download as in Extract. <strong>Does deleting shrink the file?</strong> Roughly by the share of pages removed. <strong>Password-protected file?</strong> Unlock it first, then delete or extract from the copy.</p>'},
{slug:"sign-pdf-initials-saved-signature",tool:"pdf-sign",cat:"PDF",title:"Sign a PDF with initials and a saved signature, on one page or every page",excerpt:"Typed signature styles and ink colours, signing every page or a typed list, initials in the corner, and remembering your signature on your own device for reuse, without uploading the document.",mins:6,date:"12 Dec 2026",body:"<p>To sign a PDF without uploading it, open <a href=\"/tool/pdf-sign\">Sign PDF</a>, choose the file, type your name, and click the preview where the signature should sit. Pick <strong>Sign which pages</strong>: the last page, every page, or a typed list such as 1,3-4. Choose a <strong>signature style</strong> (script, serif, bold sans or typewriter), an <strong>ink colour</strong> and a size. Tick <strong>Also add my initials</strong> to stamp your initials at the bottom-right of every page, keep or drop the date line, then run and download. For a drawn signature instead of a typed one, open <a href=\"/tool/pdf-studio\">PDF Studio</a>, Edit and Annotate, Signature, draw on the pad, and click each page to place it; Place initials instead puts initials derived from your name.</p>\n<h3>Remembering a signature, honestly</h3>\n<p>Tick <strong>Remember my typed signature on this device</strong> and the name and style are stored in this browser only, never uploaded. Next time, tick <strong>Use my remembered signature</strong> and leave the name box empty. In PDF Studio the drawn version works the same way: tick Remember my drawn signature, use it once, and a Use saved signature button appears on later visits, with Forget saved signature beside it. On a shared computer, do not remember a signature, and Clear data in Settings removes a remembered one. A remembered signature is a convenience for internal approvals. It is not a certificate-based e-signature, it proves nothing about who clicked, and any document that needs legal non-repudiation belongs in a proper signing service.</p>\n<h3>A worked example</h3>\n<p>A fictional four-page services agreement needs a full signature on page 4 and initials on every page. In Sign PDF, type the name, set Sign which pages to the typed list 4, click above the signature line in the preview, tick initials and the date line, and run. The result card states the signed page, that initials were added to every page, and the file sizes before and after. Open the copy and check the signature did not cover the printed name line; if it did, rerun and click a little higher. The original file is untouched throughout.</p>\n<h3>Settings guidance</h3>\n<p>Script at medium size in dark blue reads as a signature without shouting. Bold sans suits internal approvals where legibility matters more than flourish. Signing every page suits documents where each page must carry the mark; a typed list suits annexures. Initials alone, without a full signature, are a PDF Studio job: place initials in each corner by hand so they never cover footer text.</p>\n<h3>When it goes wrong</h3>\n<p><strong>Symptom:</strong> the tool says no remembered signature exists. <strong>Cause:</strong> Use remembered was ticked before anything was saved, or site data was cleared. <strong>Fix:</strong> type the name, tick Remember, and run once. <strong>Symptom:</strong> the signature lands in the same spot on every page and covers text on one of them. <strong>Cause:</strong> one placement is applied to each signed page. <strong>Fix:</strong> sign that page separately with its own placement, or place marks page by page in PDF Studio. <strong>Symptom:</strong> a signature field in a form is still empty after signing. <strong>Cause:</strong> a typed signature drawn on the page does not fill a cryptographic signature field. <strong>Fix:</strong> for internal use, place the signature over the field area; for certified signing, use a signing service.</p>\n<h3>Privacy and limits</h3>\n<p>Everything runs in the tab. The document is never uploaded, and a remembered signature stays in this browser. Certificate-based e-signing and certified PDFs are deliberately not offered: they need a private key and certificate chain that a static page must never hold or ask for.</p>\n<h3>FAQ</h3>\n<p><strong>Can I sign every page at once?</strong> Yes, choose Every page, or list pages such as 1,3-4. <strong>Can I draw instead of type?</strong> Yes, in PDF Studio, with initials and saved-drawing reuse. <strong>Is a typed signature legally binding?</strong> That depends on your jurisdiction and the document; this tool makes an approval mark, not a certified signature. <strong>Where is a remembered signature stored?</strong> In this browser only, removable with Forget or Clear data.</p>"},
{slug:"fill-pdf-form-flatten-or-keep-fillable",tool:"pdf-formfill",cat:"PDF",title:"Fill a PDF form: click the fields, navigate them, then flatten or keep fillable",excerpt:"List AcroForm fields with plain-words types, fill by name=value or by clicking field outlines on the page in PDF Studio, step through fields with Previous and Next, and choose flattening deliberately.",mins:6,date:"12 Dec 2026",body:"<p>A fillable PDF form holds AcroForm fields: text boxes, checkboxes, choices, radio groups and sometimes signature fields. <a href=\"/tool/pdf-formfill\">Fill PDF Form</a> lists every field with a plain-words type and its current value when you run it with the box empty. Type one <strong>field-name=value</strong> per line, copying names exactly, and run again. Anything that matches no field is reported by name, so a partial fill never looks complete. If you would rather see where fields sit, open the file in <a href=\"/tool/pdf-studio\">PDF Studio</a>: detected fields are outlined on the page itself in the Edit and Annotate tab, clicking an outline jumps to that field, and <strong>Previous field</strong> and <strong>Next field</strong> step through them in order with a position readout.</p>\n<h3>Flatten, or keep fillable</h3>\n<p>Both tools ask the same question with a <strong>Flatten on export</strong> choice, ticked by default. Flattened, the filled values become fixed page text: nobody can edit them, and no reader can render them differently. Unticked, the fields stay fillable in the copy, which is right when the next person must complete their section. Decide by who receives the file. Sending a finished application: flatten. Sending a form for someone else to complete: do not fill it at all, or keep it fillable. The result card states which way the copy was made, so there is no guessing later.</p>\n<h3>A worked example</h3>\n<p>A fictional expense form has fields full_name, subscribe as a checkbox, and department as a choice. Listing first shows the exact names and the allowed department options. Filling with full_name set, subscribe=yes and a department copied from the options fills all three. A typo such as ful_name is reported as not found and the fill is labelled partial, instead of silently dropping the line. With flatten ticked, the downloaded copy shows the values as fixed text and the fields no longer respond to clicks, which is the check to run before sending.</p>\n<h3>When it goes wrong</h3>\n<p><strong>Symptom:</strong> the tool says the PDF has no fillable fields. <strong>Cause:</strong> it is a flat or scanned form, pictures of fields rather than real ones. <strong>Fix:</strong> place text over the lines with the Text tool in PDF Studio, or use the form creator to build a real form. <strong>Symptom:</strong> a choice value is rejected. <strong>Cause:</strong> the value must match one of the listed options exactly. <strong>Fix:</strong> copy the option spelling from the field list. <strong>Symptom:</strong> a signature field will not fill. <strong>Cause:</strong> signature fields need a signing process, not typed text. <strong>Fix:</strong> place a signature over the area in PDF Studio for internal use, or use a signing service for certified signing. <strong>Symptom:</strong> values vanish in another reader. <strong>Cause:</strong> appearances were not regenerated. <strong>Fix:</strong> flatten on export, which bakes the values into the page.</p>\n<h3>Privacy and limits</h3>\n<p>Listing, filling and flattening all run in this tab; the form and its contents are never uploaded. Flat and scanned forms cannot be filled as fields; instead, the Manual text box in Fill PDF Form places text on any page as page | x% | y% | text lines, drawn onto the page itself, and can be combined with field filling in one run.</p>\n<h3>FAQ</h3>\n<p><strong>How do I see field names?</strong> Run Fill PDF Form with the box empty. <strong>Can I click fields on the page?</strong> Yes, in PDF Studio, where outlines are drawn on the page and Previous and Next step through fields. <strong>Should I flatten?</strong> Flatten a finished form you are sending; keep fillable only when someone else must still type. <strong>What about checkboxes?</strong> Use yes or no values, or tick them in PDF Studio.</p>"},
{slug:"redact-pdf-several-terms-box-colour",tool:"pdf-secure-redact",cat:"PDF",title:"Redact several terms at once, in the box colour you choose, and verify removal",excerpt:"Secure redaction that removes text instead of covering it: several comma-separated terms counted one by one, a choice of box colour, drawn boxes in PDF Studio, and a byte check on the finished file.",mins:6,date:"12 Dec 2026",body:"<p>Covering text with a black rectangle does not remove it; anyone can copy the words from underneath. <a href=\"/tool/pdf-secure-redact\">Secure PDF Redaction</a> rebuilds every page as a 200 DPI picture with boxes burned in over the text you name, so the words are gone from the file. Name <strong>several terms separated by commas</strong>, such as an account number, a name and an email, and each term is counted separately in the result. Pick a <strong>box colour</strong>: black, white, grey, red or blue. Colour changes only what the box looks like. A white box on a white page hides the gap visually, and the text under it is still removed, because the page is a picture either way. For boxes placed by hand, <a href=\"/tool/pdf-studio\">PDF Studio</a> Secure Redact tab draws boxes on the page, searches several comma-separated terms across all pages, and rasterises only the pages that carry redactions, leaving other pages as crisp vector text.</p>\n<h3>Verification is part of the tool</h3>\n<p>After building the copy, the tool checks the finished file bytes for every named term and reports the result. Terms that were not found in the text layer are named too, because a term sitting inside a scanned image cannot be found by searching, and silence would look like success. Read the per-term counts: a count of zero means that term was not boxed anywhere, whatever the headline total says.</p>\n<h3>A worked example</h3>\n<p>A fictional two-page statement names an account number on page 1, a contact email on both pages, and a reference code that turns out to be inside a scanned stamp image. Redacting all three terms reports boxes for the account number and the email, names the reference code as not found, and confirms none of the found terms appears in the output bytes. The stamp still needs a hand-drawn box in PDF Studio, where only that page is rasterised and the other page keeps selectable text. That division of labour, search for text, draw for images, is the reliable pattern.</p>\n<h3>When it goes wrong</h3>\n<p><strong>Symptom:</strong> a term is reported not found but you can see it. <strong>Cause:</strong> it lives in a scanned image, or the text layer splits it with odd spacing. <strong>Fix:</strong> draw a box over it in PDF Studio, or try a shorter distinctive part of the term. <strong>Symptom:</strong> the copy text is no longer selectable anywhere. <strong>Cause:</strong> secure redaction rebuilds pages as pictures; that is the cost of removal. <strong>Fix:</strong> use PDF Studio selective redaction so untouched pages stay vector. <strong>Symptom:</strong> a light box colour looks like nothing was redacted. <strong>Cause:</strong> white and grey boxes blend with the page by design. <strong>Fix:</strong> check the byte verification line, and choose black when the reader must see that redaction happened.</p>\n<h3>Privacy and limits</h3>\n<p>Redaction runs in this tab and the document is never uploaded. Pattern-based finds, such as card and ID numbers, are the job of <a href=\"/tool/auto-redact-pii\">Auto-Redact PII</a> with its review step. No tool can promise a document is safe to share; read the redacted copy yourself before sending.</p>\n<h3>FAQ</h3>\n<p><strong>Is a white box as secure as a black one?</strong> Yes. The page is rebuilt as a picture and the text is removed; colour is presentation only. <strong>How many terms can I name?</strong> Several, separated by commas, each counted and byte-checked. <strong>Why is selectable text gone?</strong> Rebuilt picture pages have no text layer. PDF Studio keeps untouched pages selectable. <strong>What about scanned pages?</strong> Draw boxes by hand in PDF Studio.</p>"},
{slug:"invert-pdf-colours-pages-dpi-preserve-photos",tool:"pdf-invert",cat:"PDF",title:"Invert PDF colours by page range and resolution, keeping photos natural",excerpt:"Dark-mode reading for bright PDFs: invert all, odd, even or typed pages at 100 to 300 DPI, keep photos in their original colours, and leave untouched pages selectable.",mins:5,date:"12 Dec 2026",body:"<p><a href=\"/tool/pdf-invert\">Invert PDF Colours</a> turns white pages black and black text white for dark-mode reading of bright documents. Choose <strong>pages to invert</strong>: all pages, odd pages, even pages, or a typed range such as 2,4-5. Choose the <strong>output resolution</strong> from 100 DPI for a smaller file to 300 DPI for print sharpness. Tick <strong>Keep photos and images in their original colours</strong> to flip text and background while photo regions stay natural. Pages you do not invert are copied untouched, so their text stays selectable and searchable; inverted pages are rebuilt as pictures, and the result card says exactly which pages were inverted and at what resolution.</p>\n<h3>Choosing scope and resolution</h3>\n<p>All pages suits a uniform report read at night. Odd or even suits duplex material where only one side is a bright scan. A typed range suits a document with a few glaring appendix pages among already-dark slides. Resolution is a size trade: 150 DPI is the balanced default for screen reading, 100 DPI keeps a long document small, and 200 or 300 DPI earns its size when small print must stay crisp or the copy will be printed. Inverting twice returns roughly the original colours but not the original file, because each pass rebuilds pages as pictures; keep the original.</p>\n<h3>A worked example</h3>\n<p>A fictional six-page report has bright text pages and a photo appendix on pages 5 and 6. Inverting the typed range 1-4 at 150 DPI leaves the appendix copied untouched, photos natural and captions selectable, while the text pages become dark pictures. Inverting all six with preserve-photos ticked instead flips the appendix backgrounds and captions but restores the photo regions, and the result reports how many photo regions were kept. If a page has no separate photo region, the tool says it was inverted whole rather than claiming a preservation that did not happen.</p>\n<h3>When it goes wrong</h3>\n<p><strong>Symptom:</strong> photos look like negatives. <strong>Cause:</strong> preserve-photos was off, or the photo is part of a full-page scan with no separate image region. <strong>Fix:</strong> tick preserve, and for scanned pages invert only the pages without photos. <strong>Symptom:</strong> text is blurry. <strong>Cause:</strong> resolution too low for the print size. <strong>Fix:</strong> rerun at 200 or 300 DPI. <strong>Symptom:</strong> the file grew a lot. <strong>Cause:</strong> picture pages at high DPI are heavier than vector text. <strong>Fix:</strong> drop to 100 or 150 DPI, or invert fewer pages. <strong>Symptom:</strong> a typed range is rejected. <strong>Cause:</strong> a page number outside the document, or a backwards range. <strong>Fix:</strong> the error names the problem token; correct it and rerun.</p>\n<h3>Privacy and limits</h3>\n<p>Inversion runs in this tab and the document is never uploaded. Inverted pages lose selectable text because they are pictures; that limit is stated on the tool and in the result, and untouched pages keep theirs.</p>\n<h3>FAQ</h3>\n<p><strong>Can I invert only some pages?</strong> Yes: odd, even, or a typed range, with other pages copied untouched. <strong>What DPI should I pick?</strong> 150 for screen, 100 for small files, 200 to 300 for print. <strong>Do photos have to invert?</strong> No, tick preserve-photos; regions that cannot be identified are reported honestly. <strong>Is inverted text searchable?</strong> No, inverted pages are pictures. Keep the original for searching.</p>"},
{slug:"organize-pdf-pages-grid-zoom",tool:"pdf-studio",cat:"PDF",title:"Organize PDF pages: drag, zoom the grid, rotate, duplicate, extract",excerpt:"Reorder pages visually in PDF Studio’s Organize tab or the Reorder tool — with grid zoom for judging thumbnails, rotate, duplicate, delete and extract-selected built in.",mins:5,date:"12 Dec 2026",body:'<p>To organize PDF pages visually, open <a href="/tool/pdf-studio">PDF Studio</a> and stay on the <strong>1. Organize Pages</strong> tab: drag cards into order, use the <strong>Organize grid zoom</strong> Smaller and Larger buttons until thumbnails are readable, and use each card’s Rotate, Duplicate, Move and Delete buttons. Tick <strong>Select for extract</strong> on pages and press <strong>Extract selected</strong> to spin them into their own PDF. For a single file where only the order changes, <a href="/tool/pdf-reorder">Reorder PDF Pages</a> offers the same drag grid with grid zoom, arrow buttons and a typed order.</p><h3>Why grid zoom matters</h3><p>At the default card size you can read page numbers but not content. Zooming the grid larger trades pages-per-screen for legibility — the difference between guessing which scan is the signed copy and actually seeing the signature. Zooming smaller shows the whole document shape at once, which is how you spot a duplicated section or a chapter in the wrong place. The percentage readout keeps you oriented, and zoom never changes the document, only your view of it.</p><h3>A worked example</h3><p>A fictional 9-page scan arrives with the appendix (pages 7–9) before the conclusion (page 6) and one page rotated sideways. Zoom the grid up until headings are readable, drag the conclusion card before the appendix, press Rotate on the sideways page, duplicate the title page for a second copy, then select pages 7–9 for extract if the appendix also needs to travel alone. Download the finished PDF; the session can be resumed later from the draft banner if you close the tab.</p><h3>Settings and neighbours</h3><p>Organize is one of three Studio tabs: <strong>Edit &amp; Annotate</strong> adds text, highlights, shapes and signatures, and <strong>Secure Redact</strong> removes content for real. Blank pages and pages from other PDFs or images can be added in Organize and dragged into place. If you only need pages gone or pulled out, the dedicated <a href="/tool/pdf-delete">Delete</a> and <a href="/tool/pdf-extract-pages">Extract</a> tools add odd, even and blank shortcuts.</p><h3>When it goes wrong</h3><p><strong>Symptom:</strong> dragging selects text instead of moving a card. <strong>Cause:</strong> the drag started on a button or checkbox inside the card. <strong>Fix:</strong> drag from the thumbnail or card edge, or use Move left and right. <strong>Symptom:</strong> a rotated page still looks sideways in another reader. <strong>Cause:</strong> rotation is stored as page metadata some readers honour differently. <strong>Fix:</strong> check the downloaded file, and use <a href="/tool/pdf-rotate">Rotate PDF</a> for a dedicated pass. <strong>Symptom:</strong> thumbnails are blurry at high zoom. <strong>Cause:</strong> grid thumbnails are previews, not the pages themselves. <strong>Fix:</strong> open the page in Edit &amp; Annotate for a full-size view; the download always uses the original pages.</p><h3>Privacy and limits</h3><p>Studio works on your device with IndexedDB session recovery; nothing is uploaded. Very long documents render thumbnails progressively, so give a big file a moment before judging the grid. Related reading: <a href="/blog/delete-or-extract-pdf-pages">delete or extract pages</a> and <a href="/blog/merge-pdf-pages-in-order">merge PDFs in order</a>.</p><h3>FAQ</h3><p><strong>Reorder tool or Studio?</strong> Reorder for one file, order only; Studio when you also rotate, duplicate, delete, extract or annotate. <strong>Does zoom affect output?</strong> No, it is view-only. <strong>Can I add pages from another PDF?</strong> Yes — Add PDFs / images, then drag them into place.</p>'},
{slug:"pdf-to-zip-page-images",tool:"pdf-to-zip",cat:"PDF",title:"PDF to ZIP: page images at your DPI, or one PDF per page",excerpt:"Zip a PDF as JPG, PNG, WebP, BMP or TIFF page images with exact DPI and JPEG quality — or keep the classic one-PDF-per-page archive with text untouched.",mins:6,date:"12 Dec 2026",body:'<p>Open <a href="/tool/pdf-to-zip">PDF to ZIP</a>, choose what goes in the archive — <strong>JPG, PNG, WebP, BMP or TIFF page images</strong>, or <strong>One PDF per page</strong> — set the <strong>Image DPI</strong> and <strong>JPEG / WebP quality</strong> for images, optionally limit the <strong>Pages</strong> range, and press <strong>Make ZIP</strong>. A Cancel button stops a long render. For images without the ZIP wrapper, <a href="/tool/pdf-jpg">PDF to Image</a> offers the same exact DPI (36–600) and quality (10–100) controls with Screen and Print presets. All rendering happens on your device.</p><h3>Images or page PDFs?</h3><p>Page images suit systems that want pictures: slide decks, image-only portals, per-page OCR in another tool. Page PDFs keep selectable text, fonts and exact quality, which suits per-page processing that still treats each piece as a document. The ZIP name tells you which you made: <em>report-images.zip</em> versus <em>report-pages.zip</em>, and image files keep their original page numbers even when you convert a range.</p><h3>DPI and quality, in plain terms</h3><p>DPI sets pixel size: an A4 page is about 1240 × 1754 pixels at 150 DPI and 2480 × 3508 at 300 DPI. Use 72–108 for sharing, 150 for documents, 300 for print. JPEG quality trades file size against smudging around text; 85 is the usual balance, 92 and up for print. The DPI is written into JPG, PNG and TIFF headers so print software reports the intended physical size. WebP has no standard DPI tag, so its pixel dimensions carry the resolution — the result card says so when you pick it. PNG and TIFF are lossless and large; BMP is uncompressed and can run to megabytes per page.</p><h3>A worked example</h3><p>A fictional Quarterly Report.pdf with 12 pages, converted as JPG at 150 DPI and quality 85, becomes Quarterly-Report-images.zip holding Quarterly-Report-page-1.jpg through page-12.jpg, each header stating 150 DPI. The same file as One PDF per page becomes Quarterly-Report-pages.zip holding page-001.pdf through page-012.pdf, copied untouched. Converting pages 2, 4-5 only puts three images in the ZIP, still numbered 2, 4 and 5.</p><h3>When it goes wrong</h3><p><strong>Symptom:</strong> the ZIP is bigger than the source PDF. <strong>Cause:</strong> high-DPI images, or per-page PDFs duplicating shared fonts. <strong>Fix:</strong> lower DPI or quality, or choose JPG over PNG. <strong>Symptom:</strong> print software shows the image at the wrong physical size. <strong>Cause:</strong> a WebP file, which carries no DPI tag, or a viewer ignoring headers. <strong>Fix:</strong> use JPG, PNG or TIFF for print handoffs. <strong>Symptom:</strong> a long document stalls. <strong>Cause:</strong> every page renders in tab memory. <strong>Fix:</strong> convert a page range at a time, or Cancel and split first.</p><h3>Privacy and limits</h3><p>Rendering and zipping run in your browser; nothing is uploaded. Rendered images lose selectable text by nature, while page PDFs keep it. For a single multipage TIFF with compression choices, <a href="/tool/pdf-tiff">PDF to TIFF</a> goes deeper; for embedded photos at stored resolution, use <a href="/tool/pdf-extractimg">Extract Images</a>. Related: <a href="/blog/split-pdf-every-mode">split modes</a> and <a href="/blog/compress-pdf-under-2mb">compress under a limit</a>.</p><h3>FAQ</h3><p><strong>Best format for text pages?</strong> PNG for crispness, JPG for size. <strong>Can I zip only some pages?</strong> Yes, with the Pages range. <strong>Separate files instead of a ZIP?</strong> PDF to Image offers separate downloads.</p>'},
{slug:"snowflake-cost",tool:"snowflake-cost",title:"Snowflake pricing, explained: editions, regions, warehouse sizes and the costs nobody lists",excerpt:"A credit is not a credit everywhere. What Standard, Enterprise, Business Critical and VPS actually cost per credit in each region, how Gen2 changed warehouse maths, and the serverless line items that surprise people on their first real bill.",mins:8,body:'<p>Every Snowflake estimate starts with one multiplication — credits times the price of a credit — and almost every wrong estimate gets one of the two factors wrong. The price of a credit is set by your <strong>edition</strong> and your <strong>region</strong>; the credits are set by your warehouse size, its generation, and how long it actually runs. This guide walks through both sides, using Snowflake’s own Service Consumption Table, effective December 7, 2026.</p><h3>The edition ladder</h3><p>In every US commercial region, on demand, one Platform Credit costs <strong>$2.00 on Standard, $3.00 on Enterprise, $4.00 on Business Critical and $6.00 on Virtual Private Snowflake (VPS)</strong>. The edition reprices <em>every</em> credit in the account — warehouse, serverless and cloud-services credits alike — so upgrading editions for one feature raises the price of everything. Enterprise adds multi-cluster warehouses, Time Travel up to 90 days, materialized views, search optimization and query acceleration. Business Critical adds customer-managed keys, private connectivity and failover. VPS isolates the deployment entirely and carries a separate annual fee on top.</p><h3>Region moves the price up to 62%</h3><p>The same Standard credit is $2.00 in US East and Mumbai, $2.60 across most of Europe, $2.70 in London, $2.85 in Tokyo, $3.10 in São Paulo and $3.25 in GCP’s Dammam region — the most expensive credit on the table. Storage moves too: $23 per TB per month in AWS US East, $20 on GCP US Central 1, and $40.50 in São Paulo. Region is usually chosen for latency or data residency, so treat it as fixed — but price it once, before the edition debate.</p><h3>Warehouse sizes — and the Gen2 catch</h3><p>Credits per hour double with each size: X-Small 1, Small 2, Medium 4, Large 8, up to 512 for a 6X-Large. The catch: <strong>Gen2 warehouses — the default for new warehouses — bill 1.35x the Gen1 credits on AWS and Google Cloud, and 1.25x on Azure</strong>, up to 4X-Large. A calculator using Gen1 rates understates a modern account by 25–35%. Billing is per second with a 60-second minimum each time a warehouse starts, and auto-suspend defaults to 600 seconds — idle time until suspend is billed time.</p><h3>Worked examples</h3><ul><li>A Medium warehouse on Enterprise, 8 hours a day for 22 days: Gen1 is 4 credits/hr × 176 hr × $3.00 = <strong>$2,112/month</strong>. The same warehouse as Gen2: 5.4 × 176 × $3.00 = <strong>$2,851/month</strong>.</li><li>An X-Small on Enterprise that never suspends: 1 × 730 hr × $3.00 = <strong>$2,190/month</strong> — more than the Medium that only works office hours. Runtime pattern beats size.</li><li>10 TB of storage in AWS US East: 10 × $23 = <strong>$230/month</strong>.</li></ul><h3>The costs that are not in the warehouse list</h3><ul><li><strong>Cloud services</strong> (compilation, metadata, logins) bill at 4.4 credits per hour of use — but only the part above 10% of that day’s warehouse credits. Most accounts never pay it; accounts with many tiny queries can.</li><li><strong>Serverless features</strong> bill credits with no warehouse attached: automatic clustering, materialized-view upkeep, search optimization and replication at 2x a compute-hour; query acceleration at 1x; serverless tasks at 0.9x (Flex 0.5x); Snowpipe at 0.0037 credits per GB loaded. Resource monitors cannot see this spend.</li><li><strong>Data transfer out</strong> is billed in dollars, not credits: free in the same region, $20/TB to another region on the same cloud and $90/TB to another cloud or the internet from AWS US East.</li><li><strong>AI features</strong> bill in a separate currency — AI Credits at $2.00 each (global) or $2.20 (regional routing) — and capacity discounts do not apply to them.</li></ul><h3>On-demand vs capacity</h3><p>On-demand has no minimum charge. Capacity contracts start around $25,000 a year and typically cut credit prices 20–30%, but the exact discount is negotiated and unpublished — which is why the calculator takes a discount percentage instead of pretending to know yours. Every figure here is an on-demand list price, before tax: treat it as an upper bound, and re-check the Consumption Table before budgeting, because Snowflake reissues it every few weeks.</p><h3>Put it to work</h3><p>Run your own edition, region and warehouse pattern through the <a class="lnk" href="/tool/snowflake-cost" data-open-tool="snowflake-cost">Snowflake Cost Calculator</a>, then sanity-check the result against the <a href="/blog/cost-per-query" data-article="cost-per-query">Cost-per-Query Calculator guide</a>, the <a href="/blog/warehouse-compare" data-article="warehouse-compare">Warehouse Cost Comparison guide</a> and the <a href="/blog/snowflake-sizer" data-article="snowflake-sizer">Snowflake Warehouse Sizer guide</a>. The rest of the pile is under <a href="/data-engineering" data-nav-cat="Data Engineering">Data Engineering</a>.</p>'},
{slug:"vs-calculator-net",tool:"emi",cat:"Compare",title:"Calculator.net vs Stackpile: calculators, compared",excerpt:"Calculator.net is the reference shelf for calculations — about 200 calculators, free, no account. Stackpile has calculators too, plus 1,000+ other tools. Which one deserves the bookmark?",mins:5,body:'<p>Calculator.net has been the web&rsquo;s calculator shelf since 2007: about 200 calculators across financial, fitness and health, maths and general topics, every one of them free, with no registration required and no paid tier at all. Most show the formula and a worked example, which is why students and first-time borrowers bookmark it, and its four sections — financial, fitness and health, maths and others — cover mortgages, loans, investments, BMI and scientific calculation. The site is run by Maple Tech International LLC, based in The Woodlands, Texas. Stackpile has calculators too — EMI, FD, SIP, income tax, PPF and more — but they sit among 1,000+ tools of every other kind. If you are looking for the best Calculator.net alternative, the honest answer depends on whether you only calculate, or calculate as part of other work.</p><div class="art-callout"><p><strong>How to read this comparison.</strong> The table below is the verified-facts version; the two sections after it argue each side properly, including where Calculator.net wins. Three things decide most of these choices:</p><ul><li><strong>Limits</strong> — what the free tier actually lets you finish in a day.</li><li><strong>Where files are processed</strong> — uploaded to a server, or never leaving your device.</li><li><strong>The one feature you cannot replace</strong> — if either side has it, that usually settles it.</li></ul></div><h3>At a glance</h3><table class="cg-table"><thead><tr><th></th><th>Calculator.net</th><th>Stackpile</th></tr></thead><tbody><tr><td data-h="">Price</td><td data-h="Calculator.net">Free — there is no paid tier</td><td data-h="Stackpile">Free — there is no paid tier</td></tr><tr><td data-h="">Account needed</td><td data-h="Calculator.net">No. Optional registration exists only to save calculations</td><td data-h="Stackpile">No account at all</td></tr><tr><td data-h="">Calculators</td><td data-h="Calculator.net">About 200, across financial, fitness and health, maths and other topics</td><td data-h="Stackpile">Dozens — EMI, FD, SIP, income tax, PPF, NPS, EPF, gratuity and more — plus 1,000+ non-calculator tools</td></tr><tr><td data-h="">Where it runs</td><td data-h="Calculator.net">On the website; you type numbers into web forms</td><td data-h="Stackpile">Entirely in your browser tab; nothing you type leaves your device</td></tr><tr><td data-h="">Ads</td><td data-h="Calculator.net">Ad-supported</td><td data-h="Stackpile">No ads</td></tr><tr><td data-h="">Extras</td><td data-h="Calculator.net">Formulas and worked examples on most calculators; financial calculators reviewed by financial advisors, health calculators reviewed by doctors</td><td data-h="Stackpile">The same tab also handles files, PDFs, images, data and SQL — calculation is one job among many</td></tr><tr><td data-h="">API</td><td data-h="Calculator.net">None — the site says so plainly</td><td data-h="Stackpile">None — the tools are for people in a browser, not a service</td></tr></tbody></table><h3>Where Stackpile is better</h3><p>Two things, and they are the same two things Stackpile wins on everywhere: no ads, and everything else in the same place. A calculation is rarely the whole job — you work out the EMI, then you need the loan comparison, the amortisation table, the CSV of the schedule. On Calculator.net each of those is a separate page on an ad-supported site; in Stackpile they are tools in one hub, and the numbers never leave your device. Stackpile is also stronger on India-specific money maths — PPF, SSY, SCSS, NPS, EPF, gratuity and the Indian income-tax slabs — where a US-centric reference shelf is thinner.</p><h3>Where Calculator.net is better</h3><p>Depth, and it is not close. About 200 calculators in one place, most showing the formula and a worked example, with financial calculators reviewed by advisors and health calculators reviewed by doctors. If all you want is to look up one calculation and understand how it was done, Calculator.net is the faster stop. It is a reference shelf, and a good one; Stackpile&rsquo;s calculators are practical tools, not a textbook.</p><h3>Who should pick which</h3><p>If you only need one number, Calculator.net is the faster stop — type, read, leave. Pick Calculator.net if you calculate often and only calculate — especially financial and health maths where the worked examples and expert review matter. Pick Stackpile if you calculate as part of wider work with files, PDFs and data, if you want India-specific money tools, or if you would rather not have ads around your numbers. Plenty of people will honestly use both, and there is nothing wrong with that.</p><div class="art-tip"><h3>Guides for the Stackpile side</h3><ul><li><a href="/blog/emi" data-article="emi">Loan EMI Calculator: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/income-tax" data-article="income-tax">Income Tax Calculator - Old vs New Regime: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/unit-convert" data-article="unit-convert">Unit Converter: how to use it</a> — the step-by-step guide, with the traps.</li></ul></div><h3>Try it in Stackpile</h3><p>Start with the <a class="lnk" href="/tool/emi" data-open-tool="emi">EMI Calculator</a>, the <a class="lnk" href="/tool/income-tax" data-open-tool="income-tax">Income Tax Calculator</a> or the <a class="lnk" href="/tool/unit-convert" data-open-tool="unit-convert">Unit Converter</a> — all free, no account, nothing leaves your device.</p><p><em>Checked 11 December 2026. Calculator.net has no pricing page because there is nothing to pay for; if that ever changes, their own site will say so first.</em></p>'},

{slug:"vs-cloudconvert",tool:"image-convert",cat:"Compare",title:"CloudConvert vs Stackpile: file conversion, compared",excerpt:"CloudConvert converts 200+ formats on its servers, metered by credits. Stackpile converts common formats in your browser, free and unlimited. The trade is breadth against privacy.",mins:5,body:'<p>CloudConvert, built by Lunaweb in Munich since 2012, is the heavyweight of file conversion: 221 formats across 11 categories, a full API, storage integrations and server-side power including GPU video encoding and OCR. Its free tier is 10 conversions a day with no credit card required, and beyond that you pay by credits. Stackpile converts the common formats — images, PDF, Office documents, CSV, audio — in your browser, free and unmetered. If you are looking for the best CloudConvert alternative, the real question is whether you need its breadth or would rather keep your files on your own device. CloudConvert&rsquo;s own figures say it processes about 20 files a second on average, and 90% of those arrive through its API — it is infrastructure as much as a website.</p><div class="art-callout"><p><strong>How to read this comparison.</strong> The table below is the verified-facts version; the two sections after it argue each side properly, including where CloudConvert wins. Three things decide most of these choices:</p><ul><li><strong>Limits</strong> — what the free tier actually lets you finish in a day.</li><li><strong>Where files are processed</strong> — uploaded to a server, or never leaving your device.</li><li><strong>The one feature you cannot replace</strong> — if either side has it, that usually settles it.</li></ul></div><h3>At a glance</h3><table class="cg-table"><thead><tr><th></th><th>CloudConvert</th><th>Stackpile</th></tr></thead><tbody><tr><td data-h="">Price</td><td data-h="CloudConvert">Free for 10 conversions a day; then credit-based</td><td data-h="Stackpile">Free, unlimited</td></tr><tr><td data-h="">Paid model</td><td data-h="CloudConvert">Credits. Packages are one-time purchases and the credits never expire; subscriptions are monthly and unused credits do not roll over. One credit buys a minute of conversion time</td><td data-h="Stackpile">No paid model — there is nothing to buy</td></tr><tr><td data-h="">Free-tier limits</td><td data-h="CloudConvert">10 conversions a day; the pricing page lists the other limits</td><td data-h="Stackpile">No daily cap; the practical limit is your browser&rsquo;s memory</td></tr><tr><td data-h="">Where files are processed</td><td data-h="CloudConvert">Uploaded to CloudConvert servers, processed in isolated containers, deleted immediately afterwards</td><td data-h="Stackpile">In your browser tab; files never leave your device</td></tr><tr><td data-h="">Account needed</td><td data-h="CloudConvert">Not stated plainly on the pricing page — check before relying on it</td><td data-h="Stackpile">No account</td></tr><tr><td data-h="">Formats</td><td data-h="CloudConvert">221 across 11 categories, including video, CAD, camera RAW and ebooks</td><td data-h="Stackpile">Common image, document and audio formats; video conversion is partial</td></tr><tr><td data-h="">API and automation</td><td data-h="CloudConvert">Full API, storage integrations such as Amazon S3, OCR, merge, compress, thumbnails and watermarks</td><td data-h="Stackpile">No API — the tools are for people in a browser</td></tr></tbody></table><h3>Where Stackpile is better</h3><p>Privacy and price, without qualification. Your file never leaves your device, so there is nothing to upload, nothing sitting on someone else&rsquo;s server even briefly, and nothing to delete afterwards. There is no meter running: no daily cap, no credits, no subscription to watch. For the everyday conversions — a photo to another format, a PDF to Word, a CSV to JSON — that is the whole decision, and Stackpile wins it.</p><h3>Where CloudConvert is better</h3><p>Breadth and power, and it is not close. No browser toolset converts 221 formats: video, CAD drawings, camera RAW files and ebooks are server jobs, and CloudConvert does them with GPU encoding and OCR on top. Its API is the other half of the story — 90% of its files arrive through the API, from companies automating conversions at volume. If you need an exotic format, a video pipeline or a conversion step inside your own product, Stackpile cannot do that job and CloudConvert can. Its customers include Warner Bros. Discovery, Mercedes-Benz, Dropbox and Accenture — the kind of names that trust a converter with production files.</p><h3>Who should pick which</h3><p>Pick Stackpile for occasional conversions in common formats, and always for sensitive files — contracts, payslips, medical papers — where the upload itself is the risk. Pick CloudConvert for exotic formats, video, OCR, batch work at volume, or anything that has to run through an API. The two are not really rivals: one is a converter you open, the other is conversion infrastructure you rent.</p><div class="art-tip"><h3>Guides for the Stackpile side</h3><ul><li><a href="/blog/image-convert" data-article="image-convert">Image Converter (PNG · JPG · WebP): how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/pdf-to-docx" data-article="pdf-to-docx">PDF → DOCX (Paragraphs Kept): how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/csv-json" data-article="csv-json">CSV → JSON: how to use it</a> — the step-by-step guide, with the traps.</li></ul></div><h3>Try it in Stackpile</h3><p>Start with the <a class="lnk" href="/tool/image-convert" data-open-tool="image-convert">Image Converter</a>, the <a class="lnk" href="/tool/pdf-to-docx" data-open-tool="pdf-to-docx">PDF to Word</a> tool or the <a class="lnk" href="/tool/csv-json" data-open-tool="csv-json">CSV to JSON</a> tool — all free, no account, nothing leaves your device.</p><p><em>Checked 11 December 2026. CloudConvert&rsquo;s free tier is 10 conversions a day; credit prices change, so check <a href="https://cloudconvert.com/pricing" target="_blank" rel="noopener">cloudconvert.com/pricing</a> before deciding.</em></p>'},

{slug:"vs-ilovepdf",tool:"pdf-studio",cat:"Compare",title:"iLovePDF vs Stackpile: free PDF tools, compared",excerpt:"iLovePDF is the most-used online PDF site in the world — free tools with per-task limits, and a $5-a-month Premium tier. Stackpile does the same jobs in your browser, free and unlimited. Here is the honest comparison.",mins:5,body:'<p>iLovePDF calls itself the most-used online PDF software in the world, and the numbers back up the claim: 16.5 million documents processed every day. Its free tier covers the everyday jobs — merge, split, compress, convert, sign — with limits per task, and Premium at $5 a month billed annually removes the limits and adds e-signing, workflows and apps. Stackpile does the same everyday jobs in your browser, with no limits, no account and no upload. If you are looking for the best iLovePDF alternative, this is the comparison that decides it.</p><div class="art-callout"><p><strong>How to read this comparison.</strong> The table below is the verified-facts version; the two sections after it argue each side properly, including where iLovePDF wins. Three things decide most of these choices:</p><ul><li><strong>Limits</strong> — what the free tier actually lets you finish in a day.</li><li><strong>Where files are processed</strong> — uploaded to a server, or never leaving your device.</li><li><strong>The one feature you cannot replace</strong> — if either side has it, that usually settles it.</li></ul></div><h3>At a glance</h3><table class="cg-table"><thead><tr><th></th><th>iLovePDF</th><th>Stackpile</th></tr></thead><tbody><tr><td data-h="">Price</td><td data-h="iLovePDF">Free; Premium $5/month billed annually ($60/year)</td><td data-h="Stackpile">Free — there is no paid tier</td></tr><tr><td data-h="">Free-tier limits</td><td data-h="iLovePDF">Per task: Merge 25 files / 100 MB, Compress 2 files / 200 MB, Split 1 file / 100 MB, Office to PDF and OCR 1 file / 15 MB, Sign 3 files / 50 MB. No daily cap published</td><td data-h="Stackpile">No caps — no daily limit, no per-file limit from Stackpile</td></tr><tr><td data-h="">Where files are processed</td><td data-h="iLovePDF">Uploaded to iLovePDF servers; deleted within 2 hours; GDPR-compliant, ISO 27001 certified; files are not used to train AI models</td><td data-h="Stackpile">In your browser tab; files never leave your device, so there is nothing to delete afterwards</td></tr><tr><td data-h="">Account needed</td><td data-h="iLovePDF">No, for the free tools</td><td data-h="Stackpile">No account at all</td></tr><tr><td data-h="">Tool breadth</td><td data-h="iLovePDF">PDF only, but deep — around 30 PDF tools</td><td data-h="Stackpile">110+ PDF tools plus 1,000+ tools of every other kind</td></tr><tr><td data-h="">Standout extras</td><td data-h="iLovePDF">OCR, PDF/A conversion, iLoveSign e-signing with signature requests and audit trails, automated Workflows, AI summariser and translator, desktop and mobile apps, developer API</td><td data-h="Stackpile">OCR that runs in your browser (including making a scanned PDF searchable), PDF Studio, and the rest of the hub in the same tab</td></tr></tbody></table><h3>Where Stackpile is better</h3><p>The free tier, and privacy. iLovePDF&rsquo;s free caps are real — two files per compress task, one per split — and they bite exactly when you are in a hurry. Stackpile has no caps at all, because there is no server to protect and no paid tier to push you towards. Privacy is the sharper difference: your file goes to iLovePDF&rsquo;s servers and is deleted within two hours, which is an honest policy, but a file that never leaves your device has no deletion window to trust. Stackpile also has OCR in the browser, including searchable-PDF OCR, so the most common reason to pay iLovePDF is already covered for free.</p><h3>Where iLovePDF is better</h3><p>Three things Stackpile does not do. First, e-signing with signature requests, advanced signatures and an audit trail — Stackpile&rsquo;s signing is a typed signature on the last page for quick internal approvals, and it says so plainly; certificate-based e-signing belongs on a server, and iLovePDF does it properly. Second, Workflows and an API for automating PDF jobs. Third, desktop and mobile apps, and AI tools such as Smart Split, Smart Redact and Translate PDF. If any of those is the job, iLovePDF Premium at $5 a month is fairly priced.</p><h3>Who should pick which</h3><p>Pick Stackpile for everyday PDF work — merge, split, compress, convert, redact, protect — especially with sensitive files, where the no-upload model matters. Pick iLovePDF if you send documents for signature, automate PDF workflows, or want the same tools as desktop and mobile apps. The free tiers overlap heavily, so the honest test is simple: if you keep hitting iLovePDF&rsquo;s per-task caps, Stackpile removes them for free; if you need signatures with an audit trail, pay the $5.</p><div class="art-tip"><h3>Guides for the Stackpile side</h3><ul><li><a href="/blog/pdf-studio" data-article="pdf-studio">PDF Studio (Combined Workspace): how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/pdf-merge" data-article="pdf-merge">Merge PDF: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/pdf-compress" data-article="pdf-compress">Compress PDF: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/ocr-search-pdf" data-article="ocr-search-pdf">OCR → Searchable PDF: how to use it</a> — the step-by-step guide, with the traps.</li></ul></div><h3>Try it in Stackpile</h3><p>Start with the <a class="lnk" href="/tool/pdf-studio" data-open-tool="pdf-studio">PDF Studio</a>, the <a class="lnk" href="/tool/pdf-merge" data-open-tool="pdf-merge">PDF Merger</a>, the <a class="lnk" href="/tool/pdf-compress" data-open-tool="pdf-compress">PDF Compressor</a> or the <a class="lnk" href="/tool/ocr-search-pdf" data-open-tool="ocr-search-pdf">OCR Searchable PDF</a> tool — all free, no account, nothing leaves your device.</p><p><em>Checked 11 December 2026. iLovePDF&rsquo;s Premium price is $5 a month billed annually; check <a href="https://www.ilovepdf.com/pricing" target="_blank" rel="noopener">ilovepdf.com/pricing</a> before deciding — prices and limits change.</em></p>'},

{slug:"vs-smallpdf",tool:"pdf-studio",cat:"Compare",title:"Smallpdf vs Stackpile: free PDF tools, compared",excerpt:"Smallpdf is the polished PDF suite — 30+ tools, AI features and bundled e-signing, with a daily download limit on the free tier. Stackpile is the free, no-upload alternative. Here is where each one wins.",mins:5,body:'<p>Smallpdf is the polished end of online PDF tools: more than 30 tools, AI features such as Chat with PDF and summarising, direct text editing, and e-signing bundled in through Sign.com. The free tier works without an account, but it carries a daily download limit — and the pricing page does not publish the number. Stackpile does the same everyday PDF jobs in your browser, free, with no daily cap and no upload. If you are looking for the best Smallpdf alternative, start with what the free tier actually lets you do.</p><div class="art-callout"><p><strong>How to read this comparison.</strong> The table below is the verified-facts version; the two sections after it argue each side properly, including where Smallpdf wins. Three things decide most of these choices:</p><ul><li><strong>Limits</strong> — what the free tier actually lets you finish in a day.</li><li><strong>Where files are processed</strong> — uploaded to a server, or never leaving your device.</li><li><strong>The one feature you cannot replace</strong> — if either side has it, that usually settles it.</li></ul></div><h3>At a glance</h3><table class="cg-table"><thead><tr><th></th><th>Smallpdf</th><th>Stackpile</th></tr></thead><tbody><tr><td data-h="">Price</td><td data-h="Smallpdf">Free; paid Pro, Team and Business plans (check the pricing page — prices are rendered client-side and could not be verified here)</td><td data-h="Stackpile">Free — there is no paid tier</td></tr><tr><td data-h="">Free-tier limits</td><td data-h="Smallpdf">A daily download limit applies, but the pricing page does not publish the number; AI tools are limited on free, and the free Sign.com account covers 2 documents a month</td><td data-h="Stackpile">No caps — no daily limit, no per-file limit from Stackpile</td></tr><tr><td data-h="">Where files are processed</td><td data-h="Smallpdf">Uploaded to Smallpdf servers (EU); deleted within one hour for signed-in users, and within &ldquo;a reasonable period&rdquo; otherwise; ISO 27001 certified, GDPR and CCPA compliant</td><td data-h="Stackpile">In your browser tab; files never leave your device</td></tr><tr><td data-h="">Account needed</td><td data-h="Smallpdf">No for one-off use; sharing a file needs a free account</td><td data-h="Stackpile">No account at all</td></tr><tr><td data-h="">Tool breadth</td><td data-h="Smallpdf">PDF only, 30+ tools</td><td data-h="Stackpile">110+ PDF tools plus 1,000+ tools of every other kind</td></tr><tr><td data-h="">Standout extras</td><td data-h="Smallpdf">Direct text editing, OCR, AI tools (Chat with PDF, summariser, translator), Sign.com Premium e-signing with digital sealing and certificates of completion, desktop and mobile apps with scanning, Google Drive and Dropbox integration</td><td data-h="Stackpile">PDF Studio, OCR in the browser, and the rest of the hub in the same tab</td></tr></tbody></table><h3>Where Stackpile is better</h3><p>The free tier is the whole product, not a sample. Smallpdf&rsquo;s free tier is genuinely usable, but the daily download limit is unpublished — you find it by hitting it — and the moment you work with PDFs all day, you are being funnelled towards Pro. Stackpile has no funnel: no daily cap, no account, no upload, and the same tools whether it is your first file or your fiftieth. For sensitive files the difference is structural — Smallpdf deletes your file within an hour of your session, which is a good policy, but a file that never leaves your device was never at risk in the first place.</p><h3>Where Smallpdf is better</h3><p>Polish and AI. Direct text editing — changing the words already in a PDF — is something Stackpile&rsquo;s editor and replace-text tools only approximate; Smallpdf does it properly. Its AI tools (chat with a PDF, summarise, translate) have no equivalent in Stackpile, and neither does e-signing with digital sealing and a certificate of completion. Mobile scanning and cloud-drive integration round out a suite that feels like a product, where Stackpile feels like a workbench. If those are the job, Smallpdf Pro is the right spend.</p><h3>Who should pick which</h3><p>Pick Stackpile for everyday PDF work with no caps and no upload, especially with private files. Pick Smallpdf if you edit text inside PDFs regularly, want AI features on your documents, or need e-signing with certificates — and check the pricing page first, because the free tier&rsquo;s daily limit is unpublished and the paid prices are not on the static page. For a single quick job, either works; for a full working day of PDFs, the caps decide it.</p><div class="art-tip"><h3>Guides for the Stackpile side</h3><ul><li><a href="/blog/pdf-studio" data-article="pdf-studio">PDF Studio (Combined Workspace): how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/pdf-split" data-article="pdf-split">Split PDF: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/pdf-compress" data-article="pdf-compress">Compress PDF: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/ocr-search-pdf" data-article="ocr-search-pdf">OCR → Searchable PDF: how to use it</a> — the step-by-step guide, with the traps.</li></ul></div><h3>Try it in Stackpile</h3><p>Start with the <a class="lnk" href="/tool/pdf-studio" data-open-tool="pdf-studio">PDF Studio</a>, the <a class="lnk" href="/tool/pdf-split" data-open-tool="pdf-split">PDF Splitter</a>, the <a class="lnk" href="/tool/pdf-compress" data-open-tool="pdf-compress">PDF Compressor</a> or the <a class="lnk" href="/tool/ocr-search-pdf" data-open-tool="ocr-search-pdf">OCR Searchable PDF</a> tool — all free, no account, nothing leaves your device.</p><p><em>Checked 11 December 2026. Smallpdf&rsquo;s free-tier download limit is unpublished and its paid prices render client-side, so check <a href="https://smallpdf.com/pricing" target="_blank" rel="noopener">smallpdf.com/pricing</a> before deciding — prices and limits change.</em></p>'},

{slug:"vs-sejda",tool:"pdf-studio",cat:"Compare",title:"Sejda vs Stackpile: free PDF tools, compared",excerpt:"Sejda is the quiet PDF workhorse — no sign-up, true text editing, and a desktop app that processes files locally. Stackpile is the free, no-upload alternative with no hourly cap. Here is the honest comparison.",mins:5,body:'<p>Sejda is the PDF site for people who dislike sign-up screens: the web tools are free with no account, the paid plans are cheap and plainly priced, and the desktop app processes files on your own computer without uploading them. Its free tier allows 3 tasks an hour, with files up to 50 MB or 200 pages. Stackpile does the same jobs in your browser with no hourly cap and no upload at all. If you are looking for the best Sejda alternative, the decision turns on two things: how often you hit the hourly cap, and whether you edit text inside PDFs.</p><div class="art-callout"><p><strong>How to read this comparison.</strong> The table below is the verified-facts version; the two sections after it argue each side properly, including where Sejda wins. Three things decide most of these choices:</p><ul><li><strong>Limits</strong> — what the free tier actually lets you finish in a day.</li><li><strong>Where files are processed</strong> — uploaded to a server, or never leaving your device.</li><li><strong>The one feature you cannot replace</strong> — if either side has it, that usually settles it.</li></ul></div><h3>At a glance</h3><table class="cg-table"><thead><tr><th></th><th>Sejda</th><th>Stackpile</th></tr></thead><tbody><tr><td data-h="">Price</td><td data-h="Sejda">Free; Web Week Pass $5 for 7 days, Web Monthly $7.50/month, Desktop+Web Annual $63/year</td><td data-h="Stackpile">Free — there is no paid tier</td></tr><tr><td data-h="">Free-tier limits</td><td data-h="Sejda">3 tasks per hour on the web; files up to 50 MB or 200 pages depending on the tool; OCR up to 10 pages; desktop free is 3 tasks a day</td><td data-h="Stackpile">No caps — no hourly limit, no per-file limit from Stackpile</td></tr><tr><td data-h="">Where files are processed</td><td data-h="Sejda">Web tools upload files to Sejda servers, deleted after 2 hours; Sejda Desktop processes documents on your local computer without uploading them</td><td data-h="Stackpile">In your browser tab; files never leave your device</td></tr><tr><td data-h="">Account needed</td><td data-h="Sejda">No — &ldquo;no signup required&rdquo; is the official line</td><td data-h="Stackpile">No account at all</td></tr><tr><td data-h="">Tool breadth</td><td data-h="Sejda">PDF only, but thorough — editing, forms, Bates numbering, split by bookmarks, text or size</td><td data-h="Stackpile">110+ PDF tools plus 1,000+ tools of every other kind</td></tr><tr><td data-h="">Standout extras</td><td data-h="Sejda">True text editing of existing PDF text, OCR, fill and sign, PDF forms creator, Bates numbering, deskew, metadata editing, offline desktop app for Windows, Mac and Linux</td><td data-h="Stackpile">OCR in the browser, PDF Studio, and the rest of the hub in the same tab; most tools keep working offline once loaded</td></tr></tbody></table><h3>Where Stackpile is better</h3><p>Volume and privacy. Three tasks an hour is generous until it is not — a morning of splitting, merging and compressing hits the cap fast, and then you wait or pay. Stackpile has no cap to hit. And while Sejda&rsquo;s desktop app is the honest local option, its web tools still upload your file; Stackpile&rsquo;s web tools never do. For a private file on a borrowed computer, that is the difference between trusting a deletion timer and not needing one. Stackpile is also free for the whole job, where Sejda&rsquo;s unlimited tier starts at $7.50 a month.</p><h3>Where Sejda is better</h3><p>True text editing. Sejda edits the text already in a PDF, in place — the single most-requested PDF feature, and the one Stackpile only approximates with replace-text and annotation tools. Its forms creator, Bates numbering and split-by-bookmark options are also deeper than Stackpile&rsquo;s equivalents. And the desktop app matters: a real offline application for Windows, Mac and Linux that processes files locally, for people who would rather install something than open a browser tab. At $5 for a week pass, it is also the cheapest honest way to do a big one-off PDF job.</p><h3>Who should pick which</h3><p>Pick Sejda if you edit text inside PDFs, need Bates numbering or a forms creator, or want a local desktop app — and the $5 week pass is good value for a big job. Pick Stackpile if you work with PDFs all day and keep hitting the 3-tasks-an-hour cap, if your files are sensitive, or if you want the PDF tools alongside everything else in one free hub. For light use, both are free and both are good; the cap and the text editor are what separate them.</p><div class="art-tip"><h3>Guides for the Stackpile side</h3><ul><li><a href="/blog/pdf-studio" data-article="pdf-studio">PDF Studio (Combined Workspace): how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/pdf-merge" data-article="pdf-merge">Merge PDF: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/pdf-redact" data-article="pdf-redact">Black Out Text in PDF (visual): how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/ocr-search-pdf" data-article="ocr-search-pdf">OCR → Searchable PDF: how to use it</a> — the step-by-step guide, with the traps.</li></ul></div><h3>Try it in Stackpile</h3><p>Start with the <a class="lnk" href="/tool/pdf-studio" data-open-tool="pdf-studio">PDF Studio</a>, the <a class="lnk" href="/tool/pdf-merge" data-open-tool="pdf-merge">PDF Merger</a>, the <a class="lnk" href="/tool/pdf-redact" data-open-tool="pdf-redact">PDF Redaction</a> tool or the <a class="lnk" href="/tool/ocr-search-pdf" data-open-tool="ocr-search-pdf">OCR Searchable PDF</a> tool — all free, no account, nothing leaves your device.</p><p><em>Checked 11 December 2026. Sejda&rsquo;s prices are $5 for a week pass, $7.50 a month and $63 a year; check <a href="https://www.sejda.com/upgrade" target="_blank" rel="noopener">sejda.com/upgrade</a> before deciding — prices and limits change.</em></p>'},

{slug:"vs-pdf24",tool:"pdf-studio",cat:"Compare",title:"PDF24 vs Stackpile: free PDF tools, compared",excerpt:"PDF24 is the only big PDF site with no paid tier at all — free, no artificial limits, funded by ads, since 2006. Stackpile is also free, but nothing ever leaves your device. Here is the honest comparison.",mins:5,body:'<p>PDF24 is the outlier in this whole comparison: there is no paid tier, no premium, no account and — in its own words — no artificial limits. The tools are free for everyone, including companies, funded by discreet advertising, and the project has run since 2006. Stackpile is free too, and its edge is different: nothing is uploaded at all, and PDF is one category among 1,000+ tools. If you are looking for the best PDF24 alternative, the question is not price — both cost nothing — it is where your files go.</p><div class="art-callout"><p><strong>How to read this comparison.</strong> The table below is the verified-facts version; the two sections after it argue each side properly, including where PDF24 wins. Three things decide most of these choices:</p><ul><li><strong>Limits</strong> — what the free tier actually lets you finish in a day.</li><li><strong>Where files are processed</strong> — uploaded to a server, or never leaving your device.</li><li><strong>The one feature you cannot replace</strong> — if either side has it, that usually settles it.</li></ul></div><h3>At a glance</h3><table class="cg-table"><thead><tr><th></th><th>PDF24</th><th>Stackpile</th></tr></thead><tbody><tr><td data-h="">Price</td><td data-h="PDF24">Free — there is no paid tier at all</td><td data-h="Stackpile">Free — there is no paid tier</td></tr><tr><td data-h="">Free-tier limits</td><td data-h="PDF24">None stated — &ldquo;no artificial limits&rdquo;, no daily or per-file cap published</td><td data-h="Stackpile">No caps — no daily limit, no per-file limit from Stackpile</td></tr><tr><td data-h="">Where files are processed</td><td data-h="PDF24">Online tools upload files to PDF24 servers (EU); encrypted transfers, deleted within one hour; nothing stored or evaluated</td><td data-h="Stackpile">In your browser tab; files never leave your device</td></tr><tr><td data-h="">Account needed</td><td data-h="PDF24">No — no sign-up anywhere</td><td data-h="Stackpile">No account at all</td></tr><tr><td data-h="">Tool breadth</td><td data-h="PDF24">PDF only, plus a free offline Windows desktop app (PDF24 Creator) and a smartphone app</td><td data-h="Stackpile">110+ PDF tools plus 1,000+ tools of every other kind; most tools keep working offline once loaded</td></tr><tr><td data-h="">Standout extras</td><td data-h="PDF24">Offline desktop app where all files stay on your computer, OCR, compression with DPI and image-quality controls</td><td data-h="Stackpile">OCR in the browser, PDF Studio, and the rest of the hub in the same tab</td></tr></tbody></table><h3>Where Stackpile is better</h3><p>Privacy, and everything beyond PDF. PDF24&rsquo;s one-hour deletion policy is honest, but the file still travels to a server in Germany and sits there for up to an hour; Stackpile&rsquo;s file never leaves the tab, so there is no window to worry about. PDF24 is also ad-funded, while Stackpile shows no ads. Stackpile&rsquo;s PDF tools also keep working offline once the page has loaded, so the browser tab covers the no-connection case without installing a Windows app. And when the job stops being a PDF job — a CSV to clean, an image to resize, a password to check — PDF24 has nothing to offer and Stackpile has a tool for it, in the same place, still free.</p><h3>Where PDF24 is better</h3><p>The desktop app and the track record. PDF24 Creator is a real offline Windows application: install it once and your files never touch a network at all, which beats even a browser tab for the strictly-offline crowd. And PDF24 has done this since 2006, used by millions including companies, with no paywall ever appearing — that is a longer free history than any rival here. For a Windows user who wants a permanent, offline PDF toolbox, it is the strongest free option anywhere.</p><h3>Who should pick which</h3><p>Pick PDF24 Creator if you are on Windows and want a free offline PDF app you install once and forget. Pick Stackpile if you work in a browser, want your files to stay on your device without installing anything, or need tools beyond PDF. Both are free forever, so the honest answer for many people is both: PDF24 on the desktop, Stackpile in the browser. If you are not on Windows, the choice is simpler — PDF24&rsquo;s desktop app is Windows-only, and Stackpile runs anywhere a browser runs.</p><div class="art-tip"><h3>Guides for the Stackpile side</h3><ul><li><a href="/blog/pdf-studio" data-article="pdf-studio">PDF Studio (Combined Workspace): how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/pdf-compress" data-article="pdf-compress">Compress PDF: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/pdf-split" data-article="pdf-split">Split PDF: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/ocr-search-pdf" data-article="ocr-search-pdf">OCR → Searchable PDF: how to use it</a> — the step-by-step guide, with the traps.</li></ul></div><h3>Try it in Stackpile</h3><p>Start with the <a class="lnk" href="/tool/pdf-studio" data-open-tool="pdf-studio">PDF Studio</a>, the <a class="lnk" href="/tool/pdf-compress" data-open-tool="pdf-compress">PDF Compressor</a>, the <a class="lnk" href="/tool/pdf-split" data-open-tool="pdf-split">PDF Splitter</a> or the <a class="lnk" href="/tool/ocr-search-pdf" data-open-tool="ocr-search-pdf">OCR Searchable PDF</a> tool — all free, no account, nothing leaves your device.</p><p><em>Checked 11 December 2026. PDF24 has no pricing page because there is nothing to pay for; their FAQ at <a href="https://tools.pdf24.org/en/faq" target="_blank" rel="noopener">tools.pdf24.org/en/faq</a> states the free terms plainly.</em></p>'},

{slug:"vs-pdf2go",tool:"pdf-studio",cat:"Compare",title:"PDF2Go vs Stackpile: free PDF tools, compared",excerpt:"PDF2Go is the PDF site with an AI suite — chat with a PDF, summarise, translate, speech tools — on a credit system. Stackpile is the free, no-upload alternative. Here is where each one wins.",mins:5,body:'<p>PDF2Go is the PDF site that leans hardest into AI: seven AI apps — chat with a PDF, summarise, translate, spellcheck, fact extraction, speech-to-text and text-to-speech — sit next to 43 PDF apps and automation through Zapier, Make and an API. The free tier needs no account and lists a 1 GB file cap on its pricing table, though some reports say guests are capped at 50 MB — the two do not agree, so check the page on the day. Paid plans run on credits. Stackpile does the everyday PDF jobs in your browser, free, with no credits and no upload. If you are looking for the best PDF2Go alternative, the AI suite is the thing to weigh.</p><div class="art-callout"><p><strong>How to read this comparison.</strong> The table below is the verified-facts version; the two sections after it argue each side properly, including where PDF2Go wins. Three things decide most of these choices:</p><ul><li><strong>Limits</strong> — what the free tier actually lets you finish in a day.</li><li><strong>Where files are processed</strong> — uploaded to a server, or never leaving your device.</li><li><strong>The one feature you cannot replace</strong> — if either side has it, that usually settles it.</li></ul></div><h3>At a glance</h3><table class="cg-table"><thead><tr><th></th><th>PDF2Go</th><th>Stackpile</th></tr></thead><tbody><tr><td data-h="">Price</td><td data-h="PDF2Go">Free; paid Starter, Pro and Business plans on credits (prices render client-side — check the pricing page)</td><td data-h="Stackpile">Free — there is no paid tier</td></tr><tr><td data-h="">Free-tier limits</td><td data-h="PDF2Go">Pricing table lists 1 GB max file, 2 minutes per task, 3 tasks at once, limited use of the 43 apps and the 7 AI apps, standard queue, ads. Note: some reports say guests are capped at 50 MB — this contradicts the table</td><td data-h="Stackpile">No caps — no daily limit, no per-file limit from Stackpile</td></tr><tr><td data-h="">Where files are processed</td><td data-h="PDF2Go">Uploaded to PDF2Go servers; deleted within 72 hours at the latest — the longest window of any site here; no AI training on files; GDPR compliant</td><td data-h="Stackpile">In your browser tab; files never leave your device</td></tr><tr><td data-h="">Account needed</td><td data-h="PDF2Go">No — &ldquo;no account required&rdquo; on the free tier</td><td data-h="Stackpile">No account at all</td></tr><tr><td data-h="">Tool breadth</td><td data-h="PDF2Go">43 PDF apps, plus 130+ apps from sister sites on paid tiers; 360+ file formats free</td><td data-h="Stackpile">110+ PDF tools plus 1,000+ tools of every other kind</td></tr><tr><td data-h="">Standout extras</td><td data-h="PDF2Go">AI suite (chat, summarise, translate, speech), Zapier and Make automation, developer API, desktop app, browser extension, iPhone and Android apps</td><td data-h="Stackpile">OCR in the browser, PDF Studio, and the rest of the hub in the same tab</td></tr></tbody></table><h3>Where Stackpile is better</h3><p>Privacy, and the absence of a meter. PDF2Go keeps your file for up to 72 hours — three days, the longest deletion window of any PDF site in this comparison — and its paid plans run on credits that reset each cycle and do not roll over. Stackpile keeps nothing, charges nothing and meters nothing: no credits, no 2-minute task limit, no 3-tasks-at-once queue. For everyday PDF work on private files, that is a cleaner deal than any credit system.</p><h3>Where PDF2Go is better</h3><p>AI and automation. Chatting with a PDF, summarising a long document, translating it, or turning speech into text are real features with no equivalent in Stackpile, and neither is automation: Zapier, Make and an API that let PDF work run without a human clicking. The format count matters too — 360+ formats free is far beyond what a browser toolset converts. If your PDF work is automated or AI-assisted, PDF2Go earns its credits.</p><h3>Who should pick which</h3><p>Pick Stackpile for everyday PDF work — merge, split, compress, convert, protect — especially with private files, where a 72-hour server window is a real cost. Pick PDF2Go if you use the AI suite, automate PDF work through Zapier, Make or the API, or need an unusual format converted. And check the free file cap on the pricing page before a big job, because the published 1 GB and the reported 50 MB guest cap do not agree.</p><div class="art-tip"><h3>Guides for the Stackpile side</h3><ul><li><a href="/blog/pdf-studio" data-article="pdf-studio">PDF Studio (Combined Workspace): how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/pdf-merge" data-article="pdf-merge">Merge PDF: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/pdf-to-docx" data-article="pdf-to-docx">PDF → DOCX (Paragraphs Kept): how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/ocr-search-pdf" data-article="ocr-search-pdf">OCR → Searchable PDF: how to use it</a> — the step-by-step guide, with the traps.</li></ul></div><h3>Try it in Stackpile</h3><p>Start with the <a class="lnk" href="/tool/pdf-studio" data-open-tool="pdf-studio">PDF Studio</a>, the <a class="lnk" href="/tool/pdf-merge" data-open-tool="pdf-merge">PDF Merger</a>, the <a class="lnk" href="/tool/pdf-to-docx" data-open-tool="pdf-to-docx">PDF to Word</a> tool or the <a class="lnk" href="/tool/ocr-search-pdf" data-open-tool="ocr-search-pdf">OCR Searchable PDF</a> tool — all free, no account, nothing leaves your device.</p><p><em>Checked 11 December 2026. PDF2Go&rsquo;s paid prices render client-side, so check <a href="https://www.pdf2go.com/pricing" target="_blank" rel="noopener">pdf2go.com/pricing</a> before deciding — prices and limits change, and the free file cap is contested.</em></p>'},

{slug:"vs-sodapdf",tool:"pdf-studio",cat:"Compare",title:"Soda PDF vs Stackpile: free PDF tools, compared",excerpt:"Soda PDF is the desktop-editor end of PDF tools — a full Windows editor, OCR, e-signing and forms, with a thin free tier online. Stackpile is the free, no-upload browser alternative. Here is the honest comparison.",mins:5,body:'<p>Soda PDF is two products wearing one name: quick online tools that are free within tight limits, and a full Windows desktop editor with OCR, e-signing, fillable forms and batch processing. The free online tier allows 2 files a day or a 3 MB file — the thinnest free allowance in this whole comparison. No OCR sits on the free online tier either. Stackpile does the everyday PDF jobs in your browser, free, with no daily cap and no upload. If you are looking for the best Soda PDF alternative, the question is whether you need a desktop editor or just need the jobs done.</p><div class="art-callout"><p><strong>How to read this comparison.</strong> The table below is the verified-facts version; the two sections after it argue each side properly, including where Soda PDF wins. Three things decide most of these choices:</p><ul><li><strong>Limits</strong> — what the free tier actually lets you finish in a day.</li><li><strong>Where files are processed</strong> — uploaded to a server, or never leaving your device.</li><li><strong>The one feature you cannot replace</strong> — if either side has it, that usually settles it.</li></ul></div><h3>At a glance</h3><table class="cg-table"><thead><tr><th></th><th>Soda PDF</th><th>Stackpile</th></tr></thead><tbody><tr><td data-h="">Price</td><td data-h="Soda PDF">Free quick tools; paid Pro, Team and Business plans (prices render client-side — check the pricing page, and watch the renewal price)</td><td data-h="Stackpile">Free — there is no paid tier</td></tr><tr><td data-h="">Free-tier limits</td><td data-h="Soda PDF">2 files per day or a 3 MB maximum file, per the official tool pages; no OCR on the free online tier</td><td data-h="Stackpile">No caps — no daily limit, no per-file limit from Stackpile</td></tr><tr><td data-h="">Where files are processed</td><td data-h="Soda PDF">Online tools upload files to Soda PDF servers, deleted within 24 hours, 256-bit SSL; the desktop app processes files offline on Windows</td><td data-h="Stackpile">In your browser tab; files never leave your device</td></tr><tr><td data-h="">Account needed</td><td data-h="Soda PDF">No for the free quick tools; a free account raises the allowance</td><td data-h="Stackpile">No account at all</td></tr><tr><td data-h="">Tool breadth</td><td data-h="Soda PDF">PDF only — web tools plus a full Windows desktop editor</td><td data-h="Stackpile">110+ PDF tools plus 1,000+ tools of every other kind</td></tr><tr><td data-h="">Standout extras</td><td data-h="Soda PDF">Full desktop editor, OCR, e-signatures with send-and-track requests, fillable forms builder, batch processing, 5–10 GB cloud storage, AI chat, summarise and translate, enterprise deployment (MSI, GPO, Citrix)</td><td data-h="Stackpile">OCR in the browser, PDF Studio, and the rest of the hub in the same tab</td></tr></tbody></table><h3>Where Stackpile is better</h3><p>The free tier, by a distance. Two files a day or 3 MB is not a free tier for real work — it is a demo with a counter. Stackpile has no counter: no daily cap, no file-size cap, no account, no upload, and the same tools on the fiftieth file as the first. For browser-based PDF work, Stackpile is simply the more generous free option, and for private files the no-upload model beats a 24-hour server window.</p><h3>Where Soda PDF is better</h3><p>The desktop editor and the enterprise story. A full Windows editor with OCR, e-signing that tracks requests, a forms builder and batch processing is a different class of product from browser tools, and the Business tier&rsquo;s deployment options (MSI via GPO, SCCM, Citrix, Terminal Server) are built for IT departments, not individuals. If your organisation standardises on a desktop PDF editor, or you send documents for signature with tracking, Soda PDF is the professional choice and Stackpile does not try to be. Its pricing page claims more than 425,000 users, which is a real user base for a desktop editor.</p><h3>Who should pick which</h3><p>Pick Stackpile for free PDF work in a browser — merge, split, compress, convert, redact, protect — with no caps and no upload. Pick Soda PDF if you want a full Windows desktop editor, e-signing with request tracking, or enterprise deployment. Do not pick Soda PDF&rsquo;s free online tier for daily work: at 2 files a day, you will outgrow it before lunch.</p><div class="art-tip"><h3>Guides for the Stackpile side</h3><ul><li><a href="/blog/pdf-studio" data-article="pdf-studio">PDF Studio (Combined Workspace): how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/pdf-merge" data-article="pdf-merge">Merge PDF: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/pdf-sign" data-article="pdf-sign">Sign PDF: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/ocr-search-pdf" data-article="ocr-search-pdf">OCR → Searchable PDF: how to use it</a> — the step-by-step guide, with the traps.</li></ul></div><h3>Try it in Stackpile</h3><p>Start with the <a class="lnk" href="/tool/pdf-studio" data-open-tool="pdf-studio">PDF Studio</a>, the <a class="lnk" href="/tool/pdf-merge" data-open-tool="pdf-merge">PDF Merger</a>, the <a class="lnk" href="/tool/pdf-sign" data-open-tool="pdf-sign">Sign PDF</a> tool or the <a class="lnk" href="/tool/ocr-search-pdf" data-open-tool="ocr-search-pdf">OCR Searchable PDF</a> tool — all free, no account, nothing leaves your device.</p><p><em>Checked 11 December 2026. Soda PDF&rsquo;s paid prices render client-side and third-party reports warn of a renewal price rise, so check <a href="https://www.sodapdf.com/pricing" target="_blank" rel="noopener">sodapdf.com/pricing</a> before deciding — prices and limits change.</em></p>'},

{slug:"vs-tinypng",tool:"image-compress",cat:"Compare",title:"TinyPNG vs Stackpile: image compression, compared",excerpt:"TinyPNG is the specialist image compressor — smart lossy compression, an API, and 9 billion images squeezed. Stackpile compresses images in your browser, free and unlimited. Here is the honest comparison.",mins:5,body:'<p>TinyPNG has compressed about 9.18 billion images, which tells you how good its smart lossy compression is — and how many people trust it. The free web tool takes 20 images per session at up to 5 MB each, and the paid tiers raise the caps and add an API, plugins and cloud storage. Its API gives the first 500 compressions a month free. Stackpile compresses images in your browser, free, with no session cap and no upload. If you are looking for the best TinyPNG alternative, the question is whether you compress images by hand or by pipeline.</p><div class="art-callout"><p><strong>How to read this comparison.</strong> The table below is the verified-facts version; the two sections after it argue each side properly, including where TinyPNG wins. Three things decide most of these choices:</p><ul><li><strong>Limits</strong> — what the free tier actually lets you finish in a day.</li><li><strong>Where files are processed</strong> — uploaded to a server, or never leaving your device.</li><li><strong>The one feature you cannot replace</strong> — if either side has it, that usually settles it.</li></ul></div><h3>At a glance</h3><table class="cg-table"><thead><tr><th></th><th>TinyPNG</th><th>Stackpile</th></tr></thead><tbody><tr><td data-h="">Price</td><td data-h="TinyPNG">Free; Web Pro $3.25/month billed annually ($39/year); Web Ultra $12.42/month billed annually ($149/year)</td><td data-h="Stackpile">Free — there is no paid tier</td></tr><tr><td data-h="">Free-tier limits</td><td data-h="TinyPNG">20 images per session, 5 MB per image, 3 format conversions per session, 150 background removals a month (5 a day)</td><td data-h="Stackpile">No caps — no session limit, no per-file limit from Stackpile</td></tr><tr><td data-h="">Where files are processed</td><td data-h="TinyPNG">Uploaded to Tinify servers, processed there, deleted within 48 hours</td><td data-h="Stackpile">In your browser tab; images never leave your device</td></tr><tr><td data-h="">Account needed</td><td data-h="TinyPNG">No for the free web tool; an account is needed for an API key</td><td data-h="Stackpile">No account at all</td></tr><tr><td data-h="">Formats</td><td data-h="TinyPNG">PNG, JPEG, WebP, AVIF, JPEG XL, HEIC and SVG</td><td data-h="Stackpile">Common image formats, with resize, convert, crop and editing in the same hub</td></tr><tr><td data-h="">Standout extras</td><td data-h="TinyPNG">Smart lossy compression (claimed up to 80% smaller), API with resize and convert, metadata preservation, Amazon S3 and Google Cloud Storage saving, WordPress and Figma plugins, Tinify CDN; API first 500 compressions a month free, then $0.009 each</td><td data-h="Stackpile">Batch image tools, a colour-key background remover, and 1,000+ other tools in the same tab</td></tr></tbody></table><h3>Where Stackpile is better</h3><p>Privacy and the absence of caps. Twenty images per session is fine until the twenty-first, and a 5 MB cap excludes exactly the photos that need compressing most. Stackpile has no session to count and no cap to hit, and your images never leave the device — no 48-hour server window, no upload of client photos or personal pictures. For one-off compression and for private images, that is the better deal, and it costs nothing.</p><h3>Where TinyPNG is better</h3><p>Compression quality and production use. TinyPNG&rsquo;s smart lossy compression is genuinely better than a generic re-encode — the up-to-80%-smaller claim is why 9 billion images went through it — and its API, plugins and CDN are built for production: compress on upload, store to S3, serve through a CDN, all automated. Stackpile&rsquo;s compressor is a solid hand tool; TinyPNG is the pipeline. Its background removal is also real AI cutout, where Stackpile&rsquo;s remover works by colour key on plain backgrounds only.</p><h3>Who should pick which</h3><p>Pick Stackpile for one-off compression, private images, or images over 5 MB, with no account and no upload. Pick TinyPNG if you compress images in production — through the API, a WordPress or Figma plugin, or the CDN — or if you need the smallest possible file at a given quality. Many photographers use both: TinyPNG for the pipeline, Stackpile for the quick private job. TinyPNG&rsquo;s own counter has passed 9 billion compressed images, and its API serves over 50,000 companies and developers — scale Stackpile does not try to match. The company behind it, Tinify, runs the same engine across the website, the API, the plugins and the CDN.</p><div class="art-tip"><h3>Guides for the Stackpile side</h3><ul><li><a href="/blog/image-compress" data-article="image-compress">Image Compressor: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/image-resize" data-article="image-resize">Image Resizer: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/image-convert" data-article="image-convert">Image Converter (PNG · JPG · WebP): how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/img-bgremove" data-article="img-bgremove">Background Remover (Colour Key): how to use it</a> — the step-by-step guide, with the traps.</li></ul></div><h3>Try it in Stackpile</h3><p>Start with the <a class="lnk" href="/tool/image-compress" data-open-tool="image-compress">Image Compressor</a>, the <a class="lnk" href="/tool/image-resize" data-open-tool="image-resize">Image Resizer</a>, the <a class="lnk" href="/tool/image-convert" data-open-tool="image-convert">Image Converter</a> or the <a class="lnk" href="/tool/img-bgremove" data-open-tool="img-bgremove">Background Remover</a> — all free, no account, nothing leaves your device.</p><p><em>Checked 11 December 2026. TinyPNG&rsquo;s prices are $3.25 a month for Pro and $12.42 for Ultra, both billed annually; check <a href="https://tinypng.com/pricing/web" target="_blank" rel="noopener">tinypng.com/pricing/web</a> before deciding — prices and limits change.</em></p>'},

{slug:"vs-removebg",tool:"img-bgremove",cat:"Compare",title:"remove.bg vs Stackpile: background removal, compared",excerpt:"remove.bg was the one-click AI background remover — but the standalone site wound down in December 2026 and its cutout now lives inside Canva. Stackpile removes plain backgrounds free, in your browser. Here is what changed and what to use now.",mins:5,body:'<p>remove.bg was the name everyone knew for one-click background removal: upload a photo, get a transparent-background cutout in seconds, powered by AI that could separate a person or a product from a messy background. That standalone service has now ended. Its own terms state that all credits could be used only until 1 December 2026, and on 11 December 2026 the live site returns a Canva page instead of the remover — the AI cutout now lives inside Canva, with the API reported as moving to Leonardo.Ai. The change was not sudden — the terms had set 1 December 2026 as the last day credits could be used. If you are looking for the best remove.bg alternative, start with what you actually need the cutout for.</p><div class="art-callout"><p><strong>How to read this comparison.</strong> The table below is the verified-facts version; the two sections after it argue each side properly, including where remove.bg wins. Three things decide most of these choices:</p><ul><li><strong>Limits</strong> — what the free tier actually lets you finish in a day.</li><li><strong>Where files are processed</strong> — uploaded to a server, or never leaving your device.</li><li><strong>The one feature you cannot replace</strong> — if either side has it, that usually settles it.</li></ul></div><h3>At a glance</h3><table class="cg-table"><thead><tr><th></th><th>remove.bg (as it was)</th><th>Stackpile</th></tr></thead><tbody><tr><td data-h="">Price</td><td data-h="remove.bg">Standalone service ended 1 December 2026; old subscription prices no longer apply and are not republished here</td><td data-h="Stackpile">Free — there is no paid tier</td></tr><tr><td data-h="">What it does</td><td data-h="remove.bg">One-click AI cutout of people, products, animals and vehicles, even on messy backgrounds; bulk editing, background replacement, API, desktop app, Photoshop plugin</td><td data-h="Stackpile">Colour-key background removal: sample a plain background colour — white, green-screen green, blue — and make it transparent, with a tolerance slider</td></tr><tr><td data-h="">Where files are processed</td><td data-h="remove.bg">Uploaded to remove.bg servers, discarded within about an hour</td><td data-h="Stackpile">In your browser tab; images never leave your device</td></tr><tr><td data-h="">Account needed</td><td data-h="remove.bg">Free previews needed no account; full-resolution downloads and the API needed one</td><td data-h="Stackpile">No account at all</td></tr><tr><td data-h="">Standout extras</td><td data-h="remove.bg">AI cutout quality, bulk processing, background replacement, API</td><td data-h="Stackpile">Signature extraction, batch image tools, and 1,000+ other tools in the same tab</td></tr></tbody></table><h3>Where Stackpile is better</h3><p>For the job it actually does, Stackpile is free, private and still here. Its Background Remover works by colour key: it samples the corner colour of your image, or keys out white, green-screen green or blue, with a tolerance slider for soft edges. That covers the common cases — a logo on a white background, a product shot on a plain backdrop, a signature on paper — in seconds, in your browser, with no account and no upload. There is no credit to buy and no service to wind down, because there is no server at all.</p><h3>Where remove.bg was better — and where its successor is</h3><p>Honestly, and this matters: Stackpile&rsquo;s remover is not AI cutout. remove.bg could separate a person from a busy street, a dog from grass, a product from a patterned background — colour keying cannot do that, and no honest comparison should pretend otherwise. If that is the job, the AI cutout now lives inside Canva, which absorbed remove.bg; that is where to go for it. What Stackpile offers instead is the quick, free, private version for plain backgrounds — the job most people actually have most of the time.</p><h3>Who should pick which</h3><p>Pick Canva if you need true AI cutout of people or products on messy backgrounds — that is where remove.bg&rsquo;s technology went. Pick Stackpile if your background is plain — white, green-screen, a solid colour — and you want it gone now, free, with no account and no upload. Logos, product shots on plain backdrops, signatures and scanned stamps are Stackpile jobs; portraits on busy backgrounds are Canva jobs. The Background Remover also handles green-screen and blue backgrounds, with a tolerance slider for soft edges and spill.</p><div class="art-tip"><h3>Guides for the Stackpile side</h3><ul><li><a href="/blog/img-bgremove" data-article="img-bgremove">Background Remover (Colour Key): how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/img-sigextract" data-article="img-sigextract">Signature Extractor: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/image-compress" data-article="image-compress">Image Compressor: how to use it</a> — the step-by-step guide, with the traps.</li></ul></div><h3>Try it in Stackpile</h3><p>Start with the <a class="lnk" href="/tool/img-bgremove" data-open-tool="img-bgremove">Background Remover</a>, the <a class="lnk" href="/tool/img-sigextract" data-open-tool="img-sigextract">Signature Extractor</a> or the <a class="lnk" href="/tool/image-compress" data-open-tool="image-compress">Image Compressor</a> — all free, no account, nothing leaves your device.</p><p><em>Checked 11 December 2026. remove.bg&rsquo;s standalone service ended on 1 December 2026 and its site now points to Canva; do not rely on old remove.bg pricing, which no longer applies.</em></p>'},

{slug:"vs-iloveimg",tool:"image-compress",cat:"Compare",title:"iLoveIMG vs Stackpile: image editing, compared",excerpt:"iLoveIMG is bulk image editing on the web — 30 images a task free, AI upscale and background removal on Premium. Stackpile edits images in your browser, free and unlimited. Here is the honest comparison.",mins:5,body:'<p>iLoveIMG is the image sibling of iLovePDF: a free web app for bulk image editing — compress, resize, crop, convert, rotate, watermark, blur faces, upscale with AI and remove backgrounds with AI. The free tier handles 30 images per task on most tools, and Premium at $5 a month billed annually raises the batch to 120 and unlocks the AI tools. Stackpile edits images in your browser with no batch cap and no upload. If you are looking for the best iLoveIMG alternative, the decision is about batch size and AI features.</p><div class="art-callout"><p><strong>How to read this comparison.</strong> The table below is the verified-facts version; the two sections after it argue each side properly, including where iLoveIMG wins. Three things decide most of these choices:</p><ul><li><strong>Limits</strong> — what the free tier actually lets you finish in a day.</li><li><strong>Where files are processed</strong> — uploaded to a server, or never leaving your device.</li><li><strong>The one feature you cannot replace</strong> — if either side has it, that usually settles it.</li></ul></div><h3>At a glance</h3><table class="cg-table"><thead><tr><th></th><th>iLoveIMG</th><th>Stackpile</th></tr></thead><tbody><tr><td data-h="">Price</td><td data-h="iLoveIMG">Free; Premium $5/month billed annually ($60/year); Business is custom pricing</td><td data-h="Stackpile">Free — there is no paid tier</td></tr><tr><td data-h="">Free-tier limits</td><td data-h="iLoveIMG">Per task: Compress, Resize, Convert, Rotate and Watermark 30 images; Blur face 10; Remove background 3; Crop, Editor, Meme and Upscale 1. File size mostly 200 MB per task (Crop 90 MB, Editor 50 MB, Upscale and Remove background 6 MB); ads included; no AI credits on free</td><td data-h="Stackpile">No caps — no per-task batch limit, no per-file limit from Stackpile</td></tr><tr><td data-h="">Where files are processed</td><td data-h="iLoveIMG">Uploaded to iLoveIMG servers (European Economic Area by default); deleted automatically within 2 hours, or immediately with the Delete now button; files are not used to train AI</td><td data-h="Stackpile">In your browser tab; images never leave your device</td></tr><tr><td data-h="">Account needed</td><td data-h="iLoveIMG">No for the free tools</td><td data-h="Stackpile">No account at all</td></tr><tr><td data-h="">Tool breadth</td><td data-h="iLoveIMG">Images only, but thorough — editing, conversion, meme generator, HTML-to-image</td><td data-h="Stackpile">Image tools plus 1,000+ tools of every other kind</td></tr><tr><td data-h="">Standout extras</td><td data-h="iLoveIMG">True bulk editing (30–120 files per task), AI Upscale at 2x and 4x, AI background removal, face and licence-plate blur, HTML-to-image, meme generator, animated GIF creation, RAW, TIF, PSD and HEIC to JPG, iLoveAPI, ISO 27001:2022 certified</td><td data-h="Stackpile">Colour-key background removal, batch rotate, flip and crop, and the rest of the hub in the same tab</td></tr></tbody></table><h3>Where Stackpile is better</h3><p>Privacy and the absence of batch math. Thirty images per task is generous, but the moment you have thirty-one, you are splitting the job — and the 6 MB cap on Upscale and Remove background excludes the photos that need those tools most. Stackpile has no task to split and no cap to hit, and your images never leave the device. For private photos, client work and anything you would rather not upload, that is the better deal, and it costs nothing.</p><h3>Where iLoveIMG is better</h3><p>Bulk work and AI. Editing 120 images in one task, upscaling 2x or 4x with AI, removing a background with AI rather than colour key, blurring faces across a batch — these are real features with no equivalent in Stackpile. The meme generator, HTML-to-image and animated GIF creation are also genuinely useful extras. If your image work is bulk or AI-assisted, iLoveIMG Premium at $5 a month is fairly priced, and its 2-hour deletion policy is honest.</p><h3>Who should pick which</h3><p>Pick Stackpile for one-off edits, private images, and image work that sits next to other jobs in the same tab. Pick iLoveIMG if you edit images in bulk, upscale with AI, or remove backgrounds with AI — and the free tier&rsquo;s 30-per-task batch will tell you quickly whether you need Premium. For a single photo, either works; for a hundred, iLoveIMG earns its $5. Premium also adds 2,000 AI credits a month, an ad-free workspace and priority support — the parts that matter once image editing is daily work.</p><div class="art-tip"><h3>Guides for the Stackpile side</h3><ul><li><a href="/blog/image-compress" data-article="image-compress">Image Compressor: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/image-resize" data-article="image-resize">Image Resizer: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/image-convert" data-article="image-convert">Image Converter (PNG · JPG · WebP): how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/img-bgremove" data-article="img-bgremove">Background Remover (Colour Key): how to use it</a> — the step-by-step guide, with the traps.</li></ul></div><h3>Try it in Stackpile</h3><p>Start with the <a class="lnk" href="/tool/image-compress" data-open-tool="image-compress">Image Compressor</a>, the <a class="lnk" href="/tool/image-resize" data-open-tool="image-resize">Image Resizer</a>, the <a class="lnk" href="/tool/image-convert" data-open-tool="image-convert">Image Converter</a> or the <a class="lnk" href="/tool/img-bgremove" data-open-tool="img-bgremove">Background Remover</a> — all free, no account, nothing leaves your device.</p><p><em>Checked 11 December 2026. iLoveIMG Premium is $5 a month billed annually; check <a href="https://www.iloveimg.com/pricing" target="_blank" rel="noopener">iloveimg.com/pricing</a> before deciding — prices and limits change.</em></p>'},

{slug:"vs-jsonlint",tool:"json-format",cat:"Compare",title:"JSONLint vs Stackpile: JSON tools, compared",excerpt:"JSONLint is the JSON specialist — free, client-side, with 40+ JSON tools and a Monaco editor. Stackpile has JSON tools too, plus 1,000+ others. The honest comparison is depth against breadth.",mins:5,body:'<p>JSONLint has validated JSON since 2010, and it is still the cleanest answer to &ldquo;is this JSON valid, and why not&rdquo;: paste, validate, reformat, done — free, with no account, and validation that happens client-side in your browser, so your JSON never leaves your device. The modern site is far more than a validator: over 40 JSON tools, a Monaco editor, repair, JSONPath, schema tools and code generators. Stackpile has JSON tools too — formatter, fixer, diff, schema, converters — but they sit among 1,000+ tools of every other kind. If you are looking for the best JSONLint alternative, the honest comparison is depth against breadth.</p><div class="art-callout"><p><strong>How to read this comparison.</strong> The table below is the verified-facts version; the two sections after it argue each side properly, including where JSONLint wins. Three things decide most of these choices:</p><ul><li><strong>Limits</strong> — what the free tier actually lets you finish in a day.</li><li><strong>Where files are processed</strong> — uploaded to a server, or never leaving your device.</li><li><strong>The one feature you cannot replace</strong> — if either side has it, that usually settles it.</li></ul></div><h3>At a glance</h3><table class="cg-table"><thead><tr><th></th><th>JSONLint</th><th>Stackpile</th></tr></thead><tbody><tr><td data-h="">Price</td><td data-h="JSONLint">Free — no paid web tier; a separate JSONLint Pro Mac app is $6.99 one-time on the App Store</td><td data-h="Stackpile">Free — there is no paid tier</td></tr><tr><td data-h="">Free-tier limits</td><td data-h="JSONLint">None published — no per-day cap, file-size cap or account requirement found on the site</td><td data-h="Stackpile">No caps — no daily limit, no per-file limit from Stackpile</td></tr><tr><td data-h="">Where data is processed</td><td data-h="JSONLint">Client-side in your browser — its privacy policy states your JSON is never sent to its servers. Note: the site runs Google Analytics and ad cookies</td><td data-h="Stackpile">Client-side in your browser; Stackpile sets no cookies, runs no analytics cookies and shows no ads</td></tr><tr><td data-h="">Account needed</td><td data-h="JSONLint">No account or sign-up</td><td data-h="Stackpile">No account at all</td></tr><tr><td data-h="">Tool breadth</td><td data-h="JSONLint">JSON only, but deep — 40+ tools</td><td data-h="Stackpile">JSON tools plus 1,000+ tools of every other kind</td></tr><tr><td data-h="">Standout extras</td><td data-h="JSONLint">JSON Repair (trailing commas, single quotes, comments, truncated data), JSONPath queries, Schema Validator and Generator, converters to CSV, Excel, YAML, XML, SQL and Markdown, code generators for TypeScript, Python, Java, C#, Go, Kotlin, Swift, Rust and PHP, Token Counter, JWT Decoder, Tree and Table viewers, 47 free datasets</td><td data-h="Stackpile">JSON tools alongside CSV, SQL, PDF, data-engineering and finance tools in the same tab</td></tr></tbody></table><h3>Where Stackpile is better</h3><p>Breadth, and the absence of tracking. JSON is rarely the whole job: you validate a payload, then you need the CSV it came from, the SQL it feeds, the API pipeline around it, the PDF report at the end. On JSONLint each of those is another site; in Stackpile they are tools in the same hub, still free, still client-side. Stackpile also sets no cookies and runs no analytics cookies and no ads, where JSONLint runs Google Analytics and ad cookies — a small difference, but a real one for people who paste production payloads.</p><h3>Where JSONLint is better</h3><p>Depth, and it is not close. Forty-plus JSON tools with a Monaco editor is a workbench, not a toolbox: JSON Repair that fixes trailing commas and truncated data, JSONPath queries, schema validation and generation across three draft versions, code generators for nine languages, a token counter for GPT-4 and Claude, a JWT decoder. Stackpile&rsquo;s JSON tools cover the everyday jobs well, but they do not go this deep. JSONLint is also actively maintained open source (MIT licence), which is why it keeps getting better.</p><h3>Who should pick which</h3><p>Pick JSONLint if JSON is your whole working day — API payloads, schemas, repairs, code generation. Pick Stackpile if JSON is one part of data work that also touches CSV, SQL, databases and files, or if you would rather paste production data into a page with no analytics cookies and no ads. Most data engineers will honestly use both, and there is no conflict in that.</p><div class="art-tip"><h3>Guides for the Stackpile side</h3><ul><li><a href="/blog/json-format" data-article="json-format">JSON Formatter: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/json-fixer" data-article="json-fixer">JSON Fixer: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/json-diff" data-article="json-diff">JSON Diff: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/json-csv" data-article="json-csv">JSON → CSV: how to use it</a> — the step-by-step guide, with the traps.</li></ul></div><h3>Try it in Stackpile</h3><p>Start with the <a class="lnk" href="/tool/json-format" data-open-tool="json-format">JSON Formatter</a>, the <a class="lnk" href="/tool/json-fixer" data-open-tool="json-fixer">JSON Fixer</a>, the <a class="lnk" href="/tool/json-diff" data-open-tool="json-diff">JSON Diff</a> or the <a class="lnk" href="/tool/json-csv" data-open-tool="json-csv">JSON to CSV</a> tool — all free, no account, nothing leaves your device.</p><p><em>Checked 11 December 2026. JSONLint is free with no paid web tier; if that ever changes, <a href="https://jsonlint.com" target="_blank" rel="noopener">jsonlint.com</a> will say so first.</em></p>'},

{slug:"vs-it-tools",tool:"json-format",cat:"Compare",title:"IT-Tools vs Stackpile: developer tools, compared",excerpt:"IT-Tools is the developer toolbox you can self-host — free, open source, ~86 tools, no backend at all. Stackpile is the hosted hub with 1,000+ tools. The honest comparison is self-hosting against breadth.",mins:5,body:'<p>IT-Tools is the developer toolbox with the clearest promise on the internet: a collection of handy online tools for developers, free and open source under GPL-3.0, with no paid tier, no account and no backend — a static Vue app you can run on your own server with one Docker command. It has about 86 tools and 41,000 GitHub stars. Stackpile is the same idea at a different scale: 1,000+ tools, also free, also client-side, also no account — but a hosted hub you open in a browser, covering PDF, images, data, money and health as well as developer work. If you are looking for the best IT-Tools alternative, the decision is self-hosting against breadth.</p><div class="art-callout"><p><strong>How to read this comparison.</strong> The table below is the verified-facts version; the two sections after it argue each side properly, including where IT-Tools wins. Three things decide most of these choices:</p><ul><li><strong>Limits</strong> — what the free tier actually lets you finish in a day.</li><li><strong>Where files are processed</strong> — uploaded to a server, or never leaving your device.</li><li><strong>The one feature you cannot replace</strong> — if either side has it, that usually settles it.</li></ul></div><h3>At a glance</h3><table class="cg-table"><thead><tr><th></th><th>IT-Tools</th><th>Stackpile</th></tr></thead><tbody><tr><td data-h="">Price</td><td data-h="IT-Tools">Free — no paid tier, no licence key, no hosted plan to buy</td><td data-h="Stackpile">Free — there is no paid tier</td></tr><tr><td data-h="">Free-tier limits</td><td data-h="IT-Tools">None published — no per-day cap or file-size cap</td><td data-h="Stackpile">No caps — no daily limit, no per-file limit from Stackpile</td></tr><tr><td data-h="">Where data is processed</td><td data-h="IT-Tools">Client-side only; a static single-page app with no backend or database — the Docker image only serves static files</td><td data-h="Stackpile">Client-side in your browser; files and text never leave your device</td></tr><tr><td data-h="">Account needed</td><td data-h="IT-Tools">No account, no sign-up, no login</td><td data-h="Stackpile">No account at all</td></tr><tr><td data-h="">Tool breadth</td><td data-h="IT-Tools">About 86 tools, all for developers</td><td data-h="Stackpile">1,000+ tools: developer tools plus PDF, images, data engineering, SQL, finance, money, health and more</td></tr><tr><td data-h="">Standout extras</td><td data-h="IT-Tools">Self-hosting with one Docker command; hash, Bcrypt and HMAC tools, JWT parser, UUID and ULID, RSA keys, OTP, Base64, JSON, YAML, TOML and XML converters, SQL, XML and YAML formatters, regex tester, cron generator, chmod calculator, Docker-run-to-Compose converter, IPv4 and IPv6 subnet tools, MAC lookup, QR and Wi-Fi QR generators, Git cheatsheet, IBAN validator; PWA-installable, works offline once loaded</td><td data-h="Stackpile">Deep data-engineering bench (dbt, SodaCL, Airflow and API-pipeline generators), PDF Studio, CSV Studio, SQL Playground, and the rest of the hub in the same tab</td></tr></tbody></table><h3>Where Stackpile is better</h3><p>Breadth, by an order of magnitude. Eighty-six developer tools is a fine toolbox; 1,000+ tools is a workshop. The difference shows the moment the job leaves pure development: a CSV to profile, a PDF to split, a Snowflake cost to estimate, a dbt model to scaffold, an income-tax calculation to check. IT-Tools has nothing for those jobs; Stackpile has a tool for each, in the same tab, still free and still client-side. Its data-engineering bench — dbt, SodaCL, Airflow, API ingestion generators — is the part no general developer toolbox matches.</p><h3>Where IT-Tools is better</h3><p>Self-hosting, and focus. One Docker command puts IT-Tools on your own server, behind your own network, under your own control — for a team that cannot paste data into any public site, that is the whole decision, and Stackpile, a hosted hub you open in a browser, does not offer it. IT-Tools is also open source under GPL-3.0, so its tools can be audited, forked and extended; and its developer bench goes deeper on crypto, networking and encoding than Stackpile&rsquo;s. If you self-host or live in those tools all day, IT-Tools earns its stars.</p><h3>Who should pick which</h3><p>Pick IT-Tools if you need to self-host your toolbox, or if your day is hash functions, JWTs, subnets and regex. Pick Stackpile if your work spans development plus data, files, PDF and finance, and you want one free hub for all of it. Both are free, client-side and account-free, so the honest answer for many developers is both: IT-Tools on your own server, Stackpile in the browser for everything else.</p><div class="art-tip"><h3>Guides for the Stackpile side</h3><ul><li><a href="/blog/json-format" data-article="json-format">JSON Formatter: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/json-diff" data-article="json-diff">JSON Diff: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/csv-json" data-article="csv-json">CSV → JSON: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/json-schema" data-article="json-schema">JSON Schema Generator: how to use it</a> — the step-by-step guide, with the traps.</li></ul></div><h3>Try it in Stackpile</h3><p>Start with the <a class="lnk" href="/tool/json-format" data-open-tool="json-format">JSON Formatter</a>, the <a class="lnk" href="/tool/json-diff" data-open-tool="json-diff">JSON Diff</a>, the <a class="lnk" href="/tool/csv-json" data-open-tool="csv-json">CSV to JSON</a> tool or the <a class="lnk" href="/tool/json-schema" data-open-tool="json-schema">JSON Schema Validator</a> — all free, no account, nothing leaves your device.</p><p><em>Checked 11 December 2026. IT-Tools is free and open source with no paid tier; if that ever changes, <a href="https://it-tools.tech" target="_blank" rel="noopener">it-tools.tech</a> and its GitHub page will say so first.</em></p>'},

{slug:"vs-convertcsv",tool:"csv-studio",cat:"Compare",title:"ConvertCSV vs Stackpile: CSV tools, compared",excerpt:"ConvertCSV is the CSV specialist — free web converters that never upload your data, plus paid desktop tools and an API. Stackpile has CSV tools too, plus 1,000+ others. The honest comparison is CSV depth against breadth.",mins:5,body:'<p>ConvertCSV is the specialist for one file type: CSV, and everything it converts to and from. Its web tools are free and run entirely on your computer — its own FAQ says your data never leaves your computer — and the paid side is desktop and command-line tools for Windows plus an API. Stackpile has CSV tools too — studio, converters, SQL queries, profiling — but they sit among 1,000+ tools of every other kind. If you are looking for the best ConvertCSV alternative, the decision is how deep your CSV work goes.</p><div class="art-callout"><p><strong>How to read this comparison.</strong> The table below is the verified-facts version; the two sections after it argue each side properly, including where ConvertCSV wins. Three things decide most of these choices:</p><ul><li><strong>Limits</strong> — what the free tier actually lets you finish in a day.</li><li><strong>Where files are processed</strong> — uploaded to a server, or never leaving your device.</li><li><strong>The one feature you cannot replace</strong> — if either side has it, that usually settles it.</li></ul></div><h3>At a glance</h3><table class="cg-table"><thead><tr><th></th><th>ConvertCSV</th><th>Stackpile</th></tr></thead><tbody><tr><td data-h="">Price</td><td data-h="ConvertCSV">Web tools free; desktop and CLI tools $99 Personal or Small Business licence, $499 Commercial licence (Windows only, perpetual); API from $39/month</td><td data-h="Stackpile">Free — there is no paid tier</td></tr><tr><td data-h="">Free-tier limits</td><td data-h="ConvertCSV">No price, subscription or per-day limit published for the web converters</td><td data-h="Stackpile">No caps — no daily limit, no per-file limit from Stackpile</td></tr><tr><td data-h="">Where data is processed</td><td data-h="ConvertCSV">Web tools run completely client-side — &ldquo;your data never leaves your computer&rdquo;. The paid API is the opposite: data is sent to their servers, with file guidance under 20 MB</td><td data-h="Stackpile">Client-side in your browser; files and text never leave your device</td></tr><tr><td data-h="">Account needed</td><td data-h="ConvertCSV">No account for the web tools; the API needs token authentication</td><td data-h="Stackpile">No account at all</td></tr><tr><td data-h="">Tool breadth</td><td data-h="ConvertCSV">CSV only, but deep — converters, viewer and editor, SQL queries on CSV, split, filter and sort</td><td data-h="Stackpile">CSV tools plus 1,000+ tools of every other kind</td></tr><tr><td data-h="">Standout extras</td><td data-h="ConvertCSV">Converts between CSV, TSV, Excel, JSON, XML, YAML, KML, Fixed Width, HTML, SQL, PDF and SQLite; SQL querying of CSV; split large files; extract emails and URLs from web pages; CLI and desktop tools read from local files, URLs or Amazon S3, support piping and redirection, and 34+ conversion parameters</td><td data-h="Stackpile">CSV tools alongside JSON, SQL, PDF, data-engineering and finance tools in the same tab</td></tr></tbody></table><h3>Where Stackpile is better</h3><p>Breadth, and the absence of a paywall for the desktop-shaped jobs. ConvertCSV&rsquo;s web tools are free, but the moment you want command-line conversion, S3 input or piping, the price is $99 or $499 — and Windows only. Stackpile&rsquo;s CSV tools are free in the browser with no Windows requirement, and the same tab has the JSON, SQL, PDF and data tools the CSV usually came from or is going to. For occasional and everyday CSV work, that is the simpler deal.</p><h3>Where ConvertCSV is better</h3><p>CSV depth, and automation. SQL queries run directly on a CSV, files split and filtered at scale, emails and URLs extracted from pages, and a command-line tool with 34+ parameters that reads from S3 and pipes output — that is a CSV workbench, not a converter. The format list is also wider than Stackpile&rsquo;s: KML, Fixed Width, SQLite and PDF output are conversions Stackpile does not offer. If CSV is your whole working day, or your pipeline, ConvertCSV earns its licence fee.</p><h3>Who should pick which</h3><p>Pick ConvertCSV if CSV is your whole job — heavy transformation, SQL on CSV files, CLI automation or S3 pipelines. Pick Stackpile if CSV is one part of data work that also touches JSON, SQL, databases and files, and you want it free in a browser with no account. Both keep your data on your computer for the web tools, so privacy does not decide this one — depth does.</p><div class="art-tip"><h3>Guides for the Stackpile side</h3><ul><li><a href="/blog/csv-studio" data-article="csv-studio">CSV Studio (Spreadsheet Workspace): how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/csv-json" data-article="csv-json">CSV → JSON: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/csv-sql" data-article="csv-sql">CSV → SQL INSERT: how to use it</a> — the step-by-step guide, with the traps.</li><li><a href="/blog/csv-profile" data-article="csv-profile">CSV Profiler: how to use it</a> — the step-by-step guide, with the traps.</li></ul></div><h3>Try it in Stackpile</h3><p>Start with the <a class="lnk" href="/tool/csv-studio" data-open-tool="csv-studio">CSV Studio</a>, the <a class="lnk" href="/tool/csv-json" data-open-tool="csv-json">CSV to JSON</a> tool, the <a class="lnk" href="/tool/csv-sql" data-open-tool="csv-sql">CSV to SQL</a> tool or the <a class="lnk" href="/tool/csv-profile" data-open-tool="csv-profile">CSV Profiler</a> — all free, no account, nothing leaves your device.</p><p><em>Checked 11 December 2026. ConvertCSV&rsquo;s web tools are free; desktop licences are $99 and $499 and the API starts at $39 a month — check <a href="https://www.convertcsv.com/products.htm" target="_blank" rel="noopener">convertcsv.com/products.htm</a> before deciding, as prices change.</em></p>'},
deArticle("data-mask","Data Masker: share the log, not the PII","Every debugging session eventually needs a log line, a sample row or a screenshot — and every one of them eventually contains an email address, an account number or a name that should never have left the building. The Data Masker scrubs pasted text locally, so you can share the shape of the problem without sharing the person in it.","Reach for it before pasting logs into a ticket, rows into a chat, or samples into documentation — any moment you catch yourself about to share raw production text with a wider audience than it was meant for.","Masking happens entirely in the tab: the original text never leaves your device, which is the whole point. Hashing is consistent, so the same email masks to the same token — joins and counts in your sample still line up after masking."),
deArticle("dbt-model","dbt Model Generator: a clean model file in seconds","Every dbt model starts the same way — a config block, a source CTE, an explicit column list — and typing it by hand for the fortieth table is how small inconsistencies creep into a project. The generator produces that standard shape from a table name and its columns, every time.","Use it when scaffolding a new model, especially in a project where models are expected to look identical: same config, same CTE layout, same column discipline. It is also the fastest way to show a new hire what your project’s models are supposed to look like.","Generate the file, then rename columns and add your business logic in the final SELECT. The generator deliberately stops at scaffolding — a model that arrives with placeholder transformations invites people to ship them."),
deArticle("dbt-schema","dbt Schema YAML Generator: tested docs without the typing","A schema.yml entry with not_null and unique tests is five minutes of typing per model, which is exactly why so many models never get one. Paste a model name and its columns and get the YAML with the standard tests already attached.","Use it right after generating or writing a model, while the column list is in front of you. It turns the step everyone skips — documenting and testing the model — into a paste.","The generated tests are a floor, not a ceiling: add accepted_values for status columns and relationships tests for foreign keys once the basics are in. A model with only generated tests is still far ahead of a model with none."),
deArticle("soda-gen","SodaCL Checks Generator: data-quality checks for any table","Row counts, missing values, duplicates, freshness — the first checks every table needs are always the same four, and writing them in SodaCL by hand is pure repetition. The generator emits the standard check set for a table in the DQ Store pattern.","Use it when onboarding a new table to your quality monitoring, or when a table that has been loaded blind for months finally gets its first checks after an incident.","Start with the generated set and run it against history before alerting on it: a freshness check that fires every weekend teaches the team to ignore freshness checks. Tune thresholds to how the table actually behaves, then wire it into the pipeline."),
deArticle("airflow-dag","Airflow DAG Generator: a production-shaped DAG from one line","Most DAGs found in the wild are copies of copies — catchup left on, retries missing, schedules nobody can read. The generator starts from the production shape instead: catchup off, sensible retries, a real task, a readable schedule.","Use it when starting a new pipeline, or when rescuing a DAG that grew by accretion. Starting from a known-good skeleton is faster than auditing a copied one.","Check the timezone before you schedule anything: Airflow runs in UTC by default, and a DAG that looks like 6 AM in the code may run at 11:30 AM local. The Cron to Airflow Schedule article covers the two traps in detail."),
deArticle("api-pipeline","API to Pipeline Generator: production Python ingestion, written for you","API ingestion is where data engineers lose their weekends: pagination styles differ per vendor, retries are an afterthought, and the watermark logic is where duplicates are born. The generator writes the production pattern — pagination, retries with backoff, and a watermark — as a complete Python script.","Use it when a new REST source lands on your desk and the choice is between another hand-rolled script and a pattern you have already reviewed. It is the fastest honest starting point for a source you will maintain for years.","Fill in the auth exactly once, in the marked place, and keep the token in an environment variable — the generated script reads it from there. Never commit a filled-in copy with a real key in it."),
deArticle("pyspark-template","PySpark Job Template: a batch job skeleton that starts right","A PySpark job has a predictable skeleton — SparkSession, read, dedupe on a key, partition, write — and getting the skeleton right is most of the reliability battle. The template generates it from a source and target so the interesting part, the transformation, is the only part you write.","Use it for new batch jobs and for standardising old ones. The dedupe-on-key step is the piece most often missing from hand-written jobs, and it is the piece that saves you when a job reruns.","Decide the partition column before you write any transformation code — it shapes the read pattern of everyone downstream. The Parquet and Partition Designer article goes deeper on choosing it."),
deArticle("kafka-config","Kafka / Debezium CDC Config: a Postgres connector that just works","A Debezium connector JSON has a dozen fields that all have to be right at once — snapshot mode, the WAL decoding plugin, the table include list — and a wrong one fails quietly or loudly at 2 AM. The generator fills the standard Postgres CDC shape in for you.","Use it when standing up change data capture on a new Postgres source, or when documenting the connectors you already run so the next engineer is not reading raw JSON to understand them.","Snapshot mode is the decision to make deliberately: initial snapshots are safe and slow, and on a large table they are a real load event. Schedule first snapshots like migrations, not like config changes."),
deArticle("iceberg-table","Iceberg Table DDL: partitioned CREATE TABLE for the lakehouse","An Iceberg table’s partition spec is a decision you make once and query against for years. The generator produces a CREATE TABLE with a sensible partitioning scheme from your column list, for Spark or Snowflake.","Use it when creating lakehouse tables where the query pattern is already known — event data by day, facts by month — and you want the partition design in the DDL from the start, not retrofitted.","Iceberg lets you evolve the partition spec later without rewriting the table, which is its great advantage over directory partitioning — but evolving is still a migration. Start with the column your queries actually filter on."),
deArticle("snowflake-merge","Snowflake MERGE Generator: idempotent upserts, no duplicate loads","The duplicate-load incident is a rite of passage: a job reruns, the append lands twice, and every dashboard doubles. A MERGE keyed on the business key makes the same load safe to run any number of times. The generator writes that MERGE from your staging and target tables.","Use it anywhere a staging table lands repeatedly into a target — which is to say, nearly every ELT pipeline. Idempotency is not a nice-to-have; it is what makes retries safe.","Match the WHEN NOT MATCHED and WHEN MATCHED clauses to your real update semantics: some tables should never update a landed row, only insert new keys. The generator gives you the standard shape; the policy choice is yours."),
deArticle("terraform-gen","Terraform for Snowflake: database, warehouse and role as code","Clicking a warehouse into existence takes a minute and documents nothing. The generator emits Terraform for the standard platform trio — database, warehouse, role — so the account’s shape lives in version control like everything else.","Use it when a new environment, project or team needs its Snowflake footprint, and whenever you catch yourself about to create platform objects by hand in the console.","Keep state discipline from the first apply: one workspace per environment, and never let two pipelines apply the same state. The generator’s resource names are deliberately boring — boring names are a feature in infrastructure."),
deArticle("schema-diff","Schema Diff: see exactly what changed between two schemas","Two schema dumps and a deploy review — the diff between them is where breaking changes hide. Paste both schemas, one column per line, and get the added, removed and type-changed columns listed plainly.","Use it in deploy reviews, vendor upgrades and migration planning: anywhere someone says the schema barely changed and you would like that in writing.","A type change is not automatically breaking — widening a VARCHAR is safe, narrowing one is not, and an INT to DECIMAL change breaks some drivers and not others. The diff tells you where to look; the judgement is still the reviewer’s."),
deArticle("warehouse-compare","Snowflake vs BigQuery vs Databricks: pricing the same workload","Every platform comparison goes wrong the same way: each vendor priced on its own favourite workload shape. This tool prices the same workload on all three, with the assumptions printed next to the numbers, using rates gathered in the December 2026 research.","Use it at the start of a platform evaluation, to find out whether the cost difference is even big enough to argue about — often the honest answer is that team skills and existing contracts matter more.","Treat the output as list-price arithmetic, not a quote: negotiated discounts routinely move real prices 20–30%, and they move them differently per vendor. The assumptions are printed precisely so you can challenge them."),
deArticle("freshness-sla","Data Freshness SLA Calculator: is this table stale, and does it breach?","A stakeholder asks whether the dashboard data is fresh, and the honest answer needs two numbers: when the table last landed, and the SLA it is measured against. Paste both and get the verdict — current age, and breach or not.","Use it in incident triage and SLA reviews, and when setting SLAs in the first place: run it against a month of landing times before promising a number to the business.","An SLA a table breaches every Monday is not a data problem, it is a contract problem — either the pipeline gets faster or the SLA gets honest. The calculator’s job is to make that conversation numerical."),
deArticle("avro-schema","Avro Schema Generator: infer a record schema from a JSON sample","Writing an Avro schema by hand for a nested JSON payload is slow and error-prone in exactly the fields you test least. Paste a JSON sample and get the record schema inferred from it, ready for the schema registry.","Use it when onboarding a Kafka producer or documenting an event contract — anywhere a JSON example exists and an Avro schema is owed.","Inference reads the sample you give it, so give it your most complete example: an optional field that never appears in the sample will not appear in the schema. Merge two or three real payloads before inferring if the event has variants."),
deArticle("dbt-lineage","dbt Lineage Generator: a graph and build order from a list","You cannot fix a pipeline you cannot see. Paste model-and-upstream lines and get a readable lineage graph plus the order dbt would build in — the fastest way to answer what breaks if this model changes.","Use it when inheriting a project, planning a refactor, or writing the impact section of a change request. It works from a plain list, so it works even before you have the project running locally.","The build order doubles as a debugging tool: when a downstream model looks wrong, walk its ancestors in build order and check the first one whose output changed."),
deArticle("data-contract","Data Contract Generator: owner, SLA, schema and quality rules in YAML","A data contract is an agreement written down: who owns this table, how fresh it promises to be, what its schema is, and which quality rules guard it. The generator produces that YAML from a table definition so the agreement has a file, not just a meeting.","Use it when a table graduates from internal plumbing to something other teams depend on — that is the moment its promises should become explicit and reviewable.","A contract nobody checks is documentation. Pair the generated quality rules with the SodaCL or Data Quality SQL generators so the promises in the YAML are the same checks that actually run."),
deArticle("kafka-partitions","Kafka Partition Calculator: sizing partitions with real numbers","Partition count is Kafka’s one-way door: easy to raise later at some cost, painful to get wrong in either direction today. The calculator estimates partitions from your throughput and per-partition limits, so the sizing conversation happens with numbers on the table.","Use it when creating a topic that will carry real load, or when a consumer group falls behind and the question is whether partitions — or the consumers — are the bottleneck.","Partitions cap consumer parallelism: more partitions than consumers buys ordering headaches, not speed. Size for the throughput you can defend in a design review, not the peak you imagine at 3 AM."),
deArticle("snowflake-sizer","Snowflake Warehouse Sizer: a defensible starting size","Warehouse sizing advice usually arrives as folklore. The sizer gives a rough recommendation from data volume and concurrency — explicitly a starting point for a load test, not a promise — so the first experiment begins from a reasoned guess.","Use it when a new workload lands and someone has to pick a size before the first run, or when a warehouse has been Large since 2023 for reasons nobody remembers.","Right-size with evidence afterwards: two weeks of query history beats any sizing tool. If the sizer and the incumbent disagree, run the load test — the Cost Calculator article shows what each size costs while you experiment."),
deArticle("parquet-designer","Parquet & Partition Designer: fewer small files, faster scans","The small-files problem taxes every query a lakehouse table ever serves. The designer recommends partition columns and file-size targets from your table size and query pattern, so scans prune early and files land at a size engines like.","Use it when designing a new table layout, or when an existing table’s queries scan everything because the layout never matched the questions.","Partition on the filter column, not the calendar out of habit: a table queried by customer and month wants a different layout from one queried by day alone. File-size targets matter as much as the column choice — both are in the recommendation."),
deArticle("ge-generator","Great Expectations Snippets: expectations for a table in one paste","Great Expectations earns its keep when the first suite exists; writing it is the slow part. The generator emits the standard expectation set — row counts, nulls, uniqueness, value ranges — for a table, ready to run.","Use it when adopting GE on an existing warehouse, one table at a time, starting with the tables whose failures hurt most.","Expectations encode what you believe about the data today. Generate them, run them against a month of history, and expect surprises — that first failing run is the tool working, not failing."),
deArticle("incremental-gen","dbt Incremental Model Generator: unique_key and watermark done right","Full refreshes are how a model quietly becomes the most expensive line in the warehouse bill. The generator writes a proper incremental model — unique_key set, watermark filter in place — so only new and changed rows are processed.","Use it the moment a model’s table is big enough that a full refresh makes you wince, and before the first time it times out in production.","The watermark column is the contract: it must be a timestamp that changes when the row changes. If your source updates rows without touching any timestamp, incremental will silently miss them — know your source before you switch."),
deArticle("pii-classifier","PII Column Classifier: first-pass sensitivity tags from column names","You cannot mask what you have not found. The classifier reads column names — no data needed — and tags likely PII sensitivity, giving catalog and masking work a first pass in minutes instead of a spreadsheet week.","Use it when scoping a masking project, auditing a new source system, or building the first version of a data catalog’s sensitivity column.","Names lie in both directions: a column called notes can hold anything, and customer_ref may be an opaque ID. Treat the output as triage — the classifier ranks where a human should look first, it does not certify a column safe."),
deArticle("avro-jsonschema","Avro to JSON Schema Converter: where the two schema worlds meet","Kafka speaks Avro; APIs speak JSON Schema; the same event often has to exist in both. The converter maps an Avro record to JSON Schema and notes the reverse mapping, so the translation is explicit instead of hand-waved.","Use it when an event contract has to be published to an API team, or when validating that two systems’ views of the same payload actually agree.","Not every Avro construct survives the trip: logical types and unions with defaults need a decision, and the converter flags them rather than silently dropping them. Those flags are the valuable part — read them."),
deArticle("cost-per-query","Cost-per-Query Calculator: what one dashboard refresh really costs","Warehouse credits in, cost per query out: the number that turns the dashboard is slow complaint and the warehouse is expensive complaint into the same conversation. Multiply by refreshes per day and you have the line item nobody was tracking.","Use it when a BI tool’s auto-refresh is under suspicion, when a dbt model runs every fifteen minutes, or when finance asks what a dashboard costs and deserves a real answer.","A refresh every 15 minutes is 96 runs a day — per-query cost is small until it is multiplied by a schedule. Often the cheapest optimisation is refreshing at the speed the business actually reads."),
deArticle("dbt-tests","dbt Tests Generator: sensible starter tests from a column list","The dbt Schema YAML generator covers docs and basic tests; this one goes further on tests alone — unique and not_null on the primary key, not_null on foreign keys, accepted_values placeholders where a status column begs for them. Paste a column list, get a schema.yml with judgement applied.","Use it when a model matters enough to guard properly — marts, finance tables, anything with a stakeholder who will notice wrong numbers before you do.","The accepted_values placeholders are deliberate: the generator cannot know your status domain, and a test with the wrong domain is worse than a placeholder that makes you write the right one."),
deArticle("copy-into","Snowflake COPY INTO Generator: loads that prove what landed","A COPY INTO that loads without error and loads the wrong thing is worse than one that fails. The generator writes the statement with the right FILE_FORMAT for CSV, JSON or Parquet, an explicit ON_ERROR policy, and the VALIDATE and COPY_HISTORY queries that prove what actually loaded.","Use it when setting up a recurring file load, and when inheriting one — run the history queries on any load you did not write before trusting its table.","ON_ERROR is a policy decision, not a default: SKIP_FILE hides bad files, ABORT_STATEMENT hides nothing and breaks loudly. Pick per load, in writing, and check COPY_HISTORY after the first real run either way."),
deArticle("mermaid-erd","Mermaid ERD Generator: diagrams from table definitions","An ER diagram that lives in a wiki rots; one generated from table definitions can be regenerated whenever the schema changes. Paste table definitions and get a Mermaid erDiagram — relationships inferred from _id columns — ready for GitHub, Notion or dbt docs.","Use it when documenting a mart, onboarding a teammate, or preparing a design review where a picture settles arguments that paragraphs start.","Inference reads names, so it will occasionally draw a relationship that does not exist and miss one that does. Treat the output as a draft diagram: two minutes of editing beats two hours of drawing."),
deArticle("dq-sql-gen","Data Quality SQL Generator: a runnable check suite as one query","Not every warehouse has a DQ framework, but every warehouse can run SQL. The generator builds a check suite — not-null, uniqueness, non-negative amounts, freshness — as a single UNION ALL query that returns failure counts, so the whole suite runs anywhere SQL runs.","Use it when you need checks today on a platform without Soda or Great Expectations, or as the portable reference implementation your framework checks are compared against.","A failure count of zero is the only passing grade — wire the query into your scheduler and alert on any non-zero row. A check suite that runs only when someone remembers it is a report, not a guard."),
deArticle("kafka-lag","Kafka Consumer Lag Calculator: are your consumers keeping up?","Lag is the number that decides whether a streaming pipeline is healthy, and it is usually computed by eyeballing three offsets. Paste partition, current and end offsets and get per-partition and total lag, with the partitions breaching your threshold flagged.","Use it during consumer incidents — lag concentrated in one partition tells a different story from lag spread evenly — and when deciding whether a consumer group needs more parallelism or a faster handler.","Total lag hides the problem partition: one stuck partition can hold a tenth of your data hostage while the total looks fine. The per-partition view is the point of the tool."),
deArticle("partition-advisor","Table Partitioning Advisor: the review questions, answered","Before a warehouse table design is approved, a good reviewer asks the same questions: how big, how queried, how often filtered on what. The advisor asks them in order and turns the answers into partitioning and clustering advice.","Use it in design reviews and when a table that was small when designed has quietly become the biggest thing you own.","Partitioning and clustering are not free — they cost maintenance compute and can hurt small tables. The advisor’s most valuable output is sometimes do nothing, said with reasons."),
deArticle("cron-airflow","Cron to Airflow Schedule: presets and the two traps","A cron expression goes in; an Airflow schedule comes out — the preset if one exists, the expression if not. Simple, except for the two traps that bite everyone once: Airflow runs in UTC by default, and catchup can flood a fresh DAG with historical runs.","Use it when porting schedules from cron, crontab or a legacy scheduler into Airflow, and when reviewing a DAG whose run times surprise its owner.","If the business means 6 AM local, say so in the DAG with an explicit timezone rather than doing UTC arithmetic in your head twice a year at daylight-saving changes."),
deArticle("scd2-merge","SCD Type 2 MERGE Generator: dimension history without the hand-written merge","A slowly changing dimension load is the same shape every time — hash the tracked columns, expire what changed, insert the new version — and hand-writing it per dimension is how subtle bugs (a missed coalesce, a forgotten expire step) get into production. The generator emits both steps from the target, key, tracked columns and source.","Use it when a dimension starts needing history: customer tier, product category, account status — any attribute whose past values a report might ask about.","Run the expire and insert steps in one transaction, and hash with coalesce on every tracked column: NULL versus empty string is the classic false-change that doubles a dimension overnight."),
deArticle("star-schema","Star Schema Generator: dimensions and a fact, wired correctly","The star schema is simple to describe and tedious to type: every dimension gets a surrogate key, the fact references all of them, and the grain gets stated before anyone loads a row. The generator produces the DDL from the fact's measures and each dimension's attributes.","Use it at the start of a new mart, and when converting an operational schema into something a BI tool can survive.","Conformed dimensions — one shared dim_customer — beat per-mart copies every time. The generator's comment says it because it is the decision that decides whether two marts ever agree."),
deArticle("json-ddl","JSON → SQL DDL Generator: from API payload to warehouse table","Every API ingestion starts with the same chore: look at one payload, guess the types, write the CREATE TABLE, discover the guess was wrong. The generator infers a first DDL from a single JSON object — dates and timestamps recognised, nested objects flagged as variant, arrays typed from their first element.","Use it when landing a new API or file feed, as the first draft of the raw table — before the modelling argument starts.","Types from one sample row are a draft, not a contract: check money fields (decimal beats double), ids near bigint limits, and nulls, whose real type the sample cannot tell you."),
deArticle("snowflake-rbac","Snowflake RBAC Grants Generator: least privilege, generated","Snowflake access bugs are usually grant bugs: a role with everything because nobody wrote the boring least-privilege version. The generator emits the full set for a role — database and schema usage, table privileges on current and future tables, warehouse usage — from four inputs.","Use it when onboarding a new role or schema, and when an audit asks who can read what and the honest answer is a shrug.","Future grants are the line everyone forgets: without them, next month's new table is invisible to the role that needs it — or someone 'fixes' it with a broad grant that never gets cleaned up."),
deArticle("kafka-topic","Kafka Topic Config Generator: the topic decisions, made up front","Partitions, retention and replication are cheap to choose at creation and painful to change later — partitions effectively never shrink, and retention surprises become data-loss tickets. The generator produces the kafka-topics command plus the safe producer and consumer defaults alongside it.","Use it when creating any new topic, and when reviewing a topic whose settings nobody remembers choosing.","acks=all without min.insync.replicas=2 is a promise the cluster cannot keep; the generator prints them together so the pair is decided together."),
deArticle("spark-sizing","Spark Executor Sizing Calculator: the 5-core recipe, computed","Spark sizing advice is folklore until it is arithmetic: leave one core and a gigabyte per node for the OS, give each executor 5 cores, divide what remains. The calculator does that arithmetic for your nodes, cores and RAM and prints the spark-submit conf lines.","Use it when a job is slow and the cluster is blamed, and before any 'just add executors' change — the numbers usually say the shape, not the count, is wrong.","More cores per executor mostly buys garbage-collection pain: storage throughput peaks around five concurrent tasks. Treat the output as a ceiling on shared clusters, with dynamic allocation on."),
deArticle("backfill-planner","Backfill Planner: history loads as idempotent chunks","A backfill run as one giant job fails at hour nine and restarts from zero; run as date chunks, it fails in one chunk and resumes. The planner turns a start date, end date and chunk size into the chunk list plus the delete-then-insert pattern that makes each chunk safe to rerun.","Use it for historical loads, late-data repairs, and reprocessing after a logic fix — anywhere 'just rerun the whole thing' is the current plan.","Idempotency is the whole game: a chunk that deletes its own date range before inserting can be rerun any number of times, by anyone, without a cleanup ticket."),
deArticle("dbt-ci","dbt CI Pipeline Generator: slim CI for pull requests","Full dbt builds in CI are slow and expensive, so teams skip them — and merge broken models. Slim CI builds only what a PR changed, plus its children, against a deferred production manifest. The generator produces the GitHub Actions workflow with state selection wired in.","Use it when PR builds take long enough that people merge around them, and when a broken model reaches production that a two-minute build would have caught.","State selection is only as honest as the manifest it compares against: refresh the production manifest artifact on every merge to main, or slim CI quietly compares against a stale past."),
deArticle("docker-stack","Docker Compose Data Stack Generator: a local stack in one file","Trying a tool should not start with an afternoon of YAML. Pick the services — Kafka, Postgres, MinIO, Airflow, Spark, Jupyter — and the generator writes a docker-compose.yml with sane ports, volumes and healthchecks that actually comes up.","Use it for learning, demos, pipeline development against local stand-ins, and reproducing a bug without touching shared infrastructure.","A local stack is a sketch, not a staging environment: versions, resource limits and auth are deliberately simple. Note what you changed to make a demo work before you trust it as evidence."),
deArticle("iceberg-maint","Iceberg Maintenance Generator: the weekly routine, as CALL statements","Iceberg tables do not maintain themselves: small files accumulate, snapshots pile up, manifests bloat, and the table gets slower every week while looking identical. The generator emits the four-statement routine — rewrite data files, expire snapshots, rewrite manifests, remove orphans — for a table.","Use it as the weekly job for every production Iceberg table, and when a table's query times have crept up without any schema change to blame.","Run orphan-file cleanup last and only past the snapshot-expiry window: deleting files a retained snapshot still references is how a maintenance job becomes an incident."),
deArticle("fact-designer","Fact Table Designer: grain first, measures classified","Most fact-table mistakes are made before any SQL: an undeclared grain, and measures nobody classified. A balance summed over time, a percentage stored instead of its components — both pass review and corrupt dashboards for quarters. The designer takes the grain statement and each measure's additivity and returns the DDL with the classification written into it.","Use it in design review for any new fact, and when auditing an old one whose numbers never quite reconcile.","Non-additive measures are the trap: store the numerator and denominator, compute the ratio at query time. The percentage you store today is wrong for every grouping except the one you stored it at."),
deArticle("surrogate-key","Surrogate Key SQL Generator: hash keys that agree everywhere","Facts and dimensions agree on keys, or nothing joins. Deterministic hash keys — the same business key always hashing to the same surrogate — remove the lookup table from the load and make late-arriving dimensions a solvable problem. The generator writes the expression for Snowflake, BigQuery, Spark SQL and Postgres, plus the unknown-member row.","Use it when adopting hash keys in a dimensional model, and when two pipelines keep minting different keys for the same customer.","Coalesce and cast before you hash: NULL versus empty string, 42 versus '42' — unhandled, each pair becomes two dimension members for one business entity."),
deArticle("spark-partition","Spark Partition & Shuffle Planner: partitions are the work","Spark jobs fail at the extremes: thousands of tiny partitions drowning in task overhead, or a handful of giant ones with one straggler holding the stage. The planner turns data size, row size and a target partition size into a count, the rows per partition, and the repartition / coalesce calls that get you there.","Use it alongside the executor sizing calculator when a job is slow: sizing sets the workers, this sets the work — and the mismatch between them is usually the problem.","spark.sql.shuffle.partitions is a separate knob from file partitions, and the default 200 fits almost nobody: set it from the data, not from habit."),
deArticle("precommit-data","Pre-commit Config Generator: the same checks, locally and in CI","Checks that only run in CI are feedback at the slowest possible speed; checks that only run locally are optional. Pre-commit hooks run both — the generator assembles the config for a data project: SQLFluff for SQL, dbt-checkpoint for model descriptions and tests, and the standard hygiene hooks.","Use it when starting a data repo, and when a team's CI keeps failing on things a ten-second local hook would have caught.","Pin the hook revisions: an unpinned lint upgrade breaking every laptop on a Monday is how pre-commit gets uninstalled. Upgrade deliberately, in one PR."),
finArticle("emi","Loan EMI, explained: why tenure quietly decides what a loan costs","An EMI is engineered to look small. The number that actually describes a loan is the total interest, and it is decided less by the rate than by the tenure you pick — the same ₹10 lakh at 9% costs ₹1.45 lakh of interest over 3 years and ₹3.51 lakh over 7.","Use it before signing any loan — home, car or personal — and whenever a lender offers to 'reduce your EMI', which almost always means lengthening the tenure and raising the total interest.","Compare offers on total interest plus fees, never on EMI alone. And model one prepayment a year before you sign: on long loans it is worth more than a small rate negotiation."),
finArticle("income-tax","Income tax, old vs new regime: the Rs 12 lakh line that decides everything","Under the new regime a resident with taxable income up to Rs 12 lakh pays nil tax after the rebate, and a salary up to Rs 12.75 lakh is tax-free once the Rs 75,000 standard deduction is counted. The old regime only wins when your deductions are large enough to beat those wider slabs.","Use it at the start of the financial year to pick a regime, and again before filing, with your real deduction total in hand.","Run it twice: once with the deductions you can prove, once with the deductions you hope for. If the verdict flips between the two, your regime choice is not settled yet.",3,"Money"),
finArticle("rd-calc","RD maths: why the first deposit earns five years of interest and the last earns one","A recurring deposit is not a fixed deposit with monthly payments. Each deposit earns for a different length of time, so the interest is far less than rate times total deposited, and the formula has to track every deposit separately.","Use it before starting a post office RD, or when comparing an RD against saving the same total in a lump-sum FD.","The post office RD term is 5 years at 6.7%, compounded quarterly. Treat the maturity figure as fixed: the rate is notified quarterly, but your deposit's rate is the one in force when you start.",3,"Money"),
finArticle("scss-calc","SCSS, explained: Rs 30,750 a quarter on Rs 15 lakh, and what tax does to it","The Senior Citizen Savings Scheme pays 8.2%, the highest rate among the small savings schemes, and it pays it out every quarter instead of compounding it. On Rs 15 lakh that is Rs 30,750 every three months for five years, plus the deposit back at maturity.","Use it when planning retirement income: the quarterly payout is a budget line you can rely on, not a growth number to admire.","The interest is fully taxable, so the spendable quarterly figure is lower than Rs 30,750 for most retirees. Check the after-tax number before building a budget on it.",3,"Money"),
finArticle("mis-calc","Post Office MIS: a monthly pay cheque from a lump sum, at 7.4%","The Monthly Income Scheme turns a lump sum into a fixed monthly payout: Rs 9 lakh pays Rs 5,550 a month for five years, and the Rs 9 lakh comes back at maturity. It is income, not growth, and the rate is set by the government every quarter.","Use it for money that must produce regular income for five years without touching the principal.","The payout is taxable and is not reinvested, so the monthly figure is the whole return. If you do not need the income, a compounding scheme keeps more of the return working.",3,"Money"),
finArticle("nsc-calc","NSC, explained: Rs 10,000 becomes Rs 14,490 in five years, plus the 80C angle","The National Savings Certificate pays 7.7% compounded annually for a fixed five years. The rate is not the reason most people buy it: the investment qualifies under 80C, and the interest is deemed reinvested each year, so it qualifies too, except in the final year.","Use it when you need a 5-year tax-saving investment with a government guarantee and no market risk.","The interest is taxable even though you only receive it at maturity. Price NSC after tax against a 5-year FD before choosing on the rate alone.",3,"Money"),
finArticle("kvp-calc","KVP, explained: your money doubles in 115 months, which is 7.5% a year","Kisan Vikas Patra doubles your money in 115 months at 7.5%. The doubling sounds dramatic until you annualise it: it is 7.5% a year, the same as the rate, and the interest is fully taxable with no 80C benefit.","Use it for a large lump sum that exceeds other schemes' caps and that you can leave alone for the best part of a decade.","Compare it after tax against NSC: NSC's 80C benefit usually wins for anyone with taxable income, even though the headline rates are close.",3,"Money"),
finArticle("ssy-calc","Sukanya Samriddhi: Rs 1.5 lakh a year becomes Rs 71.8 lakh in 21 years","Sukanya Samriddhi pays 8.2%, the joint-highest small savings rate, and it is the only scheme where the deposit, the interest and the maturity are all tax-free. Deposits run 15 years; the balance then compounds untouched for six more years to maturity at 21.","Use it the year a girl child is born, or as soon after as possible: the 21-year clock starts at account opening, not at the first deposit.","Missing deposit years cannot be made up cheaply, and the last six years add nearly Rs 27 lakh on a full Rs 1.5 lakh yearly deposit. Start early and deposit every year.",3,"Money"),
finArticle("epf-calc","EPF maths: how a Rs 50,000 basic becomes a Rs 73.8 lakh corpus","EPF takes 15.67% of basic plus DA every month, your 12% plus the employer's 3.67% EPF share, and compounds it monthly at 8.25%. Over 20 years on a Rs 50,000 basic that builds about Rs 73.8 lakh from Rs 23.8 lakh contributed: interest does two-thirds of the work.","Use it to see what your EPF will actually be worth at retirement, and to check whether a voluntary top-up is worth more than the same money elsewhere.","The calculator holds your basic flat, so it is a floor if your pay rises. The employer's other 8.33% goes to EPS pension, not into this balance.",3,"Money"),
finArticle("nps-calc","NPS, explained: Rs 10,000 a month for 25 years, and the pension it buys","NPS compounds your monthly contribution at the return you assume, then splits the corpus at 60 into a lump sum and an annuity. At 10% for 25 years, Rs 10,000 a month builds about Rs 1.34 crore: a Rs 80.3 lakh tax-free lump sum and a pension of about Rs 26,758 a month.","Use it to set a monthly NPS contribution that produces the pension you actually want, working backwards from the monthly figure.","Only the first 60% of the corpus is tax-free as a lump sum, even though non-government subscribers may now take up to 80%. The annuity rate is set by the insurer at retirement, so the pension is an estimate.",3,"Money"),
finArticle("gratuity-calc","Gratuity, explained: 15 days' pay per year, and the Rs 20 lakh line","Gratuity is 15 days' wages for every year of service, worked out on last drawn basic plus DA over a 26-day month. Twenty years at Rs 80,000 basic is Rs 9,23,077, and for private-sector staff it is fully tax-free up to the Rs 20 lakh lifetime cap.","Use it when planning a retirement payout or checking what an employer owes on exit after five or more years.","The Rs 20 lakh cap is a lifetime limit across all employers, not per job. A second job's gratuity shares the same cap.",3,"Money"),
finArticle("hra-calc","HRA exemption: the least of three numbers, and why Bengaluru is not a metro","HRA exemption is the smallest of three figures: the HRA you receive, your rent less 10% of salary, and 50% of salary in a metro or 40% elsewhere. Bengaluru, Hyderabad, Pune and Gurugram are non-metro for HRA, at 40%, and treating them as metros is the classic over-claim.","Use it when comparing old and new regimes, since the exemption exists only under the old regime, and before quoting a rent figure to your employer.","Salary here means basic plus DA only. If your rent is low, the rent leg binds and no amount of HRA raises the exemption.",3,"Money"),
finArticle("leave-encashment","Leave encashment at retirement: four numbers, and the smallest one wins","Leave encashment at retirement is exempt up to the least of four figures: the amount received, Rs 25 lakh, ten months' average salary, and the cash value of the unused leave. With 240 days of leave and a Rs 1 lakh average salary, the whole Rs 8 lakh can be exempt.","Use it when retiring or resigning with a large leave balance, to know how much of the cheque is taxable before it arrives.","Encashment while still in service is fully taxable, and the Rs 25 lakh cap is a lifetime limit across all employers. Government employees are fully exempt with no cap.",3,"Money"),
finArticle("gold-price","Gold jewellery price: the board rate is only part of the bill","A 10 g 22K chain at ₹12,026 a gram is ₹1,20,260 of gold — but the bill is ₹1,36,255. Making charges and 3% GST add ₹15,995, and the making percentage is the only line you can negotiate.","Use it at the jeweller's counter, before you agree a price: enter the weight, the day's rate and the making percentage, and read the all-in total.","Making charges are quoted as a percent of the gold value, so a 'small' 20% is ₹24,000 on a 10 g piece. Negotiate the percentage, and always check today's rate first — it moves daily.",3,"Money"),
finArticle("lakh-crore","Lakh, crore, million, billion: the unit is the whole conversion","1.25 crore is ₹1,25,00,000, or 125 lakh, or 12.5 million. The digits never change — only the word after them does — and that word is where expensive mistakes are made.","Use it whenever a number arrives in a unit you do not think in: property prices in lakh, valuations in crore, global reports in million and billion.","1 crore is 100 lakh. 1 million is 10 lakh. 1 billion is 100 crore. When someone says '1.5' with no unit, stop and ask — lakh, crore and million differ by factors of 10 and 100.",3,"Money"),
finArticle("ev-charging","EV charging cost: the tariff decides the bill, not the car","Charging a 40 kWh battery from 20% to 80% costs about ₹187 at a home tariff of ₹7 a unit — and ₹480 at a public fast charger at ₹18 a unit. Same car, same charge, nearly three times the bill.","Use it before buying an EV, and before choosing where to charge: home charging is the whole economics of the car.","You pay for the units drawn from the wall, not the units stored: about 10% is lost as heat on AC charging. And compare cost per 100 km, not per charge — that is the number petrol cars are judged by.",3,"Money"),
finArticle("budget-503020","The 50/30/20 budget: three multiplications, and the month is planned","On ₹1,00,000 take-home pay, 50/30/20 means ₹50,000 for needs, ₹30,000 for wants and ₹20,000 for savings. The split is the whole budget — and the diagnosis when it does not fit.","Use it on salary day, when the month's money is still whole: split it before the month spends it.","Pay the 20% savings line first, on salary day. What is left at month-end is not savings. And if needs alone cross 60%, the fix is rent or income, not willpower.",3,"Money"),
finArticle("cc-payoff","Credit card payoff: the minimum payment is the slowest way out","₹50,000 at 36% APR clears in 13 months at ₹5,000 a month, costing ₹10,338 of interest. Pay ₹2,500 a month and the same balance takes 31 months and ₹27,497 of interest.","Use it the month a balance starts revolving: enter the balance, the APR on the statement, and the payment you can actually make.","A 36% APR grows the balance 3% every month. If the payment does not cover the month's interest, the balance never falls — raise the payment or move the debt to a cheaper loan.",3,"Money"),
finArticle("cash-counter","Cash denomination counter: count the till, trust the total","Two ₹500 notes, one ₹200, three ₹100s, two ₹50s, one ₹20 and five ₹10s is ₹1,670 across 14 pieces. Counting by denomination turns a pile of cash into a number you can reconcile.","Use it at a till count, when splitting cash, or when a wallet's contents need a quick total before a trip.","Count the ₹500 notes first: each one is ₹500, so a one-note error there is the biggest error in the total. And ₹2,000 notes are not counted here — they were withdrawn from circulation.",3,"Money"),
finArticle("lumpsum-calc","Lumpsum investing: the exponent is the whole story","₹1 lakh at 12% for 10 years becomes ₹3,10,585 — and the first five years add ₹76,234 while the next five add ₹1,34,351. Compounding is back-loaded, which is why staying invested matters more than picking the perfect year to enter.","Use it to translate any 'X% a year' claim into the final number you can judge — a deposit, a fund, a pitch.","A steady rate is a planning fiction: real returns wobble year to year. Use the output to compare options on equal footing, and compare against inflation before calling anything growth.",3,"Money"),
finArticle("swp-calc","SWP: how long a corpus lasts when you draw a fixed amount monthly","A ₹50 lakh corpus paying ₹40,000 a month at 8% still holds ₹37,80,360 after 10 years. Raise the withdrawal to ₹60,000 and only ₹1,21,439 is left — the same corpus, nearly gone, because the withdrawal exceeds what the corpus earns each month.","Use it when planning retirement income: fix the corpus and the years first, then read off the monthly amount that survives.","The safe line is roughly the monthly return: at 8%, ₹50 lakh earns about ₹33,000 a month. Withdraw more than that and the corpus shrinks every month, faster at the end.",3,"Money"),
finArticle("home-loan-eligibility","Home loan eligibility: your income sets the ceiling, FOIR sets the share","On ₹1,00,000 a month with no other EMIs, FOIR 50% allows a ₹50,000 EMI, which supports about ₹57,61,542 at 8.5% over 20 years. The eligibility is a ceiling, not a target — the total interest is ₹62,38,458, more than the loan itself.","Use it before house-hunting, so you shop in the price band a bank will actually fund.","Close a small loan before applying: ₹5,000 of existing EMI removes about ₹5.8 lakh of home-loan eligibility. And banks lend 75-90% of the property value — the down payment still comes from you.",3,"Money"),
finArticle("salary-hike","Salary hike: judge the offer on the new annual figure","A 10% hike on ₹1,00,000 a month is ₹10,000 more a month and ₹1,20,000 more a year — a new annual salary of ₹13,20,000. The percentage is the headline; the annual figure is the offer.","Use it the moment an offer or appraisal lands, before you answer: the new monthly and annual numbers are what you live on.","The gross rise is not the take-home rise: a hike that pushes taxable income past ₹12 lakh starts attracting tax under the new regime. And judge it against inflation — 10% against 6% inflation is a 4% real rise.",3,"Money"),
finArticle("take-home-salary","Take-home salary: the monthly credit is the number that matters","At ₹15 lakh gross, the new regime takes ₹97,500 of tax and leaves ₹1,16,875 a month. At ₹12.75 lakh gross, the rebate covers everything and the tax is zero. The difference between gross and take-home is the whole negotiation.","Use it on every offer letter: CTC includes EPF, gratuity and benefits you never see monthly, but this is the number that pays the rent.","The ₹12 lakh line has a safety net: just above it, marginal relief caps the tax at the amount above ₹12 lakh. And EPF and professional tax are not in this figure — your payslip take-home will be lower still.",3,"Money"),
finArticle("loan-compare","Loan comparison: the EMI hides the difference, the total shows it","₹10 lakh for 5 years at 9% costs ₹2,45,501 of interest; at 8.5% it costs ₹2,30,992. The EMIs differ by ₹241 a month — which is why lenders quote EMI, and why you should compare total interest instead.","Use it whenever two offers land on your desk: same amount, different rate or tenure, one verdict.","Add processing fees to the total before you sign: a cheaper rate with a big fee can still lose. And stretching the tenure to cut the EMI is the most expensive discount in lending.",3,"Money"),
finArticle("protein-intake","Protein: the 0.8 to 2.0 grams per kilo range, and why the spread matters","The RDA is 0.8 g per kilo, but that is a floor to avoid deficiency, not a target for someone who trains. A moderately active 70 kg person needs about 98 g a day, and spreading it over meals matters as much as the total - the body builds muscle best with 25 to 40 g per meal.","Use it when setting a daily protein target, checking whether a diet is short, or sizing a supplement habit against food first.","Protein is the most expensive macro, so do not buy powder before counting food: a week of honest tracking usually finds the 20 to 30 g gap for free.",3,"Health"),
finArticle("bp-checker","Blood pressure: why the bottom number decides the category as often as the top one","A reading of 120/80 looks borderline normal, but the AHA calls it Stage 1 - the diastolic 80 crosses the line, and the higher of the two numbers decides the category. Knowing the bands before a check-up turns a result into a fact instead of a surprise.","Use it after any blood pressure reading, home or clinic, to place it in the AHA bands and see the mean arterial and pulse pressure beside it.","One reading is noise: pressure moves 10 to 20 points through the day. Retake it seated, rested, with the right cuff size, and watch the trend over a week.",3,"Health"),
finArticle("steps-km","Steps to kilometres: your height sets the stride, and the stride sets the distance","Ten thousand steps is 7.10 km at 172 cm tall, but only 6.60 km at 160 cm and 7.60 km at 185 cm - the same step count covers different ground because stride length scales with height, about 0.413 times height.","Use it to turn a phone step count into a distance, or a distance goal into a step goal, before a walk or a challenge.","Compare days by steps, not kilometres: the conversion is an average, so the step count is the honest number and the distance is the translation.",3,"Health"),
finArticle("water-intake","Water: 35 ml per kilo, plus what exercise and heat take out","A 70 kg person needs about 2.45 litres before exercise, and a moderate workout adds half a litre on top - which is why a flat two-litre rule under-serves active people and over-serves small ones. The honest range is 30 to 40 ml per kilo, plus extras.","Use it to set a daily fluid target that fits your weight and your day, instead of borrowing someone else's number.","Food, tea and coffee all count toward fluid, and thirst plus urine colour beat any number. If a doctor has ever limited your fluids, their limit wins over this calculator.",3,"Health"),
finArticle("body-fat","Body fat by tape measure: the Navy method, and why it works in inches","The US Navy formula reads body fat from waist, neck, hip and height - but it is defined in inches, so a metric version must divide by 2.54 first. Skip that step and the answer comes out about 26 points too high. A man with an 85 cm waist and 38 cm neck at 172 cm reads 17.5 percent, in the fitness band.","Use it to track body fat over months with nothing but a tape measure, measuring the same spots the same way each time.","Measure twice and average: a 1 cm tape error moves the answer by about a point. The trend over months is the signal; any single reading is an estimate within 3 to 4 points.",3,"Health"),
finArticle("ideal-weight","Ideal weight: one formula, one range, and why the range is the better guide","Devine says a 172 cm man should weigh 67.7 kg, but the healthy BMI range for that height is 54.7 to 73.7 kg - a 19 kg band that admits build, muscle and age, which the single number ignores. Aim for the band, not the point.","Use it for a quick sanity check on a weight goal, or to see whether a target weight sits inside the healthy range for your height.","Devine was written for drug dosing, not for life goals. If your weight is outside the range but your waist, blood pressure and blood tests are fine, ask a clinician before chasing the number.",3,"Health"),
finArticle("heart-rate-zones","Heart rate zones: 220 minus age, and what each zone is for","At age 30 the max is 190 and Zone 2 - the aerobic base where most training time belongs - is 114 to 133 beats per minute. The formula is a population average with a 10 to 15 beat spread, so treat the edges as soft and back them up with the talk test.","Use it to set training zones for running, cycling or any cardio, and to check whether easy days are actually easy.","Most people train too hard on easy days and too easy on hard days. If you can talk in full sentences you are in Zone 2; if you can only manage short phrases you have drifted into Zone 4.",3,"Health"),
finArticle("calories-burned","Calories burned: the MET formula, and why the activity matters more than the time","Running burns 343 kcal in 30 minutes at 70 kg; brisk walking burns about 123 in the same time. The formula is MET times weight times hours, and the activity sets the MET - 3.5 for walking, 9.8 for running - so picking the activity is the whole decision.","Use it to compare activities honestly, to size a workout against a food choice, or to check whether a tracker number is plausible.","MET values are averages: hills, speed and fitness all move the real number. Use the output to compare options, not to balance a daily food budget to the calorie.",3,"Health"),
finArticle("mortgage-calc","Mortgage maths: when the interest costs more than the house loan","On a ₹40 lakh loan at 8.5% over 20 years, the interest is about ₹43.3 lakh — more than the amount borrowed. That is not a bank trick; it is what two decades of compounding against you looks like, and it is why down payment and tenure deserve more attention than the EMI.","Use it when comparing home-loan tenures or deciding how much down payment to stretch for. Run 15, 20 and 25 years side by side before you choose.","The monthly payment here is principal and interest only. Stamp duty, registration, interiors and maintenance are real costs of buying — budget them separately, not hopefully."),
finArticle("sip-calc","SIP maths: time does the heavy lifting, not the amount","₹10,000 a month at 12% for 10 years builds about ₹23.2 lakh from ₹12 lakh invested. Stretch it to 15 years and the same SIP reaches about ₹50 lakh — the extra five years add more than the first ten produced. Compounding is back-loaded, and the SIP calculator makes that visible.","Use it when setting or reviewing a mutual-fund SIP, and when someone asks whether starting small is 'worth it' — the honest answer is that starting early beats starting big.","The return is an illustration, not a promise: equity returns arrive unevenly, and the projection is pre-tax. A step-up SIP (raising the amount yearly) beats a flat one at the same starting amount."),
finArticle("compound-interest","Compound interest: the exponent is the whole story","₹1 lakh at 8% becomes ₹2,15,893 in 10 years — the interest out-earns the principal. Nothing about that required cleverness, only time: at a steady rate, each year multiplies rather than adds, and the Rule of 72 (72 ÷ rate) tells you the doubling time at a glance.","Use it to translate any 'X% per year' claim — a chit, a deposit, a pitch — into the final number a reader can actually judge.","Steady rates are a planning fiction; real returns wobble. Use the output to compare options on equal footing, and compare against inflation before calling anything 'growth'."),
finArticle("fd-calc","Fixed deposits: the effective yield is the honest rate","Two banks can both advertise 7% and pay different amounts, because compounding frequency changes the effective annual yield: quarterly compounding turns 7.00% nominal into 7.19% effective. The FD calculator shows both, which is the only fair way to compare offers.","Use it when comparing FD offers across banks, or deciding a term — and check the senior-citizen rate if it applies, typically +0.50%.","Interest is taxed at your slab and TDS applies past the yearly threshold; the maturity figure is pre-tax. Premature withdrawal usually costs about 1% of rate — ladder maturities if you may need the money."),
finArticle("ppf-calc","PPF: the boring account that quietly builds ₹40 lakh","Deposit the ₹1.5 lakh cap every year at 7.1% and 15 years later the account holds about ₹40.7 lakh — ₹22.5 lakh of deposits and ₹18.2 lakh of tax-free interest. PPF's real edge is EEE tax treatment plus a detail most people miss: deposit before 5 April, because interest counts the month's minimum balance after the 5th.","Use it when planning the debt side of a long-term portfolio, or deciding how much of the 80C limit PPF should absorb.","The rate is set by the government every quarter and has been 7.1% since April 2020 — a 15-year projection holds it steady, so treat the maturity as a plan, not a guarantee."),
finArticle("gst-calc","GST arithmetic: the ₹1,800 that is actually ₹1,525","If ₹10,000 includes 18% GST, the tax inside it is ₹1,525.42 — not ₹1,800. Removing GST is division (amount ÷ 1.18), never subtraction, and getting it backwards overstates the tax on every inclusive invoice you touch. The calculator answers both readings of any amount, with the CGST/SGST split.","Use it when raising invoices, checking a vendor's bill, or reconciling the input tax credit a buyer will claim on your invoice.","Intra-state sales split the tax as CGST + SGST; inter-state sales charge IGST. The total is identical — the ledgers and the filing are not."),
finArticle("margin-calc","Margin vs markup: the 5-point argument in every pricing meeting","Cost ₹800, price ₹1,000: the profit is ₹200, the margin is 20%, and the markup is 25% — one profit wearing two percentages. Teams that mix them up misprice products and then argue about a gap that does not exist. The calculator converts between all three views so everyone argues about the same number.","Use it when setting prices, checking a discount's real cost, or translating between a sales team's markup language and finance's margin language.","Discounts come out of margin at full force: a 20% discount on a 20%-margin product leaves exactly zero profit. Check before the sale season, not after."),
finArticle("breakeven","Break-even: the unit count every product decision needs","Fixed costs of ₹5 lakh, a ₹500 price and ₹300 variable cost break even at exactly 2,500 units — ₹12.5 lakh of revenue before the first rupee of profit. The break-even calculator turns 'we need to sell more' into a number you can plan against, and shows how price and variable cost move it.","Use it when pricing a product, approving a fixed hire, or testing whether a discount still leaves the product above water.","Run it per product, not per company: a blended break-even hides the product that never covers its share of the fixed costs."),
finArticle("roi-calc","ROI without a time period is just a number","35% sounds strong — until you ask over how long. Over 2 years it annualises to 16.19%; over 10 years, to 3.05%, which loses to inflation. The ROI calculator always shows both the headline and the annualised figure, because only the second one can be compared against anything.","Use it when evaluating a past investment honestly, or comparing two opportunities with different holding periods.","Include everything in 'invested' — fees, follow-on costs, your own additional deposits — or the ROI flatters the decision that produced it."),
finArticle("cagr","CAGR: a smoothed fiction, useful exactly once","CAGR answers one question well: at what steady yearly rate would this start have become this end? ₹1 lakh to ₹2.5 lakh in 5 years is 20.11% — a fair way to compare a 3-year run against a 5-year one. What it hides is the path: five flat years and one spectacular one produce the same CAGR as steady growth.","Use it to compare growth across different period lengths — revenue, portfolio, traffic — and always alongside the absolute numbers.","Check the endpoints before believing a quoted CAGR: a depressed start or a one-off spike at the end manufactures growth. Shift the window by a year and see whether the story survives."),
finArticle("percentage","Percentages: every error is a wrong-base error","250 is 25% of 1,000, but the change from 250 to 1,000 is +300% — measured against the starting value, as all changes are. Nearly every percentage mistake in reports, invoices and dashboards is a denominator mistake, and the three-formula calculator exists to make the right base the easy choice.","Use it for quick percentage questions, and as a checker when a spreadsheet's percentage column smells wrong.","Percentage points are not percent: 10% → 12% is +2 points and +20 percent. Reports that blur the two mislead everyone who reads them.") ,
{"slug": "suite-data-engineering-guide", "tool": "dbt-manifest-lineage", "cat": "Data Engineering", "title": "Data Engineering Suite: Snowflake, dbt and SodaCL workflows on your device", "excerpt": "Onboard a source, check lineage impact, cut Snowflake cost and ship DQ checks with the suite pipelines, templates and tools. Nothing is uploaded.", "mins": 6, "date": "13 Dec 2026", "body": "<p>The Data Engineering Suite groups the Stackpile jobs data engineers repeat weekly. Start at <a href=\"/page/suite-data-engineering\">the suite page</a>, pick a workflow, and keep manifests and usage exports on your device.</p><h2>Three workflows</h2><ol><li>Source onboarding: profile a CSV, generate SodaCL checks, Snowflake DDL and COPY, and a dbt source.</li><li>Safe change: dbt manifest or SQL to lineage and blast-radius impact before merge.</li><li>Cost control: ACCOUNT_USAGE export to idle and savings report.</li></ol><h2>Templates</h2><p>Download the source onboarding checklist and DQ starter from the suite page, then adapt names and thresholds to your warehouse.</p><h2>Limits, honestly</h2><ul><li>Static analysis only, no live warehouse connection.</li><li>Generated SQL and grants are drafts to review.</li><li>Verify Snowflake rates before budgeting.</li></ul><h2>Related</h2><ul><li><a href=\"/page/suite-data-engineering\">Data Engineering Suite</a></li><li><a href=\"/tool/snowflake-cost\">Snowflake Cost Calculator</a></li><li><a href=\"/blog/pipeline-dbt-manifest-lineage-impact-report\">dbt manifest impact guide</a></li><li><a href=\"/page/pipelines\">All 1-click pipelines</a></li></ul>"},
{"slug": "suite-gst-business-guide", "tool": "gst-filing", "cat": "Business & Finance", "title": "GST Business Suite: invoice to GSTR-1 summary without uploading your books", "excerpt": "GST invoicing, GSTR-1 summary checks, receipts, expenses and bank spend for Indian small businesses, with honest filing limits.", "mins": 6, "date": "13 Dec 2026", "body": "<p>The GST Business Suite is a monthly rhythm for Indian small businesses. Start at <a href=\"/page/suite-gst-business\">the suite page</a> and keep invoice sheets and bank statements on your device.</p><h2>Monthly rhythm</h2><ol><li>Bill with the GST invoice generator and keep the register template updated.</li><li>Summarise outward supplies into B2B, B2C and rate-wise totals with duplicate and GSTIN flags.</li><li>Close cash with receipts, expenses and bank-statement categorisation.</li></ol><h2>Limits, honestly</h2><ul><li>Not the GSTR-1 JSON upload file; verify and file on the portal.</li><li>Rates and place-of-supply rules change; confirm before invoicing.</li><li>Rule-based bank categories need review on large rows.</li></ul><h2>Related</h2><ul><li><a href=\"/page/suite-gst-business\">GST Business Suite</a></li><li><a href=\"/tool/gst-invoice\">GST Invoice Generator</a></li><li><a href=\"/blog/pipeline-gst-invoices-gstr1-summary-checklist\">GSTR-1 summary guide</a></li></ul>"},
{"slug": "suite-it-incident-guide", "tool": "har-analyser", "cat": "IT & Workplace", "title": "IT Incident Suite: HAR and logs to ticket and postmortem, secrets masked", "excerpt": "Turn production evidence into a vendor ticket, timeline and blameless postmortem on your device, then prevent the repeat with env, OpenAPI and SBOM checks.", "mins": 6, "date": "13 Dec 2026", "body": "<p>The IT Incident Suite starts from evidence. Open <a href=\"/page/suite-it-incident\">the suite page</a>, redact first, and share only reviewed output.</p><h2>Incident flow</h2><ol><li>HAR to redacted evidence and slowest APIs, drafted as a vendor ticket.</li><li>Logs to grouped errors, timeline, actions and postmortem.</li><li>Prevention checks: env diff, OpenAPI breaking changes, SBOM licence and pinning risk.</li></ol><h2>Limits, honestly</h2><ul><li>Pattern redaction can miss unusual token formats; eyeball before sharing.</li><li>SBOM flags licence and pinning risk, not vulnerabilities.</li><li>Root cause and owners need human confirmation.</li></ul><h2>Related</h2><ul><li><a href=\"/page/suite-it-incident\">IT Incident Suite</a></li><li><a href=\"/tool/log-triage-studio\">Log Triage Studio</a></li><li><a href=\"/blog/pipeline-it-har-redact-ticket\">HAR to ticket guide</a></li></ul>"},
{"slug": "suite-medical-coding-guide", "tool": "med-cm-lookup", "cat": "Medical Coding", "title": "Medical Coding Suite: lookup, denials and audit workflows on your device", "excerpt": "Work denials from the 835, validate ICD-10-CM/CPT/HCPCS codes, sample audits and rank underpayments with the suite pipelines — files never leave your device.", "mins": 4, "date": "23 Dec 2026", "body": "<p>The Medical Coding Suite groups 36 coding tools with 8 one-click pipelines. Start at <a href=\"/page/suite-medical-coding\">the suite page</a>, pick the workflow that matches the file in front of you, and keep the output as your worklist.</p><h2>Three workflows</h2><ol><li>Denials: 835 remittance to CARC Pareto to appeal checklist, or a denial CSV to a prioritised tracker.</li><li>Coding: look up and validate codes, maintain a personal codebook, diff lists at code-set update time.</li><li>Audit and recovery: stride-sample an audit export, score accuracy, rank underpaid lines and aging balances.</li></ol><h2>Limits, honestly</h2><ul><li>Reference and worklist aids only — confirm codes against current code sets, guidelines and payer policy.</li><li>Appeal deadlines are payer-specific and never assumed.</li><li>Nothing is uploaded, but downloads contain whatever your input contained.</li></ul><h2>Related</h2><ul><li><a href=\"/page/suite-medical-coding\">Medical Coding Suite</a></li><li><a href=\"/tool/med-835-reader\">835 Remittance Reader</a></li><li><a href=\"/medical-coding\">All Medical Coding tools</a></li></ul>"},
{"slug": "pipeline-med-835-denial-pareto", "tool": "med-835-reader", "cat": "Medical Coding", "title": "835 remittance to denial Pareto and appeal checklist", "excerpt": "Drop an X12 835 file and get claims, billed/paid totals, CARC adjustments ranked by dollars, and an appeal checklist — parsed on your device.", "mins": 4, "date": "23 Dec 2026", "body": "<p>Give the pipeline an .835, .edi or .txt remittance file from your clearinghouse or payer. It reads CLP claim segments and CAS adjustment segments in your browser; nothing is uploaded.</p><h2>What you get</h2><ul><li>A Pareto report: adjustment group-CARC combinations ranked by dollars, with counts.</li><li>The same ranking as CSV for your tracker.</li><li>An appeal checklist for the top groups.</li></ul><h2>Next steps</h2><p>Decode each CARC/RARC in the <a href=\"/tool/med-denial-decoder\">Denial Decoder</a>, verify the timely-filing deadline with the payer, and work the largest dollars first. Amounts come from your remit file only.</p><h2>Related</h2><ul><li><a href=\"/page/suite-medical-coding\">Medical Coding Suite</a></li><li><a href=\"/tool/med-denial-analyzer\">Denial Analyzer</a></li></ul>"},
{"slug": "pipeline-med-codelist-clean-validate", "tool": "med-validator", "cat": "Medical Coding", "title": "Clean a code list and shape-check ICD-10-CM, CPT and HCPCS codes", "excerpt": "Dedupe and normalise a code list, classify each code by shape, and flag unknowns — then confirm validity in the validator.", "mins": 4, "date": "23 Dec 2026", "body": "<p>Give the pipeline a CSV or TXT code list, one code per line or comma-separated. It uppercases, dedupes and classifies every token as ICD-10-CM, CPT, HCPCS Level II or modifier shape.</p><h2>What you get</h2><ul><li>Cleaned codes CSV with a shape column.</li><li>A report listing duplicates removed and unknown-shape tokens to check.</li></ul><h2>Limits, honestly</h2><p>Shape is not validity: a well-shaped code can be truncated, deleted or wrong for the encounter. Confirm each code in the <a href=\"/tool/med-validator\">ICD-10 Validator</a>, <a href=\"/tool/med-cpt\">CPT lookup</a> or <a href=\"/tool/med-hcpcs-lookup\">HCPCS lookup</a> before use.</p><h2>Related</h2><ul><li><a href=\"/page/suite-medical-coding\">Medical Coding Suite</a></li><li><a href=\"/tool/med-code-list-cleaner\">Code List Cleaner</a></li></ul>"},
{"slug": "pipeline-med-denial-worklist-appeal", "tool": "med-denial-analyzer", "cat": "Medical Coding", "title": "Denial worklist CSV to CARC groups and appeal tracker", "excerpt": "Group a denial export by CARC with counts and dollars at risk, then download a prioritised appeal tracker.", "mins": 4, "date": "23 Dec 2026", "body": "<p>Export denials from your billing system as CSV with a CARC or reason column; denied amount, claim and payer columns make the ranking sharper. The file is processed on your device.</p><h2>What you get</h2><ul><li>A summary of CARC groups by count and dollars.</li><li>An appeal tracker CSV ordered by dollars at risk, with a next-step column.</li></ul><h2>Next steps</h2><p>Decode the top CARCs in the <a href=\"/tool/med-denial-decoder\">Denial Decoder</a> and check each payer timely-filing deadline yourself — deadlines are never assumed by the pipeline.</p><h2>Related</h2><ul><li><a href=\"/page/suite-medical-coding\">Medical Coding Suite</a></li><li><a href=\"/tool/med-appeal-deadlines\">Appeal Deadlines</a></li></ul>"},
{"slug": "pipeline-med-charge-underpayment", "tool": "med-underpayment-check", "cat": "Medical Coding", "title": "Charges CSV to underpayment variance report", "excerpt": "Compare billed, allowed and paid per line from your own export and rank short-paid lines for follow-up.", "mins": 4, "date": "23 Dec 2026", "body": "<p>Give the pipeline a charges CSV with billed, allowed (or expected) and paid columns. Variance is paid versus allowed when an allowed column exists, otherwise paid versus billed — the report states its basis.</p><h2>What you get</h2><ul><li>Short-paid lines as CSV, largest variance first.</li><li>A report with totals and the largest variances.</li></ul><h2>Limits, honestly</h2><p>A variance is a prompt to check contract terms, bundling and modifier rules, not proof of underpayment. Verify before disputing.</p><h2>Related</h2><ul><li><a href=\"/page/suite-medical-coding\">Medical Coding Suite</a></li><li><a href=\"/tool/med-underpayment-check\">Underpayment Check</a></li></ul>"},
{"slug": "pipeline-med-encounter-query-pack", "tool": "med-note-reader", "cat": "Medical Coding", "title": "Encounter note to code extraction and physician query pack", "excerpt": "Extract code-shaped tokens and labelled sections from an encounter note and draft non-leading query templates for the gaps.", "mins": 4, "date": "23 Dec 2026", "body": "<p>Give the pipeline an encounter note as .txt or .md. It lists the sections it can find (chief complaint, HPI, exam, assessment, plan and similar), extracts ICD/CPT/HCPCS-shaped tokens, and flags unspecified wording.</p><h2>What you get</h2><ul><li>A draft query pack in Markdown.</li><li>Extracted codes as CSV with shapes.</li></ul><h2>Limits, honestly</h2><p>Queries must be non-leading and grounded in the record; review every draft before sending. The pipeline never assigns a code. For deeper note reading use the <a href=\"/tool/med-note-reader\">Note Reader</a> and <a href=\"/tool/med-query-templates\">Query Templates</a>.</p><h2>Related</h2><ul><li><a href=\"/page/suite-medical-coding\">Medical Coding Suite</a></li></ul>"},
{"slug": "pipeline-med-audit-sample-score", "tool": "med-audit-sampler", "cat": "Medical Coding", "title": "Coding audit CSV to deterministic sample and accuracy score", "excerpt": "Draw a reproducible every-Nth sample of up to 30 rows from an audit export and score accuracy when a result column exists.", "mins": 4, "date": "23 Dec 2026", "body": "<p>Give the pipeline an audit export CSV, one encounter per row. It draws a deterministic stride sample (every Nth row, up to 30) so the same file always yields the same sample, and computes accuracy when a correct/result column is present.</p><h2>What you get</h2><ul><li>The sampled rows as CSV for chart review.</li><li>A score sheet with sample method and accuracy.</li></ul><h2>Limits, honestly</h2><p>A stride sample is a practical starting point, not a statistical audit design. For targeted sampling see the <a href=\"/tool/med-audit-sampler\">Audit Sampler</a>.</p><h2>Related</h2><ul><li><a href=\"/page/suite-medical-coding\">Medical Coding Suite</a></li><li><a href=\"/tool/med-productivity\">Coder Productivity</a></li></ul>"},
{"slug": "pipeline-med-codeset-diff-clean", "tool": "med-codeset-diff", "cat": "Medical Coding", "title": "Old and new code lists to code-set diff and cleaned list", "excerpt": "Compare two code lists across a code-set update: added, removed and unchanged codes, plus the cleaned new list.", "mins": 4, "date": "23 Dec 2026", "body": "<p>Pick the old code list first, then the new one — CSV or TXT, one code per line or comma-separated. Order matters and is reviewed before the run.</p><h2>What you get</h2><ul><li>A diff report: added, removed and unchanged codes.</li><li>The cleaned new list as CSV with shape and change columns.</li></ul><h2>Next steps</h2><p>Removed codes are the risk list: check charge masters, favourites and templates, then update <a href=\"/tool/med-my-codebook\">My Codebook</a>. Confirm new codes in the <a href=\"/tool/med-validator\">validator</a> before first use.</p><h2>Related</h2><ul><li><a href=\"/page/suite-medical-coding\">Medical Coding Suite</a></li><li><a href=\"/tool/med-codeset-diff\">Code-Set Diff</a></li></ul>"},
{"slug": "pipeline-med-rev-worklist-aging", "tool": "med-rev-worklist", "cat": "Medical Coding", "title": "Revenue worklist CSV to aging buckets and priorities", "excerpt": "Bucket a revenue-cycle worklist by age, total it by status and owner, and download it oldest-and-largest first.", "mins": 4, "date": "23 Dec 2026", "body": "<p>Give the pipeline a worklist CSV with a balance or amount column; age in days, status and owner columns unlock the full summary. Everything is computed on your device from your file.</p><h2>What you get</h2><ul><li>Aging buckets (0-30, 31-60, 61-90, 91+) in dollars.</li><li>Totals by status and owner.</li><li>The worklist reordered oldest first, then largest balance.</li></ul><h2>Next steps</h2><p>Pair the oldest bucket with the <a href=\"/tool/med-denial-analyzer\">Denial Analyzer</a> and <a href=\"/tool/med-ri-kpis\">Revenue Integrity KPIs</a> to decide where follow-up pays first.</p><h2>Related</h2><ul><li><a href=\"/page/suite-medical-coding\">Medical Coding Suite</a></li><li><a href=\"/tool/med-rev-worklist\">Revenue Worklist</a></li></ul>"}
];
var SITE_ORIGIN="https://stackpile.dev";
var _ARTICLE_INDEX=null;
function autoToolArticle(t){
  var a={slug:t.id,tool:t.id,cat:t.cat||"Utilities",title:t.name+": how to use it",
    excerpt:artExcerpt(t,artDocs(t)),mins:artEstimateMins(t,0),date:"9 Dec 2026",auto:1};
  return artLazyBody(a,t,{});
}
var _INTENT_LOADED=false;
function ensureIntentArticles(){
  if(_INTENT_LOADED)return;_INTENT_LOADED=true;
  try{var x=new XMLHttpRequest();x.open("GET",location.origin+"/assets/js/articles-intent.js"+(window.__SPV?"?v="+window.__SPV:""),false);x.send(null);
  if(x.status>=200&&x.status<300)(0,eval)(x.responseText);}catch(e){}
}
function articleIndex(){
  ensureIntentArticles();
  enrichHelperArticles();
  if(_ARTICLE_INDEX)return _ARTICLE_INDEX;
  var ix={};
  ARTICLES.forEach(function(a){ix[a.slug]=a;});
  if(typeof TOOLS!=="undefined")TOOLS.forEach(function(t){if(!ix[t.id])ix[t.id]=autoToolArticle(t);});
  /* Only cache once TOOL_DOCS has loaded (docs/*.js load after this file);
     an index built before then would freeze fallback bodies for the session. */
  if(typeof window!=="undefined"&&window.DOCS_MINI&&Object.keys(window.DOCS_MINI).length)_ARTICLE_INDEX=ix;
  return ix;
}
function artDecodeEntities(s){
  return String(s||"")
    .replace(/&#x([0-9a-fA-F]+);/g,function(m,h){return String.fromCharCode(parseInt(h,16));})
    .replace(/&#(\d+);/g,function(m,d){return String.fromCharCode(parseInt(d,10));})
    .replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&nbsp;/g," ")
    .replace(/&rsquo;/g,"\u2019").replace(/&lsquo;/g,"\u2018")
    .replace(/&rdquo;/g,"\u201d").replace(/&ldquo;/g,"\u201c")
    .replace(/&mdash;/g,"\u2014").replace(/&ndash;/g,"\u2013")
    .replace(/&hellip;/g,"\u2026").replace(/&lt;/g,"<").replace(/&gt;/g,">")
    .replace(/&amp;/g,"&");
}
function artNormalizeExcerpt(a){
  if(!a||a._exNorm)return a;
  a._exNorm=1;
  var ex=artDecodeEntities(a.excerpt||"").replace(/\s+/g," ").trim();
  /* Authored hard-sliced fragments (35-char / title-sliced excerpts in
     app-part-20) end mid-word with no terminal punctuation: rebuild
     from the body lead at a word boundary, mirroring route-meta. */
  if(ex.length<90&&!/[.!?\u2026]["'\u201d)]?$/.test(ex)){
    try{
      var txt=artDecodeEntities(String(a.body||"").replace(/<[^>]*>/g," ")).replace(/\s+/g," ").trim();
      if(txt.length>ex.length)ex=artTrunc(txt,155);
    }catch(e){}
  }
  a.excerpt=ex;
  return a;
}
function getAllArticles(){
  ensureIntentArticles();
  enrichHelperArticles();
  var manual={};ARTICLES.forEach(function(a){manual[a.slug]=1;});
  var out=ARTICLES.slice();
  if(typeof TOOLS!=="undefined"){
    var ix=articleIndex(),auto=[];
    TOOLS.forEach(function(t){if(manual[t.id])return;auto.push(ix[t.id]);});
    auto.sort(function(a,b){return String(a.title).localeCompare(String(b.title));});
    out=out.concat(auto);
  }
  out.forEach(artNormalizeExcerpt);
  return out;
}
function ensureHeadMeta(attr,key,val){
  var sel="meta["+attr+'="'+key+'"]',el=document.querySelector(sel);
  if(!el){el=document.createElement("meta");el.setAttribute(attr,key);document.head.appendChild(el);}
  el.setAttribute("content",val);
}
/* SEO title/description formulas — mirror of seoToolTitle/seoDesc in
   scripts/generate-route-meta.js (edge meta). Keep the two in step so
   client-side navigation never downgrades the served title/desc. */
function seoToolTitle(name){
  var intent=name+" Online Free \u2014 Stackpile";
  if(intent.length<=60)return intent;
  var brand=name+" \u2014 Stackpile";
  return brand.length<=60?brand:name;
}
function seoClause(seed,cat,byok){
  if(byok)return " Free to use with your own API key \u2014 content goes direct to your provider.";
  var byCat={
    "PDF":[" Free online PDF tool \u2014 files stay on your device, no uploads or account."," Free in your browser \u2014 your PDF never leaves this device."],
    "Images":[" Free online image tool \u2014 edit on-device, nothing uploaded."," Free in your browser \u2014 images stay on your device, no account."],
    "Office":[" Free online \u2014 documents open and convert on-device, no upload."," Free in your browser \u2014 files stay local, no account needed."],
    "Money":[" Free Indian money calculator \u2014 rates stamped, answers on-device."," Free online calculator with the rates and maths shown."],
    "Medical Coding":[" Free coding reference \u2014 runs on-device, no account, no PHI uploaded."," Free in your browser \u2014 reference only, nothing you type is uploaded."]
  };
  var generic=[" Free online in your browser \u2014 no uploads, no account."," Free and on-device: nothing you enter leaves this tab."," Try it free online \u2014 runs locally, no sign-up needed."," Free browser tool, private by design \u2014 no account, no upload."];
  var pool=byCat[cat]||generic,h=0,key=String(seed||"");
  for(var i=0;i<key.length;i++)h=(h*31+key.charCodeAt(i))>>>0;
  return pool[h%pool.length];
}
function seoDesc(raw,seed,cat,byok,forceClause){
  var d=String(raw||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
  if(!d)return d;
  if(d.length>155){
    var cut=d.slice(0,156),end=Math.max(cut.lastIndexOf(". "),cut.lastIndexOf("! "),cut.lastIndexOf("? "));
    d=end>=55?cut.slice(0,end+1):artTrunc(d,155);
  }
  if(forceClause&&!/free/i.test(d)){
    var clause=seoClause(seed,cat,byok),room=155-clause.length;
    if(d.length>room){
      var c2=d.slice(0,room+1),e2=Math.max(c2.lastIndexOf(". "),c2.lastIndexOf("! "),c2.lastIndexOf("? "));
      d=e2>=55?c2.slice(0,e2+1):artTrunc(d,room);
    }
    return artTrunc(d+clause,155);
  }
  if(d.length<122&&d.slice(-1)!=="\u2026"){
    var cl=seoClause(seed,cat,byok),already=/free|no upload|on-device|in your browser|nothing .*uploaded/i.test(d);
    if(!already&&d.length+cl.length<=155)d+=cl;
    else if(d.length<80&&!already){var sh=byok?" Free with your own key.":" Free, on-device, no upload.";if(d.length+sh.length<=155)d+=sh;}
  }
  return artTrunc(d,155);
}
function updateSiteMeta(){
  var title="Stackpile: 1,000+ Free On-Device Tools & 1-Click Pipelines";
  var desc="One free workspace for work and life — PDF, Office, images, AI, data & SQL, business, career, money, study, health and design. 1,000+ tools and 60 one-click pipelines run on your device: no uploads, no account. Except BYOK AI tools you connect with your own key. Installable; works offline after first visit.";
  var url=SITE_ORIGIN+"/";
  if(document.body.classList.contains("focus")&&activeTool){
    title=seoToolTitle(typeof tName==="function"?tName(activeTool):activeTool.name);
    desc=seoDesc(activeTool.desc||"",activeTool.id,activeTool.cat,activeTool.byok===true||/p2p|webrtc|share-file|file-share/.test(activeTool.id),title.indexOf("Online Free")<0);
    url=SITE_ORIGIN+"/tool/"+activeTool.id;
  }else if(document.body.classList.contains("pagev")&&typeof CURPAGE!=="undefined"&&CURPAGE&&CURPAGE.article){
    var ar=articleBySlug(CURPAGE.article);
    if(ar){var bt=(ar.auto&&(ar.title+" — Stackpile").length>60)?ar.title.replace(/: how to use it$/,": guide"):ar.title;title=(bt+" — Stackpile").length<=60?bt+" — Stackpile":bt;var ex=ar.excerpt||"";if(ex.length<80&&ar.body)ex=String(ar.body).replace(/<[^>]*>/g," ");desc=seoDesc(ex,ar.slug,ar.cat,false,title.length>60);url=SITE_ORIGIN+"/blog/"+ar.slug;}
  }else if(document.body.classList.contains("blogv")){title="Tool Guides & How-Tos — Stackpile";desc="Step-by-step guides, tips, limits and FAQs for every Stackpile tool — PDF, data, AI, business, money and more, all free on-device.";url=SITE_ORIGIN+"/blog";}
  else if(document.body.classList.contains("catv")&&typeof CATVIEW!=="undefined"&&CATVIEW.cat){var ci=CATVIEW.cat+" Tools Online Free — Stackpile";title=ci.length<=60?ci:CATVIEW.cat+" tools — Stackpile";var cn=(typeof TOOLS!=="undefined")?TOOLS.filter(function(x){return x.cat===CATVIEW.cat;}).length:0;var ch=cn+" free "+CATVIEW.cat.toLowerCase()+" tools online, all on-device — no uploads, no account. ";desc=ch+artTrunc((typeof CATPURPOSE!=="undefined"&&CATPURPOSE[CATVIEW.cat])||("Browse "+CATVIEW.cat+" tools on Stackpile."),155-ch.length);url=SITE_ORIGIN+"/"+catSlug(CATVIEW.cat);}
  else if(document.body.classList.contains("pagev")&&typeof CURPAGE!=="undefined"&&CURPAGE&&CURPAGE.key){url=SITE_ORIGIN+"/page/"+CURPAGE.key;if(typeof PAGES!=="undefined"&&PAGES[CURPAGE.key]){title=PAGES[CURPAGE.key].title+" | Stackpile";if(PAGES[CURPAGE.key].desc)desc=PAGES[CURPAGE.key].desc;}}
  if(typeof currentRoute==="function"){
    var canon=(currentRoute()||"/").split("?")[0]||"/";
    if(canon.charAt(0)!=="/")canon="/"+canon;
    url=SITE_ORIGIN+canon;
  }
  /* Localized endpoints (/de/..., /es/...). The edge already shipped this
     route's translated title, description and self-canonical; overwriting
     them with English (and canonical /blog on /es/blog) told rendering
     crawlers every locale page was a duplicate of the English one. On the
     landing route restore the edge head as-is; on later SPA routes keep
     canonical/og:url on the locale endpoint, except the noindex utility
     routes, which the edge canonicalises to English. */
  var spLoc=(typeof spActiveLocale==="function")?spActiveLocale():"";
  if(spLoc&&typeof spLocaleUrl==="function"){
    var em=window.__SP_EDGE_META;
    if(em&&em.lang===spLoc&&em.path===location.pathname){
      if(em.title)title=em.title;
      if(em.desc)desc=em.desc;
      if(em.canonical)url=em.canonical;
    }else{
      var rel=url.indexOf(SITE_ORIGIN)===0?(url.slice(SITE_ORIGIN.length)||"/"):"/";
      if(!/^\/(recent|favorites|search|settings)(\/|$)/.test(rel))url=SITE_ORIGIN+spLocaleUrl(rel);
    }
  }
  document.title=title;
  ensureHeadMeta("name","description",desc);
  ensureHeadMeta("property","og:title",title);
  ensureHeadMeta("property","og:description",desc);
  ensureHeadMeta("property","og:url",url);
  var link=document.querySelector('link[rel="canonical"]');
  if(!link){link=document.createElement("link");link.setAttribute("rel","canonical");document.head.appendChild(link);}
  link.setAttribute("href",url);
  ensureHeadMeta("name","twitter:url",url);
  ensureHeadMeta("name","twitter:title",title);
  ensureHeadMeta("name","twitter:description",desc);
  ensureHeadMeta("property","og:image",SITE_ORIGIN+"/assets/img/og-image.png");
  ensureHeadMeta("name","twitter:image",SITE_ORIGIN+"/assets/img/og-image.png");
}
function openWorkbenchCat(cat){openCategory(cat);}
$("favBtn").addEventListener("click",function(){
  if(!activeTool)return;
  var i=favorites.indexOf(activeTool.id);
  if(i>=0)favorites.splice(i,1);else favorites.push(activeTool.id);
  saveFavorites();syncFavBtn();renderFavs();
});
var CATPURPOSE={"IT & Workplace":"Day-to-day IT heroes - HAR and log triage, incidents, PRs, meetings, cloud cost, security and career tools. On-device, secrets masked.","Civil & Construction":"Estimation, steel, plot and site calculators for civil engineers - quantities and costs at your own rates, IS references stated, preliminary only.","VLSI Design":"Timing, power, synthesis, verification and physical-design calculators for chip engineers - worked steps, assumptions stated, first-pass estimates not sign-off.","Data & Formats":"Convert, clean, profile and inspect JSON, CSV, YAML and friends.","Data Engineering":"Generators and calculators for dbt, Airflow, SodaCL, PySpark, Kafka, Snowflake and the rest of the modern stack — pipelines only, nothing generic.","SQL & Databases":"Format, validate, convert and build SQL — plus the connection strings to run it against a real database.","Developer":"Everyday developer utilities — encode, decode, generate, test, schedule.","Text":"Count, clean, convert and compare text.","Images":"Compress, convert, resize and edit images in the browser.","Media":"Audio and video tools that never upload your files.","Files":"Inspect, convert and wrangle files of every kind.","PDF":"Merge, split, protect and transform PDFs — all on-device.","Security":"Hashes, passwords, tokens and encryption helpers.","Design":"Colours, gradients and CSS generators.","Social & Marketing":"Sizes, captions and assets for social posts.","Business & Finance":"Invoices, receipts and the money maths behind them — loans, interest, tax and returns.","Utilities":"Small tools that save small minutes, every day.","Medical Coding":"Made for my wife, a medical coder, and for coders and revenue integrity teams everywhere: ICD-10-CM, ICD-10-PCS and HCPCS reference, denial and remittance tools, audits and a personal code book. Official CMS/CDC data, version-stamped on every result, no patient data, ever.","AI Tools":"Open models running on-device — nothing you type leaves the tab.","Agent Skills":"Workflow skills for AI coding agents — the data-engineering pack (spec, plan, build, validate, backfill, ship) with its platform presets, personas and starter packs, browsable and bundleable here.","Money":"Indian money maths \u2014 tax, savings schemes, loans and everyday budgets, with the rates stamped on every answer.","Health":"Everyday health numbers \u2014 protein, water, heart-rate zones and more. Reference ranges only, never a diagnosis.","Students":"Practice and converters for students \u2014 tables, mental maths, speed-distance-time and Roman numerals.","Productivity":"Small tools that keep the day moving \u2014 timers, alarms, lists and counters.","Office":"Word, Excel and PowerPoint in the browser \u2014 open, edit and convert Office documents without uploading them.","Computer Science":"Operating systems, networks, databases, compilers and algorithms — simulators and solvers with every step shown, for CSE students and interview prep.","Electrical Engineering":"Circuits, AC power, motors, transformers, cable sizing and earthing — worked calculations with assumptions stated and safety disclaimers."};
/* Featured revamp: deck/rail category order by everyday impact — PDF and
   Images lead (scan/merge/compress are the highest-frequency jobs), then
   Office, AI and the data bench; niche/paused categories last. */
var CATORDER=["PDF","Images","Office","AI Tools","Data & Formats","Data Engineering","SQL & Databases","Developer","Business & Finance","Money","Files","Text","Utilities","Security","Design","Social & Marketing","Media","Productivity","Agent Skills","Students","Health","Medical Coding","Civil & Construction","Computer Science","Electrical Engineering","VLSI Design"];
function catSlug(c){return String(c).toLowerCase().replace(/[^a-z0-9]+/g,"-");}
function shortDesc(t){return esc(tDesc(t));}
var deckOpen=null;
function wireDeckLinks(wrap){
  Array.prototype.forEach.call(wrap.querySelectorAll("[data-goto]"),function(b){
    if(b.hasAttribute("data-wired"))return;b.setAttribute("data-wired","1");
    b.addEventListener("click",function(e){if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||(e.button&&e.button!==0))return;e.preventDefault();gotoTool(b.getAttribute("data-goto"));});
  });
  Array.prototype.forEach.call(wrap.querySelectorAll("[data-cat-all]"),function(b){
    if(b.hasAttribute("data-wired"))return;b.setAttribute("data-wired","1");
    b.addEventListener("click",function(e){if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||(e.button&&e.button!==0))return;e.preventDefault();openCategory(b.getAttribute("data-cat-all"));});
  });
}
function renderPileDeck(){
  var wrap=$("pileDeck");if(!wrap)return;
  wrap.innerHTML=toolCats().map(function(c,i){
    var cat=c[0],tools=TOOLS.filter(function(t){return t.cat===cat;});
    if(cat==="PDF"&&typeof sp5PdfOrder==="function")tools=sp5PdfOrder(tools);
    var open=(deckOpen===cat);
    var h='<div class="deck-card'+(open?" open":"")+'" style="z-index:'+(i+1)+'">';
    h+='<button type="button" class="deck-head" data-deck-toggle="'+esc(cat)+'" aria-expanded="'+(open?"true":"false")+'">'+spCatIcon(cat,'cat-ico')+'<span class="deck-name">'+esc(tCat(cat))+(cat==="Medical Coding"?'<span class="deck-love" title="Made with love for my wife, a medical coder">\u2665 for my wife</span>':'')+'</span><span class="deck-count">'+esc(tStr("toolsCount").replace("{n}",c[1]))+'</span><span class="deck-chev" aria-hidden="true">'+(open?"\u25be Fan in":"\u25b8 Fan out")+'</span></button>';
    h+='<div class="deck-fan"><div class="deck-fan-clip"><div class="deck-fan-in">';
    h+='<p class="cat-purpose">'+esc(tCatPurpose(cat))+'</p>';
    h+='<div class="deck-tools">'+tools.map(function(t){var th=(typeof spLocaleUrl==="function")?spLocaleUrl("/tool/"+t.id):"/tool/"+t.id;return '<a class="deck-tool" style="text-decoration:none" href="'+th+'" data-open-tool="'+t.id+'">'+spToolIcon(t,'cat-ico')+'<span>'+esc(tName(t))+'</span></a>';}).join("")+'</div>';
    h+='<a class="act2 cat-all" style="text-decoration:none" href="'+artCatHref(cat)+'" data-nav-cat="'+esc(cat)+'">'+esc(tStr("allToolsN").replace("{n}",c[1]))+'</a>';
    h+='</div></div></div></div>';
    return h;
  }).join("");
  Array.prototype.forEach.call(wrap.querySelectorAll("[data-deck-toggle]"),function(b){
    b.addEventListener("click",function(){
      var cat=b.getAttribute("data-deck-toggle");
      deckOpen=(deckOpen===cat)?null:cat;
      renderPileDeck();
      if(deckOpen){
        var card=wrap.querySelector(".deck-card.open");
        if(card)setTimeout(function(){card.scrollIntoView({behavior:"smooth",block:"nearest",inline:"nearest"});},70);
      }
    });
  });
  wireDeckLinks(wrap);
  if(window.StackpileHome&&StackpileHome.afterDeck)StackpileHome.afterDeck();
}
function renderChrome(){
  /* quick actions */
  /* Featured revamp (12 Dec): quick actions ranked by everyday-job
     frequency — scan/merge/compress/split/convert first, the all-in-one
     Workflow Builder prominent, then image, GST, AI chat, QR; the data
     bench keeps two slots (JSON/SQL) instead of leading. */
  /* Quick actions: top-notch curated pool, DAILY seeded rotation
     (same all day, changes tomorrow — never random per load, so muscle
     memory survives). Favourites are pinned first and never rotated out.
     Anchors (scan/merge/compress/workflow) always show; the rest of the
     14 slots rotate through the pool by date seed. */
  var quickPool=["scan-pdf","pdf-merge","pdf-compress","pdf-split","pdf-word","jpg-pdf","workflow-builder","image-compress","img-bgremove","gst-invoice","ai-chatpdf-key","qr-code","json-format","sql-format","resume-builder","csv-studio","json-studio","sql-playground","parquet-viewer","dbt-lineage","snowflake-cost","data-mask","p2p-share","pdf-studio","photo-editor","ocr","pdf-tables","csv-sql"];
  var quickAnchors=["scan-pdf","pdf-merge","pdf-compress","workflow-builder"];
  var _qd=new Date(),_qseed=(_qd.getFullYear()*372+(_qd.getMonth()+1)*31+_qd.getDate())>>>0;
  function _qrnd(){_qseed=(_qseed*1664525+1013904223)>>>0;return _qseed/4294967296;}
  var _qrest=quickPool.filter(function(id){return quickAnchors.indexOf(id)<0;});
  for(var _qi=_qrest.length-1;_qi>0;_qi--){var _qj=Math.floor(_qrnd()*(_qi+1));var _qt=_qrest[_qi];_qrest[_qi]=_qrest[_qj];_qrest[_qj]=_qt;}
  var quickIds=[];
  (typeof favorites!=="undefined"?favorites:[]).slice(0,4).forEach(function(id){if(quickIds.indexOf(id)<0)quickIds.push(id);});
  quickAnchors.concat(_qrest).forEach(function(id){if(quickIds.length<14&&quickIds.indexOf(id)<0)quickIds.push(id);});
  $("quickGrid").innerHTML=quickIds.map(function(id){var t=toolById(id);if(!t)return "";
    var th=(typeof spLocaleUrl==="function")?spLocaleUrl("/tool/"+t.id):"/tool/"+t.id;
    return '<a class="quick" style="text-decoration:none" href="'+th+'" data-open-tool="'+t.id+'">'+spToolIcon(t,'cat-ico')+'<b>'+esc(tName(t))+'</b></a>';}).join("");
  /* Studios: THE canonical studio list — the home grid, its count and
     window.STACKPILE_STUDIOS all read this one array, so the number of
     studios can never drift between surfaces. (STUDIO_FOCUS_TOOLS in
     app-part-10 is a different thing: the focus-layout tool set.)
     Each card names its category and opens /tool/<id>. */
  var studioIds=window.STACKPILE_STUDIOS=[
    ["pdf-studio","Combine PDFs and images, drag pages to reorder, annotate any page, sign, watermark, and download one finished PDF."],
    ["photo-editor","14 live adjustment sliders, one-tap filters, crop and straighten, text, shapes and layers, frames — and a full-resolution export."],
    ["csv-studio","Open a CSV and filter, sort, profile every column, clean it, chart it and export — the grid stays fast on big files."],
    ["json-studio","Validate with the exact error line and column, walk the tree, query with JSONPath, generate a schema, convert anywhere."],
    ["screenshot-studio","Dress a screenshot with backdrops, device frames, 3D tilt and privacy marks, then export a product-shot image."],
    ["er-diagrammer","Paste DBML, SQL or Prisma and get the drawn ER diagram, the data dictionary, five-dialect DDL and the migration diff."],
    ["sql-lineage","Table and column lineage from your SQL or dbt project — execution order, what-if impact and the PII trace."],
    ["sql-playground","Drop CSV or JSON files in and run real SQL over them — joins, windows, aggregations — on a real SQLite engine."],
    ["parquet-viewer","Open Parquet, Avro or Feather files and see the schema, the column profile, real rows and DDL for ten targets."],
    ["python-playground","A real CPython interpreter in the tab — standard library, captured console, AST view and pip installs."],
    ["agent-skills-explorer","The data-engineering agent-skills pack: browse 73 workflow skills and 14 presets, and assemble an install bundle for your agent."]
  ];
  var scEl=$("studioCount");if(scEl)scEl.textContent=studioIds.length+" studios";
  var sg=$("studioGrid");
  if(sg)sg.innerHTML=studioIds.map(function(pair){var t=toolById(pair[0]);if(!t)return "";
    var th=(typeof spLocaleUrl==="function")?spLocaleUrl("/tool/"+t.id):"/tool/"+t.id;
    return '<a class="studio-card" style="text-decoration:none" href="'+esc(th)+'" data-open-tool="'+t.id+'"><span class="sc-top">'+spToolIcon(t,'cat-ico')+'<span><b>'+esc(tName(t))+'</b><br><span class="sc-cat">'+esc(t.cat)+'</span></span></span><p>'+esc(pair[1])+'</p><span class="sc-open">Open the studio →</span></a>';}).join("");
  /* DE Studio highlight: same copy as the baked #deStudioHome section in
     index.html (keep in sync). Re-rendered here because the edge empties
     the baked section on non-home routes, so tool -> home SPA navigation
     would otherwise land on an empty section. */
  var deHome=$("deStudioHome");
  if(deHome){
    var deHref=function(p){return (typeof spLocaleUrl==="function")?spLocaleUrl(p):p;};
    var deCard=function(href,attr,title,cat,desc,open){
      return '<a class="studio-card" style="text-decoration:none" href="'+esc(href)+'" '+attr+'><span class="sc-top">'+spCatIcon('Data Engineering','cat-ico')+'<span><b>'+esc(title)+'</b><br><span class="sc-cat">'+esc(cat)+'</span></span></span><p>'+esc(desc)+'</p><span class="sc-open">'+esc(open)+'</span></a>';
    };
    deHome.innerHTML=
      '<div class="sec-head"><h2>DE Studio</h2><span class="rule"></span><span class="all">Prompt to code, click pipelines, audit and migrate \u2014 on your device</span></div>'+
      '<div class="studio-grid">'+
      deCard(deHref("/tool/dbt-model"),'data-open-tool="dbt-model"',"Prompt to code","DE Studio","Describe a pipeline in plain English and get a dbt model, schema.yml tests, Soda checks, an Airflow DAG, Snowflake SQL and PySpark \u2014 assumptions and TODOs listed, whole dbt project as a zip.","Open DE Studio \u2192")+
      deCard(deHref("/page/pipelines"),'data-nav-page="pipelines"',"15 click pipelines","DE Studio","Table onboarding, new dbt model, migration, incident checks, warehouse cost review and 10 more end-to-end chains \u2014 paste DDL, SQL or plain English, edit every step, run all.","See the 15 chains \u2192")+
      deCard(deHref("/tool/dbt-manifest-lineage"),'data-open-tool="dbt-manifest-lineage"',"Audit & migrate","DE Studio","Paste a dbt project or manifest.json for a scored audit with fix previews, or migrate stored-procedure SQL to a dbt model with reconciliation checks.","Audit a dbt project \u2192")+
      deCard(deHref("/page/suite-data-engineering"),'data-nav-page="suite-data-engineering"',"49 scenarios \u00b7 43 examples","Data Engineering","Worked business scenarios and try-it examples across 105 data-engineering tools, curated in the Data Engineering Suite with templates and guides.","Open the suite \u2192")+
      deCard("/skills",'',"60 DE agent skills","Data Engineering","Free production-depth skills for Snowflake, dbt, Airflow, SQL, Spark and Kafka \u2014 copy a SKILL.md into Muse or install from GitHub.","Browse the skills \u2192")+
      '</div>';
  }
  /* most used: ranked Top 20 by real on-device use — renderMostUsed */
  renderMostUsed();
  /* Category navigation lives in the rail (#headCats) and the Pile Deck;
     the old home category strip was removed (Batch 8) — it rendered empty. */
  var headCats=$("headCats");
  if(headCats)headCats.innerHTML=toolCats().map(function(c){return '<a class="hnav" style="text-decoration:none" href="'+artCatHref(c[0])+'" data-nav-cat="'+esc(c[0])+'">'+spCatIcon(c[0],'cat-ico')+'<span>'+esc(tCat(c[0]))+'</span><span class="cnt">'+c[1]+'</span></a>';}).join("");
  /* Batch 27: the Pile Deck — stacked category cards that fan out into
     their tools. It replaces the browse grid and the per-category
     sample sections; the deck wires its own tool/category links
     (marked data-wired), so the document-wide wiring below skips them. */
  renderPileDeck();
  Array.prototype.forEach.call(document.querySelectorAll("[data-cat-all]"),function(b){
    if(b.hasAttribute("data-wired"))return;
    b.addEventListener("click",function(e){if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||(e.button&&e.button!==0))return;e.preventDefault();openCategory(b.getAttribute("data-cat-all"));});
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-goto]"),function(b){
    if(b.hasAttribute("data-wired"))return;
    b.addEventListener("click",function(e){if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||(e.button&&e.button!==0))return;e.preventDefault();gotoTool(b.getAttribute("data-goto"));});
  });
  if(typeof spLocaleizeAnchors==="function"){
    spLocaleizeAnchors($("quickGrid"));
    spLocaleizeAnchors($("studioGrid"));
    spLocaleizeAnchors($("pileDeck"));
    spLocaleizeAnchors($("headCats"));
  }
}
$("topSearch").addEventListener("input",function(){
  var v=$("topSearch").value;dirState.q=v;renderDir();
  toolQuery=v;renderToolList();
  /* Batch 32: typing in the header search moves you to the Search
     (workbench) view from ANY view, so the results are always what
     you see — except inside the Directory, where the same box keeps
     filtering the directory you are standing in, and while a tool is
     open, where the list updates behind the tool. */
  var cl=document.body.classList;
  if(v&&!cl.contains("wb")&&!cl.contains("focus")&&!cl.contains("dirv")){
    /* Entering Search by typing is a real navigation: snapshot the view
       left behind and commit /search?q=... as a history entry, so
       swipe-back returns to that view instead of leaving the site. */
    pushNav();closeSettings();closeLibrary();clearViews();cl.add("wb");
    var _wt2=document.querySelector("#wbHead .sec-title");if(_wt2)_wt2.textContent="Search";
    if(typeof syncNav==="function")syncNav();
  }else if(cl.contains("wb")){
    /* Further keystrokes only refine the query: update the current
       /search entry in place (debounced — replaceState is rate-limited
       on iOS Safari), never one history entry per character. */
    clearTimeout(window.__spSearchRouteT);
    window.__spSearchRouteT=setTimeout(function(){if(typeof syncRoute==="function")syncRoute();},400);
  }
});
/* ================= FLOATING COMMAND PALETTE (Ctrl+K) ================= */
(function(){
  var CMD_SYNONYMS=[
    [["shrink pdf","compress pdf","reduce pdf","smaller pdf","pdf size"],["pdf-compress","pdf-studio"]],
    [["redact","blackout","censor text","remove text from pdf"],["pdf-secure-redact","pdf-redact","pdf-studio"]],
    [["blur","censor","hide","pixelate","mosaic"],["image-redaction-studio","image-blur","pdf-studio"]],
    [["word","docx","doc","ms word"],["pdf-word","word-pdf","docx-text"]],
    [["cut audio","trim audio","audio edit","clip audio","waveform","mp3","wav"],["audio-studio","audio-trim","audio-normalize","audio-pitch"]],
    [["bill","invoice","receipt","billing","quote"],["invoice-gen","receipt-gen","proforma-invoice"]],
    [["merge pdf","combine pdf","join pdf"],["pdf-merge","pdf-studio"]],
    [["split pdf","extract pages","delete pdf page"],["pdf-split","pdf-studio"]],
    [["sign pdf","signature"],["pdf-sign","pdf-studio"]],
    [["annotate pdf","edit pdf","fill pdf"],["pdf-editor","pdf-annotator","pdf-formfill","pdf-studio"]],
    [["shrink image","compress image","optimize image","smaller photo","webp"],["image-compress","image-resize","image-convert"]],
    [["mockup","screenshot","frame","beautify","product shot"],["screenshot-studio","device-mockup-studio"]],
    [["crop","crop image","trim image","cut image"],["img-crop","image-cropsquare","photo-editor"]],
    [["filter","photo","retouch","adjust","polaroid"],["photo-editor"]],
    [["remove background","background remover","background"],["ai-bgremove","img-bgremove"]],
    [["favicon"],["favicon-set","favicon-svg"]],
    [["spreadsheet","table","csv","excel","columns"],["csv-studio"]],
    [["format json","pretty json","jsonpath","json tree"],["json-studio","json-format"]],
    [["video","gif","clip","trim video","compress video"],["video-studio","video-gif","video-compress","video-trim"]],
    [["sql","query","database","duckdb","erd","schema"],["sql-playground","er-diagrammer"]],
    [["draw","sketch","whiteboard","diagram"],["whiteboard","er-diagrammer"]],
    [["password","passphrase","secret"],["password"]]
  ];
  var backdrop=$("cmdBackdrop"),inp=$("cmdInput"),body=$("cmdBody"),cntEl=$("cmdCount");
  var items=[],selIdx=0,CMD_WHY={};
  function whyChips(id){
    var w=CMD_WHY[id];
    if(!w||!w.length)return "";
    return '<span class="ci-why">'+w.map(function(x){return esc('"'+x.q+'" = '+x.word);}).join(" | ")+'</span>';
  }
  function quickActions(){
    var isDark=document.documentElement.getAttribute("data-theme")==="dark";
    return [
      {kind:"act",id:"act-theme",name:isDark?"Switch to Light (Cream) Theme":"Switch to Dark Theme",desc:"Toggle appearance immediately",cat:"Action",run:function(){
        var next=document.documentElement.getAttribute("data-theme")==="dark"?"cream":"dark";
        SETTINGS.theme=next;
        if(next==="dark")document.documentElement.setAttribute("data-theme","dark");
        else document.documentElement.removeAttribute("data-theme");
        if(typeof syncThemeSeg==="function")syncThemeSeg();
        if(typeof toast==="function")toast("Theme: "+(next==="dark"?"Dark":"Cream"));
      }},
      {kind:"act",id:"act-home",name:"Go Home",desc:"Return to the Stackpile home dashboard",cat:"Action",run:function(){goHome();}},
      {kind:"act",id:"act-cats",name:"Browse all categories",desc:"Open the category list with tool counts",cat:"Action",run:function(){openCategories();}},
      {kind:"act",id:"act-recent",name:"Recent tools",desc:"Tools you opened lately on this device",cat:"Action",run:function(){openLibrary("recent");}},
      {kind:"act",id:"act-fav",name:"Favorites",desc:"Tools you pinned to Your tools",cat:"Action",run:function(){openLibrary("fav");}},
      {kind:"act",id:"act-blog",name:"Open the blog",desc:"Guides and notes",cat:"Action",run:function(){openBlog();}},
      {kind:"act",id:"act-skills",name:"Data Engineering Skills",desc:"60 DE agent skills for Snowflake, dbt, Airflow — copy or install a skill",cat:"Action",run:function(){window.location.href="/skills";}},
      {kind:"act",id:"act-settings",name:"Settings",desc:"Theme, language, AI model downloads, local data",cat:"Action",run:function(){openSettings();}},
      {kind:"act",id:"act-pdf",name:"Open PDF Studio",desc:"Organize, annotate, fill forms & securely redact PDFs",cat:"Studio",run:function(){gotoTool("pdf-studio");}},
      {kind:"act",id:"act-photo",name:"Open Photo Editor",desc:"Adjust, filter, crop, keystone & frame photos",cat:"Studio",run:function(){gotoTool("photo-editor");}}
    ];
  }
  function fuzzyScore(q,text){
    if(!q||!text)return 0;
    var tl=text.toLowerCase();
    if(tl===q)return 100;
    if(tl.indexOf(q)===0)return 75;
    if(tl.indexOf(" "+q)>=0||tl.indexOf("-"+q)>=0)return 60;
    if(tl.indexOf(q)>=0)return 40;
    var qi=0,gaps=0,last=-1;
    for(var i=0;i<tl.length&&qi<q.length;i++){
      if(tl[i]===q[qi]){if(last>=0)gaps+=(i-last-1);last=i;qi++;}
    }
    if(qi===q.length)return Math.max(8,28-Math.min(20,Math.floor(gaps/2)));
    return 0;
  }
  function searchTools(raw){
    var q=(raw||"").trim().toLowerCase();
    var synBoost={};
    if(q){
      CMD_SYNONYMS.forEach(function(pair){
        var matched=pair[0].some(function(k){
          if(q===k)return true;
          if(q.length<3)return false;
          if(k.indexOf(q)===0||q.indexOf(k)===0)return true;
          return typeof fieldHasQuery==="function"&&(fieldHasQuery(k,q,true)||fieldHasQuery(q,k,true));
        });
        if(matched)pair[1].forEach(function(tid,idx){synBoost[tid]=Math.max(synBoost[tid]||0,140-idx*12);});
      });
    }
    var tokens=q?q.split(/\s+/).filter(Boolean):[];
    var scored=[];
    CMD_WHY={};
    if(q&&window.SmartSearch){
      /* Smart engine first; the hand-written groups above still add a boost. */
      var smart=window.SmartSearch.search(q,40),seen={};
      smart.forEach(function(r){
        seen[r.tool.id]=1;
        CMD_WHY[r.tool.id]=r.why;
        scored.push({tool:r.tool,score:r.score+(synBoost[r.tool.id]||0)});
      });
      Object.keys(synBoost).forEach(function(id){
        if(seen[id])return;
        var st=toolById(id);
        if(st)scored.push({tool:st,score:synBoost[id]});
      });
      scored.sort(function(a,b){return b.score-a.score||a.tool.name.localeCompare(b.tool.name);});
      return scored.slice(0,18).map(function(x){return x.tool;});
    }
    TOOLS.forEach(function(t){
      var s=synBoost[t.id]||0;
      if(!q){
        if(typeof STUDIO_FOCUS_TOOLS!=="undefined"&&STUDIO_FOCUS_TOOLS[t.id])s+=40;
        if(recentIds.indexOf(t.id)>=0)s+=30;
        scored.push({tool:t,score:s});
        return;
      }
      var nameL=(t.name||"").toLowerCase(),idL=(t.id||"").toLowerCase(),catL=(t.cat||"").toLowerCase(),descL=(t.desc||"").toLowerCase();
      s+=fuzzyScore(q,idL)*1.2+fuzzyScore(q,nameL)*1.1+fuzzyScore(q,catL)*0.5;
      if(typeof fieldHasQuery==="function"?fieldHasQuery(descL,q,true):descL.indexOf(q)>=0)s+=22;
      if(tokens.length>1){
        var allHit=true,tokSum=0;
        tokens.forEach(function(tk){
          var ts=Math.max(fuzzyScore(tk,nameL),fuzzyScore(tk,idL),descL.indexOf(tk)>=0?20:0,catL.indexOf(tk)>=0?15:0);
          if(ts<=0)allHit=false; else tokSum+=ts;
        });
        if(allHit)s+=tokSum*0.85+35;
      }
      if(s>0)scored.push({tool:t,score:s});
    });
    scored.sort(function(a,b){return b.score-a.score||a.tool.name.localeCompare(b.tool.name);});
    return scored.slice(0,q?18:10).map(function(x){return x.tool;});
  }
  function renderPalette(){
    if(!body)return;
    var q=inp?inp.value.trim():"";
    items=[];selIdx=0;
    var html=[];
    if(!q&&recentIds.length){
      var recHtml=recentIds.slice(0,6).map(function(id){
        var t=toolById(id);if(!t)return "";
        return '<button type="button" class="cmd-chip" data-cmd-tool="'+esc(t.id)+'">'+esc(t.name)+'</button>';
      }).filter(Boolean).join("");
      if(recHtml)html.push('<div class="cmd-sec">Recent tools</div><div class="cmd-chips">'+recHtml+'</div>');
    }
    if(!q&&typeof toolCats==="function"){
      var catChips=toolCats().slice(0,12).map(function(c){return '<button type="button" class="cmd-chip" data-cmd-cat="'+esc(c[0])+'">'+esc(typeof tCat==="function"?tCat(c[0]):c[0])+' <i>'+c[1]+'</i></button>';}).join("");
      if(catChips)html.push('<div class="cmd-sec">Categories</div><div class="cmd-chips">'+catChips+'</div>');
    }
    var acts=quickActions().filter(function(a){
      if(!q)return true;
      var ql=q.toLowerCase();
      return a.name.toLowerCase().indexOf(ql)>=0||a.desc.toLowerCase().indexOf(ql)>=0||("dark light theme home").indexOf(ql)>=0;
    }).filter(function(a,i){
      /* With no query keep the list short; the nav actions appear once you type. */
      return q||i<4||a.cat==="Studio";
    });
    var tools=searchTools(q);
    if(tools.length){
      html.push('<div class="cmd-sec">'+(q?'Matching tools':'Featured studios &amp; tools')+'</div>');
      tools.forEach(function(t){
        var idx=items.length;
        items.push({kind:"tool",id:t.id,run:function(){gotoTool(t.id);}});
        html.push('<button type="button" class="cmd-item'+(idx===0?' sel':'')+'" data-cmd-idx="'+idx+'">'
          +''+spToolIcon(t,'ticon')+''
           +'<span class="ci-main"><b>'+esc(t.name)+'</b>'+((typeof sp5DeferredBadge==="function")?sp5DeferredBadge(t):"")+'<span>'+esc((t.desc||"").slice(0,95))+'</span>'+whyChips(t.id)+'</span>' 
          +'<span class="ci-cat">'+esc(t.cat)+'</span></button>');
      });
    }
    if(acts.length){
      html.push('<div class="cmd-sec">Quick actions</div>');
      acts.forEach(function(a){
        var idx=items.length;
        items.push(a);
        html.push('<button type="button" class="cmd-item'+(idx===0?' sel':'')+'" data-cmd-idx="'+idx+'">'
          +'<span class="ticon si c-utilities" aria-hidden="true" data-no-translate><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-bolt" width="24" height="24"/></svg></span>'
          +'<span class="ci-main"><b>'+esc(a.name)+'</b><span>'+esc(a.desc)+'</span></span>'
          +'<span class="ci-cat">'+esc(a.cat)+'</span></button>');
      });
    }
    if(!items.length){
      html.push('<div style="padding:24px;text-align:center;color:var(--ink-2)">No tools matched “'+esc(q)+'”. Try describing the job (“shrink a pdf”, “blur a face”, “csv to json”) or one file type.<br><a href="mailto:?subject='+encodeURIComponent("Stackpile tool request: "+q)+'" style="font-weight:800;color:var(--teal)">Request this tool</a></div>');
    }
    body.innerHTML=html.join("");
    if(cntEl)cntEl.textContent=TOOLS.length+" tools indexed";
    Array.prototype.forEach.call(body.querySelectorAll("[data-cmd-tool]"),function(b){
      b.addEventListener("click",function(){var id=b.getAttribute("data-cmd-tool");closeCmdPalette();gotoTool(id);});
    });
    Array.prototype.forEach.call(body.querySelectorAll("[data-cmd-cat]"),function(b){
      b.addEventListener("click",function(){var c=b.getAttribute("data-cmd-cat");closeCmdPalette();if(typeof openCategory==="function")openCategory(c);if(typeof syncNav==="function")syncNav();});
    });
    Array.prototype.forEach.call(body.querySelectorAll("[data-cmd-idx]"),function(b){
      var idx=parseInt(b.getAttribute("data-cmd-idx"),10);
      b.addEventListener("mouseenter",function(){setSel(idx);});
      b.addEventListener("click",function(){execItem(idx);});
    });
  }
  function setSel(idx){
    if(!items.length)return;
    selIdx=(idx+items.length)%items.length;
    Array.prototype.forEach.call(body.querySelectorAll("[data-cmd-idx]"),function(el){
      var on=parseInt(el.getAttribute("data-cmd-idx"),10)===selIdx;
      el.classList.toggle("sel",on);
      if(on&&el.scrollIntoView)el.scrollIntoView({block:"nearest"});
    });
  }
  function execItem(idx){
    var it=items[idx!==undefined?idx:selIdx];
    if(!it)return;
    closeCmdPalette();
    try{it.run();}catch(e){}
  }
  function openCmdPalette(prefill){
    if(!backdrop)return;
    backdrop.hidden=false;
    if(inp){
      inp.value=typeof prefill==="string"?prefill:"";
      renderPalette();
      setTimeout(function(){inp.focus();inp.select();},15);
    }
  }
  function closeCmdPalette(){
    if(!backdrop)return;
    backdrop.hidden=true;
  }
  window.openCmdPalette=openCmdPalette;
  window.closeCmdPalette=closeCmdPalette;
  if(inp){
    inp.addEventListener("input",renderPalette);
    inp.addEventListener("keydown",function(e){
      if(e.key==="ArrowDown"){e.preventDefault();setSel(selIdx+1);}
      else if(e.key==="ArrowUp"){e.preventDefault();setSel(selIdx-1);}
      else if(e.key==="Enter"){e.preventDefault();execItem();}
      else if(e.key==="Escape"){e.preventDefault();closeCmdPalette();}
    });
  }
  if(backdrop){
    backdrop.addEventListener("click",function(e){if(e.target===backdrop)closeCmdPalette();});
  }
  var kbdBtn=$("cmdKbd");
  if(kbdBtn){
    kbdBtn.addEventListener("click",function(e){e.preventDefault();e.stopPropagation();openCmdPalette("");});
    kbdBtn.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();openCmdPalette("");}});
  }
  document.addEventListener("keydown",function(e){
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){
      e.preventDefault();
      if(backdrop&&!backdrop.hidden)closeCmdPalette();
      else openCmdPalette("");
    }else if(e.key==="Escape"&&backdrop&&!backdrop.hidden){
      e.preventDefault();closeCmdPalette();
    }
  });
})();
/* Delegated: page bodies (e.g. /page/pipelines "Want your own chain?")
   are injected after load, so direct binding missed their links while
   the shell-extras nav guard preventDefault-ed the native navigation. */
document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("[data-goto-tool]");
  if(b)gotoTool(b.getAttribute("data-goto-tool"));
});
document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("[data-compress]");
  if(!b)return;
  window.COMPRESS_KB=parseInt(b.getAttribute("data-compress"),10)||100;
  if(typeof selectTool==="function")selectTool("image-compress");
});
$("chooseFileBtn").addEventListener("click",function(){gotoTool("image-compress");setTimeout(function(){var f=$("imgFile");if(f)f.click();},350);});
$("pasteBtn").addEventListener("click",function(){
  gotoTool("json-format");
  if(navigator.clipboard&&navigator.clipboard.readText){
    navigator.clipboard.readText().then(function(t){if(t)$("toolInput").value=t;},function(){});
  }
});
var KOKORO_VOCAB={";":1, ":":2, ",":3, ".":4, "!":5, "?":6, "—":9, "…":10, "\"":11, "(":12, ")":13, "“":14, "”":15, " ":16, "̃":17, "ʣ":18, "ʥ":19, "ʦ":20, "ʨ":21, "ᵝ":22, "ꭧ":23, "A":24, "I":25, "O":31, "Q":33, "S":35, "T":36, "W":39, "Y":41, "ᵊ":42, "a":43, "b":44, "c":45, "d":46, "e":47, "f":48, "h":50, "i":51, "j":52, "k":53, "l":54, "m":55, "n":56, "o":57, "p":58, "q":59, "r":60, "s":61, "t":62, "u":63, "v":64, "w":65, "x":66, "y":67, "z":68, "ɑ":69, "ɐ":70, "ɒ":71, "æ":72, "β":75, "ɔ":76, "ɕ":77, "ç":78, "ɖ":80, "ð":81, "ʤ":82, "ə":83, "ɚ":85, "ɛ":86, "ɜ":87, "ɟ":90, "ɡ":92, "ɥ":99, "ɨ":101, "ɪ":102, "ʝ":103, "ɯ":110, "ɰ":111, "ŋ":112, "ɳ":113, "ɲ":114, "ɴ":115, "ø":116, "ɸ":118, "θ":119, "œ":120, "ɹ":123, "ɾ":125, "ɻ":126, "ʁ":128, "ɽ":129, "ʂ":130, "ʃ":131, "ʈ":132, "ʧ":133, "ʊ":135, "ʋ":136, "ʌ":138, "ɣ":139, "ɤ":140, "χ":142, "ʎ":143, "ʒ":147, "ʔ":148, "ˈ":156, "ˌ":157, "ː":158, "ʰ":162, "ʲ":164, "↓":169, "→":171, "↗":172, "↘":173, "ᵻ":177};
var KOKORO_BASE="https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/";
var G2P_BASE="https://huggingface.co/northlight-ai/gpl-free-multilingual-g2p-onnx/resolve/main/";
function kokLoad(){
  if(AI_MODELS["kokoro-full"])return AI_MODELS["kokoro-full"];
  AI_MODELS["kokoro-full"]=aiOrt().then(function(ort){
    function j(url,label){return aiFetch(url,"toolMsg",label).then(function(b){return JSON.parse(new TextDecoder().decode(b));});}
    function s(url,label){return aiFetch(url,"toolMsg",label).then(function(b){return ort.InferenceSession.create(b);});}
    aiSetMsg("toolMsg","Downloading the Kokoro speech engine (one-time, ~117 MB total)…");
    return Promise.all([
      j(G2P_BASE+"g2p_tokenizer.json","G2P tokenizer"),
      j(G2P_BASE+"homograph_config.json","homograph table"),
      j(G2P_BASE+"homograph_vocab.json","homograph vocabulary")
    ]).then(function(parts){
      return Promise.all([
        s(G2P_BASE+"onnx/g2p_encoder_int8.onnx","G2P encoder (7 MB)"),
        s(G2P_BASE+"onnx/g2p_decoder_int8.onnx","G2P decoder (9 MB)"),
        s(G2P_BASE+"onnx/homograph_ctx_int8.onnx","homograph model (8 MB)"),
        s(KOKORO_BASE+"onnx/model_quantized.onnx","Kokoro-82M voice model (92 MB)")
      ]).then(function(ss){
        var tgtInv={};Object.keys(parts[0].tgt_vocab).forEach(function(k){tgtInv[parts[0].tgt_vocab[k]]=k;});
        return {ort:ort,g2pTok:parts[0],tgtInv:tgtInv,hg:parts[1],wpVocab:parts[2],enc:ss[0],dec:ss[1],hgSess:ss[2],kok:ss[3],voices:{}};
      });
    });
  }).catch(function(e){delete AI_MODELS["kokoro-full"];throw e;});
  return AI_MODELS["kokoro-full"];
}
function kokVoice(m,name){
  if(m.voices[name])return Promise.resolve(m.voices[name]);
  return aiFetch(KOKORO_BASE+"voices/"+name+".bin","toolMsg","voice "+name).then(function(b){
    m.voices[name]=new Float32Array(b);return m.voices[name];
  });
}
function kokEncodeSrc(word,lang,srcVocab){
  var langTok="<"+lang+">";if(!srcVocab[langTok])langTok="<en>";
  var ids=[srcVocab[langTok]],enc=new TextEncoder();
  for(var ch of word){
    if(Object.prototype.hasOwnProperty.call(srcVocab,ch))ids.push(srcVocab[ch]);
    else{var bs=enc.encode(ch);for(var bi=0;bi<bs.length;bi++){var key="<byte_"+bs[bi].toString(16).padStart(2,"0")+">";if(srcVocab[key]!==undefined)ids.push(srcVocab[key]);}}
  }
  ids.push(2);return ids.slice(0,64);
}
function kokG2PWord(m,word,lang){
  var ort=m.ort,ids=kokEncodeSrc(word,lang,m.g2pTok.src_vocab);
  var srcT=new ort.Tensor("int64",BigInt64Array.from(ids.map(function(x){return BigInt(x);})),[1,ids.length]);
  var maskT=new ort.Tensor("float32",Float32Array.from(ids.map(function(){return 1.0;})),[1,ids.length]);
  return m.enc.run({src_ids:srcT,src_mask:maskT}).then(function(encOut){
    var memory=encOut[m.enc.outputNames[0]],ys=[1];
    function step(){
      if(ys.length>44)return ys;
      var tgtT=new ort.Tensor("int64",BigInt64Array.from(ys.map(function(x){return BigInt(x);})),[1,ys.length]);
      return m.dec.run({tgt_ids:tgtT,memory:memory,src_mask:maskT}).then(function(decOut){
        var logits=decOut[m.dec.outputNames[0]],data=logits.data,V=logits.dims[2],off=(ys.length-1)*V,best=0,bv=-Infinity;
        for(var j=0;j<V;j++){if(data[off+j]>bv){bv=data[off+j];best=j;}}
        if(best===2)return ys;
        ys.push(best);return step();
      });
    }
    return step();
  }).then(function(ys){
    var out=[];
    for(var i=0;i<ys.length;i++){var id=ys[i];if(id===2)break;if(id===0||id===1)continue;var t=m.tgtInv[id];if(t&&t!=="<pad>"&&t!=="<bos>"&&t!=="<eos>")out.push(t);}
    return out.join("");
  });
}
var KOK_TIE=[["t\u0361ʃ","ʧ"],["t^ʃ","ʧ"],["tʃ","ʧ"],["d\u0361ʒ","ʤ"],["d^ʒ","ʤ"],["dʒ","ʤ"],["t\u0361s","ʦ"],["t^s","ʦ"],["ts","ʦ"],["d\u0361z","ʣ"],["d^z","ʣ"],["dz","ʣ"],["t\u0361ɕ","ʨ"],["t^ɕ","ʨ"],["tɕ","ʨ"],["d\u0361ʑ","ʥ"],["d^ʑ","ʥ"],["dʑ","ʥ"]];
var KOK_DIPH=[["e\u0361ɪ","A"],["eɪ","A"],["a\u0361ɪ","I"],["aɪ","I"],["o\u0361ʊ","O"],["oʊ","O"],["ə\u0361ʊ","Q"],["əʊ","Q"],["a\u0361ʊ","W"],["aʊ","W"],["ɔ\u0361ɪ","Y"],["ɔɪ","Y"]];
var KOK_VOWELS={};
"AIOQWYaeiouæɑɒɔəɛɜɪʊʌᵻøœyɯɨ".split("").forEach(function(c){KOK_VOWELS[c]=1;});
function kokRestress(ps){
  var chars=ps.split(""),indexed=chars.map(function(c,i){return [i,c];});
  for(var i=0;i<chars.length;i++){
    if(chars[i]==="ˈ"||chars[i]==="ˌ"){
      var nxt=-1;for(var j=i+1;j<chars.length;j++){if(KOK_VOWELS[chars[j]]){nxt=j;break;}}
      if(nxt!==-1)indexed[i]=[nxt-0.5,chars[i]];
    }
  }
  indexed.sort(function(a,b){return a[0]-b[0];});
  return indexed.map(function(x){return x[1];}).join("");
}
function kokIpaToKokoro(ipa,lang){
  var s=ipa.split("g").join("ɡ"),i;
  for(i=0;i<KOK_TIE.length;i++)s=s.split(KOK_TIE[i][0]).join(KOK_TIE[i][1]);
  s=s.split("\u0361").join("").split("^").join("");
  if(lang==="en"){
    for(i=0;i<KOK_DIPH.length;i++)s=s.split(KOK_DIPH[i][0]).join(KOK_DIPH[i][1]);
    s=s.split("ː").join("").split("\u0303").join("");
    s=kokRestress(s);
  }else if(lang==="fr"){s=s.split("ʀ").join("ʁ").split("r").join("ʁ").split("ː").join("");}
  else if(lang==="es"){s=s.split("ː").join("");s=kokRestress(s);}
  return s;
}
var KOK_PUNCT={"「":"“","」":"”","『":"“","』":"”","。":".","、":",","！":"!","？":"?","：":":","；":";","（":"(","）":")"};
function kokKeepVocab(s){var out="";for(var ch of s){if(Object.prototype.hasOwnProperty.call(KOKORO_VOCAB,ch))out+=ch;}return out;}
function kokIsCtrl(cp){if(cp===9||cp===10||cp===13)return false;var ch=String.fromCodePoint(cp);return /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/.test(ch);}
function kokIsWs(ch){return ch===" "||ch==="\t"||ch==="\n"||ch==="\r"||/\s/.test(ch);}
function kokIsCjk(cp){return (cp>=0x4E00&&cp<=0x9FFF)||(cp>=0x3400&&cp<=0x4DBF)||(cp>=0x20000&&cp<=0x2A6DF)||(cp>=0x2A700&&cp<=0x2B73F)||(cp>=0x2B740&&cp<=0x2B81F)||(cp>=0x2B820&&cp<=0x2CEAF)||(cp>=0xF900&&cp<=0xFAFF)||(cp>=0x2F800&&cp<=0x2FA1F);}
function kokIsPunct(ch){var cp=ch.codePointAt(0);if((cp>=33&&cp<=47)||(cp>=58&&cp<=64)||(cp>=91&&cp<=96)||(cp>=123&&cp<=126))return true;try{return /\p{P}/u.test(ch);}catch(e){return false;}}
function kokWpSpan(sentence,start,end,vocab,maxLen){
  maxLen=maxLen||128;
  var clsId=vocab["[CLS]"]!==undefined?vocab["[CLS]"]:101;
  var sepId=vocab["[SEP]"]!==undefined?vocab["[SEP]"]:102,unkId=vocab["[UNK]"]!==undefined?vocab["[UNK]"]:100;
  var text=sentence,sOff=start,eOff=end;
  if(text.length>450){var lo=Math.max(0,sOff-200),hi=Math.min(text.length,eOff+200);text=text.slice(lo,hi);sOff-=lo;eOff-=lo;}
  var norm=[],i=0;
  while(i<text.length){
    var cp=text.codePointAt(i),ch=String.fromCodePoint(cp),ni=i+ch.length;
    if(cp===0||cp===0xFFFD||kokIsCtrl(cp)){i=ni;continue;}
    if(kokIsWs(ch)){norm.push({ch:" ",start:i,end:ni,isSpace:true,isSplit:false});i=ni;continue;}
    if(kokIsCjk(cp)){norm.push({ch:ch,start:i,end:ni,isSpace:false,isSplit:true});i=ni;continue;}
    var nfd=ch.toLowerCase().normalize("NFD");
    for(var piece of nfd){if(/\p{Mn}/u.test(piece))continue;norm.push({ch:piece,start:i,end:ni,isSpace:false,isSplit:kokIsPunct(piece)});}
    i=ni;
  }
  var basics=[],cur="",cs=-1,ce=-1;
  function flush(){if(cur.length>0){basics.push({text:cur,start:cs,end:ce});cur="";cs=-1;ce=-1;}}
  norm.forEach(function(nc){
    if(nc.isSpace)flush();
    else if(nc.isSplit){flush();basics.push({text:nc.ch,start:nc.start,end:nc.end});}
    else{if(cs===-1)cs=nc.start;ce=nc.end;cur+=nc.ch;}
  });
  flush();
  var inputIds=[clsId],targetMask=[0.0];
  for(var bi=0;bi<basics.length;bi++){
    if(inputIds.length>=maxLen-1)break;
    var bt=basics[bi],ov=(bt.end>sOff&&bt.start<eOff)?1.0:0.0,w=bt.text,subIds=[],bad=false;
    if(w.length>100){inputIds.push(unkId);targetMask.push(ov);continue;}
    var pos=0;
    while(pos<w.length){
      var cEnd=w.length,found=null;
      while(cEnd>pos){var piece=w.slice(pos,cEnd);if(pos>0)piece="##"+piece;if(Object.prototype.hasOwnProperty.call(vocab,piece)){found=vocab[piece];break;}cEnd--;}
      if(found===null){bad=true;break;}
      subIds.push(found);pos=cEnd;
    }
    var fin=bad?[unkId]:subIds;
    for(var fi=0;fi<fin.length;fi++){if(inputIds.length>=maxLen-1)break;inputIds.push(fin[fi]);targetMask.push(ov);}
  }
  inputIds.push(sepId);targetMask.push(0.0);
  if(targetMask.every(function(v){return v===0.0;}))targetMask[0]=1.0;
  return {inputIds:inputIds,attentionMask:inputIds.map(function(){return 1;}),targetMask:targetMask};
}
function kokDisambiguate(m,sentence,start,end,low){
  var candWids=m.hg.candidates[low]||[];
  var candIds=candWids.map(function(w){return m.hg.wid2id[w];}).filter(function(x){return x!==undefined;});
  if(!candIds.length)return Promise.resolve(null);
  var t=kokWpSpan(sentence,start,end,m.wpVocab,128),ort=m.ort;
  function ti(a){return new ort.Tensor("int64",BigInt64Array.from(a.map(function(x){return BigInt(x);})),[1,a.length]);}
  return m.hgSess.run({input_ids:ti(t.inputIds),attention_mask:ti(t.attentionMask),target_mask:new ort.Tensor("float32",Float32Array.from(t.targetMask),[1,t.targetMask.length])}).then(function(out){
    var logits=out[m.hgSess.outputNames[0]].data,bestId=candIds[0],bv=-Infinity;
    candIds.forEach(function(cid){if(logits[cid]>bv){bv=logits[cid];bestId=cid;}});
    return m.hg.wordids[m.hg.id2wid[String(bestId)]]||null;
  });
}
var KOK_ONES=["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"];
var KOK_TENS=["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"];
function kokNumWords(n){
  if(n<0)return "minus "+kokNumWords(-n);
  if(n<20)return KOK_ONES[n];
  if(n<100)return KOK_TENS[Math.floor(n/10)]+(n%10?" "+KOK_ONES[n%10]:"");
  if(n<1000)return KOK_ONES[Math.floor(n/100)]+" hundred"+(n%100?" "+kokNumWords(n%100):"");
  var scales=[[1000000000,"billion"],[1000000,"million"],[1000,"thousand"]],i;
  for(i=0;i<scales.length;i++){if(n>=scales[i][0])return kokNumWords(Math.floor(n/scales[i][0]))+" "+scales[i][1]+(n%scales[i][0]?" "+kokNumWords(n%scales[i][0]):"");}
  return String(n);
}
function kokNormalize(text){
  var t=" "+text+" ";
  t=t.replace(/[$]\s?(\d[\d,]*)/g," $1 dollars ").replace(/£\s?(\d[\d,]*)/g," $1 pounds ").replace(/€\s?(\d[\d,]*)/g," $1 euros ").replace(/₹\s?(\d[\d,]*)/g," $1 rupees ");
  t=t.replace(/(\d[\d,]*\.?\d*)\s?%/g," $1 percent ");
  t=t.replace(/\d[\d,]*\.\d+/g,function(m){var p=m.replace(/,/g,"").split(".");return " "+kokNumWords(parseInt(p[0],10))+" point "+p[1].split("").map(function(d){return KOK_ONES[+d];}).join(" ")+" ";});
  t=t.replace(/\d[\d,]*/g,function(m){return " "+kokNumWords(parseInt(m.replace(/,/g,""),10))+" ";});
  t=t.replace(/&/g," and ");
  return t.replace(/\s+/g," ").trim();
}
function kokPhonemize(m,text,lang){
  var norm=text.normalize("NFC");
  var wordRe=lang==="ja"?/[\u3041-\u3096\u30a1-\u30fa\u4e00-\u9fff\u30fc\u3005]+|[.,!?;:()\u300c\u300d\u300e\u300f\u3002\u3001\uff01\uff1f\uff1a\uff1b\uff08\uff09]/gu:/[\p{L}\p{M}]+(?:['\u2019][\p{L}\p{M}]+)*|[.,!?;:()\u2014\u2026]/gu;
  var punctRe=/^[.,!?;:()\u2014\u2026\u300c\u300d\u300e\u300f\u3002\u3001\uff01\uff1f\uff1a\uff1b\uff08\uff09]$/u;
  var tokens=[],mm;
  while((mm=wordRe.exec(norm))!==null)tokens.push({tok:mm[0],index:mm.index,end:mm.index+mm[0].length,isPunct:punctRe.test(mm[0])});
  var ipaParts=[],kokParts=[],notes=[],chain=Promise.resolve();
  tokens.forEach(function(tk){
    chain=chain.then(function(){
      if(tk.isPunct){
        ipaParts.push(tk.tok);
        var kp=KOK_PUNCT[tk.tok]||tk.tok,kc=kokKeepVocab(kp);
        if(kc)kokParts.push(kc);
        return null;
      }
      var low=lang==="ja"?tk.tok:tk.tok.toLowerCase();
      if(lang==="en"&&Object.prototype.hasOwnProperty.call(m.hg.candidates,low)){
        return kokDisambiguate(m,norm,tk.index,tk.end,low).then(function(meta){
          if(meta){ipaParts.push(meta.pron_raw);kokParts.push(kokKeepVocab(meta.pron_kokoro));notes.push(tk.tok+" \u2192 "+meta.label+" /"+meta.pron_raw+"/");return null;}
          return kokG2PWord(m,low,lang).then(function(ipa){ipaParts.push(ipa);kokParts.push(kokKeepVocab(kokIpaToKokoro(ipa,lang)));});
        });
      }
      return kokG2PWord(m,low,lang).then(function(ipa){ipaParts.push(ipa);kokParts.push(kokKeepVocab(kokIpaToKokoro(ipa,lang)));});
    });
  });
  return chain.then(function(){
    return {ipa:ipaParts.join(" "),ps:kokKeepVocab(kokParts.join(" ")),notes:notes};
  });
}
function kokSynth(m,ps,voiceData,speed){
  var words=ps.split(" ").filter(function(w){return w;}),chunks=[],cur="";
  words.forEach(function(w){
    if(cur.length+w.length+1>380){if(cur)chunks.push(cur);cur=w;}
    else cur=cur?cur+" "+w:w;
  });
  if(cur)chunks.push(cur);
  if(!chunks.length)chunks=[""];
  var ort=m.ort,out=[],chain=Promise.resolve();
  chunks.forEach(function(chunk){
    chain=chain.then(function(){
      var ids=[0];
      for(var ch of chunk){if(KOKORO_VOCAB[ch]!==undefined)ids.push(KOKORO_VOCAB[ch]);}
      ids.push(0);
      var n=Math.min(Math.max(ids.length-2,0),509);
      var style=new ort.Tensor("float32",voiceData.slice(n*256,(n+1)*256),[1,256]);
      var feeds={input_ids:new ort.Tensor("int64",BigInt64Array.from(ids.map(function(x){return BigInt(x);})),[1,ids.length]),style:style,speed:new ort.Tensor("float32",Float32Array.from([speed]),[1])};
      return m.kok.run(feeds).then(function(res){
        var w=res[m.kok.outputNames[0]].data;
        for(var i=0;i<w.length;i++)out.push(w[i]);
        /* a breath between chunks */
        for(var s2=0;s2<2400;s2++)out.push(0);
      });
    });
  });
  return chain.then(function(){return Float32Array.from(out);});
}
function kokWavBlob(samples,sampleRate){
  var n=samples.length,buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
  function ws(off,s){for(var i=0;i<s.length;i++)v.setUint8(off+i,s.charCodeAt(i));}
  ws(0,"RIFF");v.setUint32(4,36+n*2,true);ws(8,"WAVE");ws(12,"fmt ");v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sampleRate,true);v.setUint32(28,sampleRate*2,true);
  v.setUint16(32,2,true);v.setUint16(34,16,true);ws(36,"data");v.setUint32(40,n*2,true);
  for(var i=0;i<n;i++){var x=Math.max(-1,Math.min(1,samples[i]));v.setInt16(44+i*2,x<0?x*32768:x*32767,true);}
  return new Blob([buf],{type:"audio/wav"});
}
function runKokoroTts(text){
  var voice=($("kokVoice")&&$("kokVoice").value)||"af_heart";
  var lang=($("kokLang")&&$("kokLang").value)||"en";
  var speed=parseFloat(($("kokSpeed")&&$("kokSpeed").value)||"1")||1;
  if(!text||!text.trim())return Promise.reject(new Error("Type or paste something for Kokoro to read first."));
  if(text.length>2000)return Promise.reject(new Error("Kokoro reads up to 2,000 characters at a time here — split longer text into parts."));
  return kokLoad().then(function(m){
    aiSetMsg("toolMsg","Loading voice "+voice+"…");
    return kokVoice(m,voice).then(function(vd){
      aiSetMsg("toolMsg","Phonemizing with the GPL-free G2P model…");
      return kokPhonemize(m,kokNormalize(text),lang).then(function(ph){
        if(!ph.ps.trim())throw new Error("Nothing speakable was found in that text after phonemizing.");
        aiSetMsg("toolMsg","Synthesising speech on your device…");
        return kokSynth(m,ph.ps,vd,speed).then(function(samples){
          var blob=kokWavBlob(samples,24000),url=URL.createObjectURL(blob);
          var mount=$("kokAudio");
          if(mount)mount.innerHTML='<audio controls src="'+url+'" style="width:100%"></audio><div class="actions"><a class="act" style="text-decoration:none" href="'+url+'" download="kokoro-speech.wav">Download WAV</a></div>';
          var secs=(samples.length/24000).toFixed(1);
          return ["Kokoro-82M spoke "+text.trim().split(/\s+/).length+" word(s) in "+secs+" seconds of 24 kHz audio — generated entirely on your device.","",
            "Phonemes (via the GPL-free G2P-ONNX phonemizer, Apache-2.0):",ph.ipa,"",
            "Kokoro token string:",ph.ps].concat(ph.notes.length?["","Homographs resolved in context:"].concat(ph.notes):[]).concat(["","Models: Kokoro-82M q8 (~92 MB) + G2P INT8 (~24 MB) + voice "+voice+" — downloaded once, cached by your browser. No server, no API key, nothing uploaded."]).join("\n");
        });
      });
    });
  });
}
var WIDGET={timers:[],stops:[],data:{}};
function teardownWidget(){
  WIDGET.timers.forEach(function(t){clearInterval(t);clearTimeout(t);});
  WIDGET.stops.forEach(function(f){try{f();}catch(e){}});
  WIDGET={timers:[],stops:[],data:{}};
}
function wEvery(fn,ms){var t=setInterval(fn,ms);WIDGET.timers.push(t);return t;}
function wFmtMs(ms){
  var neg=ms<0;ms=Math.abs(ms);
  var m=Math.floor(ms/60000),s=Math.floor(ms/1000)%60,cs=Math.floor(ms/10)%100;
  function p(n){return (n<10?"0":"")+n;}
  return (neg?"-":"")+p(m)+":"+p(s)+"."+p(cs);
}
function wBeep(freq,dur){
  try{
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    var ctx=wBeep.ctx||(wBeep.ctx=new AC()),o=ctx.createOscillator(),g=ctx.createGain();
    o.type="sine";o.frequency.value=freq||880;g.gain.setValueAtTime(0.25,ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+(dur||0.35));
    o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+(dur||0.35));
  }catch(e){}
}
function initWidget(){
  if(!activeTool||!activeTool.widget)return;
  var w=activeTool.widget;
  if(w==="stopwatch")initStopwatch();
  else if(w==="medprod")initMedProd();
  else if(w==="countdown")initCountdown();
  else if(w==="pomodoro")initPomodoro();
  else if(w==="metronome")initMetronome();
  else if(w==="tone")initTone();
  else if(w==="voicerec")initVoiceRec();
  else if(w==="screenrec")initScreenRec();
  else if(w==="scanpdf")initScanPdf();
  else if(w==="bcscan")initBcScan();
  else if(w==="passport")initPassport();
  else if(w==="svgpng")initSvgPng();
  else if(w==="whiteboard")initWhiteboard();
  else if(w==="deadpixel")initDeadPixel();
  else if(w==="markdown")initMarkdown();
  else if(w==="playground")initPlayground();
  else if(w==="csved")initCsvEd();
  else if(w==="whatsapp")initWhatsapp();
  else if(w==="csvstudio")initCsvStudio();
  else if(w==="jsonstudio")initJsonStudio();
  else if(w==="latex")initLatex();
  else if(w==="resume")initResume();
  else if(w==="sqlfmt"){initSqlFmt();initSqlExplain();}
  else if(w==="kbinspect")initKbInspect();
  else if(w==="cssplay")initCssPlay();
  else if(w==="jsplay")initJsPlay();
  else if(w==="codeimg")initCodeImg();
  else if(w==="ogimg")initOgImg();
  else if(w==="phimg")initPhImg();
  else if(w==="wstest")initWsTest();
  else if(w==="photoed")initPhotoEd();
  else if(w==="pdfstudio")initPdfStudio();
  else if(w==="shotstudio")initShotStudio();
  else if(w==="imgcomp")initImgComp();
  else if(w==="redactstudio"&&typeof initRedactStudio==="function")initRedactStudio();
  else if(w==="regexlive")initRegexLive();
  else if(w==="qrcode")initQrCode();
  else if(w==="gradient")initGradient();
  else if(w==="colorpicker")initColorPicker();
  else if(w==="erdstudio")initErdStudio();
  else if(w==="lineage")initLineage();
  else if(w==="parquetview")initParquetView();
  else if(w==="sqlplay")initSqlPlay();
  else if(w==="pyplay")initPyPlay();
  else if(w==="jspkg")initJsPkg();
  else if(w==="filecost")initFileCost();
  else if(w==="skillsexp")initSkillsExp();
  else if(w==="dbtmanifest")initDbtManifest();
  else if(w==="explainviz")initExplainViz();
  else if(w==="busytex")initBusyTex();
  else if(w==="webcam")initWebcam();
  else if(window.__widgetInit&&window.__widgetInit[w])window.__widgetInit[w]();
}
function initDeadPixel(){
  var cols=[["#000000","Black"],["#ffffff","White"],["#ff0000","Red"],["#00c853","Green"],["#2962ff","Blue"],["#ffd600","Yellow"],["#00bcd4","Cyan"],["#d500f9","Magenta"],["#9e9e9e","Grey"]];
  var d={i:0,cols:cols};WIDGET.data.dp=d;
  var panel=$("dpPanel"),name=$("dpName");
  function show(){panel.style.background=cols[d.i][0];if(name)name.textContent=cols[d.i][1]+" — look for a pixel that is not "+cols[d.i][1].toLowerCase()+".";}
  function next(){d.i=(d.i+1)%cols.length;show();}
  panel.addEventListener("click",next);
  $("dpNext").addEventListener("click",next);
  $("dpFull").addEventListener("click",function(){if(panel.requestFullscreen)panel.requestFullscreen().catch(function(){});});
  show();
}
function initStopwatch(){
  var d={t0:0,acc:0,run:false,laps:[]};
  WIDGET.data.sw=d;
  function show(){$("wDisp").innerHTML=wFmtMs(d.acc+(d.run?Date.now()-d.t0:0));}
  wEvery(show,31);show();
  $("wMain").addEventListener("click",function(){
    if(d.run){d.acc+=Date.now()-d.t0;d.run=false;$("wMain").textContent="Start";}
    else{d.t0=Date.now();d.run=true;$("wMain").textContent="Pause";}
    show();
  });
  $("wLap").addEventListener("click",function(){
    var t=d.acc+(d.run?Date.now()-d.t0:0);d.laps.push(t);
    $("wLaps").innerHTML=d.laps.map(function(x,i){return "Lap "+(i+1)+": "+wFmtMs(x);}).join("<br>");
  });
  $("wReset").addEventListener("click",function(){d.t0=0;d.acc=0;d.run=false;d.laps=[];$("wMain").textContent="Start";$("wLaps").innerHTML="";show();});
}
function initMedProd(){
  var d={t0:0,acc:0,run:false,first:0,charts:[]};
  WIDGET.data.mp=d;
  function cur(){return d.acc+(d.run?Date.now()-d.t0:0);}
  function stats(){
    var n=d.charts.length,ok=0,tot=0;
    d.charts.forEach(function(c){tot+=c.secs;if(c.ok)ok++;});
    var hrs=d.first?(Date.now()-d.first)/3600000:0;
    return {n:n,ok:ok,tot:tot,cph:hrs>0?n/hrs:0,avg:n?tot/n:0,acc:n?ok/n*100:0};
  }
  function show(){
    var s=stats();
    $("mpDisp").innerHTML=wFmtMs(cur())+"<small>"+(d.run?"chart in progress":cur()>0?"chart paused":"no chart running — press Start chart")+"</small>";
    $("mpStats").innerHTML=s.n?("Charts logged: <b>"+s.n+"</b> · Charts/hour: <b>"+s.cph.toFixed(1)+"</b> · Average per chart: <b>"+(s.avg/60).toFixed(1)+" min</b> · Self-check accuracy: <b>"+s.acc.toFixed(0)+"%</b> ("+s.ok+" of "+s.n+" passed)"):"No charts logged yet this session — the counters start with your first chart.";
    $("mpLogList").innerHTML=d.charts.map(function(c,i){return "Chart "+(i+1)+": "+wFmtMs(c.secs*1000)+" — "+(c.ok?"passed self-check":"error found on self-check");}).join("<br>");
  }
  wEvery(show,97);show();
  $("mpMain").addEventListener("click",function(){
    if(!d.first)d.first=Date.now();
    if(d.run){d.acc+=Date.now()-d.t0;d.run=false;$("mpMain").textContent="Resume chart";}
    else{d.t0=Date.now();d.run=true;$("mpMain").textContent="Pause";}
    show();
  });
  $("mpLog").addEventListener("click",function(){
    var t=cur();if(t<=0)return;
    d.charts.push({secs:Math.round(t/100)/10,ok:($("mpCheck")&&$("mpCheck").value)==="ok"});
    d.t0=0;d.acc=0;d.run=false;$("mpMain").textContent="Start chart";
    show();
  });
  $("mpReset").addEventListener("click",function(){d.t0=0;d.acc=0;d.run=false;d.first=0;d.charts=[];$("mpMain").textContent="Start chart";show();});
}
function initCountdown(){
  var d={left:0,run:false,t0:0,total:0};
  WIDGET.data.cd=d;
  function show(){
    var left=d.run?d.left-(Date.now()-d.t0):d.left;if(left<0)left=0;
    $("wDisp").innerHTML=wFmtMs(left).slice(0,8)+"<small>"+(d.run?"counting down":left>0?"paused":"set a duration and press Start")+"</small>";
    var bar=$("wBarFill");if(bar)bar.style.width=(d.total?Math.max(0,Math.min(100,(1-left/d.total)*100)):0)+"%";
    if(d.run&&left<=0){d.run=false;d.left=0;wBeep(880,0.5);setTimeout(function(){wBeep(880,0.5);},600);$("wMain").textContent="Start";}
  }
  wEvery(show,97);show();
  $("wMain").addEventListener("click",function(){
    if(d.run){d.left=Math.max(0,d.left-(Date.now()-d.t0));d.run=false;$("wMain").textContent="Resume";}
    else{
      if(d.left<=0){var mins=parseFloat(($("wMins")&&$("wMins").value)||"5");if(!(mins>0)){$("wDisp").innerHTML="00:00.00<small>enter minutes above first</small>";return;}d.left=d.total=Math.round(mins*60000);}
      d.t0=Date.now();d.run=true;$("wMain").textContent="Pause";
    }
    show();
  });
  $("wReset").addEventListener("click",function(){d.run=false;d.left=0;d.total=0;$("wMain").textContent="Start";show();});
}
function initPomodoro(){
  var d={phase:"Focus",left:25*60000,total:25*60000,run:false,t0:0,cycles:0};
  WIDGET.data.pm=d;
  function show(){
    var left=d.run?d.left-(Date.now()-d.t0):d.left;if(left<0)left=0;
    $("wDisp").innerHTML=wFmtMs(left).slice(0,8)+"<small>"+d.phase+" · "+d.cycles+" full cycle(s) done</small>";
    if(d.run&&left<=0){
      wBeep(d.phase==="Focus"?1046:784,0.5);
      if(d.phase==="Focus"){d.phase="Break";d.left=d.total=5*60000;}
      else{d.phase="Focus";d.left=d.total=25*60000;d.cycles++;}
      d.t0=Date.now();
    }
  }
  wEvery(show,97);show();
  $("wMain").addEventListener("click",function(){
    if(d.run){d.left=Math.max(0,d.left-(Date.now()-d.t0));d.run=false;$("wMain").textContent="Resume";}
    else{d.t0=Date.now();d.run=true;$("wMain").textContent="Pause";}
    show();
  });
  $("wReset").addEventListener("click",function(){d.phase="Focus";d.left=d.total=25*60000;d.run=false;d.cycles=0;$("wMain").textContent="Start";show();});
}
function initMetronome(){
  var ctx=null,timer=null,beat=0;
  function bpm(){return parseInt(($("wBpm")&&$("wBpm").value)||"90",10)||90;}
  function tick(){
    var b=bpm();$("wBpmVal").textContent=b+" BPM";
    var o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
    o.type="square";o.frequency.value=(beat%4===0)?1568:1046;
    g.gain.setValueAtTime(0.18,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.07);
    o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+0.08);
    beat++;$("wDisp").innerHTML=b+"<small>beats per minute · accent every 4</small>";
  }
  $("wBpm").addEventListener("input",function(){$("wBpmVal").textContent=bpm()+" BPM";if(timer){clearInterval(timer);WIDGET.timers=WIDGET.timers.filter(function(x){return x!==timer;});timer=setInterval(tick,60000/bpm());WIDGET.timers.push(timer);}});
  $("wMain").addEventListener("click",function(){
    if(timer){clearInterval(timer);WIDGET.timers=WIDGET.timers.filter(function(x){return x!==timer;});timer=null;$("wMain").textContent="Start";return;}
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    ctx=ctx||new AC();if(ctx.state==="suspended")ctx.resume();
    beat=0;tick();timer=setInterval(tick,60000/bpm());WIDGET.timers.push(timer);
    $("wMain").textContent="Stop";
  });
  WIDGET.stops.push(function(){if(timer)clearInterval(timer);if(ctx)ctx.close();});
}
function initTone(){
  var osc=null,ctx=null;
  function freq(){return parseInt(($("wFreq")&&$("wFreq").value)||"440",10)||440;}
  function type(){return ($("wType")&&$("wType").value)||"sine";}
  $("wFreq").addEventListener("input",function(){$("wFreqVal").textContent=freq()+" Hz";if(osc)osc.frequency.value=freq();$("wDisp").innerHTML=freq()+" Hz<small>"+type()+" wave</small>";});
  $("wMain").addEventListener("click",function(){
    if(osc){try{osc.stop();}catch(e){}osc=null;$("wMain").textContent="Play tone";return;}
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    ctx=ctx||new AC();if(ctx.state==="suspended")ctx.resume();
    osc=ctx.createOscillator();var g=ctx.createGain();g.gain.value=0.22;
    osc.type=type();osc.frequency.value=freq();osc.connect(g);g.connect(ctx.destination);osc.start();
    $("wMain").textContent="Stop";
  });
  $("wDl").addEventListener("click",function(){
    var sr=44100,len=sr*3,data=new Float32Array(len),f=freq(),tp=type();
    for(var i=0;i<len;i++){var t=i/sr,ph=2*Math.PI*f*t,v=0;
      if(tp==="sine")v=Math.sin(ph);else if(tp==="square")v=Math.sin(ph)>=0?0.7:-0.7;else if(tp==="sawtooth")v=2*((t*f)%1)-1;else v=Math.asin(Math.sin(ph))*0.9;
      var env=Math.min(1,i/2205,(len-i)/2205);data[i]=v*0.5*Math.max(0,env);}
    var url=URL.createObjectURL(kokWavBlob(data,sr));
    $("wToneOut").innerHTML='<a class="act" style="text-decoration:none" href="'+url+'" download="tone-'+f+'hz.wav">Download 3-second WAV</a>';
  });
  WIDGET.stops.push(function(){if(osc){try{osc.stop();}catch(e){}}if(ctx)ctx.close();});
}
function initVoiceRec(){
  var rec=null,chunks=[],stream=null;
  $("wRecStart").addEventListener("click",function(){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){$("wRecMsg").textContent="This browser cannot record audio.";return;}
    navigator.mediaDevices.getUserMedia({audio:true}).then(function(st){
      stream=st;chunks=[];
      rec=new MediaRecorder(st);
      rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data);};
      rec.onstop=function(){
        var blob=new Blob(chunks,{type:rec.mimeType||"audio/webm"}),url=URL.createObjectURL(blob);
        $("wRecOut").innerHTML='<audio controls src="'+url+'" style="width:100%"></audio><div class="actions"><a class="act" style="text-decoration:none" href="'+url+'" download="voice-recording.webm">Download recording</a></div>';
        st.getTracks().forEach(function(t){t.stop();});
      };
      rec.start();$("wRecMsg").textContent="Recording… speak now.";$("wRecStart").disabled=true;$("wRecStop").disabled=false;
    }).catch(function(){$("wRecMsg").textContent="Microphone permission was denied — allow it in the browser prompt to record.";});
  });
  $("wRecStop").addEventListener("click",function(){if(rec&&rec.state!=="inactive")rec.stop();$("wRecStart").disabled=false;$("wRecStop").disabled=true;$("wRecMsg").textContent="Done — play it back or download it below.";});
  WIDGET.stops.push(function(){if(rec&&rec.state!=="inactive")try{rec.stop();}catch(e){}if(stream)stream.getTracks().forEach(function(t){t.stop();});});
}
function initScreenRec(){
  var rec=null,chunks=[],stream=null;
  $("wScrStart").addEventListener("click",function(){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getDisplayMedia){$("wScrMsg").textContent="Screen recording needs a desktop browser (Chrome/Edge/Firefox).";return;}
    navigator.mediaDevices.getDisplayMedia({video:true,audio:true}).then(function(st){
      stream=st;chunks=[];
      rec=new MediaRecorder(st,{mimeType:"video/webm"});
      rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data);};
      rec.onstop=function(){
        var blob=new Blob(chunks,{type:"video/webm"}),url=URL.createObjectURL(blob);
        $("wScrOut").innerHTML='<video controls src="'+url+'" style="width:100%;border-radius:14px;border:2px solid var(--ink)"></video><div class="actions"><a class="act" style="text-decoration:none" href="'+url+'" download="screen-recording.webm">Download WebM</a></div>';
        st.getTracks().forEach(function(t){t.stop();});
      };
      st.getVideoTracks()[0].addEventListener("ended",function(){if(rec&&rec.state!=="inactive")rec.stop();});
      rec.start(250);$("wScrMsg").textContent="Recording your screen… press Stop (or the browser's own stop button) when finished.";$("wScrStart").disabled=true;$("wScrStop").disabled=false;
    }).catch(function(){$("wScrMsg").textContent="Screen sharing was cancelled or denied.";});
  });
  $("wScrStop").addEventListener("click",function(){if(rec&&rec.state!=="inactive")rec.stop();$("wScrStart").disabled=false;$("wScrStop").disabled=true;});
  WIDGET.stops.push(function(){if(rec&&rec.state!=="inactive")try{rec.stop();}catch(e){}if(stream)stream.getTracks().forEach(function(t){t.stop();});});
}
function initScanPdf(){
  if(typeof window.__scanPdfInit==="function"){window.__scanPdfInit();return;}
  var d={pages:[],stream:null};
  WIDGET.data.scan=d;
  var msg=$("wScanMsg"),list=$("wScanPages"),video=$("wScanVideo");
  function say(t){if(msg)msg.textContent=t;}
  function renderList(){
    if(!list)return;
    list.innerHTML=d.pages.map(function(p,i){
      return '<span class="dchip"><span>Page '+(i+1)+'</span><span class="dsize">'+fmtBytes(p.blob.size)+'</span><button type="button" data-scan-del="'+i+'" aria-label="Remove page">✕</button></span>';
    }).join("");
    Array.prototype.forEach.call(list.querySelectorAll("[data-scan-del]"),function(b){
      b.addEventListener("click",function(){d.pages.splice(parseInt(b.getAttribute("data-scan-del"),10),1);renderList();say(d.pages.length?d.pages.length+" page(s) ready.":"No pages yet — take a photo or add one.");});
    });
    var bp=$("wScanBuild");if(bp)bp.disabled=!d.pages.length;
  }
  function addCanvas(cv){
    cv.toBlob(function(blob){
      if(!blob){say("That photo could not be read.");return;}
      d.pages.push({blob:blob,w:cv.width,h:cv.height});
      renderList();
      say(d.pages.length+" page(s) ready — build the PDF when you are done.");
    },"image/jpeg",0.85);
  }
  function addImage(img){
    var max=2000,sc=Math.min(1,max/Math.max(img.naturalWidth||img.width,img.naturalHeight||img.height));
    var cv=document.createElement("canvas");
    cv.width=Math.round((img.naturalWidth||img.width)*sc);cv.height=Math.round((img.naturalHeight||img.height)*sc);
    cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);
    addCanvas(cv);
  }
  function stopCam(){
    if(d.stream){d.stream.getTracks().forEach(function(t){t.stop();});d.stream=null;}
    if(video){video.hidden=true;}
    var oc=$("wScanOpen");if(oc)oc.disabled=false;
    var tp=$("wScanSnap");if(tp)tp.disabled=true;
  }
  $("wScanOpen").addEventListener("click",function(){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){say("This browser cannot open a camera — add photos as files instead.");return;}
    function got(st){
      d.stream=st;video.srcObject=st;video.hidden=false;video.play();
      $("wScanOpen").disabled=true;$("wScanSnap").disabled=false;
      say("Camera on — frame the page, then Take photo. One photo per PDF page.");
    }
    navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}}).then(got).catch(function(){
      navigator.mediaDevices.getUserMedia({video:true}).then(got).catch(function(){say("Camera permission was denied — allow it in the browser prompt, or add photos as files.");});
    });
  });
  $("wScanSnap").addEventListener("click",function(){
    if(!d.stream||!video.videoWidth){say("The camera is not ready yet.");return;}
    var cv=document.createElement("canvas");
    var sc=Math.min(1,2000/Math.max(video.videoWidth,video.videoHeight));
    cv.width=Math.round(video.videoWidth*sc);cv.height=Math.round(video.videoHeight*sc);
    cv.getContext("2d").drawImage(video,0,0,cv.width,cv.height);
    addCanvas(cv);
  });
  $("wScanFiles").addEventListener("change",function(){
    var files=Array.prototype.slice.call(this.files||[]);
    files.forEach(function(f){
      var url=URL.createObjectURL(f),img=new Image();
      img.onload=function(){addImage(img);URL.revokeObjectURL(url);};
      img.onerror=function(){URL.revokeObjectURL(url);say("One of those files could not be read as an image.");};
      img.src=url;
    });
    this.value="";
  });
  $("wScanBuild").addEventListener("click",function(){
    if(!d.pages.length)return;
    if(typeof PDFLib==="undefined"){say("The PDF engine failed to load — reload the page and try again.");return;}
    var btn=this;btn.disabled=true;say("Building the PDF…");
    (async function(){
      var doc=await PDFLib.PDFDocument.create();
      for(var i=0;i<d.pages.length;i++){
        var p=d.pages[i],bytes=await p.blob.arrayBuffer();
        var img=await doc.embedJpg(bytes);
        var s=Math.min(1,842/Math.max(p.w,p.h));
        var page=doc.addPage([Math.max(72,p.w*s),Math.max(72,p.h*s)]);
        page.drawImage(img,{x:0,y:0,width:p.w*s,height:p.h*s});
      }
      var out=verifyPdfBytes(await doc.save());
      dlBlob(new Blob([out],{type:"application/pdf"}),"scan.pdf");
      say("Done — scan.pdf has "+d.pages.length+" page(s). It was built on this device; nothing was uploaded.");
    })().catch(function(e){say("Could not build the PDF: "+(e.message||String(e)));}).then(function(){btn.disabled=!d.pages.length;});
  });
  WIDGET.stops.push(stopCam);
  renderList();
}
function initBcScan(){
  var msg=$("wBcMsg"),out=$("wBcOut"),video=$("wBcVideo"),stream=null,timer=null;
  var hasDet=("BarcodeDetector" in window);
  function say(t){if(msg)msg.textContent=t;}
  function show(list){
    if(!list||!list.length)return;
    out.innerHTML=list.map(function(b){return '<div class="dchip"><span>'+esc(b.format)+'</span><span>'+esc(b.rawValue)+'</span></div>';}).join("");
    say("Found "+list.length+" code(s) — tap a result to select it, then copy it from the output box below.");
    var ta=$("toolOutput");if(ta)ta.value=list.map(function(b){return b.format+": "+b.rawValue;}).join("\n");
  }
  function stop(){
    if(timer){clearInterval(timer);timer=null;}
    if(stream){stream.getTracks().forEach(function(t){t.stop();});stream=null;}
    if(video)video.hidden=true;
    var b=$("wBcStart");if(b)b.disabled=false;
  }
  WIDGET.stops.push(stop);
  if(!hasDet){say("This browser has no built-in barcode detector (BarcodeDetector ships in Chrome, Edge and Android Chrome). On this browser the scanner cannot run — the generator tools still work, and nothing here pretends otherwise.");var sb=$("wBcStart");if(sb)sb.disabled=true;var fb=$("wBcFile");if(fb)fb.disabled=true;return;}
  var det=new BarcodeDetector();
  $("wBcStart").addEventListener("click",function(){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){say("This browser cannot open a camera.");return;}
    navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}}).then(function(st){
      stream=st;video.srcObject=st;video.hidden=false;video.play();
      $("wBcStart").disabled=true;say("Camera on — point it at a barcode or QR code.");
      timer=setInterval(function(){
        if(video.readyState>=2)det.detect(video).then(function(list){if(list.length){show(list);stop();}}).catch(function(){});
      },450);WIDGET.timers.push(timer);
    }).catch(function(){say("Camera permission was denied — allow it, or scan from an image file instead.");});
  });
  $("wBcFile").addEventListener("change",function(){
    var f=this.files&&this.files[0];this.value="";if(!f)return;
    createImageBitmap(f).then(function(bmp){return det.detect(bmp);}).then(function(list){
      if(list.length)show(list);else say("No barcode or QR code was found in that image. Try a sharper, closer crop.");
    }).catch(function(e){say("That image could not be scanned: "+(e.message||String(e)));});
  });
}
function initPassport(){
  var cv=$("wPpCanvas"),img=null,srcName="";
  var msg=$("wPpMsg");
  function say(t){if(msg)msg.textContent=t;}
  function size(){
    var v=($("wPpSize")&&$("wPpSize").value)||"600x600";
    var p=v.split("x");return {w:+p[0],h:+p[1]};
  }
  function readouts(){
    var z=$("wPpZoomVal"),y=$("wPpYVal"),x=$("wPpXVal");
    if(z)z.textContent=Math.round((parseFloat(($("wPpZoom")||{}).value)||1)*100)+"%";
    if(y)y.textContent=Math.round((parseFloat(($("wPpY")||{}).value)||0)*100)+"%";
    if(x)x.textContent=Math.round((parseFloat(($("wPpX")||{}).value)||0)*100)+"%";
  }
  /* Sample the four corners of the drawn photo: is the background
     plain and light (what most authorities want), or busy/coloured? */
  function bgInfo(ctx,w,h){
    var n=Math.max(4,Math.round(Math.min(w,h)*0.04)),pts=[[0,0],[w-n,0],[0,h-n],[w-n,h-n]];
    var sums=[0,0,0],count=0,cornerAvg=[];
    pts.forEach(function(pt){
      var d;
      try{d=ctx.getImageData(pt[0],pt[1],n,n).data;}catch(e){return;}
      var cs=[0,0,0],cc=0;
      for(var i=0;i<d.length;i+=16){cs[0]+=d[i];cs[1]+=d[i+1];cs[2]+=d[i+2];cc++;}
      if(cc){cornerAvg.push([cs[0]/cc,cs[1]/cc,cs[2]/cc]);
        sums[0]+=cs[0];sums[1]+=cs[1];sums[2]+=cs[2];count+=cc;}
    });
    if(!count||!cornerAvg.length)return null;
    var avg=[sums[0]/count,sums[1]/count,sums[2]/count];
    var spread=0;
    cornerAvg.forEach(function(c){
      spread=Math.max(spread,Math.abs(c[0]-avg[0]),Math.abs(c[1]-avg[1]),Math.abs(c[2]-avg[2]));});
    var lum=0.2126*avg[0]+0.7152*avg[1]+0.0722*avg[2];
    var sat=Math.max(avg[0],avg[1],avg[2])-Math.min(avg[0],avg[1],avg[2]);
    var hex="#"+avg.map(function(v){return Math.round(v).toString(16).padStart(2,"0").toUpperCase();}).join("");
    return {avg:avg,hex:hex,plain:spread<26,light:lum>232&&sat<34,spread:Math.round(spread)};
  }
  function draw(){
    readouts();
    if(!img||!cv)return;
    var s=size();cv.width=s.w;cv.height=s.h;
    var ctx=cv.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,s.w,s.h);
    var zoom=parseFloat(($("wPpZoom")&&$("wPpZoom").value)||"1")||1;
    var yOff=parseFloat(($("wPpY")&&$("wPpY").value)||"0")||0;
    var xOff=parseFloat(($("wPpX")&&$("wPpX").value)||"0")||0;
    var base=Math.max(s.w/img.naturalWidth,s.h/img.naturalHeight)*zoom;
    var dw=img.naturalWidth*base,dh=img.naturalHeight*base;
    ctx.drawImage(img,(s.w-dw)/2+xOff*s.w,(s.h-dh)/2+yOff*s.h,dw,dh);
    var info=bgInfo(ctx,s.w,s.h);
    var replace=$("wPpBgWhite")&&$("wPpBgWhite").checked;
    if(replace&&info){
      try{
        var id=ctx.getImageData(0,0,s.w,s.h),d=id.data,tol=52,feather=42;
        for(var i=0;i<d.length;i+=4){
          var dist=Math.max(Math.abs(d[i]-info.avg[0]),Math.abs(d[i+1]-info.avg[1]),Math.abs(d[i+2]-info.avg[2]));
          if(dist<tol){d[i]=255;d[i+1]=255;d[i+2]=255;}
          else if(dist<tol+feather){
            var t=(dist-tol)/feather;
            d[i]=255+(d[i]-255)*t;d[i+1]=255+(d[i+1]-255)*t;d[i+2]=255+(d[i+2]-255)*t;
          }
        }
        ctx.putImageData(id,0,0);
      }catch(e){}
    }
    var note=$("wPpBgNote");
    if(note&&info){
      if(replace)note.textContent="Background check: corners sampled "+info.hex+" — plain-background replacement is ON, so pixels near that colour are now white. Check hair and shoulder edges in the preview; if they look eaten, turn it off and re-shoot against a plain light wall instead.";
      else if(info.plain&&info.light)note.textContent="Background check: corners are plain and light ("+info.hex+") — that is what most authorities ask for. This tool crops only; it does not change anything else.";
      else if(info.plain)note.textContent="⚠ Background check: the background looks plain but not white/light (corners "+info.hex+"). Most passport rules want white or off-white — tick “Replace plain background with white” below, or re-shoot against a plain light wall. The download keeps this background unless you replace it.";
      else note.textContent="⚠ Background check: the corners differ a lot ("+info.hex+" average) — the background looks busy or uneven, and most authorities reject that. This tool cannot clean a busy background; re-shoot against a plain light wall. Nothing has been silently changed.";
    }
    var guide=$("wPpGuide");
    if(guide)guide.hidden=!($("wPpGuideOn")&&$("wPpGuideOn").checked);
  }
  function loadFile(f){
    if(!f)return;
    if(f.type&&f.type.indexOf("image/")!==0&&!/\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(f.name||"")){
      say("“"+f.name+"” isn't an image — this tool needs a JPG, PNG or WebP portrait, so it wasn't loaded.");
      return;
    }
    var url=URL.createObjectURL(f);var im=new Image();
    im.onload=function(){
      img=im;srcName=f.name;draw();
      say("Photo loaded ("+f.name+" · "+im.naturalWidth+"×"+im.naturalHeight+") — adjust zoom and position so the head and shoulders fill the frame, check the background note, then prepare the download.");
      ["wPpDl","wPpSheet"].forEach(function(id){var b=$(id);if(b)b.disabled=false;});
    };
    im.onerror=function(){URL.revokeObjectURL(url);
      say("“"+f.name+"” could not be read as an image — it may be damaged, or a format this browser can’t open. Try a different copy, ideally JPG or PNG.");};
    im.src=url;
  }
  $("wPpFile").addEventListener("change",function(){
    var f=this.files&&this.files[0];this.value="";loadFile(f);
  });
  var wrap=cv?cv.parentNode:null;
  if(wrap){
    ["dragenter","dragover"].forEach(function(ev){wrap.addEventListener(ev,function(e){e.preventDefault();});});
    wrap.addEventListener("drop",function(e){
      e.preventDefault();
      var f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];
      if(f)loadFile(f);
    });
  }
  function onPpPaste(e){
    if(!activeTool||activeTool.id!=="passport-photo")return;
    var items=e.clipboardData&&e.clipboardData.items;if(!items)return;
    for(var i=0;i<items.length;i++){
      if(items[i].type&&items[i].type.indexOf("image/")===0){
        var f=items[i].getAsFile();if(f){loadFile(f);e.preventDefault();}break;
      }
    }
  }
  document.addEventListener("paste",onPpPaste);
  if(typeof WIDGET!=="undefined"&&WIDGET.stops)WIDGET.stops.push(function(){document.removeEventListener("paste",onPpPaste);});
  ["wPpSize","wPpZoom","wPpY","wPpX","wPpBgWhite","wPpGuideOn"].forEach(function(id){
    var e=$(id);if(e)e.addEventListener("input",draw);
  });
  function prepare(canvas,name,label){
    canvas.toBlob(function(b){
      if(!b){say("This browser could not encode that JPEG — try again, or a smaller photo.");return;}
      var patch=(typeof spB5JpegDpi==="function")?spB5JpegDpi(b,300):Promise.resolve(b);
      patch.then(function(out){
        if(typeof clearDlBar==="function")clearDlBar();
        dlBlob(out,name);
        say(label+" ready: "+name+" · "+canvas.width+"×"+canvas.height+" px · "+fmtBytes(out.size)+" · 300 DPI written into the JPEG. One tap on Download in the bar below saves it. Photo rules differ by authority and change — check the current spec before you submit.");
        spWidgetNext(msg,out,name,(typeof SP2_NEXT!=="undefined"&&SP2_NEXT["passport-photo"])||[],
          function(){var fi=$("wPpFile");if(fi)fi.click();},"Use another photo");
        var bar=$("dlBar");if(bar)try{bar.scrollIntoView({block:"nearest"});}catch(e){}
      });
    },"image/jpeg",0.92);
  }
  $("wPpDl").addEventListener("click",function(){
    if(!img)return;
    draw();
    prepare(cv,spConvName({name:srcName||"photo.jpg"},"jpg","passport"),"Passport photo");
  });
  var sheetBtn=$("wPpSheet");
  if(sheetBtn)sheetBtn.addEventListener("click",function(){
    if(!img)return;
    draw();
    var s=size(),W=1800,H=1200,gap=36,margin=48;
    var cols=Math.max(1,Math.floor((W-margin*2+gap)/(s.w+gap)));
    var rows=Math.max(1,Math.floor((H-margin*2+gap)/(s.h+gap)));
    var sheet=document.createElement("canvas");sheet.width=W;sheet.height=H;
    var x=sheet.getContext("2d");x.fillStyle="#ffffff";x.fillRect(0,0,W,H);
    var gridW=cols*s.w+(cols-1)*gap,gridH=rows*s.h+(rows-1)*gap;
    var ox=Math.round((W-gridW)/2),oy=Math.round((H-gridH)/2);
    x.strokeStyle="#b9a888";x.lineWidth=2;x.setLineDash([8,6]);
    for(var r=0;r<rows;r++)for(var c=0;c<cols;c++){
      var px=ox+c*(s.w+gap),py=oy+r*(s.h+gap);
      x.drawImage(cv,px,py);
      x.strokeRect(px-6,py-6,s.w+12,s.h+12);
    }
    prepare(sheet,spConvName({name:srcName||"photo.jpg"},"jpg","passport-sheet-4x6"),
      "Print sheet ("+(cols*rows)+" copies on 4×6 in, dashed cut guides)");
  });
  readouts();
}
function initSvgPng(){
  var msg=$("wSvgMsg"),prev=$("wSvgPrev");
  function say(t){if(msg)msg.textContent=t;}
  var svgText="",srcName="";
  function syncRenderBtn(){
    var btn=$("wSvgRender"),hint=$("wSvgHint");
    var ta=$("wSvgCode");
    var has=!!(svgText||(ta&&ta.value.trim()));
    if(btn)btn.disabled=!has;
    if(hint)hint.textContent=has?"Ready — press Render PNG.":"Choose a .svg file or paste SVG markup first — Render PNG becomes available then.";
  }
  function chosenWidth(naturalW){
    var sel=($("wSvgW")&&$("wSvgW").value)||"1024";
    if(sel==="custom"){
      var cw=parseInt(($("wSvgCustomW")&&$("wSvgCustomW").value)||"",10);
      return Math.max(16,Math.min(12000,cw||1024));
    }
    if(sel.indexOf("x")===0){
      var mult=parseFloat(sel.slice(1))||1;
      return Math.max(16,Math.min(12000,Math.round((naturalW||512)*mult)));
    }
    return parseInt(sel,10)||1024;
  }
  function render(){
    var ta=$("wSvgCode");
    if(ta&&ta.value.trim())svgText=ta.value;
    if(!svgText){say("Paste SVG markup or choose a .svg file first.");syncRenderBtn();return;}
    var blob=new Blob([svgText],{type:"image/svg+xml;charset=utf-8"});
    var url=URL.createObjectURL(blob);var im=new Image();
    im.onload=function(){
      var iw=im.naturalWidth||im.width||0,ih=im.naturalHeight||im.height||0;
      if(!iw||!ih){var vb=svgText.match(/viewBox\s*=\s*"([\d.\s-]+)"/);if(vb){var p=vb[1].trim().split(/\s+/);iw=+p[2]||512;ih=+p[3]||512;}else{iw=512;ih=512;}}
      var w=chosenWidth(iw);
      var cv=document.createElement("canvas");cv.width=w;cv.height=Math.max(1,Math.round(w*ih/iw));
      var ctx=cv.getContext("2d");
      var bg=($("wSvgBg")&&$("wSvgBg").value)||"transparent";
      if(bg==="white"){ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);}
      else if(bg==="black"){ctx.fillStyle="#000000";ctx.fillRect(0,0,cv.width,cv.height);}
      else if(bg==="custom"){ctx.fillStyle=($("wSvgBgColor")&&$("wSvgBgColor").value)||"#ffffff";ctx.fillRect(0,0,cv.width,cv.height);}
      ctx.drawImage(im,0,0,cv.width,cv.height);
      URL.revokeObjectURL(url);
      prev.innerHTML="";
      var pv=new Image();pv.src=cv.toDataURL("image/png");pv.alt="Rendered PNG preview";
      pv.style.maxWidth="100%";pv.style.borderRadius="12px";pv.style.border="2px solid var(--ink)";
      if(bg==="transparent")pv.className="spb4-checker";
      prev.appendChild(pv);
      cv.toBlob(function(b){
        if(!b){say("This browser could not encode that PNG — try a smaller width.");return;}
        var outName=spConvName({name:srcName||"svg.svg"},"png","");
        dlBlob(b,outName);
        say("Rendered "+outName+" at "+cv.width+"×"+cv.height+" px · "+fmtBytes(b.size)+" — the PNG download is in the Download bar. "
          +(bg==="transparent"?"Transparency is preserved (checkerboard shows through in the preview). ":"Background is "+bg+". ")
          +"External images referenced inside the SVG cannot load (browser security), so self-contained SVGs work best.");
        spWidgetNext(msg,b,outName,(typeof SP2_NEXT!=="undefined"&&SP2_NEXT["svg-png"])||[],
          function(){svgText="";srcName="";var t2=$("wSvgCode");if(t2){t2.value="";t2.focus();}prev.innerHTML="";var chip=$("wSvgChip");if(chip)chip.textContent="";say("Paste SVG markup or choose a .svg file.");syncRenderBtn();},"Convert another SVG");
      },"image/png");
    };
    im.onerror=function(){URL.revokeObjectURL(url);say("That SVG could not be rendered — check the markup is a complete <svg> document.");};
    im.src=url;
  }
  function loadFile(f){
    if(!f)return;
    if(!/\.svg$/i.test(f.name)&&f.type!=="image/svg+xml"){say("“"+f.name+"” isn't an SVG file — this tool needs a .svg file or pasted SVG markup, so it wasn't loaded.");return;}
    f.text().then(function(t){
      svgText=t;srcName=f.name;
      var ta=$("wSvgCode");if(ta)ta.value=t;
      var chip=$("wSvgChip");if(chip)chip.textContent=f.name+" · "+fmtBytes(f.size);
      say("SVG loaded — press Render PNG.");syncRenderBtn();
    }).catch(function(){say("“"+f.name+"” could not be read — try choosing it again.");});
  }
  var fileInput=$("wSvgFile");
  if(fileInput)fileInput.addEventListener("change",function(){var f=this.files&&this.files[0];this.value="";loadFile(f);});
  var zone=$("wSvgDrop");
  if(zone){
    ["dragenter","dragover"].forEach(function(ev){zone.addEventListener(ev,function(e){e.preventDefault();zone.style.outline="2px dashed var(--ink)";zone.style.outlineOffset="4px";});});
    ["dragleave","drop"].forEach(function(ev){zone.addEventListener(ev,function(e){e.preventDefault();zone.style.outline="";zone.style.outlineOffset="";});});
    zone.addEventListener("drop",function(e){var files=e.dataTransfer&&e.dataTransfer.files;if(files&&files.length)loadFile(files[0]);});
  }
  var taEl=$("wSvgCode");
  if(taEl)taEl.addEventListener("input",syncRenderBtn);
  var bgSel=$("wSvgBg");
  if(bgSel)bgSel.addEventListener("change",function(){var c=$("wSvgBgColorWrap");if(c)c.hidden=bgSel.value!=="custom";});
  var wSel=$("wSvgW");
  if(wSel)wSel.addEventListener("change",function(){var c=$("wSvgCustomWrap");if(c)c.hidden=wSel.value!=="custom";});
  $("wSvgRender").addEventListener("click",render);
  syncRenderBtn();
}

function initWhiteboard(){
  if(window.__widgetInit&&window.__widgetInit["whiteboard"]&&document.getElementById("whiteboardRoot")){window.__widgetInit["whiteboard"]();return;}
  var cv=$("wWbCanvas");if(!cv)return;
  var ctx=cv.getContext("2d");
  ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);
  ctx.lineCap="round";ctx.lineJoin="round";
  var drawing=false,last=null,erase=false;
  function pos(e){
    var r=cv.getBoundingClientRect();
    var x=(e.touches?e.touches[0].clientX:e.clientX),y=(e.touches?e.touches[0].clientY:e.clientY);
    return {x:(x-r.left)*cv.width/r.width,y:(y-r.top)*cv.height/r.height};
  }
  function start(e){drawing=true;last=pos(e);e.preventDefault();}
  function move(e){
    if(!drawing)return;e.preventDefault();
    var p=pos(e);
    ctx.strokeStyle=erase?"#ffffff":(($("wWbColor")&&$("wWbColor").value)||"#26190e");
    ctx.lineWidth=erase?26:(parseInt(($("wWbSize")&&$("wWbSize").value)||"4",10)||4);
    ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();
    last=p;
  }
  function end(){drawing=false;}
  cv.addEventListener("mousedown",start);cv.addEventListener("mousemove",move);window.addEventListener("mouseup",end);
  cv.addEventListener("touchstart",start,{passive:false});cv.addEventListener("touchmove",move,{passive:false});cv.addEventListener("touchend",end);
  WIDGET.stops.push(function(){window.removeEventListener("mouseup",end);});
  $("wWbErase").addEventListener("click",function(){erase=!erase;this.textContent=erase?"Eraser: on":"Eraser";this.classList.toggle("on",erase);});
  $("wWbClear").addEventListener("click",function(){ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);});
  $("wWbDl").addEventListener("click",function(){cv.toBlob(function(b){if(b)dlBlob(b,"whiteboard.png");},"image/png");});
}
function mdToHtml(md){
  function escH(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
  function inline(s){
    s=escH(s);
    s=s.replace(/`([^`]+)`/g,"<code>$1</code>");
    s=s.replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>");
    s=s.replace(/(^|[^*])\*([^*\n]+)\*/g,"$1<em>$2</em>");
    s=s.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
    return s;
  }
  var lines=md.split("\n"),out=[],i=0,inCode=false,codeBuf=[];
  function flushCode(){out.push("<pre><code>"+escH(codeBuf.join("\n"))+"</code></pre>");codeBuf=[];}
  while(i<lines.length){
    var ln=lines[i];
    if(/^\s*```/.test(ln)){if(inCode){flushCode();inCode=false;}else inCode=true;i++;continue;}
    if(inCode){codeBuf.push(ln);i++;continue;}
    if(/^\s*$/.test(ln)){i++;continue;}
    var h=ln.match(/^(#{1,4})\s+(.*)$/);
    if(h){out.push("<h"+h[1].length+">"+inline(h[2])+"</h"+h[1].length+">");i++;continue;}
    if(/^\s*(-{3,}|\*{3,})\s*$/.test(ln)){out.push("<hr>");i++;continue;}
    if(/^\s*>\s?/.test(ln)){var qb=[];while(i<lines.length&&/^\s*>\s?/.test(lines[i])){qb.push(lines[i].replace(/^\s*>\s?/,""));i++;}out.push("<blockquote>"+inline(qb.join(" "))+"</blockquote>");continue;}
    if(/^\|.*\|\s*$/.test(ln)&&i+1<lines.length&&/^\|[\s:|-]+\|\s*$/.test(lines[i+1])){
      var head=ln.split("|").slice(1,-1).map(function(c){return "<th>"+inline(c.trim())+"</th>";}).join("");i+=2;var rows=[];
      while(i<lines.length&&/^\|.*\|\s*$/.test(lines[i])){rows.push("<tr>"+lines[i].split("|").slice(1,-1).map(function(c){return "<td>"+inline(c.trim())+"</td>";}).join("")+"</tr>");i++;}
      out.push("<table><thead><tr>"+head+"</tr></thead><tbody>"+rows.join("")+"</tbody></table>");continue;
    }
    if(/^\s*[-*]\s+/.test(ln)||/^\s*\d+[.)]\s+/.test(ln)){
      var ordered=/^\s*\d+[.)]\s+/.test(ln),items=[];
      while(i<lines.length&&(/^\s*[-*]\s+/.test(lines[i])||/^\s*\d+[.)]\s+/.test(lines[i]))){items.push("<li>"+inline(lines[i].replace(/^\s*(?:[-*]|\d+[.)])\s+/,""))+"</li>");i++;}
      out.push((ordered?"<ol>":"<ul>")+items.join("")+(ordered?"</ol>":"</ul>"));continue;
    }
    var pb=[ln];i++;
    while(i<lines.length&&!/^\s*$/.test(lines[i])&&!/^(#{1,4})\s/.test(lines[i])&&!/^\s*```/.test(lines[i])&&!/^\s*[-*]\s+/.test(lines[i])&&!/^\s*>\s?/.test(lines[i])){pb.push(lines[i]);i++;}
    out.push("<p>"+inline(pb.join(" "))+"</p>");
  }
  if(inCode)flushCode();
  return out.join("\n");
}
function qrBuild(){
  var text=($("toolInput")&&$("toolInput").value)||"";
  if(!text.trim())return null;
  if(typeof qrcode==="undefined")return null;
  var ec=($("qrEc")&&$("qrEc").value)||"M";
  try{var qr=qrcode(0,ec);qr.addData(text,"Byte");qr.make();return qr;}catch(e){return null;}
}
function qrRender(){
  var cv=$("qrCanvas");if(!cv)return null;
  var qr=qrBuild();var ctx=cv.getContext("2d");
  if(!qr){ctx.fillStyle="#fff";ctx.fillRect(0,0,cv.width,cv.height);ctx.fillStyle="#8a7a63";ctx.font="600 15px Inter, sans-serif";ctx.textAlign="center";ctx.fillText("Too long for a QR code at this level",cv.width/2,cv.height/2);var m0=$("qrMeta");if(m0)m0.textContent="";return null;}
  var n=qr.getModuleCount(),margin=parseInt(($("qrMargin")&&$("qrMargin").value)||"4",10),total=n+margin*2;
  var cell=Math.max(1,Math.floor(cv.width/total)),size=cell*total;
  if(cv.width!==size){cv.width=size;cv.height=size;}
  var fg=($("qrFg")&&$("qrFg").value)||"#111111",bg=($("qrBg")&&$("qrBg").value)||"#ffffff";
  ctx.fillStyle=bg;ctx.fillRect(0,0,size,size);ctx.fillStyle=fg;
  for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(qr.isDark(r,c))ctx.fillRect((c+margin)*cell,(r+margin)*cell,cell,cell);
  var meta=$("qrMeta");if(meta)meta.textContent="Version "+Math.round((n-17)/4)+" · "+n+"×"+n+" modules · "+(($("toolInput")&&$("toolInput").value)||"").length+" characters";
  return {version:Math.round((n-17)/4),modules:n};
}
function qrSvgString(){
  var qr=qrBuild();if(!qr)return null;
  var n=qr.getModuleCount(),margin=parseInt(($("qrMargin")&&$("qrMargin").value)||"4",10),total=n+margin*2;
  var fg=($("qrFg")&&$("qrFg").value)||"#111111",bg=($("qrBg")&&$("qrBg").value)||"#ffffff";
  var d="";
  for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(qr.isDark(r,c))d+="M"+(c+margin)+" "+(r+margin)+"h1v1h-1z";
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+total+" "+total+'" width="1024" height="1024"><rect width="100%" height="100%" fill="'+bg+'"/><path d="'+d+'" fill="'+fg+'"/></svg>';
}
function initQrCode(){
  var cv=$("qrCanvas");if(!cv)return;
  function again(){qrRender();}
  var ti=$("toolInput");if(ti)ti.addEventListener("input",again);
  ["qrEc","qrMargin","qrFg","qrBg","qrSize"].forEach(function(id){var el=$(id);if(el)el.addEventListener("input",again);if(el)el.addEventListener("change",again);});
  var bp=$("qrDlPng");if(bp)bp.addEventListener("click",function(){
    var qr=qrBuild();if(!qr){toast("Nothing to download yet — enter text first.");return;}
    var size=parseInt(($("qrSize")&&$("qrSize").value)||"512",10);
    var off=document.createElement("canvas");off.width=size;off.height=size;
    var n=qr.getModuleCount(),margin=parseInt(($("qrMargin")&&$("qrMargin").value)||"4",10),total=n+margin*2,cell=size/total;
    var x=off.getContext("2d");x.fillStyle=($("qrBg")&&$("qrBg").value)||"#ffffff";x.fillRect(0,0,size,size);x.fillStyle=($("qrFg")&&$("qrFg").value)||"#111111";
    for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(qr.isDark(r,c))x.fillRect(Math.floor((c+margin)*cell),Math.floor((r+margin)*cell),Math.ceil(cell),Math.ceil(cell));
    off.toBlob(function(b){if(b)dlBlob(b,"qr-code.png");},"image/png");
  });
  var bs=$("qrDlSvg");if(bs)bs.addEventListener("click",function(){
    var s=qrSvgString();if(!s){toast("Nothing to download yet — enter text first.");return;}
    dlBlob(new Blob([s],{type:"image/svg+xml"}),"qr-code.svg");
  });
  qrRender();
}
function gradCss(){
  var type=($("grType")&&$("grType").value)||"linear";
  var ang=parseFloat(($("grAngle")&&$("grAngle").value)||"90")||0;
  function stop(id,pid){var col=($(id)&&$(id).value)||"#000000";var pos=parseFloat(($(pid)&&$(pid).value));return {col:col,pos:isNaN(pos)?null:Math.max(0,Math.min(100,pos))};}
  var s1=stop("grA","grAP"),s2=stop("grB","grBP"),s3=stop("grC","grCP");
  var stops=[s1,s2];if($("grUseC")&&$("grUseC").checked)stops.push(s3);
  var parts=stops.map(function(s,i){var p=s.pos;if(p===null)p=Math.round(i*(100/(stops.length-1)));return s.col+" "+p+"%";});
  if(type==="radial")return "radial-gradient(circle, "+parts.join(", ")+")";
  if(type==="conic")return "conic-gradient(from "+ang+"deg, "+parts.join(", ")+")";
  return "linear-gradient("+ang+"deg, "+parts.join(", ")+")";
}
function initGradient(){
  var prev=$("grPrev");if(!prev)return;
  function again(){var css=gradCss();prev.style.background=css;var out=$("toolOutput");if(out)out.value="background: "+css+";\n\n/* Tailwind arbitrary value: */\nbg-["+css.replace(/ /g,"_")+"]\n\n/* SVG-friendly data URI: */\nbackground-image: url(\"data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+(($("grA")&&$("grA").value)||"#000")+'"/><stop offset="1" stop-color="'+(($("grB")&&$("grB").value)||"#fff")+'"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/></svg>')+"\");";}
  ["grType","grAngle","grA","grAP","grB","grBP","grC","grCP","grUseC"].forEach(function(id){var el=$(id);if(el){el.addEventListener("input",again);el.addEventListener("change",again);}});
  Array.prototype.forEach.call(document.querySelectorAll("[data-grpreset]"),function(b){
    b.addEventListener("click",function(){
      var p=b.getAttribute("data-grpreset").split("|");
      if($("grA"))$("grA").value=p[0];if($("grB"))$("grB").value=p[1];
      if(p[2]){if($("grC"))$("grC").value=p[2];if($("grUseC"))$("grUseC").checked=true;}
      again();
    });
  });
  again();
}
function initMarkdown(){
  function render(){var p=$("mdPrev");if(p)p.innerHTML=mdToHtml($("toolInput").value||"");}
  $("toolInput").addEventListener("input",render);
  render();
}
function initPlayground(){
  $("pgPreviewRun").addEventListener("click",function(){
    var html=($("pgHtml")&&$("pgHtml").value)||"",css=($("pgCss")&&$("pgCss").value)||"",js=($("pgJs")&&$("pgJs").value)||"";
    var doc="<!doctype html><html><head><style>"+css.replace(/<\/style/gi,"<\\/style")+"</style></head><body>"+html+"<script>"+js.replace(/<\/script/gi,"<\\/script")+"<\/script></body></html>";
    $("pgFrame").srcdoc=doc;
  });
  setTimeout(function(){var b=$("pgPreviewRun");if(b)b.click();},60);
}
function parseCsvText(text){
  var rows=[],row=[],cur="",inQ=false,i,c;
  for(i=0;i<text.length;i++){
    c=text[i];
    if(inQ){
      if(c==='"'){if(text[i+1]==='"'){cur+='"';i++;}else inQ=false;}
      else cur+=c;
    }else if(c==='"')inQ=true;
    else if(c===","){row.push(cur);cur="";}
    else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(cur);cur="";rows.push(row);row=[];}
    else cur+=c;
  }
  if(cur.length||row.length){row.push(cur);rows.push(row);}
  return rows.filter(function(r){return r.length>1||(r.length===1&&r[0].trim()!=="");});
}
function csvCellEsc(v){return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
function initCsvEd(){
  var btn=$("csvExport");
  if(btn)btn.addEventListener("click",function(){
    var grid=$("csvGrid");if(!grid)return;
    var trs=grid.querySelectorAll("tr"),lines=[];
    trs.forEach(function(tr){
      var cells=[];
      tr.querySelectorAll("input").forEach(function(inp){cells.push(csvCellEsc(inp.value));});
      lines.push(cells.join(","));
    });
    $("toolOutput").value=lines.join("\n");
    setMsg("Grid exported to the output box — copy or download it from there.",true);
  });
  var add=$("csvAddRow");
  if(add)add.addEventListener("click",function(){
    var grid=$("csvGrid");if(!grid||!grid.rows.length)return;
    var n=grid.rows[0].cells.length,tr=grid.insertRow(-1);
    for(var i=0;i<n;i++){var td=tr.insertCell(-1);td.innerHTML='<input type="text" value="">';}
  });
}
function renderCsvGrid(rows){
  var grid=$("csvGrid");if(!grid)return;
  var w=Math.max.apply(null,rows.map(function(r){return r.length;}));
  grid.innerHTML=rows.map(function(r){
    var cells="";
    for(var i=0;i<w;i++)cells+='<td><input type="text" value="'+esc((r[i]!==undefined?r[i]:"")).replace(/"/g,"&quot;")+'"></td>';
    return "<tr>"+cells+"</tr>";
  }).join("");
}
function initWhatsapp(){
  var btn=$("waDl");
  if(btn)btn.addEventListener("click",function(){
    var cv=$("waCanvas");if(!cv||!cv.width)return;
    cv.toBlob(function(b){if(b)dlBlob(b,"whatsapp-mockup.png");});
  });
}
function renderWhatsapp(lines){
  var cv=$("waCanvas");if(!cv)return;
  var W=440,PAD=18,BW=300,ctx=cv.getContext("2d");
  ctx.font="15px Inter, sans-serif";
  function wrap(text,maxW){
    var words=text.split(/\s+/),rows=[],cur="";
    words.forEach(function(wd){
      var t=cur?cur+" "+wd:wd;
      if(ctx.measureText(t).width>maxW&&cur){rows.push(cur);cur=wd;}else cur=t;
    });
    if(cur)rows.push(cur);
    return rows.length?rows:[""];
  }
  var items=lines.map(function(l){
    var out=/^>\s?/.test(l),txt=l.replace(/^>\s?/,""),name="";
    if(!out){var m=txt.match(/^([^:]{1,24}):\s+(.*)$/);if(m){name=m[1];txt=m[2];}}
    var rows=wrap(txt,BW-28);
    return {out:out,txt:txt,name:name,rows:rows,h:rows.length*21+(name?20:0)+22};
  });
  var H=64+items.reduce(function(a,b){return a+b.h+10;},0)+10;
  cv.width=W;cv.height=H;
  ctx.fillStyle="#ece5dd";ctx.fillRect(0,0,W,H);
  ctx.fillStyle="#075e54";ctx.fillRect(0,0,W,54);
  ctx.fillStyle="#fff";ctx.font="700 16px Inter, sans-serif";ctx.fillText("Chat preview",PAD,33);
  ctx.font="12px Inter, sans-serif";ctx.fillStyle="#cfe8e3";ctx.fillText("online",PAD+118,33);
  var y=64;
  function rr(x,yy,w,h,r){ctx.beginPath();ctx.moveTo(x+r,yy);ctx.arcTo(x+w,yy,x+w,yy+h,r);ctx.arcTo(x+w,yy+h,x,yy+h,r);ctx.arcTo(x,yy+h,x,yy,r);ctx.arcTo(x,yy,x+w,yy,r);ctx.closePath();}
  items.forEach(function(it){
    var w=Math.min(BW,Math.max(90,Math.max.apply(null,it.rows.map(function(r){return ctx.measureText(r).width;}))+(it.name?ctx.measureText(it.name).width:0)+28));
    var x=it.out?W-PAD-w:PAD;
    ctx.fillStyle=it.out?"#d9f7c5":"#ffffff";rr(x,y,w,it.h,10);ctx.fill();
    var ty=y+16;
    ctx.font="15px Inter, sans-serif";
    if(it.name){ctx.fillStyle="#e91e63";ctx.font="700 12.5px Inter, sans-serif";ctx.fillText(it.name,x+14,ty);ty+=19;ctx.font="15px Inter, sans-serif";}
    ctx.fillStyle="#111";
    it.rows.forEach(function(r){ctx.fillText(r,x+14,ty+4);ty+=21;});
    ctx.fillStyle="#8a8a8a";ctx.font="11px Inter, sans-serif";
    ctx.fillText(it.out?"09:41 \u2713\u2713":"09:41",x+w-52,y+it.h-8);
    ctx.font="15px Inter, sans-serif";
    y+=it.h+10;
  });
}
function wavBlobFromBuffer(buf){
  var nCh=Math.min(2,buf.numberOfChannels),len=buf.length,sr=buf.sampleRate;
  var chans=[],i;
  for(i=0;i<nCh;i++)chans.push(buf.getChannelData(i));
  var bytes=44+len*nCh*2,ab=new ArrayBuffer(bytes),v=new DataView(ab);
  function ws(off,s){for(var j=0;j<s.length;j++)v.setUint8(off+j,s.charCodeAt(j));}
  ws(0,"RIFF");v.setUint32(4,bytes-8,true);ws(8,"WAVE");ws(12,"fmt ");v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,nCh,true);v.setUint32(24,sr,true);v.setUint32(28,sr*nCh*2,true);
  v.setUint16(32,nCh*2,true);v.setUint16(34,16,true);ws(36,"data");v.setUint32(40,len*nCh*2,true);
  var off=44;
  for(i=0;i<len;i++)for(var c=0;c<nCh;c++){var x=Math.max(-1,Math.min(1,chans[c][i]));v.setInt16(off,x<0?x*32768:x*32767,true);off+=2;}
  return new Blob([ab],{type:"audio/wav"});
}
function audioCtxDecode(file){
  var AC=window.AudioContext||window.webkitAudioContext;
  var ctx=new AC();
  return file.arrayBuffer().then(function(ab){return ctx.decodeAudioData(ab);}).then(function(buf){return {ctx:ctx,buf:buf};});
}
function runAudioTool(mode,files){
  fileBusy(true);fileMsg("Decoding audio…",true);
  function done(blob,name,note){
    fileBusy(false);
    dlBlob(blob,name);
    $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(note)+"</pre>";
    fileMsg("Done — your WAV is ready — tap the Download button below to save it.",true);
  }
  function fail(e){fileBusy(false);fileMsg(e.message||String(e),false);}
  if(mode==="merge"){
    if(files.length<2){fileBusy(false);fileMsg("Choose at least two audio files to merge.",false);return;}
    var AC=window.AudioContext||window.webkitAudioContext,ctx=new AC();
    Promise.all(Array.prototype.map.call(files,function(f){return f.arrayBuffer().then(function(ab){return ctx.decodeAudioData(ab);});})).then(function(bufs){
      var sr=Math.max.apply(null,bufs.map(function(b){return b.sampleRate;})),nCh=Math.max.apply(null,bufs.map(function(b){return b.numberOfChannels;}));
      var chain=Promise.resolve(),rendered=[];
      bufs.forEach(function(b){
        chain=chain.then(function(){
          if(b.sampleRate===sr&&b.numberOfChannels===nCh){rendered.push(b);return null;}
          var off=new OfflineAudioContext(nCh,Math.ceil(b.duration*sr),sr),src=off.createBufferSource();
          src.buffer=b;src.connect(off.destination);src.start();
          return off.startRendering().then(function(r){rendered.push(r);});
        });
      });
      return chain.then(function(){
        var total=rendered.reduce(function(a,b){return a+b.length;},0);
        var out=ctx.createBuffer(nCh,total,sr),off2=0;
        rendered.forEach(function(b){
          for(var c=0;c<nCh;c++){var src=b.getChannelData(Math.min(c,b.numberOfChannels-1)),dst=out.getChannelData(c);dst.set(src,off2);}
          off2+=b.length;
        });
        done(wavBlobFromBuffer(out),"merged.wav","Merged "+files.length+" files into one WAV · "+(total/sr).toFixed(1)+" s · "+sr+" Hz · "+nCh+" channel(s). Sources are joined end-to-end at full quality (WAV is uncompressed, so the file can be large).");
      });
    }).catch(fail);
    return;
  }
  audioCtxDecode(files[0]).then(function(res){
    var buf=res.buf,ctx=res.ctx,sr=buf.sampleRate;
    if(mode==="trim"){
      var s=parseFloat(($("atStart")&&$("atStart").value)||"0")||0,e=parseFloat(($("atEnd")&&$("atEnd").value)||"")||buf.duration;
      if(s<0)s=0;if(e>buf.duration)e=buf.duration;
      if(e<=s)throw new Error("End time must be after the start time (file is "+buf.duration.toFixed(1)+" s long).");
      var a=Math.floor(s*sr),b=Math.floor(e*sr),out=ctx.createBuffer(buf.numberOfChannels,b-a,sr),c;
      for(c=0;c<buf.numberOfChannels;c++)out.getChannelData(c).set(buf.getChannelData(c).subarray(a,b));
      done(wavBlobFromBuffer(out),"trimmed.wav","Trimmed "+s.toFixed(2)+"s \u2192 "+e.toFixed(2)+"s ("+(e-s).toFixed(2)+" s kept of "+buf.duration.toFixed(2)+" s) · exported as WAV.");
    }else if(mode==="reverse"){
      var out2=ctx.createBuffer(buf.numberOfChannels,buf.length,sr),c2;
      for(c2=0;c2<buf.numberOfChannels;c2++){var src=buf.getChannelData(c2),dst=out2.getChannelData(c2);for(var i=0;i<buf.length;i++)dst[i]=src[buf.length-1-i];}
      done(wavBlobFromBuffer(out2),"reversed.wav","Reversed "+buf.duration.toFixed(1)+" s of audio · exported as WAV. (Backwards speech and music — the classic effect, done locally.)");
    }else if(mode==="speed"){
      var rate=parseFloat(($("asRate")&&$("asRate").value)||"1.25")||1.25;
      var off=new OfflineAudioContext(buf.numberOfChannels,Math.ceil(buf.length/rate),sr),src2=off.createBufferSource();
      src2.buffer=buf;src2.playbackRate.value=rate;src2.connect(off.destination);src2.start();
      return off.startRendering().then(function(r){done(wavBlobFromBuffer(r),"speed-"+rate+"x.wav","Played at "+rate+"\u00d7 — new duration "+r.duration.toFixed(1)+" s (was "+buf.duration.toFixed(1)+" s). This is resampling: pitch shifts with speed, like speeding up a tape.");});
    }else if(mode==="volume"){
      var gainPct=parseFloat(($("avGain")&&$("avGain").value)||"150")||150;
      var fi=parseFloat(($("avFadeIn")&&$("avFadeIn").value)||"0")||0,fo=parseFloat(($("avFadeOut")&&$("avFadeOut").value)||"0")||0;
      var off3=new OfflineAudioContext(buf.numberOfChannels,buf.length,sr),src3=off3.createBufferSource(),g=off3.createGain(),peak=gainPct/100;
      src3.buffer=buf;
      var t0=0,tEnd=buf.duration;
      if(fi>0){g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(Math.max(peak,0.0002),t0+Math.min(fi,tEnd));}
      else g.gain.setValueAtTime(peak,t0);
      if(fo>0){g.gain.setValueAtTime(peak,Math.max(t0,tEnd-Math.min(fo,tEnd)));g.gain.exponentialRampToValueAtTime(0.0001,tEnd);}
      src3.connect(g);g.connect(off3.destination);src3.start();
      return off3.startRendering().then(function(r){done(wavBlobFromBuffer(r),"volume.wav","Volume set to "+gainPct+"%"+(fi?" · fade-in "+fi+" s":"")+(fo?" · fade-out "+fo+" s":"")+" · exported as WAV. Above 100% can clip on loud passages — that distortion is real, not a bug.");});
    }else if(mode==="pitch"){
      var semi=parseFloat(($("apSemi")&&$("apSemi").value)||"2")||0;
      if(!semi)throw new Error("Pick a pitch shift other than 0.");
      var ratio=Math.pow(2,semi/12);
      var offP=new OfflineAudioContext(buf.numberOfChannels,Math.ceil(buf.length/ratio),sr),srcP=offP.createBufferSource();
      srcP.buffer=buf;srcP.playbackRate.value=ratio;srcP.connect(offP.destination);srcP.start();
      return offP.startRendering().then(function(pitched){
        var nCh=pitched.numberOfChannels,outP=ctx.createBuffer(nCh,buf.length,sr);
        for(var cP=0;cP<nCh;cP++){var stretched=olaStretch(pitched.getChannelData(cP),ratio);var dst=outP.getChannelData(cP);dst.set(stretched.subarray(0,Math.min(buf.length,stretched.length)));}
        done(wavBlobFromBuffer(outP),"pitch-"+semi+"st.wav","Pitch shifted "+(semi>0?"+":"")+semi+" semitones (ratio "+ratio.toFixed(3)+"×) with duration restored to "+buf.duration.toFixed(1)+" s by overlap-add time-stretch · exported as WAV.");
      });
    }else if(mode==="normalize"){
      var spec=(($("anTarget")&&$("anTarget").value)||"peak:-1").split(":"),nMode=spec[0],nDb=parseFloat(spec[1])||-1;
      var chans=[];for(var cN=0;cN<buf.numberOfChannels;cN++)chans.push(buf.getChannelData(cN));
      var st=audioStats(chans),gain=normalizeGain(st,nMode,nDb);
      var outN=ctx.createBuffer(buf.numberOfChannels,buf.length,sr);
      for(var cN2=0;cN2<buf.numberOfChannels;cN2++){var srcN=chans[cN2],dstN=outN.getChannelData(cN2);for(var iN=0;iN<buf.length;iN++){var v=srcN[iN]*gain;dstN[iN]=Math.max(-1,Math.min(1,v));}}
      var stAfter=audioStats([outN.getChannelData(0)]);
      done(wavBlobFromBuffer(outN),"normalised.wav","Normalised ("+nMode+" → "+nDb+" dB, gain ×"+gain.toFixed(3)+"). Before: peak "+audioDb(st.peak)+" dB · RMS "+audioDb(st.rms)+" dB. After (ch 1): peak "+audioDb(stAfter.peak)+" dB · RMS "+audioDb(stAfter.rms)+" dB · exported as WAV.");
    }else if(mode==="tempo"){
      var tRate=parseFloat(($("atRate")&&$("atRate").value)||"1.25")||1.25;
      var nChT=buf.numberOfChannels,outT=ctx.createBuffer(nChT,Math.max(1,Math.round(buf.length/tRate)),sr);
      for(var cT=0;cT<nChT;cT++){var stT=olaStretch(buf.getChannelData(cT),1/tRate);outT.getChannelData(cT).set(stT.subarray(0,outT.length));}
      done(wavBlobFromBuffer(outT),"tempo-"+tRate+"x.wav","Tempo changed to "+tRate+"× with pitch preserved (overlap-add time-stretch, the same engine the Pitch Shifter uses in reverse). New duration "+outT.duration.toFixed(1)+" s (was "+buf.duration.toFixed(1)+" s) · exported as WAV. Extreme rates smear transients — that is the algorithm, not a bug.");
    }else if(mode==="silence"){
      var thDb=parseFloat(($("asThresh")&&$("asThresh").value)||"-45")||-45;
      var minSil=parseFloat(($("asMinSil")&&$("asMinSil").value)||"0.6")||0.6;
      var keepPad=parseFloat(($("asPad")&&$("asPad").value)||"0.1")||0.1;
      var thAmp=Math.pow(10,thDb/20),winS=Math.floor(sr*0.02),minSilSamp=Math.floor(minSil*sr),padSamp=Math.floor(keepPad*sr);
      var mono=buf.getChannelData(0),loud=[];
      for(var wI=0;wI<mono.length;wI+=winS){var mx=0;for(var wJ=wI;wJ<Math.min(mono.length,wI+winS);wJ++){var av=Math.abs(mono[wJ]);if(av>mx)mx=av;}loud.push(mx>=thAmp?1:0);}
      var keepRanges=[],segStart=null;
      for(var wK=0;wK<=loud.length;wK++){
        var isLoud=wK<loud.length?loud[wK]===1:false;
        if(isLoud&&segStart===null)segStart=wK*winS;
        if(!isLoud&&segStart!==null){
          var runLen=0,wM=wK;while(wM<loud.length&&loud[wM]===0){runLen++;wM++;}
          if(wM>=loud.length||runLen*winS>=minSilSamp){keepRanges.push([Math.max(0,segStart-padSamp),Math.min(buf.length,wK*winS+padSamp)]);segStart=null;wK=wM-1;}
        }
      }
      if(!keepRanges.length)throw new Error("Everything in this file is below "+thDb+" dB — raise the threshold (e.g. -30 dB) or check the file.");
      var totalK=keepRanges.reduce(function(a,r){return a+(r[1]-r[0]);},0);
      var outS=ctx.createBuffer(buf.numberOfChannels,totalK,sr);
      for(var cS=0;cS<buf.numberOfChannels;cS++){var srcS=buf.getChannelData(cS),dstS=outS.getChannelData(cS),offS=0;keepRanges.forEach(function(r){dstS.set(srcS.subarray(r[0],r[1]),offS);offS+=r[1]-r[0];});}
      done(wavBlobFromBuffer(outS),"silence-removed.wav","Removed the silences below "+thDb+" dB that lasted "+minSil+" s or more ("+keepRanges.length+" sounding section(s) kept, "+keepPad+" s of padding each side). "+buf.duration.toFixed(1)+" s → "+outS.duration.toFixed(1)+" s · exported as WAV.");
    }else if(mode==="channels"){
      var opC=($("acOp")&&$("acOp").value)||"mono";
      var outCh=(opC==="stereo")?2:(opC==="mono"?1:buf.numberOfChannels);
      var outC=ctx.createBuffer(outCh,buf.length,sr);
      var L=buf.getChannelData(0),R=buf.numberOfChannels>1?buf.getChannelData(1):buf.getChannelData(0);
      if(opC==="mono"){var dM=outC.getChannelData(0);for(var iM=0;iM<buf.length;iM++)dM[iM]=(L[iM]+R[iM])/2;}
      else if(opC==="stereo"){outC.getChannelData(0).set(L);outC.getChannelData(1).set(L);}
      else if(opC==="swap"){outC.getChannelData(0).set(R);if(outCh>1)outC.getChannelData(1).set(L);}
      else if(opC==="left"){outC.getChannelData(0).set(L);if(outCh>1)outC.getChannelData(1).set(L);}
      else if(opC==="right"){outC.getChannelData(0).set(R);if(outCh>1)outC.getChannelData(1).set(R);}
      var opLabel={mono:"Mixed down to mono (L+R averaged)",stereo:"Mono duplicated to stereo (left channel on both sides)",swap:"Channels swapped (L ↔ R)",left:"Left channel only (on both sides)",right:"Right channel only (on both sides)"}[opC];
      done(wavBlobFromBuffer(outC),"channels.wav",opLabel+" · "+buf.duration.toFixed(1)+" s · exported as WAV.");
    }else if(mode==="towav"){
      var targetSr=parseInt(($("awRate")&&$("awRate").value)||"0",10)||sr;
      if(targetSr===sr){done(wavBlobFromBuffer(buf),"converted.wav","Decoded and re-exported as WAV (16-bit PCM) at the source rate "+sr+" Hz · "+buf.numberOfChannels+" channel(s) · "+buf.duration.toFixed(1)+" s. WAV is uncompressed, so the file is bigger than the source — that is expected.");}
      else{
        var offW=new OfflineAudioContext(buf.numberOfChannels,Math.ceil(buf.duration*targetSr),targetSr),srcW=offW.createBufferSource();
        srcW.buffer=buf;srcW.connect(offW.destination);srcW.start();
        return offW.startRendering().then(function(r){done(wavBlobFromBuffer(r),"converted-"+targetSr+"hz.wav","Converted to WAV (16-bit PCM) resampled to "+targetSr+" Hz · "+r.numberOfChannels+" channel(s) · "+r.duration.toFixed(1)+" s.");});
      }
    }else if(mode==="inspect"){
      var f0=files[0],chansI=[];for(var cI=0;cI<buf.numberOfChannels;cI++)chansI.push(buf.getChannelData(cI));
      var stI=audioStats(chansI);
      var linesI=["File: "+f0.name,"Format (browser-reported): "+(f0.type||"unknown"),"Size: "+(f0.size/1024).toFixed(1)+" KB","Duration: "+buf.duration.toFixed(2)+" s","Sample rate: "+sr+" Hz","Channels: "+buf.numberOfChannels+(buf.numberOfChannels===1?" (mono)":buf.numberOfChannels===2?" (stereo)":""),"Peak level: "+audioDb(stI.peak)+" dB","RMS level: "+audioDb(stI.rms)+" dB","Approx. bitrate (from file size): "+Math.round(f0.size*8/Math.max(buf.duration,0.01)/1000)+" kbps"];
      fileBusy(false);
      $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(linesI.join("\n"))+"</pre>";
      fileMsg("Done — audio inspected locally.",true);
    }else if(mode==="waveform"){
      var W2=960,H2=220,cvW=document.createElement("canvas");cvW.width=W2;cvW.height=H2;
      var ctxW=cvW.getContext("2d");ctxW.fillStyle="#171310";ctxW.fillRect(0,0,W2,H2);
      var ch0=buf.getChannelData(0),step=Math.max(1,Math.floor(ch0.length/W2));
      ctxW.fillStyle="#3ecf8f";
      for(var xW=0;xW<W2;xW++){var mn=1,mxx=-1;for(var sW=0;sW<step;sW+=Math.max(1,Math.floor(step/32))){var vW=ch0[xW*step+sW]||0;if(vW<mn)mn=vW;if(vW>mxx)mxx=vW;}
        var y1=(1-(mxx+1)/2)*H2,y2=(1-(mn+1)/2)*H2;ctxW.fillRect(xW,y1,1,Math.max(1,y2-y1));}
      ctxW.fillStyle="rgba(255,255,255,.35)";ctxW.fillRect(0,H2/2,W2,1);
      fileBusy(false);
      $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Waveform — '+esc(files[0].name)+' · '+buf.duration.toFixed(1)+' s · '+sr+' Hz · channel 1</p>';
      cvW.style.width="100%";cvW.style.borderRadius="12px";cvW.style.border="2px solid var(--ink)";
      $("fileResult").appendChild(cvW);
      cvW.toBlob(function(bW){if(bW){var uW=URL.createObjectURL(bW);$("fileResult").innerHTML+='<div class="actions"><a class="act" style="text-decoration:none" href="'+uW+'" download="waveform.png">Download waveform PNG</a></div>';}});
      fileMsg("Done — waveform rendered locally.",true);
    }
  }).catch(fail);
}
function runImageMode2(f,mode,msg){
  var url=URL.createObjectURL(f),im=new Image();
  im.onload=function(){
    function finish(cv,name,label){
      cv.toBlob(function(blob){
        if(!blob){msg.textContent="This browser could not produce that image.";msg.className="msg err";return;}
        var out=URL.createObjectURL(blob);
        var outName=spImgName(f,name);
        spImgResult({file:f,blob:blob,name:outName,previewUrl:out,previewAlt:label,
          title:label+" — "+outName+" is ready",
          lines:[spImgSummary(f,im.width,im.height,blob,cv.width,cv.height)]});
        msg.textContent="Done — use the Download bar below.";msg.className="msg ok";URL.revokeObjectURL(url);
      },"image/png");
    }
    function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
    if(mode==="meme"){
      var topT=(($("mmTop")&&$("mmTop").value)||"").trim(),botT=(($("mmBottom")&&$("mmBottom").value)||"").trim();
      if(!topT&&!botT){msg.textContent="Type the top or bottom text first — the live preview shows the fit as you type.";msg.className="msg err";URL.revokeObjectURL(url);return;}
      finish(spB5Render("meme",im,1),"meme.png","Meme");
    }else if(mode==="browsermock"){    }else if(mode==="browsermock"){
      var W=Math.min(1100,Math.max(480,im.width)),barH=46,scale=W/im.width,H=Math.round(im.height*scale)+barH;
      var cv2=document.createElement("canvas");cv2.width=W;cv2.height=H;
      var c2=cv2.getContext("2d");
      c2.fillStyle="#e8e2d2";rr(c2,0,0,W,H,14);c2.fill();
      c2.drawImage(im,0,barH,W,H-barH);
      c2.fillStyle="#f4efe2";rr(c2,0,0,W,barH+12,14);c2.fill();c2.fillRect(0,barH-6,W,18);
      ["#f2517c","#ffcf4d","#3ecf6f"].forEach(function(col,i){c2.fillStyle=col;c2.beginPath();c2.arc(24+i*24,barH/2,7,0,7);c2.fill();});
      var urlTxt=(($("mkUrl")&&$("mkUrl").value)||"your-site.com").replace(/^https?:\/\//,"");
      c2.fillStyle="#fff";rr(c2,110,9,W-220,barH-18,9);c2.fill();
      c2.fillStyle="#6b573f";c2.font="600 14px Inter, sans-serif";c2.textAlign="center";c2.fillText(urlTxt,W/2,barH/2+5);
      c2.strokeStyle="#26190e";c2.lineWidth=3;rr(c2,1.5,1.5,W-3,H-3,14);c2.stroke();
      finish(cv2,"browser-mockup.png","Browser mockup");
    }else if(mode==="phonemock"){
      var PW=420,PH=840,cv3=document.createElement("canvas");cv3.width=PW;cv3.height=PH;
      var c3=cv3.getContext("2d");
      c3.fillStyle="#111";rr(c3,0,0,PW,PH,52);c3.fill();
      var ix=14,iy=14,iw=PW-28,ih=PH-28,sc=Math.max(iw/im.width,ih/im.height);
      c3.save();rr(c3,ix,iy,iw,ih,40);c3.clip();
      c3.drawImage(im,ix+(iw-im.width*sc)/2,iy+(ih-im.height*sc)/2,im.width*sc,im.height*sc);
      c3.restore();
      c3.fillStyle="#111";rr(c3,PW/2-52,22,104,24,12);c3.fill();
      finish(cv3,"phone-mockup.png","Phone mockup");
    }else if(mode==="beautify"){
      var pad=Math.round(Math.max(im.width,im.height)*0.09),W2=im.width+pad*2,H2=im.height+pad*2;
      var cv4=document.createElement("canvas");cv4.width=W2;cv4.height=H2;
      var c4=cv4.getContext("2d"),bg=($("bfBg")&&$("bfBg").value)||"peach";
      if(bg==="peach"){var g1=c4.createLinearGradient(0,0,W2,H2);g1.addColorStop(0,"#fdebd5");g1.addColorStop(1,"#fbd9e8");c4.fillStyle=g1;}
      else if(bg==="dark")c4.fillStyle="#1d150c";
      else if(bg==="green"){var g2=c4.createLinearGradient(0,0,W2,H2);g2.addColorStop(0,"#e3f4e2");g2.addColorStop(1,"#d7ecfb");c4.fillStyle=g2;}
      else c4.fillStyle="#ffffff";
      c4.fillRect(0,0,W2,H2);
      c4.save();c4.shadowColor="rgba(20,12,4,.45)";c4.shadowBlur=pad*0.55;c4.shadowOffsetY=pad*0.16;
      rr(c4,pad,pad,im.width,im.height,Math.round(pad*0.22));c4.fillStyle="#fff";c4.fill();c4.restore();
      c4.save();rr(c4,pad,pad,im.width,im.height,Math.round(pad*0.22));c4.clip();c4.drawImage(im,pad,pad);c4.restore();
      finish(cv4,"beautified.png","Beautified screenshot");
    }
  };
  im.onerror=function(){msg.textContent="“"+f.name+"” could not be read as an image — it may be damaged, or a format this browser can’t open. Try a different copy, ideally JPG or PNG.";msg.className="msg err";};
  im.src=url;
}
function jsonTreeHtml(obj){
  function escH(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
  function node(v,key){
    var label=key!==null?'<b>'+escH(key)+'</b>: ':"";
    if(v===null)return "<div>"+label+"<i>null</i></div>";
    if(Array.isArray(v)){
      if(!v.length)return "<div>"+label+"[ ]</div>";
      var inner=v.map(function(x,i){return node(x,String(i));}).join("");
      return "<details open><summary>"+label+"Array · "+v.length+" item(s)</summary><div style='padding-left:16px;border-left:2px solid var(--line)'>"+inner+"</div></details>";
    }
    if(typeof v==="object"){
      var ks=Object.keys(v);
      if(!ks.length)return "<div>"+label+"{ }</div>";
      var inner2=ks.map(function(k){return node(v[k],k);}).join("");
      return "<details open><summary>"+label+"Object · "+ks.length+" key(s)</summary><div style='padding-left:16px;border-left:2px solid var(--line)'>"+inner2+"</div></details>";
    }
    if(typeof v==="string")return "<div>"+label+"\""+escH(v)+"\"</div>";
    return "<div>"+label+escH(v)+"</div>";
  }
  return node(obj,null);
}
function texPreviewHtml(src){
  function escH(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
  function math(tex,display){
    if(typeof katex!=="undefined"&&katex.renderToString){try{return katex.renderToString(tex,{displayMode:!!display,throwOnError:false});}catch(e){}}
    return "<code>"+escH(tex)+"</code>";
  }
  function inline(s){
    var parts=[],re=/\$([^$]+)\$/g,last=0,m;
    while((m=re.exec(s))!==null){parts.push(escH(s.slice(last,m.index)));parts.push(math(m[1],false));last=m.index+m[0].length;}
    parts.push(escH(s.slice(last)));
    return parts.join("").replace(/\\textbf\{([^}]*)\}/g,"<strong>$1</strong>").replace(/\\emph\{([^}]*)\}/g,"<em>$1</em>").replace(/\\textit\{([^}]*)\}/g,"<em>$1</em>");
  }
  var out=[],blocks=src.split(/\n\s*\n/);
  blocks.forEach(function(b){
    b=b.trim();if(!b)return;
    var sec=b.match(/^\\section\{([^}]*)\}/);if(sec){out.push("<h2>"+inline(sec[1])+"</h2>");b=b.slice(sec[0].length).trim();if(!b)return;}
    var sub=b.match(/^\\subsection\{([^}]*)\}/);if(sub){out.push("<h3>"+inline(sub[1])+"</h3>");b=b.slice(sub[0].length).trim();if(!b)return;}
    var dm=b.match(/\\\[([\s\S]*?)\\\]/);
    if(dm&&b.indexOf(dm[0])===0){out.push("<p style='text-align:center'>"+math(dm[1],true)+"</p>");return;}
    out.push("<p>"+inline(b.replace(/\n/g," "))+"</p>");
  });
  return out.join("\n")||"<p style='color:var(--ink-2)'>Preview appears here.</p>";
}
function readResumeFields(){
  function v(id){var e=$(id);return e?e.value:"";}
  return {name:v("rbName"),title:v("rbTitle"),email:v("rbEmail"),phone:v("rbPhone"),loc:v("rbLoc"),summary:v("rbSummary"),skills:v("rbSkills"),exp:v("rbExp"),edu:v("rbEdu")};
}
function resumeBuild(f){
  function escH(s){return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
  function roles(txt){return (txt||"").split("\n").map(function(l){return l.trim();}).filter(Boolean).map(function(l){var p=l.split("|").map(function(x){return x.trim();});return {title:p[0]||"",org:p[1]||"",dates:p[2]||"",points:(p[3]||"").split(";").map(function(x){return x.trim();}).filter(Boolean)};});}
  var exp=roles(f.exp),edu=(f.edu||"").split("\n").map(function(l){return l.trim();}).filter(Boolean).map(function(l){var p=l.split("|").map(function(x){return x.trim();});return {q:p[0]||"",org:p[1]||"",yr:p[2]||""};});
  var contact=[f.email,f.phone,f.loc].filter(Boolean).join(" · ");
  var h=["<div style='font-family:Inter,Arial,sans-serif;color:#1d150c;max-width:760px'>",
    "<h1 style='margin:0;font-size:1.7rem'>"+escH(f.name||"Your name")+"</h1>",
    "<p style='margin:2px 0;color:#7d6c57;font-weight:600'>"+escH(f.title)+"</p>",
    "<p style='margin:2px 0 14px;color:#7d6c57;font-size:.85rem'>"+escH(contact)+"</p>"];
  if(f.summary)h.push("<p style='margin:0 0 12px'>"+escH(f.summary)+"</p>");
  if(f.skills)h.push("<p style='margin:0 0 14px'><b>Skills:</b> "+escH(f.skills)+"</p>");
  if(exp.length){h.push("<h2 style='font-size:1.05rem;border-bottom:2px solid #26190e;padding-bottom:3px'>Experience</h2>");exp.forEach(function(r){h.push("<p style='margin:8px 0 2px'><b>"+escH(r.title)+"</b> — "+escH(r.org)+" <span style='color:#7d6c57'>("+escH(r.dates)+")</span></p>");r.points.forEach(function(pt){h.push("<p style='margin:1px 0 1px 14px'>• "+escH(pt)+"</p>");});});}
  if(edu.length){h.push("<h2 style='font-size:1.05rem;border-bottom:2px solid #26190e;padding-bottom:3px'>Education</h2>");edu.forEach(function(e2){h.push("<p style='margin:6px 0'>"+escH(e2.q)+" — "+escH(e2.org)+" <span style='color:#7d6c57'>("+escH(e2.yr)+")</span></p>");});}
  h.push("</div>");
  var t=[(f.name||"").toUpperCase(),f.title,contact,"",f.summary,"","SKILLS",f.skills,"","EXPERIENCE"];
  exp.forEach(function(r){t.push(r.title+" | "+r.org+" | "+r.dates);r.points.forEach(function(pt){t.push("  - "+pt);});});
  t.push("","EDUCATION");edu.forEach(function(e2){t.push(e2.q+" | "+e2.org+" | "+e2.yr);});
  return {html:h.join("\n"),text:t.join("\n")};
}
function initCsvStudio(){initCsvEd();var add=$("csvAddCol");if(add)add.addEventListener("click",function(){var grid=$("csvGrid");if(!grid||!grid.rows.length)return;Array.prototype.forEach.call(grid.rows,function(tr){var td=tr.insertCell(-1);td.innerHTML='<input type="text" value="">';});});}
function initJsonStudio(){var tree=$("jsonTree");if(tree&&activeTool&&activeTool.sample){try{tree.innerHTML=jsonTreeHtml(JSON.parse(activeTool.sample));}catch(e){}}}
function initLatex(){
  function render(){var p=$("texPrev");if(p)p.innerHTML=texPreviewHtml($("toolInput").value||"");}
  $("toolInput").addEventListener("input",render);render();
  var dl=$("texDl");if(dl)dl.addEventListener("click",function(){dlBlob(new Blob([$("toolInput").value||""],{type:"text/x-tex"}),"document.tex");});
}
function initResume(){
  function render(){var p=$("rbPrev");if(p)p.innerHTML=resumeBuild(readResumeFields()).html;}
  ["rbName","rbTitle","rbEmail","rbPhone","rbLoc","rbSummary","rbSkills","rbExp","rbEdu"].forEach(function(id){var e=$(id);if(e)e.addEventListener("input",render);});
  render();
  var dl=$("rbDl");if(dl)dl.addEventListener("click",function(){var b=resumeBuild(readResumeFields());var doc="<!doctype html><html><head><meta charset='utf-8'><title>Résumé — "+b.text.split("\n")[0]+"</title><style>body{font-family:Inter,Arial,sans-serif;margin:36px;color:#1d150c}@media print{body{margin:12px}}</style></head><body>"+b.html+"</body></html>";dlBlob(new Blob([doc],{type:"text/html"}),"resume.html");});
}
function gifPalette(){
  var pal=[];
  for(var i=0;i<256;i++){var r3=(i>>5)&7,g3=(i>>2)&7,b2=i&3;pal.push((r3<<5)|(r3<<2)|(r3>>1),(g3<<5)|(g3<<2)|(g3>>1),(b2<<6)|(b2<<4)|(b2<<2)|b2);}
  return pal;
}
function gifQuantize(data){
  var out=new Uint8Array(data.length/4);
  for(var i=0,j=0;i<data.length;i+=4,j++)out[j]=(((data[i]>>5)<<5)|((data[i+1]>>5)<<2)|(data[i+2]>>6))&255;
  return out;
}
function gifLzw(indices){
  var minCode=8,clear=1<<minCode,eoi=clear+1;
  var bytes=[],curByte=0,curBits=0;
  function emit(code,size){curByte|=(code<<curBits);curBits+=size;while(curBits>=8){bytes.push(curByte&255);curByte>>=8;curBits-=8;}}
  var dict={},next=eoi+1,codeSize=minCode+1;
  emit(clear,codeSize);
  var prev=indices[0];
  for(var i=1;i<indices.length;i++){
    var k=indices[i],key=prev*256+k;
    if(dict[key]!==undefined){prev=dict[key];}
    else{
      emit(prev,codeSize);
      dict[key]=next++;
      if(next-1>=(1<<codeSize)&&codeSize<12)codeSize++;
      if(next>4094){emit(clear,codeSize);dict={};next=eoi+1;codeSize=minCode+1;}
      prev=k;
    }
  }
  emit(prev,codeSize);emit(eoi,codeSize);
  if(curBits>0)bytes.push(curByte&255);
  return bytes;
}
function gifEncode(frames,w,h,delayCs,loop){
  var out=[];
  function pushB(b){out.push(b&255);}
  function pushStr(s){for(var i=0;i<s.length;i++)out.push(s.charCodeAt(i)&255);}
  pushStr("GIF89a");
  pushB(w&255);pushB((w>>8)&255);pushB(h&255);pushB((h>>8)&255);
  pushB(0xF7);pushB(0);pushB(0);
  var pal=gifPalette();for(var p=0;p<pal.length;p++)pushB(pal[p]);
  if(loop==null)loop=0;
  if(loop>=0){pushB(0x21);pushB(0xFF);pushB(11);pushStr("NETSCAPE2.0");pushB(3);pushB(1);pushB(loop&255);pushB((loop>>8)&255);pushB(0);}
  frames.forEach(function(idx){
    pushB(0x21);pushB(0xF9);pushB(4);pushB(0);pushB(delayCs&255);pushB((delayCs>>8)&255);pushB(0);pushB(0);
    pushB(0x2C);pushB(0);pushB(0);pushB(0);pushB(0);pushB(w&255);pushB((w>>8)&255);pushB(h&255);pushB((h>>8)&255);pushB(0);
    pushB(8);
    var comp=gifLzw(idx);
    for(var s=0;s<comp.length;s+=255){var n=Math.min(255,comp.length-s);pushB(n);for(var j=0;j<n;j++)pushB(comp[s+j]);}
    pushB(0);
  });
  pushB(0x3B);
  return new Uint8Array(out);
}
function gifInfo(bytes){
  var w=bytes[6]|(bytes[7]<<8),h=bytes[8]|(bytes[9]<<8);
  var packed=bytes[10],gct=packed&0x80?3*Math.pow(2,(packed&7)+1):0;
  var i=13+gct,frames=0;
  function skipSub(){while(i<bytes.length){var n=bytes[i++];if(!n)break;i+=n;}}
  while(i<bytes.length){
    var b=bytes[i++];
    if(b===0x3B)break;
    if(b===0x21){i++;skipSub();}
    else if(b===0x2C){frames++;i+=8;var pk=bytes[i++];if(pk&0x80)i+=3*Math.pow(2,(pk&7)+1);i++;skipSub();}
    else break;
  }
  return {w:w,h:h,frames:frames};
}
function olaStretch(input,S){
  var W=1024,Ha=256,Hs=Math.max(1,Math.round(Ha*S));
  var outLen=Math.floor(input.length*S)+W;
  var out=new Float32Array(outLen),norm=new Float32Array(outLen);
  var win=new Float32Array(W);for(var i=0;i<W;i++)win[i]=0.5-0.5*Math.cos(2*Math.PI*i/(W-1));
  var inPos=0,outPos=0;
  while(inPos+W<=input.length){
    for(var j=0;j<W;j++){out[outPos+j]+=input[inPos+j]*win[j];norm[outPos+j]+=win[j];}
    inPos+=Ha;outPos+=Hs;
  }
  var tail=Math.floor(input.length*S);
  var res=new Float32Array(tail);
  for(var k=0;k<tail;k++)res[k]=norm[k]>1e-4?out[k]/norm[k]:0;
  return res;
}
function audioDb(x){return (20*Math.log(Math.max(x,1e-9))/Math.LN10).toFixed(2);}
function audioStats(channels){
  var peak=0,sum=0,n=0;
  channels.forEach(function(ch){for(var i=0;i<ch.length;i++){var a=Math.abs(ch[i]);if(a>peak)peak=a;sum+=ch[i]*ch[i];n++;}});
  return {peak:peak,rms:n?Math.sqrt(sum/n):0};
}
function normalizeGain(stats,mode,targetDb){
  var cur=mode==="rms"?stats.rms:stats.peak;
  if(!cur)return 1;
  var target=Math.pow(10,targetDb/20);
  return target/cur;
}
function rgbToLab(r,g,b){
  function f(c){c/=255;return c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4);}
  var R=f(r),G=f(g),B=f(b);
  var X=(R*0.4124+G*0.3576+B*0.1805)/0.95047,Y=(R*0.2126+G*0.7152+B*0.0722)/1.0,Z=(R*0.0193+G*0.1192+B*0.9505)/1.08883;
  function ft(t){return t>0.008856?Math.cbrt(t):7.787*t+16/116;}
  var fx=ft(X),fy=ft(Y),fz=ft(Z);
  return [116*fy-16,500*(fx-fy),200*(fy-fz)];
}
function labToRgb(L,a,b){
  var fy=(L+16)/116,fx=fy+a/500,fz=fy-b/200;
  function ft(t){var t3=t*t*t;return t3>0.008856?t3:(t-16/116)/7.787;}
  var X=ft(fx)*0.95047,Y=(L>7.9996?Math.pow(fy,3):L/903.3),Z=ft(fz)*1.08883;
  var R=X*3.2406-Y*1.5372-Z*0.4986,G=-X*0.9689+Y*1.8758+Z*0.0415,B=X*0.0557-Y*0.2040+Z*1.0570;
  function g(c){c=c<=0.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-0.055;return Math.max(0,Math.min(255,Math.round(c*255)));}
  return [g(R),g(G),g(B)];
}
function pptxEsc(s){return typeof xmlSafeText==="function"?xmlSafeText(s):String(s==null?"":s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function pptxSlideXml(title,bullets){
  var paras=bullets.map(function(b){return '<a:p><a:pPr lvl="1"/><a:r><a:rPr lang="en-GB" sz="1400"/><a:t>'+pptxEsc(b)+"</a:t></a:r></a:p>";}).join("");
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'
  +'<p:sp><p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="274638"/><a:ext cx="8229600" cy="1143000"/></a:xfrm></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-GB" sz="2800" b="1"/><a:t>'+pptxEsc(title)+"</a:t></a:r></a:p></p:txBody></p:sp>"
  +'<p:sp><p:nvSpPr><p:cNvPr id="3" name="Body"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="1600200"/><a:ext cx="8229600" cy="4521200"/></a:xfrm></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/>'+paras+"</p:txBody></p:sp>"
  +"</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>";
}
function buildPptxBlob(slides){
  if(typeof JSZip==="undefined")return Promise.reject(new Error("JSZip didn't load — reload the page."));
  var zip=new JSZip();
  var n=slides.length;
  var ct=['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>'];
  for(var i=0;i<n;i++)ct.push('<Override PartName="/ppt/slides/slide'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>');
  ct.push("</Types>");
  zip.file("[Content_Types].xml",ct.join(""));
  zip.folder("_rels").file(".rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>');
  var sldIds=[],presRels=['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>'];
  for(var j=0;j<n;j++){sldIds.push('<p:sldId id="'+(256+j)+'" r:id="rId'+(j+2)+'"/>');presRels.push('<Relationship Id="rId'+(j+2)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide'+(j+1)+'.xml"/>');}
  presRels.push('<Relationship Id="rId'+(n+2)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/></Relationships>');
  var ppt=zip.folder("ppt");
  ppt.file("presentation.xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>'+sldIds.join("")+'</p:sldIdLst><p:sldSz cx="9144000" cy="6858000" type="screen4x3"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>');
  ppt.folder("_rels").file("presentation.xml.rels",presRels.join(""));
  ppt.folder("slideMasters").file("slideMaster1.xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>');
  ppt.folder("slideMasters").folder("_rels").file("slideMaster1.xml.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>');
  ppt.folder("slideLayouts").file("slideLayout1.xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>');
  ppt.folder("slideLayouts").folder("_rels").file("slideLayout1.xml.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>');
  ppt.folder("theme").file("theme1.xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Hub"><a:themeElements><a:clrScheme name="Hub"><a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1><a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="26190E"/></a:dk2><a:lt2><a:srgbClr val="FAF1E2"/></a:lt2><a:accent1><a:srgbClr val="F2517C"/></a:accent1><a:accent2><a:srgbClr val="FB8B24"/></a:accent2><a:accent3><a:srgbClr val="3ECF6F"/></a:accent3><a:accent4><a:srgbClr val="4F8EF7"/></a:accent4><a:accent5><a:srgbClr val="7D6C57"/></a:accent5><a:accent6><a:srgbClr val="FFCF4D"/></a:accent6><a:hlink><a:srgbClr val="4F8EF7"/></a:hlink><a:folHlink><a:srgbClr val="7D6C57"/></a:folHlink></a:clrScheme><a:fontScheme name="Hub"><a:majorFont><a:latin typeface="Calibri"/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/></a:minorFont></a:fontScheme><a:fmtScheme name="Hub"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle/></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>');
  var slidesFolder=ppt.folder("slides");
  slides.forEach(function(s,ix){
    slidesFolder.file("slide"+(ix+1)+".xml",pptxSlideXml(s.title,s.bullets));
    slidesFolder.folder("_rels").file("slide"+(ix+1)+".xml.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/></Relationships>');
  });
  return zip.generateAsync({type:"blob",mimeType:"application/vnd.openxmlformats-officedocument.presentationml.presentation"});
}
function runImageStudio(f,mode,msg){
  var url=URL.createObjectURL(f),im=new Image();
  im.onload=function(){
    function finish(cv,name,label){
      cv.toBlob(function(blob){
        if(!blob){msg.textContent="This browser could not produce that image.";msg.className="msg err";return;}
        var out=URL.createObjectURL(blob);
        var outName=spImgName(f,name);
        spImgResult({file:f,blob:blob,name:outName,previewUrl:out,previewAlt:label,
          title:label+" — "+outName+" is ready",
          lines:[spImgSummary(f,im.width,im.height,blob,cv.width,cv.height)]});
        msg.textContent="Done — use the Download bar below.";msg.className="msg ok";URL.revokeObjectURL(url);
      },"image/png");
    }
    function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
    function cover(ctx,img,W,H){var sc=Math.max(W/img.width,H/img.height);ctx.drawImage(img,(W-img.width*sc)/2,(H-img.height*sc)/2,img.width*sc,img.height*sc);}
    if(mode==="photoeditor"){
      var rot=parseInt(($("peRot")&&$("peRot").value)||"0",10),flip=$("peFlip")&&$("peFlip").checked;
      var swap=rot===90||rot===270;
      var cv=document.createElement("canvas");cv.width=swap?im.height:im.width;cv.height=swap?im.width:im.height;
      var ctx=cv.getContext("2d");
      var br=($("peBright")&&$("peBright").value)||100,co=($("peContrast")&&$("peContrast").value)||100,sa=($("peSat")&&$("peSat").value)||100,bl=($("peBlur")&&$("peBlur").value)||0;
      try{ctx.filter="brightness("+br+"%) contrast("+co+"%) saturate("+sa+"%) blur("+bl+"px)";}catch(e){}
      ctx.translate(cv.width/2,cv.height/2);ctx.rotate(rot*Math.PI/180);if(flip)ctx.scale(-1,1);
      ctx.drawImage(im,-im.width/2,-im.height/2);
      var fmt=($("peFmt")&&$("peFmt").value)||"image/png";
      cv.toBlob(function(blob){
        if(!blob){msg.textContent="This browser could not produce that image.";msg.className="msg err";return;}
        var out=URL.createObjectURL(blob);
        var outNamePe=spConvName(f,fmt==="image/png"?"png":"jpg","edited");
        spImgResult({file:f,blob:blob,name:outNamePe,previewUrl:out,previewAlt:"Edited photo",
          title:"Edited — "+outNamePe+" is ready",
          lines:[spImgSummary(f,im.width,im.height,blob,cv.width,cv.height),
                 "Brightness "+br+"% · contrast "+co+"% · saturation "+sa+"% · blur "+bl+"px. Adjust the sliders and run again to iterate."]});
        msg.textContent="Done — adjust the sliders and run again to iterate.";msg.className="msg ok";URL.revokeObjectURL(url);
      },fmt,0.92);
      return;
    }
    if(mode==="shotstudio"){
      var padF=parseFloat(($("ssPad")&&$("ssPad").value)||"0.1"),chrome=$("ssChrome")&&$("ssChrome").checked,shadow=$("ssShadow")&&$("ssShadow").checked;
      var barH=chrome?46:0,pad=Math.round(Math.max(im.width,im.height)*padF);
      var W=im.width+pad*2,H=im.height+pad*2+barH;
      var cv2=document.createElement("canvas");cv2.width=W;cv2.height=H;var c=cv2.getContext("2d");
      var bg=($("ssBg")&&$("ssBg").value)||"peach",g;
      if(bg==="dark")c.fillStyle="#1d150c";
      else if(bg==="white")c.fillStyle="#ffffff";
      else{g=c.createLinearGradient(0,0,W,H);if(bg==="peach"){g.addColorStop(0,"#fdebd5");g.addColorStop(1,"#fbd9e8");}else if(bg==="green"){g.addColorStop(0,"#e3f4e2");g.addColorStop(1,"#d7ecfb");}else{g.addColorStop(0,"#ffd9a0");g.addColorStop(1,"#f2517c");}c.fillStyle=g;}
      c.fillRect(0,0,W,H);
      var ix=pad,iy=pad+barH,rad=Math.round(pad*0.22);
      if(shadow){c.save();c.shadowColor="rgba(20,12,4,.45)";c.shadowBlur=pad*0.55;c.shadowOffsetY=pad*0.16;rr(c,ix,iy,im.width,im.height,rad);c.fillStyle="#fff";c.fill();c.restore();}
      c.save();rr(c,ix,iy,im.width,im.height,rad);c.clip();c.drawImage(im,ix,iy);c.restore();
      if(chrome){
        c.fillStyle="#f4efe2";rr(c,ix,pad,im.width,barH+rad,rad);c.fill();c.fillRect(ix,pad+barH-6,im.width,10);
        ["#f2517c","#ffcf4d","#3ecf6f"].forEach(function(col,i2){c.fillStyle=col;c.beginPath();c.arc(ix+22+i2*22,pad+barH/2,6.5,0,7);c.fill();});
        var u=(($("ssUrl")&&$("ssUrl").value)||"app.example.com").replace(/^https?:\/\//,"");
        c.fillStyle="#fff";rr(c,ix+92,pad+8,im.width-184,barH-16,8);c.fill();
        c.fillStyle="#6b573f";c.font="600 13px Inter, sans-serif";c.textAlign="center";c.fillText(u,ix+im.width/2,pad+barH/2+4.5);
      }
      c.strokeStyle="#26190e";c.lineWidth=3;rr(c,ix+1.5,pad+1.5,im.width-3,im.height+barH-3,rad);c.stroke();
      finish(cv2,"screenshot-studio.png","Screenshot Studio frame");return;
    }
    if(mode==="socialmaker"){
      var size=(($("smSize")&&$("smSize").value)||"1200x630").split("x"),W2=parseInt(size[0],10),H2=parseInt(size[1],10);
      var cv3=document.createElement("canvas");cv3.width=W2;cv3.height=H2;var c3=cv3.getContext("2d");
      cover(c3,im,W2,H2);
      var pos=($("smPos")&&$("smPos").value)||"bottom";
      var title=(($("smTitle")&&$("smTitle").value)||"").trim(),sub=(($("smSub")&&$("smSub").value)||"").trim();
      if(pos!=="none"&&(title||sub)){
        var bh=Math.round(H2*0.3),by=pos==="top"?0:(pos==="center"?(H2-bh)/2:H2-bh);
        var gr=c3.createLinearGradient(0,by,0,by+bh);
        if(pos==="top"){gr.addColorStop(0,"rgba(20,12,4,.82)");gr.addColorStop(1,"rgba(20,12,4,0)");}
        else{gr.addColorStop(0,"rgba(20,12,4,0)");gr.addColorStop(1,"rgba(20,12,4,.85)");}
        if(pos==="center"){c3.fillStyle="rgba(20,12,4,.55)";c3.fillRect(0,by,W2,bh);}
        else{c3.fillStyle=gr;c3.fillRect(0,pos==="top"?0:by,W2,bh);}
        c3.textAlign="center";
        if(title){c3.fillStyle="#fff";c3.font="900 "+Math.round(H2*0.085)+"px 'Arial Black',Arial,sans-serif";c3.fillText(title,W2/2,by+bh*0.52,W2*0.92);}
        if(sub){c3.fillStyle="#ffe9a8";c3.font="600 "+Math.round(H2*0.042)+"px Inter, Arial, sans-serif";c3.fillText(sub,W2/2,by+bh*0.78,W2*0.92);}
      }
      finish(cv3,"social-image.png","Social image "+W2+"×"+H2);return;
    }
    if(mode==="devicemock"){
      var dev=($("dmDevice")&&$("dmDevice").value)||"phone";
      var cv4=document.createElement("canvas"),c4;
      if(dev==="phone"){cv4.width=420;cv4.height=840;c4=cv4.getContext("2d");c4.fillStyle="#111";rr(c4,0,0,420,840,52);c4.fill();c4.save();rr(c4,14,14,392,812,40);c4.clip();var scP2=Math.max(392/im.width,812/im.height);c4.drawImage(im,14+(392-im.width*scP2)/2,14+(812-im.height*scP2)/2,im.width*scP2,im.height*scP2);c4.restore();c4.fillStyle="#111";rr(c4,420/2-52,22,104,24,12);c4.fill();}
      else if(dev==="tablet"){cv4.width=860;cv4.height=1120;c4=cv4.getContext("2d");c4.fillStyle="#111";rr(c4,0,0,860,1120,36);c4.fill();c4.save();rr(c4,22,22,816,1076,22);c4.clip();var scT=Math.max(816/im.width,1076/im.height);c4.drawImage(im,22+(816-im.width*scT)/2,22+(1076-im.height*scT)/2,im.width*scT,im.height*scT);c4.restore();}
      else if(dev==="laptop"){cv4.width=1000;cv4.height=660;c4=cv4.getContext("2d");c4.fillStyle="#222";rr(c4,60,20,880,560,18);c4.fill();c4.save();rr(c4,76,36,848,528,8);c4.clip();var scL=Math.max(848/im.width,528/im.height);c4.drawImage(im,76+(848-im.width*scL)/2,36+(528-im.height*scL)/2,im.width*scL,im.height*scL);c4.restore();c4.fillStyle="#333";rr(c4,20,580,960,44,10);c4.fill();c4.fillStyle="#111";rr(c4,430,584,140,10,5);c4.fill();}
      else{var W3=Math.min(1100,Math.max(480,im.width)),barH3=46,sc3=W3/im.width,H3=Math.round(im.height*sc3)+barH3;cv4.width=W3;cv4.height=H3;c4=cv4.getContext("2d");c4.fillStyle="#e8e2d2";rr(c4,0,0,W3,H3,14);c4.fill();c4.drawImage(im,0,barH3,W3,H3-barH3);c4.fillStyle="#f4efe2";rr(c4,0,0,W3,barH3+12,14);c4.fill();c4.fillRect(0,barH3-6,W3,18);["#f2517c","#ffcf4d","#3ecf6f"].forEach(function(col,i3){c4.fillStyle=col;c4.beginPath();c4.arc(24+i3*24,barH3/2,7,0,7);c4.fill();});var u3=(($("dmUrl")&&$("dmUrl").value)||"your-site.com").replace(/^https?:\/\//,"");c4.fillStyle="#fff";rr(c4,110,9,W3-220,barH3-18,9);c4.fill();c4.fillStyle="#6b573f";c4.font="600 14px Inter, sans-serif";c4.textAlign="center";c4.fillText(u3,W3/2,barH3/2+5);c4.strokeStyle="#26190e";c4.lineWidth=3;rr(c4,1.5,1.5,W3-3,H3-3,14);c4.stroke();}
      finish(cv4,"device-mockup.png","Device mockup ("+dev+")");return;
    }
    if(mode==="redactstudio"){
      var cv5=document.createElement("canvas");cv5.width=im.width;cv5.height=im.height;var c5=cv5.getContext("2d");
      c5.drawImage(im,0,0);
      function pct(id,dflt){var v=parseFloat(($(id)&&$(id).value));return isNaN(v)?dflt:Math.max(0,Math.min(100,v));}
      var rx=Math.round(pct("rsX",30)/100*cv5.width),ry=Math.round(pct("rsY",30)/100*cv5.height),rw=Math.max(2,Math.round(pct("rsW",40)/100*cv5.width)),rh=Math.max(2,Math.round(pct("rsH",25)/100*cv5.height));
      rw=Math.min(rw,cv5.width-rx);rh=Math.min(rh,cv5.height-ry);
      var rm=($("rsMode")&&$("rsMode").value)||"pixelate";
      if(rm==="black"){c5.fillStyle="#000";c5.fillRect(rx,ry,rw,rh);}
      else if(rm==="blur"){c5.save();c5.beginPath();c5.rect(rx,ry,rw,rh);c5.clip();try{c5.filter="blur(14px)";}catch(e){}c5.drawImage(im,-8,-8,cv5.width+16,cv5.height+16);c5.restore();}
      else{var block=parseInt(($("rsPx")&&$("rsPx").value)||"16",10);var small=document.createElement("canvas");small.width=Math.max(1,Math.round(rw/block));small.height=Math.max(1,Math.round(rh/block));var sctx=small.getContext("2d");sctx.drawImage(im,rx,ry,rw,rh,0,0,small.width,small.height);c5.imageSmoothingEnabled=false;c5.drawImage(small,0,0,small.width,small.height,rx,ry,rw,rh);c5.imageSmoothingEnabled=true;}
      finish(cv5,"redacted.png","Redacted image (region "+rx+","+ry+" "+rw+"×"+rh+", "+rm+")");return;
    }
  };
  im.onerror=function(){msg.textContent="“"+f.name+"” could not be read as an image — it may be damaged, or a format this browser can’t open. Try a different copy, ideally JPG or PNG.";msg.className="msg err";};
  im.src=url;
}
function runBatchImage(files){
  fileBusy(true);fileMsg("Processing "+files.length+" image(s)…",true);
  if(typeof JSZip==="undefined"){fileBusy(false);fileMsg("JSZip didn't load — reload the page.",false);return;}
  var maxW=parseInt(($("biWidth")&&$("biWidth").value)||"",10);
  var fmt=($("biFormat")&&$("biFormat").value)||"";
  var q=Math.max(10,Math.min(100,parseInt(($("biQuality")&&$("biQuality").value)||"82",10)))/100;
  var zip=new JSZip(),report=[],chain=Promise.resolve(),okCount=0,inBytes=0,outBytes=0,usedNames={},failedNames=[],renamed=0,formatChanged=[];
  Array.prototype.forEach.call(files,function(f,idx){
    chain=chain.then(function(){
      return new Promise(function(resolve){
        var url=URL.createObjectURL(f),img=new Image();
        img.onload=function(){
          var scale=maxW&&img.width>maxW?maxW/img.width:1;
          var cv=document.createElement("canvas");cv.width=Math.max(1,Math.round(img.width*scale));cv.height=Math.max(1,Math.round(img.height*scale));
          var ctx=cv.getContext("2d");
          var keepMap={"image/png":"image/png","image/webp":"image/webp","image/jpeg":"image/jpeg"};
          var useFmt=fmt||keepMap[f.type]||"image/png";
          var ext=useFmt==="image/png"?"png":(useFmt==="image/webp"?"webp":"jpg");
          if(useFmt==="image/jpeg"){ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);}
          ctx.drawImage(img,0,0,cv.width,cv.height);
          cv.toBlob(function(blob){
            if(blob){
              var base=f.name.replace(/\.[^.]+$/,"");
              var outName=base+"."+ext;
              if(typeof spDedupeName==="function"){var deduped=spDedupeName(outName,usedNames);if(deduped!==outName)renamed++;outName=deduped;}
              else if(usedNames[outName]){outName=base+"-2."+ext;renamed++;}
              usedNames[outName]=1;
              zip.file(outName,blob);okCount++;inBytes+=f.size;outBytes+=blob.size;
              var note="";
              if(!fmt&&!keepMap[f.type]){note=" — format changed to PNG still (no canvas encoder for "+(f.type||"that format")+"; animation/vector not kept)";formatChanged.push(f.name);}
              else if(fmt&&f.type&&f.type!==useFmt&&(f.type==="image/gif"||f.type==="image/svg+xml")){note=" — became a still "+ext.toUpperCase()+" (animation/vector not kept)";formatChanged.push(f.name);}
              if(blob.size>f.size)note+=" — bigger than the original";
              report.push("✓ "+f.name+" → "+outName+": "+fmtBytes(f.size)+" → "+fmtBytes(blob.size)+" · "+cv.width+"×"+cv.height+" "+ext.toUpperCase()+note);
            }
            else{failedNames.push(f.name);report.push("✗ "+f.name+": could not be encoded in this browser — skipped.");}
            URL.revokeObjectURL(url);resolve();
          },useFmt,q);
        };
        img.onerror=function(){failedNames.push(f.name);report.push("✗ "+f.name+": could not be read as an image — skipped. Try a JPG or PNG copy.");URL.revokeObjectURL(url);resolve();};
        img.src=url;
      });
    });
  });
  chain.then(function(){
    if(!okCount){
      fileBusy(false);
      fileMsg("None of those "+files.length+" file(s) could be processed ("+failedNames.join(", ")+") — no ZIP was made. Check the files open as images, or convert them to JPG/PNG first, then try again.",false);
      var sr=$("spResult");if(sr){sr.innerHTML="";sr.hidden=true;}
      return null;
    }
    return zip.generateAsync({type:"blob"});
  }).then(function(zb){
    if(!zb)return;
    fileBusy(false);
    var lines=[okCount+" of "+files.length+" images in the ZIP · "+fmtBytes(inBytes)+" in → "+fmtBytes(outBytes)+" out"+spImgPct(inBytes,outBytes)+" · ZIP "+fmtBytes(zb.size)+". Per-file details below."];
    if(failedNames.length)lines.push("✗ "+failedNames.length+" couldn't be processed and "+(failedNames.length===1?"is":"are")+" not in the ZIP: "+esc(failedNames.join(", "))+". The rest succeeded.");
    if(renamed)lines.push(renamed+" duplicate name(s) kept apart with -2/-3 suffixes — no file overwrote another.");
    if(fmt==="image/jpeg")lines.push("JPG flattens transparency onto white; animated GIFs became still pictures.");
    var zipNameBi=spConvName(files[0],"zip","images-processed");
    spImgResult({slot:"file",file:files[0],blob:zb,name:zipNameBi,carryBlob:null,
      againLabel:"Process more images",
      title:"Batch done — "+okCount+" of "+files.length+" images in the ZIP",
      lines:lines,
      previewHtml:'<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(report.join("\n"))+"</pre>"});
    fileMsg("Done — "+zipNameBi+" is ready — tap the Download button below to save it ("+okCount+" of "+files.length+" images processed"+(failedNames.length?", "+failedNames.length+" skipped":"")+").",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}

function pickMime(list){
  if(typeof MediaRecorder==="undefined")return "";
  for(var i=0;i<list.length;i++){try{if(MediaRecorder.isTypeSupported(list[i]))return list[i];}catch(e){}}
  return "";
}
function recordVideoReencode(file,opts){
  return new Promise(function(resolve,reject){
    if(typeof MediaRecorder==="undefined"){reject(new Error("MediaRecorder is not available in this browser — video re-encoding needs Chrome, Edge, Firefox or Safari 14.1+."));return;}
    var mime=pickMime(opts.mimes||["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm","video/mp4"]);
    if(!mime){reject(new Error("This browser offers no usable MediaRecorder video codec for that target — try the other format."));return;}
    var url=URL.createObjectURL(file),video=document.createElement("video");
    video.src=url;video.playsInline=true;video.preload="auto";
    if(opts.mute)video.muted=true;else video.volume=0.25;
    var settled=false;
    function fail(e){if(settled)return;settled=true;URL.revokeObjectURL(url);reject(e);}
    video.onerror=function(){fail(new Error("That file could not be played as a video in this browser."));};
    video.addEventListener("loadedmetadata",function(){
      var startAt=opts.startAt||0;
      var endAt=opts.endAt&&opts.endAt>startAt?Math.min(opts.endAt,video.duration):video.duration;
      var scale=1;
      if(opts.maxH&&video.videoHeight>opts.maxH)scale=opts.maxH/video.videoHeight;
      var W=Math.max(2,Math.round(video.videoWidth*scale/2)*2),H=Math.max(2,Math.round(video.videoHeight*scale/2)*2);
      var cv=document.createElement("canvas");cv.width=W;cv.height=H;
      var ctx=cv.getContext("2d");
      var stream=cv.captureStream(30);
      if(!opts.mute&&video.captureStream){try{var vs=video.captureStream();vs.getAudioTracks().forEach(function(t){stream.addTrack(t);});}catch(e){}}
      var rec;
      try{rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:opts.bitrate||2500000});}
      catch(e){fail(e);return;}
      var chunks=[];
      rec.ondataavailable=function(ev){if(ev.data&&ev.data.size)chunks.push(ev.data);};
      var raf=0;
      function draw(){ctx.drawImage(video,0,0,W,H);if(!settled)raf=requestAnimationFrame(draw);}
      rec.onstop=function(){
        cancelAnimationFrame(raf);if(settled)return;settled=true;
        var blob=new Blob(chunks,{type:mime});
        URL.revokeObjectURL(url);
        resolve({blob:blob,mime:mime,w:W,h:H,secs:endAt-startAt});
      };
      function stopRec(){try{video.pause();}catch(e){}if(rec.state!=="inactive")rec.stop();}
      video.addEventListener("ended",stopRec);
      var watcher=setInterval(function(){
        if(settled){clearInterval(watcher);return;}
        if(video.currentTime>=endAt){clearInterval(watcher);stopRec();}
      },120);
      WIDGET.stops.push(function(){clearInterval(watcher);cancelAnimationFrame(raf);try{if(rec.state!=="inactive")rec.stop();}catch(e){}try{video.pause();}catch(e){}});
      function begin(){rec.start(200);draw();video.play().catch(function(){fail(new Error("The browser blocked playback — click the page once and run again."));});}
      if(startAt>0){video.addEventListener("seeked",function onSeek(){video.removeEventListener("seeked",onSeek);begin();});video.currentTime=startAt;}
      else begin();
    });
  });
}
function showVideoResult(res,origFile,note,name){
  var u=URL.createObjectURL(res.blob);
  $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">'+esc(note)+"<br>Original: "+(origFile.size/1048576).toFixed(2)+" MB → Output: "+(res.blob.size/1048576).toFixed(2)+" MB · "+res.w+"×"+res.h+" · codec: "+esc(res.mime)+'</p><video controls src="'+u+'" style="width:100%;border-radius:14px;border:2px solid var(--ink)"></video><div class="actions"><a class="act" style="text-decoration:none" href="'+u+'" download="'+name+'">Download video</a></div>';
}
function runVideoTool(mode,files){
  var f=files[0];
  fileBusy(true);
  if(mode==="thumbs"||mode==="vmeta"||mode==="crop"||mode==="vrotate"||mode==="vspeed"||mode==="mute"||mode==="extractaudio"){runVideoMode2(mode,files);return;}
  function fail(e){fileBusy(false);fileMsg(e.message||String(e),false);}
  if(mode==="togif"){
    fileMsg("Sampling frames…",true);
    var url=URL.createObjectURL(f),video=document.createElement("video");
    video.src=url;video.muted=true;video.playsInline=true;video.preload="auto";
    video.addEventListener("loadedmetadata",function(){
      var fps=parseInt(($("vgFps")&&$("vgFps").value)||"8",10);
      var targetW=parseInt(($("vgWidth")&&$("vgWidth").value)||"480",10);
      var maxSecs=parseFloat(($("vgSecs")&&$("vgSecs").value)||"6")||6;
      var dur=Math.min(video.duration||0,maxSecs);
      if(!dur){fail(new Error("Could not read this video's duration."));return;}
      var W=targetW,H=Math.max(2,Math.round(video.videoHeight*(targetW/video.videoWidth)));
      var cv=document.createElement("canvas");cv.width=W;cv.height=H;var ctx=cv.getContext("2d");
      var count=Math.max(1,Math.floor(dur*fps)),frames=[],idx=0;
      fileMsg("Sampling frame 1 of "+count+"…",true);
      function step(){
        if(idx>=count){
          var delay=Math.max(2,Math.round(100/fps));
          var bytes=gifEncode(frames,W,H,delay);
          var blob=new Blob([bytes],{type:"image/gif"}),u=URL.createObjectURL(blob);
          fileBusy(false);URL.revokeObjectURL(url);
          $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">'+count+" frames · "+W+"×"+H+" · "+(blob.size/1024).toFixed(0)+' KB GIF</p><img src="'+u+'" alt="Animated GIF made from your video" style="max-width:100%;border-radius:14px;border:2px solid var(--ink)"><div class="actions"><a class="act" style="text-decoration:none" href="'+u+'" download="video.gif">Download GIF</a></div>';
          fileMsg("Done — GIF encoded locally.",true);return;
        }
        video.currentTime=Math.min(video.duration-0.05,idx/fps);
      }
      video.addEventListener("seeked",function(){
        ctx.drawImage(video,0,0,W,H);
        frames.push(gifQuantize(ctx.getImageData(0,0,W,H).data));
        idx++;fileMsg("Sampling frame "+idx+" of "+count+"…",true);
        step();
      });
      step();
    });
    video.onerror=function(){fail(new Error("That file could not be played as a video in this browser."));};
    return;
  }
  if(mode==="gifedit"){
    fileMsg("Reading GIF…",true);
    f.arrayBuffer().then(function(ab){
      var bytes=new Uint8Array(ab),info=gifInfo(bytes);
      var action=($("geDo")&&$("geDo").value)||"recode";
      var head="GIF: "+info.w+"×"+info.h+" · "+info.frames+" frame(s) · "+(f.size/1024).toFixed(0)+" KB.";
      if(action==="info"||typeof ImageDecoder==="undefined"){
        fileBusy(false);
        $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(head+(typeof ImageDecoder==="undefined"&&action!=="info"?"\n\nThis browser has no ImageDecoder (Chrome/Edge have it), so frames cannot be decoded here — the count above comes from parsing the GIF block structure directly.":""))+"</pre>";
        fileMsg("Done — GIF inspected locally.",true);return;
      }
      var speed=parseFloat(($("geSpeed")&&$("geSpeed").value)||"1")||1;
      var newW=parseInt(($("geWidth")&&$("geWidth").value)||"",10);
      var dec=new ImageDecoder({data:ab,type:"image/gif"});
      Promise.all([dec.tracks.ready,dec.completed]).then(function(){
        var track=dec.tracks.selectedTrack,count=track?track.frameCount:0;
        if(!count)throw new Error("ImageDecoder found no frames in this GIF.");
        var chain=Promise.resolve(),frames=[],delays=[];
        var scale=newW&&newW>0?newW/info.w:1;
        var W=Math.max(1,Math.round(info.w*scale)),H=Math.max(1,Math.round(info.h*scale));
        var cv=document.createElement("canvas");cv.width=W;cv.height=H;var ctx=cv.getContext("2d");
        for(var i=0;i<count;i++){
          (function(ix){
            chain=chain.then(function(){
              return dec.decode({frameIndex:ix}).then(function(res){
                ctx.clearRect(0,0,W,H);ctx.drawImage(res.image,0,0,W,H);
                frames.push(gifQuantize(ctx.getImageData(0,0,W,H).data));
                var d=res.image.duration?res.image.duration/10000:10;
                delays.push(Math.max(2,Math.round(d/speed)));
                if(res.image.close)res.image.close();
              });
            });
          })(i);
        }
        return chain.then(function(){
          if(action==="split"){
            if(typeof JSZip==="undefined")throw new Error("JSZip didn't load — reload the page.");
            var zip=new JSZip(),chain2=Promise.resolve(),cv2=document.createElement("canvas");
            frames.forEach(function(fr,ix){
              chain2=chain2.then(function(){
                return dec.decode({frameIndex:ix}).then(function(res){
                  cv2.width=res.image.displayWidth;cv2.height=res.image.displayHeight;
                  var c2=cv2.getContext("2d");c2.clearRect(0,0,cv2.width,cv2.height);c2.drawImage(res.image,0,0);
                  if(res.image.close)res.image.close();
                  return new Promise(function(res2){cv2.toBlob(function(b){zip.file("frame-"+String(ix+1).padStart(3,"0")+".png",b);res2();},"image/png");});
                });
              });
            });
            return chain2.then(function(){return zip.generateAsync({type:"blob"}).then(function(zb){fileBusy(false);dlBlob(zb,"gif-frames.zip");$("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(head+"\n"+count+" frames split to PNGs in gif-frames.zip.")+"</pre>";fileMsg("Done — frames are ready as a ZIP — tap the Download button below to save it.",true);});});
          }
          var delay=delays.length?delays[Math.floor(delays.length/2)]:10;
          var outBytes=gifEncode(frames,W,H,delay);
          var blob=new Blob([outBytes],{type:"image/gif"}),u=URL.createObjectURL(blob);
          fileBusy(false);
          $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">'+esc(head)+" Re-encoded: "+count+" frames · "+W+"×"+H+" · speed "+speed+'× · '+(blob.size/1024).toFixed(0)+' KB</p><img src="'+u+'" alt="Re-encoded GIF" style="max-width:100%;border-radius:14px;border:2px solid var(--ink)"><div class="actions"><a class="act" style="text-decoration:none" href="'+u+'" download="edited.gif">Download GIF</a></div>';
          fileMsg("Done — GIF re-encoded locally (one shared frame delay: the median frame delay ÷ speed).",true);
        });
      }).catch(fail);
    }).catch(fail);
    return;
  }
  if(mode==="compress"){
    fileMsg("Re-encoding in real time — the clip plays once while it is captured…",true);
    var maxH=parseInt(($("vcRes")&&$("vcRes").value)||"480",10);
    var bitrate=parseInt(($("vcBitrate")&&$("vcBitrate").value)||"1000000",10);
    recordVideoReencode(f,{maxH:maxH||0,bitrate:bitrate,mimes:["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm","video/mp4"]}).then(function(res){
      fileBusy(false);showVideoResult(res,f,"Compressed by real-time re-encode (MediaRecorder).","compressed.webm".replace("webm",res.mime.indexOf("mp4")>=0?"mp4":"webm"));
      fileMsg("Done — compressed copy ready below.",true);
    }).catch(fail);
    return;
  }
  if(mode==="convert"){
    var want=($("vcvFormat")&&$("vcvFormat").value)||"webm";
    var mimes=want==="mp4"?["video/mp4","video/webm;codecs=vp9","video/webm"]:["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm","video/mp4"];
    fileMsg("Converting in real time — the clip plays once while it is captured…",true);
    recordVideoReencode(f,{mimes:mimes,bitrate:4000000}).then(function(res){
      var isMp4=res.mime.indexOf("mp4")>=0;
      fileBusy(false);showVideoResult(res,f,"Converted by re-encode. Actual codec used: "+res.mime+(want==="mp4"&&!isMp4?" — this browser cannot encode MP4 via MediaRecorder, so WebM was produced instead (as the tool promised to report).":""),isMp4?"converted.mp4":"converted.webm");
      fileMsg("Done — converted copy ready below.",true);
    }).catch(fail);
    return;
  }
  if(mode==="trim"){
    var s=parseFloat(($("vtStart")&&$("vtStart").value)||"0")||0;
    var e=parseFloat(($("vtEnd")&&$("vtEnd").value)||"")||0;
    fileMsg("Trimming by re-encode — the segment plays once while it is captured…",true);
    recordVideoReencode(f,{startAt:s,endAt:e||0,bitrate:4000000,mimes:["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm","video/mp4"]}).then(function(res){
      fileBusy(false);showVideoResult(res,f,"Trimmed segment (re-encoded, ~±0.5 s accuracy at the cuts): "+res.secs.toFixed(1)+" s captured.",res.mime.indexOf("mp4")>=0?"trimmed.mp4":"trimmed.webm");
      fileMsg("Done — trimmed copy ready below.",true);
    }).catch(fail);
    return;
  }
}
function specColor(t){
  var stops=[[13,8,35],[68,1,84],[59,82,139],[33,145,140],[94,201,98],[253,231,37],[255,255,255]];
  var x=Math.max(0,Math.min(0.999,t))*(stops.length-1),i=Math.floor(x),fr=x-i;
  var a=stops[i],b=stops[i+1];
  return [Math.round(a[0]+(b[0]-a[0])*fr),Math.round(a[1]+(b[1]-a[1])*fr),Math.round(a[2]+(b[2]-a[2])*fr)];
}
function runSpectrogram(f){
  fileBusy(true);fileMsg("Decoding audio…",true);
  audioCtxDecode(f).then(function(res){
    var buf=res.buf,samples=buf.getChannelData(0),sr=buf.sampleRate;
    var win=1024,hop=Math.max(512,Math.floor(Math.max(1,samples.length-win)/900));
    var nFrames=Math.max(1,Math.floor((samples.length-win)/hop));
    var H=256,cv=document.createElement("canvas");cv.width=nFrames;cv.height=H;
    var ctx=cv.getContext("2d"),img=ctx.createImageData(nFrames,H);
    var winFn=new Float64Array(win);for(var i=0;i<win;i++)winFn[i]=0.5-0.5*Math.cos(2*Math.PI*i/(win-1));
    var re=new Float64Array(win),im=new Float64Array(win);
    for(var fr=0;fr<nFrames;fr++){
      var off=fr*hop;
      for(var j=0;j<win;j++){re[j]=(samples[off+j]||0)*winFn[j];im[j]=0;}
      aiFftRadix2(re,im,false);
      for(var bin=0;bin<H;bin++){
        var srcBin=Math.floor(Math.pow(bin/H,1.6)*win/2);
        var mag=Math.sqrt(re[srcBin]*re[srcBin]+im[srcBin]*im[srcBin])/win;
        var db=20*Math.log(mag+1e-7)/Math.LN10;
        var t=Math.max(0,Math.min(1,(db+90)/70));
        var col=specColor(t),px=((H-1-bin)*nFrames+fr)*4;
        img.data[px]=col[0];img.data[px+1]=col[1];img.data[px+2]=col[2];img.data[px+3]=255;
      }
    }
    ctx.putImageData(img,0,0);
    cv.toBlob(function(b){
      fileBusy(false);
      var u=b?URL.createObjectURL(b):"";
      $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Spectrogram — '+buf.duration.toFixed(1)+" s · "+sr+" Hz · "+nFrames+' frames · x = time, y = frequency (0 at bottom → '+(sr/2/1000).toFixed(1)+' kHz at top, log-ish scale), brightness = energy.</p>';
      cv.style.width="100%";cv.style.borderRadius="12px";cv.style.border="2px solid var(--ink)";cv.style.imageRendering="pixelated";
      $("fileResult").appendChild(cv);
      if(u)$("fileResult").innerHTML+='<div class="actions"><a class="act" style="text-decoration:none" href="'+u+'" download="spectrogram.png">Download PNG</a></div>';
      fileMsg("Done — spectrogram rendered locally.",true);
    },"image/png");
    try{res.ctx.close();}catch(e){}
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
var COLORIZE_URL="https://huggingface.co/User-2468/mini-unet-colorizer/resolve/main/colorizer.onnx";
function runAiColorize(f){
  fileBusy(true);fileMsg("Loading the colouriser model (one-time download, cached afterwards)…",true);
  var url=URL.createObjectURL(f),img=new Image();
  img.onload=function(){
    var maxDim=1600,sc=Math.min(1,maxDim/Math.max(img.width,img.height));
    var W=Math.round(img.width*sc),H=Math.round(img.height*sc);
    var full=document.createElement("canvas");full.width=W;full.height=H;
    var fctx=full.getContext("2d");fctx.drawImage(img,0,0,W,H);
    var fdata=fctx.getImageData(0,0,W,H);
    var Lfull=new Float32Array(W*H);
    for(var i=0;i<W*H;i++){var lab=rgbToLab(fdata.data[i*4],fdata.data[i*4+1],fdata.data[i*4+2]);Lfull[i]=lab[0];}
    var small=document.createElement("canvas");small.width=256;small.height=256;
    var sctx=small.getContext("2d");sctx.drawImage(img,0,0,256,256);
    var sdata=sctx.getImageData(0,0,256,256),input=new Float32Array(256*256);
    for(var j=0;j<256*256;j++){input[j]=rgbToLab(sdata.data[j*4],sdata.data[j*4+1],sdata.data[j*4+2])[0]/50-1;}
    aiOrt().then(function(ort){
      var sessP=AI_MODELS["colorizer"];
      if(!sessP){sessP=aiFetch(COLORIZE_URL,"fileMsg","Mini-UNet colouriser").then(function(b){return ort.InferenceSession.create(b);});AI_MODELS["colorizer"]=sessP;}
      return sessP.then(function(session){
        fileMsg("Colourising on your device…",true);
        var feeds={};feeds[session.inputNames[0]]=new ort.Tensor("float32",input,[1,1,256,256]);
        return session.run(feeds).then(function(out){
          var res=out[session.outputNames[0]],ab=res.data;
          var strength=parseFloat(($("acStrength")&&$("acStrength").value)||"1")||1;
          function chanCanvas(offset){
            var c=document.createElement("canvas");c.width=256;c.height=256;var cx=c.getContext("2d");var id=cx.createImageData(256,256);
            for(var k=0;k<256*256;k++){var v=Math.max(0,Math.min(255,Math.round(ab[offset+k]*strength+128)));id.data[k*4]=v;id.data[k*4+1]=v;id.data[k*4+2]=v;id.data[k*4+3]=255;}
            cx.putImageData(id,0,0);return c;
          }
          function upsampled(offset){
            var srcC=chanCanvas(offset),big=document.createElement("canvas");big.width=W;big.height=H;
            var bx=big.getContext("2d");bx.imageSmoothingEnabled=true;bx.drawImage(srcC,0,0,W,H);
            return bx.getImageData(0,0,W,H).data;
          }
          var aUp=upsampled(0),bUp=upsampled(256*256);
          var outImg=fctx.createImageData(W,H);
          for(var p=0;p<W*H;p++){var rgb=labToRgb(Lfull[p],aUp[p*4]-128,bUp[p*4]-128);outImg.data[p*4]=rgb[0];outImg.data[p*4+1]=rgb[1];outImg.data[p*4+2]=rgb[2];outImg.data[p*4+3]=fdata.data[p*4+3];}
          fctx.putImageData(outImg,0,0);
          full.toBlob(function(b){
            fileBusy(false);URL.revokeObjectURL(url);
            var u=b?URL.createObjectURL(b):"";
            $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Colourised by the Mini-UNet Colorizer on this device — plausible colours predicted from lightness only. Quality is well below server AI colourisers, and these are not the photo\'s original colours.</p><img src="'+u+'" alt="Colourised version of your photo" style="max-width:100%;border-radius:14px;border:2px solid var(--ink)"><div class="actions"><a class="act" style="text-decoration:none" href="'+u+'" download="colourised.png">Download colourised PNG</a></div>';
            fileMsg("Done — colourised locally.",true);
          },"image/png");
        });
      });
    }).catch(function(e){fileBusy(false);URL.revokeObjectURL(url);fileMsg("Colouriser failed: "+(e.message||String(e))+" — the model downloads from Hugging Face on first use, so check your connection and try again.",false);});
  };
  img.onerror=function(){fileBusy(false);fileMsg("That file could not be read as an image.",false);};
  img.src=url;
}
var SETTINGS={theme:"cream",defaultCat:"",aiAuto:false,imgQ:"80"};
var DL_URLS=[];
var DL_FILES={};
var SHARE_FILES_OK=false;
try{SHARE_FILES_OK=!!(navigator.canShare&&navigator.canShare({files:[new File([new Blob(["x"],{type:"text/plain"})],"probe.txt",{type:"text/plain"})]}));}catch(e){}
window.ST_HANDOFF_HANDLERS=window.ST_HANDOFF_HANDLERS||{};
window.registerHandoffHandler=function(toolId,fn){window.ST_HANDOFF_HANDLERS[toolId]=fn;};
window.ST_HANDOFF_FILE=null;
window.handoffToTool=function(targetId,blob,name){
  if(!targetId||!blob)return;
  var file=null;
  try{file=new File([blob],name||"file",{type:blob.type||"application/octet-stream"});}catch(e){file=blob;}
  var mime=blob.type||"application/octet-stream";
  window.ST_HANDOFF_FILE={blob:blob,name:name||"file",type:mime,toolId:targetId,file:file};
  gotoTool(targetId);
  setTimeout(function(){
    var delivered=false;
    var handler=window.ST_HANDOFF_HANDLERS&&window.ST_HANDOFF_HANDLERS[targetId];
    if(typeof handler==="function"){
      try{handler(file,blob,name);delivered=true;}catch(e){}
    }
    if(!delivered&&activeTool&&activeTool.id===targetId){
      var dt=null;
      try{dt=new DataTransfer();dt.items.add(file);}catch(e){}
      if(activeTool.special==="image"&&$("imgFile")&&dt){
        $("imgFile").files=dt.files;
        $("imgFile").dispatchEvent(new Event("change",{bubbles:true}));
        delivered=true;
      }else if($("fileUI")&&!$("fileUI").hidden&&$("fileIn")&&dt){
        $("fileIn").files=dt.files;
        $("fileIn").dispatchEvent(new Event("change",{bubbles:true}));
        if(typeof dzRenderChips==="function")dzRenderChips("file");
        delivered=true;
      }
    }
    if(!delivered&&activeTool&&activeTool.id===targetId&&dt){
      var cand=document.querySelectorAll('#toolExtras input[type="file"], .widget input[type="file"], [id$="UI"] input[type="file"]');
      for(var ci=0;ci<cand.length;ci++){if(cand[ci].offsetParent!==null){try{cand[ci].files=dt.files;cand[ci].dispatchEvent(new Event("change",{bubbles:true}));delivered=true;break;}catch(e){}}}
    }
    if(!delivered&&activeTool&&activeTool.id===targetId&&blob&&blob.text&&$("toolInput")&&!$("textUI").hidden){
      blob.text().then(function(tx){$("toolInput").value=tx;$("toolInput").dispatchEvent(new Event("input",{bubbles:true}));});
      delivered=true;
    }
    if(typeof toast==="function")toast(delivered?("Sent "+(name||"file")+" → "+(activeTool?tName(activeTool):targetId)):("Opened "+targetId+" — choose the file there to continue."));
  },80);
};
function copyImageBlobToClipboard(blob){
  function doWrite(pngBlob){
    if(!navigator.clipboard||!navigator.clipboard.write||typeof ClipboardItem==="undefined"){
      if(typeof toast==="function")toast("Clipboard image copy isn’t supported in this browser — use Download instead.");
      return;
    }
    navigator.clipboard.write([new ClipboardItem({"image/png":pngBlob})]).then(function(){
      if(typeof toast==="function")toast("Image copied to clipboard!");
    },function(){
      if(typeof toast==="function")toast("Clipboard write was blocked — use Download instead.");
    });
  }
  if(blob.type==="image/png"){doWrite(blob);return;}
  var u=URL.createObjectURL(blob),im=new Image();
  im.onload=function(){
    var c=document.createElement("canvas");c.width=im.width;c.height=im.height;
    c.getContext("2d").drawImage(im,0,0);
    URL.revokeObjectURL(u);
    c.toBlob(function(pb){if(pb)doWrite(pb);},"image/png");
  };
  im.onerror=function(){URL.revokeObjectURL(u);if(typeof toast==="function")toast("Could not prepare image for clipboard.");};
  im.src=u;
}
function handoffTargetsFor(blob,name){
  /* Core PDF tools carry labelled next-tool buttons on their result
     card (Batch 2) — the generic pills would only duplicate them.
     Same for image tools with SP2_NEXT entries (Image UX B2). */
  if(typeof sp2IsCore==="function"&&sp2IsCore())return [];
  if(activeTool&&typeof SP2_NEXT!=="undefined"&&SP2_NEXT[activeTool.id])return [];
  var mime=(blob&&blob.type||"").toLowerCase(),nm=(name||"").toLowerCase();
  var list=[];
  var src=activeTool&&activeTool.id;
  var CHAINS={
    "pdf-merge":[["pdf-compress","Compress"],["auto-redact-pii","Auto-redact PII"],["pdf-protect","Password protect"]],
    "pdf-compress":[["auto-redact-pii","Auto-redact PII"],["pdf-protect","Password protect"]],
    "auto-redact-pii":[["pdf-redaction-check","Verify redaction"],["pdf-protect","Password protect"]],
    "ocr":[["ai-extract-key","AI extract to JSON/CSV"],["pdf-tables","Extract tables"]],
    "ocr-search-pdf":[["pdf-tables","Extract tables"],["ai-extract-key","AI extract data"],["pdf-text","Extract text"]],
    "scan-pdf":[["ocr-search-pdf","Make searchable (OCR)"],["pdf-compress","Compress"]],
    "pdf-tables":[["csv-studio","Open in CSV Studio"],["sql-playground","Query with local SQL"],["csv-charts","Chart it"]],
    "doc-data-extractor":[["csv-studio","Open in CSV Studio"],["sql-playground","Query with local SQL"]],
    "ai-extract-key":[["csv-studio","Open in CSV Studio"],["sql-playground","Query with local SQL"],["json-studio","Open in JSON Studio"]],
    "image-compress":[["image-convert","Convert format"],["photo-editor","Edit photo"]],
    "image-convert":[["image-compress","Compress image"]],
    "csv-studio":[["sql-playground","Query with local SQL"],["csv-charts","Chart it"]],
    "json-format":[["json-validate","Validate JSON"],["json-studio","Open in JSON Studio"]],
    "xlsx-csv":[["csv-studio","Open in CSV Studio"],["sql-playground","Query with local SQL"]]
  };
  if(src&&CHAINS[src])list=CHAINS[src].slice();
  if(mime==="application/pdf"||/\.pdf$/.test(nm)){
    list=[["pdf-studio","PDF Studio"],["pdf-compress","Compress PDF"]];
  }else if(mime==="image/gif"||/\.gif$/.test(nm)){
    list=[["gif-editor","GIF Editor"],["img-viewer","Image Viewer"],["image-convert","Convert to a still"]];
  }else if(mime==="image/bmp"||/\.bmp$/.test(nm)){
    list=[["image-convert","Convert format"],["img-dimensions","Check its details"],["image-compress","Image Compressor"]];
  }else if(mime==="application/zip"||/\.zip$/.test(nm)){
    /* Image UX B6: a ZIP can be opened by Extract ZIP (carried), and the
       batch tools are the sensible next stop for making another one
       (goto only — a ZIP cannot be fed to a single-image tool). */
    list=[["zip-extract","Extract this ZIP"],["batch-image","Process a batch instead",false]];
  }else if(mime==="image/svg+xml"||/\.svg$/.test(nm)){
    list=[["svg-png","SVG to PNG"],["favicon-set","Favicon Set"]];
  }else if(/^image\/(png|jpeg|jpg|webp)$/.test(mime)||/\.(png|jpe?g|webp)$/.test(nm)){
    list=[["photo-editor","Photo Editor"],["image-compress","Image Compressor"]];
  }else if(/^audio\//.test(mime)||/\.(wav|mp3|ogg|m4a)$/.test(nm)){
    list=[["audio-studio","Audio Studio"],["spectrogram","Spectrogram"]];
  }
  if(!list.length&&(/\.csv$|\.tsv$/.test(nm)||mime==="text/csv")){
    list=[["csv-studio","Open in CSV Studio"],["sql-playground","Query with local SQL"],["csv-charts","Chart it"],["csv-profile","Profile columns"]];
  }else if(!list.length&&(/\.parquet$|\.avro$|\.feather$|\.arrow$/.test(nm))){
    list=[["parquet-viewer","View / profile Parquet"]];
  }else if(!list.length&&(/\.json$/.test(nm)||mime==="application/json")){
    list=[["json-studio","Open in JSON Studio"],["json-format","Format JSON"],["sql-playground","Query with local SQL"]];
  }else if(!list.length&&(/\.xlsx$|\.xls$|\.ods$/.test(nm))){
    list=[["sheet-studio","Open in Sheet Studio"],["xlsx-csv","Convert to CSV"],["csv-studio","Open in CSV Studio"]];
  }else if(!list.length&&(/\.(txt|md|markdown)$/.test(nm)||mime.indexOf("text/")===0)){
    list=[["ai-extract-key","AI extract to JSON/CSV"],["csv-studio","Open as CSV"]];
  }
  if(list.length)list.push(["workflow-builder","Build a pipeline",false]);
  /* Batch tools carry their own labelled next steps on the result card,
     which suppress these generic pills (see the SP2_NEXT check above). */
  return list.filter(function(pair){
    if(activeTool&&activeTool.id===pair[0])return false;
    return !!toolById(pair[0]);
  });
}
function shareDlFile(url){
  var rec=DL_FILES[url];
  if(!rec){toast("That file is no longer staged — run the tool again.");return;}
  var file=null;
  try{file=new File([rec.blob],rec.name,{type:rec.blob.type||"application/octet-stream"});}catch(e){}
  if(!file||!navigator.share){toast("Sharing is not available in this browser — use the Download button instead.");return;}
  navigator.share({files:[file],title:rec.name}).catch(function(err){
    if(err&&err.name!=="AbortError")toast("The share sheet was blocked — use the Download or Open button instead.");
  });
}
dlBlob=function(blob,name,opts){
  if(!blob)return;
  var url=URL.createObjectURL(blob);
  DL_FILES[url]={blob:blob,name:name};
  var bar=$("dlBar"),links=$("dlLinks");
  if(bar&&links){
    for(var i=links.children.length-1;i>=0;i--){
      var old=links.children[i];
      if(old.getAttribute&&old.getAttribute("data-dl-name")===name){
        var ou=old.getAttribute("data-dl-url");links.removeChild(old);
        var ix=DL_URLS.indexOf(ou);if(ix>=0)DL_URLS.splice(ix,1);
        if(ou){delete DL_FILES[ou];try{URL.revokeObjectURL(ou);}catch(e){}}
      }
    }
    var sz=fmtBytes(blob.size);
    var wrap=document.createElement("span");wrap.className="dl-item";wrap.setAttribute("data-dl-name",name);wrap.setAttribute("data-dl-url",url);
    var a=document.createElement("a");a.className="act dl-link"+(opts&&opts.secondary?" sp-dl-secondary":"");a.href=url;a.download=name;
    a.textContent=(opts&&opts.label)?opts.label:("⬇ Download "+name+" ("+sz+")");
    wrap.appendChild(a);
    var isImg=/^image\/(png|jpeg|jpg|webp|bmp)$/i.test(blob.type||"")||/\.(png|jpe?g|webp|bmp)$/i.test(name||"");
    if(isImg){
      var cb=document.createElement("button");cb.type="button";cb.className="act2 dl-copy";cb.textContent="📋 Copy";
      cb.addEventListener("click",function(){copyImageBlobToClipboard(blob);});
      wrap.appendChild(cb);
    }
    if(SHARE_FILES_OK){
      var sb=document.createElement("button");sb.type="button";sb.className="act2 dl-share";sb.textContent="Share / Save to Files";
      sb.addEventListener("click",function(){shareDlFile(url);});
      wrap.appendChild(sb);
    }
    var op=document.createElement("a");op.className="act2 dl-open";op.href=url;op.target="_blank";op.rel="noopener";op.textContent="Open";
    wrap.appendChild(op);
    /* Image UX B6 (parity floor): delete a staged result, and say plainly
       how long staged results live. */
    var del=document.createElement("button");del.type="button";del.className="act2 dl-delete";
    del.textContent="✕ Delete";del.setAttribute("aria-label","Delete staged result "+name);
    del.addEventListener("click",function(){
      if(wrap.parentNode)wrap.parentNode.removeChild(wrap);
      var ix2=DL_URLS.indexOf(url);if(ix2>=0)DL_URLS.splice(ix2,1);
      delete DL_FILES[url];try{URL.revokeObjectURL(url);}catch(e){}
      if(links&&!links.children.length&&bar)bar.hidden=true;
      if(typeof toast==="function")toast("Deleted "+name+" from this tab.");
    });
    wrap.appendChild(del);
    if(bar&&!bar.querySelector(".dl-retention")){
      var rn=document.createElement("span");rn.className="dl-retention";
      rn.style.cssText="flex:1 1 100%;font-size:.82rem;color:var(--ink-2)";
      rn.textContent="Staged on this device only — nothing was uploaded. Closing or reloading this tab deletes staged results; use ✕ Delete to remove one now.";
      bar.appendChild(rn);
    }
    var targets=handoffTargetsFor(blob,name);
    if(targets.length){
      var ho=document.createElement("div");ho.className="dl-handoff";
      var lbl=document.createElement("span");lbl.className="dl-handoff-lbl";lbl.textContent="Continue with…";
      ho.appendChild(lbl);
      targets.forEach(function(pair){
        var pb=document.createElement("button");pb.type="button";pb.className="dl-handoff-pill";pb.textContent=pair[1];
        pb.setAttribute("data-handoff",pair[0]);
        pb.addEventListener("click",function(){
          if(pair.length>2&&pair[2]===false){if(typeof gotoTool==="function")gotoTool(pair[0]);}
          else window.handoffToTool(pair[0],blob,name);
        });
        ho.appendChild(pb);
      });
      wrap.appendChild(ho);
    }
    links.appendChild(wrap);DL_URLS.push(url);bar.hidden=false;
    try{bar.scrollIntoView({behavior:"smooth",block:"nearest"});}catch(e){try{bar.scrollIntoView();}catch(e2){}}
  }else{
    DL_URLS.push(url);
  }
};
function clearDlBar(){
  DL_URLS.forEach(function(u){try{URL.revokeObjectURL(u);}catch(e){}});DL_URLS=[];DL_FILES={};
  var l=$("dlLinks");if(l)l.innerHTML="";var b=$("dlBar");if(b)b.hidden=true;
}
function toolKind(t){
  if(t.widget)return "widget";
  if(t.special==="image")return "image";
  if(t.special==="pdf"||t.special==="pdfsig"||t.special==="qpdf"||t.special==="filecrypt"||t.special==="exif"||t.special==="file"||t.special==="ocr"||t.special==="docx"||t.special==="xlsx"||t.special==="pptx"||t.special==="video"||t.special==="aiimg"||t.special==="aiaudio"||t.special==="aipdf"||t.special==="audiotool"||t.special==="videotool"||t.special==="batchimg"||t.special==="spectro"||t.special==="aicolor")return "file";
  return "text";
}
var CALC_GUIDES={
"snowflake-cost":{
 inputs:[
  ["Mode","Simple answers business questions (data volume, queries a day) and derives a warehouse for you. Technical exposes every lever yourself. Start in Simple; switch to Technical when you know your warehouse."],
  ["Edition","Which Snowflake edition the account runs. The edition sets the price of every single credit — warehouse, serverless and cloud-services alike — so it reprices the whole bill, not one feature."],
  ["Cloud & region","Where the account lives. The same credit costs $2.00 in US East and $3.25 in GCP Dammam; storage moves too ($23/TB in AWS US East, $40.50 in São Paulo). Usually fixed by latency or data residency — but price it once."],
  ["Warehouse size","The compute engine that runs queries. Credits per hour double with each size: X-Small 1, Small 2, Medium 4, Large 8, up to 512. Bigger is faster per query, not cheaper per query."],
  ["Generation","Gen2 — the default for new warehouses — bills 1.35× the Gen1 credits on AWS/GCP and 1.25× on Azure (up to 4X-Large). A calculator using Gen1 rates understates a modern account by 25–35%."],
  ["Clusters (multi-cluster)","Extra copies of the same warehouse that start under concurrency. They multiply compute while they run — they fix queues of waiting queries, not slow queries."],
  ["Runtime","How long warehouses actually run. Scheduled hours bill those hours; always-on bills 730 hours a month. Billing is per second with a 60-second minimum per start, and idle time before auto-suspend is billed time."],
  ["Storage","Daily-average compressed data, including Time Travel and Fail-safe copies, billed per TB per month at your region's rate."],
  ["Cloud services","Compilation, metadata, logins and result caching, billed at 4.4 credits/hour of use — but only the part above 10% of that day's warehouse credits is charged. Most accounts pay $0; accounts with millions of tiny queries can pay real money."],
  ["Serverless features","Compute with no warehouse attached: automatic clustering, materialized views, search optimization and replication at 2× a compute-hour; query acceleration at 1×; serverless tasks 0.9× (Flex 0.5×); Snowpipe 0.0037 credits per GB loaded. Resource monitors cannot see this spend."],
  ["Data transfer out","Billed in dollars, not credits: free inside the same region, $20/TB to another region on the same cloud, $90/TB to another cloud or the internet (from AWS US East)."],
  ["Capacity discount %","Your negotiated contract discount on credits, if you have one. On-demand has no minimum; capacity deals typically cut credit prices 20–30%, but the exact figure is unpublished — enter yours. AI Credits are never discounted."]
 ],
 personas:[
  ["Engineer","Watch generation and runtime first: Gen2 is the default, auto-suspend is the cheapest optimisation there is, and serverless features spend credits where your resource monitors cannot see them."],
  ["Analyst","Your queries run on shared warehouses — the bill you cause is your queries' share of warehouse runtime, not a per-query price tag. The Cost-per-Query Calculator turns that into a number per dashboard."],
  ["Finance","Budget from the itemised lines, not the headline: edition reprices everything, region adds up to 62%, and the capacity discount only applies to credits — never to storage dollars, egress dollars or AI Credits."],
  ["Manager","The two questions that decide the bill: how many hours do warehouses run, and which edition are we on? An always-on X-Small on Enterprise ($2,190/mo) costs more than a Medium that works office hours. Runtime pattern beats size."]
 ],
 example:"<p><b>The setup:</b> one Medium warehouse, Gen2, Enterprise edition, AWS US East (N. Virginia), running 8 hours a day for 22 workdays, with 10 TB stored.</p><p><b>Compute:</b> Medium is 4 credits/hr on Gen1; Gen2 bills 4 × 1.35 = 5.4 credits/hr. 5.4 × 176 hours = 950.4 credits × $3.00 (Enterprise) = <b>$2,851.20/month</b>. The same warehouse priced as Gen1 would read $2,112.00 — the Gen2 line is why older calculators understate modern accounts.</p><p><b>Storage:</b> 10 TB × $23 = <b>$230.00/month</b>. <b>Total: $3,081.20/month</b> before cloud services, serverless, egress and AI — each itemised separately in the result.</p><p><b>The cautionary tale:</b> an X-Small on Enterprise that never suspends runs 730 hours: 1 × 730 × $3.00 = <b>$2,190/month</b> — nearly as much as the working Medium, for doing almost nothing.</p>",
 compare:{h:["Edition","Credit price (US regions)","The worked example, per month","What the step up buys"],
  rows:[
   ["Standard","$2.00","$2,130.80","Core platform, Time Travel 1 day"],
   ["Enterprise","$3.00","$3,081.20","Multi-cluster, 90-day Time Travel, materialized views, search optimization"],
   ["Business Critical","$4.00","$4,031.60","Customer-managed keys, PrivateLink, failover/failback, HIPAA/PCI support"],
   ["VPS","$6.00","$5,932.40","Business Critical in an isolated deployment, plus an annual fee"]
  ]},
 driversTitle:"What drives your bill",
 drivers:[
  ["Runtime pattern",95,"Always-on vs scheduled is the single biggest lever — 730 hours vs 176 hours is a 4× difference before size is even discussed."],
  ["Edition",82,"Repricing every credit in the account: Standard → Enterprise is +50% on the entire compute bill, not on one feature."],
  ["Warehouse size & generation",70,"Each size doubles credits/hour, and Gen2 multiplies by 1.35 (AWS/GCP) or 1.25 (Azure)."],
  ["Serverless features",45,"Clustering, materialized views, replication and Snowpipe spend quietly, with no warehouse to suspend and no resource monitor watching."],
  ["Storage",25,"Small at first ($23/TB), but Time Travel and Fail-safe copies ride along — it grows with retention, not with queries."],
  ["Data transfer out",15,"Zero until data leaves the region — then $20–$90 per TB, in dollars, on top of credits."]
 ],
 article:"snowflake-cost"
},
"cost-per-query":{
 inputs:[
  ["Credits used (period)","Total warehouse credits for the period you are examining — a day, a week, a month. Get it from ACCOUNT_USAGE.WAREHOUSE_METERING_HISTORY, not from a guess."],
  ["Queries in period","How many queries ran in that same period, from QUERY_HISTORY. The same period for both numbers, or the division is meaningless."],
  ["$ per credit","Your edition-and-region credit price ($2.00 Standard US, $3.00 Enterprise US…). The Snowflake Cost Calculator's price line gives you the exact figure for your account."]
 ],
 personas:[
  ["Engineer","The average hides the crime scene: typically a handful of queries burn most of the credits. Sort QUERY_HISTORY by credits descending before optimising anything."],
  ["Analyst","This is your dashboard's unit economics. Multiply cost per refresh by refreshes per day — a 15-minute auto-refresh is 96 runs a day, and that is usually the real line item."],
  ["Finance","Cost per query × query volume is a forecastable run-rate. When volume grows 20%, this bill grows 20% unless someone changes the pattern."],
  ["Manager","Use it to price requests: 'a live dashboard for 200 people' becomes a monthly number you can approve or push back on with evidence."]
 ],
 example:"<p><b>The setup:</b> 1,200 credits in a month, 45,000 queries, $2.50 per credit (the calculator's defaults).</p><p><b>Period cost:</b> 1,200 × $2.50 = <b>$3,000</b>. <b>Cost per query:</b> $3,000 ÷ 45,000 = <b>$0.0667</b>. <b>Queries per $1:</b> 15.</p><p><b>Why it matters:</b> if one dashboard is 3,000 of those queries and refreshes every 15 minutes, it alone is roughly $200/month — before anyone has looked at it once.</p>",
 compare:{h:["Pattern","Queries / month","At $0.0667 each","Note"],
  rows:[
   ["Dashboard, hourly refresh (24/7)","~730 runs","~$49","The cheap pattern — if anyone actually looks hourly"],
   ["Dashboard, 15-min refresh (24/7)","~2,920 runs","~$195","Same dashboard, 4× the runs and 4× the cost — refresh speed is a budget decision"],
   ["dbt model every 15 min","~2,900 runs","Varies","Price the run, not the query — a run bundles many queries"]
  ]},
 driversTitle:"What drives your bill",
 drivers:[
  ["Refresh frequency",90,"Schedules multiply everything: halving refresh frequency halves that workload's cost, instantly."],
  ["The top 10 queries",80,"Averages lie — a few heavy queries usually hold most of the credits. Fix them and the average follows."],
  ["Credit price (edition)",55,"Same queries cost 50% more the day the account moves Standard → Enterprise."],
  ["Idle warehouse time",50,"Credits include the warehouse idling before auto-suspend — that time is inside your numerator."]
 ],
 article:"cost-per-query"
},
"kafka-partitions":{
 inputs:[
  ["Target throughput (MB/s)","The peak sustained write rate the topic must carry — measured or honestly forecast, in megabytes per second."],
  ["Per-partition throughput (MB/s)","What one partition can push on your brokers and disks. ~10 MB/s is a conservative planning figure; measure yours before trusting it."],
  ["Consumer parallelism needed","How many consumers must work the topic at once. A partition can feed exactly one consumer per group — partitions cap parallelism, hard."]
 ],
 personas:[
  ["Engineer","Partitions can only increase later, never decrease, and re-keying reshuffles ordering. Start at the recommendation; ordering is per-partition, per-key only."],
  ["Analyst","If your streaming table lags at peak, this is the first arithmetic to check: is the topic's partition count below what the throughput needs?"],
  ["Finance","Partitions are not free: each one costs broker memory, file handles and recovery time. 1,000 partitions 'for headroom' is an infrastructure bill, not insurance."],
  ["Manager","The decision is one-way. Approving too few means a migration later; approving absurdly many means paying for idle parallelism forever."]
 ],
 example:"<p><b>The setup:</b> 50 MB/s target, 10 MB/s per partition, 12 consumers needed (the calculator's defaults).</p><p><b>For throughput:</b> 50 ÷ 10 = <b>5 partitions</b>. <b>For parallelism:</b> <b>12 partitions</b>. <b>Recommendation: 12</b> — the larger of the two, because consumers are the binding constraint here.</p>",
 compare:{h:["Choice","Effect","Risk"],
  rows:[
   ["5 partitions","Meets throughput exactly","Only 5 consumers can work — the other 7 idle; no headroom"],
   ["12 partitions","Throughput + full consumer parallelism","The balanced starting point"],
   ["100 partitions","Huge headroom","Broker overhead, slower recovery, ordering spread thin — cost without benefit today"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Consumer parallelism",90,"One consumer per partition per group — this is usually the binding constraint."],
  ["Peak throughput",75,"Size for the peak you can defend in a design review, not the average day."],
  ["Per-partition throughput",55,"A hardware-and-message-size number — measure it on your brokers, not from a blog post."],
  ["Key distribution",40,"Skewed keys overload single partitions no matter how many exist."]
 ],
 article:"kafka-partitions"
},
"snowflake-sizer":{
 inputs:[
  ["Largest table (GB)","The biggest table the warehouse will scan. Query cost follows bytes scanned far more than row counts."],
  ["Concurrent queries (peak)","How many queries must run at the same moment at peak. Concurrency is a clustering problem (multi-cluster), not a size problem."]
 ],
 personas:[
  ["Engineer","Scale UP for complexity and data volume; scale OUT (multi-cluster) for concurrency. Then prove it with real queries and a week of ACCOUNT_USAGE."],
  ["Analyst","If your dashboard is slow at 9 AM and fine at noon, that is concurrency — ask for clusters, not a bigger warehouse."],
  ["Finance","Every size step doubles the hourly rate. A warehouse two sizes too big, running all day, is the classic silent overspend."],
  ["Manager","Treat the recommendation as the starting bid for a load test, never as the commitment."]
 ],
 example:"<p><b>The setup:</b> largest table 200 GB, 8 concurrent queries at peak (the calculator's defaults).</p><p><b>Recommendation: Medium</b> — big enough for 200 GB scans, and 8 concurrent queries sit within one warehouse's comfort. Push concurrency past ~8 and the advice changes to multi-cluster, not to Large.</p><p><b>What it costs to be wrong:</b> on Enterprise US pricing, a Medium is $12/hr of runtime (Gen1) vs $24 for a Large — over a working month that is roughly $2,112 vs $4,224 for the same queries.</p>",
 compare:{h:["Situation","Move","Why"],
  rows:[
   ["Queries slow, nobody waiting","Scale up one size","The query itself needs more compute"],
   ["Queries queue at peak","Add clusters (multi-cluster)","Waiting is concurrency, not slowness"],
   ["Bill high, queries fast","Scale down + auto-suspend 60s","You are paying for idle capacity"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Bytes scanned",85,"Table size and pruning decide the compute a query needs."],
  ["Peak concurrency",70,"Simultaneous queries decide clusters, not size."],
  ["Query complexity",50,"Joins and aggregations over big tables push size up faster than raw volume does."]
 ],
 article:"snowflake-sizer"
},
"emi":{
 inputs:[
  ["Loan amount (₹)","The principal you actually receive — after any amount the lender deducts upfront. EMI is charged on the sanctioned principal."],
  ["Annual interest (%)","The nominal yearly rate. What matters is whether it is fixed or floating, and whether it is charged on a reducing balance (standard for bank loans) — this calculator assumes reducing balance, monthly rests."],
  ["Tenure (months)","The repayment period in months. Tenure is the quiet lever: stretching it cuts the EMI but grows total interest sharply."]
 ],
 personas:[
  ["Engineer","The formula is EMI = P·r(1+r)ⁿ ÷ ((1+r)ⁿ − 1) with r = annual rate ÷ 1200. Model prepayments yourself: one extra EMI a year cuts a 20-year loan by roughly 3–4 years."],
  ["Analyst","Compare loan offers on total interest + fees, never on EMI alone — a lower EMI usually just means a longer tenure and more interest."],
  ["Finance","Add processing fees, insurance bundling and foreclosure charges to the comparison; a 0.25% rate difference on ₹40L over 20 years is about ₹1.2L of interest."],
  ["Manager","Affordability rule of thumb: keep total EMIs under ~40% of take-home pay, so the loan survives a bad quarter, not just a good month."]
 ],
 example:"<p><b>The setup:</b> ₹10,00,000 at 9% for 5 years (60 months) — the calculator's defaults.</p><p><b>EMI: ≈ ₹20,758/month.</b> Total paid: ≈ ₹12,45,500. <b>Total interest: ≈ ₹2,45,500</b> — about a quarter of the principal, on a mid-size loan at a normal rate.</p><p><b>The tenure trap:</b> stretch the same loan to 7 years and the EMI falls to ≈ ₹16,089 — but total interest climbs to ≈ ₹3,51,480. The 'cheaper' loan costs ₹1L more.</p>",
 compare:{h:["Tenure","EMI (₹10L @ 9%)","Total interest","Reading"],
  rows:[
   ["3 years (36 mo)","≈ ₹31,800","≈ ₹1,44,790","Highest EMI, least interest"],
   ["5 years (60 mo)","≈ ₹20,758","≈ ₹2,45,500","The balanced default"],
   ["7 years (84 mo)","≈ ₹16,089","≈ ₹3,51,480","Lowest EMI, most interest"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Tenure",90,"The strongest lever on total interest — and the one lenders adjust to make EMI look small."],
  ["Interest rate",75,"Half a percent on a long loan is lakhs, not thousands. Negotiate it like it matters."],
  ["Principal",60,"Linear: borrow 20% less, pay roughly 20% less interest."],
  ["Prepayments",55,"Early principal cuts interest out of proportion to the amount — the cheapest 'return' most borrowers can earn."]
 ],
 article:"emi"
},
"income-tax":{
 inputs:[
  ["Gross annual salary (Rs)","Your total salary before any deduction. The calculator subtracts the standard deduction itself: Rs 75,000 under the new regime, Rs 50,000 under the old."],
  ["Deductions under old regime (Rs)","Everything you claim only under the old regime, added together: 80C up to Rs 1.5 lakh, 80D health premium, HRA exemption, home-loan interest up to Rs 2 lakh and similar items. Leave it at zero to see the new regime win by default."],
  ["Age group","The old regime gives higher nil slabs to seniors: Rs 3 lakh nil at 60 to 80, Rs 5 lakh nil above 80. The new regime has the same slabs at every age."]
 ],
 personas:[
  ["Engineer","The break-even is a single number: if your old-regime deductions are small, the new regime wins. Run your real deduction total, not a hopeful one."],
  ["Analyst","The Rs 12 lakh rebate is the cliff: taxable income of Rs 12 lakh pays nil tax under the new regime, and marginal relief caps the tax just above it."],
  ["Finance","Compare total tax including the 4% cess, and remember surcharge above Rs 50 lakh is not in this figure."],
  ["Manager","Salary up to Rs 12.75 lakh pays nil tax under the new regime once the Rs 75,000 standard deduction is counted."]
 ],
 example:"<p><b>The setup:</b> salary Rs 15,00,000, old-regime deductions Rs 1,50,000 (the calculator's defaults).</p><p><b>New regime:</b> taxable income Rs 14,25,000. Slab tax Rs 93,750, no rebate, plus 4% cess Rs 3,750 = <b>Rs 97,500</b>.</p><p><b>Old regime:</b> taxable income Rs 13,00,000. Slab tax Rs 2,02,500, plus 4% cess Rs 8,100 = <b>Rs 2,10,600</b>. The new regime saves Rs 1,13,100 here, because Rs 1.5 lakh of deductions is not enough to beat the new regime's wider slabs.</p>",
 compare:{h:["Salary","New regime tax","Old regime tax (Rs 1.5L deductions)","Winner"],
  rows:[
   ["Rs 10,00,000","Nil (rebate)","Rs 75,400","New"],
   ["Rs 15,00,000","Rs 97,500","Rs 2,10,600","New"],
   ["Rs 25,00,000","Rs 3,19,800","Rs 5,22,600","New"],
   ["Rs 50,00,000","Rs 10,99,800","Rs 13,02,600","New, before surcharge"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Old-regime deductions",90,"The whole comparison turns on this one number: large 80C, HRA and home-loan claims are the only way the old regime wins."],
  ["The Rs 12 lakh rebate",75,"Under the new regime, taxable income up to Rs 12 lakh pays nil tax, so salary up to Rs 12.75 lakh is tax-free."],
  ["Standard deduction",50,"Rs 75,000 under the new regime against Rs 50,000 under the old: a built-in Rs 25,000 head start for the new regime."],
  ["Cess and surcharge",30,"4% cess applies to both; surcharge above Rs 50 lakh is not in this calculator and favours neither regime."]
 ],
 article:"income-tax"
},
"rd-calc":{
 inputs:[
  ["Monthly deposit (Rs)","The fixed amount you put in every month. Post office RD accepts Rs 100 a month and up, in multiples of Rs 10."],
  ["Years","The term. Post office RD runs 5 years and can be extended; the calculator accepts 1 to 10."],
  ["Rate (% p.a.)","The notified RD rate, compounded quarterly. The default 6.7% is the rate notified for 1 Apr to 30 Jun 2026."]
 ],
 personas:[
  ["Engineer","The quarterly-compounding formula is the whole tool: deposits mid-quarter earn less than the headline rate suggests, which is why the effective yield is shown."],
  ["Analyst","Compare the maturity against a fixed deposit of the same total: RD wins on discipline, FD wins on a lump sum you already hold."],
  ["Finance","RD interest is taxable in the year it accrues, and there is no 80C benefit on RD deposits."],
  ["Manager","A Rs 5,000 monthly RD is a forced-saving habit with a guaranteed outcome: about Rs 3.57 lakh after 5 years."]
 ],
 example:"<p><b>The setup:</b> Rs 5,000 a month for 5 years at 6.7%, compounded quarterly (the calculator's defaults).</p><p><b>Invested:</b> Rs 3,00,000. <b>Interest:</b> Rs 56,829. <b>Maturity value: Rs 3,56,829.</b></p><p><b>The shape:</b> the interest is only about 19% of what you put in, because each deposit earns for a different length of time: the first deposit works 5 years, the last one works one month.</p>",
 compare:{h:["Monthly deposit","Invested (5 years)","Maturity at 6.7%","Interest"],
  rows:[
   ["Rs 1,000","Rs 60,000","Rs 71,366","Rs 11,366"],
   ["Rs 5,000","Rs 3,00,000","Rs 3,56,829","Rs 56,829"],
   ["Rs 10,000","Rs 6,00,000","Rs 7,13,658","Rs 1,13,658"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Monthly amount",85,"Linear: double the deposit, double the maturity."],
  ["Term",70,"Longer terms let early deposits compound longer, so the interest share grows with tenure."],
  ["Rate",55,"The rate is set quarterly by the government and has been 6.7% since early 2024."],
  ["Deposit timing",25,"Deposits early in the month earn marginally more than late ones under quarterly compounding."]
 ],
 article:"rd-calc"
},
"scss-calc":{
 inputs:[
  ["Deposit (Rs)","The lump sum you place. SCSS caps it at Rs 30 lakh per person; the minimum is Rs 1,000."],
  ["Rate (% p.a.)","The notified SCSS rate, paid quarterly. The default 8.2% is the rate notified for 1 Apr to 30 Jun 2026."]
 ],
 personas:[
  ["Engineer","Interest is paid out, not compounded: the quarterly figure is simply deposit times rate divided by 4, every quarter, for 5 years."],
  ["Analyst","At Rs 15 lakh the quarterly payout is Rs 30,750: a predictable income line for a retiree's budget, not a growth story."],
  ["Finance","SCSS interest is fully taxable, and deposits up to Rs 1.5 lakh qualify under 80C."],
  ["Manager","The 5-year lock-in with a 3-year extension option makes this a medium-term income decision, not a parking spot."]
 ],
 example:"<p><b>The setup:</b> Rs 15,00,000 at 8.2% for 5 years (the calculator's defaults).</p><p><b>Quarterly interest: Rs 30,750.</b> Yearly: Rs 1,23,000. <b>Total interest over 5 years: Rs 6,15,000</b>, and the Rs 15,00,000 deposit returns at maturity: <b>Rs 21,15,000</b> in total.</p>",
 compare:{h:["Deposit","Quarterly interest","Total interest (5 years)","Back at maturity"],
  rows:[
   ["Rs 5,00,000","Rs 10,250","Rs 2,05,000","Rs 7,05,000"],
   ["Rs 15,00,000","Rs 30,750","Rs 6,15,000","Rs 21,15,000"],
   ["Rs 30,00,000","Rs 61,500","Rs 12,30,000","Rs 42,30,000"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Deposit size",90,"The payout is strictly proportional: every extra lakh adds Rs 2,050 a quarter at 8.2%."],
  ["Rate",60,"8.2% is the highest rate among the small savings schemes, and it is reviewed quarterly."],
  ["Tenure",40,"5 years, extendable by 3: the rate is locked only for the deposit's term, not forever."],
  ["Tax on interest",35,"The payout is taxable income, so the after-tax quarterly figure is lower than Rs 30,750 for most retirees."]
 ],
 article:"scss-calc"
},
"mis-calc":{
 inputs:[
  ["Deposit (Rs)","The lump sum you place. MIS caps it at Rs 9 lakh for a single account and Rs 15 lakh for a joint account."],
  ["Rate (% p.a.)","The notified MIS rate, paid monthly. The default 7.4% is the rate notified for 1 Apr to 30 Jun 2026."]
 ],
 personas:[
  ["Engineer","Monthly payout is deposit times rate divided by 12: simple division, paid monthly, for 5 years."],
  ["Analyst","At Rs 9 lakh the payout is Rs 5,550 a month: useful as a top-up income, not a salary replacement."],
  ["Finance","MIS interest is taxable and is not reinvested, so the monthly figure is the whole return."],
  ["Manager","The 5-year lock-in means this suits money you will not need as a lump sum for five years."]
 ],
 example:"<p><b>The setup:</b> Rs 9,00,000 at 7.4% for 5 years (the calculator's defaults).</p><p><b>Monthly payout: Rs 5,550.</b> Yearly: Rs 66,600. <b>Total payout over 5 years: Rs 3,33,000</b>, and the Rs 9,00,000 deposit returns at maturity: <b>Rs 12,33,000</b> in total.</p>",
 compare:{h:["Deposit","Monthly payout","Total payout (5 years)","Back at maturity"],
  rows:[
   ["Rs 4,50,000","Rs 2,775","Rs 1,66,500","Rs 6,16,500"],
   ["Rs 9,00,000","Rs 5,550","Rs 3,33,000","Rs 12,33,000"],
   ["Rs 15,00,000","Rs 9,250","Rs 5,55,000","Rs 20,55,000"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Deposit size",90,"The payout scales exactly with the deposit: Rs 62 a month per Rs 10,000 at 7.4%."],
  ["Rate",55,"7.4% is reviewed quarterly by the government."],
  ["Tenure",35,"5 years fixed; premature closure is allowed with a penalty after one year."],
  ["Tax on interest",40,"The monthly payout is taxable income, unlike the deposit itself."]
 ],
 article:"mis-calc"
},
"nsc-calc":{
 inputs:[
  ["Investment (Rs)","The lump sum. NSC starts at Rs 1,000 with no maximum limit."],
  ["Rate (% p.a.)","The notified NSC rate, compounded annually. The default 7.7% is the rate notified for 1 Apr to 30 Jun 2026."]
 ],
 personas:[
  ["Engineer","Annual compounding for 5 years: Rs 10,000 becomes about Rs 14,490, which is the official cross-check printed in the notification."],
  ["Analyst","NSC's edge over a 5-year FD is the 80C deduction on the investment, not the rate itself."],
  ["Finance","The interest is deemed reinvested each year, so it also qualifies under 80C except in the final year; the interest is still taxable."],
  ["Manager","A 5-year lock-in with a government guarantee: this is a parking decision for tax-saving money, not a growth bet."]
 ],
 example:"<p><b>The setup:</b> Rs 1,00,000 at 7.7% for 5 years (the calculator's defaults).</p><p><b>Interest:</b> Rs 44,903. <b>Maturity value: Rs 1,44,903.</b> The cross-check: Rs 10,000 at this rate matures to about Rs 14,490.</p>",
 compare:{h:["Investment","Maturity (5 years)","Interest","Effective gain"],
  rows:[
   ["Rs 10,000","Rs 14,490","Rs 4,490","44.9%"],
   ["Rs 1,00,000","Rs 1,44,903","Rs 44,903","44.9%"],
   ["Rs 1,50,000","Rs 2,17,355","Rs 67,355","44.9%"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Rate",70,"7.7% compounded annually for 5 years is the whole return: the gain is fixed once the rate is set."],
  ["Tenure",50,"Fixed at 5 years; there is no early exit except on death or court order."],
  ["80C benefit",45,"The investment qualifies under 80C, which is the real reason most people buy NSC over a bank FD."],
  ["Tax on interest",30,"Interest is taxable each year even though it is paid only at maturity."]
 ],
 article:"nsc-calc"
},
"kvp-calc":{
 inputs:[
  ["Investment (Rs)","The lump sum. KVP starts at Rs 1,000 with no maximum limit."],
  ["Months held","How long the money stays in. The notified maturity is 115 months, when the money doubles at 7.5%."],
  ["Rate (% p.a.)","The notified KVP rate, compounded annually. The default 7.5% is the rate notified for 1 Apr to 30 Jun 2026."]
 ],
 personas:[
  ["Engineer","Doubling time is ln(2) divided by ln(1 + rate): at 7.5% that is 115 months, which is exactly the notified maturity."],
  ["Analyst","KVP's return is fully taxable with no 80C benefit, so compare it after tax against NSC or a 5-year FD."],
  ["Finance","Premature encashment is allowed after 2.5 years, so the lock-in is softer than NSC's."],
  ["Manager","A guaranteed doubling in under 10 years sounds large until you annualise it: 7.5% a year, the same as the rate."]
 ],
 example:"<p><b>The setup:</b> Rs 1,00,000 held 115 months at 7.5% (the calculator's defaults).</p><p><b>Value: about Rs 1,99,985</b> - the money doubles, as the notified 115-month maturity promises. Held only 60 months, the same Rs 1,00,000 would be about Rs 1,43,563.</p>",
 compare:{h:["Months held","Value of Rs 1,00,000","Gain"],
  rows:[
   ["60 months","Rs 1,43,563","Rs 43,563"],
   ["115 months","Rs 1,99,985","Rs 99,985"],
   ["180 months","Rs 2,95,888","Rs 1,95,888"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Time held",85,"Compounding does the work: the second half of the doubling period adds far more than the first."],
  ["Rate",60,"7.5% is reviewed quarterly; a rate change resets the doubling period for new deposits."],
  ["Tax",40,"KVP interest is fully taxable with no 80C deduction, which cuts the after-tax return below NSC's."],
  ["No upper limit",20,"There is no maximum investment, so KVP suits large lump sums that exceed other schemes' caps."]
 ],
 article:"kvp-calc"
},
"ssy-calc":{
 inputs:[
  ["Yearly deposit (Rs)","The amount deposited each financial year. SSY caps it at Rs 1,50,000 a year; the minimum is Rs 250."],
  ["Rate (% p.a.)","The notified SSY rate, compounded annually. The default 8.2% is the rate notified for 1 Apr to 30 Jun 2026."]
 ],
 personas:[
  ["Engineer","Deposits run 15 years, then the balance compounds untouched for 6 more years to maturity at 21: the last six years add nearly Rs 27 lakh on a Rs 1.5 lakh yearly deposit."],
  ["Analyst","SSY is the highest-rate small savings scheme, and the only one where deposit, interest and maturity are all tax-free."],
  ["Finance","The 80C deduction applies to the deposit, and the maturity is exempt: a rare triple tax benefit."],
  ["Manager","Open it before the girl turns 10, deposit every year for 15 years, and let the 21-year clock do the rest."]
 ],
 example:"<p><b>The setup:</b> Rs 1,50,000 a year for 15 years at 8.2% (the calculator's defaults).</p><p><b>Deposited:</b> Rs 22,50,000. <b>Value after 15 years:</b> Rs 44,75,989. <b>Maturity at 21 years: Rs 71,82,119</b> - interest of Rs 49,32,119 on Rs 22.5 lakh deposited.</p>",
 compare:{h:["Yearly deposit","Deposited (15 years)","Maturity (21 years)","Interest"],
  rows:[
   ["Rs 25,000","Rs 3,75,000","Rs 11,97,020","Rs 8,22,020"],
   ["Rs 1,00,000","Rs 15,00,000","Rs 47,88,079","Rs 32,88,079"],
   ["Rs 1,50,000","Rs 22,50,000","Rs 71,82,119","Rs 49,32,119"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Deposit discipline",85,"Missing years cannot be made up cheaply: the 15-year deposit window is the binding constraint."],
  ["The 6 idle years",75,"Interest keeps compounding from year 15 to 21 with no new deposits: about 60% growth on the year-15 balance."],
  ["Rate",60,"8.2% is the joint-highest small savings rate, reviewed quarterly."],
  ["Tax-free status",50,"EEE treatment means the maturity figure is the take-home figure, unlike FD or NSC."]
 ],
 article:"ssy-calc"
},
"epf-calc":{
 inputs:[
  ["Monthly basic + DA (Rs)","Your basic pay plus dearness allowance. EPF is calculated on this, not on gross salary."],
  ["Years to retirement","How many more years contributions run. The calculator assumes the same basic throughout, so treat the result as a floor if pay rises."],
  ["Current EPF balance (Rs)","What is already in the account. It keeps compounding alongside the new contributions."],
  ["EPF rate (% p.a.)","The EPFO rate, compounded monthly. The default 8.25% is the FY 2025-26 rate recommended by the Central Board of Trustees on 2 Mar 2026."]
 ],
 personas:[
  ["Engineer","Monthly deposit is 15.67% of basic: your 12% plus the employer's 3.67% EPF share. The other 8.33% goes to EPS pension, not into this balance."],
  ["Analyst","The corpus is dominated by compounding in the last decade: doubling the years roughly quadruples the corpus, not doubles it."],
  ["Finance","EPF is tax-free on withdrawal after 5 years of continuous service, and employee contributions up to Rs 2.5 lakh a year keep the interest tax-free."],
  ["Manager","A Rs 50,000 basic over 20 years builds about Rs 73.8 lakh from Rs 23.8 lakh contributed: the employer's share is doing a third of the work."]
 ],
 example:"<p><b>The setup:</b> basic plus DA Rs 50,000 a month, 20 years to go, current balance Rs 5,00,000, rate 8.25% (the calculator's defaults).</p><p><b>Monthly deposit:</b> Rs 7,835. <b>Total contributed:</b> Rs 23,80,400. <b>Interest:</b> Rs 50,02,182. <b>EPF corpus: Rs 73,82,582.</b></p>",
 compare:{h:["Basic + DA","Monthly deposit","Corpus after 20 years (no starting balance)","Interest share"],
  rows:[
   ["Rs 25,000","Rs 3,918","Rs 23,96,875","61%"],
   ["Rs 50,000","Rs 7,835","Rs 47,93,750","61%"],
   ["Rs 1,00,000","Rs 15,670","Rs 95,87,500","61%"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Years left",90,"Time is the biggest lever: the last 5 years add more corpus than the first 10."],
  ["Basic pay",80,"Contributions are a fixed share of basic, so every increment raises the deposit for all remaining years."],
  ["Rate",55,"8.25% has held for three years running; a 0.5% change moves a 20-year corpus by about 6%."],
  ["Current balance",35,"An existing balance compounds for the full remaining term, so it punches above its size."]
 ],
 article:"epf-calc"
},
"nps-calc":{
 inputs:[
  ["Monthly contribution (Rs)","What you put in every month. Employer contributions, if any, are on top of this figure."],
  ["Years to age 60","How long the money compounds. NPS matures at 60, with deferral allowed to 75."],
  ["Expected return (% p.a.)","Your assumed return, compounded monthly. NPS is market-linked: 10% is an assumption, not a promise."],
  ["Lump sum at exit (%)","60% lump sum with 40% annuity is the government rule; non-government subscribers may now take up to 80% lump sum with 20% annuity under the Dec 2025 PFRDA amendment."],
  ["Annuity rate (% p.a.)","The rate the insurer offers at retirement. 6% is a planning figure; the real rate is set when you buy the annuity."]
 ],
 personas:[
  ["Engineer","The corpus formula is a monthly annuity-due at the assumed return: small return changes compound into lakhs over 25 years."],
  ["Analyst","Only the first 60% of the corpus is tax-free as a lump sum, even if you take 80%: the extra 20% is taxable."],
  ["Finance","Employee contributions get an extra Rs 50,000 deduction under 80CCD(1B) in the old regime, on top of 80C."],
  ["Manager","Rs 10,000 a month for 25 years at 10% builds about Rs 1.34 crore: Rs 30 lakh contributed, Rs 1.04 crore of growth."]
 ],
 example:"<p><b>The setup:</b> Rs 10,000 a month for 25 years at 10%, 60% lump sum, 6% annuity rate (the calculator's defaults).</p><p><b>Corpus at 60: Rs 1,33,78,903.</b> Lump sum (60%): Rs 80,27,342, tax-free. Annuity amount (40%): Rs 53,51,561, buying a <b>monthly pension of about Rs 26,758</b> at 6%.</p>",
 compare:{h:["Monthly contribution","Contributed (25 years)","Corpus at 10%","Monthly pension"],
  rows:[
   ["Rs 5,000","Rs 15,00,000","Rs 66,89,452","Rs 13,379"],
   ["Rs 10,000","Rs 30,00,000","Rs 1,33,78,903","Rs 26,758"],
   ["Rs 20,000","Rs 60,00,000","Rs 2,67,57,807","Rs 53,516"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Years to 60",90,"Starting 5 years earlier adds roughly 60% to the corpus at the same monthly amount."],
  ["Expected return",80,"The return is the least certain input and the most powerful: 8% instead of 10% cuts the corpus by about a quarter."],
  ["Monthly amount",70,"Linear, but it also raises the 80CCD(1B) deduction value in the old regime."],
  ["Annuity rate",40,"Set by the insurer at retirement: a 1% lower annuity rate cuts the pension by about a sixth."]
 ],
 article:"nps-calc"
},
"gratuity-calc":{
 inputs:[
  ["Last drawn basic + DA per month (Rs)","Your final month's basic plus dearness allowance. Gratuity is calculated on this, not on gross salary."],
  ["Years of service","Completed years with the employer. A part-year over 6 months counts as a full year."],
  ["Sector","Government employees are fully exempt; private-sector staff are exempt up to the Rs 20 lakh lifetime cap."]
 ],
 personas:[
  ["Engineer","The formula is 15 days' wages per year on a 26-day month: basic times 15 times years divided by 26."],
  ["Analyst","Gratuity grows linearly with service, so it rewards staying: 20 years at Rs 80,000 basic is Rs 9,23,077."],
  ["Finance","The Rs 20 lakh cap is a lifetime limit across all employers, so a second job's gratuity shares the same cap."],
  ["Manager","Gratuity is payable within 30 days of it becoming due, with interest if the employer is late."]
 ],
 example:"<p><b>The setup:</b> last basic plus DA Rs 80,000 a month, 20 years of service, private sector (the calculator's defaults).</p><p><b>Gratuity payable: Rs 9,23,077</b> (80,000 x 15 x 20 / 26). <b>Tax-free: the full Rs 9,23,077</b>, since it is under the Rs 20 lakh cap. Taxable part: nil.</p>",
 compare:{h:["Basic + DA","Years","Gratuity","Tax-free (private)"],
  rows:[
   ["Rs 50,000","20","Rs 5,76,923","Rs 5,76,923"],
   ["Rs 80,000","20","Rs 9,23,077","Rs 9,23,077"],
   ["Rs 1,50,000","25","Rs 21,63,462","Rs 20,00,000"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Last basic pay",85,"Gratuity is priced on the final salary, so late-career increments lift the whole amount."],
  ["Years of service",80,"Linear: each extra year adds 15/26 of a month's basic."],
  ["The Rs 20 lakh cap",50,"Only very long service at high pay crosses it; below it, gratuity is fully tax-free for private staff."],
  ["Eligibility",30,"Five years of continuous service is the gate, waived on death or disablement."]
 ],
 article:"gratuity-calc"
},
"hra-calc":{
 inputs:[
  ["Basic + DA per year (Rs)","Your basic plus DA for the year. HRA exemption is worked out on this, not on gross salary."],
  ["HRA received per year (Rs)","The HRA component your employer actually pays you in the year."],
  ["Rent paid per year (Rs)","The rent you actually pay for the house you live in. You must live in rented accommodation to claim anything."],
  ["City","Metro means Delhi, Mumbai, Chennai or Kolkata at 50% of salary; every other city is non-metro at 40%."]
 ],
 personas:[
  ["Engineer","Exemption is the least of three numbers, so the binding one is usually rent less 10% of salary: raise the rent or the HRA and the exemption follows."],
  ["Analyst","Bengaluru, Hyderabad, Pune and Gurugram are non-metro for HRA at 40%: treating them as metros is the classic over-claim."],
  ["Finance","This exemption exists only under the old regime; under the new regime the full HRA is taxable, so it matters only when comparing regimes."],
  ["Manager","Paying Rs 15,000 a month in rent on a Rs 6 lakh basic exempts Rs 1,20,000 of HRA a year in a metro city."]
 ],
 example:"<p><b>The setup:</b> basic plus DA Rs 6,00,000 a year, HRA received Rs 2,40,000, rent paid Rs 1,80,000, metro city (the calculator's defaults).</p><p><b>The three numbers:</b> HRA received Rs 2,40,000; rent less 10% of salary Rs 1,20,000; 50% of salary Rs 3,00,000. <b>Exempt HRA: Rs 1,20,000</b> (the least). <b>Taxable HRA: Rs 1,20,000.</b></p>",
 compare:{h:["Rent per year","Exempt HRA (metro)","Exempt HRA (non-metro)","Taxable HRA (metro)"],
  rows:[
   ["Rs 1,20,000","Rs 60,000","Rs 60,000","Rs 1,80,000"],
   ["Rs 1,80,000","Rs 1,20,000","Rs 1,20,000","Rs 1,20,000"],
   ["Rs 3,60,000","Rs 2,40,000","Rs 2,40,000","Nil"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Rent paid",85,"Usually the binding leg: exemption cannot exceed rent less 10% of salary."],
  ["HRA received",70,"The exemption cannot exceed the HRA actually paid, however high the rent."],
  ["Metro or not",45,"50% versus 40% of salary: it only binds when the rent leg is generous."],
  ["Regime choice",60,"Worthless under the new regime: the exemption only exists in the old regime."]
 ],
 article:"hra-calc"
},
"leave-encashment":{
 inputs:[
  ["Average monthly salary, last 10 months (Rs)","Basic plus DA averaged over the 10 months before retirement. This is the salary the exemption is measured against."],
  ["Unused leave days","Leave standing to your credit at retirement. Only up to 30 days per year of service counts."],
  ["Years of service","Completed years with the employer; it caps the leave days that count, at 30 per year."],
  ["Amount received (Rs)","The encashment your employer actually pays you."]
 ],
 personas:[
  ["Engineer","Exemption is the least of four numbers: amount received, Rs 25 lakh, 10 months' salary, and the cash value of the leave."],
  ["Analyst","With 240 days of leave and a Rs 1 lakh average salary, the cash value is Rs 8 lakh: usually the binding leg for long-service staff."],
  ["Finance","The Rs 25 lakh cap is a lifetime limit across all employers, and encashment while still in service is fully taxable."],
  ["Manager","Government employees are fully exempt with no cap; private-sector staff get the least-of-four treatment."]
 ],
 example:"<p><b>The setup:</b> average salary Rs 1,00,000 a month, 240 unused leave days, 20 years of service, amount received Rs 8,00,000 (the calculator's defaults).</p><p><b>The four numbers:</b> amount Rs 8,00,000; cap Rs 25,00,000; 10 months' salary Rs 10,00,000; cash value of leave Rs 8,00,000. <b>Exempt: Rs 8,00,000</b> (the least). <b>Taxable: nil.</b></p>",
 compare:{h:["Average salary","Leave days","Cash value of leave","Exempt (if received is higher)"],
  rows:[
   ["Rs 50,000","180","Rs 3,00,000","Rs 3,00,000"],
   ["Rs 1,00,000","240","Rs 8,00,000","Rs 8,00,000"],
   ["Rs 2,00,000","300","Rs 20,00,000","Rs 20,00,000"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Unused leave days",85,"The binding leg for most retirees: every unused day is worth 1/30 of a month's salary, up to 30 days a year."],
  ["Average salary",75,"The last-10-months average sets both the 10-months leg and the per-day value."],
  ["Amount received",55,"The exemption cannot exceed what the employer actually pays."],
  ["The Rs 25 lakh cap",30,"Binds only at very high salaries with long leave balances."]
 ],
 article:"leave-encashment"
},
"gold-price":{
 inputs:[
  ["Weight (grams)","How heavy the piece is. Jewellers weigh in grams; a typical chain is 8-15 g, a bangle 10-20 g."],
  ["Purity","22K (916) is the usual jewellery gold in India. 24K is pure but too soft for daily wear; 18K is harder and cheaper per gram."],
  ["Rate per gram (₹)","The day's gold rate for the purity you picked. It moves daily — the default is the indicative IBJA-based 22K rate of ₹12,026/g on 11 Dec 2026. Change it to today's rate before you buy."],
  ["Making charges (%)","The jeweller's charge for turning gold into jewellery, as a percent of the gold value. Usually 8-25% and negotiable, especially on plain gold."],
 ],
 personas:[
  ["Buyer","Gold value is weight x rate. Everything above that is making charges plus 3% GST — that is where the price is won or lost."],
  ["Analyst","Compare two jewellers on the all-in per-gram cost, not the headline rate: a low rate with 20% making charges loses to a fair rate with 10%."],
  ["Finance","Making charges are the only negotiable line. On a 10 g piece, each 5% of making is about ₹6,000."],
  ["Manager","Budget with the all-in figure (gold + making + GST), not the board rate — the board rate is only about 88% of what you pay at 10% making."]
 ],
 example:"<p><b>The setup:</b> a 10 g 22K chain at the indicative rate of ₹12,026/g (11 Dec 2026), making charges 10%.</p><p><b>Gold value: ₹1,20,260.</b> Making charges: ₹12,026. Subtotal: ₹1,32,286. <b>GST (3%): ₹3,969. Total to pay: ₹1,36,255</b> — about ₹13,626 per gram all-in.</p><p><b>The lesson:</b> the board rate is ₹1,20,260 of the bill; making plus GST add ₹15,995. Negotiate the making percentage, not the rate.</p>",
 compare:{h:["Making charges","Total for 10 g 22K","All-in per gram","Reading"],
  rows:[
   ["0% (gold only + GST)","≈ ₹1,23,868","≈ ₹12,387","The floor: no jeweller sells at this"],
   ["10%","≈ ₹1,36,255","≈ ₹13,626","The worked example"],
   ["20%","≈ ₹1,48,641","≈ ₹14,864","High making: ₹12,386 extra"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Gold rate",90,"Set by the market every day; the single biggest line, and the one you cannot negotiate."],
  ["Making charges",80,"The negotiable line: 8% versus 20% is ₹14,000 on a 10 g piece."],
  ["Weight",70,"Linear: every extra gram costs the rate plus making plus GST."],
  ["GST",30,"Fixed at 3% on gold value plus making — no negotiation, but easy to forget when budgeting."]
 ],
 article:"gold-price"
},
"lakh-crore":{
 inputs:[
  ["Amount","The number to convert, in the unit you picked."],
  ["In","The unit your number is in: crore, lakh, rupees, thousand, million or billion."]
 ],
 personas:[
  ["Engineer","1 crore = 100 lakh = 10,000,000 rupees. 1 million = 10 lakh; 1 billion = 100 crore. That is the whole conversion."],
  ["Analyst","Indian news quotes crore; global reports quote million and billion. A $1 million deal is ₹8-9 crore at current rates — never quote one as the other."],
  ["Finance","Property prices in lakh, company valuations in crore, government budgets in lakh crore: read the unit before the number."],
  ["Manager","When someone says '1.5', ask '1.5 what?' — lakh, crore and million differ by factors of 10 and 100."]
 ],
 example:"<p><b>The setup:</b> 1.25 crore — a typical flat price in Hyderabad.</p><p><b>In rupees: ₹1,25,00,000.</b> In lakh: 125 lakh. In million: 12.5 million. In billion: 0.0125 billion.</p><p><b>The check:</b> 1.25 x 10,000,000 = 12,500,000. If your answer has the wrong number of zeros, the unit was wrong, not the maths.</p>",
 compare:{h:["One unit","Rupees","In lakh","In crore"],
  rows:[
   ["1 lakh","₹1,00,000","1","0.01"],
   ["10 lakh","₹10,00,000","10","0.1"],
   ["1 crore","₹1,00,00,000","100","1"],
   ["1 million","₹10,00,000","10","0.1"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["The unit",100,"Everything. The same digits mean ₹1 lakh, ₹1 crore or ₹1 million depending on the word after them."],
  ["Zeros",70,"Indian grouping (lakh, crore) and international grouping (million, billion) put commas in different places."],
  ["Exchange rate",40,"Only matters when converting to dollars: a crore is about $110,000-$120,000, and the rate moves."]
 ],
 article:"lakh-crore"
},
"ev-charging":{
 inputs:[
  ["Battery capacity (kWh)","The size of the battery: a Tata Nexon EV is about 40 kWh, a small city EV 20-25 kWh, a premium EV 70-80 kWh."],
  ["Charge from / to (%)","The slice you are topping up. 20% to 80% is the usual daily window — fast, and kind to the battery."],
  ["Tariff (₹ per unit/kWh)","What one unit of electricity costs you. Home charging is often ₹6-8; public fast charging is often ₹12-18. Editable — check your DISCOM slab."],
  ["Charging loss (%)","Energy lost as heat between the wall and the battery, about 10% on AC home charging. You pay for the units drawn, not the units stored."],
  ["Full-charge range (km)","The car's rated range on a full charge, used to turn the cost into a per-100-km figure."]
 ],
 personas:[
  ["Engineer","Units drawn = battery x charge slice / (1 - loss). A 40 kWh battery charged 20-80% draws about 26.7 kWh at 10% loss, not 24."],
  ["Analyst","Compare running cost per 100 km, not per charge: home charging lands near ₹78/100 km, public fast charging near ₹200/100 km at the same car."],
  ["Finance","At ₹7 a unit, 15,000 km a year costs about ₹11,700 in electricity. A petrol car at the same distance costs roughly ₹1 lakh in fuel."],
  ["Manager","The tariff is the lever, not the car: a home charger pays for itself in months if you charge at home every night."]
 ],
 example:"<p><b>The setup:</b> a 40 kWh battery, charged 20% to 80% at a home tariff of ₹7 a unit, 10% charging loss, 400 km full range.</p><p><b>Energy into the battery: 24 kWh.</b> Units drawn from the wall: 26.67 kWh. <b>Cost: ≈ ₹187.</b> Distance added: about 240 km, so <b>≈ ₹78 per 100 km</b>. A full 0-100% charge at the same tariff costs ≈ ₹311.</p><p><b>The comparison:</b> the same charge at a public fast charger at ₹18 a unit costs ₹480 — the tariff, not the car, decides the bill.</p>",
 compare:{h:["Tariff","Cost of this charge","Per 100 km","Where"],
  rows:[
   ["₹7 / unit","≈ ₹187","≈ ₹78","Home charging"],
   ["₹12 / unit","≈ ₹320","≈ ₹133","Public AC charging"],
   ["₹18 / unit","≈ ₹480","≈ ₹200","Public fast charging"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Tariff",95,"Home versus public charging changes the bill 2-3x for the same energy."],
  ["Charge slice",60,"Charging 20-80% costs 60% of a full charge; the slice you pick sets the bill."],
  ["Charging loss",40,"About 10% on AC, less on DC: invisible on the dashboard, visible on the bill."],
  ["Battery size",35,"Bigger battery, bigger bill per charge — but the same cost per kilometre."]
 ],
 article:"ev-charging"
},
"budget-503020":{
 inputs:[
  ["Monthly take-home pay (₹)","What actually lands in your account each month, after tax and deductions — not the CTC. The split applies to this number."]
 ],
 personas:[
  ["Engineer","Needs 50%, wants 30%, savings 20%. Three multiplications, and the budget is written."],
  ["Analyst","The ratio is the diagnosis: if needs are 70%, the fix is income or rent, not willpower — no amount of skipping coffee closes a 20-point gap."],
  ["Finance","Pay the 20% savings line first, on salary day, before the month spends it. What is left at month-end is not savings."],
  ["Manager","A budget that needs daily discipline fails. Automate the 20% and cap the 30% with one account for wants."]
 ],
 example:"<p><b>The setup:</b> ₹1,00,000 a month take-home.</p><p><b>Needs (50%): ₹50,000</b> — rent, groceries, bills, transport. <b>Wants (30%): ₹30,000</b> — eating out, streaming, travel. <b>Savings and debt repayment (20%): ₹20,000</b> — about ₹667 a day.</p><p><b>The check:</b> 50,000 + 30,000 + 20,000 = 1,00,000. If needs alone cross ₹60,000, the 50/30/20 split no longer fits: shrink wants first and protect the savings line.</p>",
 compare:{h:["Take-home pay","Needs (50%)","Wants (30%)","Savings (20%)"],
  rows:[
   ["₹50,000","₹25,000","₹15,000","₹10,000"],
   ["₹1,00,000","₹50,000","₹30,000","₹20,000"],
   ["₹2,00,000","₹1,00,000","₹60,000","₹40,000"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Take-home pay",90,"The split is a percentage: a raise lifts all three buckets at once."],
  ["Rent",85,"The biggest need for most people — in a metro it alone can break the 50% line."],
  ["EMIs",70,"A car or personal-loan EMI sits in needs and squeezes everything else."],
  ["Wants discipline",50,"Wants are the only bucket you can cut without moving house or changing jobs."]
 ],
 article:"budget-503020"
},
"cc-payoff":{
 inputs:[
  ["Card balance (₹)","What you owe on the card right now."],
  ["APR — annual interest (%)","The card's yearly rate, printed on the statement. Indian credit cards commonly charge 36-42% a year — the highest rate most people ever pay."],
  ["Monthly payment (₹)","What you pay each month. The minimum due is usually 5% of the balance and is the slowest way out."]
 ],
 personas:[
  ["Engineer","Months = -ln(1 - balance x r / payment) / ln(1 + r), with r = APR / 1200. If the payment is below the first month's interest, the balance never falls."],
  ["Analyst","Doubling the payment more than halves the interest: the early payments mostly feed interest, so every extra rupee early is worth more."],
  ["Finance","A 36% APR means the balance grows 3% a month. Paying ₹5,000 on ₹50,000 clears it in 13 months; paying ₹2,500 takes 31 months and ₹27,497 of interest."],
  ["Manager","Never revolve a card balance to protect cash flow: a personal loan at 12-14% is a third of the cost of card interest."]
 ],
 example:"<p><b>The setup:</b> ₹50,000 balance at 36% APR, paying ₹5,000 a month, no new spending.</p><p><b>First month's interest: ₹1,500.</b> The balance clears in <b>13 months</b>. Total paid: <b>≈ ₹60,338</b>. <b>Total interest: ≈ ₹10,338</b> — about 21% of the balance.</p><p><b>The trap:</b> pay only ₹2,500 a month and the same balance takes 31 months and ₹27,497 of interest. The minimum payment is how the bank makes its money.</p>",
 compare:{h:["Monthly payment","Months to clear","Total interest","Total paid"],
  rows:[
   ["₹2,500","31","≈ ₹27,497","≈ ₹77,497"],
   ["₹5,000","13","≈ ₹10,338","≈ ₹60,338"],
   ["₹10,000","6","≈ ₹5,019","≈ ₹55,019"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Monthly payment",95,"The strongest lever: doubling the payment more than halves the interest."],
  ["APR",85,"36-42% a year compounds monthly — the rate is why card debt is the most expensive common debt."],
  ["Balance",60,"Linear: twice the balance at the same payment takes much more than twice as long."],
  ["New spending",70,"Every new purchase restarts the clock. The calculator assumes zero new spending."]
 ],
 article:"cc-payoff"
},
"cash-counter":{
 inputs:[
  ["₹500 / ₹200 / ₹100 / ₹50 notes","How many of each note you have."],
  ["₹20 / ₹10 notes","How many of each smaller note you have."],
  ["₹5 / ₹2 / ₹1 coins","How many of each coin you have."]
 ],
 personas:[
  ["Engineer","Total = sum of (count x denomination). Count the high denominations first — they carry the total, and an error there is a ₹500 error."],
  ["Analyst","Count twice, in two passes: once by denomination, once by stacking. If the two totals disagree, recount the ₹500 and ₹100 stacks."],
  ["Finance","A till count at open and close is how shortages are caught the same day instead of at month-end."],
  ["Manager","For a shop, the count is the control: cash in hand minus the day's bills should equal the till float, to the rupee."]
 ],
 example:"<p><b>The setup:</b> the defaults — 2x ₹500, 1x ₹200, 3x ₹100, 2x ₹50, 1x ₹20, 5x ₹10.</p><p><b>The stacks:</b> ₹1,000 + ₹200 + ₹300 + ₹100 + ₹20 + ₹50 = <b>₹1,670 across 14 pieces</b>.</p><p><b>The check:</b> the ₹500 stack alone is ₹1,000 — more than half the total. A one-note error there moves the total by ₹500.</p>",
 compare:{h:["Cash in hand","Notes and coins","Total"],
  rows:[
   ["The defaults","2x500, 1x200, 3x100, 2x50, 1x20, 5x10","₹1,670"],
   ["One ₹500 and one ₹100","1x500, 1x100","₹600"],
   ["Ten ₹100 notes","10x100","₹1,000"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["₹500 notes",90,"Each one is ₹500: a miscount here is the biggest error in the total."],
  ["₹100 notes",60,"The workhorse of a till: count them in stacks of ten."],
  ["Coins",20,"Small value, slow to count — count coins last, in rolls or piles of ten."]
 ],
 article:"cash-counter"
},
"lumpsum-calc":{
 inputs:[
  ["Amount invested (₹)","The one-time amount going in."],
  ["Expected return per year (%)","The steady yearly return you are assuming — 12% is a common long-run equity assumption, 7% a common deposit-plus assumption. You enter it; the tool assumes nothing."],
  ["Years invested","How long the money stays invested and compounding."]
 ],
 personas:[
  ["Engineer","Maturity = amount x (1 + return/100)^years. The exponent is the whole story: the last five years add more than the first ten."],
  ["Analyst","Compare options at the same rate and years: the ranking comes from the rate, and a 3% difference doubles the outcome over 20 years."],
  ["Finance","The return is an illustration, not a promise: equity returns arrive unevenly, and the projection is pre-tax."],
  ["Manager","Time beats timing: ₹1 lakh at 12% for 10 years is ₹3,10,585; starting five years earlier is worth more than finding a 15% return."]
 ],
 example:"<p><b>The setup:</b> ₹1,00,000 invested once at 12% a year for 10 years.</p><p><b>Value halfway (5 years): ≈ ₹1,76,234.</b> Maturity value: <b>≈ ₹3,10,585</b>. <b>Gain: ≈ ₹2,10,585</b> — the money grows about 3.1x.</p><p><b>The shape:</b> the first five years add ₹76,234; the next five add ₹1,34,351. Compounding is back-loaded, which is why staying invested matters more than picking the perfect year to enter.</p>",
 compare:{h:["Return","₹1 lakh after 10 years","Gain","Reading"],
  rows:[
   ["8%","≈ ₹2,15,893","≈ ₹1,15,893","Deposit-like"],
   ["12%","≈ ₹3,10,585","≈ ₹2,10,585","The worked example"],
   ["15%","≈ ₹4,04,556","≈ ₹3,04,556","Strong equity run"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Years",95,"The strongest lever: compounding is back-loaded, so extra years add more than extra return."],
  ["Return",85,"A few percent over decades is a multiple, not a margin."],
  ["Amount",50,"Linear: twice in, twice out at the same rate and years."],
  ["Tax and fees",40,"Both shave the effective return every year — a 1% fee costs far more than 1% over 20 years."]
 ],
 article:"lumpsum-calc"
},
"swp-calc":{
 inputs:[
  ["Corpus (₹)","The lump sum you are drawing from — a retirement corpus, typically."],
  ["Monthly withdrawal (₹)","What you take out every month."],
  ["Expected return per year (%)","The steady return the remaining corpus keeps earning. You enter it; the tool assumes nothing."],
  ["Years of withdrawal","How long the withdrawals need to last."]
 ],
 personas:[
  ["Engineer","Each month: balance = balance x (1 + return/1200) - withdrawal. If the withdrawal exceeds the monthly growth, the corpus shrinks every month."],
  ["Analyst","The safe withdrawal line is roughly the monthly return: at 8%, a ₹50 lakh corpus earns about ₹33,000 a month — withdrawing ₹40,000 eats the corpus."],
  ["Finance","Sequence matters: a bad first few years shortens the corpus faster than the average return suggests. Keep a year of withdrawals in something stable."],
  ["Manager","Plan the withdrawal around the corpus, not the lifestyle: fix the corpus and the years first, then read off the monthly amount that survives."]
 ],
 example:"<p><b>The setup:</b> ₹50 lakh corpus, ₹40,000 a month withdrawn, 8% return, 10 years.</p><p><b>Total withdrawn: ₹48,00,000.</b> Corpus left after 10 years: <b>≈ ₹37,80,360</b>. The withdrawals were funded mostly by growth, so the corpus survives.</p><p><b>The edge:</b> raise the withdrawal to ₹60,000 and only ₹1,21,439 is left after 10 years — the same corpus, nearly gone, because ₹60,000 a month exceeds the ₹33,000 the corpus earns.</p>",
 compare:{h:["Monthly withdrawal","Total withdrawn (10 yrs)","Corpus left","Reading"],
  rows:[
   ["₹30,000","₹36,00,000","≈ ₹56,09,820","Grows: below monthly return"],
   ["₹40,000","₹48,00,000","≈ ₹37,80,360","The worked example"],
   ["₹60,000","₹72,00,000","≈ ₹1,21,439","Nearly exhausted"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Monthly withdrawal",95,"The deciding lever: above the monthly return, the corpus shrinks every month."],
  ["Return",80,"A higher return raises the sustainable withdrawal almost one-for-one."],
  ["Corpus",70,"Linear: twice the corpus supports twice the withdrawal at the same return."],
  ["Years",60,"Longer horizons punish high withdrawals hardest — the exhaustion curve is steep at the end."]
 ],
 article:"swp-calc"
},
"home-loan-eligibility":{
 inputs:[
  ["Monthly income (₹)","Your take-home or gross monthly income, as the bank counts it — usually net of tax."],
  ["Existing EMIs a month (₹)","All current EMIs: car, personal loan, another home loan. They eat the same FOIR share."],
  ["Interest rate (% a year)","The home-loan rate you expect. 8.5% is the indicative default — check your lender's actual rate."],
  ["Tenure (years)","How long you will repay. Longer tenure raises eligibility but also total interest."],
  ["FOIR — max EMI as % of income","Fixed Obligations to Income Ratio: the share of income banks allow for all EMIs. 50% is the common ceiling; some banks use 40-60%."]
 ],
 personas:[
  ["Engineer","Max EMI = income x FOIR% - existing EMIs. Loan = EMI x ((1+r)^n - 1) / (r x (1+r)^n). A longer tenure raises the loan because the same EMI stretches over more months."],
  ["Analyst","Compare banks on the sanctioned amount at the same FOIR: the difference is rate and tenure, and the rate is worth negotiating — 0.5% on ₹50 lakh over 20 years is about ₹3.5 lakh of interest."],
  ["Finance","Eligibility is a ceiling, not a target: borrowing the maximum leaves no room for a rate rise or a bad year."],
  ["Manager","Close a small loan before applying: ₹5,000 of existing EMI removes about ₹5.8 lakh of home-loan eligibility at 8.5% over 20 years."]
 ],
 example:"<p><b>The setup:</b> ₹1,00,000 a month income, no existing EMIs, 8.5% rate, 20 years, FOIR 50%.</p><p><b>Maximum EMI: ₹50,000.</b> Eligible home loan: <b>≈ ₹57,61,542</b>. Total interest over 20 years: ≈ ₹62,38,458 — more than the loan itself.</p><p><b>The trade:</b> at FOIR 40% the loan falls to ≈ ₹46,09,234. And the EMI is only the start: banks lend 75-90% of the property value, so the down payment and registration still come from you.</p>",
 compare:{h:["FOIR","Max EMI","Eligible loan","Reading"],
  rows:[
   ["40%","₹40,000","≈ ₹46,09,234","Conservative banks"],
   ["50%","₹50,000","≈ ₹57,61,542","The worked example"],
   ["60%","₹60,000","≈ ₹69,13,850","Stretched: thin safety margin"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Income",90,"Eligibility is a multiple of income: a 10% raise lifts the loan about 10%."],
  ["FOIR",75,"The bank's ceiling: 40% versus 60% moves the loan by 50%."],
  ["Tenure",70,"20 years instead of 15 adds roughly a fifth to eligibility — and a lot of interest."],
  ["Rate",60,"A lower rate supports a bigger loan at the same EMI."],
  ["Existing EMIs",65,"Every rupee of old EMI removes about ₹115 of eligibility at 8.5% over 20 years."]
 ],
 article:"home-loan-eligibility"
},
"salary-hike":{
 inputs:[
  ["Current monthly salary (₹)","Your gross monthly pay now."],
  ["Hike (%)","The percentage rise on offer."]
 ],
 personas:[
  ["Engineer","New salary = current x (1 + hike/100). A 10% hike on ₹1,00,000 is ₹10,000 a month, ₹1,20,000 a year."],
  ["Analyst","Judge a hike against inflation: 10% when prices rise 6% is a 4% real rise. A hike below inflation is a pay cut in real terms."],
  ["Finance","The gross rise is not the take-home rise: a hike that pushes taxable income past ₹12 lakh starts attracting tax under the new regime."],
  ["Manager","Compare offers on the new annual figure plus variable pay terms, not the hike percentage — 20% of a small base can still lose to 10% of a big one."]
 ],
 example:"<p><b>The setup:</b> ₹1,00,000 a month, 10% hike.</p><p><b>Increase: ₹10,000 a month, ₹1,20,000 a year.</b> New monthly salary: <b>₹1,10,000</b>. New annual salary: <b>₹13,20,000</b>.</p><p><b>The caveat:</b> gross, before tax. At ₹13,20,000 a year the new-regime tax is about ₹46,800 a year (marginal relief caps it, since taxable income is only ₹45,000 above the ₹12 lakh rebate line), so the take-home rise is smaller than ₹10,000 a month.</p>",
 compare:{h:["Hike","New monthly pay","Extra per year","Reading"],
  rows:[
   ["5%","₹1,05,000","₹60,000","Below typical inflation-plus"],
   ["10%","₹1,10,000","₹1,20,000","The worked example"],
   ["20%","₹1,20,000","₹2,40,000","A strong move"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Current salary",90,"The hike is a percentage: the same 10% is ₹5,000 on a ₹50,000 pay and ₹20,000 on ₹2,00,000."],
  ["Hike %",85,"Every extra percent is 1% of your pay, every month, every year."],
  ["Tax",50,"Higher gross can cross the ₹12 lakh rebate line, so take-home rises slower than gross."],
  ["Inflation",45,"A hike only counts after prices: 10% against 6% inflation is 4% real."]
 ],
 article:"salary-hike"
},
"take-home-salary":{
 inputs:[
  ["Annual gross salary (₹)","Your total yearly pay before tax: basic plus allowances plus variable pay, as the offer letter states it."]
 ],
 personas:[
  ["Engineer","Taxable = gross - ₹75,000 standard deduction. Slabs: nil to ₹4 lakh, then 5/10/15/20/25/30% in ₹4 lakh bands. Rebate up to ₹60,000 if taxable income is ₹12 lakh or less; 4% cess on top."],
  ["Analyst","The ₹12 lakh line is a cliff with a safety net: just above it, marginal relief caps the tax at the amount above ₹12 lakh."],
  ["Finance","At ₹15 lakh gross the tax is ₹97,500 and take-home is ₹1,16,875 a month. The effective rate is 6.5% — the marginal rate is 15%. Know which one you are quoting."],
  ["Manager","Offer letters quote CTC; this tool quotes the monthly credit. Always compare jobs on take-home, not CTC — CTC includes EPF, gratuity and benefits you never see monthly."]
 ],
 example:"<p><b>The setup:</b> ₹15,00,000 annual gross salary, new regime, FY 2026-27.</p><p><b>Standard deduction: ₹75,000. Taxable income: ₹14,25,000.</b> Slab tax: ₹20,000 + ₹40,000 + ₹33,750 = ₹93,750. No rebate (taxable income above ₹12 lakh). Cess (4%): ₹3,750. <b>Total tax: ₹97,500.</b></p><p><b>Annual take-home: ₹14,02,500. Monthly take-home: ₹1,16,875</b> — before EPF, professional tax and any other payslip deductions.</p>",
 compare:{h:["Gross salary","Total tax","Monthly take-home","Reading"],
  rows:[
   ["₹12,75,000","₹0","₹1,06,250","Rebate covers it fully"],
   ["₹15,00,000","₹97,500","₹1,16,875","The worked example"],
   ["₹25,00,000","₹3,19,800","₹1,81,683","25% and 30% slabs bite"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Gross salary",95,"The slab you land in sets the marginal rate: 10% at ₹12 lakh, 30% above ₹24 lakh."],
  ["Standard deduction",50,"₹75,000 off the top for every salaried person under the new regime."],
  ["Rebate",70,"Up to ₹60,000 while taxable income stays at or below ₹12 lakh — a ₹12.75 lakh salary pays no tax."],
  ["Cess and surcharge",30,"4% cess on every tax bill; surcharge only above ₹50 lakh of taxable income."]
 ],
 article:"take-home-salary"
},
"loan-compare":{
 inputs:[
  ["Loan A: amount / rate / tenure","The first offer: how much, at what yearly rate, for how many years."],
  ["Loan B: amount / rate / tenure","The second offer, on the same three numbers."]
 ],
 personas:[
  ["Engineer","EMI = P x r x (1+r)^n / ((1+r)^n - 1). Total interest = EMI x n - P. Compare the interest, not the EMI: a lower EMI usually just means a longer tenure."],
  ["Analyst","A 0.5% rate difference on ₹10 lakh over 5 years is about ₹14,500 of interest. On ₹50 lakh over 20 years it is lakhs."],
  ["Finance","Add processing fees to the total before comparing: a 'cheaper' rate with a 1% fee can still lose."],
  ["Manager","The cheapest loan is not always the right one: a slightly dearer loan from a bank that allows free prepayment can end up cheaper."]
 ],
 example:"<p><b>The setup:</b> ₹10 lakh for 5 years — Loan A at 9%, Loan B at 8.5%.</p><p><b>Loan A:</b> EMI ₹20,758, total interest ₹2,45,501. <b>Loan B:</b> EMI ₹20,517, total interest ₹2,30,992.</p><p><b>Verdict: Loan B costs ₹14,509 less in interest.</b> The EMI differs by only ₹241 a month, which is why lenders quote EMI: the real difference hides in the total.</p>",
 compare:{h:["Offer","EMI","Total interest","Reading"],
  rows:[
   ["A: ₹10L at 9%, 5 yrs","₹20,758","₹2,45,501","Higher rate"],
   ["B: ₹10L at 8.5%, 5 yrs","₹20,517","₹2,30,992","Saves ₹14,509"],
   ["A stretched: 9%, 7 yrs","₹16,089","₹3,51,483","Lower EMI, far more interest"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Interest rate",90,"Half a percent is ₹14,500 on a small loan and lakhs on a home loan."],
  ["Tenure",85,"Longer tenure cuts the EMI and grows the interest — the classic trade."],
  ["Principal",60,"Linear: the interest scales with the amount borrowed."],
  ["Fees",40,"Processing fees and insurance sit outside the EMI and change the ranking."]
 ],
 article:"loan-compare"
},
"protein-intake":{
 inputs:[
  ["Body weight (kg)","Your weight in kilograms. Protein need scales with body mass, so this is the number the whole answer hangs on."],
  ["Activity level","How much you move and train. The factor runs from 0.8 g/kg for a desk job to 2.0 g/kg for heavy training - the RDA floor is 0.8 g/kg."]
 ],
 personas:[
  ["Engineer","The formula is target = weight x factor. At 70 kg and moderate activity that is 70 x 1.4 = 98 g/day - and splitting it across meals matters, because the body uses about 25-40 g per meal best."],
  ["Analyst","Compare the target with what you actually eat for a week before changing anything - most people are 20-30 g short without knowing it."],
  ["Finance","Protein is the most expensive macro per calorie, so the target stops you overspending on supplements you do not need."],
  ["Manager","A single number per day is easy to track: aim for the target, spread over 3-4 meals, and re-check when your weight changes by 5 kg."]
 ],
 example:"<p><b>The setup:</b> 70 kg, moderately active (3-5 days a week) - the calculator's defaults.</p><p><b>Target: 98 g/day.</b> Working: 70 x 1.4 = 98. Typical range: 56-140 g/day (0.8-2.0 g/kg). <b>Per meal: about 33 g across 3 meals.</b></p><p><b>The spread matters:</b> 98 g in one meal is not the same as 98 g spread out - the body builds muscle best with 25-40 g per meal.</p>",
 compare:{h:["Activity","Factor (g/kg)","Target at 70 kg","Reading"],
  rows:[
   ["Sedentary","0.8","56 g","The RDA floor"],
   ["Lightly active","1.0","70 g","Desk job with some walking"],
   ["Moderately active","1.4","98 g","The balanced default"],
   ["Athlete","2.0","140 g","Heavy training only"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Body weight",90,"Linear: every extra kilo adds the full factor in grams."],
  ["Activity level",85,"The factor more than doubles from sedentary to athlete - it is the whole decision."],
  ["Goal",40,"Muscle gain pushes toward the top of the range; the calculator uses activity as the proxy."],
  ["Meal split",35,"Same daily total, better use when spread over 3-4 meals."]
 ],
 article:"protein-intake"
},
"bp-checker":{
 inputs:[
  ["Systolic (top number, mmHg)","The pressure when the heart beats. 120 or above starts to matter, even if the bottom number is fine."],
  ["Diastolic (bottom number, mmHg)","The pressure between beats. 80 or above puts the reading in Stage 1 on its own."]
 ],
 personas:[
  ["Engineer","The category is the higher of the two numbers: 120/80 is Stage 1 because the diastolic 80 crosses the line, even though the systolic 120 alone would be Elevated."],
  ["Analyst","One reading is noise - pressure moves 10-20 points through the day. The trend across a week is the signal."],
  ["Finance","A home cuff costs less than one clinic visit and gives the trend a clinician actually wants to see."],
  ["Manager","Know the bands before a check-up: Normal, Elevated, Stage 1, Stage 2, Crisis - so the result is a fact, not a surprise."]
 ],
 example:"<p><b>The setup:</b> 120/80 - the calculator's defaults.</p><p><b>Category: Stage 1 hypertension.</b> The systolic 120 alone would be Elevated, but the diastolic 80 crosses into Stage 1, and the higher number decides.</p><p><b>Mean arterial pressure: 93.3 mmHg.</b> Working: (120 + 2 x 80) / 3. Pulse pressure: 40 mmHg.</p>",
 compare:{h:["Reading","AHA category","What it means"],
  rows:[
   ["118/76","Normal","Below 120 and below 80"],
   ["125/78","Elevated","Systolic 120-129, diastolic below 80"],
   ["135/85","Stage 1","130-139 or 80-89"],
   ["145/92","Stage 2","140 or higher, or 90 or higher"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Diastolic number",85,"The quieter number decides the category as often as the top one - 120/80 is Stage 1, not Elevated."],
  ["Time of day",60,"Readings run higher in the morning and after coffee, food or exercise."],
  ["Cuff and posture",55,"A wrong cuff size or an unsupported arm can add 5-10 points."],
  ["Trend over days",70,"A week of readings beats any single number for the decision a clinician makes."]
 ],
 article:"bp-checker"
},
"steps-km":{
 inputs:[
  ["Steps","The count from your phone or watch. 10,000 is the familiar default, not a medical target."],
  ["Height (cm)","Sets your stride length: taller people cover more ground per step. Stride is estimated as height x 0.413."]
 ],
 personas:[
  ["Engineer","The formula is distance = steps x height x 0.413. At 172 cm that is a 71 cm stride, so 10,000 steps is 7.10 km."],
  ["Analyst","Compare days by steps, not by kilometres - the conversion is an average, so the step count is the honest number."],
  ["Finance","No device needed: the maths turns any step count into a distance for free."],
  ["Manager","7 km is about 85 minutes of walking - the number that turns a step goal into time in the diary."]
 ],
 example:"<p><b>The setup:</b> 10,000 steps at 172 cm tall - the calculator's defaults.</p><p><b>Stride: 71.0 cm.</b> Working: 172 x 0.413 = 71.0 cm per step.</p><p><b>Distance: 7.10 km.</b> Working: 10,000 x 71.0 cm = 710,000 cm = 7.10 km. <b>Walking time at 5 km/h: about 85 minutes.</b></p>",
 compare:{h:["Steps","Distance at 172 cm","Walking time"],
  rows:[
   ["5,000","3.55 km","About 43 min"],
   ["7,500","5.33 km","About 64 min"],
   ["10,000","7.10 km","About 85 min"],
   ["15,000","10.66 km","About 128 min"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Step count",95,"Linear: double the steps, double the distance."],
  ["Height",70,"Stride scales with height - the same 10,000 steps is 6.6 km at 160 cm and 7.6 km at 185 cm."],
  ["Pace",40,"Faster walking lengthens the stride a little, so the estimate is closest at a normal pace."],
  ["Terrain",25,"Hills and uneven ground change stride length, so the average drifts on rough walks."]
 ],
 article:"steps-km"
},
"water-intake":{
 inputs:[
  ["Body weight (kg)","The base of the calculation: 35 ml per kg is the middle of the usual 30-40 ml range."],
  ["Exercise today","Adds 250 ml for light exercise, 500 ml for a moderate session, 1,000 ml for a long or intense one."],
  ["Weather","Adds 500 ml on a hot or humid day, when sweat losses climb."]
 ],
 personas:[
  ["Engineer","The formula is target = weight x 35 ml + exercise + heat. At 70 kg with a moderate workout that is 2,450 + 500 = 2,950 ml."],
  ["Analyst","The range matters more than the point: 30-40 ml per kg is 2.10-2.80 litres at 70 kg, so a single number is a guide, not a quota."],
  ["Finance","A 500 ml bottle makes the target countable: 2.95 litres is about 6 bottles."],
  ["Manager","Front-load the day: a glass with each meal and one mid-morning and mid-afternoon covers the target without thinking about it."]
 ],
 example:"<p><b>The setup:</b> 70 kg, moderate exercise, normal weather - the calculator's defaults.</p><p><b>Target: 2.95 litres.</b> Working: 70 x 35 ml = 2,450 ml, plus 500 ml for exercise = 2,950 ml. <b>About 12 glasses of 250 ml.</b></p><p><b>Usual range: 2.10-2.80 litres</b> before the exercise extra - the target sits just above it because of the workout.</p>",
 compare:{h:["Weight","Base (35 ml/kg)","With a workout","Reading"],
  rows:[
   ["50 kg","1.75 L","2.25 L","About 7 glasses base"],
   ["70 kg","2.45 L","2.95 L","The default case"],
   ["90 kg","3.15 L","3.65 L","About 13 glasses base"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Body weight",90,"Linear: the base is 35 ml for every kilo."],
  ["Exercise",70,"A hard session can add a full litre - the biggest single extra."],
  ["Heat and humidity",55,"Sweat losses climb fast on hot days, even without exercise."],
  ["Food and other drinks",40,"Meals, tea and coffee all add water, so the target is total fluid, not plain water alone."]
 ],
 article:"water-intake"
},
"body-fat":{
 inputs:[
  ["Sex","Picks the formula: men use waist and neck, women add hip. The two formulas are different, so this choice changes the maths."],
  ["Waist (cm, at navel)","Measured at the navel, tape level, without sucking in. The single biggest input."],
  ["Neck (cm)","Measured just below the Adam's apple. It stands in for frame size."],
  ["Hip (cm, women only)","Measured at the widest point. Only used in the female formula."],
  ["Height (cm)","Converted to inches inside the formula - the US Navy method is defined in inches."]
 ],
 personas:[
  ["Engineer","The Navy formula works in inches: your cm values are divided by 2.54 first. For a man it is 86.010 x log10(waist - neck) - 70.041 x log10(height) + 36.76."],
  ["Analyst","Repeat each measurement twice and average them - a 1 cm tape error moves the answer by about a point."],
  ["Finance","A tape measure is free and usually within 3-4 points of a lab scan, which is the cheap way to track a trend."],
  ["Manager","Track the trend monthly, not the single number - tape estimates wobble, trends do not lie as easily."]
 ],
 example:"<p><b>The setup:</b> man, waist 85 cm, neck 38 cm, height 172 cm - the calculator's defaults.</p><p><b>Body fat: 17.5%.</b> In inches: waist 33.5, neck 15.0, height 67.7. Working: 86.010 x log10(33.5 - 15.0) - 70.041 x log10(67.7) + 36.76.</p><p><b>Band: Fitness</b> (men: athletes 6-13%, fitness 14-17%, average 18-24%).</p>",
 compare:{h:["Man, 172 cm","Waist","Body fat","Band"],
  rows:[
   ["Neck 38 cm","80 cm","13.3%","Athletes"],
   ["Neck 38 cm","85 cm","17.5%","Fitness"],
   ["Neck 38 cm","95 cm","24.7%","Average"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Waist",95,"The dominant input - every centimetre moves the answer."],
  ["Neck",45,"A thicker neck lowers the estimate, because it stands in for frame and muscle."],
  ["Height",40,"Taller people read slightly leaner at the same waist."],
  ["Measuring technique",60,"Tape position and tension matter as much as the formula - measure twice, same spot, same tension."]
 ],
 article:"body-fat"
},
"ideal-weight":{
 inputs:[
  ["Sex","Picks the Devine base: 50 kg for men, 45.5 kg for women, before height is added."],
  ["Height (cm)","The only measurement. Every inch over 5 feet adds 2.3 kg in the Devine formula."]
 ],
 personas:[
  ["Engineer","Devine is 50 + 2.3 x inches over 5 feet for men. At 172 cm (67.7 in) that is 50 + 2.3 x 7.7 = 67.7 kg."],
  ["Analyst","Read the BMI range beside the single number: 54.7-73.7 kg at 172 cm tells you more than 67.7 kg alone."],
  ["Finance","One formula, no device, no cost - the cheapest weight check there is."],
  ["Manager","A range beats a target: aiming for a band survives holidays and bad weeks better than a single kilo."]
 ],
 example:"<p><b>The setup:</b> man, 172 cm - the calculator's defaults.</p><p><b>Ideal weight (Devine): 67.7 kg.</b> Working: 172 cm = 67.7 inches, 7.7 inches over 5 feet x 2.3 = 17.7 kg, plus 50 kg.</p><p><b>Healthy range (WHO BMI 18.5-24.9): 54.7-73.7 kg.</b> The Devine number sits inside the range, as it should.</p>",
 compare:{h:["Height","Devine (man)","Healthy BMI range"],
  rows:[
   ["160 cm","56.9 kg","47.4-63.7 kg"],
   ["172 cm","67.7 kg","54.7-73.7 kg"],
   ["185 cm","79.5 kg","63.3-85.2 kg"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Height",95,"The only input - every centimetre adds about 0.9 kg to the Devine number."],
  ["Sex",50,"The base differs by 4.5 kg between the male and female formulas."],
  ["Build and muscle",60,"Devine ignores both, which is why the BMI range beside it is the better guide."],
  ["Age",25,"The formula has no age term - healthy weight shifts a little with age, and a clinician reads it in context."]
 ],
 article:"ideal-weight"
},
"heart-rate-zones":{
 inputs:[
  ["Age (years)","Sets max heart rate: 220 minus age. A 30-year-old gets 190 bpm; a 50-year-old gets 170 bpm."]
 ],
 personas:[
  ["Engineer","Max = 220 - age, and every zone is a percentage of it: Zone 2 is 60-70%, so 114-133 bpm at age 30."],
  ["Analyst","220 minus age is a population average with a 10-15 beat spread - treat the zone edges as soft, not exact."],
  ["Finance","No watch needed for the maths, though a watch makes holding a zone much easier."],
  ["Manager","Zone 2 is where most training time belongs: steady, conversational, and sustainable for an hour."]
 ],
 example:"<p><b>The setup:</b> age 30 - the calculator's defaults.</p><p><b>Max heart rate: 190 bpm.</b> Working: 220 - 30 = 190.</p><p><b>Zone 2 (aerobic base, 60-70%): 114-133 bpm.</b> Zone 1: 95-114. Zone 3: 133-152. Zone 4: 152-171. Zone 5: 171-190.</p>",
 compare:{h:["Zone","% of max","At age 30","At age 50"],
  rows:[
   ["Zone 1 Recovery","50-60%","95-114","85-102"],
   ["Zone 2 Aerobic base","60-70%","114-133","102-119"],
   ["Zone 3 Tempo","70-80%","133-152","119-136"],
   ["Zone 4 Threshold","80-90%","152-171","136-153"],
   ["Zone 5 Maximum","90-100%","171-190","153-170"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Age",95,"The only input - every year lowers the max by one beat and drags every zone down with it."],
  ["Fitness",50,"Fitter people hold higher zones longer, but their max barely moves."],
  ["Formula limits",60,"220 minus age can be 10-15 beats off for an individual - a lab test is the exact version."],
  ["Effort feel",45,"The talk test backs up the numbers: Zone 2 lets you talk in full sentences, Zone 4 does not."]
 ],
 article:"heart-rate-zones"
},
"calories-burned":{
 inputs:[
  ["Activity","Sets the MET value: walking is 3.5, running 9.8, cycling 7.5, swimming 6.0. MET is the energy cost of the activity."],
  ["Body weight (kg)","Heavier bodies burn more for the same activity - the formula multiplies MET by weight."],
  ["Duration (minutes)","How long you kept going. Calories scale linearly with time."]
 ],
 personas:[
  ["Engineer","The formula is calories = MET x weight x hours. Running at 9.8 MET, 70 kg, 30 minutes: 9.8 x 70 x 0.5 = 343 kcal."],
  ["Analyst","MET values are averages from the Compendium of Physical Activities - compare activities with them, but do not treat the total as exact."],
  ["Finance","Walking is free and burns about 245 kcal an hour at 70 kg - the cheapest calorie burn there is."],
  ["Manager","Duration beats intensity for total burn: an hour of walking out-burns 20 minutes of running."]
 ],
 example:"<p><b>The setup:</b> running, 70 kg, 30 minutes - the calculator's defaults.</p><p><b>Calories burned: 343 kcal.</b> Working: 9.8 MET x 70 kg x 0.5 hours = 343 kcal. <b>Rate: about 686 kcal per hour at this pace.</b></p><p><b>Same 30 minutes walking instead: about 123 kcal</b> - running burns nearly three times as much in the same time.</p>",
 compare:{h:["Activity, 30 min at 70 kg","MET","Calories"],
  rows:[
   ["Walking, brisk","3.5","About 123 kcal"],
   ["Yoga","3.0","About 105 kcal"],
   ["Cycling, moderate","7.5","About 263 kcal"],
   ["Running","9.8","343 kcal"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Activity choice",90,"MET runs from 3.0 to 9.8 here - the activity is the biggest lever on the answer."],
  ["Body weight",75,"Linear: 20% heavier means about 20% more calories for the same session."],
  ["Duration",80,"Linear too: double the time, double the burn."],
  ["Intensity within the activity",45,"Running faster than the assumed pace burns more than the MET average - speed is hidden inside the number."]
 ],
 article:"calories-burned"
},
"mortgage-calc":{
 inputs:[
  ["Home price","The full purchase price — before registration, interiors and furnishing, which this calculator does not pretend to include."],
  ["Down payment %","Your upfront share. Banks typically lend up to 75–90% of the value; a bigger down payment shrinks both the loan and the interest on it."],
  ["Annual rate %","The home-loan rate. Even 0.25% matters at 20-year tenures."],
  ["Years","The loan term. Indian home loans commonly run 15–25 years; the interest total roughly equals the principal at long tenures."]
 ],
 personas:[
  ["Engineer","Run the prepayment scenario before signing: on a 20-year loan, prepaying 5% of the balance yearly typically closes the loan in ~12 years."],
  ["Analyst","Compare the interest total across tenures, not the EMI. The EMI is designed to look affordable; the interest column is the price."],
  ["Finance","Budget the full cost of buying — stamp duty and registration (often 5–7%), interiors, maintenance — separately from the loan maths here."],
  ["Manager","The decision rule: if total interest approaches the loan amount, shorten the tenure or raise the down payment until it doesn't."]
 ],
 example:"<p><b>The setup:</b> a ₹50,00,000 home, 20% down, 8.5% for 20 years (the calculator's sample).</p><p><b>Down payment:</b> ₹10,00,000. <b>Loan:</b> ₹40,00,000. <b>Monthly payment: ≈ ₹34,713.</b> <b>Total interest: ≈ ₹43.3 lakh</b> — more than the loan itself. That single line is why tenure and prepayment deserve an hour before signing.</p>",
 compare:{h:["Tenure","Monthly payment","Total interest","Reading"],
  rows:[
   ["15 years","≈ ₹39,390","≈ ₹30.9 lakh","Higher EMI, ~₹12L less interest"],
   ["20 years","≈ ₹34,713","≈ ₹43.3 lakh","The common default"],
   ["25 years","≈ ₹32,209","≈ ₹56.6 lakh","EMI falls a little; interest grows a lot"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Tenure",92,"Interest roughly doubles from 15 → 25 years while EMI falls by less than a fifth."],
  ["Down payment",70,"Every extra lakh upfront removes that lakh — plus its 20 years of interest — from the loan."],
  ["Rate",65,"Small rate differences compound over decades; port the loan when rates fall."],
  ["Prepayments",60,"The only lever left after signing — and the most powerful one."]
 ],
 article:"mortgage-calc"
},
"sip-calc":{
 inputs:[
  ["Monthly SIP (₹)","What leaves your account every month. The amount matters less than the years it stays invested."],
  ["Expected return (% / year)","The assumed yearly growth. Equity funds are often illustrated at 10–12%; treat it as an illustration, not a promise — markets do not pay a fixed rate."],
  ["Years","The horizon. Compounding is back-loaded: in the example below, more than half the gains arrive in the second half of the term."]
 ],
 personas:[
  ["Engineer","The formula is an annuity-due: each instalment compounds for the months remaining, plus one extra month for investing at the start of the month. Step-up SIPs beat flat ones — model a 10% yearly step-up before raising the amount."],
  ["Analyst","Compare SIP outcomes at 10%, 12% and 14% side by side; the spread between them over 15 years is larger than most people's salary growth assumptions."],
  ["Finance","SIP returns are market-linked and taxed (equity LTCG rules apply); the maturity figure is pre-tax and pre-expense-ratio reality."],
  ["Manager","The behavioural rule: the best SIP is the one that survives a 30% market fall without being stopped. Size it so it can."]
 ],
 example:"<p><b>The setup:</b> ₹10,000/month at 12% for 10 years (the calculator's defaults).</p><p><b>Invested:</b> ₹12,00,000. <b>Estimated gains:</b> ≈ ₹11,23,000. <b>Maturity value: ≈ ₹23,23,000</b> — the gains nearly equal everything you put in.</p><p><b>Extend it:</b> the same SIP for 15 years invests ₹18L and matures at ≈ ₹50.46L — five extra years add more than the first ten produced.</p>",
 compare:{h:["Horizon","Invested","Maturity @ 12%","Gains share"],
  rows:[
   ["5 years","₹6,00,000","≈ ₹8,24,000","27% of the corpus is gains"],
   ["10 years","₹12,00,000","≈ ₹23,23,000","48% is gains"],
   ["15 years","₹18,00,000","≈ ₹50,46,000","64% is gains"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Years",95,"Time is the engine — the last five years of a long SIP out-earn the first ten."],
  ["Return assumption",70,"2% more return over 15 years is worth more than 2% more monthly amount. It is also the input you control least."],
  ["Monthly amount",55,"Linear and fully in your control — step-ups turn this into the top driver."],
  ["Consistency",50,"Missed instalments in falling markets are the expensive ones to skip."]
 ],
 article:"sip-calc"
},
"compound-interest":{
 inputs:[
  ["Principal (₹)","The starting lump sum — the amount that begins compounding."],
  ["Rate (% / year)","The yearly growth rate, assumed steady. Real returns wobble year to year; the steady-rate figure is the planning approximation."],
  ["Years","How long it compounds. Doubling time at this rate is roughly 72 ÷ rate years — the calculator prints it."]
 ],
 personas:[
  ["Engineer","A = P(1+r)ᵗ. The exponent is the whole story: everything interesting about compounding lives in t, not in P."],
  ["Analyst","Use it to translate any 'X% per year' claim into a final number a non-technical reader can judge."],
  ["Finance","Compare against inflation: at 6% inflation, an 8% return is a 2% real return — the nominal figure flatters every plan."],
  ["Manager","For goals, work backwards: target ÷ (1+r)ᵗ = what must be invested today. That is a funding decision, not a hope."]
 ],
 example:"<p><b>The setup:</b> ₹1,00,000 at 8% for 10 years (the calculator's defaults).</p><p><b>Future value: ₹2,15,893.</b> Interest earned: ₹1,15,893 — the money earned more than the money you put in. At 8%, the Rule of 72 says it doubles in ~9 years; the calculator's exact figure agrees.</p>",
 compare:{h:["Rate","₹1L after 10 years","Doubles in"],
  rows:[
   ["6%","₹1,79,085","~12 years"],
   ["8%","₹2,15,893","~9 years"],
   ["10%","₹2,59,374","~7.2 years"],
   ["12%","₹3,10,585","~6 years"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Years",95,"Each extra year multiplies — it does not add. Ten more years at 8% more than doubles the outcome again."],
  ["Rate",75,"2% more return over 20 years is worth ~49% more money."],
  ["Principal",40,"Purely linear: double the start, double the end. The least interesting lever."]
 ],
 article:"compound-interest"
},
"fd-calc":{
 inputs:[
  ["Principal (₹)","The deposit amount."],
  ["Rate (% p.a.)","The bank's nominal yearly rate for your term and depositor type — senior citizens typically get +0.50%."],
  ["Years","The deposit term. Premature withdrawal usually costs ~1% of rate — the maturity figure assumes you hold to term."],
  ["Compounding","How often interest is added to principal. Indian banks default to quarterly; more frequent compounding lifts the effective yield slightly above the nominal rate."]
 ],
 personas:[
  ["Engineer","A = P(1 + r/n)ⁿᵗ. The effective annual yield — (1 + r/n)ⁿ − 1 — is the only honest way to compare two banks' FD offers."],
  ["Analyst","Compare FD effective yield against inflation and against your debt-fund alternative on a post-tax basis; FD interest is taxed at your slab."],
  ["Finance","TDS applies when yearly interest crosses the threshold (₹50,000, ₹1,00,000 for senior citizens); the maturity figure here is pre-TDS."],
  ["Manager","Ladder maturities instead of one giant FD — it keeps some money always near maturity and averages the rate cycle."]
 ],
 example:"<p><b>The setup:</b> ₹5,00,000 at 7% for 3 years, quarterly compounding.</p><p><b>Maturity value: ≈ ₹6,15,720.</b> Interest: ≈ ₹1,15,720. <b>Effective annual yield: 7.19%</b> — the quarterly compounding quietly adds 0.19% over the headline rate.</p>",
 compare:{h:["Compounding","Effective yield @ 7%","On ₹5L, 3 years"],
  rows:[
   ["Yearly","7.00%","≈ ₹6,12,522"],
   ["Half-yearly","7.12%","≈ ₹6,14,628"],
   ["Quarterly","7.19%","≈ ₹6,15,720"],
   ["Monthly","7.23%","≈ ₹6,16,463"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Rate",85,"The headline number — and the one that differs by bank, term and age. Shop it."],
  ["Years",70,"Compounding needs time; short FDs are parking, not growth."],
  ["Compounding frequency",30,"Worth ~0.2% a year — real, but never the reason to pick a bank."],
  ["Tax & TDS",45,"Slab-rate tax on interest can take back more than compounding frequency adds."]
 ],
 article:"fd-calc"
},
"ppf-calc":{
 inputs:[
  ["Yearly deposit (₹)","What you put in each financial year, capped at ₹1,50,000 — deposits above the cap earn no interest. Depositing before 5 April maximises interest, because PPF counts the month's minimum balance after the 5th."],
  ["Years","PPF's term is 15 years, extendable in 5-year blocks. The calculator projects the term you enter at a steady rate."],
  ["Rate (% p.a.)","Set by the government every quarter — 7.1% since April 2020. It will change over a 15-year term; the projection holds it steady."]
 ],
 personas:[
  ["Engineer","Interest is calculated monthly on the minimum balance between the 5th and month-end, credited yearly. The deposit-date detail is worth real money over 15 years."],
  ["Analyst","PPF's edge is tax: EEE status (exempt on deposit within 80C limits, on interest, and on maturity) makes its post-tax return hard for taxable instruments to beat at higher slabs."],
  ["Finance","The ₹1.5L cap is per person per year across all accounts — a spouse's separate account is the legal way a household deposits more."],
  ["Manager","Treat PPF as the debt anchor of a long-term plan: boring, sovereign-backed, and still compounding when market-linked holdings are having a bad year."]
 ],
 example:"<p><b>The setup:</b> ₹1,50,000 a year at 7.1% for 15 years (the calculator's defaults).</p><p><b>Invested:</b> ₹22,50,000. <b>Interest:</b> ≈ ₹18,18,000. <b>Maturity value: ≈ ₹40,68,000</b> — entirely tax-free, which is the part no taxable FD illustration can match at the 30% slab.</p>",
 compare:{h:["Yearly deposit","Invested (15 y)","Maturity @ 7.1%","Note"],
  rows:[
   ["₹50,000","₹7,50,000","≈ ₹13,56,000","A starter PPF still beats idle savings accounts"],
   ["₹1,00,000","₹15,00,000","≈ ₹27,12,000","Two-thirds of the cap"],
   ["₹1,50,000","₹22,50,000","≈ ₹40,68,000","The full cap — and the full 80C deduction"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Depositing the full cap",80,"The cap is use-it-or-lose-it each year; missed years cannot be backfilled."],
  ["Deposit timing",55,"Before 5 April vs after — a free ~₹10,650 of first-year interest on a full-cap deposit, compounding for 15 years."],
  ["Staying the full term",70,"Extensions in 5-year blocks are where the interest starts rivalling the deposits."],
  ["The government rate",40,"Outside your control — it has ranged widely over past decades; the plan must survive it moving."]
 ],
 article:"ppf-calc"
},
"gst-calc":{
 inputs:[
  ["Amount (₹)","The figure you have — the calculator answers both readings: if it excludes GST, and if it already includes GST. Most GST mistakes are picking the wrong one of these two."],
  ["GST rate","The slab for the goods or service: GST-2.0 slabs 0 / 5 / 18 / 40% (custom rates exist for special cases). Within a state, the tax splits evenly into CGST + SGST; across states it is IGST instead — the total is the same."]
 ],
 personas:[
  ["Engineer","Removing GST is division, not subtraction: base = amount ÷ (1 + rate). Subtracting 18% from an inclusive price is the classic bug — it overstates the tax."],
  ["Analyst","When reconciling invoices, check the split: an intra-state invoice showing only IGST (or vice versa) is a data error worth flagging before filing."],
  ["Finance","Input tax credit follows the GST inside the price — the 'GST inside' line is the credit your buyer claims, so it must be exact, not approximate."],
  ["Manager","Quote prices with the basis stated — '₹11,800 inclusive' vs '₹10,000 + GST' — the ambiguity costs more disputes than the tax does."]
 ],
 example:"<p><b>The setup:</b> ₹10,000 at 18% (the calculator's defaults).</p><p><b>If ₹10,000 excludes GST:</b> GST is ₹1,800 (CGST ₹900 + SGST ₹900); the invoice total is <b>₹11,800</b>.</p><p><b>If ₹10,000 includes GST:</b> the base is ₹8,474.58 and the GST inside is <b>₹1,525.42</b> — not ₹1,800. That difference is the most common GST arithmetic error in Indian invoicing.</p>",
 compare:{h:["Rate","GST on ₹10,000","Invoice total","Typical for"],
  rows:[
   ["5%","₹500","₹10,500","Essentials, many services under schemes"],
   ["12%","₹1,200","₹11,200","Processed foods, some apparel"],
   ["18%","₹1,800","₹11,800","Most goods and services — the standard rate"],
   ["28%","₹2,800","₹12,800","Luxury and demerit goods"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Inclusive vs exclusive basis",95,"The same number means two different taxes. Establish the basis before any arithmetic."],
  ["The slab",70,"A wrong HSN/SAC classification quietly applies the wrong rate to every invoice."],
  ["Place of supply",40,"Decides CGST+SGST vs IGST — same total, different ledgers and different filing."]
 ],
 article:"gst-calc"
},
"margin-calc":{
 inputs:[
  ["Mode","Three ways in: cost + selling price (get margin and markup), cost + markup % (get the price), or price + margin % (get the cost you can afford)."],
  ["Cost price","Everything it costs to put one unit in the customer's hands — not just the purchase price."],
  ["Selling price","What the customer pays, before tax."],
  ["Markup / margin %","Markup is profit ÷ cost; margin is profit ÷ price. They are different numbers for the same profit — a 25% markup is a 20% margin."]
 ],
 personas:[
  ["Engineer","Two formulas, endlessly confused: margin = (P − C) ÷ P; markup = (P − C) ÷ C. If a spreadsheet mixes them, every price it produces is off."],
  ["Analyst","When a report says 'margin 25%', ask which one. The gap between the two grows with the number — at 100% markup, margin is 50%."],
  ["Finance","Discounts come out of margin, not markup: a 20% discount on a 20%-margin product erases the profit entirely."],
  ["Manager","Set targets in margin (it is bounded by 100% and comparable across products), and let pricing tools convert to markup."]
 ],
 example:"<p><b>The setup:</b> cost ₹800, selling price ₹1,000 (the calculator's defaults).</p><p><b>Profit: ₹200. Margin: 20%</b> (200 ÷ 1,000). <b>Markup: 25%</b> (200 ÷ 800). One profit, two percentages — and a team quoting '25%' while finance tracks '20%' will argue about a gap that does not exist.</p>",
 compare:{h:["If you want…","At cost ₹800…","The other number is"],
  rows:[
   ["20% margin","Price = ₹1,000","25% markup"],
   ["25% margin","Price = ₹1,066.67","33.3% markup"],
   ["50% margin","Price = ₹1,600","100% markup"],
   ["25% markup","Price = ₹1,000","20% margin — the same row as the first, read backwards"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Which definition",95,"Margin vs markup confusion is responsible for more mispriced products than competition is."],
  ["True unit cost",75,"Forgotten costs (freight, packaging, returns) inflate apparent margin until the month-end numbers arrive."],
  ["Discounting",65,"Discounts subtract from price, so they subtract from margin at full force."]
 ],
 article:"margin-calc"
},
"breakeven":{
 inputs:[
  ["Fixed costs (₹)","Costs that exist whether you sell one unit or none — rent, salaries, subscriptions — for the period you are analysing."],
  ["Price per unit (₹)","What one unit sells for."],
  ["Variable cost per unit (₹)","What one additional unit costs to make or deliver. Price minus this is the contribution margin — the engine of the whole calculation."]
 ],
 personas:[
  ["Engineer","Break-even units = fixed ÷ (price − variable). If the contribution margin is near zero, no volume saves the product — the formula's error message is the insight."],
  ["Analyst","Run it per product, not per company: a blended break-even hides the product that never covers its share."],
  ["Finance","Fixed costs are period costs — state the period. A monthly break-even and a yearly one are different decisions wearing the same name."],
  ["Manager","The two honest levers are price and variable cost. 'Sell more' is a hope; the break-even number tells you exactly how much more."]
 ],
 example:"<p><b>The setup:</b> fixed costs ₹5,00,000, price ₹500, variable cost ₹300.</p><p><b>Contribution margin:</b> ₹200 per unit. <b>Break-even: 2,500 units</b>, which is <b>₹12,50,000 of revenue</b>. Unit 2,501 is the first profitable one — everything before it was paying the rent.</p>",
 compare:{h:["Move","New break-even","Effect"],
  rows:[
   ["Base case","2,500 units","—"],
   ["Price ₹500 → ₹550","2,000 units","A 10% price rise cuts the target by 20%"],
   ["Variable ₹300 → ₹270","≈ 2,174 units","Cost discipline beats volume chasing"],
   ["Fixed ₹5L → ₹6L","3,000 units","Every fixed hire raises the bar for everyone"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Contribution margin",95,"The gap between price and variable cost decides everything; small gaps make break-even explode."],
  ["Fixed costs",70,"They set the height of the bar — and they creep. Audit them per period."],
  ["Price",65,"The most powerful and most feared lever; a small rise moves break-even more than a large volume push."]
 ],
 article:"breakeven"
},
"roi-calc":{
 inputs:[
  ["Invested (₹)","Everything put in — purchase price plus fees and costs, not just the headline amount."],
  ["Final value (₹)","What it is worth or was sold for, including any income received along the way if you want an honest figure."],
  ["Years held","The holding period. ROI without a period is meaningless — 35% over 2 years and over 10 years are different investments; the annualised (CAGR) line is the comparable number."]
 ],
 personas:[
  ["Engineer","ROI = (final − invested) ÷ invested. Annualised = (final ÷ invested)^(1/years) − 1. Always carry both; each hides something the other shows."],
  ["Analyst","Compare opportunities on annualised return only — raw ROI rewards whatever was held longest."],
  ["Finance","Nominal ROI ignores inflation and tax; a 35% two-year return at 6% inflation is roughly 21% in real terms."],
  ["Manager","Ask 'per year, after tax, versus what risk?' — three qualifiers that turn a pitch number into a decision number."]
 ],
 example:"<p><b>The setup:</b> ₹1,00,000 grows to ₹1,35,000 in 2 years (the calculator's defaults).</p><p><b>Gain: ₹35,000. ROI: 35.00%. Annualised (CAGR): 16.19% per year.</b> The 35% is the headline; the 16.19% is the number you can compare against an FD, a SIP illustration, or another project.</p>",
 compare:{h:["Same 35% ROI, held…","Annualised","Reading"],
  rows:[
   ["1 year","35.00%","Exceptional"],
   ["2 years","16.19%","Strong"],
   ["5 years","6.19%","Barely above inflation"],
   ["10 years","3.05%","Worse than a savings account, in real terms"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["Time held",90,"The silent divisor — the same gain is brilliant or poor purely by the calendar."],
  ["What counts as 'invested'",65,"Omitting fees and follow-on costs flatters every ROI ever reported."],
  ["Income along the way",50,"Rent, dividends and payouts belong in the final value; leaving them out understates real holdings."]
 ],
 article:"roi-calc"
},
"cagr":{
 inputs:[
  ["Beginning value","The starting figure — revenue, portfolio value, traffic — at the start of the period."],
  ["Ending value","The same measure at the end. Same definition at both ends, or the growth rate is fiction."],
  ["Years","The period length; fractional years are fine (2.5 for thirty months)."]
 ],
 personas:[
  ["Engineer","CAGR = (end ÷ start)^(1/years) − 1. It is a smoothed fiction: the actual path may have swung wildly, and CAGR will not tell you."],
  ["Analyst","Use CAGR to compare unlike periods (a 3-year and a 5-year run) on one scale — that is the one job it is honest at."],
  ["Finance","Check the endpoints before quoting a CAGR: a depressed start or a spiked end manufactures growth. Shift the window a year and see if the story survives."],
  ["Manager","Pair every CAGR with the absolute numbers. '20% CAGR' from ₹1L and from ₹1 Cr are different businesses."]
 ],
 example:"<p><b>The setup:</b> ₹1,00,000 becomes ₹2,50,000 in 5 years (the calculator's defaults).</p><p><b>CAGR: 20.11% per year.</b> Total growth: 150% (a 2.50× multiple). At that rate the value doubles every ~3.8 years. Notice what CAGR does not say: whether the path was steady, or one flat four years and one spectacular one.</p>",
 compare:{h:["Growth story","Total growth","CAGR","Note"],
  rows:[
   ["₹1L → ₹2.5L in 5 y","150%","20.11%","The worked example"],
   ["₹1L → ₹2L in 5 y","100%","14.87%","Doubling in 5 years needs ~15%, not 20%"],
   ["₹1L → ₹2.5L in 3 y","150%","35.72%","Same endpoints, shorter window — a very different claim"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["The window",90,"Move the start or end by a year and CAGR can swing by points — always ask which window was chosen."],
  ["Endpoint honesty",75,"One-off spikes at either end (a sale, a crash) dominate the smoothed rate."],
  ["The multiple",55,"CAGR is just the multiple and the years re-expressed; if either is shaky, it is too."]
 ],
 article:"cagr"
},
"percentage":{
 inputs:[
  ["First number (X)","Used three ways below: as the percentage in 'X% of Y', as the part in 'X is what % of Y', and as the starting value of the change."],
  ["Second number (Y)","The base: the whole that X is compared against. It cannot be zero — a percentage of nothing is undefined, and the calculator will say so."]
 ],
 personas:[
  ["Engineer","Three formulas cover nearly every percentage bug: X% of Y = X÷100 × Y; share = X÷Y × 100; change = (new − old) ÷ old × 100 — the denominator of a change is always the OLD value."],
  ["Analyst","Percentage points vs percent: a rate moving 10% → 12% rose 2 points and 20 percent. Mixing them in a report misleads everyone downstream."],
  ["Finance","Successive percentages multiply, not add: +20% then −20% is −4%, not zero. Discount stacks and growth chains both obey this."],
  ["Manager","When someone quotes a percentage, ask 'of what, from when?' — the two questions that dissolve most inflated claims."]
 ],
 example:"<p><b>The setup:</b> X = 250, Y = 1,000 (the calculator's defaults).</p><p><b>250% of 1,000 = 2,500.</b> <b>250 is 25% of 1,000.</b> <b>Change from 250 to 1,000: +300%</b> — not +75%: the change is measured against the starting 250, and (1,000 − 250) ÷ 250 = 300%.</p>",
 compare:{h:["Question","Formula","250 & 1,000 give"],
  rows:[
   ["What is X% of Y?","X ÷ 100 × Y","2,500"],
   ["X is what % of Y?","X ÷ Y × 100","25%"],
   ["Change from X to Y?","(Y − X) ÷ X × 100","+300%"]
  ]},
 driversTitle:"What drives the result",
 drivers:[
  ["The base (denominator)",95,"Every percentage error is a wrong-base error. Name the base before computing."],
  ["Direction",60,"A rise and the fall that undoes it are different percentages: +100% is undone by −50%."],
  ["Stacking",55,"Chained percentages multiply — 20% off then 10% off is 28% off, never 30%."]
 ],
 article:"percentage"
}
};
function buildCalcGuide(){
  var box=$("calcGuide");if(!box)return;
  var g=(activeTool&&CALC_GUIDES[activeTool.id])||null;
  if(!g){box.innerHTML="";box.hidden=true;return;}
  /* Assemble the full guide first and only then reveal the box — the
     container is never visible while empty. */
  var h='<h4>Guide — '+esc(tName(activeTool))+'</h4>';
  h+='<div class="cg-sec"><h5>What each input means</h5><div class="cg-inputs">'+g.inputs.map(function(r){return '<div class="cg-in"><b>'+esc(r[0])+'</b><span>'+esc(r[1])+'</span></div>';}).join("")+'</div></div>';
  h+='<div class="cg-sec"><h5>What it means for you</h5><div class="persona-grid">'+g.personas.map(function(r){return '<div class="persona"><b>'+esc(r[0])+'</b><p>'+esc(r[1])+'</p></div>';}).join("")+'</div></div>';
  h+='<div class="cg-sec"><h5>Worked example</h5><div class="cg-example">'+g.example+'</div></div>';
  if(g.compare)h+='<div class="cg-sec"><h5>Compare the options</h5><table class="cg-table"><thead><tr>'+g.compare.h.map(function(c){return '<th>'+esc(c)+'</th>';}).join("")+'</tr></thead><tbody>'+g.compare.rows.map(function(r){return '<tr>'+r.map(function(c,ci){return '<td data-h="'+esc(g.compare.h[ci]||"")+'">'+esc(c)+'</td>';}).join("")+'</tr>';}).join("")+'</tbody></table></div>';
  h+='<div class="cg-sec"><h5>'+esc(g.driversTitle||"What drives the result")+'</h5>'+g.drivers.map(function(d){return '<div class="drv"><div class="drv-top"><b>'+esc(d[0])+'</b><span>'+esc(d[2])+'</span></div><div class="drv-bar"><i style="width:'+d[1]+'%"></i></div></div>';}).join("")+'</div>';
  if(g.article)h+='<div class="cg-sec"><a class="act" href="/blog/'+g.article+'" data-article="'+g.article+'">Read the full guide on the blog →</a></div>';
  box.innerHTML=h;
  box.hidden=false;
}
function buildHowTo(){
  var box=$("howTo");if(!box||!activeTool)return;
  var t=activeTool,kind=toolKind(t),steps,input,output,example;
  /* Batch 28: How to Use is plain words only — what to give the tool,
     what you get back, and an example described in words. No backend
     code, no implementation snippets, nothing to copy but the result
     the tool itself produces. */
  if(kind==="text"){
    steps=[tStr("howT1"),tStr("howT2"),tStr("howT3"),tStr("howT4")];
    input=tStr("howInText")+(t.sample?tStr("howInTextSample"):"");
    output=tStr("howOutText");
    example="Press Load sample to fill the Input box with a ready-made example, press Run, and read what appears in the Output box. Then replace the sample with your own text and run it again — that is the whole workflow.";
  }else if(kind==="widget"){
    if(t.run){
      /* Widget panel + explicit Run (e.g. SQL Formatter): never claim
         there is no Run step. */
      steps=["Use the controls in the panel above to set up your input and options.","Press Run (or a preset) to produce the result — changing options alone does not re-run it.","Read the result in the panel, then copy or download it where the tool offers that."];
      input=tStr("howInWidget");
      output="The result appears in the panel after you press Run. Copy or download it from there; nothing is uploaded.";
    }else{
      steps=[tStr("howW1"),tStr("howW2"),tStr("howW3")];
      input=tStr("howInWidget");
      output=tStr("howOutWidget");
    }
    example=(typeof artIsByok==="function"&&artIsByok(t))?"This is a BYOK AI tool: it uses your own API key, and when you press Run your content is sent from your browser directly to the provider you chose. Stackpile never sees your content or key. Keys are session-only unless you tick Remember in AI Settings.":"Open the tool, adjust the controls you see, and watch the result update on screen as you go. Nothing is uploaded, and closing the tab leaves nothing behind.";
  }else if(kind==="image"){
    steps=[tStr("howI1"),tStr("howI2"),tStr("howI3"),tStr("howI4")];
    input=tStr("howInImage");
    output=tStr("howOutImage");
    example="Choose any photo from your device, keep the settings as they are, press the button and download the result. Then try a different width or quality and compare the two file sizes before you share either one.";
  }else{
    steps=[tStr("howF1")+(t.fileMultiple?tStr("howF1multi"):""),tStr("howF2"),tStr("howF3"),tStr("howF4")];
    input=tStr("howInFile")+(t.fileAccept?tStr("howAccepts")+t.fileAccept:tStr("howAnyType"))+".";
    output=t.special==="pdf"?tStr("howOutPdf"):tStr("howOutFile");
    example="Pick one of your own files, press Run, and use the download button that appears to save the result. Your original file is never changed — the tool always makes a new one.";
  }
  box.innerHTML='<h4>'+esc(tStr("howToUse"))+'</h4><ol>'+steps.map(function(s){return "<li>"+esc(s)+"</li>";}).join("")+'</ol>'
    +'<p><b>'+esc(tStr("howInput"))+':</b> '+esc(input)+'</p><p><b>'+esc(tStr("howOutput"))+':</b> '+esc(output)+'</p>'
    +'<p><b>Example:</b> '+esc(example)+'</p>';
  if(typeof appendToolGuide==="function")appendToolGuide(box,t,kind);
}
function fallbackCopy(v){
  var ta=document.createElement("textarea");ta.value=v;ta.style.position="fixed";ta.style.opacity="0";
  document.body.appendChild(ta);ta.select();try{document.execCommand("copy");}catch(e){}ta.remove();
}
function refreshHowTo(){/* How to Use is plain words now — nothing to refresh. */}
function enterFocus(){
  document.body.classList.remove("settings");
  document.body.classList.remove("library");
  /* One back control per view: clear every view class (wb/catv/discv/
     dirv/catsv/blogv/pagev) so a section head's .view-back can never
     stack above the focus bar's Back when a tool opens from Search,
     a category, Discovery or the Directory. The focus bar (Back +
     Category + Categories) is the tool view's single nav. */
  clearViews();
  document.body.classList.add("focus");
  if(activeTool){$("focusName").textContent=tName(activeTool);$("focusCat").textContent=tStr("catPrefix")+tCat(activeTool.cat);}
  window.scrollTo({top:0,behavior:"instant"});
}
function exitFocus(){
  document.body.classList.remove("focus");
  document.body.classList.remove("studio-focus");
  document.body.classList.remove("drawer-open");
  var drBtn=$("studioDrawerBtn");if(drBtn)drBtn.hidden=true;
  /* Leaving the tool view (Back, Home, category, Search, Blog, …)
     wipes the shared panel too: the previous tool's input, output,
     uploaded file, result and download bar must not be waiting when
     the user comes back — the next tool opened starts fresh. */
  if(typeof teardownWidget==="function")teardownWidget();
  if(typeof resetToolPanel==="function")resetToolPanel();
}
function openSettings(){pushNav();exitFocus();closeLibrary();clearViews();document.body.classList.add("settings");window.scrollTo({top:0,behavior:"instant"});}
function closeSettings(){document.body.classList.remove("settings");}
function goHome(){exitFocus();closeSettings();closeLibrary();clearViews();ROUTEQ=null;if(typeof renderMostUsed==="function")renderMostUsed();window.scrollTo({top:0,behavior:"instant"});}
$("focusBack").addEventListener("click",function(){goBack();});
$("focusCat").addEventListener("click",function(){
  if(!activeTool)return;
  openCategory(activeTool.cat);
});
$("focusAll").addEventListener("click",function(){openCategoriesPopup();});
var navLib="recent";
function syncNav(){
  var c=document.body.classList,on=function(id,v){var b=$(id);if(b)b.classList.toggle("active",!!v);};
  if(typeof syncRoute==="function")syncRoute();
  if(typeof updateSiteMeta==="function")updateSiteMeta();
  on("navHome",!c.contains("wb")&&!c.contains("focus")&&!c.contains("dirv")&&!c.contains("settings")&&!c.contains("library")&&!c.contains("blogv")&&!c.contains("pagev")&&!c.contains("catv")&&!c.contains("catsv")&&!c.contains("discv"));
  on("navDisc",c.contains("discv"));
  on("navAll",c.contains("catsv")||c.contains("catv")||c.contains("focus"));
  on("navSearch",c.contains("wb")&&!c.contains("focus"));
  on("navBlog",c.contains("blogv")||(c.contains("pagev")&&pageFrom==="blog"));
  on("navRecent",c.contains("library")&&navLib==="recent");
  on("navFav",c.contains("library")&&navLib==="fav");
  var mob=document.querySelectorAll(".mtab");
  for(var mi=0;mi<mob.length;mi++){
    var k=mob[mi].getAttribute("data-mob");
    var onM=k==="home"?(!c.contains("wb")&&!c.contains("focus")&&!c.contains("library")&&!c.contains("blogv")&&!c.contains("pagev")&&!c.contains("catv")&&!c.contains("catsv")&&!c.contains("discv")&&!c.contains("settings"))
      :k==="cats"?(c.contains("catsv")||c.contains("catv")||c.contains("focus"))
      :k==="blog"?(c.contains("blogv")||(c.contains("pagev")&&pageFrom==="blog"))
      :k==="recent"?(c.contains("library")&&navLib==="recent")
      :k==="fav"?(c.contains("library")&&navLib==="fav"):false;
    mob[mi].classList.toggle("on",!!onM);
  }
}
$("navHome").addEventListener("click",function(){goHome();syncNav();});
if($("logoHome"))$("logoHome").addEventListener("click",function(){goHome();syncNav();});
/* Categories left the header (owner, 14 Dec 2026) — dock/drawer/footer only. */
var _naEl=$("navAll");
if(_naEl)_naEl.addEventListener("click",function(){openCategoriesPopup();});
var _nsEl=$("navSearch");
if(_nsEl)_nsEl.addEventListener("click",function(){openSearch();syncNav();});
/* Discovery left the header. An unguarded lookup threw here and skipped
   every listener below it — Blog, Recent, Favorites, and the mobile dock. */
var _ndEl=$("navDisc");
if(_ndEl)_ndEl.addEventListener("click",function(){openDiscovery();syncNav();});
var _dtb=$("discTeaserBtn");
if(_dtb)_dtb.addEventListener("click",function(){openDiscovery();syncNav();});
$("navBlog").addEventListener("click",function(){openBlog();syncNav();});
if($("navRecent"))$("navRecent").addEventListener("click",function(){openLibrary("recent");syncNav();});
if($("navFav"))$("navFav").addEventListener("click",function(){openLibrary("fav");syncNav();});
document.addEventListener("click",function(e){
  var t=e.target&&e.target.closest&&e.target.closest("[data-mob]");
  if(!t)return;
  var k=t.getAttribute("data-mob");
  if(k==="home")goHome();
  else if(k==="cats"){openCategoriesPopup();return;}
  else if(k==="blog")openBlog();
  else if(k==="search"&&typeof window.openCmdPalette==="function"){window.openCmdPalette("");return;}
  else if(k==="recent")openLibrary("recent");
  else if(k==="fav")openLibrary("fav");
  syncNav();
});
document.addEventListener("change",function(e){
  if(!e.target||!e.target.id)return;
  if(e.target.id==="sfMode"||e.target.id==="sfRegion"||e.target.id==="sfEdition"){if(typeof sfSyncUI==="function")sfSyncUI();}
});
if(window.MutationObserver){new MutationObserver(syncNav).observe(document.body,{attributes:true,attributeFilter:["class"]});}
syncNav();
$("libBack").addEventListener("click",function(){goBack();});
function setMsg2(txt){var m=$("setMsg");if(m){m.textContent=txt;m.className="msg ok";}}
function syncThemeSeg(){$("setThemeCream").classList.toggle("on",SETTINGS.theme==="cream");$("setThemeDark").classList.toggle("on",SETTINGS.theme==="dark");}
$("setThemeCream").addEventListener("click",function(){SETTINGS.theme="cream";document.documentElement.removeAttribute("data-theme");syncThemeSeg();setMsg2("Theme: Cream.");});
$("setThemeDark").addEventListener("click",function(){SETTINGS.theme="dark";document.documentElement.setAttribute("data-theme","dark");syncThemeSeg();setMsg2("Theme: Dark.");});
function syncAiSeg(){$("setAiAuto").classList.toggle("on",SETTINGS.aiAuto);$("setAiManual").classList.toggle("on",!SETTINGS.aiAuto);}
syncAiSeg();
$("setAiAuto").addEventListener("click",function(){SETTINGS.aiAuto=true;syncAiSeg();setMsg2("AI models: download automatically when an AI tool opens.");});
$("setAiManual").addEventListener("click",function(){SETTINGS.aiAuto=false;syncAiSeg();setMsg2("AI models: download only when you press Run.");});
(function(){
  var sel=$("setDefCat");if(!sel)return;
  toolCats().forEach(function(c){var o=document.createElement("option");o.value=c[0];o.textContent=c[0]+" ("+c[1]+")";sel.appendChild(o);});
  sel.addEventListener("change",function(){
    SETTINGS.defaultCat=sel.value;closeSettings();
    if(!sel.value){setMsg2("Default category cleared.");return;}
    var first=null;TOOLS.forEach(function(t){if(!first&&t.cat===sel.value)first=t;});
    if(first){selectTool(first.id);openWorkbench();}
  });
})();
$("setImgQ").addEventListener("change",function(){
  SETTINGS.imgQ=$("setImgQ").value;
  var q=$("imgQuality");if(q){q.value=SETTINGS.imgQ;$("qVal").textContent=SETTINGS.imgQ;}
  setMsg2("Image download quality: "+SETTINGS.imgQ+"% — applies to the image tools from now on.");
});
$("setClearFav").addEventListener("click",function(){favorites.length=0;saveFavorites();renderFavs();syncFavBtn();setMsg2("Favorites cleared.");});
$("setClearRecent").addEventListener("click",function(){
  recentIds.length=0;saveRecentStorage();renderLibrary();
  setMsg2("Recent cleared.");
});
$("setClearData").addEventListener("click",function(){
  var c=$("clearDataConfirm");if(c)c.hidden=false;
  var m=$("clearDataMsg");if(m){m.textContent="";m.className="msg";}
  var y=$("setClearDataYes");if(y)y.focus();
});
$("setClearDataNo").addEventListener("click",function(){
  var c=$("clearDataConfirm");if(c)c.hidden=true;
  setMsg2("Clear data cancelled — nothing was removed.");
});
$("setClearDataYes").addEventListener("click",function(){
  var removed=0;
  /* Every key family the hub writes: stackpile_* / stackpile-* / stackpile.*
     (settings, favorites, language, biz5 business saves, ai keys/settings,
     medical codebooks, period tracker, shopping list...), sp-* / sp_*
     (document-studio drafts), and the camel-case spX saves
     (spSupportNever/spSupportShown, spGlyphs handwriting, spWhiteboard,
     spWorkflows). The old /^sp[-_]/ test missed the camel-case family. */
  var SP_KEY=/^(stackpile|sp[-_A-Z])/i;
  [window.localStorage,window.sessionStorage].forEach(function(store){
    if(!store)return;
    try{
      var keys=[];
      for(var i=0;i<store.length;i++){var k=store.key(i);if(k&&SP_KEY.test(k))keys.push(k);}
      keys.forEach(function(k){store.removeItem(k);removed++;});
    }catch(e){}
  });
  /* IndexedDB: recent-files shelf + studio crash-recovery drafts, plus any
     other Stackpile-named database the browser will enumerate. */
  try{
    var dropDb=function(name){try{indexedDB.deleteDatabase(name);}catch(e){}};
    dropDb("stackpile-files");dropDb("stackpile_drafts");
    if(indexedDB.databases)indexedDB.databases().then(function(dbs){
      (dbs||[]).forEach(function(d){if(d&&d.name&&SP_KEY.test(d.name))dropDb(d.name);});
    }).catch(function(){});
  }catch(e){}
  /* Cache Storage: on-device AI model / library caches live here. */
  try{
    if(window.caches&&caches.keys)caches.keys().then(function(names){
      names.forEach(function(n){caches.delete(n);});
    }).catch(function(){});
  }catch(e){}
  Object.keys(USAGE).forEach(function(k){delete USAGE[k];});
  MU_CLEARED=true;
  favorites.length=0;
  recentIds.length=0;
  SETTINGS.theme="cream";SETTINGS.defaultCat="";SETTINGS.aiAuto=false;SETTINGS.imgQ="80";
  document.documentElement.removeAttribute("data-theme");
  syncThemeSeg();syncAiSeg();
  var dc=$("setDefCat");if(dc)dc.value="";
  var iq=$("setImgQ");if(iq)iq.value="80";
  var qi=$("imgQuality");if(qi){qi.value="80";var qv=$("qVal");if(qv)qv.textContent="80";}
  SEARCHF.tags=[];SEARCHF.sort="rec";
  CATVIEW.cat=null;CATVIEW.filter="";CATVIEW.sort="rec";CATVIEW.tags=[];
  var cf=$("catFilter");if(cf)cf.value="";
  var ls=$("langSel");if(ls)ls.value="en";
  if(typeof teardownWidget==="function")teardownWidget();
  if(typeof resetToolPanel==="function")resetToolPanel();
  activeTool=null;
  renderLibrary();syncFavBtn();renderMostUsed();
  if(typeof renderPileDeck==="function")renderPileDeck();
  var c=$("clearDataConfirm");if(c)c.hidden=true;
  goHome();
  /* On /de/... an in-place English switch left the URL (and the /de/
     pin) behind, so the next reload came back German. */
  var onLocaleUrl=typeof spStripLocalePrefix==="function"&&spStripLocalePrefix(location.pathname)!==location.pathname;
  if(onLocaleUrl){
    setTimeout(function(){try{localStorage.removeItem("stackpile_theme_v1");}catch(e){}setLanguage("en");},150);
    return;
  }
  if(CUR_LANG!=="en")setLanguage("en",{inPlace:true});
  /* shell-extras re-saves the theme when data-theme is removed above;
     remove it again so Clear data leaves no key behind. */
  setTimeout(function(){try{localStorage.removeItem("stackpile_theme_v1");}catch(e){}},120);
  var done="All data cleared — Stackpile is back to its defaults: Cream theme, English, no favorites, no recent tools or files, Most Used empty, no filters.";
  var m=$("clearDataMsg");if(m){m.textContent=done;m.className="msg ok";}
  setMsg2(done);
  if(typeof toast==="function")toast("All data cleared — back to defaults (Cream, English).");
});
$("setBack").addEventListener("click",function(){goBack();});
document.addEventListener("input",function(e){
  var map={peBright:"peBrightVal",peContrast:"peContrastVal",peSat:"peSatVal",peBlur:"peBlurVal"};
  if(e.target&&map[e.target.id]){var s=document.getElementById(map[e.target.id]);if(s)s.textContent=e.target.value;}
});
var MED_CM_STAMP="ICD-10-CM FY2027 · 98,403 entries (74,879 billable + 23,524 category headers) · effective 1 Oct 2026 – 30 Sep 2027 · source: CDC NCHS / CMS public files · bundled 9 Dec 2026 · note: the small 1 Apr 2027 addendum (2 new codes) is not in this bundle — check CMS for those two";
var MED_PCS_STAMP="ICD-10-PCS FY2027 · 79,256 codes · effective 1 Oct 2026 – 30 Sep 2027 · source: CMS public files · bundled 9 Dec 2026";
var MED_HCPCS_STAMP="HCPCS Level II · January 2027 quarterly file · 8,929 code rows in file (incl. 1,364 with a termination date, flagged in results) + 389 modifiers · source: CMS (file updated 24 Nov 2026) · bundled 9 Dec 2026";
var MED_DISCLAIMER="Reference only — not coding advice for a specific patient, and not a coverage or payment determination. Billable ≠ correct: check the documentation, the Includes/Excludes notes and the Official Guidelines before billing. Codes and search terms only — never enter patient information in this hub.";
var _medProm={};
function medLoad(src,gn){
  if(window[gn])return Promise.resolve(window[gn]);
  if(_medProm[gn])return _medProm[gn];
  /* Stamp dataset URLs with the build version: /assets/data/* is SW
     cache-first, so an unstamped URL would serve a stale FY dataset forever. */
  var url=src;
  if(url.indexOf("data:")!==0&&url.indexOf("?")<0&&window.__SPV)url+=(url.indexOf("?")<0?"?":"&")+"v="+window.__SPV;
  _medProm[gn]=new Promise(function(res,rej){
    var s=document.createElement("script");s.src=url;
    s.onload=function(){if(window[gn])res(window[gn]);else{delete _medProm[gn];rej(new Error("The bundled dataset loaded but did not initialise — reload the page and try again."));}};
    s.onerror=function(){delete _medProm[gn];rej(new Error("Could not load the bundled dataset. It loads once, on this device only — check the connection and press Run again."));};
    document.head.appendChild(s);
  });
  return _medProm[gn];
}
function medDot(code){return code.length>3?code.slice(0,3)+"."+code.slice(3):code;}
function medDate(v){if(!v||String(v).length!==8)return "";var m=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];return (+String(v).slice(6,8))+" "+m[(+String(v).slice(4,6))-1]+" "+String(v).slice(0,4);}
var MED_CHAPTERS=[["A00","B99","Chapter 1 — Certain infectious and parasitic diseases"],["C00","D49","Chapter 2 — Neoplasms"],["D50","D89","Chapter 3 — Diseases of the blood and blood-forming organs"],["E00","E89","Chapter 4 — Endocrine, nutritional and metabolic diseases"],["F01","F99","Chapter 5 — Mental, behavioral and neurodevelopmental disorders"],["G00","G99","Chapter 6 — Diseases of the nervous system"],["H00","H59","Chapter 7 — Diseases of the eye and adnexa"],["H60","H95","Chapter 8 — Diseases of the ear and mastoid process"],["I00","I99","Chapter 9 — Diseases of the circulatory system"],["J00","J99","Chapter 10 — Diseases of the respiratory system"],["K00","K95","Chapter 11 — Diseases of the digestive system"],["L00","L99","Chapter 12 — Diseases of the skin and subcutaneous tissue"],["M00","M99","Chapter 13 — Diseases of the musculoskeletal system and connective tissue"],["N00","N99","Chapter 14 — Diseases of the genitourinary system"],["O00","O9A","Chapter 15 — Pregnancy, childbirth and the puerperium"],["P00","P96","Chapter 16 — Certain conditions originating in the perinatal period"],["Q00","Q99","Chapter 17 — Congenital malformations and chromosomal abnormalities"],["R00","R99","Chapter 18 — Symptoms, signs and abnormal findings"],["S00","T98","Chapter 19 — Injury, poisoning and certain other consequences of external causes"],["V00","Y99","Chapter 20 — External causes of morbidity"],["Z00","Z99","Chapter 21 — Factors influencing health status and contact with health services"],["U00","U85","Chapter 22 — Codes for special purposes"]];
function medChapter(code){var cat=code.slice(0,3);for(var i=0;i<MED_CHAPTERS.length;i++){if(cat>=MED_CHAPTERS[i][0]&&cat<=MED_CHAPTERS[i][1])return MED_CHAPTERS[i][2];}return "";}
var _cmIdx=null;
function medCmIndex(){
  if(_cmIdx)return _cmIdx;
  var map={},list=[];
  window.MED_CM27.forEach(function(r){var p=r.split("|");var e={c:p[0],b:p[1]==="1",d:p[2]};map[e.c]=e;list.push(e);});
  _cmIdx={map:map,list:list};return _cmIdx;
}
function medCmDetail(idx,poa,e){
  var out=[medDot(e.c)+" — "+e.d];
  out.push(e.b?"Status: Billable / assignable":"Status: NOT billable — a category header. Code to the highest specificity under it.");
  var ch=medChapter(e.c);if(ch)out.push(ch);
  if(poa)out.push("POA: "+(poa.has(e.c)?"Exempt — no POA indicator required (FY2027 POA Exempt list)":"Not POA-exempt — an indicator is required on inpatient claims"));
  for(var len=e.c.length-1;len>=3;len--){var p=idx.map[e.c.slice(0,len)];if(p){out.push("Parent: "+medDot(p.c)+" — "+p.d);break;}}
  var kids=idx.list.filter(function(k){return k.c.length>e.c.length&&k.c.indexOf(e.c)===0;});
  if(kids.length){
    var billLens=kids.filter(function(k){return k.b;}).map(function(k){return k.c.length;});
    if(billLens.length&&Math.min.apply(null,billLens)===7)out.push("7th character: REQUIRED — every billable code under here runs to 7 characters; never report the shorter form.");
    out.push("Under this code: "+kids.length+" entries (first 15):");
    kids.slice(0,15).forEach(function(k){out.push("  "+medDot(k.c)+" — "+k.d+(k.b?"":"  [header — not billable]"));});
  }
  return out.join("\n");
}
function medCmTermSearch(idx,q){
  var words=q.toLowerCase().split(/[^a-z0-9]+/).filter(function(w){return w.length>1;});
  if(!words.length)return null;
  var hits=idx.list.filter(function(e){var d=e.d.toLowerCase();return words.every(function(w){return d.indexOf(w)>=0;});});
  hits.sort(function(a,b){return (b.b-a.b)||(a.c.length-b.c.length)||(a.c<b.c?-1:1);});
  return hits;
}
var _pcsIdx=null;
function medPcsIndex(){
  if(_pcsIdx)return _pcsIdx;
  var map={},list=[];
  window.MED_PCS27.forEach(function(r){var p=r.split("|");map[p[0]]=p[1];list.push(p[0]);});
  _pcsIdx={map:map,list:list};return _pcsIdx;
}
var MED_PCS_AXES=["Section","Body System","Root Operation","Body Part","Approach","Device","Qualifier"];
var MED_PCS_SECTIONS={"0":"Medical and Surgical","1":"Obstetrics","2":"Placement","3":"Administration","4":"Measurement and Monitoring","5":"Extracorporeal or Systemic Assistance and Performance","6":"Extracorporeal Therapies","7":"Osteopathic","8":"Other Procedures","9":"Chiropractic","B":"Imaging","C":"Nuclear Medicine","D":"Radiation Therapy","F":"Physical Rehabilitation and Diagnostic Audiology","G":"Mental Health","H":"Substance Abuse Treatment","X":"New Technology"};
var MED_PCS_ROOTOPS={"0":"Alteration","1":"Bypass","2":"Change","3":"Control","4":"Creation","5":"Destruction","6":"Detachment","7":"Dilation","8":"Division","9":"Drainage","B":"Excision","C":"Extirpation","D":"Extraction","F":"Fragmentation","G":"Fusion","H":"Insertion","J":"Inspection","K":"Map","L":"Occlusion","M":"Reattachment","N":"Release","P":"Removal","Q":"Repair","R":"Replacement","S":"Reposition","T":"Resection","U":"Supplement","V":"Restriction","W":"Revision","X":"Transfer","Y":"Transplantation"};
var MED_CPT_MODS={
"22":["Unusual / increased procedural work beyond the usual for that service.","One of the most audited modifiers — the note must say exactly what was harder and why; a longer op note alone is not enough."],
"24":["An E/M service during a global period that has nothing to do with the original procedure.","The diagnosis should differ from the surgical one; payers deny when the visit smells like routine post-op care."],
"25":["A significant, separately identifiable E/M on the same day as a minor procedure or other service.","The classic audit target: the E/M must stand on its own documentation, above and beyond the usual pre/post work of the procedure."],
"26":["The professional component only — the physician's interpretation/work, not the equipment or technical part.","Pairs with TC on the facility side; never bill both full service and 26 for the same work."],
"50":["A bilateral procedure done at one session on both sides.","Check the code's bilateral indicator first — some codes already include both sides, and some payers want RT/LT lines instead."],
"51":["Multiple procedures at the same session — flags the secondary ones for the multiple-procedure reduction.","Exempt codes (add-ons, some E/M) must not carry it; ordering by fee matters."],
"52":["A service that was reduced or partly eliminated at the physician's election.","Needs documentation of what was not done and why; expect a payment reduction and possible review."],
"53":["A procedure started but discontinued for the patient's safety / extenuating circumstances.","Not for a procedure that never started, and not for elective cancellation; the op note must show the stopping reason."],
"54":["Surgical care only — the surgeon hands post-op management to someone else.","Must pair with 55 on the other side; the transfer of care should be documented."],
"55":["Post-operative management only, after another physician did the surgery.","Pairs with 54; dates of the post-op period you managed should be clear."],
"56":["Pre-operative care only.","Rarely used; pairs with 54/55 splits of the global package."],
"57":["An E/M that resulted in the decision for major surgery (90-day global), billed with that E/M.","Only for major surgery, and the decision link must be explicit in the note — for minor surgery use 25 instead."],
"58":["A staged or related procedure during the post-op period — planned, or more extensive than, the original.","Starts a new global period; distinguish from 78 (unplanned return) and 79 (unrelated)."],
"59":["A distinct procedural service — separate site, separate session, separate incision, or a genuinely separate encounter.","The most scrutinised modifier in NCCI: use an X-modifier (XE/XP/XS/XU) instead whenever one fits — it says the same thing more precisely."],
"76":["The same procedure repeated by the same physician on the same day.","Not for a bilateral (that's 50) and not when the repeat was a different physician (77)."],
"77":["The same procedure repeated by a different physician on the same day.","Documentation should make clear why a second physician repeated it."],
"78":["An unplanned return to the operating room for a related procedure during the post-op period.","Complications land here; it does not start a new global period and payment is typically the intra-op portion only."],
"79":["A procedure during the post-op period that is unrelated to the original surgery.","Starts a new global period; the unrelated diagnosis is the proof — keep it clearly separate."],
"91":["A repeat clinical laboratory test on the same day, needed because the first result required confirmation or the condition changed.","Never for a rerun caused by equipment failure or a clotted/lost specimen."],
"XE":["Distinct service because it was a separate encounter (the precise form of 59).","Use instead of 59 when the separateness is the encounter itself."],
"XP":["Distinct service because a different practitioner performed it.","Use instead of 59 when the separateness is the practitioner."],
"XS":["Distinct service because it was performed on a separate organ / structure.","Use instead of 59 when the separateness is the site."],
"XU":["Distinct service because it does not overlap the usual components of the main service.","The catch-all X — document exactly which component did not overlap."]};
var MED_CHECKLISTS={
diabetes:{title:"Diabetes mellitus (E08–E13)",codes:"E11.65 type 2 with hyperglycaemia · E11.22 + N18.- diabetic CKD · Z79.4 long-term insulin use · Z79.84 oral hypoglycaemics",lines:["Type stated explicitly — type 1, type 2, drug-induced, secondary to another disease, or gestational (gestational lives in O24, not E).","Control stated in the provider's words — 'with hyperglycaemia' (E11.65) is never assumed from a glucose value alone.","Every complication linked by the provider ('due to', 'diabetic') — CKD, foot ulcer, retinopathy, neuropathy, gastroparesis; an unlinked problem list is not enough.","CKD stage documented so the N18 stage code can pair with E11.22.","Medication status documented — insulin use (Z79.4) and/or oral agents (Z79.84); insulin use does NOT make it type 1.","If an insulin pump is used or underdosed, the note should say so (Z96.41 / T85.6- territory)."]},
sepsis:{title:"Sepsis & severe sepsis (A41, R65.2-)",codes:"A41.9 sepsis, unspecified organism · R65.20 severe sepsis without septic shock · R65.21 with septic shock",lines:["The provider must state 'sepsis' — positive cultures or SIRS criteria alone are not coded as sepsis.","Organism documented where known; if the note says 'likely' / 'possible', query before assigning a specific A41 code.","Source infection identified (pneumonia, UTI, cellulitis…) — it is coded too, sequenced per the guidelines.","Severe sepsis needs sepsis PLUS acute organ dysfunction, and the provider should link the dysfunction to the sepsis (not to another cause).","Each organ dysfunction is coded separately (acute kidney failure, respiratory failure, encephalopathy…).","Septic shock documented explicitly for R65.21; vasopressor use alone should prompt a query, not an assumption.","Sequencing: the systemic infection is principal unless the admission was for something else entirely — check the Official Guidelines before finalising."]},
mi:{title:"Myocardial infarction (I21, I22)",codes:"I21.3 STEMI, unspecified site · I21.4 NSTEMI · I21.A1 type 2 MI · I25.2 old MI",lines:["Type stated — STEMI vs NSTEMI (type 1), or type 2 (supply/demand) — the words in the note decide; troponin alone does not.","For STEMI, the site is documented (anterior, inferior, lateral…) — unspecified site is the last resort.","Onset/date documented: I21 covers an MI within 4 weeks; a subsequent MI within those 4 weeks is I22, sequenced after the I21 code.","Type 2 MI (I21.A1): the underlying cause (sepsis, anaemia, tachyarrhythmia…) is coded first.","'Demand ischaemia' without MI language is I24.8 territory, not an MI — query if the note is ambiguous.","Old/healed MI found on ECG or history is I25.2, not an acute code."]},
hf:{title:"Heart failure (I50)",codes:"I50.9 unspecified · I50.2- systolic · I50.3- diastolic · I50.4- combined · I11.0 hypertensive heart disease with HF",lines:["Type documented — systolic, diastolic, or combined; 'CHF' alone defaults to unspecified and is a query opportunity.","Acuity stated — acute, chronic, or acute-on-chronic; the acuity drives the 5th/6th character.","Ejection fraction in the note supports (but does not by itself assign) systolic vs diastolic — the provider's stated type governs.","Hypertension present? The I11.0 combination is assumed linked unless the provider says otherwise; CKD + hypertension + HF points to I13.-.","Diastolic/systolic dysfunction on echo without a heart-failure diagnosis is not coded as HF — query."]},
ckd:{title:"Chronic kidney disease (N18)",codes:"N18.30 stage 3 · N18.4 stage 4 · N18.6 ESRD · Z99.2 dialysis dependence · Z94.0 kidney transplant status",lines:["Stage documented (1–5, or ESRD) — ideally with the GFR; the stage in the note governs, not a single lab value.","ESRD stated explicitly for N18.6 — stage 5 alone is N18.5 unless the provider documents ESRD/dialysis dependence.","Dialysis status and modality documented (Z99.2); transplant status Z94.0 never replaces the CKD stage code — code both.","Cause linked — diabetes (E11.22) and/or hypertension (I12.-/I13.-) stated as causes where the provider intends it.","Acute kidney injury superimposed? N17 is coded additionally when documented."]},
fracture:{title:"Fractures — the 7th character (S codes, T codes)",codes:"7th characters: A initial, closed · B initial, open type I/II · C initial, open type IIIA/B/C · D subsequent, routine healing · G delayed · K nonunion · P malunion · S sequela",lines:["Bone, segment and laterality are specific — 'forearm fracture' is not enough; the tabular needs radius vs ulna, shaft vs distal, left vs right.","Displaced vs non-displaced is stated (an unstated fracture defaults to displaced — check the note before accepting the default).","Open vs closed is stated; for open fractures the Gustilo type (I/II vs IIIA, IIIB, IIIC) decides between 7th characters B and C.","Encounter phase is right: A while active treatment continues (not just the first visit), D/G/K/P for the healing phase, S only for late effects.","Pathological and stress fractures live in M80/M84 — the note must say the mechanism (osteoporosis, neoplasm, fatigue) rather than trauma.","Traumatic fractures are never coded from the M chapter and vice versa — the documented cause decides."]},
neoplasm:{title:"Neoplasm (C00–D49)",codes:"C codes malignant · D00–D09 in situ · D10–D36 benign · D37–D48 uncertain behaviour · Z85 personal history",lines:["Site is as specific as the documentation allows — subsite and laterality matter (breast quadrant, lung lobe, colon segment).","Behaviour is stated — primary malignant, secondary (metastatic TO the site), in situ, benign, or uncertain; 'mass'/'lesion' alone is not a neoplasm code.","Metastases: both the primary (if known/still present) and each secondary site are coded; unknown primary is C80.1.","Active vs history: a site under treatment or surveillance-directed therapy is active; 'history of' with no current treatment is Z85.-.","Encounter sequencing — chemo/immunotherapy encounters lead with Z51.1-, radiation with Z51.0, and the malignancy follows.","Pathology wording governs over the problem list when they disagree — query on conflict."]},
pregnancy:{title:"Pregnancy (O codes, Chapter 15)",codes:"O codes take priority on the maternal record · Z3A.- weeks of gestation · 7th character for fetus identification on many O codes",lines:["Weeks of gestation documented — a Z3A code accompanies nearly every O code.","Trimester is derivable from the weeks and should match the O code's trimester character.","Pre-existing vs gestational is stated (pre-existing diabetes O24.1/O24.3 vs gestational O24.4; pre-existing hypertension O10 vs gestational O13/O14).","Conditions are identified as complicating pregnancy vs incidental — incidental conditions get their regular code plus Z33.1 where appropriate.","Many O codes need a 7th character identifying the fetus (0 = not applicable / single fetus, 1–5, 9).","Outcome of delivery (Z37) and method (O80/O82 etc.) belong on the delivery record — never on a newborn's chart."]},
covid:{title:"COVID-19 (U07.1, U09.9)",codes:"U07.1 COVID-19 · U09.9 post-COVID condition (code manifestations first) · Z20.822 exposure · Z11.52 screening",lines:["U07.1 requires the provider's documented diagnosis — a positive lab result the provider has not adopted should be queried, per the Official Guidelines.","Manifestations are coded additionally (pneumonia J12.82, respiratory failure, etc.) and sequenced by the reason for the encounter.","Post-COVID conditions: the specific condition is coded first, then U09.9 — never U09.9 for an active infection.","Exposure without illness is Z20.822; screening of an asymptomatic patient is Z11.52; neither is U07.1.","History of COVID is Z86.16 once resolved with no residual condition."]}};
/* Report-a-bug / request mail links: fill in the page, browser and screen at click time, never earlier. */
document.addEventListener("click",function(e){
  var a=e.target.closest&&e.target.closest("a[data-ctx-mail]");if(!a)return;
  var kind=a.getAttribute("data-ctx-mail"),tool="";
  try{if(typeof activeTool!=="undefined"&&activeTool)tool=activeTool.name+" ("+activeTool.id+")";}catch(err){}
  var lines=kind==="bug"?["What I did:","","What I expected:","","What happened:","","---","Tool: "+tool,"Page: "+location.href.replace(/[?#].*$/,""),"Browser: "+navigator.userAgent,"Screen: "+screen.width+"x"+screen.height+", viewport "+innerWidth+"x"+innerHeight]:["The job I want to get done:","","What I start with and what I want at the end:","","---","Page: "+location.href.replace(/[?#].*$/,"")];
  a.href=a.href.split("&body=")[0]+"&body="+encodeURIComponent(lines.join("\n"));
});

/* Mail fallbacks: not everyone has a desktop mail app, so each mailto link on a page gets webmail and copy options. */
(function(){
  if(typeof renderPage!=="function")return;
  var orig=renderPage;
  function parts(a){
    var m=(a.getAttribute("href")||"").match(/^mailto:([^?]+)(?:\?(.*))?$/);if(!m)return null;
    var q={};(m[2]||"").split("&").forEach(function(p){var i=p.indexOf("=");if(i>0)q[p.slice(0,i)]=decodeURIComponent(p.slice(i+1));});
    return {to:m[1],subject:q.subject||"",body:q.body||""};
  }
  function fresh(a){
    /* Run the click handler above without navigating, so the body carries the current page and browser details. */
    var stop=function(ev){ev.preventDefault();};
    a.addEventListener("click",stop);
    try{a.dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true}));}catch(err){}
    a.removeEventListener("click",stop);
    return parts(a);
  }
  function addFallbacks(){
    document.querySelectorAll('a[href^="mailto:"]').forEach(function(a){
      if(a.dataset.fb)return;
      a.dataset.fb="1";
      var p0=parts(a);if(!p0)return;
      /* One fallback block per address+subject per page, not per link. */
      var key=p0.to+"|"+p0.subject;
      if(document.querySelector('.mail-fb[data-fb-key="'+key.replace(/"/g,"")+'"]'))return;
      var wrap=document.createElement("div");wrap.className="mail-fb";wrap.setAttribute("data-fb-key",key);
      wrap.style.cssText="margin:6px 0 12px;font-size:13px;color:var(--ink-2)";
      var shown=(a.textContent||"").indexOf(p0.to)>-1;
      var gmail="https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(p0.to)+"&su="+encodeURIComponent(p0.subject)+"&body="+encodeURIComponent(p0.body);
      var outlook="https://outlook.office.com/mail/deeplink/compose?to="+encodeURIComponent(p0.to)+"&subject="+encodeURIComponent(p0.subject)+"&body="+encodeURIComponent(p0.body);
      wrap.innerHTML='No mail app set up? Open in <a href="'+gmail+'" target="_blank" rel="noopener" data-fb="gmail">Gmail</a>, <a href="'+outlook+'" target="_blank" rel="noopener" data-fb="outlook">Outlook on the web</a> or <button type="button" data-fb="copy" style="font:inherit;background:none;border:0;padding:0;color:inherit;text-decoration:underline;cursor:pointer">copy the details</button>'+(shown?'.':'. Address: <b>'+p0.to.replace(/</g,"&lt;")+'</b>');
      wrap.addEventListener("click",function(e){
        var t=e.target.closest("[data-fb]");if(!t)return;e.preventDefault();
        var b=fresh(a)||p0,which=t.getAttribute("data-fb");
        if(which==="copy"){
          var txt="To: "+b.to+"\nSubject: "+b.subject+"\n\n"+b.body;
          var done=function(){toast("Copied. Paste it into any mail app and send it to "+b.to);};
          var fail=function(){toast("Could not copy. Send it to "+b.to);};
          if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,fail);else fail();
        }else if(which==="gmail"){
          window.open("https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(b.to)+"&su="+encodeURIComponent(b.subject)+"&body="+encodeURIComponent(b.body),"_blank","noopener");
        }else{
          window.open("https://outlook.office.com/mail/deeplink/compose?to="+encodeURIComponent(b.to)+"&subject="+encodeURIComponent(b.subject)+"&body="+encodeURIComponent(b.body),"_blank","noopener");
        }
      });
      a.parentNode.insertBefore(wrap,a.nextSibling);
    });
  }
  renderPage=function(){var r=orig.apply(this,arguments);try{addFallbacks();}catch(e){}return r;};
  /* Booking email button mounts after renderPage (sponsors.js observer):
     watch for late mailto links so it gets a fallback too. */
  try{
    var fbTimer=null;
    new MutationObserver(function(){
      if(fbTimer)return;
      fbTimer=setTimeout(function(){fbTimer=null;try{addFallbacks();}catch(e){}},300);
    }).observe(document.body,{childList:true,subtree:true});
  }catch(e){}
})();

//# sourceMappingURL=app-part-13.js.map
