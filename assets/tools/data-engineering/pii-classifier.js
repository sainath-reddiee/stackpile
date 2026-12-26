/* Stackpile tool: pii-classifier (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pii-classifier",{id:"pii-classifier",cat:"Data Engineering",name:"PII Column Classifier",desc:"Classify column names by likely PII sensitivity — a first-pass tagging helper for catalogs and masking policies. Names only, no data needed.",
 sample:"order_id, customer_email, ssn_last4, placed_on, ip_address, total, phone_number, date_of_birth",
 run:function(inp){
   var text=String(inp==null?"":inp).trim();
   if(!text)throw new Error("Paste column names (comma or newline separated). Optionally add a sample value per column: customer_email = a@b.com — values raise confidence a lot.");

   /* input flexibility: CREATE TABLE DDL -> column names */
   var detected=null;
   if(/create\s+(or\s+replace\s+)?(temp(orary)?\s+)?table\b/i.test(text)){
     var dm=text.match(/create\s+(?:or\s+replace\s+)?(?:temp(?:orary)?\s+)?table\s+(?:if\s+not\s+exists\s+)?("[^"]+"|`[^`]+`|[A-Za-z_][\w$]*(?:\s*\.\s*(?:"[^"]+"|`[^`]+`|[A-Za-z_][\w$]*)){0,2})\s*\(/i);
     if(dm){
       var i=dm.index+dm[0].length,depth=1,start=i;
       while(i<text.length&&depth>0){if(text[i]==="(")depth++;else if(text[i]===")")depth--;i++;}
       if(depth>0)throw new Error("Detected CREATE TABLE "+dm[1]+" but its column list never closes — check the parentheses, or paste column names.");
       var body=text.slice(start,i-1),parts=[],d=0,cur="";
       for(var j=0;j<body.length;j++){var ch=body[j];if(ch==="(")d++;if(ch===")")d--;
         if(ch===","&&d===0){parts.push(cur);cur="";}else cur+=ch;}
       if(cur.trim())parts.push(cur);
       var names=[];
       parts.forEach(function(part){
         var t=part.trim().replace(/--.*$/,"").trim();if(!t)return;
         if(/^(constraint|primary\s+key|unique|check|foreign\s+key|index|key|like)\b/i.test(t))return;
         var cm=t.match(/^("[^"]+"|`[^`]+`|[A-Za-z_][\w$]*)\s+\S/);
         if(!cm)throw new Error("Detected CREATE TABLE "+dm[1]+" but could not parse column definition '"+t.slice(0,60)+"' — fix it or paste column names.");
         names.push(cm[1].replace(/^["`]|["`]$/g,""));
       });
       if(!names.length)throw new Error("Detected CREATE TABLE "+dm[1]+" but found no columns inside it.");
       detected="Detected: CREATE TABLE "+dm[1].replace(/\s+/g,"")+" ("+names.length+" columns) — classified its column names; types ignored. Edit input to use native syntax.";
       text=names.join(", ");
     }
   }
   /* JSON sample / CSV sample -> column names + first-row samples */
   if(!detected&&/^[\[{]/.test(text)){
     var data=null;try{data=JSON.parse(text);}catch(e){}
     var rows=Array.isArray(data)?data:(data?[data]:[]);
     if(rows.length&&rows.every(function(r){return r&&typeof r==="object"&&!Array.isArray(r);})){
       var names=[],seenN={};
       rows.forEach(function(r){Object.keys(r).forEach(function(k){if(!seenN[k]){seenN[k]=1;names.push(k);}});});
       if(names.length){detected="Detected: JSON sample ("+names.length+" columns) — classified names with first-row sample values; samples can raise, never lower, a tier.";
         text=names.map(function(n){var v=rows[0][n];return n+(v==null||typeof v==="object"?"":" = "+v);}).join("\n");}
     }
   }
   if(!detected&&text.indexOf("\n")>=0){
     var cl=text.split(/\r?\n/).filter(function(l){return l.trim();});
     var hdr=cl[0].split(",").map(function(h){return h.trim();});
     if(cl.length>=2&&hdr.length>=2&&hdr.every(function(h){return /^[A-Za-z_][\w ]*$/.test(h);})){
       var vals=cl[1].split(",").map(function(v){return v.trim();});
       if(vals.length===hdr.length){detected="Detected: CSV sample ("+hdr.length+" columns) — classified header names with first-row sample values; samples can raise, never lower, a tier.";
         text=hdr.map(function(h,i){return h.replace(/\s+/g,"_")+(vals[i]?" = "+vals[i]:"");}).join("\n");}
     }
   }
   if(!detected&&/^(version\s*:|models\s*:)/m.test(text)&&/columns\s*:/.test(text)){
     var snames=[],inC=false;
     text.split(/\r?\n/).forEach(function(line){var m;
       if(/^\s*columns:\s*$/.test(line)){inC=true;return;}
       if(inC&&(m=line.match(/^(\s*)-\s*name:\s*([\w]+)\s*$/))&&m[1].length>=4)snames.push(m[2]);});
     if(snames.length){detected="Detected: dbt schema.yml ("+snames.length+" columns) — classified its column names.";
       text=snames.join(", ");}
   }
   var regime=null;
   var lines=text.split(/\n+/).map(function(s){return s.trim();}).filter(Boolean);
   if(/^regime\s*:/i.test(lines[0])){
     regime=lines.shift().replace(/^regime\s*:/i,"").trim().toLowerCase();
     if(["gdpr","dpdp","hipaa","ccpa"].indexOf(regime)<0)throw new Error("Regime '"+regime+"' unknown — use gdpr, dpdp, hipaa or ccpa (first line: regime: gdpr).");
   }
   /* Entries: one per line when a sample is present (samples may contain
      commas — geo pairs, addresses), otherwise comma/semicolon/tab lists.
      Forms: name · name = sample · name: sample · table.name · "quoted name" */
   var entries=[];
   lines.forEach(function(line){
     var m=line.match(/^"?([A-Za-z][A-Za-z0-9_ .]*)"?\s*(?:=|:)\s*(.+)$/);
     if(m){
       entries.push({name:m[1].trim(),sample:m[2].trim()});
     }else{
       line.split(/[,;\t]+/).forEach(function(part){
         part=part.trim().replace(/^"|"$/g,"");if(!part)return;
         entries.push({name:part,sample:null});
       });
     }
   });
   if(!entries.length)throw new Error("No column names found — paste names like: order_id, customer_email, date_of_birth");
   entries.forEach(function(e){
     if(!/^[A-Za-z][A-Za-z0-9_ .]*$/.test(e.name))
       throw new Error("'"+e.name+"' is not a column name — names are letters/digits/underscore (table.column is fine). For samples use: column_name = sample_value");
     e.col=e.name.split(".").pop().trim();
   });
   /* ---- tokenisation: camelCase, snake_case, kebab, digits glued to words
      (addr_line1 -> addr,line,1), then abbreviation expansion ---- */
   var ABBR={mob:"phone",tel:"phone",ph:"phone",msisdn:"phone",addr:"address",dob:"dob",
     dt:"date",nm:"name",usr:"user",cust:"customer",acct:"account",pwd:"password",
     cc:"card",num:"number",no:"number",qty:"quantity",amt:"amount",yr:"year",
     lat:"latitude",lng:"longitude",lon:"longitude",geo:"geo",ip:"ip",mac:"mac",
     ssn:"ssn",pan:"pan",iban:"iban",cvv:"cvv",otp:"otp",pin:"pin",imei:"imei"};
   function tokens(name){
     var raw=name.replace(/([a-z0-9])([A-Z])/g,"$1_$2").replace(/([A-Z]+)([A-Z][a-z])/g,"$1_$2")
       .toLowerCase().split(/[_\-\s]+/).filter(Boolean),out=[];
     raw.forEach(function(t){
       var parts=t.match(/[a-z]+|\d+/g)||[t];
       parts.forEach(function(p){out.push(ABBR[p]||p);});
     });
     return out;
   }
   function has(toks,words){return words.some(function(w){return toks.indexOf(w)>=0;});}
   /* ---- value validators (same checksums as the scanner) ---- */
   function luhn(d){var s=0,a=false;for(var i=d.length-1;i>=0;i--){var n=+d[i];if(a){n*=2;if(n>9)n-=9;}s+=n;a=!a;}return d.length>=13&&s%10===0;}
   function ibanOk(s){var r=s.slice(4)+s.slice(0,4),digits="";for(var i=0;i<r.length;i++){var c=r[i];digits+=/[0-9]/.test(c)?c:String(c.charCodeAt(0)-55);}var rem=0;for(var j=0;j<digits.length;j+=7)rem=parseInt(String(rem)+digits.slice(j,j+7),10)%97;return rem===1;}
   var VD=[[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]];
   var VP=[[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];
   function verhoeff(s){var c=0,r=s.split("").reverse();for(var i=0;i<r.length;i++)c=VD[c][VP[i%8][+r[i]]];return c===0;}
   /* Returns [category, tier, description] or null. Order = strongest first,
      so a 15-digit Amex is a card, not an IMEI, and an IBAN is not a phone. */
   function valueSignal(v){
     if(!v)return null;
     var s=v.replace(/^["']|["']$/g,"").trim(),digits=s.replace(/[\s()-]/g,"");
     if(/^(?:AKIA|ASIA)[0-9A-Z]{16}$/.test(s))return["credential","RESTRICTED","AWS access key"];
     if(/^eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}$/.test(s))return["credential","RESTRICTED","JWT"];
     if(/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}$/.test(s))return["contact","CONFIDENTIAL","email address"];
     if(/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(digits)&&ibanOk(digits))return["financial","RESTRICTED","IBAN (mod-97 valid)"];
     if(/^[A-Z]{3}[PCHFATBLJG][A-Z]\d{4}[A-Z]$/.test(s))return["government-id","RESTRICTED","India PAN (holder-type char valid)"];
     if(/^[2-9]\d{11}$/.test(digits)&&verhoeff(digits))return["government-id","RESTRICTED","Aadhaar (Verhoeff valid)"];
     var ssn=s.match(/^(\d{3})-(\d{2})-(\d{4})$/);
     if(ssn&&+ssn[1]>0&&+ssn[1]!==666&&+ssn[1]<900&&+ssn[2]>0&&+ssn[3]>0)return["government-id","RESTRICTED","US SSN (area/group/serial valid)"];
     if(/^\d{13,19}$/.test(digits)&&luhn(digits)&&/^(4|5[1-5]|2[2-7]|3[47]|6|35)/.test(digits))return["financial","RESTRICTED","payment card number (Luhn + IIN valid)"];
     if(/^\d{15}$/.test(digits)&&luhn(digits))return["device","CONFIDENTIAL","IMEI-shaped (15-digit, Luhn-valid)"];
     if(/^[0-9A-Fa-f]{2}(?:[:-][0-9A-Fa-f]{2}){5}$/.test(s))return["device","CONFIDENTIAL","MAC address"];
     if(/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(s))return["device","CONFIDENTIAL","UUID identifier"];
     if(/^(\d{1,3}\.){3}\d{1,3}$/.test(s)&&s.split(".").every(function(o){return +o<=255;}))return["device","CONFIDENTIAL","IPv4 address"];
     if(/^(?:[0-9A-Fa-f]{1,4}:){7}[0-9A-Fa-f]{1,4}$/.test(s)||/^[0-9A-Fa-f:]*::[0-9A-Fa-f:]+$/.test(s))return["device","CONFIDENTIAL","IPv6 address"];
     var geo=s.match(/^(-?\d{1,2}\.\d{4,})\s*,\s*(-?\d{1,3}\.\d{4,})$/);
     if(geo&&Math.abs(+geo[1])<=90&&Math.abs(+geo[2])<=180)return["location","CONFIDENTIAL","precise geo pair"];
     if(/^\+?\d[\d\s()-]{7,}\d$/.test(s)&&digits.replace(/\D/g,"").length>=10&&digits.replace(/\D/g,"").length<=15)return["contact","CONFIDENTIAL","phone-number-shaped"];
     if(/^-?\d{1,3}\.\d{4,}$/.test(s)&&Math.abs(parseFloat(s))<=180)return["location","CONFIDENTIAL","geo-coordinate-shaped"];
     if(/^\d{4}-\d{2}-\d{2}$/.test(s))return["quasi-identifier","CONFIDENTIAL","a date (DOB if the column is birth-related)"];
     if(/^[A-Z][a-z]+(?: [A-Z][a-z]+){1,3}$/.test(s))return["direct-identifier","CONFIDENTIAL","person-name-shaped"];
     return null;
   }
   /* ---- category metadata: sensitivity, regime mapping, masking advice ---- */
   var CATS={
     "government-id":{label:"government ID",gdpr:"personal data, Art 4(1); national-ID rules Art 87",dpdp:"personal data — consent/legitimate use; treat as high-risk",hipaa:"SSN is one of the 18 HIPAA identifiers when held with health data",mask:"redact or vault-tokenise; never in analytics/dev; audit every read"},
     "credential":{label:"credential/secret",gdpr:"personal data if linkable to a person; security duty Art 32",dpdp:"personal data; reasonable security safeguards required",hipaa:"safeguard — never PHI-adjacent plaintext",mask:"do not store in analytics at all; hash (passwords) or vault (keys/tokens)"},
     "financial":{label:"financial/payment",gdpr:"personal data, Art 4(1)",dpdp:"personal data — consent/legitimate use",hipaa:"account numbers are HIPAA identifiers when held with health data",mask:"tokenise (PCI scope for cards); show last-4 only"},
     "contact":{label:"contact / direct identifier",gdpr:"personal data, Art 4(1)",dpdp:"personal data — consent/legitimate use",hipaa:"email/phone are HIPAA identifiers when held with health data",mask:"generalize (email domain, phone last-2) for analytics; salted hash for joins"},
     "direct-identifier":{label:"direct identifier",gdpr:"personal data, Art 4(1)",dpdp:"personal data — consent/legitimate use",hipaa:"name is a HIPAA identifier when held with health data",mask:"tokenise or redact outside the system of record"},
     "quasi-identifier":{label:"quasi-identifier",gdpr:"personal data when combinable (Recital 26)",dpdp:"personal data when it identifies a person in combination",hipaa:"dates are HIPAA identifiers; year-only is the de-id standard",mask:"generalize — DOB to year/age band, dates to month"},
     "location":{label:"precise location",gdpr:"personal data, Art 4(1) (location data named explicitly)",dpdp:"personal data — consent/legitimate use",hipaa:"geography below state level is a HIPAA identifier",mask:"coarsen before sharing (round to ~1dp / aggregate to area)"},
     "device":{label:"device/online identifier",gdpr:"personal data — online identifiers named in Art 4(1)/Recital 30",dpdp:"personal data when linkable to a person",hipaa:"IP/device IDs are HIPAA identifiers when held with health data",mask:"salted hash + rotate; truncate IPs to /24 or /16"},
     "health":{label:"health data",gdpr:"special category, Art 9 — explicit condition needed",dpdp:"personal data — consent; high-risk in practice",hipaa:"PHI — minimum-necessary, safeguards, breach notification",mask:"restrict + redact; aggregate with small-cell suppression"},
     "demographic":{label:"sensitive demographic",gdpr:"special category, Art 9 (race/religion/etc.)",dpdp:"personal data — consent/legitimate use",hipaa:"PHI only when held with health data",mask:"aggregate only; suppress small cells; never row-level sharing"},
     "compensation":{label:"compensation",gdpr:"personal data, Art 4(1)",dpdp:"personal data — consent/legitimate use",hipaa:"not PHI by itself",mask:"restrict + band/bucket before any wider use"},
     "biometric":{label:"biometric",gdpr:"special category, Art 9 — explicit condition needed",dpdp:"personal data — consent; high-risk in practice",hipaa:"biometric identifiers are HIPAA identifiers when held with health data",mask:"never in analytics/dev; vault with strict access + audit; cannot be rotated if leaked"},
     "non-personal":{label:"non-personal",gdpr:"not personal data on name evidence alone",dpdp:"not personal data on name evidence alone",hipaa:"not PHI on name evidence alone",mask:"no masking needed on name evidence — recheck if samples say otherwise"}
   };
   var RANK={INTERNAL:0,CONFIDENTIAL:1,RESTRICTED:2};
   function classify(e){
     var toks=tokens(e.col),joined=toks.join("_");
     var tier="INTERNAL",cat="non-personal",why="no PII signal in the name",conf="low";
     function set(t,c,w,cf){if(RANK[t]>=RANK[tier]){tier=t;cat=c;why=w;conf=cf;}}
     var nonPersonName=has(toks,["file","host","table","column","schema","database","db","product","company","brand","domain","service","app","job","task","bucket","folder","path","event","metric","tag","key","index","view","role","group","team","city","state","country","currency","language"])&&has(toks,["name"]);
     // Metadata about a PII thing is not the PII thing: email_sent_at, phone_verified_flag, card_brand.
     var metadata=has(toks,["flag","count","status","sent","verified","brand","version","type","channel","source"])&&
       !has(toks,["number","address","value","dob"]);
     if(has(toks,["ssn","aadhaar","aadhar","passport","voter"])||joined==="pan"||/_pan$|^pan_/.test(joined)||
        has(toks,["tax"])&&has(toks,["id","number"])||joined.indexOf("national_id")>=0||
        joined.indexOf("drivers_license")>=0||joined.indexOf("driving_licence")>=0||joined.indexOf("driving_license")>=0||
        has(toks,["ration"])&&has(toks,["card","number","id"])||joined.indexOf("national_insurance")>=0)
       set("RESTRICTED","government-id","government ID pattern: mask always, restrict access, audit reads","high");
     if(has(toks,["password","passwd","otp","secret","token","credential","credentials"])||
        (has(toks,["pin"])&&!has(toks,["code"]))||
        joined.indexOf("api_key")>=0||joined.indexOf("private_key")>=0||joined==="jwt")
       set("RESTRICTED","credential","credential/secret: never store in analytics, hash or vault it","high");
     if(has(toks,["cvv","iban"])||has(toks,["card"])&&(has(toks,["number"])||joined.indexOf("credit")>=0||joined.indexOf("debit")>=0)||
        has(toks,["bank"])&&has(toks,["account","number"]))
       set("RESTRICTED","financial","payment card/bank identifier: tokenise, PCI scope","high");
     if(has(toks,["fingerprint","iris","biometric","retina"])||joined.indexOf("voice_print")>=0||joined.indexOf("face_embedding")>=0||joined.indexOf("facial")>=0)
       set("RESTRICTED","biometric","biometric identifier: mask always, restrict access, audit reads","high");
     if(has(toks,["diagnosis","disease","medical","patient","prescription","blood","disability","bmi","hiv","aids","cancer","pregnancy","vaccination","allergy","mental"])||
        has(toks,["health"])&&!has(toks,["status","check","count"]))
       set(regime==="hipaa"?"RESTRICTED":"CONFIDENTIAL","health","health data"+(regime==="hipaa"?" (PHI under HIPAA)":"")+": restrict, minimise","medium");
     if(!metadata){
       if(has(toks,["email","mail"]))set("CONFIDENTIAL","contact","email = direct identifier: mask in dev/analytics","high");
       if(has(toks,["phone","mobile","whatsapp","telephone"]))set("CONFIDENTIAL","contact","phone = direct identifier: mask in dev/analytics","high");
       if(has(toks,["contact"])&&(has(toks,["number","phone","mobile"])||joined==="emergency_contact"||joined==="contact"))
         set("CONFIDENTIAL","contact","contact detail = direct identifier: mask in dev/analytics","medium");
       if(joined==="next_of_kin"||joined.indexOf("emergency_contact")>=0)
         set("CONFIDENTIAL","direct-identifier","emergency contact / next of kin = direct identifier","medium");
       if(has(toks,["upi"]))set("CONFIDENTIAL","financial","UPI id = payment identifier linked to a bank account: mask in dev/analytics","high");
       if(joined.indexOf("date_of_birth")>=0||has(toks,["dob","birthdate"])||has(toks,["birth"])&&has(toks,["date","day"]))
         set("CONFIDENTIAL","quasi-identifier","date of birth: quasi-identifier, generalise to year/age band","high");
       if(has(toks,["address","street","pincode","zipcode","postal"])||has(toks,["zip","pin"])&&has(toks,["code"]))
         set("CONFIDENTIAL","direct-identifier","postal address: direct identifier","medium");
       if(has(toks,["latitude","longitude","geo","gps"]))
         set("CONFIDENTIAL","location","precise location: quasi-identifier, coarsen before sharing","medium");
       if(has(toks,["imei","imsi","udid","idfa","gaid","cookie","session"])||has(toks,["device","advertising","mac"])&&has(toks,["id","identifier","address","mac"]))
         set("CONFIDENTIAL","device","device identifier: trackable across sessions","medium");
       if(has(toks,["ip"])&&(has(toks,["address"])||joined==="ip"))set("CONFIDENTIAL","device","IP address: personal data under GDPR/DPDP","medium");
       if(has(toks,["salary","income","compensation","ctc","wage","payroll"]))
         set("CONFIDENTIAL","compensation","compensation: restrict + mask","high");
       if(has(toks,["balance"])||has(toks,["account"])&&has(toks,["number"]))
         set("CONFIDENTIAL","financial","financial account data: restrict + mask","medium");
       if(has(toks,["gender","religion","caste","ethnicity","race","marital","nationality","citizenship","political","sexual","orientation","criminal","offence","offense"])||joined.indexOf("trade_union")>=0)
         set("CONFIDENTIAL","demographic","sensitive demographic attribute: aggregate only","medium");
       if(has(toks,["firstname","lastname","surname","fullname","username"])||
          ["first_name","last_name","full_name","user_name"].indexOf(joined)>=0)
         set("CONFIDENTIAL","direct-identifier","person name = direct identifier","high");
       else if(has(toks,["name"])&&!nonPersonName)
         set("CONFIDENTIAL","direct-identifier","person name = direct identifier","medium");
     }
     var vs=valueSignal(e.sample);
     if(vs){
       // A validated sample overrides a bland name (ref_code = PAN) and a
       // metadata-looking name; it only ever raises, never lowers, the tier.
       if(RANK[vs[1]]>=RANK[tier]){tier=vs[1];cat=vs[0];}
       why="sample value looks like "+vs[2]+(tier===vs[1]?"":" (name suggests more — kept the higher tier)");
       conf="high";
     }else if(e.sample&&tier!=="INTERNAL"&&conf!=="high")conf="medium";
     return {tier:tier,cat:cat,why:why,conf:conf};
   }
   var counts={RESTRICTED:0,CONFIDENTIAL:0,INTERNAL:0},catCounts={},seen={};
   var out=[];
   entries.forEach(function(e){
     var c=classify(e);counts[c.tier]++;catCounts[c.cat]=(catCounts[c.cat]||0)+1;
     var dup=seen[e.name.toLowerCase()]?" (duplicate)":"";seen[e.name.toLowerCase()]=1;
     var meta=CATS[c.cat];
     out.push(e.name+": "+c.tier+" ("+c.conf+" confidence) — "+c.why+dup);
     out.push("  category: "+meta.label+" · GDPR: "+meta.gdpr+" · DPDP: "+meta.dpdp+" · HIPAA: "+meta.hipaa);
     out.push("  masking: "+meta.mask);
   });
   out.push("","Summary: "+counts.RESTRICTED+" restricted · "+counts.CONFIDENTIAL+" confidential · "+counts.INTERNAL+" internal, of "+entries.length+" columns.");
   out.push("By category: "+Object.keys(catCounts).sort().map(function(k){return CATS[k].label+" "+catCounts[k];}).join(" · ")+".");
   if(regime)out.push("Regime focus: "+regime.toUpperCase()+(regime==="gdpr"?" — email/IP/device IDs are personal data; lawful basis + erasure apply.":regime==="dpdp"?" — personal data needs consent/legitimate use; breach notification applies. DPDP has no separate 'sensitive' tier — the RESTRICTED tier here is a handling recommendation, not a statutory class.":regime==="hipaa"?" — health columns are PHI; minimum-necessary + safeguards apply.":" — consumer personal information; sale/share opt-out applies."));
   out.push("Name"+(entries.some(function(e){return e.sample;})?"+sample":"-based")+" first pass only — sample the data before final classification. Regime lines are orientation, not legal advice.");
   return (detected?detected+"\n":"")+out.join("\n");
 }});
