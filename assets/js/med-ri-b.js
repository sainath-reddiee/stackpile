"use strict";
/* Stackpile, Medical Coding revenue-integrity tools (batch B), all browser-only:
   med-note-reader, med-audit-sampler, med-codeset-diff, med-cc-mcc-lookup.
   Reference data used: the bundled ICD-10-CM FY2027 file (window.MED_CM27, loaded with the same medLoad() loader the
   lookup tools use). Everything else (CC/MCC, HCC, old-year code sets, audit rows, notes) is supplied by the user at run
   time and kept in memory only. No patient text or audit rows are ever written to storage. */
(function(root){
if(typeof TOOLS==="undefined"||typeof document==="undefined")return;
var CAT="Medical Coding";
var M=root.MEDRIB=root.MEDRIB||{};
var OUI=(root.OFFICE&&root.OFFICE.ui)||null;

/* ------------------------------------------------------------------ shared helpers */
function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function dot(c){return c.length>3?c.slice(0,3)+"."+c.slice(3):c;}
function normCode(c){return String(c||"").toUpperCase().replace(/[^A-Z0-9]/g,"");}
function pct(x,d){return (x*100).toFixed(d==null?1:d)+"%";}
function note(msg){if(typeof toast==="function")toast(msg);}
function download(text,name,mime){
  var b=new Blob([text],{type:mime||"text/plain;charset=utf-8"});
  if(OUI&&OUI.download){OUI.download(b,name);return;}
  if(typeof dlBlob==="function"){dlBlob(b,name);return;}
  var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},2000);
}
function readBuf(file){return file.arrayBuffer?file.arrayBuffer():new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result);};r.onerror=rej;r.readAsArrayBuffer(file);});}
function readText(file){return readBuf(file).then(function(b){var t=new TextDecoder("utf-8").decode(new Uint8Array(b));return t.charCodeAt(0)===0xFEFF?t.slice(1):t;});}
/* Text or spreadsheet file to text (xlsx/xls become CSV of the first sheet). */
function readTableFile(file){
  var ext=((file.name||"").split(".").pop()||"").toLowerCase();
  if(ext==="xlsx"||ext==="xls"){
    if(!(root.OFFICE&&root.OFFICE.load))return Promise.reject(new Error("Spreadsheet support is not available here. Save the sheet as CSV and drop that instead."));
    return root.OFFICE.load("xlsx").then(function(){return readBuf(file);}).then(function(b){
      var wb=root.XLSX.read(b,{type:"array"});return root.XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]]);
    });
  }
  return readText(file);
}
function dropzone(zone,input,handler){
  if(input)input.addEventListener("change",function(){var fl=Array.prototype.slice.call(input.files||[]);try{input.value="";}catch(e){}if(fl.length)handler(fl);});
  if(zone){
    ["dragenter","dragover"].forEach(function(ev){zone.addEventListener(ev,function(e){e.preventDefault();zone.classList.add("mrb-drag");});});
    ["dragleave","drop"].forEach(function(ev){zone.addEventListener(ev,function(e){e.preventDefault();zone.classList.remove("mrb-drag");});});
    zone.addEventListener("drop",function(e){var fl=Array.prototype.slice.call((e.dataTransfer&&e.dataTransfer.files)||[]);if(fl.length)handler(fl);});
  }
}
function detectDelim(text){
  var line=(text.split(/\r?\n/).filter(function(l){return l.trim();})[0])||"";var best=",",bc=0,q=false,cnt={",":0,"\t":0,";":0,"|":0};
  for(var i=0;i<line.length;i++){var c=line[i];if(c==='"')q=!q;else if(!q&&cnt[c]!==undefined)cnt[c]++;}
  [",","\t",";","|"].forEach(function(d){if(cnt[d]>bc){bc=cnt[d];best=d;}});
  return best;
}
function parseCSV(text,delim){
  text=String(text||"").replace(/^﻿/,"");if(!delim)delim=detectDelim(text);
  var rows=[],row=[],f="",q=false,n=text.length,i,c;
  for(i=0;i<n;i++){
    c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++;}else q=false;}else f+=c;}
    else if(c==='"'&&f==="")q=true;
    else if(c===delim){row.push(f);f="";}
    else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(f);f="";rows.push(row);row=[];}
    else f+=c;
  }
  if(f!==""||row.length){row.push(f);rows.push(row);}
  return rows.filter(function(r){return r.some(function(x){return String(x).trim()!=="";});});
}
function csvCell(v){
  var s=v==null?"":String(v);
  /* spreadsheet formula guard: = @ tab CR, +2+2 / -2+2 shapes and leading-space variants;
     a plain signed number (-5, +5.25) stays numeric */
  if(/^\s*[=@\t\r]/.test(s)||(/^\s*[+\-]/.test(s)&&!/^[+\-]?\d+(\.\d+)?$/.test(s.trim())))s="'"+s;
  return /[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
}
M.csvCell=csvCell;
function toCSV(rows){return rows.map(function(r){return r.map(csvCell).join(",");}).join("\r\n")+"\r\n";}
function downloadCSV(rows,name){download("﻿"+toCSV(rows),name,"text/csv;charset=utf-8");}
M.parseCSV=parseCSV;M.toCSV=toCSV;

/* ICD-10-CM data: reuse the loader the lookup tools use (window.MED_CM27 = "code|billable|description"). */
function ensureCM(){
  if(root.MED_CM27)return Promise.resolve(root.MED_CM27);
  if(typeof medLoad==="function"&&typeof __MEDDATA_1!=="undefined")return medLoad(__MEDDATA_1,"MED_CM27");
  return Promise.reject(new Error("The bundled ICD-10-CM data is not available in this page."));
}
var CMX=null;
function cmIndex(){
  if(CMX)return CMX;
  var L=root.MED_CM27,map={},list=[],pos={};
  for(var i=0;i<L.length;i++){
    var s=L[i],a=s.indexOf("|"),b=s.indexOf("|",a+1);
    var e={c:s.slice(0,a),b:s.slice(a+1,b)==="1",d:s.slice(b+1)};
    map[e.c]=e;pos[e.c]=i;list.push(e);
  }
  CMX={map:map,list:list,pos:pos};return CMX;
}
M.cmIndex=cmIndex;

/* ------------------------------------------------------------------ registration */
var HANDLERS={};
var BANNER='<div class="mrb-warn" role="note"><b>Do not paste patient identifiers.</b> Names, MRNs, dates of birth, addresses and similar details do not belong here. Everything runs in this tab only; nothing is uploaded and nothing is saved.</div>';
function register(spec){
  var existing=typeof toolById==="function"?toolById(spec.id):null;
  if(existing&&!existing.__bundle)return;
  var extras='<div class="mrb-root" id="'+spec.widget+'Root" data-mrb="1"></div>';
  if(existing){
    existing.cat=CAT;existing.name=spec.name||existing.name;
    if(spec.desc)existing.desc=spec.desc;
    existing.widget=spec.widget;existing.noInput=true;existing.sample="";
    Object.defineProperty(existing,"extras",{value:extras,writable:true,configurable:true,enumerable:true});
    delete existing.__bundle;
  }else{
    TOOLS.push({id:spec.id,cat:CAT,name:spec.name,desc:spec.desc,widget:spec.widget,noInput:true,sample:"",
      extras:extras});
  }
  if(typeof SELF_CONTAINED_WIDGETS!=="undefined")SELF_CONTAINED_WIDGETS[spec.widget]=1;
  HANDLERS[spec.widget]=spec.mount;
}
function css(){
  if($("mrb-css"))return;
  var c=[
   ".mrb-root{display:flex;flex-direction:column;gap:12px;color:var(--ink,#26190e);font-family:'Nunito',Inter,sans-serif}",
   ".mrb-root *{box-sizing:border-box}",
   ".mrb-warn{border:2px solid #b45309;background:#fef3c7;color:#451a03;border-radius:10px;padding:8px 12px;font-size:.85rem;line-height:1.45}",
   ".mrb-assist{border:2px solid #0f766e;background:#ccfbf1;color:#042f2e;border-radius:10px;padding:8px 12px;font-size:.9rem;font-weight:800;line-height:1.45}",
   ".mrb-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}",
   ".mrb-card{border:var(--border,2px solid #26190e);border-radius:12px;background:var(--panel,#fff);padding:10px 12px;box-shadow:3px 3px 0 var(--ink,#26190e)}",
   ".mrb-card h4{margin:0 0 6px;font-size:.95rem}",
   ".mrb-grid2{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:12px;align-items:start}",
   "@media(max-width:860px){.mrb-grid2{grid-template-columns:minmax(0,1fr)}}",
   ".mrb-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}",
   ".mrb-root textarea,.mrb-root input[type=text],.mrb-root input[type=number],.mrb-root select{font:inherit;font-size:.85rem;padding:6px 8px;border:2px solid var(--ink,#26190e);border-radius:9px;background:#fff;color:#26190e;max-width:100%}",
   "html[data-theme=dark] .mrb-root textarea,html[data-theme=dark] .mrb-root input,html[data-theme=dark] .mrb-root select{background:var(--panel);color:var(--ink)}",
   ".mrb-root textarea{width:100%;min-height:150px;font-family:Consolas,monospace}",
   ".mrb-btn{font:inherit;font-size:.82rem;font-weight:800;padding:6px 11px;border:2px solid var(--ink,#26190e);border-radius:9px;background:#fff;color:#26190e;cursor:pointer;line-height:1.1}",
   ".mrb-btn:hover{background:#fde68a}.mrb-btn:focus-visible,.mrb-root :focus-visible{outline:3px solid #0d9488;outline-offset:1px}",
   ".mrb-btn.pri{background:var(--pink,#ffd1e0)}.mrb-btn[disabled]{opacity:.45;cursor:not-allowed}",
   "html[data-theme=dark] .mrb-btn{background:var(--panel);color:var(--ink)}",
   ".mrb-drop{border:3px dashed var(--ink,#26190e);border-radius:12px;padding:10px;text-align:center;font-size:.85rem;background:rgba(255,255,255,.45)}",
   ".mrb-drop.mrb-drag{background:#fef3c7}",
   ".mrb-small{font-size:.78rem;color:var(--ink-2,#6b5b48);line-height:1.45}",
   ".mrb-msg{font-size:.85rem;font-weight:700}.mrb-msg.err{color:#b3261e}.mrb-msg.ok{color:#15803d}",
   ".mrb-note{white-space:pre-wrap;word-wrap:break-word;line-height:1.9;font-size:.92rem;border:2px solid var(--ink,#26190e);border-radius:10px;padding:10px;background:#fffdf7;color:#26190e;min-height:120px;max-height:60vh;overflow:auto}",
   ".mrb-note span{border-radius:4px;padding:1px 2px;color:#26190e}",
   ".mrb-h{background:#bbf7d0;cursor:pointer;border-bottom:2px solid #15803d}",
   ".mrb-h.neg{background:#fecaca;text-decoration:line-through;text-decoration-thickness:2px;border-bottom-color:#b91c1c}",
   ".mrb-h.unc{background:#fde68a;border-bottom:2px dashed #b45309}",
   ".mrb-h.fam,.mrb-h.hist{background:#e5e7eb;border-bottom:2px dotted #4b5563}",
   ".mrb-h.sel{outline:3px solid #1d4ed8;outline-offset:1px}",
   ".mrb-p{background:#e9d5ff;border-bottom:2px solid #7e22ce;cursor:pointer}",
   ".mrb-lat{background:#bfdbfe;border-bottom:2px solid #1d4ed8}",
   ".mrb-acu{background:#fed7aa;border-bottom:2px solid #c2410c}",
   ".mrb-tneg{background:#fca5a5;font-weight:800}.mrb-tunc{background:#fcd34d;font-weight:800}.mrb-thist,.mrb-tfam{background:#d1d5db;font-weight:800}",
   ".mrb-ab{border-bottom:1px dotted #0f766e;cursor:help}.mrb-ab.amb{background:#fef9c3;border-bottom:2px dotted #a16207}",
   ".mrb-dnu{background:#fff;outline:2px solid #dc2626;color:#991b1b!important;font-weight:800}",
   ".mrb-legend{display:flex;flex-wrap:wrap;gap:6px;font-size:.78rem}.mrb-legend span{padding:2px 8px;border-radius:12px;color:#26190e}",
   ".mrb-cand{border:1px solid rgba(0,0,0,.25);border-radius:8px;padding:6px 8px;margin:6px 0;background:rgba(255,255,255,.5);font-size:.84rem;line-height:1.4}",
   "html[data-theme=dark] .mrb-cand{background:rgba(0,0,0,.2)}",
   ".mrb-badge{display:inline-block;font-size:.7rem;font-weight:800;padding:1px 7px;border-radius:10px;margin-left:4px;border:1px solid #26190e;color:#26190e;background:#fff}",
   ".mrb-badge.g{background:#bbf7d0}.mrb-badge.y{background:#fde68a}.mrb-badge.r{background:#fecaca}",
   ".mrb-tbl{border-collapse:collapse;width:100%;font-size:.8rem}.mrb-tbl th,.mrb-tbl td{border:1px solid rgba(0,0,0,.3);padding:4px 6px;text-align:left;vertical-align:top}.mrb-tbl th{background:#f3ead8;color:#26190e;position:sticky;top:0}",
   "html[data-theme=dark] .mrb-tbl th{background:#3a3226;color:#f5ecdc}",
   ".mrb-scroll{overflow:auto;max-height:60vh;border:1px solid rgba(0,0,0,.25);border-radius:8px}",
   ".mrb-kpi{display:flex;flex-wrap:wrap;gap:10px}.mrb-kpi div{border:2px solid var(--ink,#26190e);border-radius:10px;padding:6px 12px;background:#fff;color:#26190e;min-width:130px}.mrb-kpi b{display:block;font-size:1.25rem}",
   ".mrb-bar-row{display:flex;align-items:center;gap:6px;font-size:.78rem;margin:3px 0}.mrb-bar-row .lbl{width:210px;flex:none}.mrb-bar-row .trk{flex:1;background:rgba(0,0,0,.1);border-radius:5px;height:14px;position:relative}.mrb-bar-row .fill{background:#0d9488;height:100%;border-radius:5px}",
   ".mrb-good{color:#15803d;font-weight:800}.mrb-bad{color:#b3261e;font-weight:800}",
   ".mrb-row-ok td{background:rgba(187,247,208,.35)}.mrb-row-bad td{background:rgba(254,202,202,.35)}",
   ".mrb-cell select{display:block;width:100%;margin-bottom:2px;font-size:.74rem;padding:2px 3px}",
   ".mrb-steps{margin:0;padding-left:1.2em;font-size:.82rem;line-height:1.5}"
  ].join("\n");
  var st=document.createElement("style");st.id="mrb-css";st.textContent=c;document.head.appendChild(st);
}
if(typeof initWidget==="function"){
  var origInit=initWidget;
  initWidget=function(){
    origInit();
    try{
      if(typeof activeTool!=="undefined"&&activeTool&&activeTool.widget&&HANDLERS[activeTool.widget]){
        css();var el=$(activeTool.widget+"Root");if(el){el.innerHTML="";HANDLERS[activeTool.widget](el);}
      }
    }catch(e){if(typeof console!=="undefined")console.error("med-ri-b widget failed:",e);}
  };
}

/* ================================================================== 1. CLINICAL NOTE READER */
var STOP={};("a an the of in on at to for by and or due is are was were be been being has have had having this that these those it its as from into per via not no nor if than then there their they he she his her patient pt pts pt's who whom which also both either neither any each other others unspecified specified nec nos denies denied denying negative absent probable probably suspected suspect likely unlikely possible possibly versus vs rule ruled history hx family mother father sister brother".split(" ")).forEach(function(w){STOP[w]=1;});
/* words that may not start or end a matched term (function words, boilerplate and context triggers) */
var EDGE={};Object.keys(STOP).forEach(function(w){EDGE[w]=1;});EDGE["with"]=1;EDGE["without"]=1;
"but however although though except yet whereas while otherwise which now currently today scheduled".split(" ").forEach(function(w){EDGE[w]=1;});
/* generic words and body parts that are too common to be a term on their own (they can still sit inside a phrase) */
var NOISE={};("acute chronic subacute left right bilateral lateral medial anterior posterior upper lower proximal distal initial subsequent sequela encounter site part area region level stage grade type form status use user usage test testing screening care service services procedure surgery surgical operation operative postoperative postprocedural intraoperative complication complications condition conditions disease diseases disorder disorders syndrome symptom symptoms problem problems issue injury injuries normal stable improved improving worse worsening better mild moderate severe history patient patients medication medications treatment therapy exam examination visit follow followup plan assessment present presents presenting admitted admission discharge discharged noted reports reported states stated evidence sign signs time day days week weeks month months year years old new first second one two three four five six seven eight nine ten with without due other unspecified specified knee hip shoulder ankle foot feet hand hands arm arms leg legs head neck back chest abdomen abdominal heart lung lungs kidney kidneys liver brain eye eyes ear ears nose skin bone bones joint joints muscle muscles artery arteries vein veins blood urine stool breast mouth tooth teeth throat face finger fingers toe toes wrist elbow spine pelvis thigh lip tongue lobe lobes insulin synthetic example".split(" ")).forEach(function(w){NOISE[w]=1;});
var ANAT={};"knee hip shoulder ankle foot feet hand hands arm arms leg legs head neck back chest abdomen abdominal heart lung lungs kidney kidneys liver brain eye eyes ear ears nose skin bone bones joint joints muscle muscles artery arteries vein veins breast mouth tooth teeth throat face finger fingers toe toes wrist elbow spine pelvis thigh lip tongue lobe lobes".split(" ").forEach(function(w){ANAT[w]=1;});
var SYN=[[/\bcancers?\b/gi,"malignant neoplasm"],[/\bheart attack\b/gi,"myocardial infarction"],[/\bhigh blood pressure\b/gi,"hypertension"],[/\bbroken\b/gi,"fracture"]];
function applySyn(s){SYN.forEach(function(x){s=String(s).replace(x[0],x[1]);});return s;}
function stem(w){
  w=w.toLowerCase();var n=w.length;
  if(n>4&&w.slice(-3)==="ies")return w.slice(0,-3)+"y";
  if(n>3&&w.charAt(n-1)==="s"&&!/(ss|us|is|os)$/.test(w))return w.slice(0,-1);
  return w;
}
M.stem=stem;
function wordsOf(s){return String(s).toLowerCase().match(/[a-z0-9]+/g)||[];}

/* ---- curated abbreviation list (written for this tool; verify against your facility policy) ----
   format: KEY|meaning;meaning|q=phrase used to look up ICD-10-CM descriptions|n=note|d=Joint Commission Do Not Use text */
var ABBR_SRC=[
"HTN|hypertension|q=hypertension","CAD|coronary artery disease|q=coronary artery disease","CHF|congestive heart failure|q=heart failure","HF|heart failure|q=heart failure",
"HFrEF|heart failure with reduced ejection fraction|q=heart failure","HFpEF|heart failure with preserved ejection fraction|q=heart failure",
"AFib|atrial fibrillation|q=atrial fibrillation","AF|atrial fibrillation;amniotic fluid","MI|myocardial infarction;mitral insufficiency",
"STEMI|ST-elevation myocardial infarction|q=myocardial infarction","NSTEMI|non-ST-elevation myocardial infarction|q=myocardial infarction","ACS|acute coronary syndrome|q=acute coronary syndrome",
"PVD|peripheral vascular disease|q=peripheral vascular disease","PAD|peripheral artery disease|q=peripheral artery disease","DVT|deep vein thrombosis|q=deep vein thrombosis",
"PE|pulmonary embolism;physical examination;pleural effusion","CVA|cerebrovascular accident;costovertebral angle","TIA|transient ischemic attack|q=transient ischemic attack",
"LVH|left ventricular hypertrophy|q=left ventricular hypertrophy","EF|ejection fraction","LVEF|left ventricular ejection fraction","SVT|supraventricular tachycardia|q=supraventricular tachycardia",
"VT|ventricular tachycardia","VF|ventricular fibrillation","PVC|premature ventricular contraction","PAC|premature atrial contraction;pulmonary artery catheter",
"LBBB|left bundle branch block","RBBB|right bundle branch block","JVD|jugular venous distension","NSR|normal sinus rhythm","RRR|regular rate and rhythm",
"CABG|coronary artery bypass graft","PCI|percutaneous coronary intervention","PTCA|percutaneous transluminal coronary angioplasty",
"AS|aortic stenosis;ankylosing spondylitis;left ear","MR|mitral regurgitation;magnetic resonance","AR|aortic regurgitation;allergic rhinitis","TR|tricuspid regurgitation",
"MS|multiple sclerosis;mitral stenosis;morphine sulfate;magnesium sulfate;musculoskeletal;mental status|d=Joint Commission Do Not Use: can be mistaken for morphine sulfate or magnesium sulfate. Write out the full name.",
"MSO4|morphine sulfate|d=Joint Commission Do Not Use: can be mistaken for magnesium sulfate. Write out morphine sulfate.",
"MgSO4|magnesium sulfate|d=Joint Commission Do Not Use: can be mistaken for morphine sulfate. Write out magnesium sulfate.",
"COPD|chronic obstructive pulmonary disease|q=chronic obstructive pulmonary disease","SOB|shortness of breath|q=shortness of breath","DOE|dyspnea on exertion","OSA|obstructive sleep apnea|q=obstructive sleep apnea",
"ARDS|acute respiratory distress syndrome|q=acute respiratory distress syndrome","URI|upper respiratory infection|q=upper respiratory infection","PNA|pneumonia|q=pneumonia","CAP|community-acquired pneumonia|q=pneumonia",
"HAP|hospital-acquired pneumonia","VAP|ventilator-associated pneumonia","ARF|acute renal failure;acute respiratory failure","RF|rheumatoid factor;renal failure;respiratory failure;rheumatic fever",
"CTA|clear to auscultation;CT angiography","PFT|pulmonary function test","ABG|arterial blood gas","CXR|chest x-ray","TB|tuberculosis|q=tuberculosis","RA|rheumatoid arthritis;right atrium;room air",
"CKD|chronic kidney disease|q=chronic kidney disease","ESRD|end-stage renal disease|q=end stage renal disease","AKI|acute kidney injury|q=acute kidney failure|n=Looked up under the ICD-10-CM wording 'acute kidney failure'; confirm in the Alphabetic Index.",
"CRF|chronic renal failure","UTI|urinary tract infection|q=urinary tract infection","BPH|benign prostatic hyperplasia|q=benign prostatic hyperplasia","UA|urinalysis",
"HD|hemodialysis;heart disease;Huntington disease","PD|Parkinson disease;peritoneal dialysis;principal diagnosis","Cr|creatinine","BUN|blood urea nitrogen","GFR|glomerular filtration rate",
"GERD|gastroesophageal reflux disease|q=gastro-esophageal reflux disease","IBS|irritable bowel syndrome|q=irritable bowel syndrome","IBD|inflammatory bowel disease|q=inflammatory bowel disease",
"N/V|nausea and vomiting","LFTs|liver function tests","EGD|esophagogastroduodenoscopy","ERCP|endoscopic retrograde cholangiopancreatography","NPO|nothing by mouth",
"RUQ|right upper quadrant","LUQ|left upper quadrant","RLQ|right lower quadrant","LLQ|left lower quadrant",
"T2DM|type 2 diabetes mellitus|q=type 2 diabetes mellitus","T1DM|type 1 diabetes mellitus|q=type 1 diabetes mellitus","DM2|type 2 diabetes mellitus|q=type 2 diabetes mellitus|n=In neurology DM2 can also mean myotonic dystrophy type 2.",
"DM|diabetes mellitus;dermatomyositis;diastolic murmur","DKA|diabetic ketoacidosis|q=diabetic ketoacidosis","HbA1c|glycated hemoglobin","A1c|glycated hemoglobin","TSH|thyroid-stimulating hormone",
"HLD|hyperlipidemia|q=hyperlipidemia","BMI|body mass index","ALS|amyotrophic lateral sclerosis|q=amyotrophic lateral sclerosis","MG|myasthenia gravis;milligram",
"LOC|loss of consciousness;level of consciousness","GCS|Glasgow Coma Scale","TBI|traumatic brain injury","SAH|subarachnoid hemorrhage|q=subarachnoid hemorrhage","ICH|intracranial hemorrhage|q=intracranial hemorrhage",
"CP|chest pain;cerebral palsy","HA|headache","EEG|electroencephalogram","EMG|electromyography","LP|lumbar puncture","AMS|altered mental status|q=altered mental status","A&O|alert and oriented",
"CA|cancer;carcinoma;calcium;cardiac arrest","PT|patient;physical therapy;prothrombin time","INR|international normalized ratio","CBC|complete blood count","WBC|white blood cell count",
"Hgb|hemoglobin","Hct|hematocrit","PLT|platelets","CLL|chronic lymphocytic leukemia|q=chronic lymphocytic leukemia","AML|acute myeloid leukemia|q=acute myeloid leukemia","CML|chronic myeloid leukemia|q=chronic myeloid leukemia",
"NHL|non-Hodgkin lymphoma","XRT|radiation therapy","BMT|bone marrow transplant","mets|metastases",
"MRSA|methicillin-resistant Staphylococcus aureus|q=methicillin resistant staphylococcus aureus","VRE|vancomycin-resistant enterococcus","HIV|human immunodeficiency virus","AIDS|acquired immunodeficiency syndrome",
"CDI|Clostridioides difficile infection;clinical documentation integrity","SSI|surgical site infection","SIRS|systemic inflammatory response syndrome",
"OA|osteoarthritis|q=osteoarthritis","TKA|total knee arthroplasty","THA|total hip arthroplasty","ORIF|open reduction internal fixation","ROM|range of motion","WBAT|weight bearing as tolerated","NWB|non-weight bearing",
"LE|lower extremity","UE|upper extremity","RLE|right lower extremity","LLE|left lower extremity","RUE|right upper extremity","LUE|left upper extremity","BKA|below-knee amputation","AKA|above-knee amputation",
"DJD|degenerative joint disease|q=osteoarthritis|n=Looked up as osteoarthritis (the Index directs degenerative joint disease there); confirm.","LBP|low back pain|q=low back pain","Fx|fracture|q=fracture",
"LMP|last menstrual period","EDD|estimated due date","GA|gestational age","PROM|premature rupture of membranes;passive range of motion","SVD|spontaneous vaginal delivery","D&C|dilation and curettage",
"MDD|major depressive disorder|q=major depressive disorder","GAD|generalized anxiety disorder|q=generalized anxiety disorder","PTSD|post-traumatic stress disorder|q=post-traumatic stress disorder",
"ADHD|attention-deficit hyperactivity disorder|q=attention deficit hyperactivity disorder","OCD|obsessive-compulsive disorder|q=obsessive compulsive disorder","EtOH|alcohol (ethyl alcohol)",
"SI|suicidal ideation;sacroiliac|q=suicidal ideation","HI|homicidal ideation","AMA|against medical advice;advanced maternal age","ED|emergency department;erectile dysfunction","ER|emergency room;estrogen receptor",
"HPI|history of present illness","PMH|past medical history","PSH|past surgical history","FH|family history","SH|social history","ROS|review of systems","CC|chief complaint;complication or comorbidity;cubic centimeter",
"A/P|assessment and plan","Dx|diagnosis","Rx|prescription;treatment","Tx|treatment","Hx|history","Sx|symptoms","Bx|biopsy","s/p|status post","h/o|history of","c/o|complains of","w/u|work-up","f/u|follow-up",
"d/c|discharge;discontinue","w/o|without","r/o|rule out","NKDA|no known drug allergies","NAD|no acute distress","WNL|within normal limits","WDWN|well-developed, well-nourished",
"PERRLA|pupils equal, round, reactive to light and accommodation","EOMI|extraocular movements intact","BP|blood pressure","HR|heart rate","RR|respiratory rate","SpO2|peripheral oxygen saturation",
"I&O|intake and output","ADLs|activities of daily living","HOB|head of bed","DNR|do not resuscitate","DNI|do not intubate","POA|present on admission","LOS|length of stay","PCP|primary care provider or physician",
"PDx|principal diagnosis","PACU|post-anesthesia care unit","ICU|intensive care unit","NICU|neonatal intensive care unit","CCU|cardiac care unit","IP|inpatient","OP|outpatient;operative",
"BID|twice daily","TID|three times daily","QID|four times daily",
"QD|once daily|d=Joint Commission Do Not Use: can be mistaken for QID or OD. Write 'daily' or 'every day'.",
"QOD|every other day|d=Joint Commission Do Not Use: can be mistaken for QD or QID. Write 'every other day'.",
"QHS|every night at bedtime","PRN|as needed","STAT|immediately","PO|by mouth","IV|intravenous","IM|intramuscular","SQ|subcutaneous","SC|subcutaneous","SL|sublingual","PR|per rectum",
"IU|international unit|d=Joint Commission Do Not Use: can be mistaken for IV or the number 10. Write 'international unit'.",
"OD|right eye;once daily;overdose","OS|left eye","OU|both eyes","HS|at bedtime;half-strength","gtt|drops;drip",
"ECG|electrocardiogram","EKG|electrocardiogram","TEE|transesophageal echocardiogram","CT|computed tomography","MRI|magnetic resonance imaging","KUB|kidneys, ureters, bladder (abdominal x-ray)",
"TURP|transurethral resection of the prostate","I&D|incision and drainage","PEG|percutaneous endoscopic gastrostomy","TPN|total parenteral nutrition","NG|nasogastric","CVC|central venous catheter",
"PICC|peripherally inserted central catheter","ICD|implantable cardioverter-defibrillator;International Classification of Diseases","CPR|cardiopulmonary resuscitation","ROSC|return of spontaneous circulation",
"ECMO|extracorporeal membrane oxygenation","CRRT|continuous renal replacement therapy","BiPAP|bilevel positive airway pressure","CPAP|continuous positive airway pressure","ETT|endotracheal tube",
"DRG|diagnosis-related group","MCC|major complication or comorbidity","HCC|hierarchical condition category","RAF|risk adjustment factor","E/M|evaluation and management","HAC|hospital-acquired condition",
"PSI|patient safety indicator","NCCI|National Correct Coding Initiative","MUE|medically unlikely edit","NOS|not otherwise specified","NEC|not elsewhere classified"
];
var CLASH={PAD:1,PEG:1,BUN:1,ROM:1,CAP:1,CAD:1,STAT:0};
var ABBR=[],ABBR_BY={};
ABBR_SRC.forEach(function(line){
  var p=line.split("|"),e={k:p[0],m:p[1].split(";"),q:"",n:"",d:""};
  for(var i=2;i<p.length;i++){var kv=/^([qnd])=(.*)$/.exec(p[i]);if(kv)e[kv[1]]=kv[2];}
  e.amb=e.m.length>1;
  e.lowerOk=/[\/&]/.test(e.k)||(e.k.length>=3&&!CLASH[e.k.toUpperCase()]);
  ABBR.push(e);var lk=e.k.toLowerCase();(ABBR_BY[lk]=ABBR_BY[lk]||[]).push(e);
});
function abbrFor(raw){
  var arr=ABBR_BY[raw.toLowerCase()];if(!arr)return null;
  for(var i=0;i<arr.length;i++){
    var e=arr[i];
    if(raw===e.k||(raw===raw.toUpperCase()&&raw.toUpperCase()===e.k.toUpperCase())||(e.lowerOk&&raw.toLowerCase()===e.k.toLowerCase()))return e;
  }
  return null;
}
M.abbreviations=ABBR;M.abbrFor=abbrFor;

/* ---- tokenizer ---- */
var TOK_RE=/(?:w\/o|s\/p|h\/o|r\/o|c\/o|n\/v|b\/l|d\/c|f\/u|w\/u|a\/p|e\/m|a&o|i&o|i&d|d&c)(?![A-Za-z0-9])|[A-Za-z0-9]+(?:'[A-Za-z]+)?(?:\.\d+)?/gi;
function tokenize(text){
  var toks=[],m,cl=0,sg=0,prevEnd=0,re=new RegExp(TOK_RE.source,"gi");
  while((m=re.exec(text))){
    var gap=text.slice(prevEnd,m.index);
    if(toks.length){
      if(/[.;\n!?]/.test(gap))cl++;
      if(/[.;\n!?,:()\[\]\/|]/.test(gap))sg++;
    }
    var raw=m[0],lw=raw.toLowerCase().replace(/'/g,"");
    var t={raw:raw,lw:lw,st:stem(lw),s:m.index,e:m.index+raw.length,cl:cl,sg:sg};
    var ab=abbrFor(raw);if(ab)t.abbr=ab;
    toks.push(t);prevEnd=t.e;
  }
  return toks;
}
M.tokenize=tokenize;

/* ---- context triggers: negation, uncertainty, history, family ---- */
var TRIG_SRC={
 neg:{pre:"no|not|denies|denied|denying|without|w/o|negative for|neg for|no evidence of|no sign of|no signs of|no history of|free of|absence of|absent|never had|doesnt|dont|didnt|isnt|wasnt|arent|werent|hasnt",
      post:"ruled out|excluded|negative|not seen|not present|not found|not detected|absent"},
 unc:{pre:"probable|probably|suspected|suspect|suspicious for|likely|possible|possibly|rule out|r/o|versus|vs|concern for|concerning for|question of|questionable|consistent with|compatible with|suggestive of|indicative of|differential|evaluate for|assess for|working diagnosis|presumed|presumptive|cannot rule out|cant rule out|unlikely|may have|might have|could be|appears to be",
      post:"suspected|is suspected|likely|probable|possible|unlikely|cannot be excluded|cannot be ruled out|can not be ruled out|not ruled out|not excluded|versus|vs"},
 fam:{pre:"family history of|fh of|fhx of|fhx|fh|mother|father|sister|brother|grandmother|grandfather|aunt|uncle|maternal|paternal|sibling|siblings|parent|parents|mom|dad",post:""},
 hist:{pre:"history of|hx of|h/o|s/p|status post|personal history of|past history of|remote history of|prior history of",post:""}
};
var TERM_STRONG={},TERM_WEAK={};
"but however although though except yet whereas while otherwise which".split(" ").forEach(function(w){TERM_STRONG[w]=1;});
"reports reported complains complaining endorses admits presents has have".split(" ").forEach(function(w){TERM_WEAK[w]=1;});
var TRIGS=[],TRIG_FIRST={},TRIGWORDS={};
(function(){
  Object.keys(TRIG_SRC).forEach(function(cat){
    var seen={};
    ["pre","post"].forEach(function(dir){
      TRIG_SRC[cat][dir].split("|").forEach(function(ph){
        if(!ph)return;var key=cat+"|"+ph;
        var tr=seen[key];
        if(tr){tr.dir="both";return;}
        tr={cat:cat,dir:dir,words:ph.split(" ")};seen[key]=tr;TRIGS.push(tr);
        ph.split(" ").forEach(function(w){TRIGWORDS[w]=1;});
      });
    });
  });
  TRIGS.sort(function(a,b){return b.words.length-a.words.length;});
  TRIGS.forEach(function(t){(TRIG_FIRST[t.words[0]]=TRIG_FIRST[t.words[0]]||[]).push(t);});
  /* words that are triggers never start or end a matched term */
  Object.keys(TRIGWORDS).forEach(function(w){EDGE[w]=1;});
})();
var LAT={left:"left",right:"right",bilateral:"bilateral",bilaterally:"bilateral",bilat:"bilateral","b/l":"bilateral",lt:"left",rt:"right"};
var ACU1={acute:"acute",chronic:"chronic",subacute:"subacute"};
function findTriggers(toks){
  var out=[],i=0;
  while(i<toks.length){
    var cands=TRIG_FIRST[toks[i].lw],hit=null;
    if(cands)for(var c=0;c<cands.length&&!hit;c++){
      var tr=cands[c],ok=true;
      for(var k=0;k<tr.words.length;k++){var t=toks[i+k];if(!t||t.lw!==tr.words[k]||t.cl!==toks[i].cl){ok=false;break;}}
      if(ok)hit=tr;
    }
    if(hit){out.push({cat:hit.cat,dir:hit.dir,t0:i,t1:i+hit.words.length-1,text:hit.words.join(" ")});i+=hit.words.length;}
    else i++;
  }
  return out;
}
var TERM_NOW={}; "now currently today presents presenting admitted".split(" ").forEach(function(w){TERM_NOW[w]=1;});
function termBetween(toks,from,to,cat){
  for(var i=from;i<=to;i++){
    var w=toks[i].lw;
    if(TERM_STRONG[w])return true;
    if((cat==="neg"||cat==="unc")&&TERM_WEAK[w])return true;
    /* "History of diabetes, now with hyperglycemia": the present-tense turn ends history/family scope */
    if((cat==="hist"||cat==="fam")&&TERM_NOW[w])return true;
  }
  return false;
}
/* Scope in tokens. Negation/history/family run across comma lists in one sentence
   ("Denies chest pain, shortness of breath, nausea, vomiting, fever, or cough"),
   bounded by the sentence (cl) and the terminators above. */
var SCOPE={neg:20,unc:12,fam:16,hist:16};
/* Context flags for the token range [a,b]. */
function flagsFor(toks,trigs,a,b,text){
  var best={neg:null,unc:null,fam:null,hist:null};
  trigs.forEach(function(tr){
    if(tr.t1>=a&&tr.t0<=b)return;                       /* trigger inside the term itself */
    var dist=-1,scope=SCOPE[tr.cat]||8;
    if(tr.t1<a&&tr.dir!=="post"){
      if(a-tr.t1<=scope&&toks[tr.t1].cl===toks[a].cl&&!termBetween(toks,tr.t1+1,a-1,tr.cat))dist=a-tr.t1;
    }
    if(dist<0&&tr.t0>b&&tr.dir!=="pre"){
      if(tr.t0-b<=scope&&toks[tr.t0].cl===toks[b].cl&&!termBetween(toks,b+1,tr.t0-1,tr.cat))dist=tr.t0-b;
    }
    if(dist<0)return;
    var key=tr.cat;var cur=best[key];if(!cur||dist<cur.dist)best[key]={dist:dist,text:tr.text};
  });
  /* negation and uncertainty are exclusive: the nearest trigger decides */
  if(best.neg&&best.unc){if(best.neg.dist<=best.unc.dist)best.unc=null;else best.neg=null;}
  var q=false;
  if(text!=null){q=/\?\s*$/.test(text.slice(Math.max(0,toks[a].s-4),toks[a].s));}
  var r={neg:!!best.neg,unc:!!best.unc||(q&&!best.neg),fam:!!best.fam,hist:!!best.hist,trig:[]};
  ["neg","unc","fam","hist"].forEach(function(k){if(best[k])r.trig.push(best[k].text);});
  if(q&&!best.unc&&!best.neg)r.trig.push("?");
  return r;
}
function attrsFor(toks,a,b){
  var lo=a,hi=b,cl=toks[a].cl,lat=[],acu=[],i;
  while(lo>0&&a-lo<4&&toks[lo-1].cl===cl)lo--;
  while(hi<toks.length-1&&hi-b<3&&toks[hi+1].cl===cl)hi++;
  for(i=lo;i<=hi;i++){
    var w=toks[i].lw;
    if(LAT[w]&&lat.indexOf(LAT[w])<0)lat.push(LAT[w]);
    if(w==="acute"&&toks[i+1]&&toks[i+1].lw==="on"&&toks[i+2]&&toks[i+2].lw==="chronic"&&i+2<=hi+2){if(acu.indexOf("acute on chronic")<0)acu.push("acute on chronic");i+=2;continue;}
    if(ACU1[w]&&acu.indexOf(ACU1[w])<0)acu.push(ACU1[w]);
  }
  if(acu.indexOf("acute on chronic")>=0)acu=acu.filter(function(x){return x==="acute on chronic";});
  return {lat:lat,acu:acu};
}
/* Context for a character range of free text (used by the tests and by the term finder). */
function tagRange(text,s,e){
  var toks=tokenize(text),a=-1,b=-1;
  toks.forEach(function(t,i){if(t.e>s&&t.s<e){if(a<0)a=i;b=i;}});
  if(a<0)return null;
  var f=flagsFor(toks,findTriggers(toks),a,b,text),at=attrsFor(toks,a,b);
  return {neg:f.neg,unc:f.unc,fam:f.fam,hist:f.hist,trig:f.trig,lat:at.lat,acu:at.acu};
}
M.tagRange=tagRange;

/* ---- ICD-10-CM description index (inverted index + phrase n-gram sets), built once per tab ---- */
var NI=null;
function buildNoteIndex(){
  if(NI)return NI;
  var cx=cmIndex(),L=cx.list,n=L.length,post=Object.create(null),P1=new Set(),P2=new Set(),P3=new Set(),dl=new Uint8Array(n);
  for(var i=0;i<n;i++){
    var tk=wordsOf(L[i].d),st=new Array(tk.length),j;
    dl[i]=Math.min(255,tk.length);
    for(j=0;j<tk.length;j++)st[j]=stem(tk[j]);
    for(j=0;j<st.length;j++){
      var w=st[j];P1.add(w);
      if(!(STOP[tk[j]])){var pl=post[w];if(!pl)post[w]=[i];else if(pl[pl.length-1]!==i)pl.push(i);}
      if(j+1<st.length)P2.add(w+" "+st[j+1]);
      if(j+2<st.length)P3.add(w+" "+st[j+1]+" "+st[j+2]);
    }
  }
  var idf={};Object.keys(post).forEach(function(w){idf[w]=Math.log(1+n/post[w].length);});
  NI={n:n,post:post,idf:idf,P1:P1,P2:P2,P3:P3,dl:dl,acc:new Float32Array(n),cx:cx};
  return NI;
}
M.buildNoteIndex=buildNoteIndex;
function contentStems(s){
  var out=[];wordsOf(s).forEach(function(w){if(!STOP[w])out.push(stem(w));});return out;
}
function childInfo(cx,code){
  var p=cx.pos[code],kids=0,bill=0;
  if(p==null)return {kids:0,bill:0};
  for(var i=p+1;i<cx.list.length&&cx.list[i].c.length>code.length&&cx.list[i].c.indexOf(code)===0;i++){kids++;if(cx.list[i].b)bill++;}
  return {kids:kids,bill:bill};
}
/* Ranked candidate ICD-10-CM entries for a phrase. opts: {lat:[...],acu:[...],billableOnly:bool,limit:n} */
function candidates(phrase,opts){
  opts=opts||{};var I=buildNoteIndex(),limit=opts.limit||10;
  var neutral={};
  (opts.lat||[]).forEach(function(l){neutral[l]=1;});
  (opts.acu||[]).forEach(function(a){a.split(" ").forEach(function(x){if(x!=="on")neutral[x]=1;});});
  var qs=contentStems(applySyn(phrase)).filter(function(w){return !neutral[w];}),uniq=[];qs.forEach(function(w){if(I.post[w]&&uniq.indexOf(w)<0)uniq.push(w);});
  if(!uniq.length)return [];
  var qW=0;uniq.forEach(function(w){qW+=I.idf[w];});
  var touched=[],acc=I.acc;
  uniq.forEach(function(w){var pl=I.post[w],id=I.idf[w];for(var k=0;k<pl.length;k++){var d=pl[k];if(acc[d]===0)touched.push(d);acc[d]+=id;}});
  var min=uniq.length===1?0:qW*0.5,pool=[];
  for(var t=0;t<touched.length;t++){var d=touched[t];if(acc[d]>=min)pool.push(d);}
  pool.sort(function(a,b){return (acc[b]-acc[a])||(I.dl[a]-I.dl[b])||(a-b);});
  pool=pool.slice(0,600);
  var qJoin=" "+qs.join(" ")+" ",out=[];
  pool.forEach(function(d){
    var e=I.cx.list[d];if(opts.billableOnly&&!e.b)return;
    var ds=contentStems(e.d).filter(function(w){return !neutral[w]&&!(opts.lat&&opts.lat.length&&/^(left|right|bilateral|unilateral)$/.test(w))&&!(opts.acu&&opts.acu.length&&/^(acute|chronic|subacute)$/.test(w));}),seen={},dW=0;
    ds.forEach(function(w){if(!seen[w]){seen[w]=1;dW+=I.idf[w]||0;}});
    var mW=acc[d],rec=mW/qW,prec=dW?mW/dW:0;
    var score=0.55*rec+0.45*prec;
    if(qs.length>1&&(" "+ds.join(" ")+" ").indexOf(qJoin)>=0)score+=0.15;
    var low=e.d.toLowerCase();
    /* Ranking for bare/common terms: the plain unspecified or category code should beat
       family-history, maternal, congenital and "other" variants the note never mentioned. */
    var qSet={};qs.forEach(function(w){qSet[w]=1;});
    if(ds.join(" ")===qs.join(" "))score+=0.3;                       /* exact description */
    else if(ds.slice(0,qs.length).join(" ")===qs.join(" "))score+=0.12; /* description starts with the phrase */
    if(e.b)score+=0.08;
    score-=Math.max(0,e.c.length-3)*0.012;                          /* shorter (less specific) code first for a bare term */
    if(/unspecified/.test(low)&&!qSet.unspecified)score+=0.1;
    if(/without complication/.test(low)&&!qSet.complication)score+=0.2;
    if(/family history/.test(low)&&!qSet.family)score-=0.4;
    if(/personal history/.test(low)&&!qSet.personal)score-=0.35;
    if(/\bmaternal\b/.test(low)&&!qSet.maternal)score-=0.35;
    if(/\bcongenital\b/.test(low)&&!qSet.congenital)score-=0.3;
    if(/\bother\b/.test(low)&&!qSet.other)score-=0.3;
    if(/\bsecondary\b/.test(low)&&!qSet.secondary)score-=0.25;
    if(/pregnancy|childbirth|puerperium|postpartum/.test(low)&&!qSet.pregnancy&&!qSet.childbirth&&!qSet.puerperium&&!qSet.postpartum)score-=0.45;
    if(/postprocedural|postoperative/.test(low)&&!qSet.postprocedural&&!qSet.postoperative)score-=0.3;
    if(/neonatal|newborn/.test(low)&&!qSet.neonatal&&!qSet.newborn)score-=0.35;
    /* bare common terms: the unspecified/default code a coder expects first (suggestion only) */
    var bare={"hypertension":"I10","diabetes":"E119","pneumonia":"J189","cancer":"C801","malignant neoplasm":"C801"};
    if(bare[qs.join(" ")]===e.c)score+=0.6;
    if(/screening|encounter for/.test(low)&&!qSet.screening&&!qSet.encounter)score-=0.25;
    (opts.lat||[]).forEach(function(l){
      if(new RegExp("\\b"+l+"\\b").test(low))score+=0.12;
      else if((l==="left"&&/\bright\b/.test(low))||(l==="right"&&/\bleft\b/.test(low))||(l!=="bilateral"&&/\bbilateral\b/.test(low)))score-=0.3;
    });
    (opts.acu||[]).forEach(function(a){
      if(a==="acute on chronic"){if(/acute/.test(low)&&/chronic/.test(low))score+=0.12;}
      else if(low.indexOf(a)>=0)score+=0.12;
      else if((a==="acute"&&/chronic/.test(low))||(a==="chronic"&&/acute/.test(low)))score-=0.1;
    });
    out.push({code:e.c,dot:dot(e.c),desc:e.d,billable:e.b,score:score});
  });
  for(var z=0;z<touched.length;z++)acc[touched[z]]=0;
  out.sort(function(a,b){return (b.score-a.score)||((b.billable?1:0)-(a.billable?1:0))||(a.code.length-b.code.length)||(a.code<b.code?-1:1);});
  out=out.slice(0,limit);
  out.forEach(function(c){var ci=childInfo(I.cx,c.code);c.kids=ci.kids;c.kidsBillable=ci.bill;});
  return out;
}
M.candidates=candidates;

/* ---- term finder ---- */
var PROC_SUFFIX=/(ectomy|otomy|ostomy|plasty|scopy|centesis|pexy|rrhaphy|desis|tripsy)$/;
var PROC_WORDS={};"biopsy catheterization catheterisation intubation extubation ventilation transfusion dialysis hemodialysis cardioversion defibrillation ablation debridement anastomosis transplant transplantation fixation resection excision incision drainage implantation angiography endoscopy colonoscopy bronchoscopy cystoscopy laparoscopy arthroscopy thoracentesis paracentesis lumbar puncture chemotherapy radiotherapy stenting bypass graft".split(" ").forEach(function(w){PROC_WORDS[w]=1;});
function noiseWord(w){return NOISE[w]||/^\d+$/.test(w)||w.length<3;}
function findHits(toks,trigs,text){
  var I=buildNoteIndex(),mt=[];
  toks.forEach(function(t,ti){
    var vq=t.abbr&&t.abbr.q&&!t.abbr.amb?t.abbr.q:(t.lw==="cancer"||t.lw==="cancers")?"malignant neoplasm":"";
    if(vq){wordsOf(vq).forEach(function(w){mt.push({lw:w,st:stem(w),ti:ti,sg:t.sg,v:true,vq:vq});});}
    else mt.push({lw:t.lw,st:t.st,ti:ti,sg:t.sg});
  });
  var isTrig={};trigs.forEach(function(tr){for(var k=tr.t0;k<=tr.t1;k++)isTrig[k]=1;});
  var hits=[],i=0;
  function valid(i,k){
    var j=i+k-1,x,content=false,anat=false;
    for(x=i;x<=j;x++){var w=mt[x].lw;if(!EDGE[w]&&!noiseWord(w))content=true;if(ANAT[w])anat=true;}
    /* A multi-word phrase that exists verbatim in descriptions is a term even when every
       word is generic ("chronic kidney disease" class): require an anatomy word plus a
       condition word, so anatomy alone ("lower lobe") does not become a hit.
       Single generic words never are. */
    var cond=false;
    for(x=i;x<=j;x++)if(/^(disease|diseases|disorder|disorders|syndrome|failure|insufficiency)$/.test(mt[x].lw))cond=true;
    if(!content&&!(k>=2&&anat&&cond))return false;
    if(k===1)return I.P1.has(mt[i].st);
    if(k===2)return I.P2.has(mt[i].st+" "+mt[j].st);
    for(x=i;x+2<=j;x++)if(!I.P3.has(mt[x].st+" "+mt[x+1].st+" "+mt[x+2].st))return false;
    return true;
  }
  while(i<mt.length){
    var found=0;
    if(!EDGE[mt[i].lw]&&!isTrig[mt[i].ti]){
      for(var k=Math.min(6,mt.length-i);k>=1;k--){
        var j=i+k-1;
        if(mt[j].sg!==mt[i].sg||EDGE[mt[j].lw]||isTrig[mt[j].ti])continue;
        if(valid(i,k)){found=k;break;}
      }
    }
    if(found){
      var a=mt[i].ti,b=mt[i+found-1].ti,words=[],lastTi=-1;
      for(var x=i;x<i+found;x++){
        var tk=toks[mt[x].ti];
        if(mt[x].v){if(mt[x].ti!==lastTi)words.push(mt[x].vq);}
        else words.push(tk.lw);
        lastTi=mt[x].ti;
      }
      /* adjacent anatomy words in the same segment sharpen the lookup (for example "pain" + "left knee") */
      var skipW={"in":1,of:1,the:1};
      for(var pi=a-1;pi>=0&&a-pi<=3&&toks[pi].sg===toks[a].sg&&!isTrig[pi];pi--){
        if(ANAT[toks[pi].lw]){words.unshift(toks[pi].lw);break;}
        if(!(LAT[toks[pi].lw]||ACU1[toks[pi].lw]||skipW[toks[pi].lw]))break;
      }
      for(var ni=b+1;ni<toks.length&&ni-b<=3&&toks[ni].sg===toks[b].sg&&!isTrig[ni];ni++){
        if(ANAT[toks[ni].lw]){words.push(toks[ni].lw);break;}
        if(!(LAT[toks[ni].lw]||ACU1[toks[ni].lw]||skipW[toks[ni].lw]))break;
      }
      hits.push({a:a,b:b,start:toks[a].s,end:toks[b].e,text:text.slice(toks[a].s,toks[b].e),q:words.join(" "),
        abbr:toks[a].abbr&&toks[a].abbr.q&&!toks[a].abbr.amb?toks[a].abbr:null});
      i+=found;
    }else i++;
  }
  return hits;
}
var DNU_RULES=[
 {re:/(\d)\s?([Uu])(?![A-Za-z0-9]|\.[A-Za-z])/g,g:2,rule:"U / u for unit",advice:"Joint Commission Do Not Use: can be mistaken for 0, 4 or cc. Write 'unit'."},
 {re:/\bIU\b/gi,g:0,rule:"IU",advice:"Joint Commission Do Not Use: can be mistaken for IV or the number 10. Write 'international unit'."},
 {re:/\bq\.?d\b\.?/gi,g:0,rule:"QD / Q.D. / qd",advice:"Joint Commission Do Not Use: can be mistaken for QID or OD. Write 'daily'."},
 {re:/\bq\.?o\.?d\b\.?/gi,g:0,rule:"QOD / Q.O.D.",advice:"Joint Commission Do Not Use: can be mistaken for QD or QID. Write 'every other day'."},
 {re:/\bMS\b(?!-DRG)/g,g:0,rule:"MS",advice:"Joint Commission Do Not Use: can mean morphine sulfate or magnesium sulfate. In a diagnosis it may be multiple sclerosis or mitral stenosis: confirm from context and write it out."},
 {re:/\bMSO4\b/gi,g:0,rule:"MSO4",advice:"Joint Commission Do Not Use: can be mistaken for magnesium sulfate. Write 'morphine sulfate'."},
 {re:/\bMgSO4\b/gi,g:0,rule:"MgSO4",advice:"Joint Commission Do Not Use: can be mistaken for morphine sulfate. Write 'magnesium sulfate'."},
 {re:/\b\d+\.\d*0(?=\s?(?:mg|mcg|g|ml|units?|meq|iu|u|cc|mmol)(?![A-Za-z]))/gi,g:0,rule:"Trailing zero",advice:"Joint Commission Do Not Use: a trailing zero (for example 1.0 mg) can be misread as 10 mg. Write 1 mg."},
 {re:/(^|[^\d.\w])(\.\d+)(?=\s?(?:mg|mcg|g|ml|units?|meq|iu|u|cc|mmol)(?![A-Za-z]))/gi,g:2,rule:"Lack of leading zero",advice:"Joint Commission Do Not Use: .5 mg can be misread as 5 mg. Write 0.5 mg."}
];
function findDnu(text){
  var out=[];
  DNU_RULES.forEach(function(r){
    var re=new RegExp(r.re.source,r.re.flags),m;
    while((m=re.exec(text))){
      var s=m.index,len=m[0].length;
      if(r.g){var sub=m[r.g];s=m.index+m[0].lastIndexOf(sub);len=sub.length;if(r.g===2&&r.rule==="U / u for unit")s=m.index+m[0].length-1;}
      out.push({start:s,end:s+len,text:text.slice(s,s+len),rule:r.rule,advice:r.advice});
      if(m[0].length===0)re.lastIndex++;
    }
  });
  return out;
}
/* Full analysis of a note. Requires the ICD-10-CM data to be loaded (see M.ready()). */
/* Ambiguous abbreviations that are plausibly diagnoses get a hit in an explicit
   "ambiguous — pick meaning" state instead of no term at all (PE, MI, DM class). */
var AMB_HIT={PE:1,MI:1,DM:1,CVA:1,CA:1,CP:1,AS:1,MR:1,AR:1,RA:1,RF:1,ARF:1,HD:1,PD:1,MG:1,AF:1,SI:1,HI:1};
function analyze(text){
  text=String(text||"");
  var toks=tokenize(text),trigs=findTriggers(toks),hits=findHits(toks,trigs,text),spans=[];
  toks.forEach(function(t,i){
    if(t.abbr&&t.abbr.amb&&AMB_HIT[t.abbr.k]&&!hits.some(function(h){return i>=h.a&&i<=h.b;})){
      hits.push({a:i,b:i,start:t.s,end:t.e,text:text.slice(t.s,t.e),q:t.abbr.m[0],
        abbr:t.abbr,ambiguous:true,meanings:t.abbr.m.slice()});
    }
  });
  hits.sort(function(x,y){return x.start-y.start;});
  hits.forEach(function(h,i){
    var f=flagsFor(toks,trigs,h.a,h.b,text),at=attrsFor(toks,h.a,h.b);
    h.neg=f.neg;h.unc=f.unc;h.fam=f.fam;h.hist=f.hist;h.trig=f.trig;h.lat=at.lat;h.acu=at.acu;h.i=i;
    spans.push({s:h.start,e:h.end,k:"hit",p:5,h:i});
  });
  /* procedure terms (heuristic) where no diagnosis term was found */
  var procs=[];
  toks.forEach(function(t,i){
    if(t.lw.length<5)return;
    var inHit=hits.some(function(h){return i>=h.a&&i<=h.b;});
    if(!inHit&&(PROC_SUFFIX.test(t.lw)||PROC_WORDS[t.lw])){procs.push({a:i,b:i,start:t.s,end:t.e,text:text.slice(t.s,t.e)});spans.push({s:t.s,e:t.e,k:"proc",p:4,h:procs.length-1});}
  });
  trigs.forEach(function(tr){
    spans.push({s:toks[tr.t0].s,e:toks[tr.t1].e,k:"t"+tr.cat,p:3,title:({neg:"Negation trigger",unc:"Uncertainty trigger",fam:"Family context trigger",hist:"History context trigger"})[tr.cat]});
  });
  var seenAbbr={},abbrs=[];
  toks.forEach(function(t,i){
    if(LAT[t.lw])spans.push({s:t.s,e:t.e,k:"lat",p:2,title:"Laterality: "+LAT[t.lw]});
    if(t.lw==="acute"&&toks[i+1]&&toks[i+1].lw==="on"&&toks[i+2]&&toks[i+2].lw==="chronic")spans.push({s:t.s,e:toks[i+2].e,k:"acu",p:2,title:"Acuity: acute on chronic"});
    else if(ACU1[t.lw]&&!(toks[i-1]&&toks[i-1].lw==="on"&&toks[i-2]&&toks[i-2].lw==="acute"))spans.push({s:t.s,e:t.e,k:"acu",p:2,title:"Acuity: "+ACU1[t.lw]});
    if(t.abbr){
      spans.push({s:t.s,e:t.e,k:"ab",p:1,ab:t.abbr});
      if(!seenAbbr[t.abbr.k]){seenAbbr[t.abbr.k]=1;abbrs.push(t.abbr);}
    }
  });
  var dnu=findDnu(text);
  dnu.forEach(function(d){spans.push({s:d.start,e:d.end,k:"dnu",p:6,title:d.rule+": "+d.advice});});
  /* pick non-overlapping spans: higher priority first, then longer */
  var sorted=spans.slice().sort(function(a,b){return (b.p-a.p)||((b.e-b.s)-(a.e-a.s))||(a.s-b.s);}),taken=[];
  sorted.forEach(function(sp){
    for(var i=0;i<taken.length;i++)if(sp.s<taken[i].e&&sp.e>taken[i].s)return;
    taken.push(sp);
  });
  taken.sort(function(a,b){return a.s-b.s;});
  return {text:text,toks:toks,hits:hits,procs:procs,spans:taken,abbrs:abbrs,dnu:dnu,trigs:trigs};
}
M.analyze=analyze;
M.ready=function(){return ensureCM().then(function(){cmIndex();buildNoteIndex();return true;});};

function statusOf(h){return h.neg?"neg":h.unc?"unc":h.fam?"fam":h.hist?"hist":"ok";}
var STATUS_LABEL={ok:"Asserted (no negation or uncertainty found)",neg:"Negated",unc:"Uncertain",fam:"Family history context",hist:"History context"};
function renderNote(res){
  var out="",pos=0,t=res.text;
  res.spans.forEach(function(sp){
    out+=esc(t.slice(pos,sp.s));
    var seg=esc(t.slice(sp.s,sp.e));
    if(sp.k==="hit"){
      var h=res.hits[sp.h],st=statusOf(h),tip=[STATUS_LABEL[st]];
      if(h.trig.length)tip.push("trigger: "+h.trig.join(", "));
      if(h.lat.length)tip.push("laterality: "+h.lat.join(", "));
      if(h.acu.length)tip.push("acuity: "+h.acu.join(", "));
      if(h.ambiguous)tip.push("Ambiguous abbreviation - pick meaning: "+h.meanings.join(" / "));
      else if(h.abbr)tip.push(h.abbr.k+" = "+h.abbr.m[0]);
      out+='<span class="mrb-h '+st+'" data-h="'+sp.h+'" tabindex="0" title="'+esc(tip.join(" | "))+'">'+seg+'</span>';
    }else if(sp.k==="proc")out+='<span class="mrb-p" data-p="'+sp.h+'" tabindex="0" title="Possible procedure term (heuristic)">'+seg+'</span>';
    else if(sp.k==="dnu")out+='<span class="mrb-dnu" title="'+esc(sp.title)+'">'+seg+'</span>';
    else if(sp.k==="ab")out+='<span class="mrb-ab'+(sp.ab.amb?" amb":"")+'" title="'+esc(sp.ab.k+" = "+sp.ab.m.join(" / ")+(sp.ab.amb?" (ambiguous)":""))+'">'+seg+'</span>';
    else out+='<span class="mrb-'+(sp.k==="lat"?"lat":sp.k==="acu"?"acu":sp.k)+'" title="'+esc(sp.title||"")+'">'+seg+'</span>';
    pos=sp.e;
  });
  return out+esc(t.slice(pos));
}
function summaryText(res){
  var L=[],when=new Date().toLocaleString();
  L.push("CLINICAL NOTE HIGHLIGHT SUMMARY");
  L.push("Assistive only. The coder decides. Uncertain diagnoses are not coded for outpatient/professional services (ICD-10-CM Official Guidelines, Section IV.H); inpatient facility rules differ (Section II.H). Candidate codes are search suggestions from description words, not code assignments.");
  L.push("Generated "+when+" in the browser; no note text was stored or uploaded.","");
  var groups={ok:[],unc:[],neg:[],fam:[],hist:[]};
  res.hits.forEach(function(h){groups[statusOf(h)].push(h);});
  var titles={ok:"ASSERTED TERMS (review each against the documentation)",unc:"UNCERTAIN TERMS (probable, suspected, rule out and similar)",neg:"NEGATED TERMS (not coded)",fam:"FAMILY HISTORY CONTEXT (not the patient's diagnosis)",hist:"HISTORY CONTEXT (confirm whether current)"};
  ["ok","unc","neg","fam","hist"].forEach(function(k){
    L.push(titles[k]+": "+groups[k].length);
    var seen={};
    groups[k].forEach(function(h){
      var key=h.text.toLowerCase()+"|"+h.lat.join()+"|"+h.acu.join()+"|"+h.trig.join();if(seen[key])return;seen[key]=1;
      var line="  - "+h.text;
      if(h.ambiguous)line+=" [AMBIGUOUS abbreviation - pick meaning: "+h.meanings.join(" / ")+"]";
      else if(h.abbr)line+=" ("+h.abbr.m[0]+")";
      if(h.trig.length)line+="  [trigger: "+h.trig.join(", ")+"]";
      if(h.lat.length)line+="  [laterality: "+h.lat.join(", ")+"]";
      if(h.acu.length)line+="  [acuity: "+h.acu.join(", ")+"]";
      if(h.ambiguous){
        h.meanings.forEach(function(mn){
          var mc=candidates(mn,{limit:2});
          if(mc.length)line+="\n      if "+mn+": "+mc.map(function(c){return c.dot+" "+c.desc+(c.billable?"":" (not billable)");}).join(" ; ");
        });
      }else{
        var cs=candidates(h.q,{lat:h.lat,acu:h.acu,limit:3});
        if(cs.length)line+="\n      candidates: "+cs.map(function(c){return c.dot+" "+c.desc+(c.billable?"":" (not billable)");}).join(" ; ");
      }
      L.push(line);
    });
    L.push("");
  });
  if(res.procs.length){L.push("POSSIBLE PROCEDURE TERMS (heuristic; use ICD-10-PCS or CPT as applicable): "+res.procs.length);var ps={};res.procs.forEach(function(p){var k=p.text.toLowerCase();if(!ps[k]){ps[k]=1;L.push("  - "+p.text);}});L.push("");}
  if(res.abbrs.length){L.push("ABBREVIATIONS FOUND: "+res.abbrs.length);res.abbrs.forEach(function(a){L.push("  - "+a.k+": "+a.m.join(" / ")+(a.amb?"  [AMBIGUOUS]":""));});L.push("");}
  if(res.dnu.length){L.push("JOINT COMMISSION DO NOT USE FLAGS: "+res.dnu.length);res.dnu.forEach(function(d){L.push("  - "+d.text+" ("+d.rule+")");});L.push("");}
  return L.join("\n");
}
M.summaryText=summaryText;

var SAMPLE_NOTE="Synthetic example, no real patient.\nCC: chest pain and shortness of breath. HPI: 68 yo with history of type 2 diabetes mellitus and HTN presents with chest pain. Denies fever or cough. Mother had breast cancer.\nAssessment: probable pneumonia of the right lower lobe, rule out pulmonary embolism. Chronic kidney disease noted. Acute on chronic systolic heart failure. Pain in left knee. No evidence of stroke.\nPlan: lisinopril 10.0 mg QD, insulin 10 U, MS 2 mg IV PRN, appendectomy scheduled, f/u in 2 weeks.";

function mountNote(rootEl){
  rootEl.innerHTML=BANNER+
   '<div class="mrb-assist">Assistive only: the coder decides. Uncertain diagnoses (probable, suspected, rule out) are not coded for outpatient or professional claims. Highlights and candidates are suggestions from description wording, not code assignments.</div>'+
   '<div class="mrb-card"><div class="mrb-bar"><div class="mrb-drop" id="nrDrop" style="flex:1;min-width:220px">Drop a .txt note here or <label style="text-decoration:underline;cursor:pointer">browse<input type="file" id="nrFile" accept=".txt,.text,text/plain" hidden></label></div>'+
   '<button type="button" class="mrb-btn pri" id="nrGo">Analyse note</button><button type="button" class="mrb-btn" id="nrSample">Load synthetic sample</button><button type="button" class="mrb-btn" id="nrClear">Clear</button></div>'+
   '<textarea id="nrIn" spellcheck="false" placeholder="Paste a note here (no patient identifiers). It is analysed locally and never stored." style="margin-top:8px"></textarea>'+
   '<div class="mrb-small" id="nrStat" aria-live="polite"></div></div>'+
   '<div class="mrb-legend" aria-label="Legend"><span class="mrb-h">Diagnosis term, asserted</span><span class="mrb-h neg">Negated</span><span class="mrb-h unc">Uncertain</span><span class="mrb-h hist">History or family</span><span class="mrb-p">Procedure term</span><span class="mrb-lat">Laterality</span><span class="mrb-acu">Acuity</span><span class="mrb-tneg">Negation word</span><span class="mrb-tunc">Uncertainty word</span><span class="mrb-ab">Abbreviation</span><span class="mrb-ab amb">Ambiguous abbreviation</span><span class="mrb-dnu">Do Not Use abbreviation</span></div>'+
   '<div class="mrb-grid2"><div class="mrb-card"><h4>Highlighted note <span class="mrb-small">(click a term to see candidate codes)</span></h4><div class="mrb-note" id="nrOut" tabindex="0" aria-label="Highlighted note"></div>'+
   '<div class="mrb-bar" style="margin-top:8px"><button type="button" class="mrb-btn" id="nrExp" disabled>Download summary (.txt)</button><button type="button" class="mrb-btn" id="nrCopy" disabled>Copy summary</button></div></div>'+
   '<div class="mrb-card" id="nrSide"><h4>Candidate codes</h4><div class="mrb-bar"><input type="text" id="nrQ" placeholder="Phrase to look up" style="flex:1;min-width:140px"><button type="button" class="mrb-btn" id="nrQGo">Look up</button></div>'+
   '<label class="mrb-small"><input type="checkbox" id="nrBill"> Billable codes only</label><div id="nrSel" class="mrb-small" style="margin:6px 0"></div><div id="nrCand"><span class="mrb-small">Select a highlighted term, or type a phrase.</span></div></div></div>'+
   '<div class="mrb-cols"><div class="mrb-card"><h4>Abbreviations in this note</h4><div id="nrAbb" class="mrb-small">Analyse a note to list them.</div></div>'+
   '<div class="mrb-card"><h4>Joint Commission Do Not Use flags</h4><div id="nrDnu" class="mrb-small">Analyse a note to check.</div></div></div>'+
   '<div class="mrb-card"><h4>Abbreviation expander</h4><input type="text" id="nrAbQ" placeholder="Type an abbreviation or a word, for example MS, PT, d/c, afib" style="width:100%;max-width:420px"><div id="nrAbRes" class="mrb-scroll" style="margin-top:6px;max-height:260px"></div><p class="mrb-small">The list is a curated starter set (about '+ABBR.length+' entries). Ambiguous abbreviations show every meaning; the coder picks from context. Short clash abbreviations are matched case-sensitively, so lowercase dm, pt or ms are not expanded. Check your facility policy for approved and prohibited abbreviations.</p></div>';
  var st={res:null,sel:null,timer:null,busy:false};
  var inp=$("nrIn"),out=$("nrOut");
  function setStat(m,err){var e=$("nrStat");e.textContent=m;e.className="mrb-small"+(err?" mrb-bad":"");}
  function run(){
    var txt=inp.value;
    if(!txt.trim()){out.innerHTML="";st.res=null;st.sel=null;$("nrExp").disabled=$("nrCopy").disabled=true;setStat("");
      $("nrAbb").innerHTML="Analyse a note to list them.";$("nrDnu").innerHTML="Analyse a note to check.";
      $("nrCand").innerHTML='<span class="mrb-small">Select a highlighted term, or type a phrase.</span>';$("nrSel").innerHTML="";return;}
    setStat("Preparing the ICD-10-CM index (one time, about a second)...");
    ensureCM().then(function(){
      return new Promise(function(r){setTimeout(r,10);});
    }).then(function(){
      cmIndex();buildNoteIndex();
      if(inp.value!==txt){return;}
      var res=analyze(txt);st.res=res;st.sel=null;
      out.innerHTML=renderNote(res);
      var c={ok:0,unc:0,neg:0,fam:0,hist:0};res.hits.forEach(function(h){c[statusOf(h)]++;});
      setStat(res.hits.length+" terms: "+c.ok+" asserted, "+c.unc+" uncertain, "+c.neg+" negated, "+(c.fam+c.hist)+" history or family. "+res.procs.length+" possible procedure terms. "+res.abbrs.length+" abbreviations, "+res.dnu.length+" Do Not Use flags.");
      $("nrExp").disabled=$("nrCopy").disabled=false;
      var ab=$("nrAbb");
      ab.innerHTML=res.abbrs.length?('<table class="mrb-tbl"><tr><th>Abbrev.</th><th>Meaning</th></tr>'+res.abbrs.map(function(a){return '<tr><td>'+esc(a.k)+(a.amb?' <span class="mrb-badge y">ambiguous</span>':'')+(a.d?' <span class="mrb-badge r">Do Not Use</span>':'')+'</td><td>'+esc(a.m.join(" / "))+(a.n?'<br><i>'+esc(a.n)+'</i>':'')+'</td></tr>';}).join("")+'</table>'):"No known abbreviations found.";
      $("nrDnu").innerHTML=res.dnu.length?('<table class="mrb-tbl"><tr><th>Found</th><th>Why</th></tr>'+res.dnu.map(function(d){return '<tr><td><b>'+esc(d.text)+'</b><br>'+esc(d.rule)+'</td><td>'+esc(d.advice)+'</td></tr>';}).join("")+'</table>'):"None of the Joint Commission Do Not Use patterns were found.";
    }).catch(function(e){setStat(e.message||String(e),true);});
  }
  function showCands(phrase,h,p){
    $("nrQ").value=phrase;
    var sel=$("nrSel"),box=$("nrCand");
    if(p){sel.innerHTML="Possible procedure term. ICD-10-CM does not classify procedures: use ICD-10-PCS (inpatient) or CPT/HCPCS (outpatient and pro-fee). Candidate diagnosis codes for the same words are shown below only in case the word is part of a diagnosis.";}
    else if(h){
      var s=statusOf(h),msg="<b>"+esc(STATUS_LABEL[s])+"</b>";
      if(h.trig.length)msg+=" (trigger: "+esc(h.trig.join(", "))+")";
      if(h.lat.length)msg+="<br>Laterality documented near the term: "+esc(h.lat.join(", "));
      if(h.acu.length)msg+="<br>Acuity documented near the term: "+esc(h.acu.join(", "));
      if(h.ambiguous)msg+="<br><b>Ambiguous abbreviation - pick the meaning from context:</b> "+esc(h.meanings.join(" / "));
      else if(h.abbr)msg+="<br>"+esc(h.abbr.k+" = "+h.abbr.m[0])+(h.abbr.n?" ("+esc(h.abbr.n)+")":"");
      if(s==="neg")msg+="<br>Negated findings are not coded.";
      if(s==="unc")msg+="<br>Outpatient and professional claims: do not code an uncertain diagnosis; code the sign, symptom or abnormal finding instead. Inpatient facility: an uncertain diagnosis documented at discharge may be coded as if established (Official Guidelines, Section II.H). Confirm against the current guidelines.";
      if(s==="fam")msg+="<br>Family history is coded only with a family history (Z80-Z84) code, never as the patient's own condition.";
      if(s==="hist")msg+="<br>History of a condition may point to a personal history code (Z85-Z87) rather than the condition itself. Confirm whether it is current.";
      sel.innerHTML=msg;
    }else sel.innerHTML="";
    ensureCM().then(function(){
      if(h&&h.ambiguous){
        box.innerHTML=h.meanings.map(function(mn){
          var mc=candidates(mn,{billableOnly:$("nrBill").checked,limit:3});
          return '<div class="mrb-small" style="margin-top:6px"><b>If '+esc(mn)+':</b></div>'+(mc.length?mc.map(function(c){
            return '<div class="mrb-cand"><b>'+esc(c.dot)+'</b> '+esc(c.desc)+'<br>'+(c.billable?'<span class="mrb-badge g">billable</span>':'<span class="mrb-badge r">not billable: category header</span>')+'</div>';
          }).join(""):'<span class="mrb-small">No description matches.</span>');
        }).join("")+'<p class="mrb-small">Ambiguous abbreviation: candidates are shown per meaning. The coder picks from context; do not code from the abbreviation alone.</p>';
        return;
      }
      var cs=candidates(phrase,{lat:h?h.lat:[],acu:h?h.acu:[],billableOnly:$("nrBill").checked,limit:10});
      box.innerHTML=cs.length?cs.map(function(c){
        var more=c.kids?'<span class="mrb-badge y">'+c.kids+' more specific code'+(c.kids>1?'s':'')+' below ('+c.kidsBillable+' billable)</span>':(c.billable?'<span class="mrb-badge g">most specific available</span>':'');
        return '<div class="mrb-cand"><b>'+esc(c.dot)+'</b> '+esc(c.desc)+'<br>'+(c.billable?'<span class="mrb-badge g">billable</span>':'<span class="mrb-badge r">not billable: category header</span>')+more+'</div>';
      }).join("")+'<p class="mrb-small">Ranked by shared description words. Billable here means a valid FY2027 code, not that it is correct for this encounter. Check the Alphabetic Index, Tabular instructions and guidelines.</p>':'<span class="mrb-small">No ICD-10-CM description contains those words. Try the underlying condition rather than a symptom, or fewer words.</span>';
    }).catch(function(e){box.innerHTML='<span class="mrb-bad">'+esc(e.message)+'</span>';});
  }
  out.addEventListener("click",function(e){
    var el=e.target.closest&&e.target.closest("[data-h],[data-p]");if(!el||!st.res)return;
    pick(el);
  });
  out.addEventListener("keydown",function(e){
    if(e.key!=="Enter"&&e.key!==" ")return;var el=e.target.closest&&e.target.closest("[data-h],[data-p]");if(el){e.preventDefault();pick(el);}
  });
  function pick(el){
    Array.prototype.forEach.call(out.querySelectorAll(".sel"),function(x){x.classList.remove("sel");});el.classList.add("sel");
    if(el.hasAttribute("data-h")){var h=st.res.hits[+el.getAttribute("data-h")];st.sel=h;showCands(h.q,h,false);}
    else{var p=st.res.procs[+el.getAttribute("data-p")];st.sel=null;showCands(p.text,null,true);}
  }
  $("nrQGo").addEventListener("click",function(){var q=$("nrQ").value.trim();if(q)showCands(q,null,false);});
  $("nrQ").addEventListener("keydown",function(e){if(e.key==="Enter"){var q=this.value.trim();if(q)showCands(q,null,false);}});
  $("nrBill").addEventListener("change",function(){var q=$("nrQ").value.trim();if(q)showCands(q,st.sel,false);});
  $("nrGo").addEventListener("click",run);
  inp.addEventListener("input",function(){clearTimeout(st.timer);st.timer=setTimeout(run,600);});
  $("nrSample").addEventListener("click",function(){inp.value=SAMPLE_NOTE;run();});
  $("nrClear").addEventListener("click",function(){
    inp.value="";$("nrQ").value="";clearTimeout(st.timer);run();
    $("nrCand").innerHTML='<span class="mrb-small">Select a highlighted term, or type a phrase.</span>';$("nrSel").innerHTML="";
    $("nrAbb").innerHTML="Analyse a note to list them.";$("nrDnu").innerHTML="Analyse a note to check.";
  });
  $("nrExp").addEventListener("click",function(){if(st.res)download(summaryText(st.res),"note-highlight-summary.txt");});
  $("nrCopy").addEventListener("click",function(){
    if(!st.res)return;var t=summaryText(st.res);
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){note("Summary copied");},function(){note("Copy failed");});
    else note("Clipboard is not available in this browser");
  });
  dropzone($("nrDrop"),$("nrFile"),function(fl){readText(fl[0]).then(function(t){inp.value=t;run();}).catch(function(e){setStat(e.message,true);});});
  function abList(){
    var q=$("nrAbQ").value.trim().toLowerCase(),rows=ABBR.filter(function(a){return !q||a.k.toLowerCase().indexOf(q)>=0||a.m.join(" ").toLowerCase().indexOf(q)>=0;});
    $("nrAbRes").innerHTML='<table class="mrb-tbl"><tr><th>Abbrev.</th><th>Meaning</th></tr>'+rows.slice(0,80).map(function(a){return '<tr><td>'+esc(a.k)+(a.amb?' <span class="mrb-badge y">ambiguous</span>':'')+(a.d?' <span class="mrb-badge r">Do Not Use</span>':'')+'</td><td>'+esc(a.m.join(" / "))+(a.d?'<br><i>'+esc(a.d)+'</i>':'')+'</td></tr>';}).join("")+'</table>'+(rows.length>80?'<div class="mrb-small">Showing 80 of '+rows.length+'. Type more to narrow.</div>':'');
  }
  $("nrAbQ").addEventListener("input",abList);abList();
  rootEl.__note={run:run,state:st};
}
register({id:"med-note-reader",widget:"mednotereader",name:"Clinical Note Reader and Abbreviation Expander",
  desc:"Paste or drop a clinical note and read it faster: diagnosis terms matched against the bundled ICD-10-CM descriptions are highlighted, with laterality, acuity, negation, uncertainty and history or family context marked in different colours. Click a term for ranked candidate codes with billable status and more specific children. Includes an abbreviation expander (ambiguous ones list every meaning) and Joint Commission Do Not Use flags. Assistive only: the coder decides. Runs in this tab; nothing is stored.",
  mount:mountNote});
/* ================================================================== 2. CODING AUDIT SAMPLER AND SCORER */
var Z={90:1.6448536269514722,95:1.959963984540054,99:2.5758293035489004};
/* n for estimating a proportion: n0 = z^2 p(1-p) / e^2, then finite population correction n = n0 / (1 + (n0-1)/N). */
function sampleSize(conf,marginPct,N,p){
  p=p==null?0.5:p;var z=Z[conf];if(!z)throw new Error("Confidence must be 90, 95 or 99");
  if(!(marginPct>0)||marginPct>=100)throw new Error("Margin of error must be between 0 and 100 percent");
  if(!(p>0&&p<1))throw new Error("Expected rate must be between 0 and 100 percent");
  var e=marginPct/100,n0=z*z*p*(1-p)/(e*e),n=N?n0/(1+(n0-1)/N):n0;
  n=Math.ceil(n-1e-9);return N?Math.min(N,n):n;
}
/* Wilson score interval for x successes in n trials. */
function wilson(x,n,conf){
  var z=Z[conf||95];if(!n)return {p:0,lo:0,hi:0};
  var p=x/n,z2=z*z,den=1+z2/n,c=(p+z2/(2*n))/den,h=z*Math.sqrt(p*(1-p)/n+z2/(4*n*n))/den;
  return {p:p,lo:Math.max(0,c-h),hi:Math.min(1,c+h)};
}
function xmur3(str){
  var h=1779033703^str.length,i;
  for(i=0;i<str.length;i++){h=Math.imul(h^str.charCodeAt(i),3432918353);h=(h<<13)|(h>>>19);}
  return function(){h=Math.imul(h^(h>>>16),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return h>>>0;};
}
function mulberry32(a){return function(){a|=0;a=(a+0x6D2B79F5)|0;var t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
function rngFrom(seed){return mulberry32(xmur3(String(seed))());}
function pickN(idx,n,rand){
  var a=idx.slice(),len=a.length,i,j,t;
  for(i=0;i<n&&i<len;i++){j=i+Math.floor(rand()*(len-i));t=a[i];a[i]=a[j];a[j]=t;}
  return a.slice(0,Math.min(n,len));
}
function allocate(sizes,n){
  var N=sizes.reduce(function(a,b){return a+b;},0),raw=sizes.map(function(s){return N?n*s/N:0;}),a=raw.map(Math.floor);
  var rem=n-a.reduce(function(x,y){return x+y;},0);
  var order=raw.map(function(r,i){return i;}).sort(function(x,y){return ((raw[y]-Math.floor(raw[y]))-(raw[x]-Math.floor(raw[x])))||(x-y);});
  for(var k=0;k<rem;k++)a[order[k%order.length]]++;
  if(n>=sizes.length){
    for(var i=0;i<a.length;i++){
      if(a[i]===0&&sizes[i]>0){
        var j=-1,best=1;for(var q=0;q<a.length;q++)if(a[q]>best){best=a[q];j=q;}
        if(j>=0){a[j]--;a[i]++;}
      }
    }
  }
  return a;
}
/* Allocation with disclosure: proportional share vs actual, and whether the
   minimum-one-per-stratum rule distorted a tiny stratum. */
function allocationInfo(sizes,labels,n){
  var N=sizes.reduce(function(a,b){return a+b;},0),alloc=allocate(sizes,n);
  var rows=sizes.map(function(sz,i){
    return {label:labels?String(labels[i]):String(i),size:sz,proportional:N?Math.round(n*sz/N*10)/10:0,allocated:alloc[i]};
  });
  var minApplied=rows.some(function(r){return r.size>0&&r.allocated>=1&&r.proportional<0.5;});
  var note=minApplied?"Minimum one per stratum is applied, so tiny strata are over-represented and the headline margin of error no longer holds for the pooled estimate.":"";
  return {rows:rows,alloc:alloc,minApplied:minApplied,note:note};
}
/* Renaming error categories (same list length, edited in place) remaps existing marks;
   a removed category clears the mark's category instead of orphaning the old label. */
function remapCats(marks,oldCats,newCats){
  var map={},changed=0;
  if(oldCats.length===newCats.length)oldCats.forEach(function(c,i){if(c!==newCats[i])map[c]=newCats[i];});
  marks.forEach(function(m){m.f.forEach(function(x){
    if(!x.c)return;
    if(map[x.c]){x.c=map[x.c];changed++;}
    else if(newCats.indexOf(x.c)<0){x.c="";changed++;}
  });});
  return changed;
}
/* Reproducible sample: returns sorted row indices. strata (optional): array of keys, one per row. */
function drawSample(nRows,n,seed,strata){
  n=Math.max(0,Math.min(n,nRows));var rand=rngFrom(seed),i,all=[];
  for(i=0;i<nRows;i++)all.push(i);
  if(!strata)return pickN(all,n,rand).sort(function(a,b){return a-b;});
  var groups={},keys=[];
  for(i=0;i<nRows;i++){var k=String(strata[i]);if(!groups[k]){groups[k]=[];keys.push(k);}groups[k].push(i);}
  keys.sort();
  var counts=allocate(keys.map(function(k){return groups[k].length;}),n),out=[];
  keys.forEach(function(k,ix){out=out.concat(pickN(groups[k],counts[ix],rand));});
  return out.sort(function(a,b){return a-b;});
}
var AUDIT_FIELDS=["Primary dx","Secondary dx","Procedure","Modifier","DRG / E&M level","POA"];
var DEFAULT_CATS=["Not supported by documentation","Missed code (omission)","Lower specificity than documented","Higher specificity than documented","Incorrect sequencing","Wrong code, same category","Wrong code, different category","Incorrect or missing modifier","Incorrect POA indicator","Incorrect E/M level or DRG","Guideline or convention not followed","Other"];
function blankMark(){var f=[];for(var i=0;i<AUDIT_FIELDS.length;i++)f.push({o:"",c:""});return {f:f,note:""};}
/* marks: [{f:[{o:"c"|"x"|"n"|"",c:category}],note}] */
function scoreAudit(marks){
  var fields=AUDIT_FIELDS.map(function(name){return {name:name,c:0,i:0,na:0};}),rec={scored:0,full:0,partial:0,any:0},par={},tc=0,ti=0;
  marks.forEach(function(m){
    var any=false,allOk=true,marked=0,scoredFields=0;
    m.f.forEach(function(x,k){
      if(x.o==="c"){fields[k].c++;any=true;marked++;scoredFields++;}
      else if(x.o==="x"){fields[k].i++;any=true;marked++;scoredFields++;allOk=false;var cat=x.c||"(no category chosen)";par[cat]=(par[cat]||0)+1;}
      else if(x.o==="n"){fields[k].na++;marked++;}
    });
    if(any)rec.any++;
    /* record accuracy only over fully scored records: one correct field early in
       scoring must not read as 100% record accuracy */
    if(marked===m.f.length&&scoredFields>0){rec.scored++;if(allOk)rec.full++;}
    else if(any)rec.partial++;
  });
  fields.forEach(function(f){f.n=f.c+f.i;f.acc=f.n?f.c/f.n:null;f.ci=f.n?wilson(f.c,f.n,95):null;tc+=f.c;ti+=f.i;});
  var overall={c:tc,i:ti,n:tc+ti,acc:(tc+ti)?tc/(tc+ti):null,ci:(tc+ti)?wilson(tc,tc+ti,95):null};
  var record={n:rec.scored,full:rec.full,partial:rec.partial,anyScored:rec.any,acc:rec.scored?rec.full/rec.scored:null,ci:rec.scored?wilson(rec.full,rec.scored,95):null};
  var list=Object.keys(par).map(function(k){return {cat:k,n:par[k]};}).sort(function(a,b){return (b.n-a.n)||(a.cat<b.cat?-1:1);}),cum=0;
  list.forEach(function(x){cum+=x.n;x.cum=ti?cum/ti:0;x.share=ti?x.n/ti:0;});
  return {fields:fields,overall:overall,record:record,pareto:list};
}
function verdict(res,targetPct){
  var t=targetPct/100;if(res.acc==null)return {state:"none",text:"No fields scored yet."};
  var lo=res.ci.lo;
  if(res.acc>=t&&lo>=t)return {state:"pass",text:"Meets the "+targetPct+"% target: accuracy "+pct(res.acc)+" and even the lower 95% bound ("+pct(lo)+") is at or above target."};
  if(res.acc>=t)return {state:"borderline",text:"Point estimate "+pct(res.acc)+" meets the "+targetPct+"% target, but the lower 95% bound ("+pct(lo)+") is below it: the sample is too small to be confident."};
  if(res.ci.hi<t)return {state:"fail",text:"Below the "+targetPct+"% target: accuracy "+pct(res.acc)+" and even the upper 95% bound ("+pct(res.ci.hi)+") is under target."};
  return {state:"below",text:"Accuracy "+pct(res.acc)+" is below the "+targetPct+"% target, though the interval ("+pct(res.ci.lo)+" to "+pct(res.ci.hi)+") still reaches it."};
}
M.audit={sampleSize:sampleSize,wilson:wilson,drawSample:drawSample,allocate:allocate,allocationInfo:allocationInfo,remapCats:remapCats,score:scoreAudit,verdict:verdict,fields:AUDIT_FIELDS,blankMark:blankMark,rng:rngFrom};
var PHI_RE=/(^|[^a-z])(name|first.?name|last.?name|patient|mrn|dob|birth|ssn|social|address|street|phone|email|zip|postal|member|subscriber|insured|guarantor|acct|account|medical.?record|dos|date|encounter.?id|visit.?id)([^a-z]|$)/i;

var AUDIT_SAMPLE=(function(){
  var dx=["I10","E11.9","J44.9","N39.0","I50.9","J18.9"],em=["99213","99214","99203","194","291","292","690"],sl=["Inpatient","Outpatient","Pro-fee"],pc=["Commercial","Medicare","Medicaid"],cd=["Coder A","Coder B","Coder C"],rows=["Encounter ref,Service line,Payer class,Coder,Primary dx,E/M or DRG"];
  for(var i=0;i<60;i++)rows.push(["E"+(1001+i),sl[i%3],pc[(i*7)%3],cd[(i*5)%3],dx[(i*5)%6],em[(i*3)%7]].join(","));
  return rows.join("\n");
})();

function mountAudit(rootEl){
  rootEl.innerHTML=BANNER+
   '<div class="mrb-card"><h4>1. Load encounters</h4><p class="mrb-small">Paste or drop a CSV (any columns, header row first). Remove patient identifiers before loading: use an encounter reference, not names, MRNs or dates of birth. Rows stay in this tab and are never saved.</p>'+
   '<div class="mrb-bar"><div class="mrb-drop" id="auDrop" style="flex:1;min-width:220px">Drop a .csv here or <label style="text-decoration:underline;cursor:pointer">browse<input type="file" id="auFile" accept=".csv,.tsv,.txt,text/csv" hidden></label></div><button type="button" class="mrb-btn" id="auSample">Load synthetic sample</button></div>'+
   '<textarea id="auIn" spellcheck="false" style="margin-top:8px;min-height:110px" placeholder="Encounter ref,Service line,Primary dx,..."></textarea>'+
   '<div class="mrb-bar" style="margin-top:6px"><button type="button" class="mrb-btn pri" id="auParse">Use this data</button><span class="mrb-msg" id="auMsg" aria-live="polite"></span></div><div id="auPhi"></div></div>'+
   '<div class="mrb-card" id="auSetup" hidden><h4>2. Choose the sample</h4><div class="mrb-bar">'+
   '<label class="mrb-small">Method <select id="auMeth"><option value="stat">Statistical (proportion)</option><option value="fixed">Fixed number</option><option value="pct">Percent of population</option></select></label>'+
   '<label class="mrb-small" data-m="fixed">N <input type="number" id="auN" min="1" value="30" style="width:80px"></label>'+
   '<label class="mrb-small" data-m="pct">Percent <input type="number" id="auP" min="0.1" max="100" step="0.1" value="10" style="width:80px"></label>'+
   '<label class="mrb-small" data-m="stat">Confidence <select id="auC"><option>90</option><option selected>95</option><option>99</option></select></label>'+
   '<label class="mrb-small" data-m="stat">Margin of error <select id="auE"><option value="3">3%</option><option value="5" selected>5%</option><option value="10">10%</option></select></label>'+
   '<label class="mrb-small" data-m="stat">Expected rate % <input type="number" id="auR" min="1" max="99" value="50" style="width:70px" title="50 is the conservative default"></label></div>'+
   '<div class="mrb-bar" style="margin-top:8px"><label class="mrb-small">Seed <input type="text" id="auSeed" value="seed-1" style="width:130px"></label><button type="button" class="mrb-btn" id="auNew">New seed</button>'+
   '<label class="mrb-small">Stratify by <select id="auStr"><option value="">(none)</option></select></label><button type="button" class="mrb-btn pri" id="auDraw">Draw sample</button></div>'+
   '<p class="mrb-small" id="auSize" aria-live="polite"></p></div>'+
   '<div class="mrb-card" id="auGridCard" hidden><h4>3. Audit grid</h4><div class="mrb-bar">'+
   '<label class="mrb-small">Show columns <select id="auCols" multiple size="4"></select></label>'+
   '<label class="mrb-small">Target accuracy % <input type="number" id="auTarget" min="1" max="100" value="95" style="width:70px"></label>'+
   '<button type="button" class="mrb-btn" id="auAllOk">Mark unset fields on this page correct</button><button type="button" class="mrb-btn" id="auPrev">Prev</button><span class="mrb-small" id="auPg"></span><button type="button" class="mrb-btn" id="auNext">Next</button></div>'+
   '<details style="margin:6px 0"><summary class="mrb-small">Error categories (one per line, editable; renaming a line remaps existing marks)</summary><textarea id="auCats" style="min-height:90px"></textarea></details>'+
   '<div class="mrb-scroll" style="max-height:55vh"><table class="mrb-tbl" id="auGrid"></table></div></div>'+
   '<div class="mrb-card" id="auSum" hidden><h4>Live results</h4><div id="auKpi"></div><div id="auVerdict" style="margin:8px 0"></div><div class="mrb-cols"><div id="auFld"></div><div id="auPar"></div></div>'+
   '<div class="mrb-bar" style="margin-top:8px"><button type="button" class="mrb-btn" id="auExS">Export sample (CSV)</button><button type="button" class="mrb-btn" id="auExR">Export scored results (CSV)</button><button type="button" class="mrb-btn" id="auExM">Export summary (CSV)</button></div>'+
   '<p class="mrb-small">Exports include only the columns selected in Show columns above. Scoring is not saved: export before refreshing or closing the tab. Check the selected columns for identifiers before sharing the file; identifier-looking columns are flagged on load but free-text columns cannot be detected.</p>'+
   '<p class="mrb-small">Field accuracy counts only fields marked correct or incorrect (N/A is left out). Overall accuracy is field-level. Fields inside one record are not independent, so treat the interval as a guide. Record-level accuracy is over fully scored records only and counts a record correct only when every scored field is correct.</p></div>';
  var S={head:[],rows:[],sample:[],marks:[],cats:DEFAULT_CATS.slice(),page:0,per:20,strata:null,seed:"",meta:""};
  function setMsg(m,err){var e=$("auMsg");e.textContent=m;e.className="mrb-msg"+(err?" err":" ok");}
  function parseData(){
    var rows=parseCSV($("auIn").value);
    if(rows.length<2){setMsg("Need a header row and at least one data row.",true);return;}
    S.head=rows[0].map(function(h,i){return String(h).trim()||("Column "+(i+1));});
    var raggedExtra=0,raggedShort=0;
    S.rows=rows.slice(1).map(function(r){
      if(r.length>S.head.length)raggedExtra++;
      if(r.length<S.head.length)raggedShort++;
      var o=r.slice(0,S.head.length);while(o.length<S.head.length)o.push("");return o;
    });
    S.ragged={extra:raggedExtra,short:raggedShort};
    var flagged=[];S.head.forEach(function(h,i){if(PHI_RE.test(h))flagged.push(i);});
    var box=$("auPhi");
    box.innerHTML=flagged.length?'<div class="mrb-warn" style="margin-top:8px"><b>Possible identifier columns:</b> '+flagged.map(function(i){return esc(S.head[i]);}).join(", ")+'. These column names suggest patient identifiers. <button type="button" class="mrb-btn" id="auDrop2">Remove these columns from memory</button></div>':"";
    if(flagged.length)$("auDrop2").addEventListener("click",function(){
      var keep=S.head.map(function(h,i){return i;}).filter(function(i){return flagged.indexOf(i)<0;});
      S.head=keep.map(function(i){return S.head[i];});S.rows=S.rows.map(function(r){return keep.map(function(i){return r[i];});});
      $("auIn").value="";box.innerHTML='<div class="mrb-small mrb-good">Removed '+flagged.length+' column(s). Remaining: '+esc(S.head.join(", "))+'</div>';fillSelectors();setMsg(S.rows.length+" rows, "+S.head.length+" columns.");
    });
    fillSelectors();setMsg(S.rows.length+" rows, "+S.head.length+" columns loaded."+
      (S.ragged.extra?" "+S.ragged.extra+" row(s) had extra cells beyond the header; the extra cells were dropped.":"")+
      (S.ragged.short?" "+S.ragged.short+" row(s) were short and were padded with blanks.":""));
    S.sample=[];$("auGridCard").hidden=true;$("auSum").hidden=true;updateSize();
  }
  function fillSelectors(){
    $("auSetup").hidden=false;
    $("auStr").innerHTML='<option value="">(none)</option>'+S.head.map(function(h,i){return '<option value="'+i+'">'+esc(h)+'</option>';}).join("");
    $("auCols").innerHTML=S.head.map(function(h,i){return '<option value="'+i+'"'+(i<4?' selected':'')+'>'+esc(h)+'</option>';}).join("");
    updateSize();
  }
  function methodVal(){return $("auMeth").value;}
  function sizeNow(){
    var N=S.rows.length,m=methodVal(),n;
    if(m==="fixed")n=Math.min(N,Math.max(1,Math.floor(+$("auN").value||1)));
    else if(m==="pct")n=Math.min(N,Math.max(1,Math.ceil(N*(+$("auP").value||0)/100)));
    else n=sampleSize(+$("auC").value,+$("auE").value,N,(+$("auR").value||50)/100);
    return n;
  }
  function updateSize(){
    Array.prototype.forEach.call(rootEl.querySelectorAll("[data-m]"),function(l){l.hidden=l.getAttribute("data-m")!==methodVal();});
    if(!S.rows.length){$("auSize").textContent="";return;}
    var N=S.rows.length,n=sizeNow(),m=methodVal();
    var why=m==="stat"?(" Formula: n0 = z² p(1-p) / e² with finite population correction for N = "+N.toLocaleString()+"; confidence "+$("auC").value+"%, margin "+$("auE").value+"%, p = "+($("auR").value||50)+"%."):"";
    var allocTxt="";
    var sc=$("auStr").value;
    if(sc!==""&&S.rows.length){
      var counts={},order=[];
      S.rows.forEach(function(r){var k=String(r[+sc]);if(!(k in counts)){counts[k]=0;order.push(k);}counts[k]++;});
      order.sort();
      if(order.length<=50){
        var info=allocationInfo(order.map(function(k){return counts[k];}),order,n);
        allocTxt=" Stratified allocation by "+S.head[+sc]+": "+info.rows.map(function(r){return r.label+" "+r.allocated+" of "+r.size+" (proportional "+r.proportional+")";}).join("; ")+"."+(info.note?" "+info.note:"");
      }
    }
    $("auSize").textContent="Population "+N.toLocaleString()+" rows. Sample size: "+n.toLocaleString()+" ("+pct(n/N)+" of the population)."+why+allocTxt;
  }
  function draw(){
    if(!S.rows.length)return;
    var n=sizeNow(),seed=$("auSeed").value||"seed-1",sc=$("auStr").value,strata=null;
    if(sc!==""){strata=S.rows.map(function(r){return r[+sc];});var distinct={};strata.forEach(function(k){distinct[k]=1;});if(Object.keys(distinct).length>50){setMsg("That column has more than 50 distinct values; pick a column with fewer groups.",true);return;}}
    S.sample=drawSample(S.rows.length,n,seed,strata);S.strata=strata;S.seed=seed;
    S.marks=S.sample.map(blankMark);S.page=0;
    S.meta="Sample of "+S.sample.length+" from "+S.rows.length+" rows, seed '"+seed+"', method "+methodVal()+(sc!==""?", stratified by "+S.head[+sc]:"");
    $("auCats").value=S.cats.join("\n");
    $("auGridCard").hidden=false;$("auSum").hidden=false;
    setMsg(S.meta+".");
    renderGrid();renderSummary();
  }
  function catOpts(sel){return '<option value="">category...</option>'+S.cats.map(function(c){return '<option'+(c===sel?' selected':'')+'>'+esc(c)+'</option>';}).join("");}
  function shownCols(){var o=$("auCols"),a=[];for(var i=0;i<o.options.length;i++)if(o.options[i].selected)a.push(+o.options[i].value);return a.length?a:[0];}
  function renderGrid(){
    var cols=shownCols(),start=S.page*S.per,end=Math.min(S.sample.length,start+S.per),h='<tr><th>#</th>';
    cols.forEach(function(c){h+='<th>'+esc(S.head[c])+'</th>';});
    AUDIT_FIELDS.forEach(function(f){h+='<th>'+esc(f)+'</th>';});h+='<th>Note</th></tr>';
    for(var r=start;r<end;r++){
      var row=S.rows[S.sample[r]],m=S.marks[r];
      h+='<tr><td>'+(r+1)+'</td>';
      cols.forEach(function(c){h+='<td>'+esc(row[c])+'</td>';});
      m.f.forEach(function(x,k){
        h+='<td class="mrb-cell"><select class="mrb-o" data-r="'+r+'" data-f="'+k+'" aria-label="'+esc(AUDIT_FIELDS[k])+' outcome, row '+(r+1)+'"><option value="">-</option><option value="c"'+(x.o==="c"?' selected':'')+'>Correct</option><option value="x"'+(x.o==="x"?' selected':'')+'>Incorrect</option><option value="n"'+(x.o==="n"?' selected':'')+'>N/A</option></select>'+
          '<select class="mrb-cat" data-r="'+r+'" data-f="'+k+'" aria-label="'+esc(AUDIT_FIELDS[k])+' error category, row '+(r+1)+'"'+(x.o==="x"?'':' disabled')+'>'+catOpts(x.c)+'</select></td>';
      });
      h+='<td><input type="text" class="mrb-nt" data-r="'+r+'" value="'+esc(m.note)+'" style="width:140px" aria-label="Note, row '+(r+1)+'"></td></tr>';
    }
    $("auGrid").innerHTML=h;
    var pages=Math.max(1,Math.ceil(S.sample.length/S.per));$("auPg").textContent="Page "+(S.page+1)+" of "+pages;
    $("auPrev").disabled=S.page===0;$("auNext").disabled=S.page>=pages-1;
  }
  function renderSummary(){
    var res=scoreAudit(S.marks),tg=+$("auTarget").value||95,v=verdict(res.overall,tg),o=res.overall,rc=res.record;
    function ci(x){return x&&x.ci?pct(x.ci.lo)+" to "+pct(x.ci.hi):"n/a";}
    $("auKpi").innerHTML='<div class="mrb-kpi"><div><span class="mrb-small">Overall field accuracy</span><b>'+(o.acc==null?"n/a":pct(o.acc))+'</b><span class="mrb-small">'+o.c+' of '+o.n+' fields</span></div>'+
      '<div><span class="mrb-small">Wilson 95% interval</span><b>'+ci(o)+'</b></div>'+
      '<div><span class="mrb-small">Record-level accuracy (fully scored only)</span><b>'+(rc.acc==null?"n/a":pct(rc.acc))+'</b><span class="mrb-small">'+rc.full+' of '+rc.n+' fully scored records, '+ci(rc)+'</span></div>'+
      '<div><span class="mrb-small">Scored records</span><b>'+rc.n+' fully / '+S.sample.length+'</b><span class="mrb-small">'+rc.partial+' partially scored, not in record accuracy</span></div></div>';
    $("auVerdict").innerHTML='<span class="'+(v.state==="pass"?"mrb-good":v.state==="none"?"":"mrb-bad")+'">'+esc(v.text)+'</span>';
    $("auFld").innerHTML='<table class="mrb-tbl"><tr><th>Field</th><th>Correct</th><th>Incorrect</th><th>N/A</th><th>Accuracy</th><th>Wilson 95%</th></tr>'+res.fields.map(function(f){return '<tr><td>'+esc(f.name)+'</td><td>'+f.c+'</td><td>'+f.i+'</td><td>'+f.na+'</td><td>'+(f.acc==null?"-":pct(f.acc))+'</td><td>'+ci(f)+'</td></tr>';}).join("")+'</table>';
    $("auPar").innerHTML='<b class="mrb-small">Error categories (Pareto)</b>'+(res.pareto.length?res.pareto.map(function(p){return '<div class="mrb-bar-row"><span class="lbl">'+esc(p.cat)+'</span><span class="trk"><span class="fill" style="display:block;width:'+Math.round(p.share*100)+'%"></span></span><span>'+p.n+' ('+pct(p.share,0)+', cum '+pct(p.cum,0)+')</span></div>';}).join(""):'<div class="mrb-small">No incorrect fields marked yet.</div>');
    return res;
  }
  $("auGrid").addEventListener("change",function(e){
    var t=e.target,r=+t.getAttribute("data-r");if(isNaN(r))return;
    var k=+t.getAttribute("data-f");
    if(t.classList.contains("mrb-o")){
      S.marks[r].f[k].o=t.value;
      var cat=t.parentNode.querySelector(".mrb-cat");cat.disabled=t.value!=="x";if(t.value!=="x"){cat.value="";S.marks[r].f[k].c="";}
    }else if(t.classList.contains("mrb-cat"))S.marks[r].f[k].c=t.value;
    renderSummary();
  });
  $("auGrid").addEventListener("input",function(e){var t=e.target;if(t.classList.contains("mrb-nt"))S.marks[+t.getAttribute("data-r")].note=t.value;});
  $("auAllOk").addEventListener("click",function(){
    var s=S.page*S.per,e=Math.min(S.sample.length,s+S.per);
    for(var r=s;r<e;r++)S.marks[r].f.forEach(function(x){if(!x.o)x.o="c";});
    renderGrid();renderSummary();
  });
  $("auCats").addEventListener("change",function(){
    var l=this.value.split(/\r?\n/).map(function(x){return x.trim();}).filter(Boolean);
    if(l.length){remapCats(S.marks,S.cats,l);S.cats=l;renderGrid();renderSummary();}
  });
  $("auCols").addEventListener("change",renderGrid);$("auTarget").addEventListener("input",renderSummary);
  $("auPrev").addEventListener("click",function(){if(S.page>0){S.page--;renderGrid();}});
  $("auNext").addEventListener("click",function(){if((S.page+1)*S.per<S.sample.length){S.page++;renderGrid();}});
  ["auMeth","auN","auP","auC","auE","auR","auStr"].forEach(function(id){$(id).addEventListener("input",updateSize);$(id).addEventListener("change",updateSize);});
  $("auDraw").addEventListener("click",draw);$("auParse").addEventListener("click",parseData);
  $("auNew").addEventListener("click",function(){$("auSeed").value=Math.random().toString(36).slice(2,8);});
  $("auSample").addEventListener("click",function(){$("auIn").value=AUDIT_SAMPLE;parseData();});
  dropzone($("auDrop"),$("auFile"),function(fl){readTableFile(fl[0]).then(function(t){$("auIn").value=t;parseData();}).catch(function(e){setMsg(e.message,true);});});
  function exportHead(){return shownCols().map(function(c){return S.head[c];});}
  function exportRow(ix){return shownCols().map(function(c){return S.rows[ix][c];});}
  $("auExS").addEventListener("click",function(){
    if(!S.sample.length)return;
    var sc=$("auStr").value,out=[["Sample #","Source row"].concat(exportHead()).concat(sc!==""?["Stratum"]:[])];
    S.sample.forEach(function(ix,r){out.push([r+1,ix+2].concat(exportRow(ix)).concat(sc!==""?[S.rows[ix][+sc]]:[]));});
    downloadCSV(out,"audit-sample.csv");
  });
  $("auExR").addEventListener("click",function(){
    if(!S.sample.length)return;
    var h=["Sample #","Source row"].concat(exportHead());
    AUDIT_FIELDS.forEach(function(f){h.push(f+" outcome");h.push(f+" error category");});h.push("Audit note");
    var out=[h],lab={c:"Correct",x:"Incorrect",n:"N/A","":""};
    S.sample.forEach(function(ix,r){
      var row=[r+1,ix+2].concat(exportRow(ix));
      S.marks[r].f.forEach(function(x){row.push(lab[x.o]);row.push(x.c);});row.push(S.marks[r].note);out.push(row);
    });
    downloadCSV(out,"audit-scored.csv");
  });
  $("auExM").addEventListener("click",function(){
    if(!S.sample.length)return;
    var res=scoreAudit(S.marks),tg=+$("auTarget").value||95,v=verdict(res.overall,tg);
    var out=[["Metric","Value"],["Sampling",S.meta],["Target accuracy",tg+"%"],["Overall field accuracy",res.overall.acc==null?"":pct(res.overall.acc,2)],["Wilson 95% lower",res.overall.ci?pct(res.overall.ci.lo,2):""],["Wilson 95% upper",res.overall.ci?pct(res.overall.ci.hi,2):""],["Verdict",v.text],["Record-level accuracy",res.record.acc==null?"":pct(res.record.acc,2)],[""],["Field","Correct","Incorrect","N/A","Accuracy"]];
    res.fields.forEach(function(f){out.push([f.name,f.c,f.i,f.na,f.acc==null?"":pct(f.acc,2)]);});
    out.push([""],["Error category","Count","Share","Cumulative"]);res.pareto.forEach(function(p){out.push([p.cat,p.n,pct(p.share,1),pct(p.cum,1)]);});
    downloadCSV(out,"audit-summary.csv");
  });
  updateSize();
  rootEl.__audit={state:S,parse:parseData,draw:draw,summary:renderSummary,grid:renderGrid};
}
register({id:"med-audit-sampler",widget:"medauditsampler",name:"Coding Audit Sampler and Scorer",
  desc:"Draw a reproducible audit sample from a CSV of encounters (fixed N, percent, or the statistical sample size for a proportion at 90, 95 or 99 percent confidence with finite population correction), optionally stratified. Score each sampled record field by field (primary dx, secondary dx, procedure, modifier, DRG or E/M level, POA) with error categories, and watch accuracy, the Wilson 95 percent interval, a Pareto of errors and a pass or fail against your target update live. Export the sample and the results as CSV. Rows stay in this tab only.",
  mount:mountAudit});

/* ================================================================== 3. CODE SET CHANGE FINDER */
var CODE_RE=/^[A-Z0-9]{3,7}$/;
function goodCode(k){return CODE_RE.test(k)&&/[0-9]/.test(k);}
/* Parses pasted or dropped code lists: delimited text with a header, CMS order files, "CODE description" lines, bare codes. */
var HEADER_TOKENS={ICD10:1,ICD10CM:1,ICD10PCS:1,DX:1,HCPCS:1,CPT:1,CODE:1,PROCEDURECODE:1,DIAGNOSISCODE:1,DIAGNOSIS:1};
function parseCodeSet(text){
  text=String(text||"").replace(/^﻿/,"");
  var map=Object.create(null),n=0,skipped=0,dupes=0,dupeDiff=0,fmt="lines";
  function add(code,desc){
    var k=normCode(code);
    if(HEADER_TOKENS[k]){skipped++;return;}   /* a header token is never a code */
    if(!goodCode(k)){skipped++;return;}
    var d=String(desc||"").replace(/\s+/g," ").trim();
    if(map[k]){dupes++;if(normDesc(map[k].desc)!==normDesc(d))dupeDiff++;}
    else n++;
    map[k]={code:String(code).trim().toUpperCase(),desc:d};
  }
  var firstLine=(text.split(/\r?\n/).filter(function(l){return l.trim();})[0])||"";
  var table=null;
  if(/[,\t;|]/.test(firstLine)){
    var rows=parseCSV(text),h=rows[0]||[],ci=-1,di=-1;
    h.forEach(function(c,i){var s=String(c).trim();if(/desc/i.test(s)&&(di<0||/long/i.test(s)))di=i;});
    h.forEach(function(c,i){
      var s=String(c).trim();
      if(ci<0&&(HEADER_TOKENS[normCode(s)]||(/code/i.test(s)&&!goodCode(normCode(s)))))ci=i;
    });
    /* header by shape: a description column plus a column whose data rows are mostly codes
       (catches ICD10,Description and Dx,Description even without the word "code") */
    if(ci<0&&di>=0){
      for(var c2=0;c2<h.length&&ci<0;c2++){
        if(c2===di)continue;
        var tot=0,good=0;
        rows.slice(1,51).forEach(function(r){var v=String(r[c2]||"").trim();if(v){tot++;if(goodCode(normCode(v))&&!HEADER_TOKENS[normCode(v)])good++;}});
        if(tot&&good/tot>=0.5)ci=c2;
      }
    }
    if(ci>=0)table={rows:rows,ci:ci,di:di};
  }
  if(table){
    fmt="table";
    table.rows.slice(1).forEach(function(r){add(r[table.ci]||"",table.di>=0?r[table.di]:(r.slice(table.ci+1).join(" ")));});
    return {map:map,n:n,skipped:skipped,dupes:dupes,dupeDiff:dupeDiff,fmt:fmt};
  }
  text.split(/\r?\n/).forEach(function(line){
    if(!line.trim())return;
    var m;
    if((m=/^\d{5} ([A-Z0-9.]{3,8})\s+([01]) (.*)$/.exec(line))){fmt="cms-order";var rest=m[3];add(m[1],line.length>77?line.slice(77):rest);return;}
    if(line.indexOf("\t")>=0){var p=line.split("\t");add(p[0],p.slice(1).join(" "));return;}
    if((m=/^\s*"?([A-Za-z0-9.]{3,9})"?\s*[,;|]\s*(.*)$/.exec(line))){var d=m[2].replace(/^"(.*)"$/,"$1").replace(/""/g,'"');add(m[1],d);return;}
    if((m=/^\s*([A-Za-z0-9.]{3,9})\s+(.+)$/.exec(line))){add(m[1],m[2]);return;}
    if((m=/^\s*([A-Za-z0-9.]{3,9})\s*$/.exec(line))){add(m[1],"");return;}
    skipped++;
  });
  return {map:map,n:n,skipped:skipped,dupes:dupes,dupeDiff:dupeDiff,fmt:fmt};
}
/* Punctuation/abbreviation-insensitive, so files from different sources do not
   report thousands of false "revised" descriptions. */
function normDesc(s){
  return String(s||"").toLowerCase()
    .replace(/w\/o/g," without ").replace(/w\//g," with ").replace(/&/g," and ")
    .replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim();
}
/* Split a code map into codes billable in the bundled set vs category headers,
   for like-for-like comparison against the bundled billable-only year. */
function billableFilter(map,cmMap){
  var kept=Object.create(null),excluded=[];
  Object.keys(map).forEach(function(k){
    var e=cmMap?cmMap[k]:null;
    if(e&&!e.b)excluded.push(k);
    else kept[k]=map[k];
  });
  return {map:kept,excluded:excluded};
}
function compareSets(a,b){
  var added=[],removed=[],changed=[],same=0,k;
  Object.keys(b).sort().forEach(function(k){
    if(!a[k])added.push({key:k,code:b[k].code,newDesc:b[k].desc});
    else if(normDesc(a[k].desc)!==normDesc(b[k].desc))changed.push({key:k,code:b[k].code,oldDesc:a[k].desc,newDesc:b[k].desc});
    else same++;
  });
  Object.keys(a).sort().forEach(function(k){if(!b[k])removed.push({key:k,code:a[k].code,oldDesc:a[k].desc});});
  return {added:added,removed:removed,changed:changed,same:same};
}
/* Possible replacements: new codes that share the longest prefix (3+ characters) with a deleted code. Not an official crosswalk. */
function replacementFinder(added){
  var by=Object.create(null);
  added.forEach(function(a){for(var l=3;l<=a.key.length;l++){var p=a.key.slice(0,l);(by[p]=by[p]||[]).push(a);}});
  return function(key){
    for(var l=key.length-1;l>=3;l--){var arr=by[key.slice(0,l)];if(arr&&arr.length)return arr.slice(0,6);}
    return [];
  };
}
function checkCodes(text,a,b,cmp){
  var seen={},out=[],ignored=[],find=replacementFinder(cmp.added);
  String(text||"").split(/[\s,;|]+/).forEach(function(tok){
    if(!tok)return;
    var k=normCode(tok);
    if(!goodCode(k)){ignored.push(tok);return;}
    if(seen[k])return;seen[k]=1;
    var oa=a[k],nb=b[k],st,rep=[];
    if(!oa&&!nb)st="Not found in either file";
    else if(oa&&!nb){st="Deleted in the new year";rep=find(k);}
    else if(!oa&&nb)st="New code (not in the old file)";
    else if(normDesc(oa.desc)!==normDesc(nb.desc))st="Description revised";
    else st="Unchanged";
    out.push({key:k,code:(nb||oa||{code:tok}).code,status:st,oldDesc:oa?oa.desc:"",newDesc:nb?nb.desc:"",repl:rep});
  });
  out.ignored=ignored;
  return out;
}
M.diff={parse:parseCodeSet,compare:compareSets,check:checkCodes,replacements:replacementFinder,billableFilter:billableFilter,normDesc:normDesc};
function bundledSet(){
  var cx=cmIndex(),m=Object.create(null);
  cx.list.forEach(function(e){if(e.b)m[e.c]={code:dot(e.c),desc:e.d};});
  return m;
}

function mountDiff(rootEl){
  rootEl.innerHTML=BANNER+
   '<div class="mrb-card"><h4>Where to get the files</h4><p class="mrb-small">This hub bundles only the current ICD-10-CM year, so bring the old and new year yourself. ICD-10-CM: download the annual code files from the CMS ICD-10 page (cms.gov, Medicare, Coding, ICD-10) or from CDC NCHS; the "code descriptions in tabular order" text file works as is. ICD-10-PCS comes from the same CMS page. HCPCS Level II: the quarterly update files on cms.gov. Paste or drop one file per box. Accepted layouts: a CSV or TSV with code and description columns, a CMS order file, or lines of "CODE description".</p></div>'+
   '<div class="mrb-cols"><div class="mrb-card"><h4>Old year</h4><div class="mrb-drop" id="cdDropA">Drop a file or <label style="text-decoration:underline;cursor:pointer">browse<input type="file" id="cdFileA" hidden></label></div><textarea id="cdA" spellcheck="false" style="margin-top:6px" placeholder="A000    Cholera due to Vibrio cholerae 01, biovar cholerae"></textarea><div class="mrb-small" id="cdSa"></div></div>'+
   '<div class="mrb-card"><h4>New year</h4><div class="mrb-drop" id="cdDropB">Drop a file or <label style="text-decoration:underline;cursor:pointer">browse<input type="file" id="cdFileB" hidden></label></div><textarea id="cdB" spellcheck="false" style="margin-top:6px"></textarea><div class="mrb-small" id="cdSb"></div>'+
   '<label class="mrb-small"><input type="checkbox" id="cdBun"> Use the bundled FY2027 ICD-10-CM billable codes as the new year</label>'+
   '<label class="mrb-small" style="display:block"><input type="checkbox" id="cdBunFilter" checked> With the bundled year, exclude old-file category headers (non-billable in FY2027) so deleted counts are like-for-like. Untick to see the raw comparison, where every old-file header reports as Deleted.</label></div></div>'+
   '<div class="mrb-bar"><button type="button" class="mrb-btn pri" id="cdGo">Compare</button><span class="mrb-msg" id="cdMsg" aria-live="polite"></span></div>'+
   '<div class="mrb-card" id="cdRes" hidden><div class="mrb-kpi" id="cdKpi"></div><div class="mrb-bar" style="margin:8px 0"><label class="mrb-small">Show <select id="cdView"><option value="all">All changes</option><option value="added">New codes</option><option value="removed">Deleted codes</option><option value="changed">Revised descriptions</option></select></label>'+
   '<input type="text" id="cdQ" placeholder="Search code or words" style="min-width:200px"><button type="button" class="mrb-btn" id="cdExp">Export CSV</button></div><div class="mrb-scroll"><table class="mrb-tbl" id="cdTbl"></table></div><div class="mrb-small" id="cdMore"></div></div>'+
   '<div class="mrb-card"><h4>Check my frequently used codes</h4><p class="mrb-small">Paste your own code list (any separators). After comparing, each code is reported as deleted, revised, new, unchanged or not found.</p><textarea id="cdMine" spellcheck="false" style="min-height:90px"></textarea><div class="mrb-bar" style="margin-top:6px"><button type="button" class="mrb-btn" id="cdChk">Check codes</button><button type="button" class="mrb-btn" id="cdChkExp" disabled>Export CSV</button></div><div class="mrb-scroll" style="margin-top:6px" id="cdChkOut" hidden></div></div>';
  var S={a:null,b:null,cmp:null,rows:[],mine:[]};
  function parseBox(id,statId){var p=parseCodeSet($(id).value);$(statId).textContent=p.n?(p.n.toLocaleString()+" codes read"+(p.skipped?" ("+p.skipped+" lines skipped)":"")+(p.dupes?" ("+p.dupes+" duplicate code rows collapsed, last description kept"+(p.dupeDiff?", "+p.dupeDiff+" with a different description":"")+")":"")+", layout: "+p.fmt):($(id).value.trim()?"No codes recognised. Check the layout.":"");return p;}
  function compare(){
    var pa=parseBox("cdA","cdSa");S.a=pa.map;
    var pb;
    if($("cdBun").checked){
      ensureCM().then(function(){
        S.b=bundledSet();
        var bf=billableFilter(S.a,cmIndex().map);
        S.bundledExcluded=bf.excluded.length;
        if($("cdBunFilter").checked)S.a=bf.map;
        $("cdSb").textContent=Object.keys(S.b).length.toLocaleString()+" bundled FY2027 billable codes";
        finish();
      }).catch(function(e){$("cdMsg").textContent=e.message;$("cdMsg").className="mrb-msg err";});
      return;
    }
    S.bundledExcluded=0;
    pb=parseBox("cdB","cdSb");S.b=pb.map;finish();
  }
  function finish(){
    var na=Object.keys(S.a).length,nb=Object.keys(S.b).length,m=$("cdMsg");
    if(!na||!nb){m.textContent="Both the old and the new year need codes.";m.className="mrb-msg err";return;}
    S.cmp=compareSets(S.a,S.b);
    m.textContent=S.bundledExcluded?("Bundled new year is billable-only: the old file contains "+S.bundledExcluded.toLocaleString()+" category header code(s) that are non-billable in FY2027. "+($("cdBunFilter").checked?"They were excluded from this comparison for a like-for-like count.":"They are included and report as Deleted, inflating that count.")):"";
    m.className="mrb-msg"+(S.bundledExcluded?"":" ok");
    var find=replacementFinder(S.cmp.added);
    S.rows=[];
    S.cmp.removed.forEach(function(x){S.rows.push({t:"Deleted",code:x.code,o:x.oldDesc,n:"",r:find(x.key).map(function(a){return a.code;}).join(" ")});});
    S.cmp.changed.forEach(function(x){S.rows.push({t:"Revised",code:x.code,o:x.oldDesc,n:x.newDesc,r:""});});
    S.cmp.added.forEach(function(x){S.rows.push({t:"New",code:x.code,o:"",n:x.newDesc,r:""});});
    $("cdRes").hidden=false;
    $("cdKpi").innerHTML='<div><span class="mrb-small">Old file</span><b>'+na.toLocaleString()+'</b></div><div><span class="mrb-small">New file</span><b>'+nb.toLocaleString()+'</b></div><div><span class="mrb-small">New codes</span><b>'+S.cmp.added.length.toLocaleString()+'</b></div><div><span class="mrb-small">Deleted codes</span><b>'+S.cmp.removed.length.toLocaleString()+'</b></div><div><span class="mrb-small">Revised descriptions</span><b>'+S.cmp.changed.length.toLocaleString()+'</b></div><div><span class="mrb-small">Unchanged</span><b>'+S.cmp.same.toLocaleString()+'</b></div>';
    renderTbl();
  }
  var CAP=1000;
  function filtered(){
    var v=$("cdView").value,q=$("cdQ").value.trim().toLowerCase();
    return S.rows.filter(function(r){
      if(v==="added"&&r.t!=="New")return false;if(v==="removed"&&r.t!=="Deleted")return false;if(v==="changed"&&r.t!=="Revised")return false;
      return !q||(r.code+" "+r.o+" "+r.n+" "+r.r).toLowerCase().indexOf(q)>=0;
    });
  }
  function renderTbl(){
    var f=filtered();
    $("cdTbl").innerHTML='<tr><th>Change</th><th>Code</th><th>Old description</th><th>New description</th><th>Possible replacements (same prefix, unverified)</th></tr>'+f.slice(0,CAP).map(function(r){return '<tr><td>'+r.t+'</td><td>'+esc(r.code)+'</td><td>'+esc(r.o)+'</td><td>'+esc(r.n)+'</td><td>'+esc(r.r)+'</td></tr>';}).join("");
    $("cdMore").textContent=f.length+" rows match"+(f.length>CAP?"; the first "+CAP+" are shown, the CSV export has all of them.":".");
  }
  $("cdGo").addEventListener("click",compare);
  $("cdView").addEventListener("change",renderTbl);$("cdQ").addEventListener("input",renderTbl);
  $("cdA").addEventListener("input",function(){parseBox("cdA","cdSa");});$("cdB").addEventListener("input",function(){parseBox("cdB","cdSb");});
  $("cdExp").addEventListener("click",function(){
    var out=[["Change","Code","Old description","New description","Possible replacements (same prefix, unverified)"]];
    filtered().forEach(function(r){out.push([r.t,r.code,r.o,r.n,r.r]);});downloadCSV(out,"code-set-changes.csv");
  });
  function loadInto(id,statId){return function(fl){readTableFile(fl[0]).then(function(t){$(id).value=t;parseBox(id,statId);}).catch(function(e){$(statId).textContent=e.message;});};}
  dropzone($("cdDropA"),$("cdFileA"),loadInto("cdA","cdSa"));dropzone($("cdDropB"),$("cdFileB"),loadInto("cdB","cdSb"));
  $("cdChk").addEventListener("click",function(){
    if(!S.cmp){$("cdMsg").textContent="Compare the two years first.";$("cdMsg").className="mrb-msg err";return;}
    S.mine=checkCodes($("cdMine").value,S.a,S.b,S.cmp);
    var box=$("cdChkOut");box.hidden=false;
    var ignNote=S.mine.ignored&&S.mine.ignored.length?'<p class="mrb-small">'+S.mine.ignored.length+' token(s) were not recognised as codes and were ignored: '+esc(S.mine.ignored.slice(0,12).join(", "))+'</p>':"";
    box.innerHTML=S.mine.length?'<table class="mrb-tbl"><tr><th>Code</th><th>Status</th><th>Old description</th><th>New description</th><th>Possible replacements</th></tr>'+S.mine.map(function(r){
      var cls=r.status==="Deleted in the new year"?"r":r.status==="Description revised"?"y":r.status==="Unchanged"?"g":"";
      return '<tr><td>'+esc(r.code)+'</td><td><span class="mrb-badge '+cls+'">'+esc(r.status)+'</span></td><td>'+esc(r.oldDesc)+'</td><td>'+esc(r.newDesc)+'</td><td>'+esc(r.repl.map(function(x){return x.code;}).join(" "))+'</td></tr>';
    }).join("")+'</table>'+ignNote:'No codes recognised in the list.'+ignNote;
    $("cdChkExp").disabled=!S.mine.length;
  });
  $("cdChkExp").addEventListener("click",function(){
    var out=[["Code","Status","Old description","New description","Possible replacements (same prefix, unverified)"]];
    S.mine.forEach(function(r){out.push([r.code,r.status,r.oldDesc,r.newDesc,r.repl.map(function(x){return x.code;}).join(" ")]);});downloadCSV(out,"my-codes-check.csv");
  });
  rootEl.__diff={state:S,compare:compare};
}
register({id:"med-codeset-diff",widget:"medcodesetdiff",name:"Code Set Change Finder (Year over Year)",
  desc:"Paste or drop the old-year and new-year code files (ICD-10-CM, ICD-10-PCS, HCPCS or CPT lists with code and description) and see the new codes, deleted codes and revised descriptions with counts, a search box and CSV export. Paste your own frequently used codes to see which were deleted or changed. Bring your own files: where to download them is explained in the tool. Everything stays in this tab.",
  mount:mountDiff});

/* ================================================================== 4. SEVERITY AND RISK LOOKUP (bring your own file) */
function classifySev(v){
  var s=String(v==null?"":v).toUpperCase().trim();
  if(!s||/NON|NOT|NONE|^N$|^0$|^NO$/.test(s))return "";
  if(/^CC\s*(\/|OR)\s*MCC$|^MCC\s*(\/|OR)\s*CC$/.test(s))return ""; /* either/or is not a severity */
  if(/MCC/.test(s)||/MAJOR\s+(COMPLICATION|COMORBID)/.test(s))return "MCC";
  if(/(^|[^A-Z])CC([^A-Z]|$)/.test(s)||/COMPLICATION OR COMORBIDITY/.test(s)||/^COMORBIDITY$/.test(s))return "CC";
  return "";
}
/* Collection keys compare equal across leading-zero / case / spacing differences
   between CMS tables and Excel ("001" in one file, "1" in the other). */
function normColl(c){
  var s=String(c==null?"":c).trim().toUpperCase().replace(/[\s_-]+/g,"");
  if(/^\d+$/.test(s))s=s.replace(/^0+(?=\d)/,"");
  return s;
}
var SEV_RANK={"":0,CC:1,MCC:2};
function colIndex(head,re){for(var i=0;i<head.length;i++)if(re.test(String(head[i])))return i;return -1;}
/* cfg: {code, sev (column index or -1), allAs ("CC"|"MCC"|""), coll (column or -1)} */
function buildCcSet(rows,cfg,name,fy){
  var map=Object.create(null),st={MCC:0,CC:0,ignored:0,values:{},unrecognised:{}},n=0;
  rows.forEach(function(r){
    var k=normCode(r[cfg.code]);if(!goodCode(k)){st.ignored++;return;}
    var sev=cfg.allAs||classifySev(r[cfg.sev]);
    if(cfg.sev>=0){var raw=String(r[cfg.sev]||"").trim();if(raw&&Object.keys(st.values).length<12)st.values[raw]=1;}
    if(!sev){
      st.ignored++;
      var raw2=cfg.sev>=0?String(r[cfg.sev]||"").trim():"";
      if(raw2&&!/^(non|not|none|no|n|0)$/i.test(raw2))st.unrecognised[raw2]=(st.unrecognised[raw2]||0)+1;
      return;
    }
    var collRaw=cfg.coll>=0?String(r[cfg.coll]||"").trim():"";
    var coll=normColl(collRaw);
    var cur=map[k];
    if(!cur){map[k]={sev:sev,coll:coll,collRaw:collRaw};n++;}
    else if(SEV_RANK[sev]>SEV_RANK[cur.sev])map[k]={sev:sev,coll:coll,collRaw:collRaw};
  });
  /* distinct-code stats, not row counts */
  Object.keys(map).forEach(function(k){st[map[k].sev]++;});
  return {kind:"cc",name:name||"CC/MCC list",fy:fy||"",map:map,n:n,stats:st};
}
function buildHccSet(rows,cfg,name,fy){
  var map=Object.create(null),n=0,ign=0,conflicts={};
  rows.forEach(function(r){
    var k=normCode(r[cfg.code]),h=String(r[cfg.hcc]||"").trim();
    if(!goodCode(k)||!h){ign++;return;}
    var raf=cfg.raf>=0&&String(r[cfg.raf]).trim()!==""&&!isNaN(parseFloat(r[cfg.raf]))?parseFloat(r[cfg.raf]):null;
    var arr=map[k]||(map[k]=[]);
    var sameH=arr.filter(function(x){return x.h===h;});
    if(sameH.length&&raf!=null&&sameH[0].r!=null&&sameH[0].r!==raf)conflicts[h]=[sameH[0].r,raf];
    if(!arr.some(function(x){return x.h===h&&x.r===raf;})){arr.push({h:h,r:raf});}
  });
  n=Object.keys(map).length;
  return {kind:"hcc",name:name||"HCC map",fy:fy||"",map:map,n:n,stats:{ignored:ign,weightConflicts:conflicts}};
}
function buildPdxSet(rows,cfg,name,fy){
  var map=Object.create(null),n=0,ign=0;
  rows.forEach(function(r){
    var c=normColl(r[cfg.coll]),k=normCode(r[cfg.code]);
    if(!c||!goodCode(k)){ign++;return;}
    if(!(map[c]&&map[c][k]))n++;
    (map[c]=map[c]||{})[k]=1;
  });
  return {kind:"pdx",name:name||"PDX collections",fy:fy||"",map:map,n:n,stats:{ignored:ign,collections:Object.keys(map).length}};
}
/* Validate a remembered mapping fully before it can render or look up. Thin or
   corrupt sets are dropped (counted), never thrown on. */
function validateSets(arr){
  if(!Array.isArray(arr))return {sets:[],dropped:0};
  var sets=[],dropped=0;
  arr.forEach(function(s){
    var ok=s&&typeof s==="object"&&typeof s.name==="string"&&s.map&&typeof s.map==="object"&&!Array.isArray(s.map)&&
      s.stats&&typeof s.stats==="object"&&typeof s.n==="number";
    if(ok&&s.kind==="cc"){
      ok=typeof s.stats.MCC==="number"&&typeof s.stats.CC==="number"&&typeof s.stats.ignored==="number"&&
        Object.keys(s.map).every(function(k){var e=s.map[k];return e&&(e.sev==="CC"||e.sev==="MCC")&&typeof e.coll==="string";});
      if(ok)Object.keys(s.map).forEach(function(k){s.map[k].coll=normColl(s.map[k].coll);});
    }else if(ok&&s.kind==="hcc"){
      ok=typeof s.stats.ignored==="number"&&Object.keys(s.map).every(function(k){
        return Array.isArray(s.map[k])&&s.map[k].every(function(x){return x&&typeof x.h==="string"&&(x.r==null||typeof x.r==="number");});
      });
    }else if(ok&&s.kind==="pdx"){
      ok=typeof s.stats.ignored==="number"&&typeof s.stats.collections==="number"&&
        Object.keys(s.map).every(function(k){return s.map[k]&&typeof s.map[k]==="object";});
      if(ok){var nm=Object.create(null);Object.keys(s.map).forEach(function(k){nm[normColl(k)]=s.map[k];});s.map=nm;}
    }else ok=false;
    if(ok){if(typeof s.fy!=="string")s.fy="";sets.push(s);}
    else dropped++;
  });
  return {sets:sets,dropped:dropped};
}
function parseEncounterCodes(text){
  var seen={},out=[],ignored=[];
  String(text||"").split(/[\s,;|]+/).forEach(function(tok){
    if(!tok)return;
    var k=normCode(tok);
    if(/^[A-Z][0-9][0-9A-Z]{1,5}$/.test(k)){if(!seen[k]){seen[k]=1;out.push(k);}else seen[k]++;}
    else ignored.push(tok);
  });
  return {codes:out,ignored:ignored,dupes:Object.keys(seen).filter(function(k){return seen[k]>1;})};
}
/* sets: array of built sets. opts: {pdx: principal diagnosis code, desc: function(codeKey)->description|null} */
function lookupCodes(text,sets,opts){
  opts=opts||{};
  var pc=parseEncounterCodes(text),pdx=normCode(opts.pdx),ccSets=sets.filter(function(s){return s.kind==="cc";}),hccSets=sets.filter(function(s){return s.kind==="hcc";}),pdxSets=sets.filter(function(s){return s.kind==="pdx";});
  var rows=[],cnt={MCC:0,CC:0,excluded:0,unverified:0,none:0};
  var hccAll={};
  pc.codes.forEach(function(k){
    var r={key:k,code:dot(k),desc:opts.desc?(opts.desc(k)||""):"",sev:"",src:"",coll:"",excluded:null,eff:"",hcc:[],notes:[],isPdx:false};
    if(k===pdx){r.isPdx=true;r.notes.push("Principal diagnosis: CC/MCC status applies to secondary diagnoses, so it is not counted.");}
    ccSets.forEach(function(s){var e=s.map[k];if(e&&SEV_RANK[e.sev]>SEV_RANK[r.sev]){r.sev=e.sev;r.src=s.name;r.coll=e.coll;}});
    if(r.sev&&!r.isPdx){
      if(r.coll){
        if(pdx&&pdxSets.length){
          var collPresent=pdxSets.some(function(s){return !!s.map[r.coll];});
          if(!collPresent){
            r.excluded=null;
            r.notes.push("Exclusion unverified: collection "+r.coll+" is not present in your PDX file at all, so this cannot be called not excluded. Check the collection numbering and table year in both files.");
          }else{
            var inColl=pdxSets.some(function(s){return s.map[r.coll]&&s.map[r.coll][pdx];});
            r.excluded=inColl;
            if(inColl)r.notes.push("Excluded: principal diagnosis "+dot(pdx)+" is in exclusion collection "+r.coll+" in your PDX file, so it does not act as a "+r.sev+" for this principal diagnosis.");
            else r.notes.push("Not excluded: "+dot(pdx)+" is not in collection "+r.coll+" in your PDX file.");
          }
        }else if(!pdx){r.excluded=null;r.notes.push("Has exclusion collection "+r.coll+". Enter the principal diagnosis (and load a PDX collection file) to check the exclusion.");}
        else{r.excluded=null;r.notes.push("Has exclusion collection "+r.coll+" but no PDX collection file is loaded, so the exclusion is unverified.");}
      }
      r.eff=r.excluded===true?"":r.sev;
      if(r.excluded===true)cnt.excluded++;
      else{cnt[r.sev]++;if(r.coll&&r.excluded===null)cnt.unverified++;}
    }else if(!r.sev&&ccSets.length){r.notes.push("Not on your CC/MCC list (treated as non-CC).");cnt.none++;}
    hccSets.forEach(function(s){(s.map[k]||[]).forEach(function(x){if(!r.hcc.some(function(y){return y.h===x.h&&y.r===x.r;}))r.hcc.push({h:x.h,r:x.r,src:s.name});});});
    r.hcc.forEach(function(x){
      if(!hccAll[x.h])hccAll[x.h]={r:x.r,n:0,weights:{}};
      hccAll[x.h].n++;
      if(x.r!=null)hccAll[x.h].weights[x.r]=1;
      if(hccAll[x.h].r==null&&x.r!=null)hccAll[x.h].r=x.r;
    });
    rows.push(r);
  });
  var highest=cnt.MCC?"MCC":cnt.CC?"CC":"none";
  var hl=Object.keys(hccAll).sort(),rafSum=0,rafMissing=0;
  hl.forEach(function(h){if(hccAll[h].r==null)rafMissing++;else rafSum+=hccAll[h].r;});
  var expl=[];
  var fys={};sets.forEach(function(s){if(s.fy)fys[s.fy]=1;});
  var fyList=Object.keys(fys);
  if(fyList.length>1)expl.push("Mixed fiscal years: the loaded files are stamped "+fyList.join(", ")+". CC/MCC, PDX and HCC tables change by year; verify every file is the same fiscal year before relying on this.");
  else if(sets.length&&sets.some(function(s){return !s.fy;}))expl.push("Fiscal year not recorded for every loaded file. Record it when adding each file so mixed-year tables cannot combine silently.");
  if(ccSets.length){
    var top=rows.filter(function(r){return r.eff===highest;}).map(function(r){return r.code;});
    if(highest==="none")expl.push("Highest severity: none. No code on this encounter is a CC or MCC in the file(s) you loaded"+(rows.some(function(r){return r.excluded===true;})?" after applying PDX exclusions":"")+".");
    else expl.push("Highest severity: "+highest+", because "+top.join(", ")+" "+(top.length>1?"are":"is")+" listed as "+highest+" in "+ccSets.map(function(s){return s.name;}).join(" / ")+(pdx&&pdxSets.length&&!cnt.unverified?" and not excluded by the principal diagnosis "+dot(pdx):"")+".");
    if(cnt.unverified)expl.push(cnt.unverified+" CC/MCC code(s) have a PDX exclusion collection that could not be checked, so the result may be overstated.");
    if(cnt.excluded)expl.push(cnt.excluded+" code(s) would be CC/MCC but are excluded by the principal diagnosis.");
    expl.push("This is a lookup against the table you supplied. A DRG assignment also depends on the grouper, the principal diagnosis, discharge status and the table year.");
  }else expl.push("No CC/MCC list loaded.");
  if(hccSets.length){
    hl.forEach(function(h){
      var ws=Object.keys(hccAll[h].weights);
      if(ws.length>1)expl.push("HCC "+h+" appears with different weights ("+ws.join(", ")+") in your file; the sum uses the first-seen weight. Verify the mapping file.");
    });
    if(hl.length){expl.push(hl.length+" distinct HCC(s) found: "+hl.join(", ")+". "+(rafMissing?"Weights were not available for "+rafMissing+" of them. ":"")+"Sum of the weights listed in your file for these distinct HCCs: "+rafSum.toFixed(3)+". This is not a RAF score: hierarchies, interactions, demographic factors and normalisation are not applied.");}
    else expl.push("No code on this encounter maps to an HCC in the file(s) you loaded.");
  }
  return {rows:rows,counts:cnt,highest:highest,hccs:hl.map(function(h){return {h:h,r:hccAll[h].r};}),rafSum:rafSum,rafMissing:rafMissing,explanation:expl,ignored:pc.ignored,dupes:pc.dupes,total:pc.codes.length};
}
M.cc={buildCcSet:buildCcSet,buildHccSet:buildHccSet,buildPdxSet:buildPdxSet,lookup:lookupCodes,classify:classifySev,parseCodes:parseEncounterCodes,normColl:normColl,validateSets:validateSets};
var CC_KEY="stackpile.medcc.mapping.v1";
function mountCC(rootEl){
  rootEl.innerHTML=BANNER+
   '<div class="mrb-card"><h4>Where to get the files (nothing is bundled)</h4><ol class="mrb-steps"><li>CC and MCC lists: download them from CMS as part of the IPPS final rule tables for the fiscal year (the complete MCC list and complete CC list tables, with a PDX exclusion collection column). Table numbers change by year, so look for the tables named "MCC" and "CC" and the "PDX exclusion" table on the CMS IPPS page.</li><li>HCC mapping: the CMS-HCC risk adjustment mappings page on cms.gov, "Midyear/Final ICD-10 Mappings" (code to HCC) and the model software tables for RAF weights (coefficients).</li><li>If a file is an Excel workbook, drop the .xlsx directly (first sheet is read) or save it as CSV.</li></ol><p class="mrb-small">Your files are read in this tab and discarded when you close or reload it. There is an optional remember box below that saves only the mapping, never encounter codes.</p></div>'+
   '<div class="mrb-card"><h4>1. Add a mapping file</h4><div class="mrb-bar"><div class="mrb-drop" id="ccDrop" style="flex:1;min-width:220px">Drop one or more files or <label style="text-decoration:underline;cursor:pointer">browse<input type="file" id="ccFile" multiple hidden></label></div></div>'+
   '<details style="margin-top:6px"><summary class="mrb-small">Or paste CSV text</summary><textarea id="ccPaste" spellcheck="false" style="min-height:90px"></textarea><button type="button" class="mrb-btn" id="ccPasteGo">Add pasted data</button></details><div id="ccPending"></div><div class="mrb-msg" id="ccMsg" aria-live="polite"></div></div>'+
   '<div class="mrb-card"><h4>Loaded mappings</h4><div id="ccLoaded" class="mrb-small">None yet.</div>'+
   '<label class="mrb-small" style="display:block;margin-top:6px"><input type="checkbox" id="ccRem"> Remember this mapping in this browser (saves only the mapping, never encounter codes; off by default)</label><div class="mrb-bar"><span id="ccRemInfo" class="mrb-small"></span></div></div>'+
   '<div class="mrb-card"><h4>2. Encounter codes</h4><div class="mrb-bar"><label class="mrb-small">Principal diagnosis (optional, for PDX exclusions) <input type="text" id="ccPdx" style="width:110px"></label></div><textarea id="ccCodes" spellcheck="false" style="margin-top:6px;min-height:100px" placeholder="E11.9, I10, N18.4 ... (diagnosis codes only, no patient details)"></textarea>'+
   '<div class="mrb-bar" style="margin-top:6px"><button type="button" class="mrb-btn pri" id="ccGo">Look up</button><button type="button" class="mrb-btn" id="ccExp" disabled>Export CSV</button></div></div>'+
   '<div class="mrb-card" id="ccOut" hidden></div>';
  var S={sets:[],pending:[],last:null};
  function setMsg(m,err){var e=$("ccMsg");e.textContent=m;e.className="mrb-msg"+(err?" err":"");}
  function readFiles(fl){
    setMsg("Reading...");
    Promise.all(fl.map(function(f){return readTableFile(f).then(function(t){return {name:f.name,text:t};});})).then(function(arr){
      arr.forEach(addPending);setMsg(arr.length+" file(s) ready: check the column mapping below and press Apply.");
    }).catch(function(e){setMsg(e.message||String(e),true);});
  }
  function addPending(f){
    var rows=parseCSV(f.text);if(rows.length<2){setMsg("'"+f.name+"' has no data rows.",true);return;}
    var head=rows[0].map(function(h){return String(h).trim();});
    var looksHeader=!rows[0].some(function(c){return /^[A-Z][0-9][0-9A-Z](\.?[0-9A-Z]{1,4})?$/i.test(String(c).trim());});
    var p={id:Math.random().toString(36).slice(2),name:f.name,rows:rows,head:looksHeader,kind:"cc"};
    var h0=looksHeader?head:head.map(function(x,i){return "Column "+(i+1);});
    var iColl=colIndex(h0,/collection|pdx|exclu/i),iSev=colIndex(h0,/sev|mcc|^cc|flag|type|status/i),iCode=colIndex(h0,/code|dx|icd/i);
    if(colIndex(h0,/hcc/i)>=0)p.kind="hcc";
    else if(iColl>=0&&iSev<0&&(iColl<iCode||iCode<0||/pdx/i.test(f.name)||h0.length<=2))p.kind="pdx";
    else p.kind="cc";
    S.pending.push(p);renderPending();
  }
  function opts(h,sel,allowNone){return (allowNone?'<option value="-1">(none)</option>':'')+h.map(function(x,i){return '<option value="'+i+'"'+(i===sel?' selected':'')+'>'+esc(x)+'</option>';}).join("");}
  function renderPending(){
    $("ccPending").innerHTML=S.pending.map(function(p){
      var h=p.head?p.rows[0].map(function(x){return String(x).trim();}):p.rows[0].map(function(x,i){return "Column "+(i+1);});
      var data=p.head?p.rows.slice(1):p.rows,pv=data.slice(0,3);
      var g={code:Math.max(0,colIndex(h,/code|dx|icd/i)),sev:colIndex(h,/sev|mcc|^cc|flag|type|status/i),coll:colIndex(h,/collection|pdx|exclu/i),hcc:colIndex(h,/hcc|categ/i),raf:colIndex(h,/raf|weight|coef|factor/i)};
      if(p.kind==="pdx"){g.coll=Math.max(0,colIndex(h,/collection|exclu/i));g.code=colIndex(h,/pdx|code|dx/i);if(g.code===g.coll)g.code=Math.max(0,h.map(function(x,i){return i;}).filter(function(i){return i!==g.coll;})[0]);}
      return '<div class="mrb-card" style="margin-top:8px" data-p="'+p.id+'"><b>'+esc(p.name)+'</b> <span class="mrb-small">'+data.length.toLocaleString()+' rows</span>'+
       '<div class="mrb-bar" style="margin-top:6px"><label class="mrb-small">This file is <select data-k="kind"><option value="cc"'+(p.kind==="cc"?" selected":"")+'>CC/MCC list</option><option value="hcc"'+(p.kind==="hcc"?" selected":"")+'>HCC mapping</option><option value="pdx"'+(p.kind==="pdx"?" selected":"")+'>PDX exclusion collections</option></select></label>'+
       '<label class="mrb-small"><input type="checkbox" data-k="head"'+(p.head?" checked":"")+'> first row is a header</label>'+
       '<label class="mrb-small">Fiscal year of this file <input type="text" data-k="fy" placeholder="FY2027" style="width:90px"></label></div>'+
       '<div class="mrb-bar" style="margin-top:6px">'+
       (p.kind==="pdx"?'<label class="mrb-small">Collection column <select data-k="coll">'+opts(h,g.coll,false)+'</select></label><label class="mrb-small">Principal dx code column <select data-k="code">'+opts(h,g.code,false)+'</select></label>':
        '<label class="mrb-small">Code column <select data-k="code">'+opts(h,g.code,false)+'</select></label>'+
        (p.kind==="cc"?'<label class="mrb-small">Severity <select data-k="sev"><option value="-2">All rows are MCC</option><option value="-3">All rows are CC</option>'+opts(h,g.sev,false).replace('value="'+g.sev+'" selected','value="'+g.sev+'" selected')+'</select></label><label class="mrb-small">PDX exclusion collection column <select data-k="coll">'+opts(h,g.coll,true)+'</select></label>':
         '<label class="mrb-small">HCC column <select data-k="hcc">'+opts(h,Math.max(0,g.hcc),false)+'</select></label><label class="mrb-small">RAF weight column (optional) <select data-k="raf">'+opts(h,g.raf,true)+'</select></label>'))+
       '</div><div class="mrb-scroll" style="max-height:110px;margin-top:6px"><table class="mrb-tbl"><tr>'+h.map(function(x){return '<th>'+esc(x)+'</th>';}).join("")+'</tr>'+pv.map(function(r){return '<tr>'+h.map(function(x,i){return '<td>'+esc(r[i]||"")+'</td>';}).join("")+'</tr>';}).join("")+'</table></div>'+
       '<div class="mrb-bar" style="margin-top:6px"><button type="button" class="mrb-btn pri" data-a="apply">Apply mapping</button><button type="button" class="mrb-btn" data-a="drop">Discard</button></div></div>';
    }).join("");
    Array.prototype.forEach.call($("ccPending").querySelectorAll('select[data-k="sev"]'),function(sel){
      var card=sel.closest("[data-p]"),p=S.pending.filter(function(x){return x.id===card.getAttribute("data-p");})[0];
      var h=p.head?p.rows[0]:p.rows[0].map(function(x,i){return "Column "+(i+1);});var s=colIndex(h.map(String),/sev|mcc|^cc|flag|type|status/i);
      if(s>=0)sel.value=String(s);else if(/mcc/i.test(p.name))sel.value="-2";else if(/(^|[^m])cc/i.test(p.name))sel.value="-3";
    });
  }
  $("ccPending").addEventListener("change",function(e){
    var t=e.target,card=t.closest("[data-p]");if(!card)return;
    var p=S.pending.filter(function(x){return x.id===card.getAttribute("data-p");})[0];if(!p)return;
    var k=t.getAttribute("data-k");
    if(k==="kind"){p.kind=t.value;renderPending();}
    else if(k==="head"){p.head=t.checked;renderPending();}
  });
  $("ccPending").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-a]");if(!b)return;
    var card=b.closest("[data-p]"),id=card.getAttribute("data-p"),p=S.pending.filter(function(x){return x.id===id;})[0];if(!p)return;
    if(b.getAttribute("data-a")==="drop"){S.pending=S.pending.filter(function(x){return x.id!==id;});renderPending();return;}
    function val(k,def){var el=card.querySelector('select[data-k="'+k+'"]');return el?+el.value:def;}
    var fyEl=card.querySelector('input[data-k="fy"]'),fy=fyEl?fyEl.value.trim():"";
    var data=p.head?p.rows.slice(1):p.rows,set;
    if(p.kind==="cc"){
      var sv=val("sev",-1);set=buildCcSet(data,{code:val("code",0),sev:sv>=0?sv:-1,allAs:sv===-2?"MCC":sv===-3?"CC":"",coll:val("coll",-1)},p.name,fy);
      if(!set.n){setMsg("No CC or MCC rows were recognised in '"+p.name+"'. Values seen in the severity column: "+(Object.keys(set.stats.values).join(", ")||"none")+". Choose the right column, or use 'All rows are MCC/CC' if the file is a single-severity list.",true);return;}
    }else if(p.kind==="hcc"){
      set=buildHccSet(data,{code:val("code",0),hcc:val("hcc",1),raf:val("raf",-1)},p.name,fy);
      if(!set.n){setMsg("No code to HCC rows were recognised in '"+p.name+"'. Check the code and HCC columns.",true);return;}
    }else{
      set=buildPdxSet(data,{coll:val("coll",0),code:val("code",1)},p.name,fy);
      if(!set.n){setMsg("No collection rows were recognised in '"+p.name+"'. Check the columns.",true);return;}
    }
    S.sets.push(set);S.pending=S.pending.filter(function(x){return x.id!==id;});renderPending();renderLoaded();persist();
    var extra="";
    if(set.kind==="cc"&&set.stats.unrecognised&&Object.keys(set.stats.unrecognised).length)
      extra=" Warning: severity values not recognised and treated as non-CC: "+Object.keys(set.stats.unrecognised).map(function(v){return "'"+v+"' ("+set.stats.unrecognised[v]+" rows)";}).join(", ")+". If Y/1 means CC or MCC in your file, re-add it with 'All rows are CC/MCC' or fix the column.";
    if(!fy)extra+=" No fiscal year was recorded for this file.";
    setMsg("Added '"+p.name+"': "+set.n.toLocaleString()+" "+(set.kind==="pdx"?"collection entries":"codes")+"."+extra,!!extra);
  });
  function renderLoaded(){
    $("ccLoaded").innerHTML=S.sets.length?('<table class="mrb-tbl"><tr><th>Name</th><th>Type</th><th>Fiscal year</th><th>Entries</th><th>Detail</th><th></th></tr>'+S.sets.map(function(s,i){
      var st=s.stats||{};
      var d=s.kind==="cc"?("MCC "+(st.MCC||0)+" distinct, CC "+(st.CC||0)+" distinct, ignored rows "+(st.ignored||0)+
          (st.unrecognised&&Object.keys(st.unrecognised).length?"; unrecognised severity: "+Object.keys(st.unrecognised).join(", "):""))
        :s.kind==="hcc"?("ignored rows "+(st.ignored||0)) :((st.collections||0)+" collections");
      return '<tr><td>'+esc(s.name)+'</td><td>'+({cc:"CC/MCC",hcc:"HCC",pdx:"PDX collections"})[s.kind]+'</td><td>'+esc(s.fy||"not recorded")+'</td><td>'+s.n.toLocaleString()+'</td><td>'+esc(d)+'</td><td><button type="button" class="mrb-btn" data-rm="'+i+'">Remove</button></td></tr>';
    }).join("")+'</table>'):'None yet.';
  }
  $("ccLoaded").addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-rm]");if(!b)return;S.sets.splice(+b.getAttribute("data-rm"),1);renderLoaded();persist();});
  function persist(){
    var box=$("ccRem");
    try{
      if(box.checked){root.localStorage.setItem(CC_KEY,JSON.stringify(S.sets));$("ccRemInfo").textContent="Mapping saved in this browser ("+S.sets.length+" set(s)). Encounter codes are never saved.";}
      else{root.localStorage.removeItem(CC_KEY);}
    }catch(e){$("ccRemInfo").textContent="Could not save (storage full or blocked). The mapping stays in this tab only.";}
  }
  $("ccRem").addEventListener("change",function(){if(!this.checked)$("ccRemInfo").textContent="";persist();});
  (function offerRemembered(){
    var raw=null;try{raw=root.localStorage.getItem(CC_KEY);}catch(e){}
    if(!raw)return;
    $("ccRemInfo").innerHTML='A remembered mapping exists. <button type="button" class="mrb-btn" id="ccLoadRem">Load it</button> <button type="button" class="mrb-btn" id="ccForget">Forget it</button>';
    $("ccLoadRem").addEventListener("click",function(){
      try{
        var v=validateSets(JSON.parse(raw));
        S.sets=v.sets;renderLoaded();$("ccRem").checked=true;
        $("ccRemInfo").textContent=v.sets.length?("Remembered mapping loaded ("+v.sets.length+" set(s)"+(v.dropped?", "+v.dropped+" incomplete set(s) dropped":"")+").")
          :"The remembered mapping was incomplete and could not be used. Add the files again.";
      }catch(e){$("ccRemInfo").textContent="The remembered mapping could not be read.";}
    });
    $("ccForget").addEventListener("click",function(){try{root.localStorage.removeItem(CC_KEY);}catch(e){}$("ccRemInfo").textContent="Remembered mapping removed.";});
  })();
  dropzone($("ccDrop"),$("ccFile"),readFiles);
  $("ccPasteGo").addEventListener("click",function(){var t=$("ccPaste").value;if(t.trim()){addPending({name:"pasted data",text:t});$("ccPaste").value="";}});
  function descFn(){return root.MED_CM27?function(k){var e=cmIndex().map[k];return e?e.d:null;}:null;}
  function lookup(){
    var go=function(){
      var res=lookupCodes($("ccCodes").value,S.sets,{pdx:$("ccPdx").value,desc:descFn()});S.last=res;
      var out=$("ccOut");out.hidden=false;
      if(!res.total){out.innerHTML='<span class="mrb-bad">No diagnosis codes found. Paste codes like E11.9, I10 separated by spaces, commas or lines.</span>';$("ccExp").disabled=true;return;}
      var haveCC=S.sets.some(function(s){return s.kind==="cc";}),haveH=S.sets.some(function(s){return s.kind==="hcc";});
      var h='<div class="mrb-kpi">'+(haveCC?'<div><span class="mrb-small">Highest severity</span><b>'+res.highest+'</b></div><div><span class="mrb-small">MCC</span><b>'+res.counts.MCC+'</b></div><div><span class="mrb-small">CC</span><b>'+res.counts.CC+'</b></div><div><span class="mrb-small">Excluded by PDX</span><b>'+res.counts.excluded+'</b></div>':'')+(haveH?'<div><span class="mrb-small">Distinct HCCs</span><b>'+res.hccs.length+'</b></div>':'')+'<div><span class="mrb-small">Codes read</span><b>'+res.total+'</b></div></div>';
      h+='<div style="margin:8px 0">'+res.explanation.map(function(x){return '<p style="margin:4px 0">'+esc(x)+'</p>';}).join("")+'</div>';
      if(res.ignored.length)h+='<p class="mrb-small">Ignored as not diagnosis codes: '+esc(res.ignored.slice(0,12).join(", "))+(res.ignored.length>12?" ...":"")+'</p>';
      if(res.dupes.length)h+='<p class="mrb-small">Duplicates counted once: '+esc(res.dupes.join(", "))+'</p>';
      h+='<div class="mrb-scroll"><table class="mrb-tbl"><tr><th>Code</th><th>Description (bundled FY2027)</th>'+(haveCC?'<th>Severity</th><th>Exclusion</th><th>Counts as</th>':'')+(haveH?'<th>HCC (weight)</th>':'')+'<th>Notes</th></tr>'+res.rows.map(function(r){
        return '<tr><td><b>'+esc(r.code)+'</b></td><td>'+esc(r.desc)+'</td>'+(haveCC?'<td>'+(r.sev?'<span class="mrb-badge '+(r.sev==="MCC"?"r":"y")+'">'+r.sev+'</span>':'-')+'</td><td>'+(r.coll?esc(r.coll)+(r.excluded===true?" (excluded)":r.excluded===false?" (not excluded)":" (unchecked)"):'')+'</td><td>'+(r.eff||(r.sev?'excluded':'-'))+'</td>':'')+(haveH?'<td>'+esc(r.hcc.map(function(x){return x.h+(x.r==null?"":" ("+x.r+")");}).join("; "))+'</td>':'')+'<td>'+esc(r.notes.join(" "))+'</td></tr>';
      }).join("")+'</table></div>';
      out.innerHTML=h;$("ccExp").disabled=false;
    };
    if(root.MED_CM27)go();else ensureCM().then(go,go);
  }
  $("ccGo").addEventListener("click",lookup);
  $("ccExp").addEventListener("click",function(){
    if(!S.last)return;
    var out=[["Code","Description","Severity","Exclusion collection","Excluded by PDX","Counts as","HCC","RAF weight","Notes"]];
    S.last.rows.forEach(function(r){out.push([r.code,r.desc,r.sev,r.coll,r.excluded===true?"yes":r.excluded===false?"no":"",r.eff,r.hcc.map(function(x){return x.h;}).join("; "),r.hcc.map(function(x){return x.r==null?"":x.r;}).join("; "),r.notes.join(" ")]);});
    out.push([]);S.last.explanation.forEach(function(x){out.push(["Explanation",x]);});
    downloadCSV(out,"severity-lookup.csv");
  });
  rootEl.__cc={state:S,lookup:lookup,addPending:addPending};
}
register({id:"med-cc-mcc-lookup",widget:"medccmcc",name:"CC/MCC and HCC Lookup (Bring Your Own File)",
  desc:"Drop the CMS CC/MCC list (and optionally PDX exclusion collections) or an HCC mapping file, map its columns, then paste an encounter's diagnosis codes to see each code's CC or MCC status, PDX exclusions, HCC and weight, with counts, the highest severity and a plain explanation of why. Nothing is bundled and nothing is stored: files and codes stay in this tab (an optional remember-mapping box saves only the mapping).",
  mount:mountCC});
})(typeof window!=="undefined"?window:globalThis);

//# sourceMappingURL=med-ri-b.js.map
