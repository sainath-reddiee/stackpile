/* Stackpile tool: resume-builder (Business & Finance). Loaded on demand by assets/js/tool-lazy.js.
   A résumé studio in this tab: five layout templates, sections you can add,
   remove, reorder and show/hide, entries with bullet editors, design controls
   (colour, font, size, spacing, margins, dividers), a review panel (ATS basics,
   bullet lint, completeness score, optional job-description keyword coverage),
   a live A4 preview, and PDF / DOCX / LaTeX / JSON / HTML / text / print export
   with JSON import. Defaults are fictional placeholders. Autosave is off unless
   explicitly turned on; saved data uses a stackpile_ key so Settings -> Clear
   data removes it. Pure helpers on window.__BIZ5.resume for headless tests. */
"use strict";
(function(){
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
var TEMPLATES={
  classic:{name:"Classic — single column, serif headings",sidebar:false,band:false,dense:false},
  modern:{name:"Modern — colour sidebar",sidebar:true,band:false,dense:false},
  compact:{name:"Compact — dense, fits more on one page",sidebar:false,band:false,dense:true},
  minimal:{name:"Minimal — whitespace and thin rules",sidebar:false,band:false,dense:false},
  bold:{name:"Bold — colour band header",sidebar:false,band:true,dense:false}};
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
  if(jdText&&jdText.trim()){
    var stop={the:1,and:1,for:1,with:1,you:1,our:1,will:1,are:1,this:1,that:1,have:1,from:1,your:1,who:1,can:1,all:1,work:1,team:1,role:1,job:1,experience:1,years:1,strong:1,good:1,using:1,use:1,etc:1};
    var words={};
    jdText.toLowerCase().replace(/[^a-z0-9+#. ]/g," ").split(/\s+/).forEach(function(w){
      if(w.length>=3&&!stop[w])words[w]=(words[w]||0)+1;});
    var top=Object.keys(words).sort(function(a,b2){return words[b2]-words[a];}).slice(0,25);
    var hay=(JSON.stringify(r)).toLowerCase();
    var hit=top.filter(function(w){return hay.indexOf(w)>=0;});
    keywords={total:top.length,hit:hit.length,missing:top.filter(function(w){return hay.indexOf(w)<0;})};
  }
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
  var align=d.template==="minimal"?"left":"center";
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
/* TXT/DOCX import: heuristic plain-text parse. First non-empty line is
   the name; email/phone/link are lifted by pattern; known headings
   start sections; bullet lines become entry bullets. Honest limit:
   structure is guessed — review every field after import. */
function parseResumeText(text){
  var lines=String(text||"").replace(/\r/g,"").split("\n");
  var r=blankResume();r.sections=[];
  var joined=lines.join("\n");
  var em=joined.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  if(em)r.basics.email=em[0];
  var ph=joined.match(/(\+?\d[\d\s-]{7,}\d)/);
  if(ph&&ph[1].replace(/\D/g,"").length>=10)r.basics.phone=ph[1].trim();
  var lk=joined.match(/(https?:\/\/[^\s]+|(?:www\.)?(?:linkedin|github)\.com\/[^\s]+)/i);
  if(lk)r.basics.link=lk[0];
  var HEADINGS={summary:"summary",profile:"summary",objective:"summary",
    experience:"experience","work experience":"experience",employment:"experience",
    education:"education",skills:"skills","technical skills":"skills",
    projects:"projects",certifications:"certifications",certificates:"certifications",
    languages:"languages",links:"links"};
  var current=null,entryCur=null,nameDone=false,titleDone=false;
  function flushEntry(){entryCur=null;}
  lines.forEach(function(raw){
    var line=raw.trim();
    if(!line)return;
    var key=line.toLowerCase().replace(/[:\-]+$/,"").trim();
    if(HEADINGS[key]&&(line.length<40)){
      current=section(HEADINGS[key]);r.sections.push(current);flushEntry();return;
    }
    if(!nameDone&&!current){r.basics.name=line.slice(0,80);nameDone=true;return;}
    if(!titleDone&&!current&&line.indexOf("@")<0&&line.length<80
       &&!/\d{7,}/.test(line)){r.basics.title=line;titleDone=true;return;}
    if(!current){current=section("summary");r.sections.push(current);}
    var kind=SECTION_TYPES[current.type].kind;
    if(kind==="text"){current.text=(current.text?current.text+" ":"")+line;return;}
    if(kind==="list"){
      current.items=(current.items?current.items+", ":"")+line.replace(/^[•\-*]\s*/,"");
      return;
    }
    if(/^[•\-*]\s+/.test(line)){
      if(!entryCur){entryCur=entry("","","","","");current.entries.push(entryCur);}
      entryCur.bullets=(entryCur.bullets?entryCur.bullets+"\n":"")+line.replace(/^[•\-*]\s+/,"");
      return;
    }
    var dateM=line.match(/(\b(?:19|20)\d{2}\b[^|]*)$/);
    entryCur=entry(line.slice(0,120),"",dateM?dateM[1].trim():"","","");
    current.entries.push(entryCur);
  });
  r.sections=r.sections.filter(function(s){
    return s.text||s.items||s.entries.some(function(e){return e.heading||e.bullets;});});
  if(!r.basics.name&&!r.sections.length)
    throw new Error("No résumé text could be read from that file.");
  if(!r.sections.length)r.sections=[section("summary")];
  return validateResume(r);
}
function docxXmlToText(xml){
  return String(xml||"")
    .replace(/<w:tab[^>]*\/>/g," ")
    .replace(/<\/w:p>/g,"\n")
    .replace(/<[^>]+>/g,"")
    .replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"')
    .replace(/&apos;/g,"'").replace(/&amp;/g,"&");
}
if(typeof window!=="undefined"){window.__BIZ5=window.__BIZ5||{};window.__BIZ5.resume={TEMPLATES:TEMPLATES,SECTION_TYPES:SECTION_TYPES,review:review,resumeText:resumeText,resumeHTML:resumeHTML,resumeLatex:resumeLatex,demoResume:demoResume,blankResume:blankResume,safePdfText:safePdfText,latexEscape:latexEscape,validateResume:validateResume,parseResumeText:parseResumeText,docxXmlToText:docxXmlToText};}
var LS_KEY="stackpile_biz5_resume_v1";
var S={r:demoResume(),remember:false,jd:"",tab:"edit"};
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
  +'<p class="rb-note"><strong>How to use:</strong> edit the sections (the starter content is fictional — replace it), pick a template and design, check the Review tab, then export PDF, DOCX or another format. Everything stays in this tab; autosave is off unless you turn it on.</p>'
  +'<div class="rb-actions"><button type="button" class="act2" id="rbDemo">Reload fictional example</button>'
  +'<button type="button" class="act2" id="rbBlank">Start blank</button></div>'
  +'<div class="rb-tabs" role="tablist" aria-label="Résumé studio">'
  +[["edit","Content"],["design","Design"],["review","Review"]].map(function(t){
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
  +'</div><p class="rb-msg" id="rbMsg" aria-live="polite"></p>'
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
  if(kw)kw.innerHTML=rev.keywords
    ?"<p class='rb-msg'>Keyword coverage: <strong>"+rev.keywords.hit+" of "+rev.keywords.total+"</strong> frequent job-description terms appear in your résumé."
      +(rev.keywords.missing.length?"<br>Missing terms to consider (only where honestly true): "+esc(rev.keywords.missing.join(", ")):"")+"</p>"
    :"<p class='rb-msg'>Paste a job description to see which of its frequent terms your résumé already covers.</p>";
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
function wire(root){
  root.addEventListener("click",function(e){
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
    if(el.id==="rbJd"){S.jd=el.value;renderAll(root);return;}
    var d=S.r.design;
    if(el.id==="rbTemplate")d.template=el.value;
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
    if(el.id==="rbImportText"){
      var f2=el.files&&el.files[0];if(!f2)return;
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
          var clean2=parseResumeText(text); /* throws before state changes */
          S.r=clean2;
          buildUI(root);save();
          msg(root,"Résumé imported from "+f2.name+" — structure was guessed from the text, so review every field before exporting.","rb-ok");
        }catch(err){msg(root,"That file could not be imported ("+(err&&err.message||err)+") — your current résumé is unchanged.","rb-err");}
      })();
    }
    if(el.id==="rbImport"){
      var f=el.files&&el.files[0];if(!f)return;
      f.text().then(function(txt){
        try{var data=JSON.parse(txt),r=(data&&typeof data==="object")?(data.r||data.resume||data):null;
          var clean=validateResume(r); /* throws before any state changes */
          S.r=clean;
          buildUI(root);save();msg(root,"Résumé imported from JSON.","rb-ok");
        }catch(err){msg(root,"That file could not be imported ("+(err&&err.message||err)+") — your current résumé is unchanged.","rb-err");}
      });
    }
  });
  function on(id,fn){var b=root.querySelector("#"+id);if(b)b.addEventListener("click",fn);}
  on("rbDemo",function(){S.r=demoResume();buildUI(root);msg(root,"Fictional example reloaded — replace every value with your own.","rb-warn");});
  on("rbBlank",function(){S.r=blankResume();buildUI(root);});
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
 desc:"Build a résumé in a layout studio: five templates (classic, modern sidebar, compact, minimal, bold band), sections you can add, remove, reorder and show or hide, design controls for colour, font, size, spacing, margins and dividers, a review panel with completeness score, ATS basics, bullet lint and optional job-description keyword coverage, a live A4 preview, accent-colour swatches plus a custom colour, and PDF, DOCX, LaTeX, JSON, HTML, plain-text and print export with JSON, TXT and DOCX import (text structure is guessed — review after import). Starter content is fictional; autosave is off unless you turn it on, and nothing is uploaded.",
 sample:"",noInput:true,widget:"resumestudio",
 extras:'<div id="rbRoot"><p class="msg">Loading the résumé studio…</p></div>',
 run:function(){var rev=review(S.r,S.jd);
   return resumeText(S.r)+"\n\n— Review: "+rev.score+"% completeness, "+rev.bullets+" bullets ("+rev.quantified+" with numbers)."
     +(rev.issues.length?" To fix: "+rev.issues.map(function(i){return i.label;}).join("; ")+".":" All completeness checks pass.");}});
})();
