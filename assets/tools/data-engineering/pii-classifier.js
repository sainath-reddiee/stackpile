/* Stackpile tool: pii-classifier (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pii-classifier",{id:"pii-classifier",cat:"Data Engineering",name:"PII Column Classifier",desc:"Classify column names by likely PII sensitivity — a first-pass tagging helper for catalogs and masking policies. Names only, no data needed.",
 sample:"order_id, customer_email, ssn_last4, placed_on, ip_address, total, phone_number, date_of_birth",
 run:function(inp){
   var text=String(inp==null?"":inp).trim();
   if(!text)throw new Error("Paste column names (comma or newline separated). Optionally add a sample value per column: customer_email = a@b.com — values raise confidence a lot.");
   var regime=null;
   var lines=text.split(/\n+/).map(function(s){return s.trim();}).filter(Boolean);
   if(/^regime\s*:/i.test(lines[0])){
     regime=lines.shift().replace(/^regime\s*:/i,"").trim().toLowerCase();
     if(["gdpr","dpdp","hipaa","ccpa"].indexOf(regime)<0)throw new Error("Regime '"+regime+"' unknown — use gdpr, dpdp, hipaa or ccpa (first line: regime: gdpr).");
   }
   // Entries: name, or name = sample / name: sample (colon form only per-line).
   var entries=[];
   lines.forEach(function(line){
     line.split(",").forEach(function(part){
       part=part.trim(); if(!part)return;
       var m=part.match(/^([A-Za-z][A-Za-z0-9_ ]*?)\s*=\s*(.+)$/);
       if(m)entries.push({name:m[1].trim(),sample:m[2].trim()});
       else entries.push({name:part,sample:null});
     });
   });
   if(!entries.length)throw new Error("No column names found — paste names like: order_id, customer_email, date_of_birth");
   entries.forEach(function(e){
     if(!/^[A-Za-z][A-Za-z0-9_ ]*$/.test(e.name))throw new Error("'"+e.name+"' is not a column name — names are letters/digits/underscore. For samples use: column_name = sample_value");
   });
   function tokens(name){
     return name.replace(/([a-z0-9])([A-Z])/g,"$1_$2").replace(/([A-Z]+)([A-Z][a-z])/g,"$1_$2")
       .toLowerCase().split(/[_\s]+/).filter(Boolean);
   }
   function has(toks,words){return words.some(function(w){return toks.indexOf(w)>=0;});}
   function luhn(d){var s=0,a=false;for(var i=d.length-1;i>=0;i--){var n=+d[i];if(a){n*=2;if(n>9)n-=9;}s+=n;a=!a;}return d.length>=13&&s%10===0;}
   function valueSignal(v){
     if(!v)return null;
     var s=v.replace(/^["']|["']$/g,"");
     if(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s))return["email address","CONFIDENTIAL"];
     if(/^\d{3}-\d{2}-\d{4}$/.test(s))return["US SSN format","RESTRICTED"];
     if(/^[A-Z]{5}\d{4}[A-Z]$/.test(s))return["India PAN format","RESTRICTED"];
     if(/^\d{4}\s?\d{4}\s?\d{4}$/.test(s))return["12-digit number (Aadhaar-shaped)","RESTRICTED"];
     var digits=s.replace(/[\s-]/g,"");
     if(/^\d{13,19}$/.test(digits)&&luhn(digits))return["payment card number (Luhn-valid)","RESTRICTED"];
     if(/^(\d{1,3}\.){3}\d{1,3}$/.test(s)&&s.split(".").every(function(o){return +o<=255;}))return["IP address","CONFIDENTIAL"];
     if(/^\+?\d[\d\s()-]{7,}\d$/.test(s)&&digits.replace(/\D/g,"").length>=10&&digits.replace(/\D/g,"").length<=15)return["phone-number-shaped","CONFIDENTIAL"];
     if(/^\d{4}-\d{2}-\d{2}$/.test(s))return["a date (DOB if the column is birth-related)","CONFIDENTIAL"];
     if(/^-?\d{1,3}\.\d{4,}$/.test(s)&&Math.abs(parseFloat(s))<=180)return["geo-coordinate-shaped","CONFIDENTIAL"];
     return null;
   }
   var RANK={INTERNAL:0,CONFIDENTIAL:1,RESTRICTED:2};
   function classify(e){
     var toks=tokens(e.name),joined=toks.join("_");
     var tier="INTERNAL",why="no PII signal in the name",conf="low";
     function set(t,w,c){if(RANK[t]>=RANK[tier]){tier=t;why=w;conf=c;}}
     // Non-person "name" compounds first: file_name/hostname are not people.
     var nonPersonName=has(toks,["file","host","table","column","schema","database","db","product","company","brand","domain","service","app","job","task","bucket","folder","path","event","metric","tag","key","index","view","role","group","team","city","state","country","currency","language"])&&has(toks,["name"]);
     if(has(toks,["ssn","aadhaar","aadhar","passport","voter"])||joined==="pan"||/_pan$|^pan_/.test(joined)||has(toks,["tax"])&&has(toks,["id","number","no"])||joined.indexOf("national_id")>=0||joined.indexOf("drivers_license")>=0||joined.indexOf("driving_licence")>=0)
       set("RESTRICTED","government ID pattern: mask always, restrict access, audit reads","high");
     if(has(toks,["password","passwd","pwd","otp","secret","token","credential","credentials","pin"])||joined.indexOf("api_key")>=0||joined.indexOf("private_key")>=0)
       set("RESTRICTED","credential/secret: never store in analytics, hash or vault it","high");
     if(has(toks,["card"])&&(has(toks,["number","no","num"])||joined.indexOf("credit")>=0||joined.indexOf("debit")>=0)||joined.indexOf("cvv")>=0||joined.indexOf("iban")>=0)
       set("RESTRICTED","payment card/bank identifier: tokenise, PCI scope","high");
     if(has(toks,["email","mail"])&&!has(toks,["sent","status","count","flag","verified"]))set("CONFIDENTIAL","email = direct identifier: mask in dev/analytics","high");
     if(has(toks,["phone","mobile","msisdn","whatsapp","telephone","contact"])&&has(toks,["phone","mobile","msisdn","whatsapp","telephone","number","no"])||has(toks,["phone","mobile","msisdn"]))
       set("CONFIDENTIAL","phone = direct identifier: mask in dev/analytics","high");
     if(joined.indexOf("date_of_birth")>=0||has(toks,["dob","birthdate"])||has(toks,["birth"])&&has(toks,["date","day"]))
       set("CONFIDENTIAL","date of birth: quasi-identifier, generalise to year/age band","high");
     if(has(toks,["address","street","pincode","zipcode","postal"])||has(toks,["zip"])&&has(toks,["code"]))set("CONFIDENTIAL","postal address: direct identifier","medium");
     if(has(toks,["latitude","longitude","lat","lng","lon","geo","gps"])&&(has(toks,["latitude","longitude","geo","gps"])||joined.indexOf("lat")>=0))
       set("CONFIDENTIAL","precise location: quasi-identifier, coarsen before sharing","medium");
     if(has(toks,["device","advertising","imei","imsi","mac"])&&has(toks,["id","identifier","address","imei","imsi"])||has(toks,["imei","imsi","udid","idfa","gaid"]))
       set("CONFIDENTIAL","device identifier: trackable across sessions","medium");
     if(has(toks,["ip"])&&has(toks,["address","addr"])||joined==="ip")set("CONFIDENTIAL","IP address: personal data under GDPR/DPDP","medium");
     if(has(toks,["salary","income","compensation","ctc","wage","payroll"]))set("CONFIDENTIAL","compensation: restrict + mask","high");
     if(has(toks,["balance","account"])&&(has(toks,["number","no","balance"])||joined.indexOf("bank")>=0))set("CONFIDENTIAL","financial account data: restrict + mask","medium");
     if(has(toks,["diagnosis","disease","medical","health","patient","prescription","blood","disability","bmi","weight","height"])&&!has(toks,["status","check","count"]))
       set(regime==="hipaa"?"RESTRICTED":"CONFIDENTIAL","health data"+(regime==="hipaa"?" (PHI under HIPAA)":"")+": restrict, minimise","medium");
     if(has(toks,["gender","religion","caste","ethnicity","race","marital","nationality","citizenship"]))
       set("CONFIDENTIAL","sensitive demographic attribute: aggregate only","medium");
     if(has(toks,["name"])&&!nonPersonName)set("CONFIDENTIAL","person name = direct identifier","medium");
     if(has(toks,["firstname","lastname","surname","fullname","username"])||joined==="first_name"||joined==="last_name"||joined==="full_name"||joined==="user_name")
       set("CONFIDENTIAL","person name = direct identifier","high");
     var vs=valueSignal(e.sample);
     if(vs)set(vs[1],"sample value looks like "+vs[0],"high");
     else if(e.sample&&tier!=="INTERNAL")conf=conf==="high"?"high":"medium";
     return {tier:tier,why:why,conf:conf};
   }
   var counts={RESTRICTED:0,CONFIDENTIAL:0,INTERNAL:0};
   var out=entries.map(function(e){
     var c=classify(e);counts[c.tier]++;
     return e.name+": "+c.tier+" ("+c.conf+" confidence) — "+c.why;
   });
   out.push("","Summary: "+counts.RESTRICTED+" restricted · "+counts.CONFIDENTIAL+" confidential · "+counts.INTERNAL+" internal, of "+entries.length+" columns.");
   if(regime)out.push("Regime: "+regime.toUpperCase()+(regime==="gdpr"?" — email/IP/device IDs are personal data; lawful basis + erasure apply.":regime==="dpdp"?" — personal data needs consent/legitimate use; breach notification applies.":regime==="hipaa"?" — health columns are PHI; minimum-necessary + safeguards apply.":" — consumer personal information; sale/share opt-out applies."));
   out.push("Name"+(entries.some(function(e){return e.sample;})?"+sample":"-based")+" first pass only — sample the data before final classification.");
   return out.join("\n");
 }});
