/* Stackpile "soon" 1-click pipelines (13 Dec 2026): bank spend, email
   clean, job pack, NDA pack, QR poster, citations, social sizes,
   screenshot share. On-device; rules only, nothing invented. */
"use strict";
(function (root) {
  function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
  function csvCell(s){s=String(s==null?"":s);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}
  function toCsv(rows){return rows.map(function(r){return r.map(csvCell).join(",");}).join("\n")+"\n";}
  function parseCsv(text){
    var rows=[],row=[],cur="",q=false,i,c;
    text=String(text).replace(/^\uFEFF/,"");
    for(i=0;i<text.length;i++){c=text[i];
      if(q){if(c==='"'){if(text[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=c;}
      else if(c==='"')q=true;
      else if(c===","){row.push(cur);cur="";}
      else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(cur);cur="";if(row.some(function(x){return x.trim();}))rows.push(row);row=[];}
      else cur+=c;}
    row.push(cur);if(row.some(function(x){return x.trim();}))rows.push(row);
    return rows;
  }
  function textFile(name,text,type){return {name:name,blob:new Blob([text],{type:type||"text/plain;charset=utf-8"}) };}
  function pack(name,downloads,note){return {kind:"pack",name:name,downloads:downloads,note:note};}
  async function readAll(inp){
    var fs=(inp&&inp.files)||[];
    if(!fs.length)throw new Error("Choose a file first.");
    var out=[];
    for(var i=0;i<fs.length;i++)out.push({name:fs[i].name||("file-"+(i+1)),text:await fs[i].text(),file:fs[i]});
    return out;
  }
  function lines(t){return String(t).split(/\r?\n/).map(function(l){return l.trim();}).filter(Boolean);}

  /* ---- bank statement categorisation (India UPI/merchant rules) ---- */
  var BANK_RULES=[
    ["Food & dining",/swiggy|zomato|restaurant|cafe|coffee|dominos|pizza|mcdonald|kfc|blinkit|zepto|bigbasket|grocery|dmart|reliance fresh/i],
    ["Transport",/uber|ola|rapido|irctc|metro|petrol|fuel|hpcl|iocl|bpcl|fastag|toll|redbus|makemytrip|indigo|air india/i],
    ["Shopping",/amazon|flipkart|myntra|ajio|meesho|nykaa|croma|reliance digital/i],
    ["Bills & utilities",/electricity|bescom|tneb|mseb|water bill|broadband|airtel|jio|vodafone|vi |bsnl|dth|gas|lpg|indane/i],
    ["Subscriptions",/netflix|prime video|hotstar|spotify|youtube|apple\.com|google play|microsoft|adobe|chatgpt|openai/i],
    ["Health",/apollo|pharmacy|medplus|1mg|pharmeasy|hospital|clinic|diagnostic/i],
    ["EMI & loans",/emi|loan|credit card payment|card payment|nach|ecs debit/i],
    ["Rent & housing",/rent|maintenance|society|nobroker|magicbricks/i],
    ["Income",/salary|interest credit|refund|cashback|neft cr|imps cr|upi cr/i],
    ["Transfers",/upi|imps|neft|rtgs|transfer/i],
    ["Cash",/atm|cash withdrawal/i],
    ["Fees & charges",/charge|fee|gst|penalty|annual fee/i]
  ];
  function categorise(desc){for(var i=0;i<BANK_RULES.length;i++)if(BANK_RULES[i][1].test(desc))return BANK_RULES[i][0];return "Other";}
  function amount(v){var n=parseFloat(String(v||"").replace(/[^0-9.\-]/g,""));return isNaN(n)?0:n;}

  /* ---- email validation (syntax + role/disposable flags, no SMTP) ---- */
  var ROLE=/^(info|admin|support|sales|contact|hello|noreply|no-reply|postmaster|webmaster|office|enquiry|careers|hr)@/i;
  var DISPOSABLE=/@(mailinator|tempmail|10minutemail|guerrillamail|yopmail|throwaway|fakeinbox)\./i;
  function checkEmail(e){
    e=String(e||"").trim().toLowerCase();
    if(!/^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(e))return {email:e,ok:false,reason:"invalid syntax"};
    if(/\.\./.test(e)||/^\.|\.@|@\.|\.$/.test(e))return {email:e,ok:false,reason:"invalid dots"};
    var tld=e.split(".").pop();
    if(tld.length<2)return {email:e,ok:false,reason:"bad TLD"};
    var flags=[];
    if(ROLE.test(e))flags.push("role address");
    if(DISPOSABLE.test(e))flags.push("disposable domain");
    return {email:e,ok:true,reason:flags.join("; ")||"ok"};
  }

  /* ---- social / screenshot sizes ---- */
  var SOCIAL_SIZES=[["instagram-square",1080,1080],["instagram-portrait",1080,1350],["story-reel",1080,1920],["x-post",1600,900],["linkedin-post",1200,627],["og-share",1200,630],["youtube-thumb",1280,720]];
  function coverCrop(sw,sh,tw,th){
    var scale=Math.max(tw/sw,th/sh),w=tw/scale,h=th/scale;
    return {sx:(sw-w)/2,sy:(sh-h)/2,sw:w,sh:h,tw:tw,th:th};
  }
  async function loadBitmap(file){
    if(typeof createImageBitmap==="function"){try{return await createImageBitmap(file);}catch(e){}}
    if(typeof document==="undefined")throw new Error("Image pipelines need a browser — open stackpile.dev to run this.");
    return await new Promise(function(res,rej){
      var img=new Image(),url=URL.createObjectURL(file);
      img.onload=function(){URL.revokeObjectURL(url);res(img);};
      img.onerror=function(){URL.revokeObjectURL(url);rej(new Error("Could not read that image."));};
      img.src=url;
    });
  }
  async function renderSize(file,tw,th,type,quality){
    var bmp=await loadBitmap(file);
    var sw=bmp.width,sh=bmp.height,c=coverCrop(sw,sh,tw,th);
    var canvas=document.createElement("canvas");canvas.width=tw;canvas.height=th;
    var ctx=canvas.getContext("2d");
    ctx.fillStyle="#ffffff";ctx.fillRect(0,0,tw,th);
    ctx.drawImage(bmp,c.sx,c.sy,c.sw,c.sh,0,0,tw,th);
    var blob=await new Promise(function(res){canvas.toBlob(res,type||"image/png",quality);});
    if(!blob)throw new Error("Image export failed in this browser.");
    return blob;
  }

  var PRESETS=[
    {id:"bank-statement-spend",name:"Bank Statement → Categorise → Spend Report",short:"Bank statement → spend report",accept:".csv,.txt,.tsv",multiple:false,blog:"pipeline-bank-statement-categorise-spend-report",desc:"Drop a bank/UPI statement CSV: transactions are categorised (food, transport, bills, EMI…) and you get a cleaned CSV plus a spend summary. On-device — statements never upload.",steps:["Read statement","Categorise","Totals","Spend report"]},
    {id:"email-list-clean",name:"Email List → Validate → Dedupe → Clean CSV",short:"Email list → clean CSV",accept:".csv,.txt",multiple:false,blog:"pipeline-email-list-validate-dedupe-clean",desc:"Validate syntax, flag role and disposable addresses, remove duplicates, and download clean + rejected CSVs. No SMTP check is claimed.",steps:["Extract emails","Validate","Dedupe","Clean + rejected CSV"]},
    {id:"job-pack-jd",name:"JD + Profile → Cover Letter + Outreach + Tracker",short:"Job pack from a JD",accept:".txt,.md",multiple:true,blog:"pipeline-job-pack-cover-outreach-tracker",desc:"Pick the job description and your profile/résumé text: matched skills are listed honestly, then a cover letter, outreach email and application tracker are drafted from your words only.",steps:["Read JD + profile","Match skills","Cover letter","Outreach + tracker"]},
    {id:"nda-pack",name:"Deal Details → NDA Draft + Signing Checklist",short:"NDA draft pack",accept:".txt,.md,.json",multiple:false,blog:"pipeline-nda-draft-signing-checklist",desc:"A details file (parties, purpose, term) becomes a mutual-NDA draft in Markdown + printable HTML with a signing checklist. A draft to review, not legal advice.",steps:["Read details","Fill NDA draft","Printable HTML","Signing checklist"]},
    {id:"qr-menu-poster",name:"Menu / Price List → QR Poster + Price Sheet",short:"QR menu poster",accept:".csv,.txt,.md",multiple:false,blog:"pipeline-qr-menu-poster-price-sheet",desc:"Turn a menu or price list into a printable poster with a QR code of the list, plus a clean price-sheet CSV. Print it, stick it, done.",steps:["Parse list","Build QR","Poster HTML","Price sheet CSV"]},
    {id:"citations-assignment",name:"Sources → Citations + Outline → Assignment Pack",short:"Sources → assignment pack",accept:".txt,.md,.csv",multiple:false,blog:"pipeline-sources-citations-outline-assignment",desc:"Paste source lines (title, author, year, URL): get APA + MLA citations, an outline scaffold and a formatted assignment starter. Your words, structured.",steps:["Parse sources","APA + MLA citations","Outline","Assignment starter"]},
    {id:"social-sizes-pack",name:"Photo → All Social Sizes Pack",short:"Photo → social sizes",accept:"image/*",multiple:false,blog:"pipeline-photo-social-sizes-pack",desc:"One photo becomes Instagram square/portrait, story, X, LinkedIn, OG share and YouTube thumbnail sizes — centre-cropped on-device, metadata stripped by re-encoding.",steps:["Load photo","Centre-crop","7 sizes","Download pack"]},
    {id:"screenshot-share-pack",name:"Screenshot → Strip Metadata → Compress → Share Sizes",short:"Screenshot → share pack",accept:"image/*",multiple:false,blog:"pipeline-screenshot-strip-compress-share",desc:"Re-encode a screenshot to strip EXIF/metadata, compress it as JPEG, and make chat-friendly and document widths. Check the image for visible secrets first — this does not blur text.",steps:["Load screenshot","Strip metadata","Compress","Share widths"]}
  ];

  function stepChains(){return {
    "bank-statement-spend":[
      async function(inp){var fs=await readAll(inp);var rows=parseCsv(fs[0].text.replace(/\t/g,","));if(rows.length<2)throw new Error("Statement needs a header row plus transactions (CSV export from your bank).");return {rows:rows};},
      async function(cur){
        var head=cur.rows[0].map(function(h){return h.trim().toLowerCase();});
        function col(re){return head.findIndex(function(h){return re.test(h);});}
        var di=col(/date/),ni=col(/desc|narration|particular|remark|details|transaction/),dri=col(/debit|withdraw/),cri=col(/credit|deposit/),ai=col(/^amount|amt/);
        if(ni<0)ni=head.length>1?1:0;
        if(dri<0&&cri<0&&ai<0)throw new Error("No debit/credit/amount column found in that CSV.");
        var out=[["date","description","category","debit","credit"]],cats={},totD=0,totC=0;
        cur.rows.slice(1).forEach(function(r){
          var desc=(r[ni]||"").trim();if(!desc)return;
          var debit=dri>=0?Math.abs(amount(r[dri])):(ai>=0&&amount(r[ai])<0?Math.abs(amount(r[ai])):0);
          var credit=cri>=0?Math.abs(amount(r[cri])):(ai>=0&&amount(r[ai])>0?amount(r[ai]):0);
          var cat=categorise(desc);
          if(debit>0){cats[cat]=(cats[cat]||0)+debit;totD+=debit;}
          totC+=credit;
          out.push([di>=0?r[di]:"",desc,cat,debit?debit.toFixed(2):"",credit?credit.toFixed(2):""]);
        });
        if(out.length<2)throw new Error("No transactions parsed from that file.");
        var ranked=Object.keys(cats).sort(function(a,b){return cats[b]-cats[a];});
        var md="# Spend summary\n\nTransactions: "+(out.length-1)+" · Total debit: "+totD.toFixed(2)+" · Total credit: "+totC.toFixed(2)+" · Net: "+(totC-totD).toFixed(2)+"\n\n## Spend by category\n"+ranked.map(function(k){return "- "+k+": "+cats[k].toFixed(2)+(totD?" ("+(100*cats[k]/totD).toFixed(1)+"%)":"");}).join("\n")+"\n\nCategories are rule-based from narration text — check \"Other\" and Transfers before budgeting. Amounts are in your statement currency; nothing was uploaded.\n";
        return pack("bank-spend-pack",[textFile("categorised-statement.csv",toCsv(out),"text/csv"),textFile("spend-summary.md",md)],(out.length-1)+" transactions, "+ranked.length+" spend categories");
      }],
    "email-list-clean":[
      async function(inp){var fs=await readAll(inp);return {text:fs[0].text};},
      async function(cur){
        var found=(cur.text.match(/[^\s,;<>"]+@[^\s,;<>"]+/g)||[]).map(function(t){return t.replace(/[.)]+$/,"");});
        if(!found.length)throw new Error("No email addresses found in that file.");
        var seen={},clean=[["email","flags"]],rejected=[["email","reason"]],dupes=0;
        found.forEach(function(raw){
          var r=checkEmail(raw);
          if(seen[r.email]){dupes++;return;}
          seen[r.email]=1;
          if(r.ok)clean.push([r.email,r.reason==="ok"?"":r.reason]);
          else rejected.push([r.email,r.reason]);
        });
        var md="# Email list clean\n\nFound: "+found.length+" · Clean: "+(clean.length-1)+" · Rejected: "+(rejected.length-1)+" · Duplicates removed: "+dupes+"\n\nSyntax, role-address and disposable-domain checks only — mailboxes were NOT contacted (no SMTP verification), so a clean address can still bounce.\n";
        return pack("email-clean-pack",[textFile("clean-emails.csv",toCsv(clean),"text/csv"),textFile("rejected-emails.csv",toCsv(rejected),"text/csv"),textFile("clean-report.md",md)],(clean.length-1)+" clean, "+(rejected.length-1)+" rejected, "+dupes+" dupes");
      }],
    "job-pack-jd":[
      async function(inp){var fs=await readAll(inp);if(fs.length<2)throw new Error("Choose two files: the job description first, your profile/résumé text second.");return {jd:fs[0].text,profile:fs[1].text};},
      async function(cur){
        var SKILLS=["snowflake","dbt","sql","python","airflow","aws","azure","gcp","spark","pyspark","kafka","docker","kubernetes","react","javascript","typescript","java","excel","power bi","tableau","git","linux","api","etl","data modeling","machine learning","generative ai","cortex","soda","terraform","ci/cd"];
        var jd=cur.jd.toLowerCase(),pf=cur.profile.toLowerCase();
        var wanted=SKILLS.filter(function(s){return jd.indexOf(s)>=0;});
        var matched=wanted.filter(function(s){return pf.indexOf(s)>=0;});
        var missing=wanted.filter(function(s){return pf.indexOf(s)<0;});
        var role=(lines(cur.jd)[0]||"the role").slice(0,90);
        var cover="Dear Hiring Team,\n\nI am applying for "+role+".\n\nFrom my profile, the experience that maps directly to your description: "+(matched.join(", ")||"see attached résumé")+".\n\n[Add one proof line per matched skill: project, scale, result. Do not claim: "+(missing.join(", ")||"nothing flagged")+".]\n\nI would welcome a conversation about how this fits your team.\n\nRegards,\n[Your name]\n";
        var outreach="Subject: Application — "+role+"\n\nHi [Name],\n\nI have applied for "+role+". My background in "+(matched.slice(0,4).join(", ")||"the listed skills")+" maps closely to the description. Happy to share project details on a short call.\n\nThanks,\n[Your name]\n";
        var tracker=toCsv([["role","company","applied_date","status","matched_skills","gaps_to_prepare","next_step"],[role,"[company]","[date]","Applied",matched.join("; "),missing.join("; "),"Follow up in 5 working days"]]);
        var match="# Skill match (honest)\n\nJD skills found: "+(wanted.join(", ")||"none from the built-in list")+"\n\nMatched in your profile: "+(matched.join(", ")||"none")+"\n\nNot in your profile (prepare or do not claim): "+(missing.join(", ")||"none")+"\n";
        return pack("job-pack",[textFile("cover-letter.txt",cover),textFile("outreach-email.txt",outreach),textFile("application-tracker.csv",tracker,"text/csv"),textFile("skill-match.md",match)],matched.length+" matched, "+missing.length+" gaps");
      }],
    "nda-pack":[
      async function(inp){var fs=await readAll(inp);return {text:fs[0].text};},
      async function(cur){
        var d={};
        try{d=JSON.parse(cur.text);}catch(e){
          lines(cur.text).forEach(function(l){var m=l.match(/^([^:=]{2,40})[:=]\s*(.+)$/);if(m)d[m[1].trim().toLowerCase().replace(/\s+/g,"_")]=m[2].trim();});
        }
        var a=d.party_a||d.party1||"[Party A legal name]",b=d.party_b||d.party2||"[Party B legal name]";
        var purpose=d.purpose||"[purpose of disclosure]",term=d.term||d.duration||"2 years",law=d.governing_law||d.jurisdiction||"[governing law / courts]";
        var md="# Mutual Non-Disclosure Agreement (DRAFT)\n\nBetween **"+a+"** and **"+b+"**.\n\n## 1. Purpose\nConfidential information is shared solely for: "+purpose+".\n\n## 2. Confidential information\nNon-public business, technical and financial information disclosed by either party, marked confidential or reasonably understood to be confidential.\n\n## 3. Obligations\nEach party will: keep the information confidential; use it only for the Purpose; share it only with representatives who need it and are bound by similar duties; and protect it with at least reasonable care.\n\n## 4. Exclusions\nInformation that is public without breach, already known, independently developed, or required to be disclosed by law (with prompt notice where lawful).\n\n## 5. Term\nConfidentiality duties last "+term+" from disclosure.\n\n## 6. Return / destruction\nOn request, return or destroy confidential material and confirm in writing.\n\n## 7. No licence\nNo intellectual-property rights are granted by disclosure.\n\n## 8. Governing law\n"+law+".\n\nSigned:\n\n"+a+" — Name / Title / Date: ____________________\n\n"+b+" — Name / Title / Date: ____________________\n\n---\nDraft generated on-device from your details. This is not legal advice; have a lawyer review before signing, especially cross-border, employment and investment NDAs.\n";
        var html="<!doctype html><meta charset=utf-8><title>NDA draft</title><style>body{font-family:Georgia,serif;max-width:760px;margin:40px auto;padding:0 20px;line-height:1.6;color:#111}h1{font-size:22px}h2{font-size:16px;margin-top:24px}@media print{body{margin:0}}</style>"+md.split(/\n\n+/).map(function(p){
          if(/^# /.test(p))return "<h1>"+esc(p.slice(2))+"</h1>";
          if(/^## /.test(p))return "<h2>"+esc(p.slice(3))+"</h2>";
          return "<p>"+esc(p).replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/\n/g,"<br>")+"</p>";
        }).join("\n");
        var check="# Signing checklist\n\n- [ ] Legal names + addresses of both parties correct\n- [ ] Purpose narrow enough to be enforceable\n- [ ] Term ("+term+") agreed\n- [ ] Governing law ("+law+") agreed\n- [ ] Signatory authority confirmed\n- [ ] Lawyer review done\n- [ ] Signed copies stored by both parties\n";
        return pack("nda-pack",[textFile("nda-draft.md",md),textFile("nda-draft.html",html,"text/html"),textFile("signing-checklist.md",check)],"NDA draft for "+a+" / "+b);
      }],
    "qr-menu-poster":[
      async function(inp){var fs=await readAll(inp);return {text:fs[0].text,name:fs[0].name};},
      async function(cur){
        var items=[];
        parseCsv(cur.text).forEach(function(r){
          var cells=r.map(function(c){return c.trim();}).filter(Boolean);
          if(!cells.length)return;
          if(/^(item|name|menu|product)$/i.test(cells[0]))return;
          var price=cells.length>1?cells[cells.length-1]:"";
          var name=cells.length>1?cells.slice(0,-1).join(" "):cells[0];
          var m=name.match(/^(.*?)[\s\-–:]+([₹$€£]?\s*[\d,]+(?:\.\d+)?)$/);
          if(m&&!/\d/.test(price)){name=m[1];price=m[2];}
          items.push([name,price]);
        });
        if(!items.length)throw new Error("No menu items parsed — use one item per line, price last.");
        var title=cur.name.replace(/\.[^.]+$/,"").replace(/[-_]+/g," ")||"Menu";
        var qrSvg="";
        if(root.QRCode&&root.QRCode.toString){
          qrSvg=await new Promise(function(res){try{root.QRCode.toString(items.map(function(i){return i[0]+" "+i[1];}).join("\n"),{type:"svg",margin:1,width:220},function(e,svg){res(e?"":svg);});}catch(e){res("");}});
        }
        var rows=items.map(function(i){return "<tr><td>"+esc(i[0])+"</td><td style='text-align:right'>"+esc(i[1])+"</td></tr>";}).join("");
        var poster="<!doctype html><meta charset=utf-8><title>"+esc(title)+"</title><style>body{font-family:system-ui,sans-serif;max-width:640px;margin:32px auto;padding:24px;color:#111}h1{text-transform:capitalize}table{width:100%;border-collapse:collapse}td{padding:10px 4px;border-bottom:1px solid #ddd;font-size:18px}.qr{text-align:center;margin-top:24px}@media print{body{margin:0}}</style><h1>"+esc(title)+"</h1><table>"+rows+"</table>"+(qrSvg?"<div class=qr>"+qrSvg+"<p>Scan for the price list</p></div>":"<p>(QR unavailable in this browser session — open the QR Code tool to add one.)</p>");
        return pack("qr-poster-pack",[textFile("poster.html",poster,"text/html"),textFile("price-sheet.csv",toCsv([["item","price"]].concat(items)),"text/csv")],items.length+" items"+(qrSvg?", QR included":", QR unavailable"));
      }],
    "citations-assignment":[
      async function(inp){var fs=await readAll(inp);return {text:fs[0].text};},
      async function(cur){
        var srcs=lines(cur.text).filter(function(l){return !/^#/.test(l);}).map(function(l){
          var url=(l.match(/https?:\/\/\S+/)||[""])[0];
          var year=(l.match(/\b(19|20)\d{2}\b/)||["n.d."])[0];
          var parts=l.replace(url,"").split(/\s*[|;]\s*/).map(function(s){return s.trim();}).filter(Boolean);
          return {title:parts[0]||l.slice(0,80),author:parts[1]||"",year:year,url:url};
        });
        if(!srcs.length)throw new Error("Add one source per line: Title | Author | Year | URL");
        var apa=srcs.map(function(s){return (s.author?s.author+" ":"")+ "("+s.year+"). "+s.title+"."+(s.url?" "+s.url:"");}).join("\n\n");
        var mla=srcs.map(function(s){return (s.author?s.author+". ":"")+"\""+s.title+".\" "+s.year+(s.url?", "+s.url:"")+".";}).join("\n\n");
        var outline="# Assignment outline\n\n## Introduction\n- Question / thesis:\n- Why it matters:\n\n"+srcs.map(function(s,i){return "## Point "+(i+1)+" — "+s.title+"\n- Claim:\n- Evidence ("+(s.author||"source")+", "+s.year+"):\n- Your analysis:\n";}).join("\n")+"\n## Conclusion\n- Answer the question:\n- Limits / next steps:\n";
        var starter="# [Assignment title]\n\n[Your name] · [Course] · [Date]\n\n## Introduction\n\n"+outline.split("\n").filter(function(l){return /^## Point/.test(l);}).map(function(l){return l+"\n\n[Write this section in your own words, citing the source.]\n";}).join("\n")+"\n## Conclusion\n\n[Your conclusion.]\n\n## References (APA)\n\n"+apa+"\n";
        return pack("assignment-pack",[textFile("citations-apa.txt",apa+"\n"),textFile("citations-mla.txt",mla+"\n"),textFile("outline.md",outline),textFile("assignment-starter.md",starter)],srcs.length+" sources cited");
      }],
    "social-sizes-pack":[
      async function(inp){var fs=(inp&&inp.files)||[];if(!fs.length)throw new Error("Choose a photo first.");return {file:fs[0]};},
      async function(cur){
        var downloads=[];
        for(var i=0;i<SOCIAL_SIZES.length;i++){
          var s=SOCIAL_SIZES[i];
          downloads.push({name:s[0]+"-"+s[1]+"x"+s[2]+".png",blob:await renderSize(cur.file,s[1],s[2],"image/png")});
        }
        return pack("social-sizes-pack",downloads,SOCIAL_SIZES.length+" sizes, centre-cropped");
      }],
    "screenshot-share-pack":[
      async function(inp){var fs=(inp&&inp.files)||[];if(!fs.length)throw new Error("Choose a screenshot first.");return {file:fs[0]};},
      async function(cur){
        var bmp=await loadBitmap(cur.file);
        var widths=[1600,1200,800].filter(function(w){return w<bmp.width;});
        if(!widths.length)widths=[bmp.width];
        var downloads=[];
        for(var i=0;i<widths.length;i++){
          var w=widths[i],h=Math.round(bmp.height*w/bmp.width);
          downloads.push({name:"screenshot-"+w+"w.jpg",blob:await renderSize(cur.file,w,h,"image/jpeg",0.82)});
        }
        return pack("screenshot-share-pack",downloads,"Metadata stripped by re-encoding; "+widths.length+" widths. Visible text is NOT blurred.");
      }]
  };}

  var api={PRESETS:PRESETS,stepChains:stepChains,categorise:categorise,checkEmail:checkEmail,coverCrop:coverCrop,parseCsv:parseCsv,SOCIAL_SIZES:SOCIAL_SIZES};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  root.StackpilePipelinesSoon=api;
})(typeof window!=="undefined"?window:globalThis);
