/* Stackpile tool: resume-builder (Business & Finance). Loaded on demand by assets/js/tool-lazy.js.
   A résumé studio in this tab: fifteen layout templates (ten ATS-labelled), sections you can add,
   remove, reorder and show/hide, entries with bullet editors, design controls
   (colour, font, size, spacing, margins, dividers), a review panel (ATS basics,
   bullet lint, completeness score, weighted JD match (must/nice, evidenced vs weak), 1-click pipelines, cover letter, optional BYOK AI),
   a live A4 preview, and PDF / DOCX / LaTeX / JSON / HTML / text / print export
   with JSON, TXT, DOCX and PDF import (PDF text is extracted on this
   device with the bundled pdf.js; scanned PDFs need OCR first). Defaults
   are fictional placeholders. Autosave is off unless
   explicitly turned on; saved data uses a stackpile_ key so Settings -> Clear
   data removes it. Pure helpers on window.__BIZ5.resume for headless tests. */
"use strict";
(function(){
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
var TEMPLATES={
  classic:{name:"Classic — single column, serif headings",sidebar:false,band:false,dense:false,ats:"A",best:"Any role, portals",font:"Georgia, serif",colour:"#0e7a5f",align:"center"},
  modern:{name:"Modern — colour sidebar (visual; export linear)",sidebar:true,band:false,dense:false,ats:"B",best:"Human-first sharing",font:"Arial, Helvetica, sans-serif",colour:"#1f4e79",align:"left"},
  compact:{name:"Compact — dense, fits more on one page",sidebar:false,band:false,dense:true,ats:"A",best:"Long experience, 1 page",font:"Arial, Helvetica, sans-serif",colour:"#26261f",align:"left"},
  minimal:{name:"Minimal — whitespace and thin rules",sidebar:false,band:false,dense:false,ats:"A",best:"Clean, senior",font:"Arial, Helvetica, sans-serif",colour:"#26261f",align:"left"},
  bold:{name:"Bold — colour band header (visual; export linear)",sidebar:false,band:true,dense:false,ats:"B",best:"Marketing, sales",font:"Arial, Helvetica, sans-serif",colour:"#7a1f2b",align:"left"},
  "ledger-plain":{name:"Ledger Plain — ATS A, no colour",sidebar:false,band:false,dense:false,ats:"A",best:"Govt / enterprise portals",font:"Arial, Helvetica, sans-serif",colour:"#1a1d21",align:"left"},
  northline:{name:"Northline Classic — ATS A, navy serif",sidebar:false,band:false,dense:false,ats:"A",best:"Finance, ops, consulting",font:"Georgia, serif",colour:"#1f4e79",align:"center"},
  "atlas-rule":{name:"Atlas Rule — ATS A, teal engineering",sidebar:false,band:false,dense:false,ats:"A",best:"Engineering, data, product",font:"Arial, Helvetica, sans-serif",colour:"#0f766e",align:"left"},
  "meridian-serif":{name:"Meridian Serif — ATS A, executive serif",sidebar:false,band:false,dense:false,ats:"A",best:"Law, academia, executive",font:"Georgia, serif",colour:"#5b3a29",align:"center"},
  "signal-sans":{name:"Signal Sans — ATS B, indigo tech",sidebar:false,band:true,dense:false,ats:"B",best:"Tech, startups",font:"Arial, Helvetica, sans-serif",colour:"#4f46e5",align:"left"},
  "harbour-band":{name:"Harbour Band — ATS B, sky header",sidebar:false,band:true,dense:false,ats:"B",best:"Marketing, customer roles",font:"Verdana, sans-serif",colour:"#0369a1",align:"left"},
  "column-notes":{name:"Column Notes — ATS A, skills-heavy",sidebar:false,band:false,dense:true,ats:"A",best:"Experienced, skills-heavy",font:"Arial, Helvetica, sans-serif",colour:"#374151",align:"left"},
  "fern-modern":{name:"Fern Modern — ATS A, green calm",sidebar:false,band:false,dense:false,ats:"A",best:"Healthcare, education, non-profit",font:"Verdana, sans-serif",colour:"#166534",align:"left"},
  "mono-grid":{name:"Mono Grid — ATS A, developer mono",sidebar:false,band:false,dense:true,ats:"A",best:"Developers, DevOps, data engineering",font:"'Courier New', monospace",colour:"#111827",align:"left"},
  "executive-slate":{name:"Executive Slate — ATS B, leadership",sidebar:false,band:true,dense:false,ats:"B",best:"Leadership, 12+ years",font:"Georgia, serif",colour:"#1e293b",align:"left"}};
var SECTION_TYPES={
  summary:{name:"Summary",kind:"text"},
  experience:{name:"Experience",kind:"entries"},
  education:{name:"Education",kind:"entries"},
  projects:{name:"Projects",kind:"entries"},
  skills:{name:"Skills",kind:"list"},
  certifications:{name:"Certifications",kind:"entries"},
  languages:{name:"Languages",kind:"list"},
  links:{name:"Links",kind:"list"},
  custom:{name:"Custom section",kind:"entries"}};
var uid=1;
function entry(heading,sub,dates,location,bullets){return {id:"e"+(uid++),heading:heading||"",sub:sub||"",dates:dates||"",location:location||"",bullets:bullets||""};}
function section(type,title){
  var s={id:"s"+(uid++),type:type,title:title||SECTION_TYPES[type].name,visible:true,text:"",items:"",entries:[]};
  if(SECTION_TYPES[type].kind==="entries")s.entries=[entry()];
  return s;
}
function demoResume(){
  uid=1;
  var exp=section("experience");exp.entries=[
    entry("Data Analyst","Example Analytics (fictional)","2023 — Present","Bengaluru","Built weekly sales dashboards used by 40+ stakeholders\nAutomated reporting, saving the team 6 hours a week\nCut dashboard load time by 35% by modelling summary tables"),
    entry("Junior Analyst","Sample Technologies (fictional)","2021 — 2023","Hyderabad","Cleaned and modelled operational data for monthly reviews\nWrote SQL checks that caught 120+ data errors before reporting")];
  var edu=section("education");edu.entries=[entry("B.Sc, Statistics","Example University","2021","","")];
  var sum=section("summary");sum.text="Data analyst with 4 years of experience turning raw data into dashboards and reports — SQL, spreadsheets and clear storytelling for business teams. (Fictional placeholder — replace with your own.)";
  var skills=section("skills");skills.items="SQL, Excel, Python, Tableau, Statistics, Communication";
  var proj=section("projects");proj.entries=[entry("Sales forecast notebook","Personal project","2024","","Built a forecast model that improved accuracy by 12% over the baseline")];
  return {basics:{name:"Asha Verma (fictional)",title:"Data Analyst",email:"asha@example.com",phone:"+91 90000 00000",location:"Bengaluru, India",link:""},
    sections:[sum,skills,exp,proj,edu],
    design:{template:"classic",colour:"#0e7a5f",font:"Georgia, serif",size:11,spacing:1.45,margin:36,divider:"line"}};
}
function blankResume(){
  uid=1;
  return {basics:{name:"",title:"",email:"",phone:"",location:"",link:""},
    sections:[section("summary"),section("skills"),section("experience"),section("education")],
    design:{template:"classic",colour:"#0e7a5f",font:"Georgia, serif",size:11,spacing:1.45,margin:36,divider:"line"}};
}
/* Import validation: build a clean, fully-shaped résumé from parsed
   JSON or throw a named reason. The studio state is only replaced
   after this succeeds, so a malformed file cannot break the editor. */
function validateResume(r){
  if(!r||typeof r!=="object"||Array.isArray(r))throw new Error("the file does not contain a résumé object");
  if(!r.basics||typeof r.basics!=="object"||Array.isArray(r.basics))throw new Error("the basics block is missing");
  if(!Array.isArray(r.sections))throw new Error("the sections list is missing");
  function str(v){return v==null?"":String(v);}
  var basics={};
  ["name","title","email","phone","location","link"].forEach(function(k){basics[k]=str(r.basics[k]);});
  var sections=r.sections.map(function(s,i){
    if(!s||typeof s!=="object"||Array.isArray(s))throw new Error("section "+(i+1)+" is not an object");
    if(!SECTION_TYPES[s.type])throw new Error("section "+(i+1)+" has an unknown type \""+str(s.type)+"\"");
    var entries=[];
    if(s.entries!=null&&!Array.isArray(s.entries))throw new Error("section \""+str(s.title||s.type)+"\" has a malformed entries list");
    (s.entries||[]).forEach(function(e,j){
      if(!e||typeof e!=="object"||Array.isArray(e))throw new Error("entry "+(j+1)+" in section \""+str(s.title||s.type)+"\" is not an object");
      entries.push({id:"e"+(uid++),heading:str(e.heading),sub:str(e.sub),dates:str(e.dates),
        location:str(e.location),bullets:Array.isArray(e.bullets)?e.bullets.map(str).join("\n"):str(e.bullets)});
    });
    return {id:"s"+(uid++),type:s.type,title:str(s.title)||SECTION_TYPES[s.type].name,
      visible:s.visible!==false,text:str(s.text),items:Array.isArray(s.items)?s.items.map(str).join(", "):str(s.items),
      entries:entries};
  });
  var design=Object.assign(blankResume().design,(r.design&&typeof r.design==="object"&&!Array.isArray(r.design))?r.design:{});
  if(!TEMPLATES[design.template])design.template="classic";
  design.size=Math.max(9,Math.min(14,parseFloat(design.size)||11));
  design.spacing=Math.max(1.1,Math.min(1.9,parseFloat(design.spacing)||1.45));
  design.margin=Math.max(16,Math.min(64,parseFloat(design.margin)||36));
  if(!/^#[0-9a-f]{6}$/i.test(String(design.colour||"")))design.colour="#0e7a5f";
  design.font=str(design.font)||"Georgia, serif";
  if(["line","thin","none"].indexOf(design.divider)<0)design.divider="line";
  return {basics:basics,sections:sections,design:design};
}
function bulletsOf(e){return String(e.bullets||"").split("\n").map(function(b){return b.trim();}).filter(Boolean);}
function visibleSections(r){return r.sections.filter(function(s){return s.visible;});}
function sectionHasContent(s){
  if(SECTION_TYPES[s.type].kind==="text")return !!s.text.trim();
  if(SECTION_TYPES[s.type].kind==="list")return !!s.items.trim();
  return s.entries.some(function(e){return (e.heading+e.sub+e.bullets).trim();});
}
var WEAK=["responsible for","worked on","helped","assisted","involved in","duties included","tasked with"];

/* ---- Resume suite: local JD matching, ATS rubric, tailoring,
   cover letter, bullet rewrites. Local by default; BYOK optional.
   Honesty: coverage vs this JD, never a guaranteed ATS score;
   missing skills are never inserted without user confirmation. */
var SKILL_TAXONOMY=[
["Snowflake"],["dbt","data build tool"],["SQL"],["Python"],["Airflow","apache airflow"],["Spark","apache spark","pyspark"],["Kafka","apache kafka"],["AWS","amazon web services"],["Azure"],["GCP","google cloud"],["S3"],["Glue","aws glue"],["Athena"],["Redshift"],["BigQuery"],["Databricks"],["Iceberg","apache iceberg"],["Delta Lake"],["Data Modelling","data modeling","dimensional modelling","dimensional modeling"],["ETL"],["ELT"],["Data Quality","dq"],["Soda","sodacl"],["CI/CD","ci cd","continuous integration"],["Docker"],["Kubernetes","k8s"],["Terraform"],["Git"],["JavaScript","js"],["TypeScript","ts"],["React"],["Node.js","nodejs","node"],["Java"],["Scala"],["Go","golang"],["Rust"],["C++"],["C#"],[".NET","dotnet"],["HTML"],["CSS"],["REST","rest api","restful"],["GraphQL"],["PostgreSQL","postgres"],["MySQL"],["MongoDB"],["Redis"],["Elasticsearch"],["Tableau"],["Power BI","powerbi"],["Excel"],["Looker"],["dbt Cloud"],["Fivetran"],["Informatica"],["Talend"],["Oracle"],["PL/SQL","pl sql"],["Unix"],["Linux"],["Bash"],["Machine Learning","ml"],["Deep Learning"],["NLP","natural language processing"],["LLM","large language model"],["GenAI","generative ai"],["Prompt Engineering"],["Statistics"],["A/B Testing","ab testing"],["Product Management"],["Agile"],["Scrum"],["Jira"],["Stakeholder Management"],["Communication"],["Leadership"],["Project Management"],["Salesforce"],["SAP"],["Accounting"],["GST"],["Tally"],["Figma"],["UI Design"],["UX Design"],["SEO","search engine optimization"],["Content Writing"],["Digital Marketing"],["Customer Support"],["Recruitment"],["Payroll"],["Nursing"],["Medical Coding"],["ICD-10","icd10"],["CPT"],["HIPAA"],["Quality Assurance","qa"],["Selenium"],["Cybersecurity"],["Networking"],["Windows"],["Active Directory"],["ServiceNow"],["Workday"],["HubSpot"],["Google Analytics"],["Meta Ads"],["Shopify"],["WordPress"],["PHP"],["Laravel"],["Django"],["Flask"],["FastAPI"],["Spring Boot"],["Angular"],["Vue","vuejs"],["Next.js","nextjs"],["Tailwind"],["Mongo"],["Cassandra"],["Hadoop"],["Hive"],["Presto","trino"],["dbt Core"],["Snowpark"],["Cortex","snowflake cortex"],["Streamlit"],["Pandas"],["NumPy"],["scikit-learn","sklearn"],["TensorFlow"],["PyTorch"],["Data Analysis"],["Data Engineering"],["Data Science"],["Business Analysis"],["Financial Modelling","financial modeling"],["Risk Management"],["Compliance"],["Supply Chain"],["Logistics"],["Procurement"],["Operations"],["Six Sigma"],["Lean"],["AutoCAD"],["SolidWorks"],["MATLAB"],["Embedded C"],["PLC"],["SCADA"],["Pharmacovigilance"],["Clinical Research"],["Teaching"],["Curriculum"],["Counselling","counseling"]];
function normText(t){return " "+String(t||"").toLowerCase().replace(/modelling/g,"modeling").replace(/counselling/g,"counseling").replace(/node\.js/g,"nodejs").replace(/next\.js/g,"nextjs").replace(/[^a-z0-9+#]+/g," ").replace(/\s+/g," ").trim()+" ";}
function skillPresent(norm,aliases){return aliases.some(function(a){return norm.indexOf(" "+normText(a).trim()+" ")>=0;});}
function jdTier(line,current){
  var l=line.toLowerCase();
  if(/nice to have|preferred|bonus|plus|desirable|good to have/.test(l))return "nice";
  if(/requirements|must have|required|essential|qualifications/.test(l)&&line.length<90)return "must";
  if(/\bmust\b|\brequired\b|at least/.test(l))return "must";
  return current;
}
function extractJdSkills(jd){
  var tier="neutral",found={},order=[];
  String(jd||"").split(/\n|;/).forEach(function(line){
    tier=jdTier(line,tier);
    if(/no .* experience (is )?needed|not required/i.test(line))return;
    var norm=normText(line);
    SKILL_TAXONOMY.forEach(function(entry){
      var label=entry[0];
      if(skillPresent(norm,entry)){
        var t=tier;
        if(!found[label]){found[label]={label:label,tier:t,mentions:0};order.push(label);}
        found[label].mentions++;
        var rank={must:3,neutral:2,nice:1};
        if(rank[t]>rank[found[label].tier])found[label].tier=t;
      }
    });
  });
  return order.map(function(k){var f=found[k];
    f.weight={must:3,neutral:1.5,nice:1}[f.tier]*(1+0.25*Math.min(f.mentions-1,3));return f;});
}
function resumeSectionsText(r){
  var exp="",skills="",all="";
  if(typeof r==="string"){all=r;exp=r;skills=r;}
  else visibleSections(r).filter(sectionHasContent).forEach(function(s){
    var txt=SECTION_TYPES[s.type].kind==="entries"?s.entries.map(function(e){return [e.heading,e.sub,e.bullets].join(" ");}).join(" "):(s.text||s.items||"");
    all+=" "+txt;
    if(s.type==="experience"||s.type==="projects")exp+=" "+txt;
    if(s.type==="skills"||s.type==="summary")skills+=" "+txt;
  });
  return {all:normText(all),exp:normText(exp),skills:normText(skills)};
}
function jdMatch(jd,r){
  var wanted=extractJdSkills(jd),txt=resumeSectionsText(r);
  var matched=[],weak=[],missing=[],num=0,den=0,mustNum=0,mustDen=0;
  wanted.forEach(function(w){
    var entry=SKILL_TAXONOMY.filter(function(e){return e[0]===w.label;})[0]||[w.label];
    var strength=skillPresent(txt.exp,entry)?1:(skillPresent(txt.skills,entry)||skillPresent(txt.all,entry)?0.5:0);
    var item={label:w.label,tier:w.tier,mentions:w.mentions,strength:strength};
    if(strength===1)matched.push(item);else if(strength===0.5)weak.push(item);else missing.push(item);
    num+=w.weight*strength;den+=w.weight;
    if(w.tier==="must"){mustNum+=w.weight*strength;mustDen+=w.weight;}
  });
  var rank={must:0,neutral:1,nice:2};
  missing.sort(function(a,b){return rank[a.tier]-rank[b.tier];});
  weak.sort(function(a,b){return rank[a.tier]-rank[b.tier];});
  return {score:den?Math.round(num/den*100):0,mustScore:mustDen?Math.round(mustNum/mustDen*100):null,
    total:wanted.length,hit:matched.length+weak.length,matched:matched,weak:weak,missing:missing,
    missingLabels:missing.map(function(x){return x.label;})};
}
function bulletRewrite(b){
  var out=String(b||"").trim(),notes=[];
  var weak=/^(responsible for|worked on|helped( with)?|assisted( with)?|involved in|duties included|tasked with)\s+/i;
  if(weak.test(out)){out=out.replace(weak,"");out=out.charAt(0).toUpperCase()+out.slice(1);notes.push("Removed weak opener — lead with the action and result.");}
  if(!/\d/.test(out)){out+=" [add: scale / % / time saved — only if true]";notes.push("No number yet — add a measure only if honestly true.");}
  if(out.length>240)notes.push("Very long bullet — split or trim.");
  return {text:out,notes:notes};
}
function tailorResume(r,jd){
  var m=jdMatch(jd,r),clone=JSON.parse(JSON.stringify(r)),changes=[];
  var wanted={};m.matched.concat(m.weak).forEach(function(x){wanted[x.label.toLowerCase()]=1;});
  clone.sections.forEach(function(s){
    if(s.type==="skills"&&s.items){
      var items=s.items.split(",").map(function(x){return x.trim();}).filter(Boolean);
      var sorted=items.slice().sort(function(a,b){return (wanted[b.toLowerCase()]?1:0)-(wanted[a.toLowerCase()]?1:0);});
      if(sorted.join(",")!==items.join(",")){s.items=sorted.join(", ");changes.push("Skills reordered: JD-matched skills first.");}
    }
    (s.entries||[]).forEach(function(e){
      var bs=bulletsOf(e);if(bs.length<2)return;
      var scored=bs.map(function(b,i){var n=normText(b),hit=0;
        m.matched.concat(m.weak).forEach(function(x){if(n.indexOf(" "+normText(x.label).trim()+" ")>=0)hit++;});
        return {b:b,i:i,hit:hit};});
      var sorted=scored.slice().sort(function(a,b){return b.hit-a.hit||a.i-b.i;}).map(function(x){return x.b;});
      if(sorted.join("\n")!==bs.join("\n")){e.bullets=sorted.join("\n");changes.push("Bullets reordered in "+(e.heading||s.title)+": JD-relevant first.");}
    });
  });
  if(m.missing.length)changes.push("Missing JD skills NOT added: "+m.missingLabels.join(", ")+" — add only if true, with evidence.");
  return {resume:clone,match:m,changes:changes};
}
function coverLetterFrom(r,jd,company,role){
  var m=jd?jdMatch(jd,r):null,b=r.basics;
  var bullets=[];
  visibleSections(r).forEach(function(s){(s.entries||[]).forEach(function(e){bulletsOf(e).forEach(function(x){bullets.push(x);});});});
  var ranked=bullets.slice().sort(function(a,b2){
    function hits(x){if(!m)return /\d/.test(x)?1:0;var n=normText(x),h=0;
      m.matched.concat(m.weak).forEach(function(s){if(n.indexOf(" "+normText(s.label).trim()+" ")>=0)h++;});return h+(/\d/.test(x)?0.5:0);}
    return hits(b2)-hits(a);}).slice(0,3);
  var skills=m?m.matched.concat(m.weak).slice(0,5).map(function(x){return x.label;}).join(", "):"";
  return [b.name||"Your Name",new Date().toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"}),"",
    "Dear Hiring Manager,","",
    "I am applying for the "+(role||b.title||"role")+(company?" role at "+company:"")+"."+(skills?" My experience most relevant to this posting includes "+skills+".":"")+" The work I am proudest of is specific:","",
    ranked.map(function(x){return "• "+x;}).join("\n"),"",
    "I would welcome the chance to talk about how that experience maps to what your team is building. Thank you for your time and consideration.","","Sincerely,",b.name||"Your Name"].join("\n");
}
function atsCategories(r,jd){
  var rev=review(r,jd),t=TEMPLATES[r.design.template]||{};
  var parse=t.ats==="B"?20:25;
  return [{label:"Parseability & formatting",score:parse,max:25},
    {label:"Completeness",score:Math.round(rev.score*0.4),max:40},
    {label:"Impact (quantified bullets)",score:rev.bullets?Math.round(rev.quantified/rev.bullets*15):0,max:15},
    {label:"Keyword coverage vs JD",score:rev.keywords?Math.round(rev.keywords.score*0.2):0,max:20}];
}
function review(r,jdText){
  var issues=[],score=0,max=0;
  function check(ok,points,label,fix){max+=points;if(ok)score+=points;else issues.push({label:label,fix:fix});}
  var b=r.basics;
  check(!!b.name.trim(),10,"Name present","Add your full name at the top.");
  check(!!b.title.trim(),6,"Target title present","Add the role title you are applying for.");
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim()),10,"Email looks valid","Add a valid email address — ATS and recruiters both need it.");
  check(b.phone.replace(/\D/g,"").length>=7,8,"Phone number present","Add a phone number with country code.");
  check(!!b.location.trim(),4,"Location present","Add city and country.");
  var vis=visibleSections(r).filter(sectionHasContent);
  check(vis.some(function(s){return s.type==="experience";}),14,"Experience section with content","Add at least one role with bullets.");
  check(vis.some(function(s){return s.type==="skills";}),10,"Skills section with content","List your key skills, comma-separated.");
  check(vis.some(function(s){return s.type==="education";}),8,"Education section with content","Add your highest qualification.");
  check(vis.some(function(s){return s.type==="summary";}),6,"Summary present","A 1–2 line summary helps a human reader; keep it specific.");
  var allBullets=[];
  vis.forEach(function(s){s.entries.forEach(function(e){bulletsOf(e).forEach(function(x){allBullets.push(x);});});});
  check(allBullets.length>=3,8,"At least 3 achievement bullets","Add bullets under your roles — what you did and what changed.");
  var quantified=allBullets.filter(function(x){return /\d/.test(x);}).length;
  check(allBullets.length>0&&quantified/allBullets.length>=0.5,8,"Half or more bullets carry a number",
    "Only "+quantified+" of "+allBullets.length+" bullets mention a number. Add scale, time saved, % change, team size…");
  var lint=[];
  allBullets.forEach(function(x,i){
    if(!/\d/.test(x))lint.push("Bullet "+(i+1)+" has no number: “"+x.slice(0,70)+"” — add a measure if you honestly can.");
    if(x.length>240)lint.push("Bullet "+(i+1)+" is very long ("+x.length+" characters) — split or trim it.");
    var low=x.toLowerCase();
    WEAK.forEach(function(w){if(low.indexOf(w)===0)lint.push("Bullet "+(i+1)+" starts with “"+w+"” — lead with a strong verb and the result instead.");});
    if(/\b(I|my|me)\b/.test(x))lint.push("Bullet "+(i+1)+" uses first person — résumés usually drop “I/my”.");
  });
  var ats=[
    {ok:true,label:"Single-column text order in PDF/DOCX/text exports (sidebar template is visual only — exports stay linear for ATS)"},
    {ok:vis.every(function(s){return /^(summary|experience|education|projects|skills|certifications|languages|links)$/i.test(s.title.trim())||s.type==="custom";}),
     label:"Standard section headings (Summary, Experience, Skills, Education…)"},
    {ok:!!b.email.trim()&&!!b.phone.trim(),label:"Contact details in the body, not only in a header/footer"},
    {ok:true,label:"No tables or text boxes in the exported text"}];
  var keywords=null;
  if(jdText&&jdText.trim())keywords=jdMatch(jdText,r);
  return {score:max?Math.round(score/max*100):0,issues:issues,lint:lint,ats:ats,keywords:keywords,
    bullets:allBullets.length,quantified:quantified};
}
function resumeText(r){
  var b=r.basics,out=[b.name||"Your Name"];
  if(b.title)out.push(b.title);
  out.push([b.email,b.phone,b.location,b.link].filter(Boolean).join(" | "));
  visibleSections(r).filter(sectionHasContent).forEach(function(s){
    out.push("",s.title.toUpperCase());
    if(SECTION_TYPES[s.type].kind==="text")out.push(s.text.trim());
    else if(SECTION_TYPES[s.type].kind==="list")out.push(s.items.trim());
    else s.entries.forEach(function(e){
      if(!(e.heading+e.sub).trim()&&!bulletsOf(e).length)return;
      out.push([e.heading,e.sub].filter(Boolean).join(" — ")+([e.dates,e.location].filter(Boolean).length?" ("+[e.dates,e.location].filter(Boolean).join(", ")+")":""));
      bulletsOf(e).forEach(function(x){out.push("  • "+x);});
    });
  });
  return out.join("\n");
}
function sectionHTML(r,s,d){
  var head="<h2 style='font-size:"+(d.size+2.5)+"px;letter-spacing:.06em;text-transform:uppercase;color:"+d.colour+";margin:"+(d.template==="compact"?10:16)+"px 0 6px;"
    +(d.divider==="line"?"border-bottom:2px solid "+d.colour+";padding-bottom:3px;":d.divider==="thin"?"border-bottom:1px solid #bbb;padding-bottom:3px;":"")+"'>"+esc(s.title)+"</h2>";
  var body="";
  if(SECTION_TYPES[s.type].kind==="text")body="<p style='margin:0'>"+esc(s.text)+"</p>";
  else if(SECTION_TYPES[s.type].kind==="list")
    body="<p style='margin:0'>"+s.items.split(",").map(function(x){return esc(x.trim());}).filter(Boolean).join(" · ")+"</p>";
  else body=s.entries.filter(function(e){return (e.heading+e.sub+e.bullets).trim();}).map(function(e){
    return "<div style='margin-bottom:"+(d.template==="compact"?6:10)+"px'>"
      +"<div style='display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap'><strong>"+esc(e.heading)+"</strong>"
      +"<span style='color:#555'>"+esc([e.dates,e.location].filter(Boolean).join(" · "))+"</span></div>"
      +(e.sub?"<div style='font-style:italic;color:#444'>"+esc(e.sub)+"</div>":"")
      +(bulletsOf(e).length?"<ul style='margin:4px 0 0;padding-left:18px'>"+bulletsOf(e).map(function(x){return "<li>"+esc(x)+"</li>";}).join("")+"</ul>":"")
      +"</div>";
  }).join("");
  return head+body;
}
function resumeHTML(r){
  var d=r.design,b=r.basics,t=TEMPLATES[d.template]||TEMPLATES.classic;
  var contact=[b.email,b.phone,b.location,b.link].filter(Boolean).map(esc).join(" · ");
  var secs=visibleSections(r).filter(sectionHasContent);
  var base="background:#fff;color:#1c1c1c;width:794px;min-width:680px;margin:0 auto;font-family:"+d.font+";font-size:"+d.size+"px;line-height:"+d.spacing+";box-shadow:0 2px 14px rgba(0,0,0,.18);box-sizing:border-box";
  if(t.sidebar){
    var side=secs.filter(function(s){return ["skills","languages","links","certifications"].indexOf(s.type)>=0;});
    var main=secs.filter(function(s){return side.indexOf(s)<0;});
    return "<div style='"+base+";display:flex;min-height:1000px'>"
      +"<div style='background:"+d.colour+";color:#fff;width:250px;flex:0 0 250px;padding:"+d.margin+"px 20px'>"
      +"<div style='font-size:24px;font-weight:700;line-height:1.2'>"+esc(b.name||"Your Name")+"</div>"
      +(b.title?"<div style='margin:6px 0 14px;opacity:.9'>"+esc(b.title)+"</div>":"")
      +"<div style='font-size:"+(d.size-1)+"px;line-height:1.7;word-break:break-word'>"+[b.email,b.phone,b.location,b.link].filter(Boolean).map(esc).join("<br>")+"</div>"
      +side.map(function(s){
          var dd=Object.assign({},d,{colour:"#ffffff"});
          return "<div style='margin-top:18px'>"+sectionHTML(r,s,dd).replace(/color:#555/g,"color:#eee").replace(/color:#444/g,"color:#eee")+"</div>";}).join("")
      +"</div><div style='flex:1;padding:"+d.margin+"px'>"
      +main.map(function(s){return sectionHTML(r,s,d);}).join("")+"</div></div>";
  }
  if(t.band){
    var header="<div style='background:"+d.colour+";color:#fff;padding:22px "+d.margin+"px'>"
      +"<div style='font-size:30px;font-weight:700'>"+esc(b.name||"Your Name")+"</div>"
      +(b.title?"<div style='font-size:"+(d.size+2)+"px'>"+esc(b.title)+"</div>":"")
      +"<div style='font-size:"+(d.size-1)+"px;margin-top:6px'>"+contact+"</div></div>";
    return "<div style='"+base+"'>"+header+"<div style='padding:10px "+d.margin+"px "+d.margin+"px'>"
      +secs.map(function(s){return sectionHTML(r,s,d);}).join("")+"</div></div>";
  }
  var align=(TEMPLATES[d.template]&&TEMPLATES[d.template].align)||"center";
  var head2="<div style='text-align:"+align+"'>"
    +"<div style='font-size:"+(d.template==="minimal"?26:28)+"px;font-weight:700;color:"+(d.template==="minimal"?"#1c1c1c":d.colour)+"'>"+esc(b.name||"Your Name")+"</div>"
    +(b.title?"<div style='font-size:"+(d.size+2)+"px;margin:2px 0'>"+esc(b.title)+"</div>":"")
    +"<div style='font-size:"+(d.size-1)+"px;color:#555'>"+contact+"</div></div>";
  return "<div style='"+base+";padding:"+d.margin+"px'>"+head2
    +secs.map(function(s){return sectionHTML(r,s,d);}).join("")+"</div>";
}
function latexEscape(s){return String(s||"").replace(/\\/g,"\u0001").replace(/([&%$#_{}])/g,"\\$1").replace(/~/g,"\\textasciitilde{}").replace(/\^/g,"\\textasciicircum{}").replace(/\u0001/g,"\\textbackslash{}");}
function resumeLatex(r){
  var b=r.basics,out=["\\documentclass[11pt,a4paper]{article}",
    "\\usepackage[margin=1.8cm]{geometry}","\\usepackage{enumitem}","\\usepackage{hyperref}",
    "\\setlength{\\parindent}{0pt}","\\begin{document}",
    "{\\LARGE\\bfseries "+latexEscape(b.name||"Your Name")+"}\\\\[2pt]"];
  if(b.title)out.push(latexEscape(b.title)+"\\\\");
  out.push(latexEscape([b.email,b.phone,b.location,b.link].filter(Boolean).join(" | "))+"\\\\[6pt]");
  visibleSections(r).filter(sectionHasContent).forEach(function(s){
    out.push("\\section*{"+latexEscape(s.title)+"}");
    if(SECTION_TYPES[s.type].kind==="text")out.push(latexEscape(s.text));
    else if(SECTION_TYPES[s.type].kind==="list")out.push(latexEscape(s.items));
    else s.entries.forEach(function(e){
      if(!(e.heading+e.sub).trim()&&!bulletsOf(e).length)return;
      out.push("\\textbf{"+latexEscape(e.heading)+"}"+" --- "+latexEscape(e.sub)
        +([e.dates,e.location].filter(Boolean).length?" \\hfill "+latexEscape([e.dates,e.location].filter(Boolean).join(", ")):"")+"\\\\");
      if(bulletsOf(e).length){out.push("\\begin{itemize}[leftmargin=*,itemsep=1pt]");
        bulletsOf(e).forEach(function(x){out.push("\\item "+latexEscape(x));});
        out.push("\\end{itemize}");}
    });
  });
  out.push("\\end{document}");
  return out.join("\n");
}
/* TXT/DOCX/PDF import: heuristic parse of extracted lines. First
   header lines give name/title/contact; known headings start
   sections; bullet lines become entry bullets; wrapped lines are
   rejoined. parseResumeLines accepts plain strings (TXT/DOCX) or
   line objects {text,size} (PDF reconstruction) and returns the
   validated résumé plus an honest partial-parse report: sections
   detected / not detected, lines left unassigned, and warnings.
   Structure is guessed — review every field after import. */
var RESUME_HEADINGS={summary:"summary",profile:"summary",objective:"summary",
  "professional summary":"summary","professional profile":"summary",
  "career objective":"summary","about me":"summary",about:"summary",overview:"summary",
  experience:"experience","work experience":"experience",
  "professional experience":"experience","employment history":"experience",
  "work history":"experience","career history":"experience",employment:"experience",
  education:"education","academic background":"education",
  "academic qualifications":"education","educational background":"education",
  skills:"skills","technical skills":"skills","core skills":"skills",
  "key skills":"skills",competencies:"skills","core competencies":"skills",
  "technical proficiencies":"skills",technologies:"skills","tech stack":"skills",
  projects:"projects","personal projects":"projects","selected projects":"projects",
  "side projects":"projects","portfolio projects":"projects",
  certifications:"certifications",certificates:"certifications",
  "professional certifications":"certifications",credentials:"certifications",
  licences:"certifications",licenses:"certifications",
  languages:"languages","language skills":"languages",
  links:"links",profiles:"links","online profiles":"links",
  contact:"contact","contact details":"contact","contact information":"contact",
  "personal details":"contact"};
var RESUME_CUSTOM_HEADINGS={awards:1,honours:1,honors:1,achievements:1,
  publications:1,volunteering:1,"volunteer experience":1,interests:1,hobbies:1,
  references:1,activities:1,memberships:1,patents:1,talks:1,presentations:1,
  courses:1,training:1,workshops:1,"research interests":1,"extracurricular activities":1};
var RESUME_ROLE_WORDS=/\b(analyst|engineer|developer|manager|designer|consultant|specialist|lead|architect|scientist|executive|officer|intern|teacher|nurse|writer|marketer|accountant|administrator|coordinator|director|product|software|business|marketing|sales|operations|support|quality|research|student|graduate|data|chief|head of)\b/i;
function cleanResumeLine(s){
  return String(s==null?"":s).replace(/[\u200B\uFEFF]/g,"")
    .replace(/[\t\u00A0]+/g," ").replace(/\s+/g," ").trim();
}
function headingKeyOf(s){
  return cleanResumeLine(s).toLowerCase()
    .replace(/^\d+[.)]\s*/,"").replace(/^[^a-z]+/,"")
    .replace(/[:\-—–|•·]+$/,"").trim();
}
function titleCaseHeading(s){
  return cleanResumeLine(s).replace(/[:\-—–|•·]+$/,"").trim()
    .toLowerCase().replace(/(^|\s)([a-z])/g,function(m,p,c){return p+c.toUpperCase();});
}
/* A heading is a known section name (optionally "Skills: SQL, …"
   with inline content), a known custom-section name, a short
   ALL-CAPS line, or a short line set clearly larger than body text.
   Entry headings in capitals can therefore be misread as custom
   sections — the import report names what was detected so the
   mistake is visible and fixable in the editor. */
function resumeHeadingInfo(text,size,medianSize){
  var line=cleanResumeLine(text);
  if(!line||line.length>90)return null;
  var colon=line.indexOf(":");
  if(colon>0&&colon<42){
    var preKey=headingKeyOf(line.slice(0,colon));
    if(RESUME_HEADINGS[preKey]||RESUME_CUSTOM_HEADINGS[preKey])
      return {type:RESUME_HEADINGS[preKey]||"custom",
        title:RESUME_HEADINGS[preKey]?null:titleCaseHeading(line.slice(0,colon)),
        rest:line.slice(colon+1).trim()};
  }
  if(line.length>48)return null;
  var key=headingKeyOf(line);
  if(RESUME_HEADINGS[key])
    return {type:RESUME_HEADINGS[key],title:null,rest:""};
  if(RESUME_CUSTOM_HEADINGS[key])
    return {type:"custom",title:titleCaseHeading(line),rest:""};
  var words=line.split(/\s+/);
  var letters=line.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g,"");
  var isCaps=letters.length>=3&&letters===letters.toUpperCase()
    &&words.length>=2&&words.length<=5&&!/[.!?,;]$/.test(line)&&!/\d/.test(line);
  var isBig=size&&medianSize&&size>=medianSize+1.6&&words.length<=5
    &&!/[.!?,;]$/.test(line)&&!/\d{4}/.test(line)&&line.indexOf("@")<0;
  if(isCaps||isBig)return {type:"custom",title:titleCaseHeading(line),rest:"",generic:true};
  return null;
}
var MONTH_YEAR="(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?\\s+(?:19|20)\\d{2}";
var DATE_TOKEN="(?:(?:"+MONTH_YEAR+")|(?:\\d{1,2}\\/(?:19|20)\\d{2})|(?:(?:19|20)\\d{2}))";
var DATE_RANGE_RE=new RegExp("\\b"+DATE_TOKEN+"\\s*(?:[-–—]|\\bto\\b)\\s*(?:(?:"+DATE_TOKEN+")|present|current|now|ongoing)\\b","i");
var DATE_SINGLE_RE=new RegExp("\\b(?:"+MONTH_YEAR+"|\\d{1,2}\\/(?:19|20)\\d{2})\\b","i");
/* Pull a date range (or a trailing year) out of an entry-heading
   line, returning the remaining text. A bare year only counts at
   the end of the line or in brackets, so "Class of 2021 reunion
   project" keeps its words. */
function extractResumeDates(line){
  var m=line.match(DATE_RANGE_RE)||line.match(DATE_SINGLE_RE);
  if(!m){
    var ym=line.match(/[\[(]\s*((?:19|20)\d{2})\s*[\])]\s*$/)||line.match(/(?:^|[\s,;|—–-])((?:19|20)\d{2})\s*$/);
    if(ym)m={0:ym[1],index:line.lastIndexOf(ym[1])};
  }
  if(!m)return {dates:"",rest:line};
  var rest=(line.slice(0,m.index)+" "+line.slice(m.index+m[0].length))
    .replace(/\(\s*\)/g,"").replace(/\s+/g," ")
    .replace(/^[\s,;|•·—–-]+|[\s,;|•·—–-]+$/g,"").trim();
  return {dates:m[0].replace(/\s+/g," ").trim(),rest:rest};
}
function isDateOnlyLine(line){
  var d=extractResumeDates(line);
  return !!d.dates&&d.rest.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g,"").length<=2;
}
function splitResumeSegments(line){
  return line.split(/\s*[|•·]\s*|\s+[—–]\s+/).map(function(s){return s.trim();}).filter(Boolean);
}
function isLocationLike(s){
  s=cleanResumeLine(s);
  if(!s||s.length>42||RESUME_ROLE_WORDS.test(s)||/\d|@/.test(s))return false;
  if(s.indexOf(",")>=0)
    return /^[A-Za-zÀ-ÖØ-öø-ÿ.'-]+(?: [A-Za-zÀ-ÖØ-öø-ÿ.'-]+)*,\s*[A-Za-zÀ-ÖØ-öø-ÿ.'-]+(?: [A-Za-zÀ-ÖØ-öø-ÿ.'-]+)*$/.test(s)
      &&s.split(/\s+/).length<=5;
  return false;
}
/* Lift email / phone / link out of a line; return what is left.
   Phone candidates need 10-15 digits and must not be a year range,
   so "2021 - 2023" is never taken as a phone number. */
function extractContactBits(line,basics){
  var rest=" "+line+" ";
  var em=rest.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  if(em){if(!basics.email)basics.email=em[0];rest=rest.replace(em[0]," ");}
  var lk=rest.match(/(https?:\/\/[^\s|•·]+|www\.[^\s|•·]+|(?:linkedin|github)\.com\/[^\s|•·]+)/i);
  if(lk){if(!basics.link)basics.link=lk[0].replace(/[.,;]+$/,"");rest=rest.replace(lk[0]," ");}
  var phones=rest.match(/\+?\d[\d\s().-]{7,}\d/g)||[];
  for(var i=0;i<phones.length;i++){
    var cand=phones[i].trim(),digits=cand.replace(/\D/g,"");
    if(digits.length<10||digits.length>15)continue;
    if(/\b(?:19|20)\d{2}\s*[-–—]\s*(?:19|20)\d{2}\b/.test(cand))continue;
    if(!basics.phone)basics.phone=cand.replace(/\s+/g," ");
    rest=rest.replace(phones[i]," ");
    break;
  }
  return cleanResumeLine(rest.replace(/\s*[|•·]\s*/g," | "))
    .replace(/^\|\s*|\s*\|$/g,"").trim();
}
function parseEntryHeading(line,type){
  var d=extractResumeDates(line);
  var text=d.rest||line;
  var segs=splitResumeSegments(text);
  var heading=segs[0]||"",sub=segs[1]||"",location="";
  for(var i=2;i<segs.length;i++){
    if(!location&&(isLocationLike(segs[i])
        ||(segs[i].split(/\s+/).length<=3&&!/\d/.test(segs[i])
          &&!RESUME_ROLE_WORDS.test(segs[i])
          &&/^[A-ZÀ-ÖØ-Þ]/.test(segs[i]))))location=segs[i];
    else sub=(sub?sub+" — ":"")+segs[i];
  }
  if(!sub&&type!=="education"&&type!=="certifications"){
    var comma=heading.indexOf(", ");
    if(comma>2&&heading.length-comma>4){
      var after=heading.slice(comma+2);
      if(isLocationLike(after)&&heading.slice(0,comma).split(/\s+/).length>=2){
        location=after;heading=heading.slice(0,comma);
      }else if(after.split(/\s+/).length>=2&&!/\d/.test(after)){
        sub=after;heading=heading.slice(0,comma);
      }
    }
  }
  if(sub&&!location){
    var sc=sub.lastIndexOf(", ");
    if(sc>2&&isLocationLike(sub.slice(sc+2))){
      location=sub.slice(sc+2);sub=sub.slice(0,sc);
    }
  }
  return entry(heading.slice(0,140),sub.slice(0,140),d.dates,location,"");
}
function parseResumeLines(input,opts){
  opts=opts||{};
  var rawLines=(input||[]).map(function(l){
    if(l&&typeof l==="object")return {text:cleanResumeLine(l.text!=null?l.text:l.str),size:+l.size||0};
    return {text:cleanResumeLine(l),size:0};
  }).filter(function(l){return !!l.text;});
  if(!rawLines.length)throw new Error("No résumé text could be read from that file.");
  var sizes=rawLines.map(function(l){return l.size;}).filter(Boolean).sort(function(a,b){return a-b;});
  var medianSize=sizes.length?sizes[Math.floor(sizes.length/2)]:0;
  var r=blankResume();r.sections=[];
  var warnings=[],unassigned=[],assigned=0;
  var byKey={},detectedOrder=[],emptyHeadings=[];
  var current=null,currentEntry=null,inContact=false,contactSeen=false;
  function getSection(type,title){
    var key=type==="custom"?"custom:"+(title||"").toLowerCase():type;
    if(byKey[key]){
      if(detectedOrder.indexOf(byKey[key])>=0&&current!==byKey[key])
        warnings.push("The “"+byKey[key].title+"” heading appeared more than once; its content was merged into one section.");
      return byKey[key];
    }
    var s=section(type,title||undefined);
    s.entries=[]; /* section() seeds an editor entry; imports fill their own */
    byKey[key]=s;r.sections.push(s);detectedOrder.push(s);
    return s;
  }
  function addBullet(text){
    if(!currentEntry){currentEntry=entry("","","","","");current.entries.push(currentEntry);}
    currentEntry.bullets=(currentEntry.bullets?currentEntry.bullets+"\n":"")+text;
  }
  function appendToLastBullet(text){
    if(!currentEntry||!currentEntry.bullets){addBullet(text);return;}
    var parts=currentEntry.bullets.split("\n");
    var last=parts[parts.length-1];
    parts[parts.length-1]=/-$/.test(last)&&/^[a-zà-öø-ÿ]/.test(text)
      ?last.slice(0,-1)+text:last+" "+text;
    currentEntry.bullets=parts.join("\n");
  }
  function addListItems(text){
    var items=text.split(/\s*[,;•·|]\s*/).map(function(s){
      return s.replace(/^[•\-*▪◦]\s*/,"").trim();}).filter(Boolean);
    var have={};
    current.items.split(",").forEach(function(s){have[s.trim().toLowerCase()]=1;});
    items.forEach(function(it){
      if(!have[it.toLowerCase()]){
        current.items=(current.items?current.items+", ":"")+it;
        have[it.toLowerCase()]=1;
      }
    });
  }
  function addTextLine(text){
    if(!current.text){current.text=text;return;}
    current.text=/-$/.test(current.text)&&/^[a-zà-öø-ÿ]/.test(text)
      ?current.text.slice(0,-1)+text:current.text+" "+text;
  }
  var DEGREE_RE=/\b(bachelor|master|ph\.?d|mba|diploma|b\.?\s?tech|m\.?\s?tech|b\.?\s?sc|m\.?\s?sc|b\.?\s?e\.?|m\.?\s?e\.?|b\.?\s?a\.?|m\.?\s?a\.?|degree)\b/i;
  var DETAIL_RE=/\b(gpa|cgpa|grade|percentage|coursework|thesis|honou?rs|distinction|tech stack|technologies|tools used)\b/i;
  function addEntryLine(line,nextLine){
    var bulletM=line.match(/^[•\-*▪◦–]\s+(.*)$/);
    if(bulletM){addBullet(bulletM[1].trim());return;}
    if(isDateOnlyLine(line)&&currentEntry&&!currentEntry.dates){
      var dd=extractResumeDates(line);
      currentEntry.dates=dd.dates;
      if(dd.rest&&!currentEntry.location&&isLocationLike(dd.rest))currentEntry.location=dd.rest;
      return;
    }
    if(!currentEntry){
      currentEntry=parseEntryHeading(line,current.type);
      current.entries.push(currentEntry);return;
    }
    var hasBullets=!!currentEntry.bullets;
    var startsLower=/^[a-zà-öø-ÿ]/.test(line);
    var longSentence=line.length>90&&/[.!?]$/.test(line);
    if(startsLower||(hasBullets&&longSentence&&!DATE_RANGE_RE.test(line))){
      if(hasBullets)appendToLastBullet(line);
      else if(currentEntry.sub)addBullet(line);
      else currentEntry.heading=(currentEntry.heading+" "+line).slice(0,160);
      return;
    }
    var hasDate=!!extractResumeDates(line).dates;
    if(hasBullets){
      var nextIsBulletOrDate=!!nextLine&&(/^[•\-*▪◦–]\s+/.test(nextLine)||isDateOnlyLine(nextLine));
      var headingLike=line.length<=80&&!/[.!?]$/.test(line)
        &&(hasDate||splitResumeSegments(line).length>1||nextIsBulletOrDate
          ||line===line.toUpperCase()&&/[A-Z]/.test(line));
      if(headingLike){
        currentEntry=parseEntryHeading(line,current.type);
        current.entries.push(currentEntry);
      }else appendToLastBullet(line);
      return;
    }
    /* Current entry has a heading but no bullets yet. */
    if(DETAIL_RE.test(line)){addBullet(line);return;}
    if(!currentEntry.sub&&line.length<=90&&!longSentence){
      var segs=splitResumeSegments(line);
      currentEntry.sub=segs[0];
      for(var i=1;i<segs.length;i++){
        if(!currentEntry.location&&isLocationLike(segs[i]))currentEntry.location=segs[i];
        else currentEntry.sub+=" — "+segs[i];
      }
      var sc=currentEntry.sub.lastIndexOf(", ");
      if(sc>2&&!currentEntry.location&&isLocationLike(currentEntry.sub.slice(sc+2))){
        currentEntry.location=currentEntry.sub.slice(sc+2);
        currentEntry.sub=currentEntry.sub.slice(0,sc);
      }
      var sd=extractResumeDates(currentEntry.sub);
      if(sd.dates&&!currentEntry.dates){currentEntry.dates=sd.dates;currentEntry.sub=sd.rest;}
      return;
    }
    if(!currentEntry.location&&isLocationLike(line)){currentEntry.location=line;return;}
    if((current.type==="certifications"||current.type==="custom")
        ||(current.type==="education"&&DEGREE_RE.test(line))
        ||hasDate){
      currentEntry=parseEntryHeading(line,current.type);
      current.entries.push(currentEntry);return;
    }
    addBullet(line);
  }
  function addSectionLine(line,nextLine){
    var kind=SECTION_TYPES[current.type].kind;
    if(kind==="text")addTextLine(line.replace(/^[•\-*▪◦–]\s+/,""));
    else if(kind==="list")addListItems(line);
    else addEntryLine(line,nextLine);
  }
  function headerFragment(frag){
    frag=cleanResumeLine(frag);
    if(!frag)return true;
    if(/^(résumé|resume|curriculum vitae|cv)$/i.test(frag)){
      warnings.push("A document-title line (“"+frag+"”) was skipped, not used as the name.");
      return false;
    }
    var longSentence=frag.length>75||frag.split(/\s+/).length>11;
    if(!r.basics.name&&!longSentence&&frag.length<=70&&frag.split(/\s+/).length<=7
        &&!isLocationLike(frag)&&!/[.!?]$/.test(frag)){
      r.basics.name=frag;return true;
    }
    if(longSentence){
      current=getSection("summary");inContact=false;currentEntry=null;
      warnings.push("Text before the first heading read like a summary, so it was placed in Summary — check that is right.");
      addTextLine(frag);return true;
    }
    var fragWords=frag.split(/\s+/);
    var capRatio=fragWords.filter(function(w){
      return /^[A-ZÀ-ÖØ-Þ]/.test(w)||/^(of|and|for|the|&)$/i.test(w);
    }).length/Math.max(1,fragWords.length);
    var titleLike=frag.length<=80&&fragWords.length<=8&&!/[.!?]$/.test(frag)
      &&(fragWords.length<3||capRatio>=0.5);
    if(!r.basics.title&&!isLocationLike(frag)&&titleLike){
      r.basics.title=frag;return true;
    }
    if(!r.basics.location&&isLocationLike(frag)){r.basics.location=frag;return true;}
    if(!r.basics.title&&titleLike){r.basics.title=frag;return true;}
    if(!r.basics.location&&frag.split(/\s+/).length<=4&&!RESUME_ROLE_WORDS.test(frag)){
      r.basics.location=frag;return true;
    }
    return false;
  }
  rawLines.forEach(function(l,idx){
    var line=l.text;
    var nextLine=idx+1<rawLines.length?rawLines[idx+1].text:"";
    var head=resumeHeadingInfo(line,l.size,medianSize);
    if(head&&head.generic&&!current&&!inContact&&!detectedOrder.length)head=null;
    if(head&&head.generic&&current&&SECTION_TYPES[current.type].kind==="list")head=null;
    if(head){
      assigned++;
      if(head.type==="contact"){
        current=null;currentEntry=null;inContact=true;contactSeen=true;
      }else{
        current=getSection(head.type,head.title);currentEntry=null;inContact=false;
      }
      if(head.rest){
        if(inContact){
          var restC=extractContactBits(head.rest,r.basics);
          if(restC&&!headerFragment(restC))unassigned.push(restC);
        }else addSectionLine(head.rest,nextLine);
      }
      return;
    }
    if(inContact){
      var rest1=extractContactBits(line,r.basics);
      if(!rest1){assigned++;return;}
      var okC=splitResumeSegments(rest1).every(function(f){return headerFragment(f);});
      if(okC)assigned++;else unassigned.push(line);
      return;
    }
    if(!current){
      var rest2=extractContactBits(line,r.basics);
      if(!rest2){assigned++;return;}
      var frags=splitResumeSegments(rest2);
      var allOk=true;
      frags.forEach(function(f){if(!headerFragment(f))allOk=false;});
      if(allOk)assigned++;else unassigned.push(line);
      return;
    }
    assigned++;
    addSectionLine(line,nextLine);
  });
  /* Contact details can also sit inside a section (sidebar layouts);
     lift any still missing from the whole text, as TXT import did. */
  if(!r.basics.email||!r.basics.phone||!r.basics.link){
    var probe=Object.assign({},r.basics);
    rawLines.forEach(function(l){extractContactBits(l.text,probe);});
    if(!r.basics.email)r.basics.email=probe.email;
    if(!r.basics.phone)r.basics.phone=probe.phone;
    if(!r.basics.link)r.basics.link=probe.link;
  }
  r.sections=r.sections.filter(function(s){
    if(sectionHasContent(s))return true;
    emptyHeadings.push(s.title);return false;
  });
  if(emptyHeadings.length)
    warnings.push("Heading(s) with no content under them were left out: "+emptyHeadings.join(", ")+".");
  if(!r.basics.name&&!r.sections.length)
    throw new Error("No résumé text could be read from that file.");
  if(!r.sections.length)r.sections=[section("summary")];
  if(!r.basics.name)warnings.push("No name was detected in the header — add it in Your details.");
  if(!r.basics.email)warnings.push("No email address was detected.");
  if(!r.basics.phone)warnings.push("No phone number was detected.");
  if(opts.columns&&opts.columns>1)
    warnings.push("A two-column layout was detected; the left column was read first, then the right. Section order in the editor follows that reading order — reorder sections if you prefer.");
  if(opts.truncatedPages)
    warnings.push("Only the first "+opts.truncatedPages+" pages were read; the rest of the PDF was not imported.");
  var detected=r.sections.filter(sectionHasContent).map(function(s){
    var kind=SECTION_TYPES[s.type].kind;
    return {type:s.type,title:s.title,
      count:kind==="entries"?s.entries.filter(function(e){
          return (e.heading+e.sub+e.bullets).trim();}).length
        :kind==="list"?s.items.split(",").filter(function(x){return x.trim();}).length
        :s.text.trim().split(/\s+/).filter(Boolean).length,
      unit:kind==="entries"?"entries":kind==="list"?"items":"words"};
  });
  if(contactSeen)detected.unshift({type:"contact",title:"Contact",count:0,unit:""});
  var STANDARD=["summary","experience","education","skills","projects","certifications","languages"];
  var notDetected=STANDARD.filter(function(t){
    return !detected.some(function(d){return d.type===t;});
  }).map(function(t){return SECTION_TYPES[t].name;});
  var report={
    source:opts.source||"text",pages:opts.pages||0,columns:opts.columns||1,
    totalLines:rawLines.length,assignedLines:assigned,
    unassignedLines:unassigned,detectedSections:detected,
    notDetected:notDetected,warnings:warnings,
    contact:{name:!!r.basics.name,title:!!r.basics.title,email:!!r.basics.email,
      phone:!!r.basics.phone,location:!!r.basics.location,link:!!r.basics.link},
    reviewNote:"Structure was guessed from the extracted text — review every field after import before exporting."};
  return {resume:validateResume(r),report:report};
}
function parseResumeText(text){
  return parseResumeLines(String(text||"").replace(/\r/g,"").split("\n"),
    {source:"text"}).resume;
}
/* PDF line reconstruction from pdf.js text items. Items may be raw
   pdf.js items ({str,transform,width,height}) or plain
   {str|text,x,y,width,height|size}. Pages are processed one at a
   time: items are grouped into visual rows by y, a clean vertical
   gutter (x-gap clustering: a band no text crosses, with real
   content on both sides) marks a two-column layout, and columns
   are read left column first, then right; full-width rows (a
   spanning header or footer) keep their place between blocks. */
function normalisePdfItem(it){
  var str=cleanResumeLine(it&&(it.str!=null?it.str:it.text));
  if(!str)return null;
  var tr=it.transform||[];
  var x=it.x!=null?+it.x:+tr[4]||0;
  var y=it.y!=null?+it.y:+tr[5]||0;
  var size=+it.size||+it.height||Math.hypot(+tr[1]||0,+tr[3]||0)||Math.abs(+tr[0])||11;
  var width=+it.width||str.length*size*0.5;
  return {str:str,x:x,y:y,width:width,size:size};
}
function joinPdfRowItems(items){
  var sorted=items.slice().sort(function(a,b){return a.x-b.x;});
  var out="",prevEnd=null,prevSize=11;
  sorted.forEach(function(it){
    if(prevEnd==null){out=it.str;}
    else{
      var gap=it.x-prevEnd;
      if(gap>28)out+=" | "+it.str;
      else if(gap>Math.max(1.5,0.22*prevSize)
          &&!/[\s\-]$/.test(out)&&!/^[,.;:%)\]]/.test(it.str))out+=" "+it.str;
      else out+=it.str;
    }
    prevEnd=Math.max(prevEnd||0,it.x+it.width);prevSize=it.size;
  });
  return cleanResumeLine(out);
}
function reconstructPdfPage(items,pageNo){
  var norm=(items||[]).map(normalisePdfItem).filter(Boolean);
  if(!norm.length)return {lines:[],columns:1};
  norm.sort(function(a,b){return b.y-a.y||a.x-b.x;});
  var rows=[];
  norm.forEach(function(it){
    var row=rows[rows.length-1];
    if(row&&Math.abs(it.y-row.y)<=Math.max(2,0.45*Math.max(it.size,row.size))){
      row.items.push(it);row.size=Math.max(row.size,it.size);
    }else rows.push({y:it.y,size:it.size,items:[it]});
  });
  var minX=Math.min.apply(null,norm.map(function(i){return i.x;}));
  var maxX=Math.max.apply(null,norm.map(function(i){return i.x+i.width;}));
  var contentW=Math.max(1,maxX-minX);
  var best=null;
  for(var split=minX+contentW*0.18;split<=minX+contentW*0.82;split+=4){
    var left=[],right=[],spanningRows=0,spanningItems=0,leftRows=0,rightRows=0;
    rows.forEach(function(row){
      var hasL=false,hasR=false,hasS=false;
      row.items.forEach(function(it){
        if(it.x<split-2&&it.x+it.width>split+2){hasS=true;spanningItems++;}
        else if(it.x+it.width<=split+2){left.push(it);hasL=true;}
        else{right.push(it);hasR=true;}
      });
      if(hasS)spanningRows++;
      if(hasL)leftRows++;
      if(hasR)rightRows++;
    });
    if(left.length<Math.max(3,norm.length*0.12))continue;
    if(right.length<Math.max(3,norm.length*0.12))continue;
    if(leftRows<3||rightRows<3)continue;
    if(spanningRows>Math.max(2,Math.ceil(rows.length*0.15)))continue;
    var maxLeftEnd=Math.max.apply(null,left.map(function(i){return i.x+i.width;}));
    var minRightX=Math.min.apply(null,right.map(function(i){return i.x;}));
    var gutter=minRightX-maxLeftEnd;
    if(gutter<14)continue;
    var leftYs=rows.filter(function(row){return row.items.some(function(it){
      return it.x+it.width<=split+2;});}).map(function(row){return row.y;});
    var rightYs=rows.filter(function(row){return row.items.some(function(it){
      return it.x>=split-2&&!(it.x<split-2&&it.x+it.width>split+2);});})
      .map(function(row){return row.y;});
    var overlap=Math.min(Math.max.apply(null,leftYs),Math.max.apply(null,rightYs))
      -Math.max(Math.min.apply(null,leftYs),Math.min.apply(null,rightYs));
    var smallerRange=Math.min(
      Math.max.apply(null,leftYs)-Math.min.apply(null,leftYs),
      Math.max.apply(null,rightYs)-Math.min.apply(null,rightYs));
    if(smallerRange>0&&overlap<0.3*smallerRange)continue;
    var score=gutter-spanningItems*35-Math.abs(split-(maxLeftEnd+minRightX)/2)*0.01;
    if(!best||score>best.score)best={split:split,score:score,gutter:gutter};
  }
  function lineOf(items,column,y){
    return {text:joinPdfRowItems(items),
      size:Math.max.apply(null,items.map(function(i){return i.size;})),
      column:column,page:pageNo,y:y};
  }
  if(!best){
    return {columns:1,lines:rows.map(function(row){
      return lineOf(row.items,"full",row.y);}).filter(function(l){return l.text;})};
  }
  var split=best.split,lines=[],leftBlock=[],rightBlock=[];
  function flushColumns(){
    leftBlock.forEach(function(l){lines.push(l);});
    if(leftBlock.length&&rightBlock.length)lines.push({text:"",size:0,column:"break",page:pageNo});
    rightBlock.forEach(function(l){lines.push(l);});
    leftBlock=[];rightBlock=[];
  }
  rows.forEach(function(row){
    var spanning=row.items.some(function(it){
      return it.x<split-2&&it.x+it.width>split+2;});
    if(spanning){
      flushColumns();
      lines.push(lineOf(row.items,"full",row.y));
      return;
    }
    var lItems=row.items.filter(function(it){return it.x+it.width<=split+2;});
    var rItems=row.items.filter(function(it){return it.x+it.width>split+2;});
    if(lItems.length)leftBlock.push(lineOf(lItems,"left",row.y));
    if(rItems.length)rightBlock.push(lineOf(rItems,"right",row.y));
  });
  flushColumns();
  return {columns:2,lines:lines.filter(function(l){return l.text||l.column==="break";})};
}
function reconstructPdfLines(pagesOrItems){
  var pages;
  if(Array.isArray(pagesOrItems)&&pagesOrItems.length&&Array.isArray(pagesOrItems[0]))
    pages=pagesOrItems;
  else if(Array.isArray(pagesOrItems)&&pagesOrItems.length
      &&pagesOrItems[0]&&pagesOrItems[0].page!=null){
    var byPage={};
    pagesOrItems.forEach(function(it){
      (byPage[it.page]=byPage[it.page]||[]).push(it);});
    pages=Object.keys(byPage).sort(function(a,b){return a-b;})
      .map(function(k){return byPage[k];});
  }else pages=[pagesOrItems||[]];
  var lines=[],columns=1,twoColumnPages=[];
  pages.forEach(function(items,i){
    var page=reconstructPdfPage(items,i+1);
    if(page.columns>columns)columns=page.columns;
    if(page.columns>1)twoColumnPages.push(i+1);
    if(i>0&&page.lines.length)lines.push({text:"",size:0,column:"break",page:i+1});
    page.lines.forEach(function(l){lines.push(l);});
  });
  return {lines:lines,columns:columns,pages:pages.length,
    twoColumnPages:twoColumnPages,
    text:lines.map(function(l){return l.text;}).join("\n")};
}
function pdfNoTextError(){
  return new Error("No readable text was found in that PDF — it looks scanned or image-only, so there is no text layer to import. "
    +"Run it through the OCR — Text from Image / PDF tool or OCR → Searchable PDF first, then import the OCR result (or its text) here. Your current résumé is unchanged.");
}
function classifyPdfError(e){
  var name=(e&&e.name)||"",message=(e&&e.message)||String(e||"");
  if(name==="PasswordException"||/password/i.test(message))
    return new Error("That PDF is password-protected (encrypted), so its text cannot be read here. "
      +"Unlock it first with the Unlock PDF tool (you will need its password), then import the unlocked copy. Your current résumé is unchanged.");
  if(name==="InvalidPDFException"||/invalid pdf/i.test(message))
    return new Error("That file could not be read as a PDF — it may be damaged or not really a PDF. "
      +"Try Repair PDF, or choose a different copy. Your current résumé is unchanged.");
  return new Error("That PDF could not be read ("+message+"). Your current résumé is unchanged.");
}
/* Client-side PDF text extraction via the pdf.js already bundled
   with the site (window.pdfjsLib + ensurePdfJsWorker, the same
   loader the PDF tools use). Nothing is uploaded. */
async function extractPdfResumeLines(file){
  if(typeof pdfjsLib==="undefined")
    throw new Error("The PDF reader bundled with this site did not load — check your connection and reload the page. Your current résumé is unchanged.");
  if(file.size>25*1024*1024)
    throw new Error("That PDF is larger than 25 MB, which is more than this importer reads. Export a smaller copy and try again. Your current résumé is unchanged.");
  var bytes=new Uint8Array(await file.arrayBuffer());
  if(bytes.length<5||String.fromCharCode.apply(null,bytes.slice(0,5))!=="%PDF-")
    throw new Error("That file does not start like a PDF, whatever its name says. Choose a real .pdf file. Your current résumé is unchanged.");
  if(typeof ensurePdfJsWorker==="function")ensurePdfJsWorker();
  var pdf;
  try{pdf=await pdfjsLib.getDocument({data:bytes.slice()}).promise;}
  catch(e){throw classifyPdfError(e);}
  try{
    var MAX_PAGES=30,pageCount=Math.min(pdf.numPages,MAX_PAGES),pages=[];
    for(var p=1;p<=pageCount;p++){
      var page=await pdf.getPage(p);
      var tc=await page.getTextContent();
      pages.push(tc.items);
    }
    var rebuilt=reconstructPdfLines(pages);
    var chars=rebuilt.text.replace(/\s/g,"").length;
    if(chars<20)throw pdfNoTextError();
    return {lines:rebuilt.lines,columns:rebuilt.columns,pages:pageCount,
      truncatedPages:pdf.numPages>MAX_PAGES?MAX_PAGES:0};
  }finally{
    try{pdf.destroy();}catch(eDestroy){}
  }
}
function importReportHTML(state){
  if(!state||!state.report)return "";
  var rep=state.report;
  function list(items){return items.length?esc(items.join(", ")):"none";}
  var detected=rep.detectedSections.map(function(d){
    return d.title+(d.unit?" ("+d.count+" "+d.unit+")":"");});
  var contactBits=[["name","Name"],["title","Title"],["email","Email"],
    ["phone","Phone"],["location","Location"],["link","Link"]]
    .map(function(pair){return pair[1]+(rep.contact[pair[0]]?" ✓":" — not detected");});
  var unassigned=rep.unassignedLines.slice(0,20);
  return '<div class="rb-card" id="rbImportReport" aria-live="polite" style="overflow-wrap:anywhere">'
    +'<h3 style="margin:4px 0">Import report — '+esc(state.fileName||"imported file")+'</h3>'
    +'<p class="rb-msg"><strong>'+esc(rep.reviewNote)+'</strong></p>'
    +'<p class="rb-msg">Read '+rep.totalLines+' line(s)'
    +(rep.pages?' from '+rep.pages+' PDF page(s)':'')
    +(rep.columns>1?', two-column layout read left column first, then right':'')
    +'; '+rep.assignedLines+' assigned, '+rep.unassignedLines.length+' unassigned.</p>'
    +'<p class="rb-msg"><strong>Sections detected:</strong> '+list(detected)+'<br>'
    +'<strong>Sections not detected:</strong> '+list(rep.notDetected)
    +' <span>(not detected means no matching heading was recognised — the content may be under a different heading or in an unassigned line)</span></p>'
    +'<p class="rb-msg"><strong>Header:</strong> '+esc(contactBits.join(" · "))+'</p>'
    +(rep.warnings.length?'<p class="rb-msg"><strong>Warnings:</strong></p><ul style="margin:4px 0;padding-left:20px">'
      +rep.warnings.map(function(w){return "<li>"+esc(w)+"</li>";}).join("")+"</ul>":"")
    +(unassigned.length?'<p class="rb-msg"><strong>Unassigned lines</strong> (kept out of the editor — copy anything you need into a section):</p>'
      +'<ul style="margin:4px 0;padding-left:20px;overflow-wrap:anywhere">'
      +unassigned.map(function(u){return "<li>"+esc(u)+"</li>";}).join("")+"</ul>"
      +(rep.unassignedLines.length>unassigned.length
        ?'<p class="rb-msg">…and '+(rep.unassignedLines.length-unassigned.length)+' more unassigned line(s).</p>':"")
      :'<p class="rb-msg">No unassigned lines.</p>')
    +'<div class="rb-actions"><button type="button" class="act2" data-rb-dismiss-report="1">Dismiss report</button></div>'
    +'</div>';
}
function docxXmlToText(xml){
  return String(xml||"")
    .replace(/<w:tab[^>]*\/>/g," ")
    .replace(/<\/w:p>/g,"\n")
    .replace(/<[^>]+>/g,"")
    .replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"')
    .replace(/&apos;/g,"'").replace(/&amp;/g,"&");
}
if(typeof window!=="undefined"){window.__BIZ5=window.__BIZ5||{};window.__BIZ5.resume={TEMPLATES:TEMPLATES,SECTION_TYPES:SECTION_TYPES,review:review,resumeText:resumeText,resumeHTML:resumeHTML,resumeLatex:resumeLatex,demoResume:demoResume,blankResume:blankResume,safePdfText:safePdfText,latexEscape:latexEscape,validateResume:validateResume,parseResumeText:parseResumeText,parseResumeLines:parseResumeLines,reconstructPdfLines:reconstructPdfLines,classifyPdfError:classifyPdfError,pdfNoTextError:pdfNoTextError,importReportHTML:importReportHTML,docxXmlToText:docxXmlToText,jdMatch:jdMatch,extractJdSkills:extractJdSkills,tailorResume:tailorResume,coverLetterFrom:coverLetterFrom,bulletRewrite:bulletRewrite,atsCategories:atsCategories,SKILL_TAXONOMY:SKILL_TAXONOMY};}
var LS_KEY="stackpile_biz5_resume_v1";
var S={r:demoResume(),remember:false,jd:"",tab:"edit",importReport:null};
function loadSaved(){try{var raw=localStorage.getItem(LS_KEY);return raw?JSON.parse(raw):null;}catch(e){return null;}}
function save(){if(!S.remember)return;try{localStorage.setItem(LS_KEY,JSON.stringify({r:S.r}));}catch(e){}}
function basicsField(label,k,ph){
  return '<div><label class="f" for="rb-'+k+'">'+label+'</label><input type="text" id="rb-'+k+'" data-b="'+k+'" value="'+esc(S.r.basics[k])+'" placeholder="'+esc(ph||"")+'"></div>';
}
function buildUI(root){
  var d=S.r.design;
  root.innerHTML=
  '<style>'
  +'#rbRoot{box-sizing:border-box;max-width:100%}#rbRoot *{box-sizing:border-box}'
  +'#rbRoot .rb-note{background:var(--panel-2);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:10px 0;font-size:.92rem}'
  +'#rbRoot .rb-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}'
  +'#rbRoot .rb-tab{border:2px solid var(--ink);background:var(--panel);color:var(--ink);border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer;min-height:44px}'
  +'#rbRoot .rb-tab[aria-selected="true"]{background:var(--accent);color:var(--accent-ink)}'
  +'#rbRoot .rb-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}'
  +'#rbRoot input,#rbRoot select,#rbRoot textarea{width:100%;max-width:100%}'
  +'#rbRoot .rb-card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px;margin:10px 0}'
  +'#rbRoot .rb-sec{border:2px solid var(--line);border-radius:12px;padding:10px;margin:10px 0}'
  +'#rbRoot .rb-entry{border:1px dashed var(--line);border-radius:10px;padding:10px;margin:8px 0}'
  +'#rbRoot .rb-actions{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;align-items:center}'
  +'#rbRoot .rb-actions button{min-height:44px}'
  +'#rbRoot .rb-msg{font-size:.9rem;margin:6px 0}#rbRoot .rb-ok{color:var(--ok);font-weight:700}#rbRoot .rb-err{color:var(--err);font-weight:700}#rbRoot .rb-warn{color:var(--warn);font-weight:700}'
  +'#rbRoot .rb-prevwrap{overflow-x:auto;background:var(--panel-2);border:1px solid var(--line);border-radius:12px;padding:12px}'
  +'#rbRoot .rb-swatches{display:flex;gap:8px;flex-wrap:wrap}#rbRoot .rb-swatch{width:44px;height:44px;border-radius:10px;border:2px solid var(--ink);cursor:pointer}'
  +'#rbRoot .rb-score{font-size:2rem;font-weight:800}'
  +'@media(max-width:480px){#rbRoot .rb-tab{flex:1 1 30%;padding:8px 6px}}'
  +'</style>'
  +'<p class="rb-note"><strong>How to use:</strong> edit the sections (the starter content is fictional — replace it), pick a template and design, check the Review tab, or import an existing résumé (PDF, TXT, DOCX or JSON) and review the import report, then export PDF, DOCX or another format. Everything stays in this tab; autosave is off unless you turn it on.</p>'
  +'<div class="rb-actions"><button type="button" class="act2" id="rbDemo">Reload fictional example</button>'
  +'<button type="button" class="act2" id="rbBlank">Start blank</button></div>'
  +'<div class="rb-tabs" role="tablist" aria-label="Résumé studio">'
  +[["edit","Content"],["design","Design"],["review","Review"],["match","Match & Pipelines"]].map(function(t){
      return '<button type="button" class="rb-tab" role="tab" data-tab="'+t[0]+'" aria-selected="'+(S.tab===t[0])+'">'+t[1]+"</button>";}).join("")
  +'</div>'
  +'<section data-panel="edit"><div class="rb-card"><h3 style="margin:4px 0">Your details</h3><div class="rb-grid">'
  +basicsField("Full name","name","Your name")+basicsField("Target title","title","e.g. Data Analyst")
  +basicsField("Email","email","you@example.com")+basicsField("Phone","phone","+91 …")
  +basicsField("Location","location","City, Country")+basicsField("Link (optional)","link","Portfolio / profile URL")
  +'</div></div><div id="rbSections"></div>'
  +'<div class="rb-actions"><select id="rbAddType" aria-label="Section type to add" style="max-width:240px">'
  +Object.keys(SECTION_TYPES).map(function(k){return '<option value="'+k+'">'+SECTION_TYPES[k].name+"</option>";}).join("")
  +'</select><button type="button" class="act2" id="rbAddSection">+ Add section</button></div></section>'
  +'<section data-panel="design" hidden><div class="rb-card"><h3 style="margin:4px 0">Template</h3>'
  +'<div class="rb-grid"><div><label class="f" for="rbTemplate">Layout template</label><select id="rbTemplate">'
  +Object.keys(TEMPLATES).map(function(k){return '<option value="'+k+'"'+(d.template===k?" selected":"")+">"+TEMPLATES[k].name+"</option>";}).join("")
  +'</select></div>'
  +'<div><label class="f" for="rbFont">Font</label><select id="rbFont">'
  +["Georgia, serif","Arial, Helvetica, sans-serif","Verdana, sans-serif","'Times New Roman', serif","'Courier New', monospace"].map(function(f){
      return '<option value="'+esc(f)+'"'+(d.font===f?" selected":"")+">"+esc(f.split(",")[0].replace(/'/g,""))+"</option>";}).join("")
  +'</select></div>'
  +'<div><label class="f" for="rbDivider">Section dividers</label><select id="rbDivider">'
  +[["line","Coloured line"],["thin","Thin grey line"],["none","No line"]].map(function(o){
      return '<option value="'+o[0]+'"'+(d.divider===o[0]?" selected":"")+">"+o[1]+"</option>";}).join("")
  +'</select></div></div>'
  +'<p class="rb-msg" id="rbTplInfo"></p>'
  +'<label class="f">Accent colour</label><div class="rb-swatches">'
  +["#0e7a5f","#1f4e79","#7a1f2b","#5b3a8e","#8a5a1e","#26261f","#b3261e","#0f766e"].map(function(c){
      return '<button type="button" class="rb-swatch" data-colour="'+c+'" style="background:'+c+'" aria-label="Accent colour '+c+'"></button>';}).join("")
  +'<input type="color" id="rbColour" value="'+esc(d.colour)+'" aria-label="Custom accent colour" style="width:64px;height:44px">'
  +'</div>'
  +'<div class="rb-grid">'
  +'<div><label class="f" for="rbSize">Base font size (px): <span id="rbSizeVal">'+d.size+'</span></label><input type="range" id="rbSize" min="9" max="14" step="0.5" value="'+d.size+'"></div>'
  +'<div><label class="f" for="rbSpacing">Line spacing: <span id="rbSpacingVal">'+d.spacing+'</span></label><input type="range" id="rbSpacing" min="1.1" max="1.9" step="0.05" value="'+d.spacing+'"></div>'
  +'<div><label class="f" for="rbMargin">Page margins (px): <span id="rbMarginVal">'+d.margin+'</span></label><input type="range" id="rbMargin" min="16" max="64" step="2" value="'+d.margin+'"></div>'
  +'</div></div></section>'
  +'<section data-panel="review" hidden><div class="rb-card" id="rbReview"></div>'
  +'<div class="rb-card"><h3 style="margin:4px 0">Keyword check (optional)</h3>'
  +'<label class="f" for="rbJd">Paste the job description — coverage is checked on this device only</label>'
  +'<textarea id="rbJd" rows="5" placeholder="Paste the job description here…">'+esc(S.jd)+'</textarea>'
  +'<div id="rbKeywords"></div></div></section>'
  +'<section data-panel="match" hidden><div class="rb-card"><h3 style="margin:4px 0">Résumé vs job description</h3>'
  +'<p class="rb-msg">Local matching by default — nothing leaves this device. Optional AI uses your own key from Settings and is disclosed before anything is sent. Missing skills are never added for you.</p>'
  +'<label class="f" for="rbJd2">Job description</label><textarea id="rbJd2" rows="6" placeholder="Paste the job description…">'+esc(S.jd)+'</textarea>'
  +'<div class="rb-grid"><div><label class="f" for="rbCompany">Company</label><input type="text" id="rbCompany" placeholder="Company name"></div>'
  +'<div><label class="f" for="rbRole">Role</label><input type="text" id="rbRole" placeholder="Role title"></div></div>'
  +'<div class="rb-actions"><button type="button" class="act" id="rbPipeline">▶ 1-click pipeline: ATS → JD match → tailor → cover letter</button>'
  +'<button type="button" class="act2" id="rbMatchOnly">JD match only</button>'
  +'<button type="button" class="act2" id="rbTailor">Tailor résumé (reorder only)</button>'
  +'<button type="button" class="act2" id="rbCover">Generate cover letter</button>'
  +'<button type="button" class="act2" id="rbAi">Optional AI deeper analysis (your key)</button></div>'
  +'<div id="rbMatchOut" aria-live="polite"></div>'
  +'<label class="f" for="rbCoverOut">Cover letter (edit before sending)</label><textarea id="rbCoverOut" rows="10"></textarea>'
  +'<div class="rb-actions"><button type="button" class="act2" id="rbCoverDl">Download cover letter</button></div></div>'
  +'<div class="rb-card"><h3 style="margin:4px 0">Profile text → résumé</h3>'
  +'<label class="f" for="rbProfile">Paste LinkedIn / profile text — parsed on this device, review every field</label>'
  +'<textarea id="rbProfile" rows="5" placeholder="Paste profile text…"></textarea>'
  +'<div class="rb-actions"><button type="button" class="act2" id="rbProfileGo">Build résumé from profile text</button></div></div></section>'
+'<div class="rb-card"><h3 style="margin:4px 0">Live A4 preview</h3><div class="rb-prevwrap" id="rbPreview"></div></div>'
  +'<div class="rb-actions">'
  +'<button type="button" class="act" id="rbPdf">Download PDF</button>'
  +'<button type="button" class="act2" id="rbDocx">Download DOCX</button>'
  +'<button type="button" class="act2" id="rbPrint">Print</button>'
  +'<button type="button" class="act2" id="rbHtml">HTML</button>'
  +'<button type="button" class="act2" id="rbTxt">Plain text (ATS)</button>'
  +'<button type="button" class="act2" id="rbLatex">LaTeX</button>'
  +'<button type="button" class="act2" id="rbJson">JSON export</button>'
  +'<label class="act2" for="rbImport" style="cursor:pointer;display:inline-flex;align-items:center;padding:0 14px;min-height:44px">Import JSON</label>'
  +'<input type="file" id="rbImport" accept=".json,application/json" hidden>'
  +'<label class="act2" for="rbImportText" style="cursor:pointer;display:inline-flex;align-items:center;padding:0 14px;min-height:44px">Import TXT / DOCX</label>'
  +'<input type="file" id="rbImportText" accept=".txt,.docx,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden>'
  +'<label class="act2" for="rbImportPdf" style="cursor:pointer;display:inline-flex;align-items:center;padding:0 14px;min-height:44px">Import PDF</label>'
  +'<input type="file" id="rbImportPdf" accept=".pdf,application/pdf" hidden>'
  +'</div><p class="rb-msg" id="rbMsg" aria-live="polite"></p>'
  +importReportHTML(S.importReport)
  +'<div class="rb-card"><label style="display:block;padding:6px 0"><input type="checkbox" id="rbRemember" '+(S.remember?"checked":"")+'> Autosave on this device — keep my résumé in this browser only so a refresh does not lose it. Off by default; turning it off deletes the saved copy. Settings → Clear data also removes it.</label>'
  +'<div class="rb-actions"><button type="button" class="act2" id="rbClearSaved">Clear saved résumé</button></div></div>';
  wire(root);
  renderSections(root);
  renderAll(root);
}
function renderSections(root){
  var wrap=root.querySelector("#rbSections");if(!wrap)return;
  wrap.innerHTML=S.r.sections.map(function(s,si){
    var kind=SECTION_TYPES[s.type].kind,inner="";
    if(kind==="text")inner='<label class="f">Summary text</label><textarea data-s="'+si+'" data-f="text" rows="3" placeholder="1–2 lines: years, strengths, what you deliver">'+esc(s.text)+"</textarea>";
    else if(kind==="list")inner='<label class="f">'+esc(s.title)+' (comma-separated)</label><input type="text" data-s="'+si+'" data-f="items" value="'+esc(s.items)+'" placeholder="SQL, Python, …">';
    else inner=s.entries.map(function(e,ei){
      return '<div class="rb-entry"><div class="rb-grid">'
      +'<div><label class="f">Heading (role / qualification / project)</label><input type="text" data-s="'+si+'" data-e="'+ei+'" data-f="heading" value="'+esc(e.heading)+'"></div>'
      +'<div><label class="f">Organisation / institution</label><input type="text" data-s="'+si+'" data-e="'+ei+'" data-f="sub" value="'+esc(e.sub)+'"></div>'
      +'<div><label class="f">Dates</label><input type="text" data-s="'+si+'" data-e="'+ei+'" data-f="dates" value="'+esc(e.dates)+'" placeholder="2023 — Present"></div>'
      +'<div><label class="f">Location</label><input type="text" data-s="'+si+'" data-e="'+ei+'" data-f="location" value="'+esc(e.location)+'"></div>'
      +'</div><label class="f">Bullets — one achievement per line, with numbers where you honestly can</label>'
      +'<textarea data-s="'+si+'" data-e="'+ei+'" data-f="bullets" rows="3">'+esc(e.bullets)+"</textarea>"
      +'<div class="rb-actions"><button type="button" class="act2" data-eup="'+si+":"+ei+'">↑ Move entry up</button>'
      +'<button type="button" class="act2" data-edown="'+si+":"+ei+'">↓ Move entry down</button>'
      +'<button type="button" class="act2" data-edel="'+si+":"+ei+'">Remove entry</button></div></div>';
    }).join("")
    +'<div class="rb-actions"><button type="button" class="act2" data-eadd="'+si+'">+ Add entry</button></div>';
    return '<div class="rb-sec"><div class="rb-grid">'
      +'<div><label class="f">Section title</label><input type="text" data-s="'+si+'" data-f="title" value="'+esc(s.title)+'"></div>'
      +'<div><label class="f">Shown on résumé</label><label style="display:block;padding:10px 0"><input type="checkbox" data-s="'+si+'" data-f="visible" '+(s.visible?"checked":"")+'> Show this section</label></div>'
      +'</div>'+inner
      +'<div class="rb-actions"><button type="button" class="act2" data-sup="'+si+'">↑ Move section up</button>'
      +'<button type="button" class="act2" data-sdown="'+si+'">↓ Move section down</button>'
      +'<button type="button" class="act2" data-sdel="'+si+'">Remove section</button></div></div>';
  }).join("");
}
function matchHTML(m){
  function list(arr){return arr.length?arr.map(function(x){return esc(x.label)+" ("+x.tier+")";}).join(", "):"(none)";}
  return "<p class='rb-msg'>Keyword coverage vs this JD: <strong>"+m.score+"%</strong>"
    +(m.mustScore!=null?" · must-have coverage <strong>"+m.mustScore+"%</strong>":"")
    +" · "+m.hit+" of "+m.total+" recognised JD skills found. This is coverage, not a guaranteed ATS score.</p>"
    +"<p class='rb-msg'><strong>Evidenced:</strong> "+list(m.matched)+"<br><strong>Weak (skills list only — add evidence):</strong> "+list(m.weak)
    +"<br><strong>Missing — only add if true:</strong> "+list(m.missing)+"</p>";
}
function renderAll(root){
  var prev=root.querySelector("#rbPreview");if(prev)prev.innerHTML=resumeHTML(S.r);
  var rev=review(S.r,S.jd),rv=root.querySelector("#rbReview");
  if(rv)rv.innerHTML="<h3 style='margin:4px 0'>Review</h3>"
    +"<p><span class='rb-score'>"+rev.score+"%</span> completeness · "+rev.bullets+" bullets, "+rev.quantified+" with numbers</p>"
    +(rev.issues.length?"<p><strong>To fix:</strong></p><ul>"+rev.issues.map(function(i){
        return "<li>⚠️ "+esc(i.label)+"<br><span class='rb-warn'>"+esc(i.fix)+"</span></li>";}).join("")+"</ul>"
      :"<p class='rb-ok'>✅ All completeness checks pass.</p>")
    +(rev.lint.length?"<p><strong>Bullet lint:</strong></p><ul>"+rev.lint.map(function(l){return "<li>"+esc(l)+"</li>";}).join("")+"</ul>":"")
    +"<p><strong>ATS basics:</strong></p><ul>"+rev.ats.map(function(a){
        return "<li>"+(a.ok?"✅ ":"⚠️ ")+esc(a.label)+"</li>";}).join("")+"</ul>"
    +"<p class='rb-msg'>A guide, not a guarantee — no tool can promise how a particular employer's system will score a résumé.</p>";
  var kw=root.querySelector("#rbKeywords");
  if(kw)kw.innerHTML=rev.keywords?matchHTML(rev.keywords):"<p class='rb-msg'>Paste a job description for weighted keyword coverage (must-have vs nice-to-have, evidenced vs skills-list-only).</p>";
  var ti=root.querySelector("#rbTplInfo"),tpl=TEMPLATES[S.r.design.template]||{};
  if(ti)ti.innerHTML="<strong>ATS "+esc(tpl.ats||"A")+"</strong> · Best for: "+esc(tpl.best||"general")+". ATS A = single-column parse-safe. ATS B = visual header/sidebar; PDF/DOCX/text exports stay linear. No tables, icons-as-information, or skill bars in any template.";
  var clear=root.querySelector("#rbClearSaved");
  if(clear){clear.disabled=!S.remember;clear.title=!S.remember?"Autosave is off, so there is no saved résumé to clear.":"";}
}
function msg(root,text,cls){var m=root.querySelector("#rbMsg");if(m){m.textContent=text;m.className="rb-msg "+(cls||"");}}
function fileName(ext){return ((S.r.basics.name||"resume").replace(/\(fictional\)/i,"").trim().replace(/[^\w\- ]+/g,"").replace(/\s+/g,"-").toLowerCase()||"resume")+"."+ext;}
function safePdfText(s){
  /* Keep every character the standard PDF fonts can encode (WinAnsi:
     é, —, –, ·, •, smart quotes, €…); transliterate the common ones
     they cannot (₹, arrows, ticks); strip accents off other Latin
     letters; only truly unrepresentable characters become "?". */
  var t=String(s==null?"":s)
    .replace(/[\u00A0\u202F\u2009\u2007\u2002\u2003]/g," ")
    .replace(/₹/g,"Rs.").replace(/→/g,"->").replace(/←/g,"<-").replace(/↔/g,"<->")
    .replace(/[✓✔☑]/g,"[v]").replace(/[✗✘☒]/g,"[x]")
    .replace(/≤/g,"<=").replace(/≥/g,">=").replace(/≠/g,"!=").replace(/≈/g,"~")
    .replace(/[\u200B\uFEFF]/g,"");
  t=t.split("").map(function(ch){
    var c=ch.charCodeAt(0);
    if(c>=0x20&&c<=0x7E)return ch;
    if(c>=0xA0&&c<=0xFF&&c!==0xAD)return ch; /* Latin-1 supplement */
    if("\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178".indexOf(ch)>=0)return ch; /* WinAnsi punctuation */
    var decomp=ch.normalize?ch.normalize("NFD").replace(/[\u0300-\u036F]/g,""):"";
    if(decomp&&/^[\x20-\x7E]+$/.test(decomp))return decomp;
    return "?";
  }).join("");
  return t;
}
async function makePdf(){
  if(typeof PDFLib==="undefined")throw new Error("The PDF engine did not load — reload the page and try again. Your résumé stays in the form.");
  var r=S.r,d=r.design,b=r.basics;
  function hex(h){return PDFLib.rgb(parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255);}
  var doc=await PDFLib.PDFDocument.create();
  var serif=/Georgia|Times/.test(d.font);
  var font=await doc.embedFont(serif?PDFLib.StandardFonts.TimesRoman:PDFLib.StandardFonts.Helvetica);
  var bold=await doc.embedFont(serif?PDFLib.StandardFonts.TimesRomanBold:PDFLib.StandardFonts.HelveticaBold);
  var italic=await doc.embedFont(serif?PDFLib.StandardFonts.TimesRomanItalic:PDFLib.StandardFonts.HelveticaOblique);
  var W=595.28,H=841.89,M=Math.max(28,d.margin*0.75),page=doc.addPage([W,H]),y=H-M;
  function ensure(h){if(y-h<M){page=doc.addPage([W,H]);y=H-M;}}
  function wrap(text,size,f,maxW){
    var words=safePdfText(text).split(/\s+/),lines=[],cur="";
    words.forEach(function(w){
      var trial=cur?cur+" "+w:w;
      if(f.widthOfTextAtSize(trial,size)>maxW&&cur){lines.push(cur);cur=w;}else cur=trial;
    });
    if(cur)lines.push(cur);
    return lines.length?lines:[""];
  }
  function draw(text,size,f,color,x){
    wrap(text,size,f,W-2*M-(x?x-M:0)).forEach(function(l){
      ensure(size*d.spacing+2);
      page.drawText(l,{x:x||M,y:y,size:size,font:f,color:color||PDFLib.rgb(0.11,0.11,0.11)});
      y-=size*d.spacing;
    });
  }
  if(TEMPLATES[d.template]&&TEMPLATES[d.template].band){
    page.drawRectangle({x:0,y:H-104,width:W,height:104,color:hex(d.colour)});
    page.drawText(safePdfText(b.name||"Your Name"),{x:M,y:H-52,size:24,font:bold,color:PDFLib.rgb(1,1,1)});
    if(b.title)page.drawText(safePdfText(b.title),{x:M,y:H-72,size:12,font:font,color:PDFLib.rgb(1,1,1)});
    page.drawText(safePdfText([b.email,b.phone,b.location,b.link].filter(Boolean).join("  |  ")),{x:M,y:H-90,size:9.5,font:font,color:PDFLib.rgb(1,1,1)});
    y=H-128;
  }else{
    draw(b.name||"Your Name",22,bold,hex(d.colour));
    if(b.title)draw(b.title,d.size+2,font);
    draw([b.email,b.phone,b.location,b.link].filter(Boolean).join("  |  "),d.size-1,font,PDFLib.rgb(0.35,0.35,0.35));
    y-=4;
  }
  visibleSections(r).filter(sectionHasContent).forEach(function(s){
    y-=6;ensure(30);
    draw(s.title.toUpperCase(),d.size+2.5,bold,hex(d.colour));
    if(d.divider!=="none"){page.drawLine({start:{x:M,y:y+4},end:{x:W-M,y:y+4},thickness:d.divider==="line"?1.4:0.6,color:d.divider==="line"?hex(d.colour):PDFLib.rgb(0.7,0.7,0.7)});y-=4;}
    if(SECTION_TYPES[s.type].kind==="text")draw(s.text,d.size,font);
    else if(SECTION_TYPES[s.type].kind==="list")draw(s.items.split(",").map(function(x){return x.trim();}).filter(Boolean).join("  ·  "),d.size,font);
    else s.entries.forEach(function(e){
      if(!(e.heading+e.sub).trim()&&!bulletsOf(e).length)return;
      ensure(24);
      draw(e.heading+(e.sub?" — "+e.sub:""),d.size+0.5,bold);
      var meta=[e.dates,e.location].filter(Boolean).join(" · ");
      if(meta)draw(meta,d.size-1,italic,PDFLib.rgb(0.35,0.35,0.35));
      bulletsOf(e).forEach(function(x){draw("•  "+x,d.size,font,null,M+14);});
      y-=3;
    });
  });
  doc.setTitle((b.name||"Resume")+" — résumé");
  return await doc.save();
}
/* Replace editor state only after a parse has fully succeeded and
   validated, exactly as JSON/TXT/DOCX import always did; the
   partial-parse report rides along in S so buildUI can render it. */
function applyImported(root,parsed,fileName){
  S.r=parsed.resume;
  S.importReport={fileName:fileName,report:parsed.report};
  buildUI(root);save();
  msg(root,"Résumé imported from "+fileName+" — structure was guessed from the extracted text, so review every field after import before exporting. The import report below lists what was and was not detected.","rb-ok");
}
function wire(root){
  root.addEventListener("click",function(e){
    if(e.target.closest("[data-rb-dismiss-report]")){
      S.importReport=null;
      var repEl=root.querySelector("#rbImportReport");
      if(repEl)repEl.remove();
      return;}
    var tab=e.target.closest("[data-tab]");
    if(tab){S.tab=tab.getAttribute("data-tab");
      root.querySelectorAll("[data-tab]").forEach(function(x){x.setAttribute("aria-selected",String(x===tab));});
      root.querySelectorAll("[data-panel]").forEach(function(p){p.hidden=p.getAttribute("data-panel")!==S.tab;});
      return;}
    var sw=e.target.closest("[data-colour]");
    if(sw){S.r.design.colour=sw.getAttribute("data-colour");
      var ci=root.querySelector("#rbColour");if(ci)ci.value=S.r.design.colour;
      save();renderAll(root);return;}
    function move(arr,i,dir){var j=i+dir;if(j<0||j>=arr.length)return;var t=arr[i];arr[i]=arr[j];arr[j]=t;}
    var m;
    if((m=e.target.closest("[data-sup]"))){move(S.r.sections,+m.getAttribute("data-sup"),-1);}
    else if((m=e.target.closest("[data-sdown]"))){move(S.r.sections,+m.getAttribute("data-sdown"),1);}
    else if((m=e.target.closest("[data-sdel]"))){S.r.sections.splice(+m.getAttribute("data-sdel"),1);}
    else if((m=e.target.closest("[data-eadd]"))){S.r.sections[+m.getAttribute("data-eadd")].entries.push(entry());}
    else if((m=e.target.closest("[data-eup]"))){var p=m.getAttribute("data-eup").split(":");move(S.r.sections[+p[0]].entries,+p[1],-1);}
    else if((m=e.target.closest("[data-edown]"))){var p2=m.getAttribute("data-edown").split(":");move(S.r.sections[+p2[0]].entries,+p2[1],1);}
    else if((m=e.target.closest("[data-edel]"))){var p3=m.getAttribute("data-edel").split(":");S.r.sections[+p3[0]].entries.splice(+p3[1],1);}
    else return;
    save();renderSections(root);renderAll(root);
  });
  root.addEventListener("input",function(e){
    var el=e.target;
    if(el.hasAttribute&&el.hasAttribute("data-b")){S.r.basics[el.getAttribute("data-b")]=el.value;save();renderAll(root);return;}
    if(el.hasAttribute&&el.hasAttribute("data-s")){
      var s=S.r.sections[+el.getAttribute("data-s")],f=el.getAttribute("data-f");
      if(el.hasAttribute("data-e"))s.entries[+el.getAttribute("data-e")][f]=el.value;
      else if(f==="visible")s.visible=el.checked;
      else s[f]=el.value;
      save();renderAll(root);return;
    }
    if(el.id==="rbJd"||el.id==="rbJd2"){S.jd=el.value;var o=root.querySelector(el.id==="rbJd"?"#rbJd2":"#rbJd");if(o)o.value=S.jd;renderAll(root);return;}
    var d=S.r.design;
    if(el.id==="rbTemplate"){d.template=el.value;var tp=TEMPLATES[d.template];if(tp){if(tp.font)d.font=tp.font;if(tp.colour)d.colour=tp.colour;var fs=root.querySelector("#rbFont");if(fs)fs.value=d.font;var ci2=root.querySelector("#rbColour");if(ci2)ci2.value=d.colour;}}
    else if(el.id==="rbFont")d.font=el.value;
    else if(el.id==="rbDivider")d.divider=el.value;
    else if(el.id==="rbColour")d.colour=el.value;
    else if(el.id==="rbSize"){d.size=parseFloat(el.value);var v=root.querySelector("#rbSizeVal");if(v)v.textContent=d.size;}
    else if(el.id==="rbSpacing"){d.spacing=parseFloat(el.value);var v2=root.querySelector("#rbSpacingVal");if(v2)v2.textContent=d.spacing;}
    else if(el.id==="rbMargin"){d.margin=parseFloat(el.value);var v3=root.querySelector("#rbMarginVal");if(v3)v3.textContent=d.margin;}
    else return;
    save();renderAll(root);
  });
  root.addEventListener("change",function(e){
    var el=e.target;
    if(el.id==="rbRemember"){
      S.remember=el.checked;
      if(S.remember){save();msg(root,"Autosave is on: your résumé will be kept in this browser only.","rb-ok");}
      else{try{localStorage.removeItem(LS_KEY);}catch(err){}
        msg(root,"Autosave is off and the saved résumé was deleted from this browser.","rb-ok");}
      renderAll(root);
    }
    if(el.id==="rbImportPdf"){
      var fPdf=el.files&&el.files[0];el.value="";if(!fPdf)return;
      (async function(){
        try{
          msg(root,"Reading "+fPdf.name+" on this device…","");
          var extracted=await extractPdfResumeLines(fPdf);
          var parsedPdf=parseResumeLines(extracted.lines,
            {source:"pdf",pages:extracted.pages,columns:extracted.columns,
             truncatedPages:extracted.truncatedPages}); /* throws before state changes */
          applyImported(root,parsedPdf,fPdf.name);
        }catch(err){msg(root,(err&&err.message)||String(err),"rb-err");}
      })();
    }
    if(el.id==="rbImportText"){
      var f2=el.files&&el.files[0];el.value="";if(!f2)return;
      (async function(){
        try{
          var text;
          if(/\.docx$/i.test(f2.name)){
            if(typeof JSZip==="undefined")throw new Error("The ZIP library didn't load — a .docx is a ZIP package, so check your connection and reload.");
            var zip=await JSZip.loadAsync(await f2.arrayBuffer());
            var docFile=zip.file("word/document.xml");
            if(!docFile)throw new Error("That .docx has no word/document.xml — it may be damaged or not a Word file.");
            text=docxXmlToText(await docFile.async("string"));
          }else text=await f2.text();
          var parsed2=parseResumeLines(text.replace(/\r/g,"").split("\n"),
            {source:/\.docx$/i.test(f2.name)?"docx":"txt"}); /* throws before state changes */
          applyImported(root,parsed2,f2.name);
        }catch(err){msg(root,"That file could not be imported ("+(err&&err.message||err)+") — your current résumé is unchanged.","rb-err");}
      })();
    }
    if(el.id==="rbImport"){
      var f=el.files&&el.files[0];el.value="";if(!f)return;
      f.text().then(function(txt){
        try{var data=JSON.parse(txt),r=(data&&typeof data==="object")?(data.r||data.resume||data):null;
          var clean=validateResume(r); /* throws before any state changes */
          S.r=clean;S.importReport=null;
          buildUI(root);save();msg(root,"Résumé imported from JSON.","rb-ok");
        }catch(err){msg(root,"That file could not be imported ("+(err&&err.message||err)+") — your current résumé is unchanged.","rb-err");}
      });
    }
  });
  function on(id,fn){var b=root.querySelector("#"+id);if(b)b.addEventListener("click",fn);}
  on("rbDemo",function(){S.r=demoResume();S.importReport=null;buildUI(root);msg(root,"Fictional example reloaded — replace every value with your own.","rb-warn");});
  on("rbBlank",function(){S.r=blankResume();S.importReport=null;buildUI(root);});
  on("rbAddSection",function(){
    var t=root.querySelector("#rbAddType").value;
    S.r.sections.push(section(t));save();renderSections(root);renderAll(root);
  });
  on("rbPdf",async function(){
    try{var bytes=await makePdf();
      dlBlob(new Blob([bytes],{type:"application/pdf"}),fileName("pdf"));
      msg(root,"PDF ready in the download bar below.","rb-ok");
    }catch(err){msg(root,err.message,"rb-err");}
  });
  on("rbDocx",async function(){
    try{
      if(typeof OFFICE==="undefined"||!OFFICE.htmlToDocx)throw new Error("The DOCX writer did not load — reload the page and try again, or use PDF.");
      var blob=await OFFICE.htmlToDocx("<h1>"+esc(S.r.basics.name||"Your Name")+"</h1>"
        +(S.r.basics.title?"<p><strong>"+esc(S.r.basics.title)+"</strong></p>":"")
        +"<p>"+esc([S.r.basics.email,S.r.basics.phone,S.r.basics.location,S.r.basics.link].filter(Boolean).join(" | "))+"</p>"
        +visibleSections(S.r).filter(sectionHasContent).map(function(s){
            return sectionHTML(S.r,s,S.r.design);}).join(""),
        {title:(S.r.basics.name||"Resume")+" résumé"});
      dlBlob(blob,fileName("docx"));
      msg(root,"DOCX ready in the download bar below.","rb-ok");
    }catch(err){msg(root,err.message,"rb-err");}
  });
  on("rbPrint",function(){
    var w=window.open("","_blank");
    if(!w){msg(root,"The print window was blocked by the browser — allow pop-ups for this site, or use Download PDF instead.","rb-err");return;}
    w.document.write("<!doctype html><html><head><meta charset='utf-8'><title>"+esc(S.r.basics.name||"Résumé")+"</title><style>@page{size:A4;margin:10mm}body{margin:0}</style></head><body>"+resumeHTML(S.r)+"<script>window.onload=function(){window.print();}<\/script></body></html>");
    w.document.close();
  });
  on("rbHtml",function(){
    dlBlob(new Blob(["<!doctype html><html><head><meta charset='utf-8'><title>"+esc(S.r.basics.name||"Résumé")+"</title></head><body style='margin:0;background:#f3efe6'>"+resumeHTML(S.r)+"</body></html>"],{type:"text/html"}),fileName("html"));
    msg(root,"Styled HTML résumé ready in the download bar.","rb-ok");
  });
  on("rbTxt",function(){
    dlBlob(new Blob([resumeText(S.r)],{type:"text/plain"}),fileName("txt"));
    msg(root,"Plain-text ATS version ready in the download bar.","rb-ok");
  });
  on("rbLatex",function(){
    dlBlob(new Blob([resumeLatex(S.r)],{type:"text/plain"}),fileName("tex"));
    msg(root,"LaTeX source ready in the download bar — compile it with your usual TeX setup.","rb-ok");
  });
  on("rbJson",function(){
    dlBlob(new Blob([JSON.stringify({tool:"resume-builder",version:1,r:S.r},null,2)],{type:"application/json"}),fileName("json"));
    msg(root,"JSON export ready — import it here any time to restore this résumé.","rb-ok");
  });

  function matchOut(html){var o=root.querySelector("#rbMatchOut");if(o)o.innerHTML=html;}
  function needJd(){if(!S.jd.trim()){matchOut("<p class='rb-err'>Paste a job description first.</p>");return false;}return true;}
  on("rbMatchOnly",function(){if(needJd())matchOut(matchHTML(jdMatch(S.jd,S.r)));});
  on("rbTailor",function(){if(!needJd())return;var t=tailorResume(S.r,S.jd);S.r=t.resume;buildUI(root);
    var o=root.querySelector("#rbMatchOut");if(o)o.innerHTML=matchHTML(t.match)+"<p class='rb-ok'>Tailored by reordering only:</p><ul>"+t.changes.map(function(c){return "<li>"+esc(c)+"</li>";}).join("")+"</ul>";});
  on("rbCover",function(){var co=(root.querySelector("#rbCompany")||{}).value||"",ro=(root.querySelector("#rbRole")||{}).value||"";
    root.querySelector("#rbCoverOut").value=coverLetterFrom(S.r,S.jd,co,ro);});
  on("rbCoverDl",function(){var v=root.querySelector("#rbCoverOut").value;
    if(!v.trim()){msg(root,"Generate a cover letter first.","rb-err");return;}
    dlBlob(new Blob([v],{type:"text/plain"}),"cover-letter.txt");});
  on("rbPipeline",function(){
    if(!needJd())return;
    var rev=review(S.r,S.jd),cats=atsCategories(S.r,S.jd),t=tailorResume(S.r,S.jd);
    S.r=t.resume;var co=(root.querySelector("#rbCompany")||{}).value||"",ro=(root.querySelector("#rbRole")||{}).value||"";
    var cover=coverLetterFrom(S.r,S.jd,co,ro);
    buildUI(root);
    root.querySelectorAll("[data-tab]").forEach(function(x){x.setAttribute("aria-selected",String(x.getAttribute("data-tab")==="match"));});
    root.querySelectorAll("[data-panel]").forEach(function(p){p.hidden=p.getAttribute("data-panel")!=="match";});
    var o=root.querySelector("#rbMatchOut");
    if(o)o.innerHTML="<p class='rb-ok'><strong>Pipeline done:</strong> 1 ATS check → 2 JD match → 3 tailored (reorder only) → 4 cover letter below → 5 export PDF/DOCX/TXT.</p>"
      +"<p class='rb-msg'>ATS rubric: "+cats.map(function(c){return esc(c.label)+" "+c.score+"/"+c.max;}).join(" · ")+"</p>"
      +matchHTML(t.match)+"<ul>"+t.changes.map(function(c){return "<li>"+esc(c)+"</li>";}).join("")+"</ul>"
      +"<p class='rb-msg'>Bullet rewrite check: "+rev.lint.length+" lint item(s) in Review. Missing skills were not invented.</p>";
    root.querySelector("#rbCoverOut").value=cover;save();renderAll(root);});
  on("rbProfileGo",function(){var v=root.querySelector("#rbProfile").value;
    if(!v.trim()){msg(root,"Paste profile text first.","rb-err");return;}
    try{S.r=parseResumeText(v);buildUI(root);msg(root,"Résumé built from profile text — structure was guessed, review every field. Undetected fields stay blank.","rb-ok");}
    catch(e){msg(root,e.message,"rb-err");}});
  on("rbAi",async function(){
    if(!needJd())return;
    matchOut("<p class='rb-msg'>Optional AI: your résumé + JD text will go from this browser directly to the provider whose key you saved in Settings. Stackpile never sees it. Local matching above needs no key.</p><p class='rb-msg'>Loading AI tools…</p>");
    try{
      await new Promise(function(res,rej){var sc=document.createElement("script");
        sc.src="assets/js/ai-byok-ui.js"+(window.__SPV?"?v="+encodeURIComponent(window.__SPV):"");
        sc.onload=res;sc.onerror=rej;document.head.appendChild(sc);});
      var UI=window.AiByokUI;await UI.loadCore();
      var out=document.createElement("div");root.querySelector("#rbMatchOut").appendChild(out);
      var bar=document.createElement("div");root.querySelector("#rbMatchOut").appendChild(bar);
      var barApi=UI.mountProviderBar(bar,{allowModelOverride:true});
      var btn=document.createElement("button");btn.type="button";btn.className="act";btn.textContent="Run AI analysis with my key";
      btn.style.minHeight="44px";root.querySelector("#rbMatchOut").appendChild(btn);
      btn.onclick=function(){
        UI.runChat({selection:barApi&&barApi.getSelection?barApi.getSelection():null,outputEl:out,
          system:"You analyse resume vs job description. Never invent skills, metrics, employers or dates. Suggest bullet rewrites only from facts in the resume, with [add: ...] placeholders for missing measures. Flag missing JD skills as questions, never insert them.",
          messages:[{role:"user",content:"JOB DESCRIPTION:\n"+S.jd.slice(0,12000)+"\n\nRESUME:\n"+resumeText(S.r).slice(0,12000)+"\n\nGive: match summary, missing/weak skills, section gaps, bullet rewrite suggestions (facts only)."}]});
      };
    }catch(e){matchOut("<p class='rb-err'>AI tools could not load — local JD matching still works without a key.</p>");}
  });
  on("rbClearSaved",function(){
    try{localStorage.removeItem(LS_KEY);}catch(e){}
    S.remember=false; /* cleared means cleared: autosave off, no re-save */
    var cb=root.querySelector("#rbRemember");if(cb)cb.checked=false;
    renderAll(root);
    msg(root,"Saved résumé cleared from this browser and autosave turned off — nothing will be saved again until you tick autosave.","rb-ok");
  });
}
function init(){
  var root=document.getElementById("rbRoot");if(!root)return;
  var saved=loadSaved();
  if(saved&&saved.r){try{S.r=validateResume(saved.r);S.remember=true;}catch(eSaved){try{localStorage.removeItem(LS_KEY);}catch(e2){}}}
  buildUI(root);
}
if(typeof window!=="undefined"){window.__widgetInit=window.__widgetInit||{};window.__widgetInit.resumestudio=init;}
__lazyFill("resume-builder",{id:"resume-builder",cat:"Business & Finance",name:"Résumé Builder (Layout Studio)",
 desc:"Build a résumé in a layout studio: fifteen templates (ten ATS-labelled originals plus classic/modern/compact/minimal/bold), sections you can add, remove, reorder and show or hide, design controls for colour, font, size, spacing, margins and dividers, a review panel with completeness score, ATS basics, bullet lint and weighted JD match (must/nice, evidenced vs weak), 1-click pipelines, cover letter, optional BYOK AI, a live A4 preview, accent-colour swatches plus a custom colour, and PDF, DOCX, LaTeX, JSON, HTML, plain-text and print export with JSON, TXT, DOCX and PDF import. PDF import extracts the text layer on this device (two-column layouts are read left column first, then right), shows a partial-parse report of sections detected, sections not detected and unassigned lines, and needs OCR first for scanned PDFs; structure is guessed, so review after import. Starter content is fictional; autosave is off unless you turn it on, and nothing is uploaded.",
 sample:"",noInput:true,widget:"resumestudio",
 extras:'<div id="rbRoot"><p class="msg">Loading the résumé studio…</p></div>',
 run:function(){var rev=review(S.r,S.jd);
   return resumeText(S.r)+"\n\n— Review: "+rev.score+"% completeness, "+rev.bullets+" bullets ("+rev.quantified+" with numbers)."
     +(rev.issues.length?" To fix: "+rev.issues.map(function(i){return i.label;}).join("; ")+".":" All completeness checks pass.");}});
})();
