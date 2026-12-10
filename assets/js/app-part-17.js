"use strict";
TOOLS.push(
{id:"iban-check",cat:"Business & Finance",name:"IBAN Validator",desc:"Check an IBAN's structure and mod-97 checksum, and read its country, bank and account parts. Catches the transposed digit before a payment bounces — the maths runs locally, and you should never paste a live IBAN into any website you do not trust, including this one: use a test IBAN.",
 sample:"GB29 NWBK 6016 1331 9268 19",
 run:function(inp){
  var LEN={GB:22,DE:22,FR:27,ES:24,IT:27,NL:18,BE:16,CH:21,AE:23,IN:0,US:0,AT:20,AU:0,PL:28,SE:24,NO:15,DK:18,FI:18,IE:22,PT:25,SA:24,QA:29,KW:30,EG:29,TR:26,GR:27,CZ:24,SK:24,HU:28,RO:24,BG:22,HR:21,LU:20,MU:30,PK:24,BD:13};
  var s=(inp||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
  if(s.length<5)throw new Error("Paste an IBAN (spaces are fine).");
  var cc=s.slice(0,2);
  if(LEN[cc]===0)return cc+" does not use IBAN (the US, India and Australia route by domestic numbers instead) — there is nothing to validate here.";
  if(LEN[cc]&&s.length!==LEN[cc])return "✗ Length: a "+cc+" IBAN is exactly "+LEN[cc]+" characters; this one is "+s.length+". Check for a missing or extra digit.";
  var rearr=s.slice(4)+s.slice(0,4),num="";
  for(var i=0;i<rearr.length;i++){var ch=rearr[i];num+=/[0-9]/.test(ch)?ch:String(ch.charCodeAt(0)-55);}
  var rem=0;for(var j=0;j<num.length;j+=7){rem=parseInt(String(rem)+num.slice(j,j+7),10)%97;}
  var ok=rem===1;
  var pretty=s.replace(/(.{4})/g,"$1 ").trim();
  return (ok?"✓ Valid IBAN — structure and mod-97 checksum both pass.":"✗ Invalid — the mod-97 checksum fails (remainder "+rem+", must be 1). A digit is wrong or transposed.")+"\n\nIBAN: "+pretty+"\nCountry: "+cc+(LEN[cc]?"":" (length table has no entry — checksum only)")+"\nCheck digits: "+s.slice(2,4)+"\nBank/branch + account (BBAN): "+s.slice(4)+"\n\nA passing checksum proves the number is well-formed, not that the account exists or belongs to the person you intend to pay.";
 }},
{id:"luhn-check",cat:"Developer",name:"Card Number Checker (Luhn)",desc:"Validate a card number's Luhn check digit and detect the network from its prefix — for testing payment forms with test numbers. Never type a real card number into any website, including this one; use your processor's published test cards.",
 sample:"4242 4242 4242 4242",
 run:function(inp){
  var s=(inp||"").replace(/[^0-9]/g,"");
  if(s.length<12||s.length>19)throw new Error("Card numbers run 12–19 digits — paste a test number.");
  var sum=0,alt=false;
  for(var i=s.length-1;i>=0;i--){var d=+s[i];if(alt){d*=2;if(d>9)d-=9;}sum+=d;alt=!alt;}
  var ok=sum%10===0;
  var brand="Unknown network";
  if(/^4/.test(s))brand="Visa";
  else if(/^(5[1-5]|2[2-7])/.test(s))brand="Mastercard";
  else if(/^3[47]/.test(s))brand="American Express";
  else if(/^(6011|65|64[4-9])/.test(s))brand="Discover";
  else if(/^(30[0-5]|36|38)/.test(s))brand="Diners Club";
  else if(/^35/.test(s))brand="JCB";
  return (ok?"✓ Luhn check passes — the check digit is consistent.":"✗ Luhn check FAILS — one or more digits are wrong; this number can never be a real card.")+"\nNetwork (by prefix): "+brand+"\nDigits: "+s.length+"\nLast 4: "+s.slice(-4)+"\n\nLuhn catches typos, not fraud: a passing number can still be fake, expired or someone else's. In a payment form, pair this with the processor's own validation and never log full numbers.";
 }},
{id:"csv-xml",cat:"Data & Formats",name:"CSV → XML",desc:"Turn CSV into XML — one element per row, columns as child elements, with a root and row element name you choose. For feeding the legacy system that still only speaks XML.",
 sample:"id,name,role\n1,Asha,Data Engineer\n2,Ravi,Architect",
 extras:'<div class="row"><div><label class="f" for="cxRoot">Root element</label><input type="text" id="cxRoot" value="records"></div><div><label class="f" for="cxRow">Row element</label><input type="text" id="cxRow" value="record"></div></div>',
 run:function(inp){
  var rows=parseCSV(inp);if(rows.length<2)throw new Error("CSV needs a header row plus at least one data row.");
  function tag(s){s=String(s||"col").replace(/[^A-Za-z0-9_.-]/g,"_");if(/^[0-9]/.test(s))s="_"+s;return s;}
  function xe(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
  var root=tag(($("cxRoot")&&$("cxRoot").value)||"records"),rowEl=tag(($("cxRow")&&$("cxRow").value)||"record");
  var head=rows[0].map(tag),out=['<?xml version="1.0" encoding="UTF-8"?>',"<"+root+">"];
  for(var i=1;i<rows.length;i++){out.push("  <"+rowEl+">");head.forEach(function(h,j){out.push("    <"+h+">"+xe(rows[i][j])+"</"+h+">");});out.push("  </"+rowEl+">");}
  out.push("</"+root+">");return out.join("\n");
 }},
{id:"md-csv",cat:"Data & Formats",name:"Markdown Table → CSV",desc:"Extract a Markdown table back into CSV — for the table someone pasted into a doc or a README that you now need in a spreadsheet or a warehouse.",
 sample:"| id | name | role |\n| --- | --- | --- |\n| 1 | Asha | Data Engineer |\n| 2 | Ravi | Architect |",
 run:function(inp){
  var lines=(inp||"").split("\n").map(function(l){return l.trim();}).filter(function(l){return l.indexOf("|")>=0;});
  if(lines.length<2)throw new Error("No Markdown table found — expected pipe-delimited lines with a | --- | separator row.");
  function cells(l){l=l.replace(/^\||\|$/g,"");return l.split("|").map(function(c){return c.trim().replace(/\\\|/g,"|");});}
  var sep=lines.findIndex(function(l){return /^\|?[\s:|-]+\|?$/.test(l)&&l.indexOf("-")>=0;});
  if(sep<0)throw new Error("No separator row (| --- |) found — that is what makes it a Markdown table.");
  var rows=lines.filter(function(_,i){return i!==sep;}).map(cells);
  return rows.map(function(r){return r.map(csvEscape).join(",");}).join("\n");
 }},
{id:"json-rust",cat:"Developer",name:"JSON → Rust Structs",desc:"Infer serde-ready Rust structs from a JSON sample — nested objects become their own structs, arrays take their element type, and nulls become Option fields. The Rust twin of the JSON → Go / TypeScript converters.",
 sample:'{"order_id":1024,"customer":"Asha","total":249.5,"paid":true,"placed_on":"2026-12-01","tags":["etl","nightly"],"coupon":null}',
 run:function(inp){
  var data=JSON.parse(inp);if(Array.isArray(data))data=data[0];
  if(!data||typeof data!=="object")throw new Error("Paste a JSON object (or an array of objects).");
  function pascal(s){return s.split(/[^A-Za-z0-9]+/).filter(Boolean).map(function(w){return w.charAt(0).toUpperCase()+w.slice(1);}).join("")||"Field";}
  var structs=[],seen={};
  function typeOf(v,key){
    if(v===null)return "Option<serde_json::Value>";
    if(Array.isArray(v))return "Vec<"+(v.length?typeOf(v[0],key):"serde_json::Value")+">";
    switch(typeof v){
      case "boolean":return "bool";
      case "number":return Number.isInteger(v)?"i64":"f64";
      case "string":return /^\d{4}-\d{2}-\d{2}T/.test(v)?"String":"String";
      case "object":var nm=pascal(key);if(!seen[nm]){seen[nm]=1;build(nm,v);}return nm;
      default:return "serde_json::Value";
    }
  }
  function build(name,obj){
    var lines=Object.keys(obj).map(function(k){
      var kw=["type","ref","box","match","loop","move","self","crate","super","where","async","await","dyn","fn","let","mut","pub","struct","enum","impl","trait","const","static","use","mod","in","for","while","if","else","return","break","continue"];
      var clean=k.replace(/[^A-Za-z0-9_]/g,"_").replace(/^([0-9])/,"_$1");
      var field=kw.indexOf(clean)>=0?"r#"+clean:clean;
      return (field!==k?"    #[serde(rename = \""+k+"\")]\n":"")+"    pub "+field+": "+typeOf(obj[k],k)+",";
    });
    structs.push("#[derive(Debug, Clone, Serialize, Deserialize)]\npub struct "+name+" {\n"+lines.join("\n")+"\n}");
  }
  build("Root",data);
  return "use serde::{Serialize, Deserialize};\n\n"+structs.reverse().join("\n\n");
 }},
{id:"braille",cat:"Text",name:"Braille Translator",desc:"Convert text to Unicode Braille patterns (English grade-1: letters, digits with the number sign, common punctuation) and back again — for learning the cell patterns, checking signage text, and accessibility demos.",
 sample:"Hello 123",
 run:function(inp){
  var L={a:"⠁",b:"⠃",c:"⠉",d:"⠙",e:"⠑",f:"⠋",g:"⠛",h:"⠓",i:"⠊",j:"⠚",k:"⠅",l:"⠇",m:"⠍",n:"⠝",o:"⠕",p:"⠏",q:"⠟",r:"⠗",s:"⠎",t:"⠞",u:"⠥",v:"⠧",w:"⠺",x:"⠭",y:"⠽",z:"⠵"};
  var P={".":"⠲",",":"⠂","?":"⠦","!":"⠖","'":"⠄","-":"⠤",":":"⠒",";":"⠆"};
  var s=(inp||"").trim();if(!s)throw new Error("Type some text, or paste Braille patterns to decode.");
  if(/[⠀-⣿]/.test(s)){
    var rev={};Object.keys(L).forEach(function(k){rev[L[k]]=k;});Object.keys(P).forEach(function(k){rev[P[k]]=k;});
    var num=false,out="";
    for(var i=0;i<s.length;i++){var ch=s[i];
      if(ch==="⠼"){num=true;out+="";continue;}
      if(ch===" "){num=false;out+=" ";continue;}
      if(num&&rev[ch]&&"abcdefghij".indexOf(rev[ch])>=0){out+=String("abcdefghij".indexOf(rev[ch])+1)%10;continue;}
      num=false;out+=rev[ch]||ch;
    }
    return out;
  }
  var enc="",inNum=false;
  for(var j=0;j<s.length;j++){var c=s[j],lc=c.toLowerCase();
    if(/[0-9]/.test(c)){if(!inNum){enc+="⠼";inNum=true;}enc+=L["abcdefghij"[c==="0"?9:+c-1]];continue;}
    inNum=false;
    if(L[lc]){if(c!==lc)enc+="⠠";enc+=L[lc];}
    else if(P[c])enc+=P[c];
    else enc+=c;
  }
  return enc+"\n\n⠠ is the capital sign (one letter follows), ⠼ is the number sign (digits follow as a–j). Grade-1 (uncontracted) only — real signage and books use grade-2 contractions.";
 }},
{id:"heat-index",cat:"Utilities",name:"Heat Index Calculator",desc:"How hot it actually feels: air temperature plus humidity through the NOAA Rothfusz regression — the number behind heat warnings. Type “temperature, humidity %” and pick the unit.",
 sample:"35, 60",
 extras:'<label class="f" for="hiUnit">Temperature unit</label><select id="hiUnit"><option value="c" selected>°C</option><option value="f">°F</option></select>',
 run:function(inp){
  var p=(inp||"").split(/[,\s]+/).filter(Boolean).map(Number);
  if(p.length<2||isNaN(p[0])||isNaN(p[1]))throw new Error("Type temperature and relative humidity, e.g. 35, 60.");
  var F=($("hiUnit")&&$("hiUnit").value)==="f"?p[0]:p[0]*9/5+32,R=Math.min(100,Math.max(0,p[1]));
  var hi=-42.379+2.04901523*F+10.14333127*R-0.22475541*F*R-0.00683783*F*F-0.05481717*R*R+0.00122874*F*F*R+0.00085282*F*R*R-0.00000199*F*F*R*R;
  if(R<13&&(F>=80&&F<=112))hi-=((13-R)/4)*Math.sqrt((17-Math.abs(F-95))/17);
  if(R>85&&(F>=80&&F<=87))hi+=((R-85)/10)*((87-F)/5);
  var cat=hi<80?"No heat stress expected":hi<90?"Caution — fatigue possible with prolonged exposure":hi<103?"Extreme caution — heat cramps and exhaustion likely":hi<125?"Danger — heat stroke probable with continued exposure":"Extreme danger — heat stroke imminent";
  return "Heat index: "+hi.toFixed(1)+" °F ("+( (hi-32)*5/9 ).toFixed(1)+" °C)\nAir temperature: "+F.toFixed(1)+" °F · Humidity: "+R+"%\nNOAA category: "+cat+"\n\nThe regression is defined for air temperatures of 80 °F and above; below that, the heat index is simply the air temperature.";
 }},
{id:"wind-chill",cat:"Utilities",name:"Wind Chill Calculator",desc:"How cold moving air makes it feel — the NWS / Environment Canada wind-chill formula used in official forecasts. Type “temperature, wind speed” and pick the units.",
 sample:"-5, 30",
 extras:'<label class="f" for="wcUnit">Units</label><select id="wcUnit"><option value="m" selected>°C and km/h</option><option value="i">°F and mph</option></select>',
 run:function(inp){
  var p=(inp||"").split(/[,\s]+/).filter(Boolean).map(Number);
  if(p.length<2||isNaN(p[0])||isNaN(p[1]))throw new Error("Type temperature and wind speed, e.g. -5, 30.");
  var imp=($("wcUnit")&&$("wcUnit").value)==="i";
  var T=imp?p[0]:p[0]*9/5+32,V=imp?p[1]:p[1]*0.621371;
  var wcF=35.74+0.6215*T-35.75*Math.pow(V,0.16)+0.4275*T*Math.pow(V,0.16);
  var wcC=(wcF-32)*5/9;
  var frost=wcC<=-55?"Frostbite on exposed skin within 2 minutes":wcC<=-47?"Frostbite within 5 minutes":wcC<=-40?"Frostbite within 10 minutes":wcC<=-28?"Frostbite possible within 10–30 minutes":wcC<=-10?"Frostbite possible with prolonged exposure":"";
  return "Wind chill: "+wcF.toFixed(1)+" °F ("+wcC.toFixed(1)+" °C)\nAir temperature: "+T.toFixed(1)+" °F · Wind: "+V.toFixed(1)+" mph"+(frost?"\n⚠ "+frost:"")+"\n\nThe formula applies at or below 50 °F (10 °C) with wind above 3 mph; outside that range, wind chill equals the air temperature.";
 }},
{id:"dew-point",cat:"Utilities",name:"Dew Point Calculator",desc:"The temperature at which air saturates and condensation forms — from temperature and relative humidity, via the Magnus formula. The number that decides fog, dew, and whether a cold pipe sweats.",
 sample:"25, 60",
 extras:'<label class="f" for="dpUnit">Temperature unit</label><select id="dpUnit"><option value="c" selected>°C</option><option value="f">°F</option></select>',
 run:function(inp){
  var p=(inp||"").split(/[,\s]+/).filter(Boolean).map(Number);
  if(p.length<2||isNaN(p[0])||isNaN(p[1]))throw new Error("Type temperature and relative humidity, e.g. 25, 60.");
  var T=($("dpUnit")&&$("dpUnit").value)==="f"?(p[0]-32)*5/9:p[0],RH=Math.min(100,Math.max(1,p[1]));
  var a=17.27,b=237.7,alpha=(a*T)/(b+T)+Math.log(RH/100),dp=(b*alpha)/(a-alpha);
  var comfort=dp<10?"Dry and comfortable":dp<16?"Comfortable for most people":dp<18?"Slightly humid — some feel it":dp<21?"Muggy — uncomfortable for many":dp<24?"Very muggy, oppressive": "Extremely humid — miserable, near tropical saturation";
  return "Dew point: "+dp.toFixed(1)+" °C ("+(dp*9/5+32).toFixed(1)+" °F)\nAir: "+T.toFixed(1)+" °C at "+RH+"% RH · Spread (T − dew point): "+(T-dp).toFixed(1)+" °C\nFeel: "+comfort+"\n\nA small spread means fog or dew is close: when the spread reaches ~0 at the ground, expect condensation on any surface at or below the dew point.";
 }},
{id:"ppi-calc",cat:"Design",name:"Screen PPI Calculator",desc:"Pixels per inch and the physical size of a screen from its resolution and diagonal — the sharpness number behind every monitor and phone comparison. Type “1920x1080, 27”.",
 sample:"1920x1080, 27",
 run:function(inp){
  var m=(inp||"").match(/(\d+)\s*[x×]\s*(\d+)[,\s]+(\d+(?:\.\d+)?)/i);
  if(!m)throw new Error("Type resolution and diagonal inches, e.g. 1920x1080, 27.");
  var w=+m[1],h=+m[2],d=+m[3];
  var ppi=Math.sqrt(w*w+h*h)/d,pitch=25.4/ppi;
  var pw=d*(w/Math.sqrt(w*w+h*h))*2.54,ph=d*(h/Math.sqrt(w*w+h*h))*2.54;
  var scale=ppi>=400?"Phone-class sharpness — individual pixels invisible at normal distance":ppi>=220?"Retina-class at desktop distance":ppi>=110?"Standard desktop density":ppi>=80?"Low density — pixels visible up close":"Very low — a TV at distance, or a large-format display";
  return Math.round(ppi)+" PPI\nPixel pitch: "+pitch.toFixed(3)+" mm\nPhysical size: "+pw.toFixed(1)+" × "+ph.toFixed(1)+" cm ("+(pw/2.54).toFixed(1)+" × "+(ph/2.54).toFixed(1)+" in)\n"+scale+"\n\nFor reference: a 27″ 1440p monitor is ~109 PPI, a 27″ 4K is ~163 PPI, and most flagship phones sit between 400 and 500 PPI.";
 }},
{id:"paint-calc",cat:"Utilities",name:"Paint Calculator",desc:"How much paint a room needs: type “length, width, height” in metres, set coats and coverage, and get wall area (less a standard allowance for doors and windows) and the litres to buy.",
 sample:"4, 3.5, 2.7",
 extras:'<div class="row"><div><label class="f" for="pcCoats">Coats</label><input type="number" id="pcCoats" value="2" min="1" max="4"></div><div><label class="f" for="pcCov">Coverage per litre, per coat (m²)</label><input type="number" id="pcCov" value="12" min="4" max="20" step="0.5"></div></div>',
 run:function(inp){
  var p=(inp||"").split(/[,\s]+/).filter(Boolean).map(Number);
  if(p.length<3||p.some(isNaN))throw new Error("Type length, width and height in metres, e.g. 4, 3.5, 2.7.");
  var L=p[0],W=p[1],H=p[2];
  var gross=2*(L+W)*H,net=gross*0.85;
  var coats=parseInt(($("pcCoats")&&$("pcCoats").value)||"2",10)||2;
  var cov=parseFloat(($("pcCov")&&$("pcCov").value)||"12")||12;
  var litres=net*coats/cov;
  return "Wall area (gross): "+gross.toFixed(1)+" m²\nLess 15% for doors & windows: "+net.toFixed(1)+" m² to paint\nCoats: "+coats+" · Coverage: "+cov+" m²/L per coat\nPaint needed: "+litres.toFixed(1)+" L — buy "+Math.ceil(litres)+" L (e.g. "+(litres<=1?"one 1 L tin":litres<=4?"one 4 L tin":litres<=10?"one 10 L bucket":"a 10 L bucket plus "+Math.ceil(litres-10)+" L more")+")\nCeiling, if painted too: add "+(L*W).toFixed(1)+" m², i.e. about "+(L*W*coats/cov).toFixed(1)+" L more.\n\nPrimer on fresh plaster is a separate coat with its own (usually higher) coverage — check the tin; rough or dark-to-light colour changes eat coverage too.";
 }},
{id:"ics-gen",cat:"Utilities",name:"Calendar Event (.ics) Generator",desc:"Fill in an event and get a standard iCalendar (.ics) file's contents — copy it, save it as event.ics, and any calendar app (Google, Outlook, Apple) imports it. The format every 'Add to calendar' button is built on.",
 noInput:true,
 extras:'<div class="row"><div><label class="f" for="icsTitle">Event title</label><input type="text" id="icsTitle" value="Data platform design review"></div><div><label class="f" for="icsLoc">Location</label><input type="text" id="icsLoc" value="Hyderabad office / Meet"></div></div><div class="row"><div><label class="f" for="icsStart">Starts</label><input type="datetime-local" id="icsStart" value="2026-12-15T15:00"></div><div><label class="f" for="icsEnd">Ends</label><input type="datetime-local" id="icsEnd" value="2026-12-15T16:00"></div></div><label class="f" for="icsDesc">Description</label><input type="text" id="icsDesc" value="Bring the warehouse cost report.">',
 run:function(){
  function g(id){var e=$(id);return e?e.value.trim():"";}
  function dt(v){return v.replace(/[-:]/g,"").replace(/(\d{8})T(\d{2})(\d{2})/,"$1T$2$300");}
  function xe(s){return s.replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\n/g,"\\n");}
  var title=g("icsTitle"),start=g("icsStart"),end=g("icsEnd");
  if(!title||!start||!end)throw new Error("Title, start and end are required.");
  var now=new Date(),stamp=now.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
  var uid="stackpile-"+now.getTime()+"@stackpile";
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Stackpile//ICS Generator//EN","BEGIN:VEVENT","UID:"+uid,"DTSTAMP:"+stamp,"DTSTART:"+dt(start),"DTEND:"+dt(end),"SUMMARY:"+xe(title),g("icsLoc")?"LOCATION:"+xe(g("icsLoc")):"",g("icsDesc")?"DESCRIPTION:"+xe(g("icsDesc")):"","END:VEVENT","END:VCALENDAR"].filter(Boolean).join("\r\n")+"\n\nSave this as event.ics (Download output does it) and open it — your calendar app imports the event. Times are written as local floating times, exactly as entered.";
 }},
{id:"vcard-gen",cat:"Utilities",name:"vCard Contact Generator",desc:"Turn a name, phone, email and organisation into a vCard (.vcf) — the universal contact format phones import directly. Save the output as a .vcf, or paste it into a QR generator to make a scan-my-contact code.",
 noInput:true,
 extras:'<div class="row"><div><label class="f" for="vcName">Full name</label><input type="text" id="vcName" value="Asha Verma"></div><div><label class="f" for="vcOrg">Organisation</label><input type="text" id="vcOrg" value="Data Platform Team"></div></div><div class="row"><div><label class="f" for="vcPhone">Phone</label><input type="text" id="vcPhone" value="+91 98XXX XXXXX"></div><div><label class="f" for="vcEmail">Email</label><input type="text" id="vcEmail" value="asha@example.com"></div></div><label class="f" for="vcTitle">Job title</label><input type="text" id="vcTitle" value="Lead Data Engineer">',
 run:function(){
  function g(id){var e=$(id);return e?e.value.trim():"";}
  function xe(s){return s.replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,");}
  var name=g("vcName");if(!name)throw new Error("A name is required.");
  var parts=name.split(/\s+/),last=parts.length>1?parts[parts.length-1]:"",first=parts.slice(0,-1).join(" ")||name;
  var out=["BEGIN:VCARD","VERSION:3.0","N:"+xe(last)+";"+xe(first)+";;;","FN:"+xe(name)];
  if(g("vcOrg"))out.push("ORG:"+xe(g("vcOrg")));
  if(g("vcTitle"))out.push("TITLE:"+xe(g("vcTitle")));
  if(g("vcPhone"))out.push("TEL;TYPE=CELL:"+xe(g("vcPhone")));
  if(g("vcEmail"))out.push("EMAIL:"+xe(g("vcEmail")));
  out.push("END:VCARD");
  return out.join("\r\n")+"\n\nSave as contact.vcf and send it — phones and mail apps import it as a contact. Or paste the block above (without this note) into the QR Code tool to print a scan-to-save contact code.";
 }}
);
TOOLS.push(
{id:"docker-run-compose",cat:"Developer",name:"Docker Run → Compose Converter",desc:"Turn a docker run command into a docker-compose.yml service — ports, env, volumes, restart policy, networks and the command all carried across. Paste the run command you found in a README and get the Compose file you actually keep.",
 sample:"docker run -d --name web -p 8080:80 -e TZ=Asia/Kolkata -e MODE=prod -v site:/usr/share/nginx/html --restart unless-stopped nginx:1.27",
 run:function(inp){
  var s=inp.trim().replace(/\\\n/g," ").replace(/^docker\s+run\s+/,"");
  if(s===inp.trim()&&!/^docker/.test(inp))throw new Error("Start with a full docker run command.");
  var toks=s.match(/"([^"]*)"|'([^']*)'|(\S+)/g)||[];
  toks=toks.map(function(t){return t.replace(/^"|"$|^'|'$/g,"");});
  var o={ports:[],env:[],vols:[],nets:[]},image="",cmd=[],i=0;
  function val(){i++;return toks[i]||"";}
  for(i=0;i<toks.length;i++){
    var t=toks[i];
    if(t==="--name")o.name=val();
    else if(t==="-p"||t==="--publish")o.ports.push(val());
    else if(t==="-e"||t==="--env")o.env.push(val());
    else if(t==="--env-file")o.envfile=val();
    else if(t==="-v"||t==="--volume")o.vols.push(val());
    else if(t==="--restart")o.restart=val();
    else if(t==="--network")o.nets.push(val());
    else if(t==="-w"||t==="--workdir")o.workdir=val();
    else if(t==="--user")o.user=val();
    else if(t==="--entrypoint")o.entrypoint=val();
    else if(t==="-d"||t==="--detach"||t==="--rm"||t==="-it"||t==="-i"||t==="-t"||t==="--privileged"){if(t==="--privileged")o.privileged=true;}
    else if(t.indexOf("--name=")===0)o.name=t.slice(7);
    else if(t.indexOf("--restart=")===0)o.restart=t.slice(10);
    else if(t.indexOf("-e")===0&&t.length>2)o.env.push(t.slice(2));
    else if(t.indexOf("-p")===0&&t.length>2)o.ports.push(t.slice(2));
    else if(t.charAt(0)!=="-"&&!image)image=t;
    else if(image)cmd.push(t);
  }
  if(!image)throw new Error("No image found in that command — a docker run line ends with the image name (then an optional command).");
  var svc=o.name||image.split("/").pop().split(":")[0].replace(/[^a-z0-9_-]/gi,"-")||"app";
  var out=["services:","  "+svc+":","    image: "+image];
  if(o.name)out.push("    container_name: "+o.name);
  if(o.ports.length){out.push("    ports:");o.ports.forEach(function(p){out.push('      - "'+p+'"');});}
  if(o.env.length){out.push("    environment:");o.env.forEach(function(e){out.push("      - "+e);});}
  if(o.envfile)out.push("    env_file:","      - "+o.envfile);
  if(o.vols.length){out.push("    volumes:");o.vols.forEach(function(v){out.push("      - "+v);});}
  if(o.restart)out.push("    restart: "+o.restart);
  if(o.nets.length){out.push("    networks:");o.nets.forEach(function(n){out.push("      - "+n);});}
  if(o.workdir)out.push("    working_dir: "+o.workdir);
  if(o.user)out.push("    user: \""+o.user+"\"");
  if(o.entrypoint)out.push("    entrypoint: "+o.entrypoint);
  if(o.privileged)out.push("    privileged: true");
  if(cmd.length)out.push("    command: "+cmd.join(" "));
  out.push("","# -d / --rm / -it are run-time choices, not Compose settings, so they are not carried over.","# Start it with: docker compose up -d");
  return out.join("\n");
 }},
{id:"og-preview",cat:"Social & Marketing",name:"Open Graph Preview Checker",desc:"Paste a page's HTML and see exactly which Open Graph and Twitter Card tags it carries, which are missing, and whether the lengths will survive a share sheet. Live URL fetching needs a server, so this works on the HTML you paste — view-source on any page and bring it here.",
 sample:'<title>My Snowflake cost guide</title>\n<meta name="description" content="What a warehouse really costs, by edition and region.">\n<meta property="og:title" content="My Snowflake cost guide">\n<meta property="og:image" content="https://example.com/cover.png">',
 run:function(inp){
  function meta(re){var m=inp.match(re);return m?m[1].trim():"";}
  var title=meta(/<title[^>]*>([\s\S]*?)<\/title>/i);
  var desc=meta(/<meta[^>]+name\s*=\s*"description"[^>]+content\s*=\s*"([^"]*)"/i)||meta(/<meta[^>]+content\s*=\s*"([^"]*)"[^>]+name\s*=\s*"description"/i);
  function og(p){return meta(new RegExp('<meta[^>]+property\\s*=\\s*"'+p+'"[^>]+content\\s*=\\s*"([^"]*)"',"i"))||meta(new RegExp('<meta[^>]+content\\s*=\\s*"([^"]*)"[^>]+property\\s*=\\s*"'+p+'"',"i"));}
  function tw(n){return meta(new RegExp('<meta[^>]+name\\s*=\\s*"twitter:'+n+'"[^>]+content\\s*=\\s*"([^"]*)"',"i"))||meta(new RegExp('<meta[^>]+content\\s*=\\s*"([^"]*)"[^>]+name\\s*=\\s*"twitter:'+n+'"',"i"));}
  var rows=[["og:title",og("og:title")||title],["og:description",og("og:description")||desc],["og:image",og("og:image")],["og:url",og("og:url")],["og:type",og("og:type")],["twitter:card",tw("card")],["twitter:title",tw("title")],["twitter:description",tw("description")],["twitter:image",tw("image")],["<title>",title],["meta description",desc]];
  var out=["Open Graph / social preview audit",""];
  var missing=[];
  rows.forEach(function(r){
    if(r[1])out.push("✓ "+r[0]+": "+r[1].slice(0,140)+(r[1].length>140?"… ("+r[1].length+" chars)":" ("+r[1].length+" chars)"));
    else{out.push("✗ "+r[0]+": MISSING");missing.push(r[0]);}
  });
  out.push("");
  var ogT=og("og:title")||title,ogD=og("og:description")||desc;
  if(ogT&&ogT.length>95)out.push("⚠ Title is "+ogT.length+" chars — most share sheets trim around 95.");
  if(ogD&&ogD.length>200)out.push("⚠ Description is "+ogD.length+" chars — LinkedIn/Facebook trim around 200.");
  if(ogD&&ogD.length<50&&ogD)out.push("⚠ Description is only "+ogD.length+" chars — thin descriptions unfurl poorly.");
  var img=og("og:image");
  if(img&&!/^https?:\/\//.test(img))out.push("⚠ og:image is a relative URL — crawlers need an absolute https:// URL.");
  if(!missing.length)out.push("Verdict: every core tag is present. Check the image renders at 1200×630 for the large card.");
  else out.push("Verdict: "+missing.length+" tag(s) missing ("+missing.join(", ")+") — generate them with the Open Graph / Social Meta Tag Generator in this category.");
  return out.join("\n");
 }},
{id:"gpa-calc",cat:"Utilities",name:"GPA Calculator",desc:"Weighted GPA on the US 4.0 scale from course, credit and grade lines — letter grades and percentages both accepted. Grading scales vary by school and country; the conversion used is printed with the result.",
 sample:"Data Structures, 4, A\nCalculus II, 4, B+\nEnglish Composition, 3, A-\nPhysics Lab, 1, 95",
 run:function(inp){
  var scale={"A+":4.0,"A":4.0,"A-":3.7,"B+":3.3,"B":3.0,"B-":2.7,"C+":2.3,"C":2.0,"C-":1.7,"D+":1.3,"D":1.0,"D-":0.7,"F":0.0};
  function pct(p){if(p>=93)return 4.0;if(p>=90)return 3.7;if(p>=87)return 3.3;if(p>=83)return 3.0;if(p>=80)return 2.7;if(p>=77)return 2.3;if(p>=73)return 2.0;if(p>=70)return 1.7;if(p>=67)return 1.3;if(p>=65)return 1.0;return 0.0;}
  var lines=inp.split(/\n/).map(function(x){return x.trim();}).filter(Boolean);
  var tp=0,tc=0,out=["Course — credits × grade points = quality points",""];
  lines.forEach(function(l){
    var p=l.split(/[,\t|]/).map(function(x){return x.trim();});
    if(p.length<3)throw new Error("Each line needs: course, credits, grade — e.g. \"Calculus, 4, B+\". Bad line: "+l);
    var cr=parseFloat(p[1]);if(!(cr>0))throw new Error("Credits must be a positive number: "+l);
    var g=p[2].toUpperCase().replace(/\s+/g,"");var pts;
    if(/^\d+(\.\d+)?%?$/.test(g))pts=pct(parseFloat(g));
    else if(scale[g]!==undefined)pts=scale[g];
    else throw new Error("Grade not recognised (use A, A-, B+, … or a percentage): "+p[2]);
    var q=cr*pts;tp+=q;tc+=cr;
    out.push(p[0]+" — "+cr+" × "+pts.toFixed(1)+" = "+q.toFixed(2));
  });
  if(!tc)throw new Error("No courses found.");
  var gpa=tp/tc;
  out.push("","Total credits: "+tc,"Total quality points: "+tp.toFixed(2),"GPA: "+gpa.toFixed(3)+"  (≈ "+gpa.toFixed(2)+" / 4.0)","","Scale used: A 4.0 · A- 3.7 · B+ 3.3 · B 3.0 · B- 2.7 · C+ 2.3 · C 2.0 · C- 1.7 · D+ 1.3 · D 1.0 · F 0. Percentages: 93+ = 4.0, 90 = 3.7, 87 = 3.3, 83 = 3.0, 80 = 2.7, 77 = 2.3, 73 = 2.0, 70 = 1.7, 67 = 1.3, 65 = 1.0. Your school's scale may differ — check its handbook before quoting this.");
  return out.join("\n");
 }},
{id:"matrix-calc",cat:"Utilities",name:"Matrix Calculator",desc:"Add, subtract and multiply matrices, or transpose, determinant and inverse of one matrix. Write rows separated by semicolons; put the second matrix after a --- line.",
 sample:"1; 2; 3\n4; 5; 6\n---\n7; 8\n9; 10\n11; 12",
 extras:'<label>Operation <select id="mxOp"><option value="mul">A × B (multiply)</option><option value="add">A + B (add)</option><option value="sub">A − B (subtract)</option><option value="trans">Transpose of A</option><option value="det">Determinant of A</option><option value="inv">Inverse of A</option></select></label>',
 run:function(inp){
  function parse(block){
    return block.split(/\n/).map(function(r){return r.trim();}).filter(Boolean).map(function(r){
      return r.split(/[;,\s]+/).filter(function(x){return x!=="";}).map(function(x){var v=parseFloat(x);if(isNaN(v))throw new Error("Not a number: "+x);return v;});
    });
  }
  var parts=inp.split(/\n\s*---\s*\n/);
  var A=parse(parts[0]);if(!A.length)throw new Error("Matrix A is empty.");
  var cols=A[0].length;A.forEach(function(r){if(r.length!==cols)throw new Error("Matrix A rows must all have the same length.");});
  var op=($("mxOp")&&$("mxOp").value)||"mul";
  function fmt(M){return M.map(function(r){return r.map(function(v){return (Math.abs(v)<1e-10?0:v).toFixed(4).replace(/\.?0+$/,"");}).join("  ");}).join("\n");}
  if(op==="trans")return "Transpose of A ("+cols+"×"+A.length+"):\n"+fmt(A[0].map(function(_,c){return A.map(function(r){return r[c];});}));
  if(op==="det"||op==="inv"){
    if(A.length!==cols)throw new Error("Determinant / inverse need a square matrix.");
    var n=A.length,M=A.map(function(r){return r.slice();}),det=1,sign=1;
    for(var c=0;c<n;c++){
      var piv=c;for(var r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[piv][c]))piv=r;
      if(Math.abs(M[piv][c])<1e-12){det=0;break;}
      if(piv!==c){var t=M[c];M[c]=M[piv];M[piv]=t;sign=-sign;}
      det*=M[c][c];
      for(var r2=c+1;r2<n;r2++){var f=M[r2][c]/M[c][c];for(var k=c;k<n;k++)M[r2][k]-=f*M[c][k];}
    }
    det*=sign;
    if(op==="det")return "det(A) = "+(Math.round(det*1e10)/1e10);
    if(Math.abs(det)<1e-12)throw new Error("This matrix is singular (det = 0) — it has no inverse.");
    var aug=A.map(function(r,i){return r.concat(A.map(function(_,j){return i===j?1:0;}));});
    for(var c2=0;c2<n;c2++){
      var p2=c2;for(var r3=c2+1;r3<n;r3++)if(Math.abs(aug[r3][c2])>Math.abs(aug[p2][c2]))p2=r3;
      var tmp=aug[c2];aug[c2]=aug[p2];aug[p2]=tmp;
      var d=aug[c2][c2];for(var k2=0;k2<2*n;k2++)aug[c2][k2]/=d;
      for(var r4=0;r4<n;r4++){if(r4===c2)continue;var f2=aug[r4][c2];for(var k3=0;k3<2*n;k3++)aug[r4][k3]-=f2*aug[c2][k3];}
    }
    return "Inverse of A (det = "+(Math.round(det*1e10)/1e10)+"):\n"+fmt(aug.map(function(r){return r.slice(n);}));
  }
  if(parts.length<2)throw new Error("This operation needs matrix B — add a --- line, then B's rows.");
  var B=parse(parts[1]);var bcols=B[0].length;B.forEach(function(r){if(r.length!==bcols)throw new Error("Matrix B rows must all have the same length.");});
  if(op==="add"||op==="sub"){
    if(A.length!==B.length||cols!==bcols)throw new Error("Add/subtract need both matrices the same size.");
    return (op==="add"?"A + B":"A − B")+":\n"+fmt(A.map(function(r,i){return r.map(function(v,j){return op==="add"?v+B[i][j]:v-B[i][j];});}));
  }
  if(cols!==B.length)throw new Error("Cannot multiply: A's columns ("+cols+") must equal B's rows ("+B.length+").");
  return "A × B ("+A.length+"×"+bcols+"):\n"+fmt(A.map(function(r){return B[0].map(function(_,j){return r.reduce(function(s,v,k){return s+v*B[k][j];},0);});}));
 }},
{id:"ohms-law",cat:"Utilities",name:"Ohm's Law & Power Calculator",desc:"Give any two of voltage, current, resistance and power — get the other two, from V = I × R and P = V × I. The electrician's and electronics hobbyist's first calculation.",
 sample:"V=12, I=2",
 run:function(inp){
  var v={};inp.split(/[,\n;]+/).forEach(function(p){var m=p.trim().match(/^([VIRP])\s*=\s*([\d.]+)$/i);if(m)v[m[1].toUpperCase()]=parseFloat(m[2]);});
  if(Object.keys(v).length<2)throw new Error("Give any two of V, I, R, P — e.g. \"V=12, I=2\" or \"R=100, P=25\".");
  var V=v.V,I=v.I,R=v.R,P=v.P;
  if(V===undefined&&I!==undefined&&R!==undefined)V=I*R;
  if(I===undefined&&V!==undefined&&R!==undefined)I=V/R;
  if(R===undefined&&V!==undefined&&I!==undefined)R=V/I;
  if(P===undefined&&V!==undefined&&I!==undefined)P=V*I;
  if(V===undefined&&P!==undefined&&I!==undefined)V=P/I;
  if(I===undefined&&P!==undefined&&V!==undefined)I=P/V;
  if(R===undefined&&P!==undefined&&I!==undefined)R=P/(I*I);
  if(R===undefined&&V!==undefined&&P!==undefined)R=V*V/P;
  if(V===undefined&&P!==undefined&&R!==undefined)V=Math.sqrt(P*R);
  if(I===undefined&&P!==undefined&&R!==undefined)I=Math.sqrt(P/R);
  if(P===undefined&&I!==undefined&&R!==undefined)P=I*I*R;
  function f(x){return x===undefined||!isFinite(x)?"—":(Math.round(x*1000)/1000).toLocaleString("en-US");}
  return ["Voltage  V = "+f(V)+" volts","Current  I = "+f(I)+" amps","Resistance R = "+f(R)+" Ω","Power    P = "+f(P)+" watts","","From V = I × R and P = V × I. Check the power figure against your resistor / fuse / wire rating — that is the number that decides what gets hot."].join("\n");
 }},
{id:"resistor-code",cat:"Utilities",name:"Resistor Colour Code Calculator",desc:"Read a resistor from its colour bands: type the band colours in order (4 or 5 bands) and get the resistance and tolerance. The through-hole resistor's label, decoded.",
 sample:"red violet brown gold",
 run:function(inp){
  var dig={black:0,brown:1,red:2,orange:3,yellow:4,green:5,blue:6,violet:7,purple:7,grey:8,gray:8,white:9};
  var tol={brown:"±1%",red:"±2%",green:"±0.5%",blue:"±0.25%",violet:"±0.1%",grey:"±0.05%",gold:"±5%",silver:"±10%",none:"±20%"};
  var bands=inp.toLowerCase().split(/[\s,]+/).filter(Boolean);
  if(bands.length!==4&&bands.length!==5)throw new Error("Give 4 or 5 band colours in order, e.g. \"red violet brown gold\" (4-band) or \"yellow violet black brown gold\" (5-band).");
  bands.forEach(function(b){if(dig[b]===undefined&&tol[b]===undefined)throw new Error("Unknown colour: "+b);});
  var nDig=bands.length-2;
  var val=0;for(var i=0;i<nDig;i++){if(dig[bands[i]]===undefined)throw new Error("Band "+(i+1)+" ("+bands[i]+") is not a digit colour.");val=val*10+dig[bands[i]];}
  var mult=bands[nDig];if(dig[mult]===undefined&&mult!=="gold"&&mult!=="silver")throw new Error("Multiplier band ("+mult+") is not a valid colour.");
  var power=mult==="gold"?-1:mult==="silver"?-2:dig[mult];
  var ohms=val*Math.pow(10,power);
  var t=tol[bands[bands.length-1]]||"±20%";
  function fmtR(x){if(x>=1e6)return (x/1e6)+" MΩ";if(x>=1e3)return (x/1e3)+" kΩ";return x+" Ω";}
  return ["Resistance: "+fmtR(ohms)+"  ("+ohms.toLocaleString("en-US")+" Ω) "+t,"","Bands: "+bands.join(" · "),"Digits: "+String(val)+" · multiplier ×10^"+power+" · tolerance "+t,"","Read with the tolerance band (gold/silver, or the one set apart) on the right. Resistors are also marked with the value printed on larger bodies — the bands are for the small ones."].join("\n");
 }},
{id:"api-tester",cat:"Developer",name:"API Tester",desc:"Send a request from your browser and read the status, headers and body — a pocket request bin for JSON APIs. The request goes from your browser straight to the URL you enter; APIs that do not send CORS headers will be blocked by the browser, and the tool tells you when that is what happened.",
 sample:"",noInput:true,
 extras:'<label>Method <select id="apiMethod"><option>GET</option><option>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select></label> <label>URL <input id="apiUrl" type="text" value="https://jsonplaceholder.typicode.com/todos/1" placeholder="https://api.example.com/items" style="min-width:280px"></label><label style="display:block;margin-top:8px">Headers (one per line, Name: value)<textarea id="apiHeaders" rows="2" style="width:100%" placeholder="Authorization: Bearer …"></textarea></label><label style="display:block;margin-top:8px">Body (for POST / PUT / PATCH)<textarea id="apiBody" rows="3" style="width:100%" placeholder=\'{"name":"test"}\'></textarea></label>',
 run:function(){
  var method=($("apiMethod")&&$("apiMethod").value)||"GET";
  var url=(($("apiUrl")&&$("apiUrl").value)||"").trim();
  if(!/^https?:\/\//i.test(url))throw new Error("Enter a full http(s) URL to call.");
  var headers={};
  (($("apiHeaders")&&$("apiHeaders").value)||"").split(/\n/).forEach(function(l){var i=l.indexOf(":");if(i>0)headers[l.slice(0,i).trim()]=l.slice(i+1).trim();});
  var body=(($("apiBody")&&$("apiBody").value)||"").trim();
  var opts={method:method,headers:headers};
  if(body&&method!=="GET"&&method!=="DELETE")opts.body=body;
  var started=Date.now();
  return fetch(url,opts).then(function(r){
    return r.text().then(function(text){
      var hs=[];r.headers.forEach(function(v,k){hs.push(k+": "+v);});
      var pretty=text;
      try{pretty=JSON.stringify(JSON.parse(text),null,2);}catch(e){}
      return [method+" "+url,"Status: "+r.status+" "+r.statusText+"  ·  "+(Date.now()-started)+" ms  ·  "+text.length+" chars","", "— Response headers —"].concat(hs).concat(["","— Body —",pretty.slice(0,20000)+(text.length>20000?"\n… (truncated at 20,000 chars)":"")]).join("\n");
    });
  }).catch(function(e){
    return "The request failed before a response arrived: "+(e.message||String(e))+"\n\nThe usual cause is CORS: the API did not send an Access-Control-Allow-Origin header for this page's origin, so the browser blocked the response. That is the API's choice, not a fault in the URL — the same call from curl or a server would work. Check the URL is right, then try the API's documented CORS setting or call it from your own backend.";
  });
 }},
{id:"bionic-reading",cat:"Text",name:"Bionic Reading Converter",desc:"Bolds the first part of every word (in Markdown ** markers) so your eye can anchor on each word and skim faster. Paste the result anywhere Markdown renders — or read it raw; the markers are light. Whether it speeds you up is personal; many readers with attention difficulties swear by it.",
 sample:"Reading long documentation is slow when every word looks the same. Bionic reading fixes the first letters of each word in bold, so the eye jumps from anchor to anchor and the brain fills in the rest.",
 run:function(inp){
  return inp.split(/(\s+)/).map(function(tok){
    if(/^\s+$/.test(tok)||!tok)return tok;
    var m=tok.match(/^([^A-Za-z]*)([A-Za-z']+)([^A-Za-z]*)$/);
    if(!m)return tok;
    var w=m[2];var n=w.length<=1?w.length:w.length<=3?1:Math.ceil(w.length/2);
    return m[1]+"**"+w.slice(0,n)+"**"+w.slice(n)+m[3];
  }).join("");
 }},
{id:"team-generator",cat:"Utilities",name:"Random Team Generator",desc:"Shuffle a list of names into fair teams — one per line, pick how many teams, and the deal is round-robin so no team stacks the first picks.",
 sample:"Asha\nBala\nChitra\nDeepak\nEsha\nFarhan\nGita\nHari\nIra\nJaya",
 extras:'<label>Teams <input id="tgN" type="number" min="2" max="20" value="2" style="width:70px"></label>',
 run:function(inp){
  var names=inp.split(/\n/).map(function(x){return x.trim();}).filter(Boolean);
  var n=parseInt(($("tgN")&&$("tgN").value)||"2",10)||2;
  if(names.length<n)throw new Error("You need at least as many names as teams ("+names.length+" names, "+n+" teams).");
  var a=names.slice();
  for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}
  var teams=[];for(var k=0;k<n;k++)teams.push([]);
  a.forEach(function(name,idx){teams[idx%n].push(name);});
  return teams.map(function(t,idx){return "Team "+(idx+1)+" ("+t.length+"):\n"+t.map(function(x){return "  · "+x;}).join("\n");}).join("\n\n")+"\n\nPress Run again to re-shuffle.";
 }},
{id:"whatsapp-link",cat:"Social & Marketing",name:"WhatsApp Click-to-Chat Link Builder",desc:"Build a wa.me link with the number and a pre-filled message — the link every shop, tutor and clinic puts on its site and Instagram bio so a tap opens a chat already started.",
 sample:"Hi! I saw your listing and I have a question about it.",
 extras:'<label>Phone (with country code) <input id="waPhone" type="text" value="919876543210" placeholder="919876543210" style="min-width:200px"></label>',
 run:function(inp){
  var phone=(($("waPhone")&&$("waPhone").value)||"").replace(/[^\d]/g,"");
  if(phone.length<8)throw new Error("Enter the phone number with country code in the field above (digits only, e.g. 919876543210 for India).");
  var link="https://wa.me/"+phone+(inp.trim()?"?text="+encodeURIComponent(inp.trim()):"");
  return [link,"","Opens WhatsApp (app or web) with the number entered and your message pre-filled — the visitor still presses send. No account, no API key, no cost: wa.me is WhatsApp's own link format."].join("\n");
 }},
{id:"pdf-sig-check",cat:"PDF",name:"PDF Signature Checker",desc:"Check whether a PDF carries a real digital signature and whether anything was appended after it was signed — the structural check that catches a contract edited after signing. Not a cryptographic verification: the tool says exactly what it can and cannot prove.",
 special:"pdfsig",fileAccept:"application/pdf,.pdf",sample:""},
{id:"barcode-scanner",cat:"Utilities",name:"Barcode & QR Scanner",desc:"Scan a QR code, EAN, UPC or Code 128 with the camera, or from an image file — decoded by your browser's own BarcodeDetector, so the image never leaves the device. Needs Chrome, Edge or Android Chrome; the tool says so plainly on browsers without a detector.",
 widget:"bcscan",
 extras:'<video id="wBcVideo" playsinline muted hidden style="width:100%;max-width:420px;border-radius:12px;background:#000"></video><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn btn-black" id="wBcStart">Start camera</button><label class="btn btn-line" style="cursor:pointer">Scan an image<input type="file" id="wBcFile" accept="image/*" hidden></label></div><div id="wBcOut" style="margin-top:10px"></div><p id="wBcMsg" class="dz-status" style="margin-top:8px"></p>',sample:""},
{id:"passport-photo",cat:"Images",name:"Passport Photo Maker",desc:"Crop a portrait to the exact passport / ID photo size at 300 DPI — US & India 2×2 in, UK / EU 35×45 mm, Canada 50×70 mm, China 33×48 mm. Zoom and slide until head and shoulders fill the frame, then download the finished JPEG. Photo rules differ by authority and change — check the current spec before you submit.",
 widget:"passport",
 extras:'<label class="btn btn-black" style="cursor:pointer">Choose photo<input type="file" id="wPpFile" accept="image/*" hidden></label> <label>Size <select id="wPpSize"><option value="600x600">US / India — 2×2 in (600×600)</option><option value="413x531">UK / EU — 35×45 mm (413×531)</option><option value="591x827">Canada — 50×70 mm (591×827)</option><option value="390x567">China — 33×48 mm (390×567)</option></select></label><div style="margin-top:10px"><canvas id="wPpCanvas" width="600" height="600" style="max-width:300px;width:100%;border:2px solid var(--ink);border-radius:8px;background:#fff"></canvas></div><label style="display:block;margin-top:8px">Zoom <input type="range" id="wPpZoom" min="1" max="3" step="0.01" value="1" style="width:220px"></label><label style="display:block">Vertical position <input type="range" id="wPpY" min="-0.4" max="0.4" step="0.005" value="0" style="width:220px"></label><div style="margin-top:10px"><button type="button" class="btn btn-black" id="wPpDl" disabled>Download JPEG</button></div><p id="wPpMsg" class="dz-status" style="margin-top:8px"></p>',sample:""},
{id:"svg-png",cat:"Images",name:"SVG → PNG Converter",desc:"Rasterise SVG markup or a .svg file to a PNG at the width you choose — the icon, logo or diagram as a crisp raster for slides, docs and app stores. The browser renders the vector itself, so edges stay sharp at any size.",
 widget:"svgpng",
 extras:'<label class="btn btn-black" style="cursor:pointer">Choose .svg file<input type="file" id="wSvgFile" accept=".svg,image/svg+xml" hidden></label> <label>Width <select id="wSvgW"><option>512</option><option selected>1024</option><option>2048</option><option>4096</option></select></label> <label>Background <select id="wSvgBg"><option value="transparent">Transparent</option><option value="white">White</option></select></label><textarea id="wSvgCode" rows="4" style="width:100%;margin-top:10px" placeholder="…or paste SVG markup here"></textarea><div style="margin-top:10px"><button type="button" class="btn btn-black" id="wSvgRender">Render PNG</button></div><div id="wSvgPrev" style="margin-top:12px"></div><p id="wSvgMsg" class="dz-status" style="margin-top:8px"></p>',sample:""},
{id:"whiteboard",cat:"Design",name:"Whiteboard",desc:"A plain sketch pad in the browser — pen, colours, eraser, and a PNG export for the quick diagram, the maths working, the idea you need to show someone. Deliberately simple; nothing is saved or uploaded.",
 widget:"whiteboard",
 extras:'<canvas id="wWbCanvas" width="1000" height="560" style="width:100%;border:2px solid var(--ink);border-radius:8px;background:#fff;touch-action:none;cursor:crosshair"></canvas><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center"><label>Colour <input type="color" id="wWbColor" value="#26190e"></label><label>Pen <input type="range" id="wWbSize" min="1" max="20" value="4" style="width:110px"></label><button type="button" class="btn btn-line" id="wWbErase">Eraser</button><button type="button" class="btn btn-line" id="wWbClear">Clear</button><button type="button" class="btn btn-black" id="wWbDl">Download PNG</button></div>',sample:""}
);
var BIP39W="abandon ability able about above absent absorb abstract absurd abuse access accident account accuse achieve acid acoustic acquire across act action actor actress actual adapt add addict address adjust admit adult advance advice aerobic affair afford afraid again age agent agree ahead aim air airport aisle alarm album alcohol alert alien all alley allow almost alone alpha already also alter always amateur amazing among amount amused analyst anchor ancient anger angle angry animal ankle announce annual another answer antenna antique anxiety any apart apology appear apple approve april arch arctic area arena argue arm armed armor army around arrange arrest arrive arrow art artefact artist artwork ask aspect assault asset assist assume asthma athlete atom attack attend attitude attract auction audit august aunt author auto autumn average avocado avoid awake aware away awesome awful awkward axis baby bachelor bacon badge bag balance balcony ball bamboo banana banner bar barely bargain barrel base basic basket battle beach bean beauty because become beef before begin behave behind believe below belt bench benefit best betray better between beyond bicycle bid bike bind biology bird birth bitter black blade blame blanket blast bleak bless blind blood blossom blouse blue blur blush board boat body boil bomb bone bonus book boost border boring borrow boss bottom bounce box boy bracket brain brand brass brave bread breeze brick bridge brief bright bring brisk broccoli broken bronze broom brother brown brush bubble buddy budget buffalo build bulb bulk bullet bundle bunker burden burger burst bus business busy butter buyer buzz cabbage cabin cable cactus cage cake call calm camera camp can canal cancel candy cannon canoe canvas canyon capable capital captain car carbon card cargo carpet carry cart case cash casino castle casual cat catalog catch category cattle caught cause caution cave ceiling celery cement census century cereal certain chair chalk champion change chaos chapter charge chase chat cheap check cheese chef cherry chest chicken chief child chimney choice choose chronic chuckle chunk churn cigar cinnamon circle citizen city civil claim clap clarify claw clay clean clerk clever click client cliff climb clinic clip clock clog close cloth cloud clown club clump cluster clutch coach coast coconut code coffee coil coin collect color column combine come comfort comic common company concert conduct confirm congress connect consider control convince cook cool copper copy coral core corn correct cost cotton couch country couple course cousin cover coyote crack cradle craft cram crane crash crater crawl crazy cream credit creek crew cricket crime crisp critic crop cross crouch crowd crucial cruel cruise crumble crunch crush cry crystal cube culture cup cupboard curious current curtain curve cushion custom cute cycle dad damage damp dance danger daring dash daughter dawn day deal debate debris decade december decide decline decorate decrease deer defense define defy degree delay deliver demand demise denial dentist deny depart depend deposit depth deputy derive describe desert design desk despair destroy detail detect develop device devote diagram dial diamond diary dice diesel diet differ digital dignity dilemma dinner dinosaur direct dirt disagree discover disease dish dismiss disorder display distance divert divide divorce dizzy doctor document dog doll dolphin domain donate donkey donor door dose double dove draft dragon drama drastic draw dream dress drift drill drink drip drive drop drum dry duck dumb dune during dust dutch duty dwarf dynamic eager eagle early earn earth easily east easy echo ecology economy edge edit educate effort egg eight either elbow elder electric elegant element elephant elevator elite else embark embody embrace emerge emotion employ empower empty enable enact end endless endorse enemy energy enforce engage engine enhance enjoy enlist enough enrich enroll ensure enter entire entry envelope episode equal equip era erase erode erosion error erupt escape essay essence estate eternal ethics evidence evil evoke evolve exact example excess exchange excite exclude excuse execute exercise exhaust exhibit exile exist exit exotic expand expect expire explain expose express extend extra eye eyebrow fabric face faculty fade faint faith fall false fame family famous fan fancy fantasy farm fashion fat fatal father fatigue fault favorite feature february federal fee feed feel female fence festival fetch fever few fiber fiction field figure file film filter final find fine finger finish fire firm first fiscal fish fit fitness fix flag flame flash flat flavor flee flight flip float flock floor flower fluid flush fly foam focus fog foil fold follow food foot force forest forget fork fortune forum forward fossil foster found fox fragile frame frequent fresh friend fringe frog front frost frown frozen fruit fuel fun funny furnace fury future gadget gain galaxy gallery game gap garage garbage garden garlic garment gas gasp gate gather gauge gaze general genius genre gentle genuine gesture ghost giant gift giggle ginger giraffe girl give glad glance glare glass glide glimpse globe gloom glory glove glow glue goat goddess gold good goose gorilla gospel gossip govern gown grab grace grain grant grape grass gravity great green grid grief grit grocery group grow grunt guard guess guide guilt guitar gun gym habit hair half hammer hamster hand happy harbor hard harsh harvest hat have hawk hazard head health heart heavy hedgehog height hello helmet help hen hero hidden high hill hint hip hire history hobby hockey hold hole holiday hollow home honey hood hope horn horror horse hospital host hotel hour hover hub huge human humble humor hundred hungry hunt hurdle hurry hurt husband hybrid ice icon idea identify idle ignore ill illegal illness image imitate immense immune impact impose improve impulse inch include income increase index indicate indoor industry infant inflict inform inhale inherit initial inject injury inmate inner innocent input inquiry insane insect inside inspire install intact interest into invest invite involve iron island isolate issue item ivory jacket jaguar jar jazz jealous jeans jelly jewel job join joke journey joy judge juice jump jungle junior junk just kangaroo keen keep ketchup key kick kid kidney kind kingdom kiss kit kitchen kite kitten kiwi knee knife knock know lab label labor ladder lady lake lamp language laptop large later latin laugh laundry lava law lawn lawsuit layer lazy leader leaf learn leave lecture left leg legal legend leisure lemon lend length lens leopard lesson letter level liar liberty library license life lift light like limb limit link lion liquid list little live lizard load loan lobster local lock logic lonely long loop lottery loud lounge love loyal lucky luggage lumber lunar lunch luxury lyrics machine mad magic magnet maid mail main major make mammal man manage mandate mango mansion manual maple marble march margin marine market marriage mask mass master match material math matrix matter maximum maze meadow mean measure meat mechanic medal media melody melt member memory mention menu mercy merge merit merry mesh message metal method middle midnight milk million mimic mind minimum minor minute miracle mirror misery miss mistake mix mixed mixture mobile model modify mom moment monitor monkey monster month moon moral more morning mosquito mother motion motor mountain mouse move movie much muffin mule multiply muscle museum mushroom music must mutual myself mystery myth naive name napkin narrow nasty nation nature near neck need negative neglect neither nephew nerve nest net network neutral never news next nice night noble noise nominee noodle normal north nose notable note nothing notice novel now nuclear number nurse nut oak obey object oblige obscure observe obtain obvious occur ocean october odor off offer office often oil okay old olive olympic omit once one onion online only open opera opinion oppose option orange orbit orchard order ordinary organ orient original orphan ostrich other outdoor outer output outside oval oven over own owner oxygen oyster ozone pact paddle page pair palace palm panda panel panic panther paper parade parent park parrot party pass patch path patient patrol pattern pause pave payment peace peanut pear peasant pelican pen penalty pencil people pepper perfect permit person pet phone photo phrase physical piano picnic picture piece pig pigeon pill pilot pink pioneer pipe pistol pitch pizza place planet plastic plate play please pledge pluck plug plunge poem poet point polar pole police pond pony pool popular portion position possible post potato pottery poverty powder power practice praise predict prefer prepare present pretty prevent price pride primary print priority prison private prize problem process produce profit program project promote proof property prosper protect proud provide public pudding pull pulp pulse pumpkin punch pupil puppy purchase purity purpose purse push put puzzle pyramid quality quantum quarter question quick quit quiz quote rabbit raccoon race rack radar radio rail rain raise rally ramp ranch random range rapid rare rate rather raven raw razor ready real reason rebel rebuild recall receive recipe record recycle reduce reflect reform refuse region regret regular reject relax release relief rely remain remember remind remove render renew rent reopen repair repeat replace report require rescue resemble resist resource response result retire retreat return reunion reveal review reward rhythm rib ribbon rice rich ride ridge rifle right rigid ring riot ripple risk ritual rival river road roast robot robust rocket romance roof rookie room rose rotate rough round route royal rubber rude rug rule run runway rural sad saddle sadness safe sail salad salmon salon salt salute same sample sand satisfy satoshi sauce sausage save say scale scan scare scatter scene scheme school science scissors scorpion scout scrap screen script scrub sea search season seat second secret section security seed seek segment select sell seminar senior sense sentence series service session settle setup seven shadow shaft shallow share shed shell sheriff shield shift shine ship shiver shock shoe shoot shop short shoulder shove shrimp shrug shuffle shy sibling sick side siege sight sign silent silk silly silver similar simple since sing siren sister situate six size skate sketch ski skill skin skirt skull slab slam sleep slender slice slide slight slim slogan slot slow slush small smart smile smoke smooth snack snake snap sniff snow soap soccer social sock soda soft solar soldier solid solution solve someone song soon sorry sort soul sound soup source south space spare spatial spawn speak special speed spell spend sphere spice spider spike spin spirit split spoil sponsor spoon sport spot spray spread spring spy square squeeze squirrel stable stadium staff stage stairs stamp stand start state stay steak steel stem step stereo stick still sting stock stomach stone stool story stove strategy street strike strong struggle student stuff stumble style subject submit subway success such sudden suffer sugar suggest suit summer sun sunny sunset super supply supreme sure surface surge surprise surround survey suspect sustain swallow swamp swap swarm swear sweet swift swim swing switch sword symbol symptom syrup system table tackle tag tail talent talk tank tape target task taste tattoo taxi teach team tell ten tenant tennis tent term test text thank that theme then theory there they thing this thought three thrive throw thumb thunder ticket tide tiger tilt timber time tiny tip tired tissue title toast tobacco today toddler toe together toilet token tomato tomorrow tone tongue tonight tool tooth top topic topple torch tornado tortoise toss total tourist toward tower town toy track trade traffic tragic train transfer trap trash travel tray treat tree trend trial tribe trick trigger trim trip trophy trouble truck true truly trumpet trust truth try tube tuition tumble tuna tunnel turkey turn turtle twelve twenty twice twin twist two type typical ugly umbrella unable unaware uncle uncover under undo unfair unfold unhappy uniform unique unit universe unknown unlock until unusual unveil update upgrade uphold upon upper upset urban urge usage use used useful useless usual utility vacant vacuum vague valid valley valve van vanish vapor various vast vault vehicle velvet vendor venture venue verb verify version very vessel veteran viable vibrant vicious victory video view village vintage violin virtual virus visa visit visual vital vivid vocal voice void volcano volume vote voyage wage wagon wait walk wall walnut want warfare warm warrior wash wasp waste water wave way wealth weapon wear weasel weather web wedding weekend weird welcome west wet whale what wheat wheel when where whip whisper wide width wife wild will win window wine wing wink winner winter wire wisdom wise wish witness wolf woman wonder wood wool word work world worry worth wrap wreck wrestle wrist write wrong yard year yellow you young youth zebra zero zone zoo".split(" ");
function bip39Sha256(buf){
  if(window.crypto&&crypto.subtle&&crypto.subtle.digest)return crypto.subtle.digest("SHA-256",buf).then(function(h){return new Uint8Array(h);});
  return Promise.reject(new Error("This browser has no WebCrypto SHA-256 — the checksum cannot be computed here."));
}
function bip39Bits(bytes){var s="";for(var i=0;i<bytes.length;i++)s+=("00000000"+bytes[i].toString(2)).slice(-8);return s;}
TOOLS.push(
{id:"bip39",cat:"Security",name:"BIP39 Mnemonic Generator & Validator",desc:"Generate a real BIP39 seed phrase (12 or 24 words) from your browser's secure random generator, or validate a phrase and recover its entropy. Uses the official 2,048-word English list from the BIP-0039 spec, verified against its published test vectors. Safety: a generated phrase IS a wallet seed — anyone who sees it controls the funds. Generate only on a device you trust, never type a real wallet's phrase into any website (use validation offline), and for real money use a hardware wallet.",
 sample:"abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about",
 extras:'<label>Words <select id="b39Len"><option value="128">12 words (128-bit)</option><option value="256">24 words (256-bit)</option></select></label> <span style="font-size:.85rem">Leave the input empty and press Run to generate; paste a phrase to validate it instead.</span>',
 run:function(inp){
  var wordsIn=inp.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if(wordsIn.length&&wordsIn[0]!==""){
    var idxs=[],bad=[];
    wordsIn.forEach(function(wd){var ix=BIP39W.indexOf(wd);if(ix<0)bad.push(wd);idxs.push(ix);});
    if(bad.length)throw new Error("Not BIP39 words: "+bad.join(", ")+" — check spelling (the list uses US spellings, e.g. \"behavior\" is not a BIP39 word, and only the 2,048 official words count).");
    if([12,15,18,21,24].indexOf(wordsIn.length)<0)throw new Error("A BIP39 phrase has 12, 15, 18, 21 or 24 words — this has "+wordsIn.length+".");
    var bits="";idxs.forEach(function(ix){bits+=("00000000000"+ix.toString(2)).slice(-11);});
    var csLen=bits.length/33,entBits=bits.slice(0,bits.length-csLen),csBits=bits.slice(bits.length-csLen);
    var ent=[];for(var i=0;i<entBits.length;i+=8)ent.push(parseInt(entBits.slice(i,i+8),2));
    return bip39Sha256(new Uint8Array(ent)).then(function(h){
      var hb=bip39Bits(h).slice(0,csLen);
      var ok=hb===csBits;
      var hex=ent.map(function(b){return ("0"+b.toString(16)).slice(-2);}).join("");
      return ["Phrase: "+wordsIn.length+" words",ok?"✓ Checksum VALID — this is a well-formed BIP39 mnemonic.":"✗ Checksum INVALID — a word is wrong, misspelt or out of order. No wallet will restore from this phrase as written.","Entropy ("+(ent.length*8)+" bits): "+hex,"","Reminder: validation ran entirely in this tab. Never paste a phrase that holds real funds into any website you do not fully control — including this one; use a hardware wallet or an offline copy for that."].join("\n");
    });
  }
  var entLen=(($("b39Len")&&$("b39Len").value)==="256")?32:16;
  var entB=new Uint8Array(entLen);
  if(!window.crypto||!crypto.getRandomValues)throw new Error("This browser has no secure random generator (crypto.getRandomValues) — refusing to generate a seed phrase from weak randomness.");
  crypto.getRandomValues(entB);
  return bip39Sha256(entB).then(function(h){
    var bits=bip39Bits(entB)+bip39Bits(h).slice(0,entLen*8/32);
    var out=[];
    for(var i=0;i<bits.length;i+=11)out.push(BIP39W[parseInt(bits.slice(i,i+11),2)]);
    return ["Your "+out.length+"-word BIP39 mnemonic (generated locally, never transmitted):","",out.map(function(wd,i){return (i+1)+". "+wd;}).join("   "),"","Entropy: "+Array.prototype.map.call(entB,function(b){return ("0"+b.toString(16)).slice(-2);}).join(""),"Write the phrase on paper, in order, and store it offline. Anyone with these words controls the wallet — this page cannot recover them for you, and neither can anyone else."].join("\n");
  });
 }},
{id:"pdf-split-bookmark",cat:"PDF",name:"Split PDF by Bookmarks",desc:"Split a PDF at its top-level bookmarks (the outline a reader shows in its sidebar) — one PDF per chapter or section, delivered as a ZIP. The document never leaves your device; if it has no bookmarks, the tool says so and points you at split-by-text instead.",
 special:"pdf",pdfMode:"splitbookmark",fileAccept:"application/pdf,.pdf",sample:""},
{id:"pdfa-check",cat:"PDF",name:"PDF/A Readiness Checker (Basic)",desc:"A structural readiness check for PDF/A archiving — version, XMP metadata, encryption, JavaScript, embedded files and a font-embedding heuristic — plus a prep copy with the XMP identification added. Labelled limits: this is not a certified PDF/A conversion; that needs a Ghostscript-class engine, and the tool says exactly what it cannot do.",
 special:"pdf",pdfMode:"pdfacheck",fileAccept:"application/pdf,.pdf",sample:""}
);
TOOLS.push(
{id:"med-global-days",cat:"Medical Coding",name:"Global Period & Multiple-Procedure Calculator",desc:"From a date of surgery and the code's global-days indicator (000 / 010 / 090 / YYY / ZZZ / MMM — read it off your own PFS fee-schedule lookup; the PFS table itself is not bundled here), get the global window, the last bundled day, whether a second date falls inside it and which modifier family that points to — plus the standard multiple-procedure reduction on a list of allowed amounts.",
 sample:"1200\n800\n500",
 extras:'<div class="row"><div><label class="f" for="gpDos">Date of surgery</label><input type="date" id="gpDos" value="2026-12-01"></div><div><label class="f" for="gpInd">Global-days indicator (from the PFS lookup)</label><select id="gpInd"><option value="090">090 — 90-day global</option><option value="010">010 — 10-day global</option><option value="000">000 — 0-day global</option><option value="ZZZ">ZZZ — add-on code</option><option value="YYY">YYY — payer-priced</option><option value="MMM">MMM — maternity</option></select></div><div><label class="f" for="gpSecond">Second date to test (optional)</label><input type="date" id="gpSecond" value="2026-12-20"></div></div><label class="f" for="toolInput">Allowed amounts for the multiple-procedure reduction — one per line (optional)</label>',
 run:function(inp){
  function pd(v){var p=(v||"").split("-");if(p.length!==3)return null;var d=new Date(Date.UTC(+p[0],+p[1]-1,+p[2]));return isNaN(d.getTime())?null:d;}
  function fd(d){return d.toISOString().slice(0,10);}
  function add(d,n){return new Date(d.getTime()+n*86400000);}
  var dos=pd($("gpDos")&&$("gpDos").value);if(!dos)throw new Error("Enter the date of surgery.");
  var ind=($("gpInd")&&$("gpInd").value)||"090";
  var out=["Global period — indicator "+ind+" · date of surgery "+fd(dos),""];
  var days=null,start=dos;
  if(ind==="000"){days=0;out.push("000: the global period is the day of the procedure only. There is no pre-operative or post-operative window — related care on other days is separately reportable.");}
  else if(ind==="010"){days=10;out.push("010: the day of the procedure plus the following 10 days (11 days total). No pre-operative day is included.");}
  else if(ind==="090"){days=90;start=add(dos,-1);out.push("090: the day before the procedure, the day of it, and the following 90 days (92 days total). The window opens "+fd(start)+".");}
  else if(ind==="ZZZ"){out.push("ZZZ: an add-on code — it has no global period of its own and follows the global period of the primary procedure it is billed with. Run this tool again with the primary code's indicator for the dates.");}
  else if(ind==="YYY"){out.push("YYY: the global period is set by the payer that priced the code — there is no standard window to compute. Check the payer's policy or fee-schedule notes for this code.");}
  else if(ind==="MMM"){out.push("MMM: a maternity code — the global package is the maternity package itself (typically the antepartum, delivery and postpartum care for the pregnancy), not a fixed number of days, so no end date is computed here.");}
  if(days!==null){
    var end=add(dos,days);
    out.push("Last day of the global period: "+fd(end)+" (date of surgery + "+days+" days).","Related post-operative care inside "+fd(start)+" – "+fd(end)+" is bundled into the surgical payment; unrelated care needs the modifier that proves it is unrelated.");
    var second=pd($("gpSecond")&&$("gpSecond").value);
    if(second){
      var inside=second>=start&&second<=end;
      out.push("","Second date "+fd(second)+": "+(inside?"INSIDE the global window.":"OUTSIDE the global window — no global-period modifier is needed for that reason."));
      if(inside)out.push("If that date carries a service, the modifier family it usually points to:","  · 24 — an unrelated E/M service in the post-op period","  · 25 — a significant, separately identifiable E/M on the day of a procedure","  · 57 — an E/M that resulted in the decision for a major (090) surgery","  · 58 — a staged or planned related procedure in the post-op period","  · 78 — an unplanned return to the operating room for a related procedure","  · 79 — an unrelated procedure in the post-op period","Which one applies is a documentation question, not a date question — the note has to prove it.");
    }
  }
  var amounts=(inp||"").split(/[\n,]+/).map(function(x){return parseFloat(x.replace(/[^0-9.]/g,""));}).filter(function(x){return x>0;});
  if(amounts.length){
    var sorted=amounts.slice().sort(function(a,b){return b-a;});
    var tot=0,full=0;
    out.push("","Multiple-procedure reduction (standard MPFS pattern: highest-valued procedure at 100%, second at 50%, third and each after at 25%):");
    sorted.forEach(function(a,i){var f=i===0?1:(i===1?0.5:0.25);tot+=a*f;full+=a;out.push("  Procedure "+(i+1)+": "+a.toFixed(2)+" × "+(f*100)+"% = "+(a*f).toFixed(2));});
    out.push("  Reduced total: "+tot.toFixed(2)+"  ·  Unreduced total: "+full.toFixed(2)+"  ·  Reduction: "+(full-tot).toFixed(2));
    out.push("Bilateral surgery is a different rule (150% of the single-procedure amount where the bilateral indicator allows it), and commercial payers vary the percentages — this is the standard Medicare pattern, shown for planning, not a payment promise.");
  }
  out.push("","The indicator is the coder's input from their own PFS / fee-schedule lookup — it is not looked up here, because the PFS relative-value files are not bundled in this hub.",MED_DISCLAIMER);
  return out.join("\n");
 }},
{id:"med-productivity",cat:"Medical Coding",name:"Coder Productivity Tracker",desc:"A per-chart timer and session counters for a coding day: time each chart, log it with your self-check result, and watch charts/hour, average minutes per chart and self-check accuracy build up. Counts and timers only — never a patient name, MRN or note — and the session lives in this tab only; closing it clears everything.",
 noInput:true,widget:"medprod",
 extras:'<div class="w-display" id="mpDisp">00:00.00<small>no chart running — press Start chart</small></div><div class="w-row"><button type="button" class="act" id="mpMain">Start chart</button><button type="button" class="act2" id="mpLog">Log chart</button><button type="button" class="act2" id="mpReset">Reset session</button></div><div class="row" style="margin-top:10px"><div><label class="f" for="mpCheck">Self-check on this chart</label><select id="mpCheck"><option value="ok">Passed my self-check</option><option value="err">I found an error</option></select></div></div><p id="mpStats" style="margin-top:10px"></p><p class="mono" id="mpLogList" style="margin-top:6px"></p>',
 run:function(){
  var d=WIDGET.data.mp;
  if(!d||!d.charts.length)return "No charts logged yet. Start the timer when you open a chart, pause it if you are interrupted, and press Log chart when you finish — the session counters above do the rest. Counts and timers only: never type a patient name, MRN or any note text into this hub.";
  var n=d.charts.length,ok=0,tot=0;d.charts.forEach(function(c){tot+=c.secs;if(c.ok)ok++;});
  var hrs=d.first?(Date.now()-d.first)/3600000:0;
  return ["Session so far:","Charts logged: "+n,"Charts/hour: "+(hrs>0?(n/hrs).toFixed(1):"—"),"Average per chart: "+(tot/n/60).toFixed(1)+" min","Self-check accuracy: "+(ok/n*100).toFixed(0)+"% ("+ok+" of "+n+" passed)","","Session only — nothing is stored, and closing this tab clears it. Counts and timers only: no patient information belongs in this tool."].join("\n");
 }},
{id:"final-grade",cat:"Utilities",name:"Final Grade Calculator",desc:"What do you need on the final? Enter your current grade, how much of the course weight is already decided, and the grade you want — get the exact score the remaining work has to average, whether it is still reachable, and a table of outcomes for every final score.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="fgCur">Current grade (%)</label><input type="number" id="fgCur" value="88" min="0" max="100" step="0.1"></div><div><label class="f" for="fgDone">Course weight already decided (%)</label><input type="number" id="fgDone" value="70" min="0" max="100" step="0.1"></div><div><label class="f" for="fgTarget">Target grade (%)</label><input type="number" id="fgTarget" value="90" min="0" max="100" step="0.1"></div></div>',
 noInput:true,
 run:function(){
  var cur=parseFloat($("fgCur").value),done=parseFloat($("fgDone").value),target=parseFloat($("fgTarget").value);
  if(!(cur>=0&&cur<=100)||!(done>0&&done<100)||!(target>=0&&target<=100))throw new Error("Enter a current grade and target between 0 and 100, and a decided weight between 1 and 99.");
  var w=done/100,need=(target-cur*w)/(1-w);
  var out=[];
  if(need<=0)out.push("Target already secured: even a 0 on the remaining work leaves you at "+(cur*w).toFixed(1)+"%, above your "+target+"% target.");
  else if(need>100)out.push("Not reachable: you would need "+need.toFixed(1)+"% on the remaining work. A perfect score lands you at "+(cur*w+100*(1-w)).toFixed(1)+"% — aim there, or renegotiate the target.");
  else out.push("You need to average "+need.toFixed(1)+"% on the remaining "+(100-done)+"% of the course to finish at "+target+"%.");
  out.push("","If the remaining work scores…  →  you finish at…");
  for(var f=0;f<=100;f+=10)out.push("  "+f+"%  →  "+(cur*w+f*(1-w)).toFixed(1)+"%");
  out.push("","Weighted-average maths: final grade = current × decided weight + remaining score × remaining weight. If your course weights the final exam differently from the other remaining work, run it once per piece.");
  return out.join("\n");
 }},
{id:"voltage-drop",cat:"Utilities",name:"Voltage Drop Calculator",desc:"Voltage lost in a cable run — the check that decides whether the cable size is big enough. Enter the supply voltage, load current, one-way run length, cable size and material; get the drop in volts and percent for single-phase, three-phase or DC, against the usual 3% / 5% design limits.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="vdVolt">Supply voltage (V)</label><input type="number" id="vdVolt" value="230" min="1" step="any"></div><div><label class="f" for="vdAmp">Load current (A)</label><input type="number" id="vdAmp" value="16" min="0" step="any"></div><div><label class="f" for="vdLen">One-way run length (m)</label><input type="number" id="vdLen" value="30" min="0" step="any"></div></div><div class="row"><div><label class="f" for="vdSize">Cable size (mm²)</label><select id="vdSize"><option value="1.5">1.5</option><option value="2.5" selected>2.5</option><option value="4">4</option><option value="6">6</option><option value="10">10</option><option value="16">16</option><option value="25">25</option><option value="35">35</option><option value="50">50</option></select></div><div><label class="f" for="vdMat">Conductor</label><select id="vdMat"><option value="cu">Copper</option><option value="al">Aluminium</option></select></div><div><label class="f" for="vdSys">System</label><select id="vdSys"><option value="1ph">Single-phase AC / DC (out and back)</option><option value="3ph">Three-phase AC (balanced)</option></select></div></div>',
 noInput:true,
 run:function(){
  var V=parseFloat($("vdVolt").value),I=parseFloat($("vdAmp").value),L=parseFloat($("vdLen").value);
  var A=parseFloat($("vdSize").value),rho=($("vdMat").value==="al")?0.0282:0.0175,sys=$("vdSys").value;
  if(!(V>0)||!(I>0)||!(L>0))throw new Error("Voltage, current and length must all be positive numbers.");
  var vd=(sys==="3ph"?Math.sqrt(3):2)*L*I*rho/A;
  var pct=vd/V*100;
  var sizes=[1.5,2.5,4,6,10,16,25,35,50];
  var out=["Voltage drop: "+vd.toFixed(2)+" V ("+pct.toFixed(2)+"% of "+V+" V) — the load sees about "+(V-vd).toFixed(1)+" V.",
   "",pct<=3?"Within the usual 3% design limit (lighting circuits) and the 5% limit for other uses.":(pct<=5?"Over the 3% lighting-circuit limit but within the 5% limit commonly used for other circuits — fine for sockets and motors, tight for lighting.":"Over both the usual 3% and 5% design limits — go up a cable size or shorten the run.")];
  var ni=sizes.indexOf(A);
  if(ni>=0&&ni<sizes.length-1){var vd2=(sys==="3ph"?Math.sqrt(3):2)*L*I*rho/sizes[ni+1];out.push("One size up ("+sizes[ni+1]+" mm²) would drop "+vd2.toFixed(2)+" V ("+(vd2/V*100).toFixed(2)+"%).");}
  out.push("","Resistive calculation with ρ = "+rho+" Ω·mm²/m ("+($("vdMat").value==="al"?"aluminium":"copper")+" at working temperature). Long runs and large cables also have reactance, which this ignores — for big three-phase feeders use the cable maker's tables. The 3% / 5% figures are the widely used IEC design guidance, not a quote from your local code.");
  return out.join("\n");
 }},
{id:"awg-converter",cat:"Utilities",name:"AWG Wire Gauge Converter",desc:"Convert American Wire Gauge sizes to the numbers the rest of the world uses: diameter in mm and inches, cross-section in mm², and DC resistance per kilometre for copper and aluminium. One size per line — 12, 4/0, 000 and -3 all work.",
 sample:"12",
 run:function(inp){
  var toks=(inp||"").split(/[\n,]+/).map(function(x){return x.trim().toUpperCase();}).filter(Boolean);
  if(!toks.length)throw new Error("Enter at least one AWG size, e.g. 12 or 4/0.");
  var metric=[1.5,2.5,4,6,10,16,25,35,50,70,95,120,150,185,240];
  var out=["AWG → diameter · area · DC resistance at 20 °C",""];
  toks.forEach(function(t){
    var n;
    var mm=t.match(/^(\d)\/0$/);var zeros=t.match(/^0{2,4}$/);
    if(mm)n=-(parseInt(mm[1],10)-1);
    else if(zeros)n=-(t.length-1);
    else if(/^-?\d+$/.test(t))n=parseInt(t,10);
    else{out.push(t+" — not an AWG size I recognise (try 12, 0, 00, 1/0 or 4/0).");return;}
    if(n<-3||n>40){out.push(t+" — outside the AWG range (4/0 to 40).");return;}
    var din=0.005*Math.pow(92,(36-n)/39),dmm=din*25.4,area=Math.PI/4*dmm*dmm;
    var rcu=0.01724*1000/area,ral=0.02826*1000/area;
    var near=metric.reduce(function(b,x){return Math.abs(x-area)<Math.abs(b-area)?x:b;},metric[0]);
    var label=n<0?((-n+1)+"/0"):String(n);
    out.push("AWG "+label+": diameter "+dmm.toFixed(2)+" mm ("+din.toFixed(4)+" in) · area "+area.toFixed(2)+" mm² · copper "+rcu.toFixed(2)+" Ω/km · aluminium "+ral.toFixed(2)+" Ω/km · nearest metric size "+near+" mm²");
  });
  out.push("","Resistance is the plain DC figure for solid conductor at 20 °C; stranding, temperature and AC skin effect raise the working value. Ampacity is deliberately not printed: it depends on the insulation rating, bundling and your electrical code — read it from the code table for your installation, not from a converter.");
  return out.join("\n");
 }}
);
TOOLS.push(
{id:"sql-insert-convert",cat:"Data & Formats",name:"SQL INSERT → JSON / CSV",desc:"Turn INSERT INTO … VALUES … statements into clean JSON or CSV — moving seed data and fixtures between systems without a database round-trip.",
 sample:"INSERT INTO users (id, name, active, score) VALUES (1, 'Asha', TRUE, 98.5), (2, 'Ravi', FALSE, NULL);",
 extras:'<label class="f" for="siFmt">Output</label><select id="siFmt"><option value="json">JSON</option><option value="csv">CSV</option><option value="both">JSON + CSV</option></select>',
 run:function(inp){
  var vm=inp.search(/\bVALUES\b/i);if(vm<0)throw new Error("No VALUES clause found — paste an INSERT INTO … VALUES … statement.");
  var head=inp.slice(0,vm),rest=inp.slice(vm+6);
  var cols=[];var cm=head.match(/\(([^)]*)\)\s*$/);
  if(cm)cols=cm[1].split(",").map(function(c){return c.trim().replace(/^["`\[]|["`\]]$/g,"");}).filter(Boolean);
  function groups(s){var out=[],depth=0,start=-1,inS=false;for(var i=0;i<s.length;i++){var ch=s[i];
    if(inS){if(ch==="'"){if(s[i+1]==="'")i++;else inS=false;}continue;}
    if(ch==="'"){inS=true;continue;}
    if(ch==="("){if(depth===0)start=i;depth++;}
    else if(ch===")"){depth--;if(depth===0&&start>=0){out.push(s.slice(start+1,i));start=-1;}}
   }return out;}
  function splitVals(g){var parts=[],depth=0,cur="",inS=false;for(var i=0;i<g.length;i++){var ch=g[i];
    if(inS){cur+=ch;if(ch==="'"){if(g[i+1]==="'"){cur+="'";i++;}else inS=false;}continue;}
    if(ch==="'"){inS=true;cur+=ch;continue;}
    if(ch==="(")depth++;if(ch===")")depth--;
    if(ch===","&&depth===0){parts.push(cur);cur="";continue;}
    cur+=ch;}
   if(cur.trim()!=="")parts.push(cur);return parts;}
  function val(v){v=v.trim();if(/^NULL$/i.test(v))return null;if(/^TRUE$/i.test(v))return true;if(/^FALSE$/i.test(v))return false;
   if(v.length>=2&&v[0]==="'"&&v[v.length-1]==="'")return v.slice(1,-1).replace(/''/g,"'");
   if(/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(v))return Number(v);return v;}
  var rows=groups(rest).map(function(g){return splitVals(g).map(val);});
  if(!rows.length)throw new Error("No value rows found after VALUES.");
  if(!cols.length)cols=rows[0].map(function(_,i){return "col"+(i+1);});
  var objs=rows.map(function(r){var o={};cols.forEach(function(c,i){o[c]=i<r.length?r[i]:null;});return o;});
  var fmt=($("siFmt")&&$("siFmt").value)||"json";var out=[];
  if(fmt==="json"||fmt==="both")out.push(JSON.stringify(objs,null,2));
  if(fmt==="csv"||fmt==="both"){if(out.length)out.push("","— CSV —","");out.push(cols.map(csvEscape).join(","));objs.forEach(function(o){out.push(cols.map(function(c){return csvEscape(o[c]===null?"":o[c]);}).join(","));});}
  out.push("","-- "+rows.length+" row(s) × "+cols.length+" column(s). SQL '' string escaping is resolved; anything that is not NULL / TRUE / FALSE / a number / a 'quoted string' passes through as text.");
  return out.join("\n");
 }},
{id:"jsonl-convert",cat:"Data & Formats",name:"JSON Lines ⇄ JSON Array",desc:"Convert between JSON Lines (one JSON value per line — the log, streaming and LLM-dataset format) and a single JSON array.",
 sample:'{"id":1,"event":"login"}\n{"id":2,"event":"purchase"}\n{"id":3,"event":"logout"}',
 extras:'<label class="f" for="jlMode">Direction</label><select id="jlMode"><option value="toArray">JSON Lines → JSON array</option><option value="toLines">JSON array → JSON Lines</option></select>',
 run:function(inp){
  var mode=($("jlMode")&&$("jlMode").value)||"toArray";
  if(mode==="toLines"){var data=JSON.parse(inp);var arr=Array.isArray(data)?data:[data];return arr.map(function(x){return JSON.stringify(x);}).join("\n")+"\n\n-- "+arr.length+" line(s).";}
  var vals=[],lines=inp.split("\n");for(var i=0;i<lines.length;i++){var l=lines[i].trim();if(!l)continue;try{vals.push(JSON.parse(l));}catch(e){throw new Error("Line "+(i+1)+" is not valid JSON: "+e.message);}}
  if(!vals.length)throw new Error("No JSON Lines found — one JSON value per line.");
  return JSON.stringify(vals,null,2)+"\n\n-- "+vals.length+" value(s) collected into an array.";
 }},
{id:"toml-json",cat:"Data & Formats",name:"TOML → JSON (Basic)",desc:"Convert everyday TOML config — tables, key = value pairs, strings, numbers, booleans, dates and arrays — to JSON: the subset most config files actually use. Multiline strings and inline tables are outside it, and the tool says so when it meets them.",
 sample:'title = "Nightly ETL"\n\n[server]\nhost = "localhost"\nport = 8080\nenabled = true\ntags = ["api", "etl"]',
 run:function(inp){
  if(/"""/.test(inp)||/'''/.test(inp))throw new Error("Multiline strings are outside this basic converter — flatten them to one line first.");
  var root={},cur=root;
  function setPath(obj,path,val){var o=obj;for(var i=0;i<path.length-1;i++){if(typeof o[path[i]]!=="object"||o[path[i]]===null)o[path[i]]={};o=o[path[i]];}o[path[path.length-1]]=val;}
  function getPath(path){var o=root;path.forEach(function(k){if(typeof o[k]!=="object"||o[k]===null||Array.isArray(o[k]))o[k]={};o=o[k];});return o;}
  function parseVal(v){v=v.trim();
   if(v[0]==='"'){try{return JSON.parse(v);}catch(e){throw new Error("Bad string value: "+v);}}
   if(v[0]==="'")return v.slice(1,-1);
   if(v[0]==="["){try{return JSON.parse(v.replace(/'/g,'"'));}catch(e){throw new Error("Bad array value: "+v);}}
   if(v==="true")return true;if(v==="false")return false;
   if(/^-?\d[\d_]*$/.test(v))return parseInt(v.replace(/_/g,""),10);
   if(/^-?\d[\d_]*\.\d+([eE][+-]?\d+)?$/.test(v)||/^-?\d[eE][+-]?\d+$/.test(v))return parseFloat(v.replace(/_/g,""));
   return v;}
  var lines=inp.split("\n"),pending="";
  lines.forEach(function(raw,ix){
   var line=raw.trim();
   if(pending){pending+=" "+line;if(line.indexOf("]")>=0){line=pending;pending="";}else return;}
   if(!line||line[0]==="#")return;
   var am=line.match(/^\[\[(.+)\]\]$/),tm=line.match(/^\[(.+)\]$/);
   if(am){var ap=am[1].split(".").map(function(x){return x.trim().replace(/^"|"$/g,"");});var parent=getPath(ap.slice(0,-1));var key=ap[ap.length-1];if(!Array.isArray(parent[key]))parent[key]=[];var obj={};parent[key].push(obj);cur=obj;return;}
   if(tm){cur=getPath(tm[1].split(".").map(function(x){return x.trim().replace(/^"|"$/g,"");}));return;}
   var eq=line.indexOf("=");if(eq<0)throw new Error("Line "+(ix+1)+" is not key = value: "+line);
   var kpath=line.slice(0,eq).trim().split(".").map(function(x){return x.trim().replace(/^"|"$/g,"");});
   var vraw=line.slice(eq+1).trim();
   if(vraw[0]==="["&&vraw.indexOf("]")<0){pending=line;return;}
   var hashIdx=-1,inD=false,inS=false;for(var ci=0;ci<vraw.length;ci++){var cc=vraw[ci];if(cc==='"'&&vraw[ci-1]!=="\\")inD=!inD;else if(cc==="'")inS=!inS;else if(cc==="#"&&!inD&&!inS){hashIdx=ci;break;}}
   if(hashIdx>=0)vraw=vraw.slice(0,hashIdx).trim();
   setPath(cur,kpath,parseVal(vraw));
  });
  if(pending)throw new Error("An array value never closed: "+pending);
  return JSON.stringify(root,null,2)+"\n\n-- Basic TOML only: tables, [[array tables]], dotted keys, strings, numbers, booleans, dates (kept as text) and arrays. Inline tables { } and multiline strings are not converted.";
 }},
{id:"env-json",cat:"Developer",name:".env → JSON",desc:"Parse a .env file into JSON — keys, values, quotes, comments and duplicate keys handled — for moving config into another tool or checking what a file really sets.",
 sample:"# Nightly pipeline\nAPP_ENV=production\nRETRIES=3\nDEBUG=false\nGREETING=\"hello world\"",
 extras:'<label class="check"><input type="checkbox" id="envTyped"> Convert numbers and true/false to typed JSON values</label>',
 run:function(inp){
  var out={},dups=[],typed=$("envTyped")&&$("envTyped").checked;
  inp.split("\n").forEach(function(raw,ix){
   var line=raw.trim();if(!line||line[0]==="#")return;
   line=line.replace(/^export\s+/,"");
   var eq=line.indexOf("=");if(eq<0)throw new Error("Line "+(ix+1)+" has no KEY=value: "+line);
   var key=line.slice(0,eq).trim();var v=line.slice(eq+1).trim();
   if(v.length>=2&&v[0]==='"'&&v[v.length-1]==='"')v=v.slice(1,-1).replace(/\\n/g,"\n").replace(/\\"/g,'"');
   else if(v.length>=2&&v[0]==="'"&&v[v.length-1]==="'")v=v.slice(1,-1);
   else{var h=v.indexOf(" #");if(h>=0)v=v.slice(0,h).trim();}
   if(Object.prototype.hasOwnProperty.call(out,key))dups.push(key);
   if(typed){if(v==="true")v=true;else if(v==="false")v=false;else if(/^-?\d+(\.\d+)?$/.test(v))v=Number(v);}
   out[key]=v;
  });
  var keys=Object.keys(out);if(!keys.length)throw new Error("No KEY=value lines found.");
  return JSON.stringify(out,null,2)+"\n\n-- "+keys.length+" variable(s)"+(dups.length?"; duplicate keys (last value wins): "+dups.join(", "):"")+".\n.env files often hold secrets — this ran locally, but do not paste real production secrets into any tool you do not control.";
 }},
{id:"cover-letter",cat:"Business & Finance",name:"Cover Letter Generator",desc:"A clean, specific cover letter from your details and your strongest achievement lines — built around the evidence, not generic filler paragraphs.",
 sample:"Cut warehouse cost 18% by re-modelling the incremental load\nBuilt the data-quality checks the whole team now runs\nMentored two junior engineers into their first pipelines",
 extras:'<div class="row"><div><label class="f" for="clName">Your name</label><input type="text" id="clName" value="Your Name"></div><div><label class="f" for="clRole">Role you are applying for</label><input type="text" id="clRole" value="Senior Data Engineer"></div><div><label class="f" for="clCompany">Company</label><input type="text" id="clCompany" value="Acme Analytics"></div></div><div class="row"><div><label class="f" for="clManager">Hiring manager (blank = Hiring Manager)</label><input type="text" id="clManager" value=""></div><div><label class="f" for="clYears">Years of experience</label><input type="text" id="clYears" value="5"></div><div><label class="f" for="clSkill">Headline skill</label><input type="text" id="clSkill" value="Snowflake and dbt"></div></div><label class="f" for="toolInput">Your strongest achievements — one per line</label>',
 run:function(inp){
  function gv(id,d){var v=($(id)&&$(id).value||"").trim();return v||d;}
  var role=gv("clRole",""),company=gv("clCompany","");if(!role||!company)throw new Error("Enter the role and the company above.");
  var ach=inp.split("\n").map(function(x){return x.trim();}).filter(Boolean);
  if(!ach.length)throw new Error("Add at least one achievement line — specifics are what make a cover letter work.");
  var out=[gv("clName","Your Name"),new Date().toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"}),"","Dear "+gv("clManager","Hiring Manager")+",",
  "","I am applying for the "+role+" role at "+company+". I have "+gv("clYears","several")+" years of experience, centred on "+gv("clSkill","my field")+", and the work I am proudest of is specific:",
  "",ach.map(function(a){return "• "+a;}).join("\n"),
  "","I would welcome the chance to talk about how that experience maps to what your team is building. Thank you for your time and consideration.",
  "","Sincerely,",gv("clName","Your Name")];
  return out.join("\n");
 }},
{id:"privacy-policy-gen",cat:"Business & Finance",name:"Privacy Policy Generator",desc:"A plain-language privacy policy draft built from the data you actually collect and why — a starting template to review and complete, not legal advice.",
 sample:"Email address — account sign-in and receipts\nOrder history — fulfilling purchases and support\nDevice identifiers — fraud prevention",
 extras:'<div class="row"><div><label class="f" for="ppService">Service / app name</label><input type="text" id="ppService" value="My Service"></div><div><label class="f" for="ppCompany">Company / operator</label><input type="text" id="ppCompany" value="My Company"></div><div><label class="f" for="ppEmail">Privacy contact email</label><input type="text" id="ppEmail" value="privacy@example.com"></div></div><div class="row"><div><label class="f" for="ppDate">Effective date</label><input type="date" id="ppDate" value="2026-12-09"></div></div><label class="f" for="toolInput">Data you collect — one per line, as: data — purpose</label>',
 run:function(inp){
  function gv(id,d){var v=($(id)&&$(id).value||"").trim();return v||d;}
  var rows=inp.split("\n").map(function(x){return x.trim();}).filter(Boolean);
  if(!rows.length)throw new Error("List the data you collect, one per line: data — purpose.");
  var items=rows.map(function(r){var p=r.split(/\s+[—–-]\s+|\s*\|\s*/);return {d:p[0].trim(),why:(p.slice(1).join(" — ")||"providing the service").trim()};});
  var out=["PRIVACY POLICY — "+gv("ppService","My Service"),"Operated by "+gv("ppCompany","My Company")+" · Effective "+gv("ppDate","—"),"",
  "1. What we collect, and why","",items.map(function(it,i){return (i+1)+". "+it.d+" — "+it.why+".";}).join("\n"),"",
  "2. How we use it","We use the data above only for the purposes listed next to it. We do not sell personal data. [Edit this section if you share data with processors — analytics, payments, hosting — and name them here.]","",
  "3. How long we keep it","We keep personal data only as long as the purpose requires, then delete or anonymise it. [State your actual retention periods here.]","",
  "4. Your choices","You can ask us what data we hold about you, and ask for a copy, a correction, or deletion, by writing to "+gv("ppEmail","privacy@example.com")+". We reply within 30 days.","",
  "5. Changes","If this policy changes materially, we will update the effective date above and announce the change in the service.","",
  "— Template generated locally. It is a drafting starting point, not legal advice: have it reviewed against the privacy law that applies to your users (for example India's DPDP Act or the GDPR) before you publish it."];
  return out.join("\n");
 }},
{id:"terms-gen",cat:"Business & Finance",name:"Terms of Service Generator",desc:"A plain terms-of-service draft for a small service — acceptable use, accounts, intellectual property, liability and changes — as a template to have reviewed, not legal advice.",
 sample:"Scraping the service or probing it for vulnerabilities\nReselling access without written permission\nUploading content you do not have the rights to",
 extras:'<div class="row"><div><label class="f" for="tosService">Service name</label><input type="text" id="tosService" value="My Service"></div><div><label class="f" for="tosCompany">Company / operator</label><input type="text" id="tosCompany" value="My Company"></div><div><label class="f" for="tosJurisdiction">Governing law (place)</label><input type="text" id="tosJurisdiction" value="India"></div></div><div class="row"><div><label class="f" for="tosEmail">Contact email</label><input type="text" id="tosEmail" value="support@example.com"></div></div><label class="f" for="toolInput">Prohibited uses — one per line (blank lines fine; a standard set is used if you add none)</label>',
 run:function(inp){
  function gv(id,d){var v=($(id)&&$(id).value||"").trim();return v||d;}
  var bad=inp.split("\n").map(function(x){return x.trim();}).filter(Boolean);
  if(!bad.length)bad=["Breaking the law or infringing anyone's rights","Interfering with the service or other users' access","Uploading malware or content you do not have the rights to"];
  var out=["TERMS OF SERVICE — "+gv("tosService","My Service"),"Operated by "+gv("tosCompany","My Company"),"",
  "1. The service","By using "+gv("tosService","the service")+" you agree to these terms. If you do not agree, do not use it. [Describe what the service does, who may use it, and any age or account requirements here.]","",
  "2. Acceptable use","You must not:",bad.map(function(b){return "• "+b;}).join("\n"),"",
  "3. Your content","You keep ownership of content you submit. You grant us the licence needed to store, process and display it to provide the service — nothing more. [Adjust if your service publishes or shares user content.]","",
  "4. Availability and liability","The service is provided as-is. We work to keep it available and correct, but we do not warrant that it will be uninterrupted or error-free, and our liability is limited to the maximum extent the law allows. [Have this clause reviewed — liability wording is jurisdiction-specific.]","",
  "5. Changes and contact","We may update these terms; material changes will be announced in the service with a new effective date. These terms are governed by the law of "+gv("tosJurisdiction","India")+". Questions: "+gv("tosEmail","support@example.com")+".","",
  "— Template generated locally; a drafting starting point, not legal advice."];
  return out.join("\n");
 }},
{id:"nda-gen",cat:"Business & Finance",name:"NDA Template Generator",desc:"A mutual non-disclosure agreement draft from the parties, purpose, term and the categories of information it covers — a template to have reviewed before anyone signs, not legal advice.",
 sample:"Product roadmap and unreleased features\nSource code and system architecture\nCustomer lists and pricing",
 extras:'<div class="row"><div><label class="f" for="ndaA">Party A</label><input type="text" id="ndaA" value="Company A Pvt Ltd"></div><div><label class="f" for="ndaB">Party B</label><input type="text" id="ndaB" value="Company B LLP"></div><div><label class="f" for="ndaPurpose">Purpose of the discussions</label><input type="text" id="ndaPurpose" value="evaluating a potential partnership"></div></div><div class="row"><div><label class="f" for="ndaYears">Confidentiality term (years)</label><input type="number" id="ndaYears" value="3" min="1" max="10"></div><div><label class="f" for="ndaJur">Governing law (place)</label><input type="text" id="ndaJur" value="India"></div></div><label class="f" for="toolInput">Categories of confidential information — one per line</label>',
 run:function(inp){
  function gv(id,d){var v=($(id)&&$(id).value||"").trim();return v||d;}
  var cats=inp.split("\n").map(function(x){return x.trim();}).filter(Boolean);
  if(!cats.length)throw new Error("List at least one category of confidential information.");
  var out=["MUTUAL NON-DISCLOSURE AGREEMENT","",
  "Between: "+gv("ndaA","Party A")+" and "+gv("ndaB","Party B")+" (each a \"Party\"), for the purpose of "+gv("ndaPurpose","their discussions")+".","",
  "1. Confidential Information means non-public information disclosed by either Party in connection with that purpose, including:",cats.map(function(c){return "• "+c;}).join("\n"),"",
  "2. Each Party will: use the other's Confidential Information only for the purpose above; protect it with at least the care it uses for its own confidential information; and share it only with representatives who need to know it and are bound by obligations at least as strict.","",
  "3. Exclusions: information that is or becomes public without fault, was already known, is received lawfully from a third party, is developed independently, or must be disclosed by law (with prompt notice to the other Party where lawful).","",
  "4. Term: disclosures are covered for "+gv("ndaYears","3")+" years from the date of disclosure. On request, each Party will return or destroy the other's Confidential Information.","",
  "5. This agreement is governed by the law of "+gv("ndaJur","India")+". It creates no obligation to proceed with any transaction and transfers no intellectual-property rights.","",
  "Signed: ______________________ ("+gv("ndaA","Party A")+")      Date: __________","","Signed: ______________________ ("+gv("ndaB","Party B")+")      Date: __________","",
  "— Template generated locally; a drafting starting point, not legal advice. Have it reviewed before signing."];
  return out.join("\n");
 }},
{id:"retirement-plan",cat:"Business & Finance",name:"Retirement Planner",desc:"Will the savings reach? Projects your corpus at retirement against the corpus your spending needs — with inflation running on both sides — and the extra monthly investment that closes any gap. A planning model with stated assumptions, not financial advice.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="rpAge">Current age</label><input type="number" id="rpAge" value="30" min="16" max="90"></div><div><label class="f" for="rpRetire">Retirement age</label><input type="number" id="rpRetire" value="60" min="30" max="90"></div><div><label class="f" for="rpLife">Plan until age</label><input type="number" id="rpLife" value="85" min="40" max="110"></div></div><div class="row"><div><label class="f" for="rpExpense">Monthly spending today (₹)</label><input type="number" id="rpExpense" value="50000" min="0"></div><div><label class="f" for="rpSavings">Savings already invested (₹)</label><input type="number" id="rpSavings" value="1000000" min="0"></div><div><label class="f" for="rpMonthly">Monthly investment now (₹)</label><input type="number" id="rpMonthly" value="25000" min="0"></div></div><div class="row"><div><label class="f" for="rpInfl">Inflation (% / yr)</label><input type="number" id="rpInfl" value="6" step="0.1"></div><div><label class="f" for="rpPre">Return before retirement (% / yr)</label><input type="number" id="rpPre" value="12" step="0.1"></div><div><label class="f" for="rpPost">Return in retirement (% / yr)</label><input type="number" id="rpPost" value="8" step="0.1"></div></div>',
 noInput:true,
 run:function(){
  function gv(id){return parseFloat(($(id)&&$(id).value)||"0")||0;}
  var age=gv("rpAge"),ret=gv("rpRetire"),life=gv("rpLife"),exp=gv("rpExpense"),sav=gv("rpSavings"),mon=gv("rpMonthly");
  var infl=gv("rpInfl")/100,pre=gv("rpPre")/100,post=gv("rpPost")/100;
  if(!(ret>age)||!(life>ret))throw new Error("Ages must run in order: current < retirement < plan-until.");
  if(!(exp>0))throw new Error("Enter your monthly spending today.");
  var ytr=ret-age,yin=life-ret;
  function money(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
  var expAtRet=exp*Math.pow(1+infl,ytr),annualAtRet=expAtRet*12;
  var q=(1+infl)/(1+post);
  var corpus=Math.abs(post-infl)<0.0001?annualAtRet*yin/(1+post):annualAtRet*(1-Math.pow(q,yin))/(post-infl);
  var im=pre/12,months=ytr*12;
  var projSav=sav*Math.pow(1+pre,ytr);
  var projMon=im>0?mon*((Math.pow(1+im,months)-1)/im):mon*months;
  var projected=projSav+projMon,gap=corpus-projected;
  var out=["Retirement plan — retire at "+ret+" ("+ytr+" years away), spending funded to age "+life+" ("+yin+" years).","",
  "Monthly spending at retirement: "+money(expAtRet)+" (today's "+money(exp)+" inflated at "+(infl*100).toFixed(1)+"% a year)",
  "Corpus needed at retirement:    "+money(corpus),
  "Projected corpus:               "+money(projected)+"  (savings grow to "+money(projSav)+"; monthly investments add "+money(projMon)+")",""];
  if(gap>0){var add=im>0?gap*im/(Math.pow(1+im,months)-1):gap/months;out.push("Gap: "+money(gap)+" — investing an extra "+money(add)+" a month (on top of the "+money(mon)+" already planned) closes it at these assumptions.");}
  else out.push("On track: the projection exceeds the needed corpus by "+money(-gap)+" at these assumptions — a cushion, not a guarantee.");
  out.push("","Assumptions: returns are smooth annual rates ("+(pre*100).toFixed(1)+"% before, "+(post*100).toFixed(1)+"% after retirement), spending grows with inflation every year of retirement, contributions land at each month-end, and there is no tax, no pension income and no one-off goal in the model. Real returns arrive in lumps — re-run this yearly with the real balances. Planning model, not financial advice.");
  return out.join("\n");
 }},
{id:"dca-calc",cat:"Business & Finance",name:"DCA Calculator (Dollar-Cost Averaging)",desc:"Model a fixed-amount investing habit: the same amount buys every month while the price moves by a steady monthly rate — see the units gathered, your average cost, and what lump-sum timing luck would have changed. A scenario model, not a prediction.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="dcaAmt">Amount per purchase</label><input type="number" id="dcaAmt" value="10000" min="1"></div><div><label class="f" for="dcaMonths">Purchases (months)</label><input type="number" id="dcaMonths" value="24" min="1" max="600"></div><div><label class="f" for="dcaStart">Starting price</label><input type="number" id="dcaStart" value="100" min="0" step="any"></div></div><div class="row"><div><label class="f" for="dcaChange">Price change per month (%)</label><input type="number" id="dcaChange" value="1" step="0.1"></div><div><label class="f" for="dcaFee">Fee per purchase (%)</label><input type="number" id="dcaFee" value="0" step="0.05" min="0"></div></div>',
 noInput:true,
 run:function(){
  function gv(id){return parseFloat(($(id)&&$(id).value)||"0")||0;}
  var amt=gv("dcaAmt"),n=Math.floor(gv("dcaMonths")),start=gv("dcaStart"),g=gv("dcaChange")/100,fee=gv("dcaFee")/100;
  if(!(amt>0)||!(n>=1)||!(start>0))throw new Error("Amount, months and starting price must all be positive.");
  if(g<=-1)throw new Error("A monthly change of −100% or worse zeroes the price — enter a rate above −100%.");
  var units=0,rows=[];
  for(var t=0;t<n;t++){var price=start*Math.pow(1+g,t);units+=amt*(1-fee)/price;if(t===0||(t+1)%6===0||t===n-1)rows.push("  Month "+(t+1)+": price "+price.toFixed(2)+" · bought "+(amt*(1-fee)/price).toFixed(4)+" units · total "+units.toFixed(4));}
  var lastPrice=start*Math.pow(1+g,n-1),invested=amt*n,value=units*lastPrice;
  var lumpUnits=invested*(1-fee)/start,lumpValue=lumpUnits*lastPrice;
  function money(x){return "₹"+x.toLocaleString("en-IN",{maximumFractionDigits:2});}
  var out=["DCA scenario — "+money(amt)+" a month for "+n+" months, price "+(g>=0?"+":"")+(g*100).toFixed(2)+"% a month from "+start.toFixed(2)+", fees "+(fee*100).toFixed(2)+"% a purchase.","",
  "Total invested:  "+money(invested),"Units gathered:  "+units.toFixed(4),"Average cost:    "+(invested/units).toFixed(2)+" per unit (fees included in what you paid)","Final price:     "+lastPrice.toFixed(2),"Value at the end: "+money(value)+"  ("+(value>=invested?"+":"")+(value/invested*100-100).toFixed(2)+"%)","",
  "Same money as one lump sum on day 1: "+money(lumpValue)+" — "+(lumpValue>=value?"the lump sum wins in a steadily rising market; DCA's edge appears when prices fall first and recover.":"DCA wins here because the early prices were the cheap ones.")].concat([""],rows,["","A model with a perfectly steady price path — real prices zig-zag, which is precisely the case DCA is built for. Not a prediction and not financial advice."]);
  return out.join("\n");
 }},
{id:"loan-payoff",cat:"Business & Finance",name:"Loan Payoff with Extra Payments",desc:"What an extra monthly payment really does to a loan: months saved, interest saved, and the balance year by year — simulated month by month at the loan's actual rate.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="lpPrincipal">Loan amount</label><input type="number" id="lpPrincipal" value="500000" min="1"></div><div><label class="f" for="lpRate">Interest rate (% / yr)</label><input type="number" id="lpRate" value="9" step="0.05" min="0"></div><div><label class="f" for="lpYears">Term (years)</label><input type="number" id="lpYears" value="5" min="1" max="40"></div></div><div class="row"><div><label class="f" for="lpExtra">Extra payment per month</label><input type="number" id="lpExtra" value="2000" min="0"></div></div>',
 noInput:true,
 run:function(){
  function gv(id){return parseFloat(($(id)&&$(id).value)||"0")||0;}
  var P=gv("lpPrincipal"),rate=gv("lpRate"),years=gv("lpYears"),extra=gv("lpExtra");
  if(!(P>0)||!(years>=1))throw new Error("Enter a positive loan amount and a term of at least a year.");
  var r=rate/1200,n=Math.round(years*12);
  var emi=r>0?P*r/(1-Math.pow(1+r,-n)):P/n;
  function simulate(ex){
    var bal=P,totalInt=0,months=0,yearly=[];
    while(bal>0.005&&months<1200){
      var interest=bal*r;var pay=Math.min(emi+ex,bal+interest);var prin=pay-interest;
      if(prin<=0)throw new Error("The payment does not cover the monthly interest — check the rate and term.");
      bal-=prin;totalInt+=interest;months++;
      if(months%12===0||bal<=0.005)yearly.push([months,Math.max(0,bal)]);
    }
    return {months:months,totalInt:totalInt,yearly:yearly};
  }
  var base=simulate(0),withX=simulate(extra);
  function money(x){return "₹"+x.toLocaleString("en-IN",{maximumFractionDigits:2});}
  var out=["Loan: "+money(P)+" at "+rate+"% for "+years+" years · EMI "+money(emi)+(extra>0?" + extra "+money(extra):" (no extra payment)"),"",
  "On the plain schedule: "+base.months+" months, interest "+money(base.totalInt)+"."];
  if(extra>0)out.push("With the extra payment: "+withX.months+" months — "+(base.months-withX.months)+" months earlier — interest "+money(withX.totalInt)+".","Interest saved: "+money(base.totalInt-withX.totalInt)+".");
  out.push("","Balance with the plan above:");
  withX.yearly.forEach(function(y){out.push("  After month "+y[0]+": "+money(y[1]));});
  out.push("","Simulated monthly: interest on the opening balance, then the payment (EMI + extra) reduces the principal; the final payment is trimmed to the exact balance. Assumes the extra goes to principal every month and the rate never changes.");
  return out.join("\n");
 }},
{id:"amps-kw",cat:"Utilities",name:"Amps ⇄ kW Calculator",desc:"Convert between current and power for DC, single-phase and three-phase circuits — the sizing maths behind breakers, cables and gensets.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="akMode">I know</label><select id="akMode"><option value="kw">Power (kW) → find amps</option><option value="amps">Current (amps) → find kW</option></select></div><div><label class="f" for="akVal">Value (kW or amps, per the choice)</label><input type="number" id="akVal" value="10" min="0" step="any"></div><div><label class="f" for="akVolt">Voltage (V)</label><input type="number" id="akVolt" value="400" min="1" step="any"></div></div><div class="row"><div><label class="f" for="akPhase">System</label><select id="akPhase"><option value="3ph">Three-phase AC</option><option value="1ph">Single-phase AC</option><option value="dc">DC</option></select></div><div><label class="f" for="akPf">Power factor (AC only)</label><input type="number" id="akPf" value="0.85" min="0.1" max="1" step="0.01"></div></div>',
 noInput:true,
 run:function(){
  var mode=($("akMode")&&$("akMode").value)||"kw",val=parseFloat(($("akVal")&&$("akVal").value)||"0"),V=parseFloat(($("akVolt")&&$("akVolt").value)||"0");
  var phase=($("akPhase")&&$("akPhase").value)||"3ph",pf=parseFloat(($("akPf")&&$("akPf").value)||"0.85");
  if(!(val>0)||!(V>0))throw new Error("Enter a positive value and voltage.");
  if(phase!=="dc"&&!(pf>0&&pf<=1))throw new Error("Power factor must be between 0.1 and 1 for AC.");
  var factor=phase==="dc"?V:(phase==="1ph"?V*pf:Math.sqrt(3)*V*pf);
  var kw,a;
  if(mode==="kw"){kw=val;a=kw*1000/factor;}else{a=val;kw=a*factor/1000;}
  var label=phase==="dc"?"DC":(phase==="1ph"?"Single-phase AC":"Three-phase AC");
  return [label+" at "+V+" V"+(phase==="dc"?"":" · power factor "+pf)+":","",
  "Power:  "+kw.toFixed(3)+" kW","Current: "+a.toFixed(2)+" A","",
  phase==="3ph"?"Formula: kW = √3 × V(line–line) × A × pf ÷ 1000. The current is the per-line current of a balanced load.":(phase==="1ph"?"Formula: kW = V × A × pf ÷ 1000.":"Formula: kW = V × A ÷ 1000 (no power factor in DC)."),
  "Real loads draw more at start-up (motors) and cheap power supplies distort the waveform — size breakers and cables from the equipment's rated current, not from this conversion alone."].join("\n");
 }},
{id:"projectile",cat:"Utilities",name:"Projectile Motion Calculator",desc:"Range, peak height, flight time and impact speed for a launched object — textbook projectile maths with g = 9.80665 m/s² and no air resistance.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="pjSpeed">Launch speed (m/s)</label><input type="number" id="pjSpeed" value="20" min="0" step="any"></div><div><label class="f" for="pjAngle">Launch angle (°)</label><input type="number" id="pjAngle" value="45" min="0" max="90" step="any"></div><div><label class="f" for="pjHeight">Launch height (m)</label><input type="number" id="pjHeight" value="0" min="0" step="any"></div></div>',
 noInput:true,
 run:function(){
  function gv(id){return parseFloat(($(id)&&$(id).value)||"0")||0;}
  var v=gv("pjSpeed"),ang=gv("pjAngle"),h=gv("pjHeight"),g=9.80665;
  if(!(v>0))throw new Error("Enter a positive launch speed.");
  if(ang<0||ang>90)throw new Error("Angle must be between 0 and 90 degrees.");
  var rad=ang*Math.PI/180,vx=v*Math.cos(rad),vy=v*Math.sin(rad);
  var t=(vy+Math.sqrt(vy*vy+2*g*h))/g;
  var range=vx*t,maxH=h+vy*vy/(2*g),vImpact=Math.sqrt(vx*vx+Math.pow(vy-g*t,2));
  function f2(x){return x.toFixed(2);}
  return ["Launch: "+v+" m/s at "+ang+"° from "+h+" m · g = 9.80665 m/s², no air resistance","",
  "Horizontal component: "+f2(vx)+" m/s · Vertical component: "+f2(vy)+" m/s",
  "Flight time:  "+f2(t)+" s","Range:        "+f2(range)+" m","Peak height:  "+f2(maxH)+" m above the ground","Impact speed: "+f2(vImpact)+" m/s","",
  "Air resistance shortens all of these for light, fast or large objects — this is the vacuum trajectory every textbook starts from."].join("\n");
 }},
{id:"ph-calc",cat:"Utilities",name:"pH Calculator",desc:"Convert between pH, pOH and hydrogen-ion concentration at 25 °C, where pH + pOH = 14.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="phMode">I know</label><select id="phMode"><option value="h">[H⁺] concentration (mol/L)</option><option value="poh">pOH</option><option value="ph">pH</option></select></div><div><label class="f" for="phVal">Value</label><input type="number" id="phVal" value="0.001" step="any"></div></div>',
 noInput:true,
 run:function(){
  var mode=($("phMode")&&$("phMode").value)||"h",val=parseFloat(($("phVal")&&$("phVal").value)||"");
  if(isNaN(val))throw new Error("Enter a numeric value.");
  var ph;
  if(mode==="h"){if(!(val>0))throw new Error("[H⁺] must be positive.");ph=-Math.log10(val);}
  else if(mode==="poh")ph=14-val;
  else ph=val;
  var poh=14-ph,hc=Math.pow(10,-ph),oh=Math.pow(10,-poh);
  function sci(x){return x.toExponential(3)+" mol/L";}
  return ["At 25 °C (pH + pOH = 14):","",
  "pH:   "+ph.toFixed(3),"pOH:  "+poh.toFixed(3),"",
  "[H⁺]  = "+sci(hc),"[OH⁻] = "+sci(oh),"",
  ph<6.5?"Acidic (below 7).":(ph>7.5?"Alkaline / basic (above 7).":"Essentially neutral (around 7)."),
  "The pH + pOH = 14 relation holds at 25 °C; at other temperatures the neutral point shifts slightly."].join("\n");
 }},
{id:"molar-mass",cat:"Utilities",name:"Molar Mass Calculator",desc:"The molar mass of a chemical formula — brackets, subscripts and hydrates (CuSO4·5H2O) included — with the per-element breakdown, from standard atomic weights.",
 sample:"C6H12O6",
 run:function(inp){
  var M={H:1.008,He:4.003,Li:6.94,Be:9.012,B:10.81,C:12.011,N:14.007,O:15.999,F:18.998,Ne:20.18,Na:22.99,Mg:24.305,Al:26.982,Si:28.085,P:30.974,S:32.06,Cl:35.45,Ar:39.948,K:39.098,Ca:40.078,Cr:51.996,Mn:54.938,Fe:55.845,Co:58.933,Ni:58.693,Cu:63.546,Zn:65.38,Br:79.904,Ag:107.87,Sn:118.71,I:126.9,Ba:137.33,Pt:195.08,Au:196.97,Hg:200.59,Pb:207.2,Ti:47.867,V:50.942,Se:78.971,Sr:87.62,Mo:95.95,Cd:112.41,Sb:121.76,W:183.84,Bi:208.98,U:238.03};
  var s=(inp||"").replace(/\s+/g,"");
  if(!s)throw new Error("Enter a formula, e.g. C6H12O6 or Ca(OH)2.");
  function parseSegment(seg){
   var i=0;
   function num(){var st="";while(i<seg.length&&/\d/.test(seg[i]))st+=seg[i++];return st?parseInt(st,10):1;}
   function group(){var counts={};
    while(i<seg.length&&seg[i]!==")"){
     if(seg[i]==="("){i++;var sub=group();if(seg[i]!==")")throw new Error("Unbalanced brackets in "+seg);i++;var m=num();Object.keys(sub).forEach(function(k){counts[k]=(counts[k]||0)+sub[k]*m;});}
     else{var el=seg[i++];if(seg[i]&&/[a-z]/.test(seg[i]))el+=seg[i++];if(!M[el])throw new Error("Element not in this tool's table: "+el);var n=num();counts[el]=(counts[el]||0)+n;}
    }
    return counts;}
   var coef=num();var counts=group();
   if(i<seg.length)throw new Error("Could not parse: "+seg);
   Object.keys(counts).forEach(function(k){counts[k]*=coef;});
   return counts;
  }
  var total={};
  s.split(/[·.]/).filter(Boolean).forEach(function(seg){var c=parseSegment(seg);Object.keys(c).forEach(function(k){total[k]=(total[k]||0)+c[k];});});
  var mass=0,lines=[];
  Object.keys(total).sort().forEach(function(el){var part=total[el]*M[el];mass+=part;lines.push("  "+el+" × "+total[el]+" = "+part.toFixed(3));});
  return ["Molar mass of "+s+": "+mass.toFixed(3)+" g/mol","","Breakdown:"].concat(lines).concat(["","Standard atomic weights, rounded to three decimals. Hydrates: join the parts with a middle dot, as in CuSO4·5H2O."]).join("\n");
 }},
{id:"cubic-bezier",cat:"Design",name:"CSS Cubic-Bézier Generator",desc:"Design an easing curve by its two control points: get the cubic-bezier() value, the CSS to paste, a progress table (how far along the animation is at each moment) and the curve as SVG.",
 sample:"0.25, 0.1, 0.25, 1",
 run:function(inp){
  var p=inp.split(/[,\s]+/).map(function(x){return parseFloat(x);}).filter(function(x){return !isNaN(x);});
  if(p.length!==4)throw new Error("Enter four numbers: x1, y1, x2, y2 — e.g. 0.25, 0.1, 0.25, 1 (the CSS 'ease' curve).");
  var x1=p[0],y1=p[1],x2=p[2],y2=p[3];
  if(x1<0||x1>1||x2<0||x2>1)throw new Error("x1 and x2 must be between 0 and 1 (CSS requires it); y values may overshoot for bounce effects.");
  function B(t,a,b){var u=1-t;return 3*u*u*t*a+3*u*t*t*b+t*t*t;}
  function solve(x){var lo=0,hi=1,t=x;for(var i=0;i<40;i++){t=(lo+hi)/2;if(B(t,x1,x2)<x)lo=t;else hi=t;}return B(t,y1,y2);}
  var rows=[];for(var tt=0;tt<=1.0001;tt+=0.1)rows.push("  "+Math.round(tt*100)+"% of the time → "+(solve(tt)*100).toFixed(1)+"% of the distance");
  var svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="none" stroke="#999"/><path d="M0,100 C'+(x1*100)+','+((1-y1)*100)+' '+(x2*100)+','+((1-y2)*100)+' 100,0" fill="none" stroke="#E4572E" stroke-width="2"/></svg>';
  return ["cubic-bezier("+x1+", "+y1+", "+x2+", "+y2+")","","CSS:",".your-element {","  transition-timing-function: cubic-bezier("+x1+", "+y1+", "+x2+", "+y2+");","  /* or: animation-timing-function: cubic-bezier("+x1+", "+y1+", "+x2+", "+y2+"); */","}","","Progress along the curve:"].concat(rows).concat(["","Curve (SVG):",svg]).join("\n");
 }},
{id:"css-triangle",cat:"Design",name:"CSS Triangle Generator",desc:"The border-trick triangle in pure CSS — pick a direction, size and colour, get the exact snippet for carets, speech-bubble tails and arrows.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ctDir">Direction (the way it points)</label><select id="ctDir"><option value="up">Up</option><option value="down">Down</option><option value="left">Left</option><option value="right">Right</option></select></div><div><label class="f" for="ctSize">Size (px — half the base, and the height)</label><input type="number" id="ctSize" value="24" min="4" max="200"></div><div><label class="f" for="ctColor">Colour (hex)</label><input type="text" id="ctColor" value="#E4572E"></div></div>',
 noInput:true,
 run:function(){
  var dir=($("ctDir")&&$("ctDir").value)||"up";
  var size=Math.max(4,Math.min(200,parseInt(($("ctSize")&&$("ctSize").value)||"24",10)||24));
  var color=(($("ctColor")&&$("ctColor").value)||"").trim();
  if(!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color))throw new Error("Enter a hex colour like #E4572E.");
  var t=""+size+"px solid transparent",c=""+size+"px solid "+color,lines;
  if(dir==="up")lines=["  border-left: "+t+";","  border-right: "+t+";","  border-bottom: "+c+";"];
  else if(dir==="down")lines=["  border-left: "+t+";","  border-right: "+t+";","  border-top: "+c+";"];
  else if(dir==="left")lines=["  border-top: "+t+";","  border-bottom: "+t+";","  border-right: "+c+";"];
  else lines=["  border-top: "+t+";","  border-bottom: "+t+";","  border-left: "+c+";"];
  return [".triangle {","  width: 0;","  height: 0;"].concat(lines).concat(["}","","A "+(size*2)+"px-wide, "+size+"px-tall triangle pointing "+dir+". Put the class on an empty element; for a speech-bubble tail, position it absolutely against the bubble's edge."]).join("\n");
 }},
{id:"svg-pattern",cat:"Design",name:"SVG Pattern Generator",desc:"A repeating background pattern as inline SVG plus the CSS that tiles it — dots, grid or diagonal stripes, in your colours and size.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="spType">Pattern</label><select id="spType"><option value="dots">Dots</option><option value="grid">Grid</option><option value="diagonal">Diagonal stripes</option></select></div><div><label class="f" for="spSize">Tile size (px)</label><input type="number" id="spSize" value="24" min="6" max="120"></div><div><label class="f" for="spWidth">Line / dot size (px)</label><input type="number" id="spWidth" value="2" min="1" max="20"></div></div><div class="row"><div><label class="f" for="spFg">Pattern colour</label><input type="text" id="spFg" value="#26190E"></div><div><label class="f" for="spBg">Background colour</label><input type="text" id="spBg" value="#FFF6E9"></div></div>',
 noInput:true,
 run:function(){
  var type=($("spType")&&$("spType").value)||"dots";
  var S=Math.max(6,Math.min(120,parseInt(($("spSize")&&$("spSize").value)||"24",10)||24));
  var W=Math.max(1,Math.min(20,parseInt(($("spWidth")&&$("spWidth").value)||"2",10)||2));
  var fg=(($("spFg")&&$("spFg").value)||"").trim(),bg=(($("spBg")&&$("spBg").value)||"").trim();
  if(!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(fg)||!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(bg))throw new Error("Enter hex colours like #26190E.");
  var inner="";
  if(type==="dots")inner='<circle cx="'+(S/2)+'" cy="'+(S/2)+'" r="'+(W+0.5)+'" fill="'+fg+'"/>';
  else if(type==="grid")inner='<path d="M '+S+' 0 H 0 V '+S+'" fill="none" stroke="'+fg+'" stroke-width="'+W+'"/>';
  else inner='<rect x="'+(-S/2)+'" y="'+(S/2-W/2)+'" width="'+(2*S)+'" height="'+W+'" fill="'+fg+'" transform="rotate(-45 '+S/2+' '+S/2+')"/>';
  var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+S+'" height="'+S+'"><rect width="'+S+'" height="'+S+'" fill="'+bg+'"/>'+inner+'</svg>';
  var css='.pattern {\n  background-color: '+bg+';\n  background-image: url("data:image/svg+xml,'+encodeURIComponent(svg)+'");\n  background-size: '+S+'px '+S+'px;\n}';
  return ["SVG tile:",svg,"","CSS:",css,"","The tile repeats seamlessly — the grid draws only its top and left edges because the neighbouring tile supplies the other two."].join("\n");
 }},
{id:"flashcard-maker",cat:"Utilities",name:"Flashcard & Anki Card Maker",desc:"Turn question :: answer lines into study cards three ways: an Anki-importable TSV, a question sheet, and the answers kept apart at the end for honest self-testing.",
 sample:"What does SCD Type 2 preserve? :: The full history of a dimension row, one version per change\nWhich join keeps unmatched left rows? :: LEFT JOIN\nWhat does idempotent mean? :: Running it twice gives the same result as running it once",
 run:function(inp){
  var cards=[];
  inp.split("\n").forEach(function(l){var t=l.trim();if(!t)return;var m=t.split(/\s*::\s*|\t|\s\|\s/);if(m.length>=2&&m[0].trim()&&m.slice(1).join(" ").trim())cards.push([m[0].trim(),m.slice(1).join(" :: ").trim()]);});
  if(!cards.length)throw new Error("No cards found — write one per line as: Question :: Answer");
  var out=["ANKI IMPORT — save as cards.tsv and import into Anki (tab-separated, Front / Back):",""];
  cards.forEach(function(c){out.push(c[0]+"\t"+c[1]);});
  out.push("","STUDY SHEET — answer each aloud before scrolling:","");
  cards.forEach(function(c,i){out.push((i+1)+". "+c[0]);});
  out.push("","ANSWERS:","");
  cards.forEach(function(c,i){out.push((i+1)+". "+c[1]);});
  out.push("","-- "+cards.length+" card(s). Spaced repetition only works if the reviews actually happen — import them today, not someday.");
  return out.join("\n");
 }},
{id:"meeting-planner",cat:"Utilities",name:"Meeting Planner (from a UTC time)",desc:"One meeting time in UTC, shown across the world's working time zones — who gets it at 9 am and who gets it at midnight. Conversions are exact for the date, daylight saving included, via the browser's time-zone database.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="mpWhen">Meeting time (UTC)</label><input type="datetime-local" id="mpWhen" value="2026-12-10T09:00"></div><div><label class="f" for="mpZones">Time zones (Ctrl/Cmd-click for several)</label><select id="mpZones" multiple size="6"><option value="UTC" selected>UTC</option><option value="Asia/Kolkata" selected>India (IST)</option><option value="Asia/Dubai">Dubai (GST)</option><option value="Europe/London" selected>London</option><option value="Europe/Berlin">Berlin / Paris (CET)</option><option value="America/New_York" selected>New York (ET)</option><option value="America/Chicago">Chicago (CT)</option><option value="America/Los_Angeles">Los Angeles (PT)</option><option value="Asia/Singapore">Singapore</option><option value="Asia/Tokyo">Tokyo</option><option value="Australia/Sydney">Sydney</option></select></div></div>',
 noInput:true,
 run:function(){
  var v=($("mpWhen")&&$("mpWhen").value)||"";if(!v)throw new Error("Pick the meeting time (UTC) first.");
  var d=new Date(v.length===16?v+"Z":v);if(isNaN(d))throw new Error("That date/time is not valid.");
  var sel=$("mpZones"),zones=[];
  if(sel&&sel.selectedOptions)for(var i=0;i<sel.selectedOptions.length;i++)zones.push(sel.selectedOptions[i].value);
  if(!zones.length)throw new Error("Select at least one time zone.");
  var out=["Meeting at "+d.toUTCString(),""];
  zones.forEach(function(z){var f=new Intl.DateTimeFormat("en-GB",{timeZone:z,weekday:"short",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",hour12:false,timeZoneName:"short"});out.push(z+":  "+f.format(d));});
  out.push("","Each line uses that zone's rules for that date, daylight saving included. If a line lands between 22:00 and 07:00 local, someone is joining at an unsocial hour — the planner shows it; choosing fairer is your call.");
  return out.join("\n");
 }},
{id:"bingo-card",cat:"Utilities",name:"Bingo Card Generator",desc:"A fresh 5×5 bingo card — B 1–15, I 16–30, N 31–45, G 46–60, O 61–75, FREE in the middle — for game nights, classrooms and workshop icebreakers. Every Run deals a new card.",
 sample:"",
 noInput:true,
 run:function(){
  function pick(lo,n){var pool=[];for(var i=0;i<15;i++)pool.push(lo+i);var out=[];for(var j=0;j<n;j++)out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);return out;}
  var cols=[pick(1,5),pick(16,5),pick(31,5),pick(46,5),pick(61,5)];cols[2][2]="FREE";
  function pad(x){return String(x).padStart(5," ");}
  var out=[["B","I","N","G","O"].map(pad).join("")];
  for(var r=0;r<5;r++)out.push(cols.map(function(c){return pad(c[r]);}).join(""));
  out.push("","A standard 75-ball card: each column draws only from its own range, no number repeats, and the centre is free. Run again for the next player's card.");
  return out.join("\n");
 }},
{id:"dead-pixel",cat:"Utilities",name:"Dead Pixel Test",desc:"Fill the panel with flat colours — black, white, red, green, blue and more — so a dead or stuck pixel stands out as the one dot that does not change. Click the panel (or Next) to step through; Full screen gives the cleanest look.",
 sample:"",
 noInput:true,widget:"deadpixel",
 extras:'<div id="dpPanel" style="height:280px;border-radius:10px;background:#000;cursor:pointer;border:1px solid var(--line)"></div><div class="w-row"><button type="button" class="act" id="dpNext">Next colour</button><button type="button" class="act2" id="dpFull">Full screen</button></div><p id="dpName" style="margin-top:8px">Black — look for a pixel that is not black.</p>',
 run:function(){var d=WIDGET.data.dp;if(!d)return "The colour panel is above — click it to step through the colours.";return "Now showing: "+d.cols[d.i][1]+". A dead pixel stays black on the bright colours; a stuck pixel keeps one colour on all of them. Clean the screen first — dust impersonates dead pixels perfectly.";}},
{id:"base64-image",cat:"Images",name:"Base64 → Image",desc:"Turn a Base64 string (or a full data: URL) back into an image file and download it — the reverse of Image to Base64, for payloads pulled out of JSON, CSS and logs.",
 sample:"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
 run:function(inp){
  var s=(inp||"").trim();if(!s)throw new Error("Paste a Base64 string or data: URL first.");
  var mime="";var dm=s.match(/^data:([^;,]+)?(;base64)?,([\s\S]*)$/);if(dm){mime=dm[1]||"";s=dm[3];}
  s=s.replace(/\s+/g,"");
  var bin;try{bin=atob(s);}catch(e){throw new Error("That is not valid Base64 — check for a truncated paste.");}
  var bytes=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  function is(off,arr){for(var j=0;j<arr.length;j++)if(bytes[off+j]!==arr[j])return false;return true;}
  var ext="png";
  if(!mime){
   if(is(0,[0x89,0x50,0x4E,0x47])){mime="image/png";ext="png";}
   else if(is(0,[0xFF,0xD8,0xFF])){mime="image/jpeg";ext="jpg";}
   else if(is(0,[0x47,0x49,0x46])){mime="image/gif";ext="gif";}
   else if(is(0,[0x52,0x49,0x46,0x46])&&is(8,[0x57,0x45,0x42,0x50])){mime="image/webp";ext="webp";}
   else if(bin.charCodeAt(0)===60){mime="image/svg+xml";ext="svg";}
   else{mime="application/octet-stream";ext="bin";}
  }else ext=(mime.split("/")[1]||"png").replace("jpeg","jpg").replace("+xml","");
  dlBlob(new Blob([bytes],{type:mime}),"decoded-image."+ext);
  return "Decoded "+bytes.length.toLocaleString()+" bytes as "+mime+" — decoded-image."+ext+" is ready: tap the green Download button below to save it.\n\nIf the download is a .bin, the Base64 was valid but the bytes are not a recognised image format (PNG, JPG, GIF, WebP and SVG are detected from their first bytes).";
 }},
{id:"image-watermark",cat:"Images",name:"Image Watermark",desc:"Stamp text on a photo — a corner credit or a tiled proof pattern — drawn locally on a canvas. The original file is untouched; the watermarked copy downloads as PNG.",
 special:"image",imgMode:"watermark",sample:"",
 extras:'<div class="row"><div><label class="f" for="iwText">Watermark text</label><input type="text" id="iwText" value="© Your Name"></div><div><label class="f" for="iwPos">Placement</label><select id="iwPos"><option value="corner">Bottom-right corner</option><option value="tile">Tiled across the whole image (proof)</option></select></div><div><label class="f" for="iwAlpha">Strength</label><select id="iwAlpha"><option value="0.25">Subtle (25%)</option><option value="0.45" selected>Clear (45%)</option><option value="0.7">Strong (70%)</option></select></div></div>'},
{id:"favicon-set",cat:"Images",name:"Favicon Set Generator",desc:"From one image, the whole favicon kit in a ZIP: favicon.ico (16/32/48), PNG icons, apple-touch-icon, Android 192/512 icons, a web app manifest and the HTML snippet that links them — centre-cropped to square, all locally.",
 special:"image",imgMode:"faviconset",sample:""},
{id:"pdf-json",cat:"PDF",name:"PDF → JSON",desc:"Export a PDF as structured JSON — file info, metadata and the text of every page as data — for pipelines, search indexing and LLM prep. Built from the text layer via PDF.js; scanned-image PDFs yield empty page text (run OCR → Searchable PDF on them first).",
 special:"pdf",pdfMode:"json",fileAccept:"application/pdf",sample:""},
{id:"pdf-split-size",cat:"PDF",name:"Split PDF by File Size",desc:"Split a PDF into sequential parts that each stay under a target size — email limits and upload caps. Parts are packed page by page; a single page that alone exceeds the target ships on its own and is flagged in the result.",
 special:"pdf",pdfMode:"splitsize",fileAccept:"application/pdf",fileOpts:'<label class="f" for="fpText">Target size per part (MB)</label><input type="text" id="fpText" value="5">',sample:""},
{id:"ocr-search-pdf",cat:"Media",name:"OCR → Searchable PDF",desc:"Make a scanned image or image-only PDF searchable: each page is OCR'd with Tesseract and rebuilt as a PDF with an invisible text layer over the page image, so find, selection and copy work. First 5 pages of a PDF; OCR mistakes become searchable mistakes — proofread critical documents.",
 special:"ocr",ocrMode:"search",fileAccept:"image/*,application/pdf",sample:""},
{id:"pdf-form-creator",cat:"PDF",name:"Fillable PDF Form Creator",desc:"Design a real fillable PDF form from a field list — text boxes, multiline areas, dropdowns and checkboxes laid out on A4 pages — and download it ready to send. The fields are true AcroForm fields, fillable in any PDF reader.",
 sample:"Full name | text\nEmail | text\nCountry | dropdown | India, United States, United Kingdom, Other\nSubscribe to updates | checkbox\nNotes | multiline",
 run:function(inp){
  var lines=inp.split("\n").map(function(x){return x.trim();}).filter(Boolean);
  if(!lines.length)throw new Error("List the fields, one per line: Label | text / multiline / dropdown / checkbox.");
  if(typeof PDFLib==="undefined")return "The PDF library didn't load — check your connection and reload the page.";
  return (async function(){
   var doc=await PDFLib.PDFDocument.create();
   var font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
   var form=doc.getForm();
   var W=595,H=842,M=54,per=9,made=[];
   function newPage(title){var p=doc.addPage([W,H]);p.drawText(pdfSafeText(title),{x:M,y:H-54,size:16,font:font,color:PDFLib.rgb(0.1,0.1,0.1)});return p;}
   var page=newPage("Form"),y=H-100;
   lines.forEach(function(line,idx){
    if(idx>0&&idx%per===0){page=newPage("Form (continued)");y=H-100;}
    var parts=line.split("|").map(function(x){return x.trim();});
    var label=parts[0]||("Field "+(idx+1)),type=(parts[1]||"text").toLowerCase();
    var base=("field_"+(idx+1)+"_"+label).replace(/[^A-Za-z0-9]+/g,"_").slice(0,48);
    page.drawText(pdfSafeText(label).slice(0,40),{x:M,y:y+5,size:11,font:font,color:PDFLib.rgb(0.1,0.1,0.1)});
    if(type==="checkbox"){var cb=form.createCheckBox(base);cb.addToPage(page,{x:220,y:y,width:18,height:18,borderWidth:1});}
    else if(type==="dropdown"){var opts=(parts[2]||"Yes,No").split(",").map(function(x){return pdfSafeText(x.trim());}).filter(Boolean);var dd=form.createDropdown(base);dd.addOptions(opts.length?opts:["Yes","No"]);dd.addToPage(page,{x:220,y:y,width:300,height:22,borderWidth:1,fontSize:11});}
    else if(type==="multiline"){var mf=form.createTextField(base);mf.enableMultiline();mf.addToPage(page,{x:220,y:y-34,width:300,height:52,borderWidth:1,fontSize:11});}
    else{var tf=form.createTextField(base);tf.addToPage(page,{x:220,y:y,width:300,height:22,borderWidth:1,fontSize:11});}
    made.push(label+" ("+type+")");
    y-=(type==="multiline"?86:44);
   });
   try{form.updateFieldAppearances(font);}catch(e){}
   doc.setTitle("Fillable form");
   var bytes=verifyPdfBytes(await doc.save());
   dlBlob(new Blob([bytes],{type:"application/pdf"}),"fillable-form.pdf");
   return "Downloaded fillable-form.pdf — "+made.length+" field(s):\n"+made.map(function(m,i){return (i+1)+". "+m;}).join("\n")+"\n\nOpen it in any PDF reader: the boxes are real form fields. Internal field names run field_1_…, field_2_… — rename them in a PDF editor if your workflow keys off names.";
  })();
 }},
{id:"file-splitter",cat:"Files",name:"File Splitter (ZIP of Parts)",desc:"Split one file into numbered parts of a chosen size, packed into a single ZIP with a manifest carrying the original size and SHA-256 — for email limits and chunked transfers. Join them back with File Joiner.",
 special:"file",fileAccept:"",fileOpts:'<label class="f" for="fsSize">Part size (MB)</label><input type="number" id="fsSize" value="10" min="1" max="200">',sample:""},
{id:"file-joiner",cat:"Files",name:"File Joiner",desc:"Reassemble the numbered parts made by File Splitter — select all the .part files (in any order; they are sorted by name) and get the original file back, byte for byte.",
 special:"file",fileMultiple:true,fileAccept:"",fileOpts:'<label class="f" for="fjName">Output filename (blank = the original name, read off the parts)</label><input type="text" id="fjName" value="" placeholder="e.g. backup.zip">',sample:""}
);
TOOLS.push(
{id:"pdf-sanitize",cat:"PDF",name:"Sanitize PDF",desc:"Rebuild a PDF clean before sharing: strips all metadata, the form-field catalogue, embedded attachments, document-level JavaScript and open actions, and deletes every page annotation (comments, highlights, links). Page content is copied untouched.",
 special:"pdf",pdfMode:"sanitize",fileAccept:"application/pdf",sample:""},
{id:"pdf-remove-annotations",cat:"PDF",name:"Remove PDF Annotations",desc:"Delete every annotation from a PDF — comments, sticky notes, highlights and link annotations — while the pages themselves stay exactly as they were.",
 special:"pdf",pdfMode:"removeannots",fileAccept:"application/pdf",sample:""},
{id:"pdf-insert-pages",cat:"PDF",name:"Insert Pages into PDF",desc:"Insert a blank page — or every page of a second PDF — at any position in a PDF: cover sheets, annexes, a separator page between sections. Pick the second PDF in the same picker to insert its pages; pick only one file to insert a blank page.",
 special:"pdf",pdfMode:"insertpages",fileAccept:"application/pdf",fileMultiple:true,fileOpts:'<label class="f" for="fpText">Insert after page (0 = before page 1, blank = at the end)</label><input type="text" id="fpText" value="">',sample:""},
{id:"pdf-add-image",cat:"PDF",name:"Add Image to PDF",desc:"Place an image — a logo, a stamp graphic, a signature scan — at the bottom-right of the first, last or every page of a PDF. Choose the PDF and the image (PNG or JPG) together in the picker; the tool sorts out which is which.",
 special:"pdf",pdfMode:"addimage",fileAccept:"application/pdf,image/*",fileMultiple:true,fileOpts:'<label class="f" for="fpText">Place on</label><select id="fpText"><option value="last">Last page</option><option value="first">First page</option><option value="all">Every page</option></select>',sample:""},
{id:"pdf-grayscale",cat:"PDF",name:"Convert PDF to Grayscale",desc:"Turn a colour PDF into a true grayscale one — cheaper printing, smaller files, no colour surprises. Pages are rendered and rebuilt in grey via PDF.js, so text becomes part of the page image (the honest browser trade-off, stated on the result).",
 special:"pdf",pdfMode:"grayscale",fileAccept:"application/pdf",sample:""},
{id:"pdf-remove-blank",cat:"PDF",name:"Remove Blank Pages from PDF",desc:"Detect and remove the blank pages duplex scanners leave behind. Detection renders each page and counts non-white pixels; surviving pages are copied across untouched, so text stays selectable.",
 special:"pdf",pdfMode:"blankpages",fileAccept:"application/pdf",sample:""},
{id:"pdf-to-xml",cat:"PDF",name:"PDF to XML",desc:"Export a PDF as structured XML — file info, metadata, and every page's text as <line> elements in reading order — for pipelines, indexing and downstream transforms. Built from the text layer via PDF.js.",
 special:"pdf",pdfMode:"toxml",fileAccept:"application/pdf",sample:""},
{id:"xml-diff",cat:"Data & Formats",name:"XML Diff",desc:"Compare two XML documents side by side: both are pretty-printed first (so formatting noise disappears), then a line diff shows exactly what was added, removed or changed. Paste document A, a line with just ===, then document B.",
 sample:"<catalog><book id=\"1\"><title>Data Pipelines</title><price>10</price></book></catalog>\n===\n<catalog><book id=\"1\"><title>Data Pipelines</title><price>12</price></book><book id=\"2\"><title>SQL Basics</title></book></catalog>",
 run:function(inp){
   var parts=inp.split(/^\s*===\s*$/m);
   if(parts.length<2)throw new Error("Paste TWO XML documents separated by a line containing only === — document A above the line, document B below it.");
   function pretty(xml){
     var doc=new DOMParser().parseFromString(xml.trim(),"text/xml");
     if(doc.getElementsByTagName("parsererror").length)throw new Error("One side is not valid XML — check for unclosed tags or unescaped & characters.");
     var s=new XMLSerializer().serializeToString(doc).replace(/>\s+</g,"><").trim(),pad=0,out=[];
     s.split(/(?=<)/).forEach(function(node){if(!node)return;
       if(/^<\//.test(node))pad=Math.max(pad-1,0);
       out.push(new Array(pad+1).join("  ")+node);
       if(/^<[^!?\/][^>]*[^\/]>$/.test(node)&&!/<\//.test(node))pad++;
     });
     return out;
   }
   var A=pretty(parts[0]),B=pretty(parts.slice(1).join("\n===\n"));
   var n=A.length,m=B.length,dp=[],i,j;
   if(n*m>490000)throw new Error("These documents are too large for a line-by-line diff in the browser ("+n+" × "+m+" lines) — split them, or compare with the Text Diff tool.");
   for(i=0;i<=n;i++){dp.push(new Array(m+1).fill(0));}
   for(i=n-1;i>=0;i--)for(j=m-1;j>=0;j--)dp[i][j]=(A[i]===B[j])?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
   var out=[],add=0,del=0,same=0;i=0;j=0;
   while(i<n&&j<m){
     if(A[i]===B[j]){out.push("  "+A[i]);same++;i++;j++;}
     else if(dp[i+1][j]>=dp[i][j+1]){out.push("- "+A[i]);del++;i++;}
     else{out.push("+ "+B[j]);add++;j++;}
   }
   while(i<n){out.push("- "+A[i]);del++;i++;}
   while(j<m){out.push("+ "+B[j]);add++;j++;}
   var head=(add===0&&del===0)?"The two documents are identical once formatted — "+same+" line(s), no differences.":"Documents differ: "+add+" line(s) added, "+del+" line(s) removed, "+same+" unchanged. (- = only in A, + = only in B)";
   return head+"\n\n"+out.join("\n");
 }},
{id:"xml-minify",cat:"Data & Formats",name:"XML Minifier",desc:"Strip the pretty-printing back out of XML: whitespace between tags removed, text runs collapsed — one dense document for payloads, configs and storage.",
 sample:"<catalog>\n  <book id=\"1\">\n    <title>Data Pipelines</title>\n    <author>Asha</author>\n  </book>\n</catalog>",
 run:function(inp){
   var s=inp.trim();if(!s)throw new Error("Paste some XML first.");
   var doc=new DOMParser().parseFromString(s,"text/xml");
   if(doc.getElementsByTagName("parsererror").length)throw new Error("That is not valid XML — check for unclosed tags or unescaped & characters.");
   var out=new XMLSerializer().serializeToString(doc).replace(/>\s+</g,"><").replace(/\s+/g," ").trim();
   return out+"\n\n-- "+s.length.toLocaleString()+" → "+out.length.toLocaleString()+" characters ("+Math.max(0,Math.round((1-out.length/s.length)*100))+"% smaller). Attribute and text spacing is normalised; mixed-content documents (text interleaved with tags) can read differently — check before shipping.";
 }},
{id:"yaml-format",cat:"Data & Formats",name:"YAML Formatter & Validator",desc:"Validate and re-format simple YAML — flat and nested maps plus scalar lists — into clean 2-space YAML. Bad structure (a line with no key, broken indentation) is reported with its line number instead of silently mangled.",
 sample:"name: nightly_etl\nretries: 2\nowner:\n    team: data\n    active: true\ntags:\n  - etl\n  - nightly",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some YAML first.");
   function scalar(v){
     if(/^-?\d+$/.test(v))return parseInt(v,10);
     if(/^-?\d*\.\d+$/.test(v))return parseFloat(v);
     if(v==="true")return true; if(v==="false")return false;
     if(v==="null"||v==="~")return null;
     if((v.charAt(0)==='"'&&v.charAt(v.length-1)==='"')||(v.charAt(0)==="'"&&v.charAt(v.length-1)==="'"))return v.slice(1,-1);
     return v;
   }
   var root={},stack=[{ind:-1,box:root}],lines=inp.split("\n");
   for(var li=0;li<lines.length;li++){
     var raw=lines[li];
     if(!raw.trim()||raw.trim().indexOf("#")===0)continue;
     var ind=raw.match(/^\s*/)[0].length,txt=raw.trim();
     while(stack.length>1&&stack[stack.length-1].ind>=ind)stack.pop();
     var top=stack[stack.length-1];
     if(txt.indexOf("- ")===0||txt==="-"){
       if(!Array.isArray(top.box))throw new Error("Line "+(li+1)+": a list item appears where a map value was expected — check the indentation above it.");
       top.box.push(scalar(txt.slice(1).trim()));continue;
     }
     var mm=txt.match(/^([^:]+):\s*(.*)$/);
     if(!mm)throw new Error("Line "+(li+1)+": not a key: value line — \""+txt.slice(0,60)+"\"");
     if(Array.isArray(top.box))throw new Error("Line "+(li+1)+": a map key appears inside a list — this formatter covers maps plus scalar lists only.");
     var key=mm[1].trim(),val=mm[2].trim();
     if(val===""){
       var nxt=null;for(var lj=li+1;lj<lines.length;lj++){if(lines[lj].trim()&&lines[lj].trim().indexOf("#")!==0){nxt=lines[lj].trim();break;}}
       var child=(nxt&&(nxt.indexOf("- ")===0||nxt==="-"))?[]:{};
       top.box[key]=child;stack.push({ind:ind,box:child});
     }else top.box[key]=scalar(val);
   }
   function q(v){
     if(v===null)return "null";
     if(typeof v==="number"||typeof v==="boolean")return String(v);
     var s=String(v);
     if(s===""||/[:#\[\]{}&*!|>'"%@`]/.test(s)||/^\s|\s$/.test(s)||/^(true|false|null|~|-?\d+(\.\d+)?)$/i.test(s))return '"'+s.replace(/\\/g,"\\\\").replace(/"/g,'\\"')+'"';
     return s;
   }
   function emit(box,ind,out){
     var pad=new Array(ind+1).join(" ");
     if(Array.isArray(box)){box.forEach(function(v){out.push(pad+"- "+q(v));});return out;}
     Object.keys(box).forEach(function(k){
       var v=box[k];
       if(v!==null&&typeof v==="object"){out.push(pad+k+":");emit(v,ind+2,out);}
       else out.push(pad+k+": "+q(v));
     });
     return out;
   }
   return emit(root,0,[]).join("\n")+"\n\n-- valid simple YAML: re-formatted with 2-space indentation. Subset covered: nested maps and scalar lists — anchors, multiline strings and lists of maps are beyond this formatter.";
 }},
{id:"opml-viewer",cat:"Data & Formats",name:"OPML Viewer",desc:"Open an OPML file (feed-reader subscriptions, outline exports) as a readable indented outline — folders, feed names and URLs — plus a JSON view of the same tree. Paste the OPML; nothing is fetched.",
 sample:"<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<opml version=\"2.0\">\n  <head><title>My subscriptions</title></head>\n  <body>\n    <outline text=\"Data\">\n      <outline text=\"Data Engineering Weekly\" type=\"rss\" xmlUrl=\"https://example.com/feed.xml\" htmlUrl=\"https://example.com\"/>\n      <outline text=\"Warehouse Notes\" type=\"rss\" xmlUrl=\"https://blog.example.org/rss\"/>\n    </outline>\n    <outline text=\"News\">\n      <outline text=\"Morning Paper\" type=\"rss\" xmlUrl=\"https://news.example.net/feed\"/>\n    </outline>\n  </body>\n</opml>",
 run:function(inp){
   var doc=new DOMParser().parseFromString(inp.trim(),"text/xml");
   if(doc.getElementsByTagName("parsererror").length)throw new Error("That is not valid XML — OPML is XML, so check for unclosed tags or unescaped & characters.");
   var outlines=doc.getElementsByTagName("outline");
   if(!outlines.length)throw new Error("No <outline> elements found — that does not look like an OPML document.");
   var feeds=0,folders=0;
   function walk(node,depth,out){
     for(var i=0;i<node.children.length;i++){
       var el=node.children[i];
       if(el.tagName!=="outline")continue;
       var name=el.getAttribute("text")||el.getAttribute("title")||"(untitled)";
       var url=el.getAttribute("xmlUrl")||"";
       var kids=[];for(var k=0;k<el.children.length;k++)if(el.children[k].tagName==="outline")kids.push(el.children[k]);
       if(url)feeds++;else if(kids.length)folders++;
       out.push(new Array(depth+1).join("  ")+"- "+name+(url?"  <"+url+">":""));
       walk(el,depth+1,out);
     }
   }
   var body=doc.getElementsByTagName("body")[0];
   var lines=[];walk(body,0,lines);
   var titleEl=doc.getElementsByTagName("title")[0];
   return (titleEl?("OPML: "+titleEl.textContent+"\n"):"")+outlines.length+" outline(s): "+feeds+" feed(s), "+folders+" folder(s).\n\n"+lines.join("\n");
 }},
{id:"html-minify",cat:"Developer",name:"HTML Minifier",desc:"Shrink HTML for email templates, embeds and static pages: comments removed (conditional comments kept), whitespace between tags and inside text collapsed. <pre>, <textarea>, <script> and <style> contents are left byte-for-byte alone.",
 sample:"<!-- header -->\n<div class=\"card\">\n  <h1>  Hello   world </h1>\n  <p>Some   spaced   text</p>\n</div>",
 run:function(inp){
   var s=inp;if(!s.trim())throw new Error("Paste some HTML first.");
   var keep=[];
   s=s.replace(/<(pre|textarea|script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,function(m){keep.push(m);return "\u0001"+(keep.length-1)+"\u0002";});
   s=s.replace(/<!--(?!\[if)[\s\S]*?-->/g,"");
   s=s.replace(/>\s+</g,"><");
   s=s.replace(/\s+/g," ");
   s=s.replace(/\s+>/g,">").replace(/<\s+/g,"<");
   s=s.trim();
   s=s.replace(/\u0001(\d+)\u0002/g,function(m,i){return keep[+i];});
   return s+"\n\n-- "+inp.length.toLocaleString()+" → "+s.length.toLocaleString()+" characters ("+Math.max(0,Math.round((1-s.length/inp.length)*100))+"% smaller). Basic minifier: inline-element spacing is collapsed too, so eyeball the rendered page once before shipping.";
 }},
{id:"graphql-format",cat:"Developer",name:"GraphQL Formatter",desc:"Re-indent a GraphQL query, mutation or schema definition — braces opened onto their own structure, one field per line, arguments kept inline. A basic formatter for everyday queries; exotic fragments may need a quick manual tidy.",
 sample:"query GetUser($id: ID!) { user(id: $id) { id name email posts { title likes } } }",
 run:function(inp){
   var s=inp.trim();if(!s)throw new Error("Paste a GraphQL query or schema first.");
   var toks=s.match(/("(?:\\.|[^"\\])*"|"""[\s\S]*?"""|[{}()\[\]:,@$!|]|\.\.\.|-?\d+(?:\.\d+)?|[A-Za-z_][\w]*)/g);
   if(!toks||!toks.length)throw new Error("Nothing that looks like GraphQL in there.");
   var out=[],indent=0,par=0,prev="",lineStart=true;
   function nl(){out.push("\n"+new Array(indent+1).join("  "));lineStart=true;}
   toks.forEach(function(t){
     if(t==="{"){out.push(" {");indent++;nl();}
     else if(t==="}"){indent=Math.max(0,indent-1);nl();out.push("}");nl();}
     else if(t==="("){out.push("(");par++;prev=t;lineStart=false;}
     else if(t===")"){out.push(")");par=Math.max(0,par-1);prev=t;lineStart=false;}
     else if(t===","){out.push(par>0?", ":",");prev=t;lineStart=false;}
     else if(t===":"){out.push(": ");prev=t;lineStart=false;}
     else{
       var isWord=/^[A-Za-z_"-]/.test(t)||t==="...";
       if(!lineStart){
         if(par===0&&isWord&&(/^[A-Za-z_"-]/.test(prev)||prev===")"||prev==="}"||/^-?\d/.test(prev)))nl();
         else if(prev!==":"&&prev!=="("&&prev!=="$"&&prev!=="@"&&t!=="!")out.push(" ");
       }
       out.push(t);prev=t;lineStart=false;
     }
   });
   return out.join("").replace(/\n\s*\n+/g,"\n").trim();
 }},
{id:"string-escape-multi",cat:"Developer",name:"String Escape / Unescape — JS · Java · C# · SQL · CSV · XML",desc:"Escape a raw string for the language you are pasting it into — JavaScript / JSON, Java, C# string literals, SQL quoted strings, CSV fields, XML/HTML text — or unescape one back to raw text. One tool, the six escapes CodeBeautify splits across six pages.",
 sample:"He said \"ship it\"\nit's a 'test', with, commas & <tags>",
 extras:'<label class="f" for="escLang">Language</label><select id="escLang"><option value="js">JavaScript / JSON string</option><option value="java">Java string</option><option value="csharp">C# string</option><option value="sql">SQL quoted string</option><option value="csv">CSV field</option><option value="xml">XML / HTML text</option></select><label class="check"><input type="checkbox" id="escUn"> Unescape instead (literal → raw text)</label>',
 run:function(inp){
   var lang=(($("escLang")&&$("escLang").value)||"js"),un=!!($("escUn")&&$("escUn").checked);
   function escCode(s){return s.replace(/\\/g,"\\\\").replace(/"/g,'\\"').replace(/\n/g,"\\n").replace(/\r/g,"\\r").replace(/\t/g,"\\t").replace(/\x08/g,"\\b").replace(/\f/g,"\\f");}
   function unescCode(s){
     var t=s.trim();
     if(t.charAt(0)==='"'&&lang==="js"){try{return JSON.parse(t);}catch(e){throw new Error("Not a valid string literal: "+e.message);}}
     return t.replace(/\\n/g,"\n").replace(/\\r/g,"\r").replace(/\\t/g,"\t").replace(/\\b/g,"\b").replace(/\\f/g,"\f").replace(/\\'/g,"'").replace(/\\"/g,'"').replace(/\\\\/g,"\\");
   }
   if(lang==="js"||lang==="java"||lang==="csharp"){
     if(un)return unescCode(inp);
     var body=escCode(inp);
     if(lang==="csharp")body=body.replace(/\\'/g,"'");
     return '"'+body+'"'+(lang==="csharp"?"\n\n-- regular C# string. For a verbatim string, prefix @ and double the quotes instead of escaping.":"");
   }
   if(lang==="sql"){
     if(un){var t2=inp.trim();if(t2.charAt(0)==="'"&&t2.charAt(t2.length-1)==="'")t2=t2.slice(1,-1);return t2.replace(/''/g,"'");}
     return "'"+inp.replace(/'/g,"''")+"'\n\n-- standard SQL quoting ('' escapes a quote). MySQL also accepts backslash escapes; Snowflake, Postgres and BigQuery use this form.";
   }
   if(lang==="csv"){
     if(un){var t3=inp.trim();if(t3.charAt(0)==='"'&&t3.charAt(t3.length-1)==='"')return t3.slice(1,-1).replace(/""/g,'"');return inp;}
     if(/["\n\r,]/.test(inp))return '"'+inp.replace(/"/g,'""')+'"';
     return inp+"\n\n-- no quoting needed: the field has no comma, quote or newline (RFC 4180).";
   }
   if(un)return inp.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,function(m,n){return String.fromCharCode(+n);}).replace(/&amp;/g,"&");
   return inp.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
 }},
{id:"css-unit-convert",cat:"Developer",name:"CSS Unit Converter (px · rem · em · % · pt · in · cm · mm)",desc:"Convert a CSS length between every unit at once — px, rem, em, %, pt, pc, in, cm, mm — against your base font size and reference width. Type a value with its unit, e.g. 24px or 1.5rem.",
 sample:"24px",
 extras:'<div class="row"><div><label class="f" for="cuBase">Base font size (px, for rem / em)</label><input type="text" id="cuBase" value="16"></div><div><label class="f" for="cuRef">Reference width (px, for %)</label><input type="text" id="cuRef" value="1000"></div></div>',
 run:function(inp){
   var m=inp.trim().match(/^(-?[\d.]+)\s*(px|rem|em|%|pt|pc|in|cm|mm)?$/i);
   if(!m)throw new Error("Type a length with its unit — e.g. 24px, 1.5rem, 12pt, 50%.");
   var base=parseFloat(($("cuBase")&&$("cuBase").value)||"16")||16;
   var ref=parseFloat(($("cuRef")&&$("cuRef").value)||"1000")||1000;
   var v=parseFloat(m[1]),unit=(m[2]||"px").toLowerCase(),px;
   if(unit==="px")px=v;else if(unit==="rem"||unit==="em")px=v*base;
   else if(unit==="%")px=v*ref/100;else if(unit==="pt")px=v*96/72;
   else if(unit==="pc")px=v*16;else if(unit==="in")px=v*96;
   else if(unit==="cm")px=v*96/2.54;else px=v*96/25.4;
   function f(n){return String(Math.round(n*10000)/10000);}
   return v+" "+unit+" at base "+base+"px, reference "+ref+"px:\n\npx:  "+f(px)+"\nrem: "+f(px/base)+"\nem:  "+f(px/base)+"\n%:   "+f(px/ref*100)+"  (of the "+ref+"px reference)\npt:  "+f(px*72/96)+"\npc:  "+f(px/16)+"\nin:  "+f(px/96)+"\ncm:  "+f(px*2.54/96)+"\nmm:  "+f(px*25.4/96)+"\n\nrem and em match here because both use the base size you set — in a real page, em compounds from the parent element's font size.";
 }}
);
TOOLS.push(
{id:"code-format-multi",cat:"Developer",name:"Code Formatter — Java · C · C++ · C# · PHP · TypeScript",desc:"Re-indent C-family code: braces onto their own structure, one statement per line, strings and comments respected. One brace engine covers Java, C, C++, C#, PHP and TypeScript. A basic formatter — generics get spaces around < >, and template-literal ${ } expressions are treated as opaque text. Deliberately not covered: Ruby, Perl and Lua (heredocs, sigils and syntax variants need a real per-language parser — a brace counter would corrupt them, so they are deferred rather than faked), JSX (needs an HTML+JS hybrid parser; the HTML Formatter covers markup-only fragments), SVG (it is XML — the XML Formatter covers it) and Avro schemas (they are JSON — the JSON Formatter covers them). For Java and C# with a real formatting engine, see the clang-format tools (Java Formatter, C# Formatter); for PHP, the PHP Formatter (Prettier).",
 sample:"public class Main{public static void main(String[] args){int total=0;for(int i=0;i<10;i++){total+=i;}System.out.println(\"Total: \"+total);}}",
 run:function(inp){
   var s=inp;if(!s.trim())throw new Error("Paste some code first.");
   var prefix="",suffix="";
   var t0=s.trim();
   if(t0.indexOf("<?php")===0){prefix="<?php";s=t0.slice(5);if(/\\?>\\s*$/.test(s)){suffix="?>";s=s.replace(/\\?>\\s*$/,"");}}
   var toks=[],i=0,c,n=s.length;
   while(i<n){
     c=s.charAt(i);
     if(/\s/.test(c)){i++;continue;}
     if(c==="/"&&s.charAt(i+1)==="/"){var e1=s.indexOf("\n",i);if(e1<0)e1=n;toks.push({t:"c",v:s.slice(i,e1)});i=e1;continue;}
     if(c==="/"&&s.charAt(i+1)==="*"){var e2=s.indexOf("*/",i+2);if(e2<0)e2=n-2;toks.push({t:"c",v:s.slice(i,e2+2)});i=e2+2;continue;}
     if(c==='"'||c==="'"||c==="`"){var q=c,j=i+1;while(j<n){if(s.charAt(j)==="\\"){j+=2;continue;}if(s.charAt(j)===q)break;j++;}toks.push({t:"s",v:s.slice(i,Math.min(j+1,n))});i=j+1;continue;}
     if(c==="#"&&(i===0||s.charAt(i-1)==="\n")){var e3=s.indexOf("\n",i);if(e3<0)e3=n;toks.push({t:"p",v:s.slice(i,e3).trim()});i=e3;continue;}
     var mo=s.slice(i).match(/^(===|!==|==|!=|<=|>=|&&|\|\||\+\+|--|\+=|-=|\*=|\/=|%=|->|::|=>|<<|>>|\.\.\.)/);
     if(mo){toks.push({t:"o",v:mo[0]});i+=mo[0].length;continue;}
     var mw=s.slice(i).match(/^[A-Za-z_$][\w$]*|^\d[\w.]*/);
     if(mw){toks.push({t:"w",v:mw[0]});i+=mw[0].length;continue;}
     toks.push({t:"y",v:c});i++;
   }
   var out=[],indent=0,par=0,lineStart=true,prev=null;
   function nl(){out.push("\n"+new Array(indent+1).join("  "));lineStart=true;}
   function put(v){out.push(v);lineStart=false;}
   for(var k=0;k<toks.length;k++){
     var tk=toks[k],nx=toks[k+1];
     if(tk.t==="p"){if(!lineStart)nl();put(tk.v);nl();prev=tk;continue;}
     if(tk.v==="{"){if(!lineStart)put(" ");put("{");indent++;nl();prev=tk;continue;}
     if(tk.v==="}"){
       indent=Math.max(0,indent-1);if(!lineStart)nl();put("}");
       if(nx&&(nx.v===";"||nx.v===",")){put(nx.v);k++;nl();}
       else if(nx&&nx.t==="w"&&/^(else|catch|finally|while)$/.test(nx.v))put(" ");
       else nl();
       prev=tk;continue;
     }
     if(tk.v===";"){put(";");if(par>0)put(" ");else nl();prev=tk;continue;}
     if(tk.v==="("){if(prev&&prev.t==="w"&&/^(if|for|while|switch|catch)$/.test(prev.v))put(" ");put("(");par++;prev=tk;continue;}
     if(tk.v===")"){par=Math.max(0,par-1);put(")");prev=tk;continue;}
     if(tk.v===","){put(", ");prev=tk;continue;}
     if(tk.v==="["){put("[");prev=tk;continue;}
     if(tk.v==="]"){put("]");prev=tk;continue;}
     if(tk.t==="o"){
       if(tk.v==="++"||tk.v==="--"){put(tk.v);}
       else{if(!lineStart&&prev&&prev.v!=="(")put(" ");put(tk.v);put(" ");}
       prev=tk;continue;
     }
     if(!lineStart&&prev&&prev.v!=="("&&prev.v!=="."&&prev.v!=="::"&&prev.v!=="->")put(" ");
     put(tk.v);
     if(tk.t==="c")nl();
     prev=tk;
   }
   var body=out.join("").replace(/\n\s*\n+/g,"\n").trim();
   return (prefix?prefix+"\n":"")+body+(suffix?"\n"+suffix:"");
 }},
{id:"scss-format",cat:"Developer",name:"SCSS / LESS Formatter",desc:"Re-indent nested stylesheets — SCSS and LESS: selectors and at-rules opened by braces, one declaration per line, nesting preserved at 2-space steps. Variables, mixins and & selectors pass through untouched.",
 sample:".card{color:#333;.title{font-size:20px;margin:0}&:hover{color:#000}}",
 run:function(inp){
   var s=inp;if(!s.trim())throw new Error("Paste some SCSS or LESS first.");
   var chunks=[],cur="",i=0,n=s.length;
   while(i<n){
     var c=s.charAt(i);
     if(c==='"'||c==="'"){var q=c,j=i+1;while(j<n){if(s.charAt(j)==="\\"){j+=2;continue;}if(s.charAt(j)===q)break;j++;}cur+=s.slice(i,Math.min(j+1,n));i=j+1;continue;}
     if(c==="/"&&s.charAt(i+1)==="*"){var e=s.indexOf("*/",i+2);if(e<0)e=n-2;cur+=s.slice(i,e+2);i=e+2;continue;}
     if(c==="/"&&s.charAt(i+1)==="/"&&(i===0||s.charAt(i-1)!==":")){var e2=s.indexOf("\n",i);if(e2<0)e2=n;chunks.push({k:"raw",v:s.slice(i,e2).trim()});i=e2;continue;}
     if(c==="{"||c==="}"||c===";"){chunks.push({k:c,v:cur});cur="";i++;continue;}
     cur+=c;i++;
   }
   if(cur.trim())chunks.push({k:";",v:cur});
   var out=[],indent=0;
   function normDecl(t){return t.replace(/\s+/g," ").replace(/\s*:\s*/,": ").replace(/\s*,\s*/g,", ").trim();}
   chunks.forEach(function(ch){
     var pad=new Array(indent+1).join("  "),txt=ch.v.replace(/\s+/g," ").trim();
     if(ch.k==="{"){out.push(pad+txt+" {");indent++;}
     else if(ch.k==="}"){indent=Math.max(0,indent-1);if(txt)out.push(new Array(indent+2).join(" ")+normDecl(txt)+";");out.push(new Array(indent+1).join("  ")+"}");}
     else if(ch.k==="raw"){out.push(pad+ch.v);}
     else if(txt)out.push(pad+normDecl(txt)+";");
   });
   return out.join("\n");
 }},
{id:"python-format-basic",cat:"Developer",name:"Python Formatter (Basic — Whitespace Only)",desc:"PEP 8 whitespace hygiene for Python: leading tabs become 4 spaces, trailing spaces are trimmed, runs of blank lines collapse to two, and top-level defs and classes get their two blank lines. It never re-indents code — in Python indentation is meaning, so a formatter that guesses at it would break programs. Triple-quoted strings are left alone. For the full Ruff formatter and linter, use Python Formatter & Linter (Ruff) — it downloads its engine on the first run; this basic tool stays instant and needs no download.",
 sample:"import os\n\n\n\ndef greet(name):\n\treturn 'Hello, ' + name   \n\n\nprint(greet('Asha'))",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some Python first.");
   var lines=inp.split("\n"),out=[],inStr=false,strMark="";
   function pushBlank(count){for(var b=0;b<count;b++)out.push("");}
   for(var i=0;i<lines.length;i++){
     var raw=lines[i];
     var line=raw.replace(/\t/g,"    ").replace(/\s+$/,"");
     var trimmed=line.trim();
     var startsTop=/^(def |class |@)/.test(line)&&!/^ /.test(line);
     if(!inStr&&startsTop&&/^(def |class )/.test(line)&&out.length){
       var blanks=0;while(out.length&&out[out.length-1]===""){out.pop();blanks++;}
       var prevLine=out[out.length-1]||"";
       if(!/^(@|import |from )/.test(prevLine))pushBlank(2);else pushBlank(blanks);
     }
     if(trimmed===""){if(out.length&&out[out.length-1]!=="")out.push("");continue;}
     out.push(line);
     var scan=line,occ=0,p1=scan.indexOf('"""'),p2=scan.indexOf("'''");
     var mark=p1>=0&&p2>=0?(p1<p2?'"""':"'''"):(p1>=0?'"""':(p2>=0?"'''":null));
     if(mark){var rest=scan.split(mark).length-1;if(rest%2===1){if(!inStr){inStr=true;strMark=mark;}else if(strMark===mark)inStr=false;}}
   }
   while(out.length&&out[out.length-1]==="")out.pop();
   var res=out.join("\n");
   var collapsed=res.replace(/\n{4,}/g,"\n\n\n");
   return collapsed+"\n\n-- whitespace only: leading tabs expanded, trailing spaces trimmed, blank runs capped at two, top-level defs/classes separated by two blank lines. Indentation of code lines was not touched.";
 }}
);
var SPX={};
SPX._rc=[0x0000000000000001n,0x0000000000008082n,0x800000000000808an,0x8000000080008000n,0x000000000000808bn,0x0000000080000001n,0x8000000080008081n,0x8000000000008009n,0x000000000000008an,0x0000000000000088n,0x0000000080008009n,0x000000008000000an,0x000000008000808bn,0x800000000000008bn,0x8000000000008089n,0x8000000000008003n,0x8000000000008002n,0x8000000000000080n,0x000000000000800an,0x800000008000000an,0x8000000080008081n,0x8000000000008080n,0x0000000080000001n,0x8000000080008008n];
SPX._rr=[[0,36,3,41,18],[1,44,10,45,2],[62,6,43,15,61],[28,55,25,21,56],[27,20,39,8,14]];
SPX._mask=(1n<<64n)-1n;
SPX._rotl=function(v,n){if(n===0)return v;var b=BigInt(n);return ((v<<b)|(v>>(64n-b)))&SPX._mask;};
SPX._keccakF=function(A){
  for(var round=0;round<24;round++){
    var C=[],D=[],x,y;
    for(x=0;x<5;x++)C[x]=A[x]^A[x+5]^A[x+10]^A[x+15]^A[x+20];
    for(x=0;x<5;x++)D[x]=C[(x+4)%5]^SPX._rotl(C[(x+1)%5],1);
    for(y=0;y<5;y++)for(x=0;x<5;x++)A[x+5*y]^=D[x];
    var B=new Array(25);
    for(y=0;y<5;y++)for(x=0;x<5;x++)B[y+5*((2*x+3*y)%5)]=SPX._rotl(A[x+5*y],SPX._rr[x][y]);
    for(y=0;y<5;y++)for(x=0;x<5;x++)A[x+5*y]=B[x+5*y]^((~B[(x+1)%5+5*y])&B[(x+2)%5+5*y]);
    A[0]^=SPX._rc[round];
  }
};
SPX.keccak=function(bytes,rate,suffix,outLen){
  var A=[],i;for(i=0;i<25;i++)A.push(0n);
  function absorb(block){for(var j=0;j<block.length;j++){A[(j/8)|0]^=BigInt(block[j])<<BigInt(8*(j%8));}SPX._keccakF(A);}
  var off=0;
  while(off+rate<=bytes.length){absorb(bytes.subarray(off,off+rate));off+=rate;}
  var last=new Uint8Array(rate);last.set(bytes.subarray(off));
  last[bytes.length-off]^=suffix;last[rate-1]^=0x80;absorb(last);
  var out=new Uint8Array(outLen),o=0;
  while(o<outLen){for(var j2=0;j2<rate&&o<outLen;j2++){out[o++]=Number((A[(j2/8)|0]>>BigInt(8*(j2%8)))&0xffn);}if(o<outLen)SPX._keccakF(A);}
  return out;
};
SPX.hex=function(bytes){return Array.prototype.map.call(bytes,function(b){return b.toString(16).padStart(2,"0");}).join("");};
SPX.sha3=function(text,variant){
  var bytes=new TextEncoder().encode(text);
  var conf={"sha3-224":[144,28],"sha3-256":[136,32],"sha3-384":[104,48],"sha3-512":[72,64]}[variant];
  return SPX.hex(SPX.keccak(bytes,conf[0],0x06,conf[1]));
};
SPX.shake=function(text,variant,outBits){
  var bytes=new TextEncoder().encode(text);
  return SPX.hex(SPX.keccak(bytes,variant==="shake128"?168:136,0x1f,Math.max(1,Math.ceil(outBits/8))));
};
SPX._mdPad=function(bytes){
  var ml=bytes.length,withOne=ml+1;
  var padLen=(withOne%64<=56)?(56-(withOne%64)):(120-(withOne%64));
  var total=withOne+padLen+8,buf=new Uint8Array(total);
  buf.set(bytes);buf[ml]=0x80;
  var bitLen=ml*8;
  for(var i=0;i<8;i++)buf[total-8+i]=Math.floor(bitLen/Math.pow(2,8*i))%256;
  return buf;
};
SPX._wordsLE=function(buf){var w=[];for(var i=0;i<buf.length;i+=4)w.push((buf[i]|(buf[i+1]<<8)|(buf[i+2]<<16)|(buf[i+3]<<24))>>>0);return w;};
SPX._hexWords=function(words){return words.map(function(w){var s="";for(var i=0;i<4;i++)s+=((w>>>(8*i))&0xff).toString(16).padStart(2,"0");return s;}).join("");};
SPX._rotl32=function(v,n){return ((v<<n)|(v>>>(32-n)))>>>0;};
SPX._md5K=[];
for(var _ki=0;_ki<64;_ki++)SPX._md5K.push(Math.floor(Math.abs(Math.sin(_ki+1))*4294967296)>>>0);
SPX.md5Bytes=function(bytes){
  var S=[7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  var w=SPX._wordsLE(SPX._mdPad(bytes));
  var a0=0x67452301,b0=0xefcdab89,c0=0x98badcfe,d0=0x10325476;
  for(var off=0;off<w.length;off+=16){
    var a=a0,b=b0,c=c0,d=d0;
    for(var i=0;i<64;i++){
      var f,g;
      if(i<16){f=(b&c)|(~b&d);g=i;}
      else if(i<32){f=(d&b)|(~d&c);g=(5*i+1)%16;}
      else if(i<48){f=b^c^d;g=(3*i+5)%16;}
      else{f=c^(b|~d);g=(7*i)%16;}
      var tmp=d;d=c;c=b;
      b=(b+SPX._rotl32((a+f+SPX._md5K[i]+w[off+g])>>>0,S[i]))>>>0;
      a=tmp;
    }
    a0=(a0+a)>>>0;b0=(b0+b)>>>0;c0=(c0+c)>>>0;d0=(d0+d)>>>0;
  }
  return SPX._hexWords([a0,b0,c0,d0]);
};
SPX.md5=function(text){return SPX.md5Bytes(new TextEncoder().encode(text));};
SPX.md5Raw=function(bytes){
  var hex=SPX.md5Bytes(bytes),out=new Uint8Array(16);
  for(var i=0;i<16;i++)out[i]=parseInt(hex.substr(i*2,2),16);
  return out;
};
SPX.md4Bytes=function(bytes){
  var w=SPX._wordsLE(SPX._mdPad(bytes));
  function F(x,y,z){return (x&y)|(~x&z);}
  function G(x,y,z){return (x&y)|(x&z)|(y&z);}
  function H(x,y,z){return x^y^z;}
  var ord2=[0,4,8,12,1,5,9,13,2,6,10,14,3,7,11,15];
  var ord3=[0,8,4,12,2,10,6,14,1,9,5,13,3,11,7,15];
  var s1=[3,7,11,19],s2=[3,5,9,13],s3=[3,9,11,15];
  var a0=0x67452301,b0=0xefcdab89,c0=0x98badcfe,d0=0x10325476;
  for(var off=0;off<w.length;off+=16){
    var v=[a0,b0,c0,d0];
    function step(fn,wordIdx,stepNum,s,add){
      var t=[0,3,2,1][stepNum%4];
      v[t]=(v[t]+fn(v[(t+1)%4],v[(t+2)%4],v[(t+3)%4])+w[off+wordIdx]+add)>>>0;
      v[t]=SPX._rotl32(v[t],s);
    }
    for(var i=0;i<16;i++)step(F,i,i,s1[i%4],0);
    for(var j=0;j<16;j++)step(G,ord2[j],j,s2[j%4],0x5a827999);
    for(var k=0;k<16;k++)step(H,ord3[k],k,s3[k%4],0x6ed9eba1);
    a0=(a0+v[0])>>>0;b0=(b0+v[1])>>>0;c0=(c0+v[2])>>>0;d0=(d0+v[3])>>>0;
  }
  return SPX._hexWords([a0,b0,c0,d0]);
};
SPX.ntlm=function(password){
  var b=new Uint8Array(password.length*2);
  for(var i=0;i<password.length;i++){var c=password.charCodeAt(i);b[i*2]=c&0xff;b[i*2+1]=(c>>8)&0xff;}
  return SPX.md4Bytes(b).toUpperCase();
};
SPX.crc16=function(bytes,variant){
  var crc=0xffff,i,j;
  if(variant==="modbus"){
    for(i=0;i<bytes.length;i++){crc^=bytes[i];for(j=0;j<8;j++)crc=(crc&1)?((crc>>>1)^0xa001):(crc>>>1);}
  }else{
    for(i=0;i<bytes.length;i++){crc^=(bytes[i]<<8);for(j=0;j<8;j++)crc=(crc&0x8000)?(((crc<<1)^0x1021)&0xffff):((crc<<1)&0xffff);}
  }
  return crc&0xffff;
};
SPX.adler32=function(bytes){
  var a=1,b=0;
  for(var i=0;i<bytes.length;i++){a=(a+bytes[i])%65521;b=(b+a)%65521;}
  return ((b<<16)|a)>>>0;
};
SPX._itoa="./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
SPX._encode64=function(input,count){
  var out="",i=0;
  do{
    var v=input[i++];
    out+=SPX._itoa.charAt(v&0x3f);
    if(i<count)v|=input[i]<<8;
    out+=SPX._itoa.charAt((v>>6)&0x3f);
    if(i++>=count)break;
    if(i<count)v|=input[i]<<16;
    out+=SPX._itoa.charAt((v>>12)&0x3f);
    if(i++>=count)break;
    out+=SPX._itoa.charAt((v>>18)&0x3f);
  }while(i<count);
  return out;
};
SPX.phpassCrypt=function(password,setting){
  if(setting.indexOf("$P$")!==0&&setting.indexOf("$H$")!==0)return null;
  var countLog2=SPX._itoa.indexOf(setting.charAt(3));
  if(countLog2<7||countLog2>30)return null;
  var salt=setting.slice(4,12);
  if(salt.length!==8)return null;
  var count=1<<countLog2;
  var pw=new TextEncoder().encode(password),sb=new TextEncoder().encode(salt);
  var both=new Uint8Array(sb.length+pw.length);both.set(sb);both.set(pw,sb.length);
  var hash=SPX.md5Raw(both);
  do{
    var nb=new Uint8Array(hash.length+pw.length);nb.set(hash);nb.set(pw,hash.length);
    hash=SPX.md5Raw(nb);
  }while(--count);
  return setting.slice(0,12)+SPX._encode64(hash,16);
};
SPX.phpassHash=function(password){
  var rnd=new Uint8Array(6);
  if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(rnd);
  else for(var i=0;i<6;i++)rnd[i]=Math.floor(Math.random()*256);
  return SPX.phpassCrypt(password,"$P$"+SPX._itoa.charAt(13)+SPX._encode64(rnd,6));
};
SPX._punyAdapt=function(delta,numPoints,first){
  var base=36,tmin=1,tmax=26,skew=38,damp=700;
  delta=first?Math.floor(delta/damp):Math.floor(delta/2);
  delta+=Math.floor(delta/numPoints);
  var k=0;
  while(delta>Math.floor((base-tmin)*tmax/2)){delta=Math.floor(delta/(base-tmin));k+=base;}
  return k+Math.floor((base-tmin+1)*delta/(delta+skew));
};
SPX.punyEncode=function(input){
  var base=36,tmin=1,tmax=26,initBias=72;
  function digit(d){return d<26?String.fromCharCode(97+d):String.fromCharCode(48+d-26);}
  var output=[],n=128,delta=0,bias=initBias;
  var cps=Array.from(input);
  cps.forEach(function(ch){if(ch.codePointAt(0)<0x80)output.push(ch);});
  var b=output.length,h=b;
  if(b>0&&h<cps.length)output.push("-");
  while(h<cps.length){
    var m=Infinity;
    cps.forEach(function(ch){var cp=ch.codePointAt(0);if(cp>=n&&cp<m)m=cp;});
    delta+=(m-n)*(h+1);n=m;
    for(var i=0;i<cps.length;i++){
      var cp=cps[i].codePointAt(0);
      if(cp<n)delta++;
      else if(cp===n){
        var q=delta;
        for(var k=base;;k+=base){
          var t=k<=bias?tmin:(k>=bias+tmax?tmax:k-bias);
          if(q<t)break;
          output.push(digit(t+(q-t)%(base-t)));
          q=Math.floor((q-t)/(base-t));
        }
        output.push(digit(q));
        bias=SPX._punyAdapt(delta,h+1,h===b);
        delta=0;h++;
      }
    }
    delta++;n++;
  }
  return output.join("");
};
SPX.punyDecode=function(input){
  var base=36,tmin=1,tmax=26,initBias=72;
  function value(ch){
    var c=ch.charCodeAt(0);
    if(c>=97&&c<=122)return c-97;
    if(c>=65&&c<=90)return c-65;
    if(c>=48&&c<=57)return c-48+26;
    throw new Error("Invalid punycode character: "+ch);
  }
  var output=[],n=128,idx=0,bias=initBias;
  var dpos=input.lastIndexOf("-"),enc="",i;
  if(dpos>=0){for(i=0;i<dpos;i++)output.push(input.charAt(i));enc=input.slice(dpos+1);}
  else enc=input;
  var pos=0;
  while(pos<enc.length){
    var oldi=idx,w=1;
    for(var k=base;;k+=base){
      if(pos>=enc.length)throw new Error("Truncated punycode.");
      var dig=value(enc.charAt(pos++));
      idx+=dig*w;
      var t=k<=bias?tmin:(k>=bias+tmax?tmax:k-bias);
      if(dig<t)break;
      w*=base-t;
    }
    var outLen=output.length+1;
    bias=SPX._punyAdapt(idx-oldi,outLen,oldi===0);
    n+=Math.floor(idx/outLen);
    idx=idx%outLen;
    output.splice(idx,0,String.fromCodePoint(n));
    idx++;
  }
  return output.join("");
};
SPX.bmpBytes=function(rgba,w,h){
  var rowSize=Math.floor((24*w+31)/32)*4;
  var imgSize=rowSize*h,fileSize=54+imgSize;
  var buf=new Uint8Array(fileSize),dv=new DataView(buf.buffer);
  buf[0]=0x42;buf[1]=0x4d;
  dv.setUint32(2,fileSize,true);dv.setUint32(10,54,true);
  dv.setUint32(14,40,true);dv.setInt32(18,w,true);dv.setInt32(22,h,true);
  dv.setUint16(26,1,true);dv.setUint16(28,24,true);dv.setUint32(34,imgSize,true);
  for(var y=0;y<h;y++){
    var srcRow=h-1-y,dst=54+y*rowSize;
    for(var x=0;x<w;x++){
      var si=(srcRow*w+x)*4,di=dst+x*3;
      buf[di]=rgba[si+2];buf[di+1]=rgba[si+1];buf[di+2]=rgba[si];
    }
  }
  return buf;
};
SPX.yamlScalar=function(v){
  v=v.trim();
  if(v===""||v==="~"||v==="null")return null;
  if(v==="true"||v==="True")return true;
  if(v==="false"||v==="False")return false;
  if(/^-?\d+$/.test(v))return parseInt(v,10);
  if(/^-?\d*\.\d+$/.test(v))return parseFloat(v);
  if(v.length>=2&&((v.charAt(0)==='"'&&v.charAt(v.length-1)==='"')||(v.charAt(0)==="'"&&v.charAt(v.length-1)==="'"))){
    var inner=v.slice(1,-1);
    return v.charAt(0)==='"'?inner.replace(/\\n/g,"\n").replace(/\\t/g,"\t").replace(/\\"/g,'"').replace(/\\\\/g,"\\"):inner.replace(/''/g,"'");
  }
  if(v.charAt(0)==="["&&v.charAt(v.length-1)==="]"){
    var innerF=v.slice(1,-1).trim();
    if(!innerF)return [];
    return innerF.split(",").map(function(x){return SPX.yamlScalar(x);});
  }
  if(v.charAt(0)==="{"&&v.charAt(v.length-1)==="}"){
    var innerM=v.slice(1,-1).trim(),obj={};
    if(!innerM)return obj;
    innerM.split(",").forEach(function(pair){
      var ci=pair.indexOf(":");
      if(ci>0)obj[pair.slice(0,ci).trim()]=SPX.yamlScalar(pair.slice(ci+1));
    });
    return obj;
  }
  return v;
};
SPX.parseYAML=function(text){
  var rawLines=String(text).replace(/\r\n?/g,"\n").split("\n"),lines=[],i;
  for(i=0;i<rawLines.length;i++){
    var raw=rawLines[i];
    if(/^\s*$/.test(raw)||/^\s*#/.test(raw))continue;
    if(/^\t/.test(raw))throw new Error("Line "+(i+1)+": tabs cannot indent YAML — use spaces.");
    var ind=raw.match(/^ */)[0].length;
    lines.push({ind:ind,txt:raw.trim(),n:i+1});
  }
  if(!lines.length)throw new Error("Nothing to parse — the YAML is empty.");
  var pos={i:0};
  function peek(){return lines[pos.i];}
  function parseBlock(indent){
    var first=peek();
    if(!first||first.ind<indent)return null;
    if(first.txt.indexOf("- ")===0||first.txt==="-"){
      var arr=[];
      while(pos.i<lines.length&&lines[pos.i].ind===indent&&(lines[pos.i].txt.indexOf("- ")===0||lines[pos.i].txt==="-")){
        var ln=lines[pos.i],rest=ln.txt==="-"?"":ln.txt.slice(2);
        pos.i++;
        if(rest===""){
          arr.push(parseBlock(indent+1));
        }else if(/^[^:\s][^:]*:(\s|$)/.test(rest)){
          // inline map start inside a list item
          var itemIndent=indent+2;
          var synth={ind:itemIndent,txt:rest,n:ln.n};
          lines.splice(pos.i,0,synth);
          arr.push(parseBlock(itemIndent));
        }else{
          arr.push(SPX.yamlScalar(rest));
        }
      }
      return arr;
    }
    if(/^[^:\s][^:]*:(\s|$)/.test(first.txt)||first.txt.indexOf(":")>0){
      var obj={};
      while(pos.i<lines.length&&lines[pos.i].ind===indent&&lines[pos.i].txt.indexOf("- ")!==0){
        var ln2=lines[pos.i];
        var ci=ln2.txt.indexOf(":");
        if(ci<0)throw new Error("Line "+ln2.n+": expected 'key: value'.");
        var key=ln2.txt.slice(0,ci).trim();
        if(key.length>=2&&((key.charAt(0)==='"'&&key.charAt(key.length-1)==='"')||(key.charAt(0)==="'"&&key.charAt(key.length-1)==="'")))key=key.slice(1,-1);
        var val=ln2.txt.slice(ci+1).trim();
        pos.i++;
        if(val===""){
          var nxt=peek();
          obj[key]=(nxt&&nxt.ind>indent)?parseBlock(nxt.ind):null;
        }else if(val==="|"||val===">"||val==="|-"||val===">-"){
          var parts=[];
          while(pos.i<lines.length&&lines[pos.i].ind>indent){parts.push(lines[pos.i].txt);pos.i++;}
          obj[key]=parts.join(val.charAt(0)===">"?" ":"\n");
        }else{
          obj[key]=SPX.yamlScalar(val);
        }
      }
      return obj;
    }
    var scalarLines=[];
    while(pos.i<lines.length&&lines[pos.i].ind===indent){scalarLines.push(lines[pos.i].txt);pos.i++;}
    if(scalarLines.length===1)return SPX.yamlScalar(scalarLines[0]);
    return scalarLines.join("\n");
  }
  var result=parseBlock(lines[0].ind);
  if(pos.i<lines.length)throw new Error("Line "+lines[pos.i].n+": could not parse from here — check the indentation.");
  return result;
};
SPX.xmlToObj=function(xmlText){
  var doc=new DOMParser().parseFromString(String(xmlText).trim(),"text/xml");
  if(doc.getElementsByTagName("parsererror").length)throw new Error("That is not valid XML — check for unclosed tags or unescaped & characters.");
  function typed(s){
    if(/^-?\d+$/.test(s))return parseInt(s,10);
    if(/^-?\d*\.\d+$/.test(s))return parseFloat(s);
    if(s==="true")return true; if(s==="false")return false;
    return s;
  }
  function el2obj(el){
    var kids=[],i;
    for(i=0;i<el.childNodes.length;i++)if(el.childNodes[i].nodeType===1)kids.push(el.childNodes[i]);
    var text="";
    for(i=0;i<el.childNodes.length;i++)if(el.childNodes[i].nodeType===3)text+=el.childNodes[i].nodeValue;
    text=text.trim();
    if(!kids.length&&!el.attributes.length)return typed(text);
    var obj={};
    for(i=0;i<el.attributes.length;i++)obj["@"+el.attributes[i].name]=typed(el.attributes[i].value);
    var groups={};
    kids.forEach(function(k){(groups[k.tagName]=groups[k.tagName]||[]).push(el2obj(k));});
    Object.keys(groups).forEach(function(k){obj[k]=groups[k].length===1?groups[k][0]:groups[k];});
    if(text)obj["#text"]=typed(text);
    return obj;
  }
  var root=doc.documentElement,out={};
  out[root.tagName]=el2obj(root);
  return out;
};
SPX.schemaOf=function(v){
  if(v===null||v===undefined)return {t:"null"};
  if(Array.isArray(v)){
    var item={t:"any"};
    for(var i=0;i<v.length;i++){if(v[i]!==null&&v[i]!==undefined){item=SPX.schemaOf(v[i]);break;}}
    return {t:"array",items:item};
  }
  if(typeof v==="object"){
    var props={};
    Object.keys(v).forEach(function(k){props[k]=SPX.schemaOf(v[k]);});
    return {t:"object",props:props};
  }
  if(typeof v==="number")return {t:(v%1===0)?"int":"float"};
  if(typeof v==="boolean")return {t:"bool"};
  return {t:"string"};
};
SPX.pascal=function(s){
  var p=String(s).replace(/^@/,"").split(/[^a-zA-Z0-9]+/).filter(Boolean).map(function(w){return w.charAt(0).toUpperCase()+w.slice(1);}).join("");
  if(!p)p="Item";
  if(/^\d/.test(p))p="N"+p;
  return p;
};
SPX.camel=function(s){
  var p=SPX.pascal(s);
  return p.charAt(0).toLowerCase()+p.slice(1);
};
SPX.codegen=function(rootValue,lang,rootName){
  var rootSchema=SPX.schemaOf(rootValue);
  if(rootSchema.t==="array"&&rootSchema.items&&rootSchema.items.t==="object")rootSchema=rootSchema.items;
  if(rootSchema.t!=="object")throw new Error("The top level needs to be an object (or an array of objects) to generate classes from.");
  var classes=[],seen={};
  function collect(schema,name){
    if(seen[name])return;
    seen[name]=1;
    var fields=Object.keys(schema.props).map(function(k){
      var fs=schema.props[k],className=null,inner=fs;
      if(fs.t==="array")inner=fs.items||{t:"any"};
      if(inner.t==="object"){className=SPX.pascal(k);collect(inner,className);}
      return {key:k,schema:fs,className:className};
    });
    classes.push({name:name,fields:fields});
  }
  collect(rootSchema,rootName||"Root");
  function typeOf(f,scalar,arr){
    var s=f.schema;
    if(s.t==="array"){
      var inner=s.items||{t:"any"};
      var it=inner.t==="object"?(f.className||"Item"):scalar(inner.t);
      return arr(it);
    }
    if(s.t==="object")return f.className||"Item";
    return scalar(s.t);
  }
  var out=[],ci,fi,f;
  if(lang==="jsonschema"){
    function toSchema(s){
      if(s.t==="object"){var pr={};Object.keys(s.props).forEach(function(k){pr[k]=toSchema(s.props[k]);});return {type:"object",properties:pr};}
      if(s.t==="array")return {type:"array",items:toSchema(s.items||{t:"any"})};
      if(s.t==="int")return {type:"integer"};
      if(s.t==="float")return {type:"number"};
      if(s.t==="bool")return {type:"boolean"};
      if(s.t==="null")return {type:"null"};
      if(s.t==="string")return {type:"string"};
      return {};
    }
    return JSON.stringify(toSchema(SPX.schemaOf(rootValue)),null,2);
  }
  if(lang==="java"){
    var scJ=function(t){return {string:"String",int:"long",float:"double",bool:"boolean",null:"Object",any:"Object"}[t];};
    for(ci=0;ci<classes.length;ci++){
      out.push("public class "+classes[ci].name+" {");
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push("    public "+typeOf(f,scJ,function(it){return "java.util.List<"+it+">";})+" "+SPX.camel(f.key)+";");}
      out.push("}","");
    }
  }
  if(lang==="csharp"){
    var scC=function(t){return {string:"string",int:"long",float:"double",bool:"bool",null:"object",any:"object"}[t];};
    out.push("using System.Collections.Generic;","");
    for(ci=0;ci<classes.length;ci++){
      out.push("public class "+classes[ci].name,"{");
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push("    public "+typeOf(f,scC,function(it){return "List<"+it+">";})+" "+SPX.pascal(f.key)+" { get; set; }");}
      out.push("}","");
    }
  }
  if(lang==="dart"){
    var scD=function(t){return {string:"String",int:"int",float:"double",bool:"bool",null:"dynamic",any:"dynamic"}[t];};
    for(ci=0;ci<classes.length;ci++){
      out.push("class "+classes[ci].name+" {");
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push("  final "+typeOf(f,scD,function(it){return "List<"+it+">";})+" "+SPX.camel(f.key)+";");}
      out.push("");
      out.push("  "+classes[ci].name+"({"+classes[ci].fields.map(function(f2){return "required this."+SPX.camel(f2.key);}).join(", ")+"});");
      out.push("}","");
    }
  }
  if(lang==="objc"){
    var scO=function(t){return {string:"NSString *",int:"NSNumber *",float:"NSNumber *",bool:"BOOL",null:"id",any:"id"}[t];};
    for(ci=0;ci<classes.length;ci++){
      out.push("@interface "+classes[ci].name+" : NSObject");
      for(fi=0;fi<classes[ci].fields.length;fi++){
        f=classes[ci].fields[fi];
        var ot=typeOf(f,scO,function(){return "NSArray *";});
        if(ot.slice(-1)!=="*"&&ot!=="BOOL")ot+=" *";
        var isScalar=(ot==="BOOL");
        out.push("@property (nonatomic, "+(isScalar?"assign":"strong")+") "+ot+(ot.slice(-1)==="*"?"":" ")+SPX.camel(f.key)+";");
      }
      out.push("@end","");
    }
  }
  if(lang==="javascript"){
    var scJs=function(t){return {string:"string",int:"number",float:"number",bool:"boolean",null:"null",any:"*"}[t];};
    for(ci=0;ci<classes.length;ci++){
      out.push("/**"," * @typedef {Object} "+classes[ci].name);
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push(" * @property {"+typeOf(f,scJs,function(it){return it+"[]";})+"} "+SPX.camel(f.key));}
      out.push(" */","");
      out.push("class "+classes[ci].name+" {");
      out.push("  constructor(data) {");
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push("    this."+SPX.camel(f.key)+" = data."+f.key+";");}
      out.push("  }","}","");
    }
  }
  if(lang==="python"){
    var scP=function(t){return {string:"str",int:"int",float:"float",bool:"bool",null:"Optional[Any]",any:"Any"}[t];};
    out.push("from dataclasses import dataclass","from typing import Any, List, Optional","","");
    for(ci=0;ci<classes.length;ci++){
      out.push("@dataclass","class "+classes[ci].name+":");
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push("    "+f.key.replace(/^@/,"attr_")+": "+typeOf(f,scP,function(it){return "List["+it+"]";}));}
      out.push("","");
    }
  }
  if(lang==="go"){
    var scG=function(t){return {string:"string",int:"int64",float:"float64",bool:"bool",null:"interface{}",any:"interface{}"}[t];};
    out.push("package main","");
    for(ci=0;ci<classes.length;ci++){
      out.push("type "+classes[ci].name+" struct {");
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push("\t"+SPX.pascal(f.key)+" "+typeOf(f,scG,function(it){return "[]"+it;})+" `json:\""+f.key+"\"`");}
      out.push("}","");
    }
  }
  if(lang==="typescript"){
    var scT=function(t){return {string:"string",int:"number",float:"number",bool:"boolean",null:"null",any:"unknown"}[t];};
    for(ci=0;ci<classes.length;ci++){
      out.push("export interface "+classes[ci].name+" {");
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push("  "+(/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(f.key)?f.key:JSON.stringify(f.key))+": "+typeOf(f,scT,function(it){return it+"[]";})+";");}
      out.push("}","");
    }
  }
  return out.join("\n").replace(/\n{3,}/g,"\n\n").trim();
};
SPX.textToPdfBytes=async function(lines,title){
  if(typeof PDFLib==="undefined")throw new Error("The PDF library didn't load — check your connection and reload.");
  var doc=await PDFLib.PDFDocument.create();
  var font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
  var wrapped=[];
  lines.forEach(function(p){
    var s=typeof pdfSafeText==="function"?pdfSafeText(p):(typeof pdfWinAnsiSafe==="function"?pdfWinAnsiSafe(p):String(p==null?"":p).replace(/[^\x20-\x7E\xA0-\xFF]/g,"?"));
    if(s.length===0){wrapped.push("");return;}
    while(s.length>92){var cut=s.lastIndexOf(" ",92);if(cut<30)cut=92;wrapped.push(s.slice(0,cut));s=s.slice(cut).replace(/^\s+/,"");}
    wrapped.push(s);
  });
  var perPage=46;
  for(var i=0;i<wrapped.length||i===0;i+=perPage){
    var page=doc.addPage([595,842]);
    var chunk=wrapped.slice(i,i+perPage);
    chunk.forEach(function(ln,j){if(ln)page.drawText(ln,{x:48,y:842-64-j*16,size:10.5,font:font,color:PDFLib.rgb(0.1,0.1,0.1)});});
    if(title&&i===0)page.drawText("",{x:48,y:800,size:1,font:font});
  }
  if(title)doc.setTitle(typeof pdfSafeText==="function"?pdfSafeText(title):String(title));
  var outBytes=await doc.save();
  return typeof verifyPdfBytes==="function"?verifyPdfBytes(outBytes):outBytes;
};
TOOLS.push(
{id:"sha3-hash",cat:"Developer",name:"SHA-3 & SHAKE Hash Generator",desc:"SHA3-224 / 256 / 384 / 512 and the SHAKE128 / SHAKE256 extendable-output functions (FIPS 202), computed by a Keccak implementation written for this hub and checked against the standard test vectors. The Hash Generator covers SHA-1 / 256 / 512; this one covers the SHA-3 family your browser's crypto API does not expose.",
 sample:"data-engineer-hub",
 extras:'<div class="row"><div><label class="f" for="sh3Alg">Algorithm</label><select id="sh3Alg"><option value="sha3-256">SHA3-256</option><option value="sha3-224">SHA3-224</option><option value="sha3-384">SHA3-384</option><option value="sha3-512">SHA3-512</option><option value="shake128">SHAKE128</option><option value="shake256">SHAKE256</option></select></div><div><label class="f" for="sh3Bits">SHAKE output length (bits)</label><input type="number" id="sh3Bits" value="256" min="8" max="4096" step="8"></div></div>',
 run:function(inp){
   var alg=($("sh3Alg")&&$("sh3Alg").value)||"sha3-256";
   if(alg==="shake128"||alg==="shake256"){
     var bits=Math.min(4096,Math.max(8,parseInt(($("sh3Bits")&&$("sh3Bits").value)||"256",10)||256));
     return alg.toUpperCase()+" ("+bits+" bits):\n"+SPX.shake(inp,alg,bits);
   }
   return alg.toUpperCase()+":\n"+SPX.sha3(inp,alg);
 }},
{id:"legacy-hash",cat:"Developer",name:"Legacy Hashes — MD5 · MD4 · NTLM · CRC-16",desc:"The older digests other tools still ask for: MD5 (RFC 1321) and MD4 (RFC 1320) implemented here and checked against the RFC test suites, NTLM (MD4 of the UTF-16LE password — the Windows hash), CRC-16 in CCITT-FALSE and MODBUS flavours, Adler-32, and a plain byte-sum checksum. Not included, deliberately: MD2, MD6, Whirlpool and the truncated SHA-512/224 and /256 — no browser crypto API offers them and their constant tables are too easy to get subtly wrong to hand-roll responsibly. MD5 and MD4 are collision-broken: fine for checksums and legacy interop, never for security.",
 sample:"data-engineer-hub",
 run:function(inp){
   var bytes=new TextEncoder().encode(inp);
   function h16(n){return "0x"+n.toString(16).toUpperCase().padStart(4,"0");}
   var sum=0;for(var i=0;i<bytes.length;i++)sum=(sum+bytes[i])&0xffff;
   return ["MD5:        "+SPX.md5Bytes(bytes),
     "MD4:        "+SPX.md4Bytes(bytes),
     "NTLM:       "+SPX.ntlm(inp)+"   (treats the input as a password)",
     "CRC-16 CCITT-FALSE: "+h16(SPX.crc16(bytes,"ccitt")),
     "CRC-16 MODBUS:      "+h16(SPX.crc16(bytes,"modbus")),
     "Adler-32:   0x"+SPX.adler32(bytes).toString(16).toUpperCase().padStart(8,"0"),
     "Byte sum (16-bit): "+h16(sum)].join("\n");
 }},
{id:"wordpress-hash",cat:"Security",name:"WordPress Password Hash (phpass)",desc:"Generate a WordPress portable password hash ($P$…) with the phpass scheme — MD5 stretched over 8192 iterations with a random salt — or verify a password against an existing hash. The implementation here reproduces the published algorithm exactly (it matches the well-known reference test hashes). New WordPress versions prefer bcrypt / Argon2 via password_hash(); phpass is what older installs and migrations still carry.",
 sample:"correct horse battery staple",
 extras:'<div class="row"><div><label class="f" for="wpMode">Action</label><select id="wpMode"><option value="hash">Hash the password</option><option value="verify">Verify against a hash</option></select></div><div><label class="f" for="wpHash">Existing $P$ hash (verify only)</label><input type="text" id="wpHash" value="" placeholder="$P$B…"></div></div>',
 run:function(inp){
   if(!inp)throw new Error("Enter a password first — the input box holds the password, never a hash.");
   var mode=($("wpMode")&&$("wpMode").value)||"hash";
   if(mode==="verify"){
     var stored=(($("wpHash")&&$("wpHash").value)||"").trim();
     if(stored.indexOf("$P$")!==0&&stored.indexOf("$H$")!==0)throw new Error("Paste an existing $P$ (phpass) hash in the second field to verify against.");
     var calc=SPX.phpassCrypt(inp,stored);
     if(!calc)throw new Error("That hash could not be parsed — it may be truncated or not a phpass hash at all.");
     return calc===stored?"MATCH — the password is correct for this hash.":"NO MATCH — the password does not fit this hash.";
   }
   return "WordPress (phpass) hash:\n"+SPX.phpassHash(inp)+"\n\nThe salt is random, so hashing the same password again gives a different string — that is expected; use Verify to check a password against any of them.";
 }},
{id:"gzip-tool",cat:"Developer",name:"Gzip / Zlib — Compress & Decompress",desc:"Compress text to Gzip or Zlib (deflate) and get it back as Base64 — or paste Base64 of a .gz / zlib payload and read the text inside. Uses the browser's own compression streams, so it is the real formats, not a lookalike. Handy for Lambda payloads, CloudWatch log exports and gzipped API bodies.",
 sample:"Nightly ETL finished: 42 tables loaded, 0 failed.",
 extras:'<label class="f" for="gzMode">Action</label><select id="gzMode"><option value="gz-enc">Compress to Gzip → Base64</option><option value="gz-dec">Decompress Gzip (Base64 in)</option><option value="zl-enc">Compress to Zlib → Base64</option><option value="zl-dec">Decompress Zlib (Base64 in)</option></select>',
 run:function(inp){
   if(typeof CompressionStream==="undefined"||typeof DecompressionStream==="undefined")throw new Error("This browser does not expose the Compression Streams API — try a current Chrome, Edge, Firefox or Safari.");
   var mode=($("gzMode")&&$("gzMode").value)||"gz-enc";
   var fmt=mode.indexOf("gz")===0?"gzip":"deflate";
   function b64encode(buf){
     var bytes=new Uint8Array(buf),s="";
     for(var i=0;i<bytes.length;i+=8192)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));
     return btoa(s);
   }
   function b64decode(text){
     var bin=atob(text.replace(/\s+/g,""));
     var bytes=new Uint8Array(bin.length);
     for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
     return bytes;
   }
   async function pipe(bytes,stream){
     var resp=new Response(new Blob([bytes]).stream().pipeThrough(stream));
     return new Uint8Array(await resp.arrayBuffer());
   }
   return (async function(){
     if(mode.slice(3)==="enc"){
       var out=await pipe(new TextEncoder().encode(inp),new CompressionStream(fmt));
       return (fmt==="gzip"?"Gzip":"Zlib")+" compressed: "+inp.length+" chars → "+out.length+" bytes\n\n"+b64encode(out.buffer);
     }
     var raw;
     try{raw=b64decode(inp);}catch(e){throw new Error("The input is not valid Base64 — for decompression, paste the Base64 form of a "+fmt+" payload.");}
     var back;
     try{back=await pipe(raw,new DecompressionStream(fmt));}
     catch(e2){throw new Error("That payload would not decompress as "+fmt+" — check the format matches (Gzip vs Zlib) and the Base64 is complete.");}
     return new TextDecoder().decode(back);
   })();
 }},
{id:"punycode-conv",cat:"Developer",name:"Punycode Converter",desc:"Convert internationalised domain names to and from their xn-- ASCII form (RFC 3492), label by label: bücher.de ⇄ xn--bcher-kva.de. ASCII labels pass through unchanged, exactly as DNS treats them. Paste a whole domain; each label is handled on its own.",
 sample:"bücher.example.de",
 extras:'<label class="check"><input type="checkbox" id="pcDecode"> Decode (xn-- → Unicode) instead of encode</label>',
 run:function(inp){
   var s=inp.trim().toLowerCase();
   if(!s)throw new Error("Enter a domain name first.");
   var labels=s.split(".");
   if($("pcDecode")&&$("pcDecode").checked){
     return labels.map(function(l){
       if(l.indexOf("xn--")===0)return SPX.punyDecode(l.slice(4));
       return l;
     }).join(".");
   }
   return labels.map(function(l){
     if(/^[\x00-\x7F]*$/.test(l))return l;
     return "xn--"+SPX.punyEncode(l);
   }).join(".");
 }},
{id:"js-beautify",cat:"Developer",name:"JavaScript Beautifier",desc:"Re-indent JavaScript that arrives minified or flattened: braces, semicolons and blocks onto their own lines with 2-space indents. Strings, template literals and comments are preserved byte-for-byte (template ${…} expressions are kept as written, not re-formatted). A conservative formatter, not a full parser — deeply metaprogrammed code still deserves a real AST tool.",
 sample:"function total(rows){var s=0;for(var i=0;i<rows.length;i++){if(rows[i].paid){s+=rows[i].amount;}else{s-=1;}}return s;}",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some JavaScript first.");
   var out=[],indent=0,line="",i=0,n=inp.length,paren=0;
   function pushLine(){var t=line.trim();if(t)out.push(new Array(indent+1).join("  ")+t);line="";}
   while(i<n){
     var c=inp.charAt(i);
     if(c==='"'||c==="'"||c==="`"){
       var q=c;var str=c;i++;
       while(i<n){var ch=inp.charAt(i);str+=ch;if(ch==="\\"){if(i+1<n){str+=inp.charAt(i+1);i+=2;continue;}i++;break;}if(ch===q){i++;break;}i++;}
       line+=str;continue;
     }
     if(c==="/"&&inp.charAt(i+1)==="/"){var cm="";while(i<n&&inp.charAt(i)!=="\n"){cm+=inp.charAt(i);i++;}line+=cm;continue;}
     if(c==="/"&&inp.charAt(i+1)==="*"){var cb="";while(i<n&&!(inp.charAt(i)==="*"&&inp.charAt(i+1)==="/")){cb+=inp.charAt(i);i++;}cb+="*/";i+=2;line+=cb;continue;}
     if(c==="("){paren++;line+=c;i++;continue;}
     if(c===")"){paren=Math.max(0,paren-1);line+=c;i++;continue;}
     if(c==="{"){line+=" {";pushLine();indent++;i++;continue;}
     if(c==="}"){pushLine();indent=Math.max(0,indent-1);line="}";i++;
       var rest=inp.slice(i).match(/^\s*(else|catch|finally|while)\b/);
       if(rest){line+=" "+rest[1];i+=rest[0].length;if(inp.charAt(i)==="{"){line+=" {";pushLine();indent++;i++;}}
       else pushLine();
       continue;}
     if(c===";"&&paren===0){line+=";";pushLine();i++;continue;}
     if(/\s/.test(c)){if(line&&!/\s$/.test(line))line+=" ";i++;continue;}
     line+=c;i++;
   }
   pushLine();
   return out.join("\n");
 }},
{id:"js-validate",cat:"Developer",name:"JavaScript Validator",desc:"Static checks on JavaScript without running it: bracket, quote and comment balance from a small token scanner, plus common lint warnings (eval, debugger, ==, var, TODO markers). A full parse needs a JS engine executing the code, which a checker should never do to pasted code — this is the safe static pass, and it says so.",
 sample:"function total(a, b) {\n  var sum = a + b;\n  if (sum == 10) { debugger; }\n  return sum;\n}",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some JavaScript first.");
   var report=[];
   // Token-aware balance scan: strings, template literals, comments and
   // regex-ish slashes are skipped so brackets inside them don't count.
   var stack=[],line=1,i=0,n=inp.length,state="code",err="";
   var pairs={")":"(","]":"[","}":"{"};
   while(i<n&&!err){
     var c=inp[i],c2=inp.substr(i,2);
     if(c==="\n")line++;
     if(state==="code"){
       if(c2==="//"){state="linecomment";i+=2;continue;}
       if(c2==="/*"){state="blockcomment";i+=2;continue;}
       if(c==="'"){state="sq";i++;continue;}
       if(c==='"'){state="dq";i++;continue;}
       if(c==="`"){state="tpl";i++;continue;}
       if(c==="("||c==="["||c==="{")stack.push({ch:c,line:line});
       else if(c===")"||c==="]"||c==="}"){
         var top=stack.pop();
         if(!top||top.ch!==pairs[c])err="Mismatch: '"+c+"' on line "+line+(top?" does not close '"+top.ch+"' from line "+top.line:" has no opener");
       }
       i++;
     }else if(state==="linecomment"){ if(c==="\n")state="code"; i++; }
     else if(state==="blockcomment"){ if(c2==="*/"){state="code";i+=2;} else i++; }
     else if(state==="sq"||state==="dq"||state==="tpl"){
       var q=state==="sq"?"'":(state==="dq"?'"':"`");
       if(c==="\\"){i+=2;continue;}
       if(c===q)state="code";
       else if(c==="\n"&&state!=="tpl")err="Unterminated string before line "+line;
       i++;
     }
   }
   if(!err&&state==="sq"||!err&&state==="dq"||!err&&state==="tpl")err="Unterminated string at end of input";
   if(!err&&state==="blockcomment")err="Unterminated block comment";
   if(!err&&stack.length)err="Unclosed '"+stack[stack.length-1].ch+"' from line "+stack[stack.length-1].line;
   report.push(err?("✗ Balance: "+err):"✓ Balance: brackets, quotes and comments all close cleanly");
   report.push("Note: this is a static pass — Stackpile never executes pasted code to validate it, so runtime-only errors can't be seen here.");
   var warnings=[];
   if(/\beval\s*\(/.test(inp))warnings.push("Uses eval() — a security and tooling red flag.");
   if(/\bdebugger\b/.test(inp))warnings.push("Contains a debugger statement — remove before shipping.");
   if(/(^|[^=!<>])==([^=]|$)/.test(inp))warnings.push("Uses == somewhere — prefer === unless the loose comparison is deliberate.");
   var vars=(inp.match(/\bvar\b/g)||[]).length;
   if(vars)warnings.push(vars+"× var — let / const are usually the better default now.");
   var todos=(inp.match(/TODO|FIXME/g)||[]).length;
   if(todos)warnings.push(todos+"× TODO / FIXME marker(s).");
   var lines=inp.split("\n").length;
   report.push("Lines: "+lines+" · Characters: "+inp.length);
   if(warnings.length){report.push("","Warnings:");warnings.forEach(function(w){report.push(" • "+w);});}
   else report.push("Warnings: none from the static checks.");
   return report.join("\n");
 }},
{id:"js-obfuscate",cat:"Developer",name:"JavaScript Obfuscator (Basic)",desc:"Light obfuscation for a pasted snippet: comments stripped, string literals rewritten as hex escapes, whitespace collapsed. It raises the reading effort, nothing more — anyone determined can undo it in minutes, so never treat obfuscation as protection for secrets. API keys do not belong in client-side code, obfuscated or not.",
 sample:"// greet the user\nvar msg = \"Hello, data team!\";\nconsole.log(msg);",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some JavaScript first.");
   var out="",i=0,n=inp.length;
   while(i<n){
     var c=inp.charAt(i);
     if(c==='"'||c==="'"||c==="`"){
       var q=c,str="",j=i+1;
       while(j<n){var ch=inp.charAt(j);if(ch==="\\"){str+=ch+(inp.charAt(j+1)||"");j+=2;continue;}if(ch===q)break;str+=ch;j++;}
       if(q==="`"){out+=q+str+q;}
       else{
         var decoded;
         try{decoded=q==='"'?JSON.parse('"'+str.replace(/"/g,'\\"')+'"'):str.replace(/\\'/g,"'").replace(/\\\\/g,"\\");}
         catch(e){decoded=str;}
         var enc=Array.prototype.map.call(decoded,function(ch2){var cp=ch2.codePointAt(0);return cp<128?"\\x"+cp.toString(16).padStart(2,"0"):"\\u"+cp.toString(16).padStart(4,"0");}).join("");
         out+='"'+enc+'"';
       }
       i=j+1;continue;
     }
     if(c==="/"&&inp.charAt(i+1)==="/"){while(i<n&&inp.charAt(i)!=="\n")i++;continue;}
     if(c==="/"&&inp.charAt(i+1)==="*"){i+=2;while(i<n&&!(inp.charAt(i)==="*"&&inp.charAt(i+1)==="/"))i++;i+=2;continue;}
     out+=c;i++;
   }
   return out.replace(/\s+/g," ").replace(/\s*([{}();,])\s*/g,"$1").trim();
 }},
{id:"css-validate",cat:"Developer",name:"CSS Validator",desc:"A structural CSS check that runs entirely here: balanced braces with the offending rule named, declarations missing their colon, properties outside the well-known set (likely typos), duplicate properties inside one rule, and empty rules. It validates structure and spelling, not whether a value is legal for its property — that full grammar check is a server-class job.",
 sample:".card { colour: red; margin 10px; padding: 4px; padding: 8px; }\n.empty { }",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some CSS first.");
   var KNOWN="align-content,align-items,align-self,animation,animation-delay,animation-direction,animation-duration,animation-fill-mode,animation-iteration-count,animation-name,aspect-ratio,backdrop-filter,background,background-attachment,background-clip,background-color,background-image,background-origin,background-position,background-repeat,background-size,border,border-bottom,border-bottom-color,border-bottom-left-radius,border-bottom-right-radius,border-bottom-style,border-bottom-width,border-collapse,border-color,border-image,border-left,border-left-color,border-left-style,border-left-width,border-radius,border-right,border-right-color,border-right-style,border-right-width,border-spacing,border-style,border-top,border-top-color,border-top-left-radius,border-top-right-radius,border-top-style,border-top-width,border-width,bottom,box-shadow,box-sizing,caption-side,clear,clip,clip-path,color,column-count,column-gap,columns,content,counter-increment,counter-reset,cursor,direction,display,empty-cells,filter,flex,flex-basis,flex-direction,flex-flow,flex-grow,flex-shrink,flex-wrap,float,font,font-family,font-feature-settings,font-size,font-size-adjust,font-stretch,font-style,font-variant,font-weight,gap,grid,grid-area,grid-auto-columns,grid-auto-flow,grid-auto-rows,grid-column,grid-column-end,grid-column-start,grid-row,grid-row-end,grid-row-start,grid-template,grid-template-areas,grid-template-columns,grid-template-rows,height,inset,inset-block,inset-inline,justify-content,justify-items,justify-self,left,letter-spacing,line-height,list-style,list-style-image,list-style-position,list-style-type,margin,margin-bottom,margin-left,margin-right,margin-top,max-height,max-width,min-height,min-width,object-fit,object-position,opacity,order,outline,outline-color,outline-offset,outline-style,outline-width,overflow,overflow-wrap,overflow-x,overflow-y,padding,padding-bottom,padding-left,padding-right,padding-top,place-content,place-items,place-self,pointer-events,position,quotes,resize,right,row-gap,table-layout,text-align,text-decoration,text-decoration-color,text-decoration-line,text-indent,text-overflow,text-shadow,text-transform,top,transform,transform-origin,transition,transition-delay,transition-duration,transition-property,transition-timing-function,unicode-bidi,user-select,vertical-align,visibility,white-space,width,word-break,word-spacing,word-wrap,z-index".split(",");
   var knownSet={};KNOWN.forEach(function(p){knownSet[p]=1;});
   var css=inp.replace(/\/\*[\s\S]*?\*\//g,"");
   var issues=[],rules=0,declarations=0;
   var depth=0;
   for(var i=0;i<css.length;i++){if(css.charAt(i)==="{")depth++;if(css.charAt(i)==="}")depth--;if(depth<0){issues.push("A closing brace appears before its opening one (near character "+i+").");depth=0;}}
   if(depth>0)issues.push(depth+" unclosed '{' — a rule is missing its closing brace.");
   if(depth<0)issues.push("More '}' than '{' — an extra closing brace somewhere.");
   var blocks=css.match(/([^{}]+)\{([^{}]*)\}/g)||[];
   blocks.forEach(function(block){
     var sel=block.slice(0,block.indexOf("{")).trim().replace(/\s+/g," ");
     var body=block.slice(block.indexOf("{")+1,-1).trim();
     rules++;
     if(!body){issues.push("Empty rule: "+sel);return;}
     var seen={};
     body.split(";").forEach(function(decl){
       var d=decl.trim();if(!d)return;
       declarations++;
       var ci=d.indexOf(":");
       if(ci<0){issues.push(sel+": declaration '"+d+"' has no ':' — invalid.");return;}
       var prop=d.slice(0,ci).trim().toLowerCase();
       if(prop.indexOf("--")===0)return;
       if(prop.charAt(0)==="-")return;
       if(!knownSet[prop])issues.push(sel+": unknown property '"+prop+"' — a typo, or a property this checker does not know.");
       if(seen[prop])issues.push(sel+": property '"+prop+"' declared twice — the later one wins.");
       seen[prop]=1;
       if(!d.slice(ci+1).trim())issues.push(sel+": property '"+prop+"' has an empty value.");
     });
   });
   if(!rules&&depth===0)issues.push("No complete rules found — is this CSS, or a fragment?");
   var head=issues.length?("Found "+issues.length+" issue(s) across "+rules+" rule(s), "+declarations+" declaration(s):"):("✓ No structural issues — "+rules+" rule(s), "+declarations+" declaration(s) checked.");
   return head+(issues.length?"\n\n"+issues.map(function(x){return "• "+x;}).join("\n"):"");
 }},
{id:"less-compiler",cat:"Developer",name:"LESS → CSS Compiler",desc:"Compile LESS to plain CSS with the real Less compiler (Apache-2.0), loaded once from CDN and then run entirely in this tab: variables, nesting, mixins and functions all work. If the CDN is unreachable the tool says so rather than faking a result. SCSS / Sass and Stylus compilers are not offered: their in-browser builds are multi-megabyte compiler ports whose output this page cannot verify, and a wrong compile is worse than none.",
 sample:"@brand: #0f766e;\n.card {\n  color: @brand;\n  &:hover { color: lighten(@brand, 10%); }\n  .title { font-weight: bold; }\n}",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some LESS first.");
   function compile(){
     return window.less.render(inp,{}).then(function(res){return res.css;});
   }
   if(window.less)return compile();
   return new Promise(function(resolve,reject){
     var s=document.createElement("script");
     s.src="https://cdn.jsdelivr.net/npm/less@4.2.0/dist/less.min.js";
     s.integrity="sha384-SlYTcCEsC10TwMfcpGjqd+bWfA2QdB0CInBtPX6erDT3NnEkhX2X3gJ83UyHtXs3";
     s.crossOrigin="anonymous";
     s.onload=function(){ if(window.less)compile().then(resolve,reject); else reject(new Error("The Less compiler loaded but did not initialise.")); };
     s.onerror=function(){ reject(new Error("The Less compiler could not be downloaded from the CDN — check your connection and try again. Nothing was compiled.")); };
     document.head.appendChild(s);
   }).then(function(css){return css;},function(e){throw e;});
 }},
{id:"cheat-sheets",cat:"Developer",name:"Cheat Sheets — Vim · CSS · JavaScript · JSON · YAML",desc:"Five pocket reference sheets written for this hub, in plain text you can copy into your notes: Vim essentials, CSS selectors, JavaScript array and string methods, JSON syntax rules, and YAML gotchas. Pick a sheet and press Run.",
 sample:"",
 extras:'<label class="f" for="csSheet">Sheet</label><select id="csSheet"><option value="vim">Vim essentials</option><option value="css">CSS selectors</option><option value="js">JavaScript methods</option><option value="json">JSON rules</option><option value="yaml">YAML gotchas</option></select>',
 noInput:true,
 run:function(){
   var which=($("csSheet")&&$("csSheet").value)||"vim";
   var sheets={
   vim:["VIM ESSENTIALS","",
     "Modes:  i insert · Esc normal · v visual · : command",
     "",
     "Move:   h j k l · w next word · b back · 0 line start · $ line end",
     "        gg top of file · G bottom · {n}G go to line n · Ctrl-d/u half page",
     "Edit:   x delete char · dd delete line · yy copy line · p paste",
     "        u undo · Ctrl-r redo · . repeat last change",
     "        dw delete word · ciw change inner word · ci\" change inside quotes",
     "Search: /text then n / N for next / previous · * search word under cursor",
     "Files:  :w save · :q quit · :wq both · :q! force quit · :e file open",
     "        :%s/old/new/g replace all · :set number show line numbers"].join("\n"),
   css:["CSS SELECTORS","",
     "Basics:     * everything · div element · .class · #id",
     "Combine:    div.card descendant (space) · div > p direct child",
     "            h1 + p next sibling · h1 ~ p later siblings",
     "            a, b either selector (comma)",
     "Attributes: [href] has attribute · [type=\"text\"] exact value",
     "            [href^=\"https\"] starts with · [href$=\".pdf\"] ends with",
     "            [class*=\"btn\"] contains",
     "State:      :hover :focus :active :visited :disabled :checked",
     "Structure:  :first-child :last-child :nth-child(2n+1) odd rows",
     "            :not(.x) negation · :empty no children · :root the <html>",
     "Elements:   ::before ::after ::first-line ::placeholder ::selection"].join("\n"),
   js:["JAVASCRIPT METHODS","",
     "Arrays:   map fn each → new array · filter keep matches · reduce fold to one value",
     "          find first match · findIndex · some any? · every all?",
     "          includes · indexOf · slice copy range · splice mutate range",
     "          flat(depth) · flatMap · at(-1) last item · sort(cmp) in place!",
     "Strings:  trim · split(sep) · replace / replaceAll · includes · startsWith",
     "          padStart(n,'0') · repeat(n) · toUpperCase / toLowerCase",
     "Objects:  Object.keys / values / entries · Object.assign · {...spread}",
     "          structuredClone(x) deep copy · JSON.parse / stringify",
     "Numbers:  Number.isInteger · parseFloat · toFixed(2) · Math.round / floor / ceil",
     "Dates:    new Date().toISOString() · Date.now() · Intl.DateTimeFormat"].join("\n"),
   json:["JSON RULES","",
     "Types:    string · number · true · false · null · object · array — nothing else",
     "Strings:  double quotes only; escape \" \\ \/ \n \r \t \b \f \\uXXXX",
     "Numbers:  no leading zeros (0.5 ok, .5 not), no + sign, no NaN / Infinity",
     "Objects:  keys are strings in double quotes; no trailing comma",
     "Arrays:   values comma-separated; no trailing comma",
     "Not JSON: comments, single quotes, undefined, functions, Dates, trailing commas",
     "          (that superset is JSON5 — there is a converter for it in Data & Formats)",
     "Nesting:  {\"a\": {\"b\": [1, 2, {\"c\": null}]}} — mind the closing brackets"].join("\n"),
   yaml:["YAML GOTCHAS","",
     "Indent:   spaces only, never tabs; children indent further than parents",
     "Maps:     key: value (space after the colon is required)",
     "Lists:    - item, all at the same indent",
     "Strings:  plain scalars are fine until they contain : or # — then quote them",
     "Traps:    yes / no / on / off are booleans in YAML 1.1 (quote them as words)",
     "          0123 reads as a number; 1.20 becomes 1.2; dates become timestamps",
     "          country code NO is Norway AND boolean false in YAML 1.1",
     "Blocks:   | literal block (keeps newlines) · > folded block (joins lines)",
     "Anchors:  x: &a 5 then y: *a reuses the value; <<: *a merges a map",
     "Docs:     --- starts a document, ... ends one"].join("\n")};
   return sheets[which]||sheets.vim;
 }},
{id:"html-gen",cat:"Developer",name:"HTML Element & Form Generator",desc:"Pick an element, set its text and link, and get production-shaped HTML for it: links, buttons, a full table, every input type, textarea, select, form, details, dialog, meter, progress, marquee, blockquote and the semantic inline tags. The snippet uses real attributes (labels wired with for/id, alt text placeholders) so it is a starting point, not a toy.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="hgEl">Element</label><select id="hgEl"><option value="a">Link (a)</option><option value="button">Button</option><option value="table">Table (3 × 3)</option><option value="ul">Bulleted list</option><option value="img">Image</option><option value="video">Video</option><option value="iframe">iFrame</option><option value="form">Form</option><option value="input-text">Input — text</option><option value="input-email">Input — email</option><option value="input-password">Input — password</option><option value="input-number">Input — number</option><option value="input-date">Input — date</option><option value="input-color">Input — colour</option><option value="input-range">Input — range</option><option value="input-file">Input — file</option><option value="input-search">Input — search</option><option value="input-tel">Input — telephone</option><option value="input-url">Input — URL</option><option value="input-checkbox">Input — checkbox</option><option value="input-radio">Input — radio</option><option value="input-submit">Input — submit</option><option value="textarea">Textarea</option><option value="select">Select dropdown</option><option value="details">Details / summary</option><option value="dialog">Dialog</option><option value="meter">Meter</option><option value="progress">Progress bar</option><option value="marquee">Marquee (legacy)</option><option value="blockquote">Blockquote</option><option value="q">Quote (q)</option><option value="cite">Citation (cite)</option><option value="code">Code</option><option value="em">Emphasis (em)</option><option value="strong">Strong</option><option value="mark">Mark (highlight)</option><option value="sup">Superscript</option><option value="sub">Subscript</option><option value="u">Underlined (u)</option><option value="s">Strikethrough (s)</option><option value="bdo">BDO (text direction)</option><option value="meta">Meta tags set</option><option value="redirect">Redirect page (meta refresh)</option></select></div><div><label class="f" for="hgText">Text / label</label><input type="text" id="hgText" value="Click here"></div><div><label class="f" for="hgUrl">URL / target</label><input type="text" id="hgUrl" value="https://example.com"></div></div>',
 noInput:true,
 run:function(){
   var el=($("hgEl")&&$("hgEl").value)||"a";
   var txt=(($("hgText")&&$("hgText").value)||"").trim()||"Click here";
   var url=(($("hgUrl")&&$("hgUrl").value)||"").trim()||"https://example.com";
   function escA(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");}
   var T=escA(txt),U=escA(url);
   var out={
     a:'<a href="'+U+'">'+T+'</a>',
     button:'<button type="button" class="btn">'+T+'</button>',
     table:'<table>\n  <thead>\n    <tr><th scope="col">Name</th><th scope="col">Role</th><th scope="col">Team</th></tr>\n  </thead>\n  <tbody>\n    <tr><td>Asha</td><td>Data Engineer</td><td>Platform</td></tr>\n    <tr><td>Ravi</td><td>Architect</td><td>Platform</td></tr>\n    <tr><td>Meena</td><td>Analyst</td><td>Finance</td></tr>\n  </tbody>\n</table>',
     ul:'<ul>\n  <li>First item</li>\n  <li>Second item</li>\n  <li>Third item</li>\n</ul>',
     img:'<img src="'+U+'" alt="'+T+'" loading="lazy">',
     video:'<video controls width="640" poster="">\n  <source src="'+U+'" type="video/mp4">\n  Your browser does not support the video tag.\n</video>',
     iframe:'<iframe src="'+U+'" title="'+T+'" width="640" height="360" loading="lazy" allowfullscreen></iframe>',
     form:'<form action="'+U+'" method="post">\n  <label for="f-name">Name</label>\n  <input id="f-name" name="name" type="text" required>\n  <label for="f-email">Email</label>\n  <input id="f-email" name="email" type="email" required>\n  <button type="submit">'+T+'</button>\n</form>',
     textarea:'<label for="f-msg">'+T+'</label>\n<textarea id="f-msg" name="message" rows="4" cols="40" placeholder="Type here…"></textarea>',
     select:'<label for="f-choice">'+T+'</label>\n<select id="f-choice" name="choice">\n  <option value="a">Option A</option>\n  <option value="b">Option B</option>\n  <option value="c">Option C</option>\n</select>',
     details:'<details>\n  <summary>'+T+'</summary>\n  <p>The hidden content goes here.</p>\n</details>',
     dialog:'<dialog id="dlg">\n  <p>'+T+'</p>\n  <form method="dialog"><button>Close</button></form>\n</dialog>\n<button onclick="document.getElementById(\'dlg\').showModal()">Open dialog</button>',
     meter:'<label for="m1">'+T+'</label>\n<meter id="m1" value="0.7" min="0" max="1">70%</meter>',
     progress:'<label for="p1">'+T+'</label>\n<progress id="p1" value="40" max="100">40%</progress>',
     marquee:'<!-- Legacy element: works in browsers, but CSS animation is the modern way. -->\n<marquee behavior="scroll" direction="left">'+T+'</marquee>',
     blockquote:'<blockquote cite="'+U+'">\n  <p>'+T+'</p>\n</blockquote>',
     q:'<q cite="'+U+'">'+T+'</q>',
     cite:'<cite>'+T+'</cite>',
     code:'<code>'+T+'</code>',
     em:'<em>'+T+'</em>',
     strong:'<strong>'+T+'</strong>',
     mark:'<mark>'+T+'</mark>',
     sup:'E = mc<sup>2</sup> — your text: '+T+'<sup>note</sup>',
     sub:'H<sub>2</sub>O — your text: '+T+'<sub>note</sub>',
     u:'<u>'+T+'</u>',
     s:'<s>'+T+'</s>',
     bdo:'<bdo dir="rtl">'+T+'</bdo>',
     meta:'<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>'+T+'</title>\n<meta name="description" content="">\n<meta property="og:title" content="'+T+'">\n<meta property="og:type" content="website">\n<meta property="og:url" content="'+U+'">',
     redirect:'<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta http-equiv="refresh" content="0; url='+U+'">\n<link rel="canonical" href="'+U+'">\n<title>Redirecting…</title>\n</head>\n<body>\n<p>This page has moved to <a href="'+U+'">'+U+'</a>.</p>\n</body>\n</html>\n\nNote: a true 301 is sent by the server (web server config or CDN redirect rule) — no HTML file can send one. This meta-refresh page is the client-side fallback, and search engines treat it as a permanent move when the delay is 0.'
   };
   if(el.indexOf("input-")===0){
     var type=el.slice(6);
     if(type==="checkbox"||type==="radio"){
       var name=type==="radio"?' name="choice" value="a"':"";
       return '<label>\n  <input type="'+type+'"'+name+'> '+T+'\n</label>';
     }
     if(type==="submit")return '<input type="submit" value="'+T+'">';
     if(type==="range")return '<label for="f-r">'+T+'</label>\n<input id="f-r" name="r" type="range" min="0" max="100" value="50">';
     if(type==="color")return '<label for="f-c">'+T+'</label>\n<input id="f-c" name="c" type="color" value="#0f766e">';
     if(type==="file")return '<label for="f-f">'+T+'</label>\n<input id="f-f" name="f" type="file">';
     return '<label for="f-'+type+'">'+T+'</label>\n<input id="f-'+type+'" name="'+type+'" type="'+type+'" placeholder="">';
   }
   return out[el]||out.a;
 }},
{id:"html-table-data",cat:"Developer",name:"HTML Table → Data (CSV · JSON · TSV · Markdown)",desc:"Paste an HTML page or fragment and pull its first table out as data: CSV, JSON (array of objects keyed by the header row), TSV or a Markdown table. The mirror of the CSV → HTML Table tool — handy for rescuing numbers out of report emails and admin pages.",
 sample:"<table><tr><th>Name</th><th>Credits</th></tr><tr><td>COMPUTE_WH</td><td>1200</td></tr><tr><td>ETL_WH</td><td>860</td></tr></table>",
 extras:'<label class="f" for="htOut">Output format</label><select id="htOut"><option value="csv">CSV</option><option value="json">JSON</option><option value="tsv">TSV</option><option value="md">Markdown table</option></select>',
 run:function(inp){
   var doc=new DOMParser().parseFromString(inp,"text/html");
   var table=doc.querySelector("table");
   if(!table)throw new Error("No <table> found in that HTML.");
   var rows=[];
   table.querySelectorAll("tr").forEach(function(tr){
     var cells=[];
     tr.querySelectorAll("th,td").forEach(function(td){cells.push(td.textContent.replace(/\s+/g," ").trim());});
     if(cells.length)rows.push(cells);
   });
   if(!rows.length)throw new Error("The table has no rows with cells.");
   var fmt=($("htOut")&&$("htOut").value)||"csv";
   if(fmt==="json"){
     var head=rows[0],objs=rows.slice(1).map(function(r){var o={};head.forEach(function(h,j){o[h]=r[j]===undefined?"":r[j];});return o;});
     return JSON.stringify(objs,null,2);
   }
   if(fmt==="tsv")return rows.map(function(r){return r.join("\t");}).join("\n");
   if(fmt==="md"){
     var w=Math.max.apply(null,rows.map(function(r){return r.length;}));
     var norm=rows.map(function(r){while(r.length<w)r.push("");return r;});
     var lines=["| "+norm[0].join(" | ")+" |","| "+norm[0].map(function(){return "---";}).join(" | ")+" |"];
     norm.slice(1).forEach(function(r){lines.push("| "+r.join(" | ")+" |");});
     return lines.join("\n");
   }
   return rows.map(function(r){return r.map(csvEscape).join(",");}).join("\n");
 }},
{id:"html-pug-jsx",cat:"Developer",name:"HTML → Pug / JSX Converter",desc:"Convert an HTML fragment to Pug (the indentation-based template syntax) or to JSX (class → className, for → htmlFor, inline styles → style objects, void elements self-closed, comments → JSX comments). Structural conversion only: event-handler attributes and exotic style values need a hand pass afterwards, and the tool says so on the result.",
 sample:"<div class=\"card active\" id=\"main\"><h1>Hello</h1><img src=\"a.png\" alt=\"A\"><!-- note --><p style=\"color: red\">Text</p></div>",
 extras:'<label class="f" for="hpMode">Target</label><select id="hpMode"><option value="pug">Pug</option><option value="jsx">JSX</option></select>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some HTML first.");
   var mode=($("hpMode")&&$("hpMode").value)||"pug";
   var doc=new DOMParser().parseFromString(inp,"text/html");
   var VOID={area:1,base:1,br:1,col:1,embed:1,hr:1,img:1,input:1,link:1,meta:1,source:1,track:1,wbr:1};
   function kids(el){var out=[];for(var i=0;i<el.childNodes.length;i++)out.push(el.childNodes[i]);return out;}
   if(mode==="pug"){
     var lines=[];
     function walkPug(node,depth){
       var pad=new Array(depth+1).join("  ");
       if(node.nodeType===3){var t=node.nodeValue.replace(/\s+/g," ").trim();if(t)lines.push(pad+"| "+t);return;}
       if(node.nodeType===8){lines.push(pad+"// "+node.nodeValue.trim());return;}
       if(node.nodeType!==1)return;
       var tag=node.tagName.toLowerCase();
       var sel=tag,attrs=[];
       for(var i=0;i<node.attributes.length;i++){
         var a=node.attributes[i];
         if(a.name==="id")sel+="#"+a.value;
         else if(a.name==="class")sel+="."+a.value.trim().split(/\s+/).join(".");
         else attrs.push(a.name+'="'+a.value.replace(/"/g,"&quot;")+'"');
       }
       if(sel===tag&&tag==="div")sel="div";
       var head=sel+(attrs.length?"("+attrs.join(" ")+")":"");
       var childNodes=kids(node);
       var onlyText=childNodes.length===1&&childNodes[0].nodeType===3;
       if(onlyText){lines.push(pad+head+" "+childNodes[0].nodeValue.replace(/\s+/g," ").trim());return;}
       lines.push(pad+head);
       childNodes.forEach(function(c){walkPug(c,depth+1);});
     }
     kids(doc.body).forEach(function(c){walkPug(c,0);});
     return lines.join("\n");
   }
   function jsxAttrs(el){
     var out=[];
     for(var i=0;i<el.attributes.length;i++){
       var a=el.attributes[i],name=a.name;
       if(name==="class")name="className";
       else if(name==="for")name="htmlFor";
       else if(name==="tabindex")name="tabIndex";
       else if(name==="colspan")name="colSpan";
       else if(name==="rowspan")name="rowSpan";
       if(name==="style"){
         var pairs=a.value.split(";").map(function(p){return p.trim();}).filter(Boolean).map(function(p){
           var ci=p.indexOf(":");if(ci<0)return null;
           var prop=p.slice(0,ci).trim().replace(/-([a-z])/g,function(m,c){return c.toUpperCase();});
           return prop+": '"+p.slice(ci+1).trim().replace(/'/g,"\\'")+"'";
         }).filter(Boolean);
         out.push("style={{"+pairs.join(", ")+"}}");
       }
       else out.push(name+'="'+a.value.replace(/"/g,"&quot;")+'"');
     }
     return out.length?" "+out.join(" "):"";
   }
   var jl=[];
   function walkJsx(node,depth){
     var pad=new Array(depth+1).join("  ");
     if(node.nodeType===3){var t=node.nodeValue.replace(/\s+/g," ").trim();if(t)jl.push(pad+t.replace(/</g,"{'<'}"));return;}
     if(node.nodeType===8){jl.push(pad+"{/* "+node.nodeValue.trim()+" */}");return;}
     if(node.nodeType!==1)return;
     var tag=node.tagName.toLowerCase();
     var open="<"+tag+jsxAttrs(node);
     var childNodes=kids(node);
     if(VOID[tag]){jl.push(pad+open+" />");return;}
     if(!childNodes.length){jl.push(pad+open+"></"+tag+">");return;}
     if(childNodes.length===1&&childNodes[0].nodeType===3){jl.push(pad+open+">"+childNodes[0].nodeValue.replace(/\s+/g," ").trim()+"</"+tag+">");return;}
     jl.push(pad+open+">");
     childNodes.forEach(function(c){walkJsx(c,depth+1);});
     jl.push(pad+"</"+tag+">");
   }
   kids(doc.body).forEach(function(c){walkJsx(c,0);});
   return jl.join("\n")+"\n\n// Basic conversion: check event attributes (onclick etc. need camelCase handlers in real JSX) and any style values with special characters.";
 }},
{id:"bbcode-convert",cat:"Developer",name:"BBCode ⇄ HTML Converter",desc:"Convert forum BBCode to HTML — [b], [i], [url], [img], [quote], [code], [color], [size], [list] — or turn simple HTML back into BBCode. The BBCode side is escaped first, so markup in the text itself cannot inject HTML into the result.",
 sample:"[b]Release notes[/b]\n[quote=Asha]Ships [i]Friday[/i][/quote]\n[url=https://example.com]Read more[/url]",
 extras:'<label class="check"><input type="checkbox" id="bbRev"> Input is HTML — convert to BBCode instead</label>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some BBCode (or HTML) first.");
   if($("bbRev")&&$("bbRev").checked){
     var doc=new DOMParser().parseFromString(inp,"text/html");
     function conv(node){
       var out="";
       node.childNodes.forEach(function(ch){
         if(ch.nodeType===3){out+=ch.nodeValue;return;}
         if(ch.nodeType!==1){return;}
         var tag=ch.tagName.toLowerCase(),inner=conv(ch);
         if(tag==="b"||tag==="strong")out+="[b]"+inner+"[/b]";
         else if(tag==="i"||tag==="em")out+="[i]"+inner+"[/i]";
         else if(tag==="u")out+="[u]"+inner+"[/u]";
         else if(tag==="s"||tag==="strike"||tag==="del")out+="[s]"+inner+"[/s]";
         else if(tag==="a")out+="[url="+ch.getAttribute("href")+"]"+inner+"[/url]";
         else if(tag==="img")out+="[img]"+ch.getAttribute("src")+"[/img]";
         else if(tag==="blockquote")out+="[quote]"+inner+"[/quote]";
         else if(tag==="code"||tag==="pre")out+="[code]"+inner+"[/code]";
         else if(tag==="li")out+="[*]"+inner+"\n";
         else if(tag==="ul"||tag==="ol")out+="[list]\n"+inner+"[/list]";
         else if(tag==="br")out+="\n";
         else if(tag==="p"||tag==="div")out+=inner+"\n\n";
         else out+=inner;
       });
       return out;
     }
     return conv(doc.body).replace(/\n{3,}/g,"\n\n").trim();
   }
   var s=inp.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
   s=s.replace(/\[b\]([\s\S]*?)\[\/b\]/gi,"<strong>$1</strong>");
   s=s.replace(/\[i\]([\s\S]*?)\[\/i\]/gi,"<em>$1</em>");
   s=s.replace(/\[u\]([\s\S]*?)\[\/u\]/gi,"<u>$1</u>");
   s=s.replace(/\[s\]([\s\S]*?)\[\/s\]/gi,"<s>$1</s>");
   s=s.replace(/\[quote(?:=([^\]]+))?\]([\s\S]*?)\[\/quote\]/gi,function(m,who,body){return "<blockquote>"+(who?"<cite>"+who+":</cite> ":"")+body+"</blockquote>";});
   s=s.replace(/\[code\]([\s\S]*?)\[\/code\]/gi,"<pre><code>$1</code></pre>");
   s=s.replace(/\[url=([^\]]+)\]([\s\S]*?)\[\/url\]/gi,'<a href="$1">$2</a>');
   s=s.replace(/\[url\]([\s\S]*?)\[\/url\]/gi,'<a href="$1">$1</a>');
   s=s.replace(/\[img\]([\s\S]*?)\[\/img\]/gi,'<img src="$1" alt="">');
   s=s.replace(/\[color=([^\]]+)\]([\s\S]*?)\[\/color\]/gi,'<span style="color: $1">$2</span>');
   s=s.replace(/\[size=([^\]]+)\]([\s\S]*?)\[\/size\]/gi,'<span style="font-size: $1">$2</span>');
   s=s.replace(/\[list\]([\s\S]*?)\[\/list\]/gi,function(m,body){
     var items=body.split(/\[\*\]/).map(function(x){return x.trim();}).filter(Boolean).map(function(x){return "<li>"+x+"</li>";}).join("");
     return "<ul>"+items+"</ul>";
   });
   s=s.replace(/\[spoiler\]([\s\S]*?)\[\/spoiler\]/gi,"<details><summary>Spoiler</summary>$1</details>");
   return s.replace(/\n/g,"<br>\n");
 }},
{id:"text-to-html",cat:"Developer",name:"Text → HTML",desc:"Turn plain text into clean HTML paragraphs: blank lines split paragraphs, lines starting with # become headings, and runs of - lines become bullet lists. **bold**, *italic* and [text](url) links are honoured; everything else is escaped, so the output is safe to paste into a page.",
 sample:"# Weekly notes\n\nAll pipelines **green** this week.\n\n- Warehouse spend down\n- Two new sources landed\n\nSee [the dashboard](https://example.com) for detail.",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some text first.");
   function escT(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
   function inline(s){
     return escT(s)
       .replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>")
       .replace(/\*([^*]+)\*/g,"<em>$1</em>")
       .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2">$1</a>');
   }
   var blocks=inp.replace(/\r\n?/g,"\n").split(/\n{2,}/),out=[];
   blocks.forEach(function(block){
     var lines=block.split("\n").map(function(l){return l.trim();}).filter(Boolean);
     if(!lines.length)return;
     if(lines.every(function(l){return /^[-*]\s+/.test(l);})){
       out.push("<ul>\n"+lines.map(function(l){return "  <li>"+inline(l.replace(/^[-*]\s+/,""))+"</li>";}).join("\n")+"\n</ul>");
       return;
     }
     if(lines.length===1&&/^#{1,3}\s+/.test(lines[0])){
       var lvl=lines[0].match(/^#+/)[0].length;
       out.push("<h"+lvl+">"+inline(lines[0].replace(/^#+\s+/,""))+"</h"+lvl+">");
       return;
     }
     out.push("<p>"+lines.map(inline).join("<br>\n")+"</p>");
   });
   return out.join("\n");
 }},
{id:"html-symbols",cat:"Developer",name:"HTML Symbols & Entities Chart",desc:"A reference chart of the symbols that come up in real markup — arrows, maths, currency, punctuation and misc marks — each with its named entity, decimal and hex codes, ready to copy. Pick a group and press Run.",
 sample:"",
 extras:'<label class="f" for="hsCat">Group</label><select id="hsCat"><option value="all">All groups</option><option value="arrows">Arrows</option><option value="math">Maths</option><option value="currency">Currency</option><option value="punct">Punctuation & typography</option><option value="misc">Misc marks</option></select>',
 noInput:true,
 run:function(){
   var which=($("hsCat")&&$("hsCat").value)||"all";
   var groups={
   arrows:[["←","left arrow","&larr;"],["→","right arrow","&rarr;"],["↑","up arrow","&uarr;"],["↓","down arrow","&darr;"],["↔","left-right arrow","&harr;"],["⇒","double right arrow","&rArr;"],["«","left guillemet","&laquo;"],["»","right guillemet","&raquo;"]],
   math:[["×","multiplication","&times;"],["÷","division","&divide;"],["±","plus-minus","&plusmn;"],["−","minus","&minus;"],["≤","less or equal","&le;"],["≥","greater or equal","&ge;"],["≠","not equal","&ne;"],["≈","approximately","&asymp;"],["∞","infinity","&infin;"],["√","square root","&radic;"],["∑","sum","&sum;"],["∏","product","&prod;"],["∫","integral","&int;"],["π","pi","&pi;"],["°","degree","&deg;"],["µ","micro","&micro;"],["½","one half","&frac12;"],["¼","one quarter","&frac14;"],["¾","three quarters","&frac34;"]],
   currency:[["€","euro","&euro;"],["£","pound","&pound;"],["¥","yen","&yen;"],["₹","Indian rupee","&#8377;"],["¢","cent","&cent;"],["¤","currency sign","&curren;"]],
   punct:[["©","copyright","&copy;"],["®","registered","&reg;"],["™","trademark","&trade;"],["§","section","&sect;"],["¶","paragraph","&para;"],["•","bullet","&bull;"],["·","middle dot","&middot;"],["…","ellipsis","&hellip;"],["—","em dash","&mdash;"],["–","en dash","&ndash;"],["‘","left single quote","&lsquo;"],["’","right single quote","&rsquo;"],["“","left double quote","&ldquo;"],["”","right double quote","&rdquo;"],[" ","non-breaking space","&nbsp;"],["&","ampersand","&amp;"],["<","less than","&lt;"],[">","greater than","&gt;"]],
   misc:[["★","star","&#9733;"],["☆","open star","&#9734;"],["♥","heart","&#9829;"],["✓","check mark","&#10003;"],["✗","ballot x","&#10007;"],["⚠","warning sign","&#9888;"],["☰","trigram (menu)","&#9776;"],["♻","recycle","&#9851;"],["⚖","scales","&#9878;"],["✉","envelope","&#9993;"],["☎","telephone","&#9742;"],["⌘","command key","&#8984;"],["⌥","option key","&#8997;"],["⇧","shift key","&#8679;"],["⏎","return key","&#9166;"]],
   };
   function decOf(ch){return ch.codePointAt(0);}
   function hexOf(ch){return "&#x"+ch.codePointAt(0).toString(16).toUpperCase()+";";}
   var keys=which==="all"?Object.keys(groups):[which];
   var out=[];
   keys.forEach(function(k){
     out.push("— "+k.toUpperCase()+" —");
     groups[k].forEach(function(row){
       out.push(row[0]+"  "+row[1].padEnd(22," ")+" named: "+row[2].padEnd(12," ")+" decimal: &#"+decOf(row[0])+";".padEnd(12," ")+" hex: "+hexOf(row[0]));
     });
     out.push("");
   });
   return out.join("\n").trim();
 }},
{id:"md-formatter",cat:"Developer",name:"Markdown Formatter",desc:"Tidy Markdown without changing its meaning: a space after heading #s, blank lines around headings and lists, list markers normalised to -, three-plus blank lines collapsed to one, trailing spaces stripped, and table rows given even padding. Code blocks are left byte-for-byte alone.",
 sample:"#Title\nSome text.\n- one\n-  two\n\n\n\n## Section\n|a|b|\n|-|-|\n|1|2|",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some Markdown first.");
   var lines=inp.replace(/\r\n?/g,"\n").split("\n"),out=[],inCode=false,i;
   function blank(){if(out.length&&out[out.length-1]!=="")out.push("");}
   for(i=0;i<lines.length;i++){
     var ln=lines[i];
     if(/^\s*```/.test(ln)){inCode=!inCode;out.push(ln);continue;}
     if(inCode){out.push(ln);continue;}
     ln=ln.replace(/\s+$/,"");
     var head=ln.match(/^(#{1,6})\s*(.+)$/);
     if(head){blank();out.push(head[1]+" "+head[2].trim());out.push("");continue;}
     if(/^\s*[-*+]\s+/.test(ln)){out.push(ln.replace(/^(\s*)[-*+]\s+/,"$1- "));continue;}
     if(/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(ln)){blank();out.push("---");out.push("");continue;}
     if(/^\|.*\|$/.test(ln.trim())){
       var cells=ln.trim().replace(/^\||\|$/g,"").split("|").map(function(c){return c.trim();});
       if(cells.every(function(c){return /^:?-{2,}:?$/.test(c);}))out.push("| "+cells.map(function(){return "---";}).join(" | ")+" |");
       else out.push("| "+cells.join(" | ")+" |");
       continue;
     }
     if(ln.trim()===""){blank();continue;}
     out.push(ln);
   }
   while(out.length&&out[out.length-1]==="")out.pop();
   return out.join("\n");
 }},
{id:"lua-minifier",cat:"Developer",name:"Lua Minifier",desc:"Minify Lua source: line and block comments removed, whitespace collapsed, spaces around punctuation dropped — while string literals (single, double and long-bracket) are preserved exactly, since in Lua a space inside a string is data. Long strings and long comments are handled as units.",
 sample:"-- greet the team\nlocal msg = \"hello  world\"\nlocal x = 1 + 2\nprint(msg, x)",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some Lua first.");
   var out="",i=0,n=inp.length;
   function longBracket(s,pos){
     var m=s.slice(pos).match(/^\[(=*)\[/);
     return m?m[1].length:-1;
   }
   while(i<n){
     var c=inp.charAt(i);
     if(c==="-"&&inp.charAt(i+1)==="-"){
       var lb=longBracket(inp,i+2);
       if(lb>=0){
         var close="]"+new Array(lb+1).join("=")+"]";
         var endL=inp.indexOf(close,i+2);
         i=endL<0?n:endL+close.length;
       }else{
         while(i<n&&inp.charAt(i)!=="\n")i++;
       }
       out+=" ";continue;
     }
     if(c==='"'||c==="'"){
       var q=c,str=c;i++;
       while(i<n){var ch=inp.charAt(i);str+=ch;if(ch==="\\"){str+=inp.charAt(i+1)||"";i+=2;continue;}if(ch===q){i++;break;}i++;}
       out+=str;continue;
     }
     if(c==="["){
       var lb2=longBracket(inp,i);
       if(lb2>=0){
         var close2="]"+new Array(lb2+1).join("=")+"]";
         var end2=inp.indexOf(close2,i);
         if(end2<0){out+=inp.slice(i);break;}
         out+=inp.slice(i,end2+close2.length);i=end2+close2.length;continue;
       }
     }
     out+=c;i++;
   }
   return out.replace(/\s+/g," ").replace(/\s*([^\w\s])\s*/g,"$1").replace(/(\w)\s+(\w)/g,"$1 $2").trim();
 }},
{id:"bitwise-calc",cat:"Developer",name:"Bitwise Calculator",desc:"AND, OR, XOR, NAND, NOR, XNOR, NOT and shifts on two 32-bit integers, shown in decimal, hex and binary. The calculators other tool sites split into six pages, on one — pick the input base, enter A and B, press Run.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="bwA">A</label><input type="text" id="bwA" value="60"></div><div><label class="f" for="bwB">B</label><input type="text" id="bwB" value="13"></div><div><label class="f" for="bwBase">Input base</label><select id="bwBase"><option value="10">Decimal</option><option value="16">Hex</option><option value="2">Binary</option></select></div></div>',
 noInput:true,
 run:function(){
   var base=parseInt(($("bwBase")&&$("bwBase").value)||"10",10);
   function parseNum(id){
     var raw=(($(id)&&$(id).value)||"").trim().replace(/^0x/i,"");
     if(!raw)throw new Error("Enter both A and B.");
     var v=parseInt(raw,base);
     if(isNaN(v))throw new Error("'"+raw+"' is not a valid base-"+base+" number.");
     return v>>>0;
   }
   var a=parseNum("bwA"),b=parseNum("bwB");
   var MASK=0xffffffff;
   function fmt(label,v){
     v=v>>>0;
     return label.padEnd(10," ")+" dec "+String(v).padEnd(12," ")+" hex 0x"+v.toString(16).toUpperCase().padStart(8,"0")+"  bin "+v.toString(2).padStart(32,"0");
   }
   return [fmt("A",a),fmt("B",b),"",
     fmt("A AND B",a&b),fmt("A OR B",a|b),fmt("A XOR B",a^b),
     fmt("A NAND B",(~(a&b))&MASK),fmt("A NOR B",(~(a|b))&MASK),fmt("A XNOR B",(~(a^b))&MASK),
     fmt("NOT A",(~a)&MASK),
     fmt("A << B",b<32?((a<<b)>>>0):0),fmt("A >> B",b<32?(a>>>b):0)].join("\n");
 }},
{id:"reverse-hex",cat:"Developer",name:"Reverse Hex (Endian Swap)",desc:"Reverse the byte order of a hex string — the endianness swap you need when a little-endian dump meets a big-endian spec: 01020304 becomes 04030201. Odd nibbles and 0x prefixes are handled; anything that is not hex is reported, not guessed.",
 sample:"0x01020304A0B0",
 run:function(inp){
   var s=inp.trim().replace(/^0x/i,"").replace(/[\s:]/g,"");
   if(!s)throw new Error("Enter a hex string first.");
   if(!/^[0-9a-fA-F]+$/.test(s))throw new Error("That contains characters that are not hex digits.");
   if(s.length%2)s="0"+s;
   var bytes=[];
   for(var i=0;i<s.length;i+=2)bytes.push(s.slice(i,i+2).toUpperCase());
   return "Original: "+bytes.join(" ")+"\nReversed: "+bytes.slice().reverse().join(" ")+"\n\nAs one string: "+bytes.slice().reverse().join("")+"\nBytes: "+bytes.length;
 }},
{id:"utf8-converter",cat:"Developer",name:"UTF-8 Converter & Decoder",desc:"Text to its UTF-8 bytes (hex, Base64 and code points), UTF-8 hex back to text, decimal byte lists back to text, and text to an ASCII-safe form with \\u escapes — the UTF-8 toolbox for debugging encodings, payloads and mojibake.",
 sample:"Snowflake ❄ dbt",
 extras:'<label class="f" for="u8Mode">Action</label><select id="u8Mode"><option value="enc">Text → UTF-8 bytes</option><option value="hex">UTF-8 hex → Text</option><option value="bytes">Decimal bytes → Text</option><option value="ascii">Text → ASCII-safe (\\u escapes)</option></select>',
 run:function(inp){
   var mode=($("u8Mode")&&$("u8Mode").value)||"enc";
   if(mode==="hex"){
     var hex=inp.replace(/0x/g,"").replace(/[\s,]/g,"");
     if(!/^[0-9a-fA-F]*$/.test(hex)||hex.length%2)throw new Error("Enter an even number of hex digits.");
     var bytes=new Uint8Array(hex.length/2);
     for(var i=0;i<bytes.length;i++)bytes[i]=parseInt(hex.substr(i*2,2),16);
     try{return new TextDecoder("utf-8",{fatal:true}).decode(bytes);}
     catch(e){throw new Error("Those bytes are not valid UTF-8: "+e.message);}
   }
   if(mode==="bytes"){
     var parts=inp.split(/[\s,]+/).filter(Boolean);
     var bs=parts.map(function(p){var v=parseInt(p,10);if(isNaN(v)||v<0||v>255)throw new Error("'"+p+"' is not a byte value (0-255).");return v;});
     try{return new TextDecoder("utf-8",{fatal:true}).decode(new Uint8Array(bs));}
     catch(e){throw new Error("Those bytes are not valid UTF-8: "+e.message);}
   }
   if(mode==="ascii"){
     return Array.from(inp).map(function(ch){
       var cp=ch.codePointAt(0);
       if(cp<0x20||cp>0x7e){
         if(cp>0xffff){var v=cp-0x10000;return "\\u"+(0xd800+(v>>10)).toString(16).padStart(4,"0")+"\\u"+(0xdc00+(v&0x3ff)).toString(16).padStart(4,"0");}
         return "\\u"+cp.toString(16).padStart(4,"0");
       }
       return ch;
     }).join("");
   }
   var data=new TextEncoder().encode(inp);
   var hexOut=Array.prototype.map.call(data,function(b){return b.toString(16).padStart(2,"0");}).join(" ");
   var bin="";data.forEach(function(b){bin+=String.fromCharCode(b);});
   var cps=Array.from(inp).map(function(ch){return "U+"+ch.codePointAt(0).toString(16).toUpperCase().padStart(4,"0");}).join(" ");
   return "UTF-8 bytes ("+data.length+"):\n"+hexOut+"\n\nBase64 of the bytes:\n"+btoa(bin)+"\n\nCode points:\n"+cps;
 }},
{id:"ungoogle-link",cat:"Developer",name:"Un-Google a Link",desc:"Paste a redirect-wrapped link — a Google /url?q=…, a DuckDuckGo uddg=…, a Facebook l.php?u=…, or any URL carrying url= / u= / target= / redirect= parameters — and get the real destination back, decoded. Links with no wrapper are returned unchanged with a note.",
 sample:"https://www.google.com/url?q=https%3A%2F%2Fdataengineerhub.blog%2Fposts%2Fdbt&sa=D&source=editors",
 run:function(inp){
   var s=inp.trim();
   if(!s)throw new Error("Paste a link first.");
   var u;
   try{u=new URL(s);}catch(e){throw new Error("That does not parse as a URL.");}
   var keys=["q","url","u","uddg","target","redirect","redirect_url","dest","destination","to"];
   function unwrap(urlObj,depth){
     for(var i=0;i<keys.length;i++){
       var v=urlObj.searchParams.get(keys[i]);
       if(v&&/^https?:\/\//i.test(v)){
         if(depth<3){try{var deeper=unwrap(new URL(v),depth+1);if(deeper)return deeper;}catch(e){}}
         return {target:v,from:urlObj.hostname,param:keys[i]};
       }
     }
     return null;
   }
   var found=unwrap(u,0);
   if(found)return found.target+"\n\nExtracted from the '"+found.param+"' parameter of "+found.from+".";
   return s+"\n\nNo redirect wrapper found — this link already points at its destination (or the wrapper uses a parameter this tool does not know).";
 }},
{id:"regex-random",cat:"Developer",name:"Random Data from a Regex",desc:"Generate sample strings that match a regular expression — test data shaped like your real IDs, codes and SKUs. Supports literals, \\d \\w \\s (and capitals), character classes and ranges, groups with | alternation, and the quantifiers {n}, {n,m}, +, *, ?. Lookarounds, backreferences and anchors inside the pattern are reported as unsupported rather than silently mishandled.",
 sample:"[A-Z]{3}-\\d{4}-(IN|US|EU)",
 extras:'<label class="f" for="rrCount">How many (1–50)</label><input type="number" id="rrCount" value="8" min="1" max="50">',
 run:function(inp){
   var pattern=inp.trim();
   if(!pattern)throw new Error("Enter a regular expression first.");
   if(/\(\?/.test(pattern))throw new Error("Lookarounds and non-capturing / named groups ((?=, (?:, (?<…) are not supported by this generator.");
   if(/\\[1-9]/.test(pattern))throw new Error("Backreferences (\\1 … \\9) are not supported by this generator.");
   pattern=pattern.replace(/^\^/,"").replace(/\$$/,"");
   var pos=0;
   function rnd(a,b){return a+Math.floor(Math.random()*(b-a+1));}
   function pick(arr){return arr[Math.floor(Math.random()*arr.length)];}
   var DIGITS="0123456789",WORD="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_",SPACE=" \t";
   function parseAlt(stop){
     var branches=[parseSeq(stop)];
     while(pattern.charAt(pos)==="|"){pos++;branches.push(parseSeq(stop));}
     return {alt:branches};
   }
   function parseSeq(stop){
     var items=[];
     while(pos<pattern.length&&pattern.charAt(pos)!=="|"&&pattern.charAt(pos)!==stop){
       items.push(parseQuantified());
     }
     return {seq:items};
   }
   function parseQuantified(){
     var atom=parseAtom();
     var c=pattern.charAt(pos);
     var min=1,max=1;
     if(c==="{"){
       var m=pattern.slice(pos).match(/^\{(\d+)(?:,(\d*))?\}/);
       if(m){min=parseInt(m[1],10);max=m[2]===undefined?min:(m[2]===""?min+6:parseInt(m[2],10));pos+=m[0].length;}
     }
     else if(c==="+"){min=1;max=6;pos++;}
     else if(c==="*"){min=0;max=6;pos++;}
     else if(c==="?"){min=0;max=1;pos++;}
     else return atom;
     if(pattern.charAt(pos)==="?")pos++;
     return {rep:atom,min:min,max:max};
   }
   function parseAtom(){
     var c=pattern.charAt(pos);
     if(c==="("){
       pos++;
       var inner=parseAlt(")");
       if(pattern.charAt(pos)!==")")throw new Error("Unbalanced '(' in the pattern.");
       pos++;
       return inner;
     }
     if(c==="["){
       var j=pos+1,neg=false;
       if(pattern.charAt(j)==="^"){neg=true;j++;}
       var set="";
       while(j<pattern.length&&pattern.charAt(j)!=="]"){
         if(pattern.charAt(j)==="\\"&&j+1<pattern.length){
           var e=pattern.charAt(j+1);
           if(e==="d")set+=DIGITS;else if(e==="w")set+=WORD;else if(e==="s")set+=SPACE;else set+=e;
           j+=2;continue;
         }
         if(pattern.charAt(j+1)==="-"&&pattern.charAt(j+2)&&pattern.charAt(j+2)!=="]"){
           var a=pattern.charCodeAt(j),b=pattern.charCodeAt(j+2);
           for(var k=a;k<=b;k++)set+=String.fromCharCode(k);
           j+=3;continue;
         }
         set+=pattern.charAt(j);j++;
       }
       if(j>=pattern.length)throw new Error("Unbalanced '[' in the pattern.");
       pos=j+1;
       return {cls:set,neg:neg};
     }
     if(c==="\\"){
       var e2=pattern.charAt(pos+1);pos+=2;
       if(e2==="d")return {cls:DIGITS};
       if(e2==="w")return {cls:WORD};
       if(e2==="s")return {cls:SPACE};
       if(e2==="D")return {cls:"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ "};
       if(e2==="W")return {cls:" !@#$%^&*"};
       if(e2==="S")return {cls:WORD};
       if(e2==="n")return {lit:"\n"};
       if(e2==="t")return {lit:"\t"};
       if(!e2)throw new Error("Trailing backslash in the pattern.");
       return {lit:e2};
     }
     if(c==="."){pos++;return {cls:WORD+"-"};}
     if(c===")"||c==="|")throw new Error("Unexpected '"+c+"' in the pattern.");
     pos++;
     return {lit:c};
   }
   function gen(node){
     if(node.alt)return gen(pick(node.alt));
     if(node.seq)return node.seq.map(gen).join("");
     if(node.rep){var n=rnd(node.min,node.max),s="";for(var i=0;i<n;i++)s+=gen(node.rep);return s;}
     if(node.cls){
       if(node.neg){var pool="abcdefghijklmnopqrstuvwxyz0123456789".split("").filter(function(ch){return node.cls.indexOf(ch)<0;});return pick(pool.length?pool:["x"]);}
       return node.cls.charAt(Math.floor(Math.random()*node.cls.length));
     }
     if(node.lit!==undefined)return node.lit;
     return "";
   }
   var ast=parseAlt("");
   if(pos<pattern.length)throw new Error("Could not parse the whole pattern — stopped at character "+(pos+1)+".");
   var count=Math.min(50,Math.max(1,parseInt(($("rrCount")&&$("rrCount").value)||"8",10)||8));
   var out=[];
   for(var i2=0;i2<count;i2++)out.push(gen(ast));
   return out.join("\n");
 }},
{id:"code-highlight",cat:"Developer",name:"Syntax Highlighter — Code to HTML",desc:"Turn a code snippet into a self-contained highlighted HTML block (inline styles, no CSS file needed) for docs, READMEs and blog posts: keywords, strings, comments and numbers coloured for JavaScript, CSS or HTML. A conservative tokenizer, not a full parser — exotic syntax may colour approximately.",
 sample:"// nightly check\nfunction ready(wh) {\n  return wh === \"COMPUTE_WH\" && count > 0;\n}",
 extras:'<label class="f" for="chLang">Language</label><select id="chLang"><option value="js">JavaScript</option><option value="css">CSS</option><option value="html">HTML</option></select>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some code first.");
   var lang=($("chLang")&&$("chLang").value)||"js";
   function escH(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
   function span(color,s){return '<span style="color:'+color+'">'+escH(s)+"</span>";}
   var out="",i=0,n=inp.length;
   if(lang==="html"){
     var re=/<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|[^<]+/g,m;
     while((m=re.exec(inp))!==null){
       var tok=m[0];
       if(tok.indexOf("<!--")===0)out+=span("#6a737d",tok);
       else if(tok.charAt(0)==="<")out+=span("#22863a",tok);
       else out+=escH(tok);
     }
     return '<pre style="background:#0d1117;color:#e6edf3;padding:14px;border-radius:10px;overflow:auto;font:13px/1.5 ui-monospace,Menlo,Consolas,monospace">'+out+"</pre>";
   }
   if(lang==="css"){
     var reC=/\/\*[\s\S]*?\*\/|[{}]|[^:;{}]+(?=\s*:)|:[^;{}]+|;/g,mc;
     var inBlock=false;
     while((mc=reC.exec(inp))!==null){
       var tc=mc[0];
       if(tc.indexOf("/*")===0)out+=span("#6a737d",tc);
       else if(tc==="{"){inBlock=true;out+=escH(tc);}
       else if(tc==="}"){inBlock=false;out+=escH(tc);}
       else if(inBlock&&tc.charAt(0)===":")out+=span("#79c0ff",tc);
       else if(inBlock)out+=span("#7ee787",tc);
       else out+=span("#ffa657",tc);
     }
     return '<pre style="background:#0d1117;color:#e6edf3;padding:14px;border-radius:10px;overflow:auto;font:13px/1.5 ui-monospace,Menlo,Consolas,monospace">'+out+"</pre>";
   }
   var KW={break:1,case:1,catch:1,class:1,const:1,continue:1,debugger:1,default:1,delete:1,do:1,else:1,export:1,extends:1,finally:1,for:1,function:1,if:1,import:1,in:1,instanceof:1,let:1,new:1,return:1,super:1,switch:1,this:1,throw:1,try:1,typeof:1,var:1,void:1,while:1,with:1,yield:1,async:1,await:1,of:1,static:1,get:1,set:1,null:1,true:1,false:1,undefined:1};
   while(i<n){
     var c=inp.charAt(i);
     if(c==="/"&&inp.charAt(i+1)==="/"){var e1=inp.indexOf("\n",i);if(e1<0)e1=n;out+=span("#6a737d",inp.slice(i,e1));i=e1;continue;}
     if(c==="/"&&inp.charAt(i+1)==="*"){var e2=inp.indexOf("*/",i+2);e2=e2<0?n:e2+2;out+=span("#6a737d",inp.slice(i,e2));i=e2;continue;}
     if(c==='"'||c==="'"||c==="`"){
       var q=c,j=i+1;
       while(j<n){if(inp.charAt(j)==="\\"){j+=2;continue;}if(inp.charAt(j)===q){j++;break;}j++;}
       out+=span("#a5d6ff",inp.slice(i,j));i=j;continue;
     }
     if(/[0-9]/.test(c)){var mnum=inp.slice(i).match(/^\d[\d._xobea-fA-F]*/);out+=span("#79c0ff",mnum[0]);i+=mnum[0].length;continue;}
     if(/[A-Za-z_$]/.test(c)){
       var mw=inp.slice(i).match(/^[A-Za-z_$][A-Za-z0-9_$]*/)[0];
       out+=KW[mw]?span("#ff7b72",mw):escH(mw);
       i+=mw.length;continue;
     }
     out+=escH(c);i++;
   }
   return '<pre style="background:#0d1117;color:#e6edf3;padding:14px;border-radius:10px;overflow:auto;font:13px/1.5 ui-monospace,Menlo,Consolas,monospace">'+out+"</pre>";
 }},
{id:"base64-to-file",cat:"Developer",name:"Base64 → File",desc:"Decode a Base64 string back into a real file — the reverse of File → Base64 tools everywhere: paste the Base64 (a data: prefix is fine), name the file, pick its type, and the decoded bytes are staged on the Download bar. Image, PDF, audio, zip: if it was Base64, it comes back.",
 sample:"aGVsbG8sIHdvcmxkIQ==",
 extras:'<div class="row"><div><label class="f" for="bfName">File name</label><input type="text" id="bfName" value="decoded.txt"></div><div><label class="f" for="bfMime">File type</label><select id="bfMime"><option value="text/plain">Text (.txt)</option><option value="application/json">JSON (.json)</option><option value="image/png">PNG image</option><option value="image/jpeg">JPEG image</option><option value="application/pdf">PDF</option><option value="audio/mpeg">MP3 audio</option><option value="application/zip">ZIP archive</option><option value="application/octet-stream">Binary (any)</option></select></div></div>',
 run:function(inp){
   var s=inp.trim();
   if(!s)throw new Error("Paste a Base64 string first.");
   var comma=s.indexOf(",");
   if(s.indexOf("data:")===0&&comma>0)s=s.slice(comma+1);
   s=s.replace(/\s+/g,"").replace(/-/g,"+").replace(/_/g,"/");
   if(!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw new Error("That is not valid Base64 — it contains characters outside the Base64 alphabet.");
   while(s.length%4)s+="=";
   var bin;
   try{bin=atob(s);}catch(e){throw new Error("That is not valid Base64 — check for stray characters or a truncated paste.");}
   var bytes=new Uint8Array(bin.length);
   for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
   var name=(($("bfName")&&$("bfName").value)||"decoded.bin").trim()||"decoded.bin";
   var mime=($("bfMime")&&$("bfMime").value)||"application/octet-stream";
   dlBlob(new Blob([bytes],{type:mime}),name);
   return "Decoded "+bytes.length.toLocaleString()+" byte(s) from "+s.length.toLocaleString()+" Base64 characters.\n\n"+name+" is staged on the green Download bar below — tap it to save the file.";
 }},
{id:"dns-lookup",cat:"Developer",name:"DNS Lookup (over HTTPS)",desc:"Real DNS answers for any domain — A, AAAA, MX, TXT, NS, CNAME, SOA, CAA, SRV — fetched live from a public resolver over HTTPS (DNS-over-HTTPS). This is the one lookup tool in the hub that talks to the network: your query goes to Cloudflare's public resolver (1.1.1.1), with Google's resolver as fallback, exactly as it would from any DNS tool. The rest of Stackpile still makes no network calls with your data.",
 sample:"dataengineerhub.blog",
 extras:'<label class="f" for="dnsType">Record type</label><select id="dnsType"><option value="A">A — IPv4 addresses</option><option value="AAAA">AAAA — IPv6 addresses</option><option value="MX">MX — mail servers</option><option value="TXT">TXT — text / verification records</option><option value="NS">NS — nameservers</option><option value="CNAME">CNAME — alias target</option><option value="SOA">SOA — zone authority</option><option value="CAA">CAA — certificate authorities allowed</option><option value="SRV">SRV — service records</option><option value="ANY">All common types</option></select>',
 run:function(inp){
   var name=(inp||"").trim().replace(/^https?:\/\//,"").replace(/\/.*$/,"").replace(/\.$/,"");
   if(!name||name.indexOf(".")<0)throw new Error("Enter a domain name, e.g. dataengineerhub.blog");
   var type=($("dnsType")&&$("dnsType").value)||"A";
   var TYPES={A:1,AAAA:28,MX:15,TXT:16,NS:2,CNAME:5,SOA:6,CAA:257,SRV:33};
   var TNAMES={1:"A",2:"NS",5:"CNAME",6:"SOA",15:"MX",16:"TXT",28:"AAAA",33:"SRV",257:"CAA"};
   function query(t){
     var url="https://cloudflare-dns.com/dns-query?name="+encodeURIComponent(name)+"&type="+t;
     return fetch(url,{headers:{Accept:"application/dns-json"}}).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json();})
     .catch(function(){
       return fetch("https://dns.google/resolve?name="+encodeURIComponent(name)+"&type="+t).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json();});
     });
   }
   function render(res,tlabel){
     var out=[];
     if(res.Status===3){out.push(tlabel+": NXDOMAIN — this name does not exist.");return out;}
     if(res.Status!==0){out.push(tlabel+": resolver status "+res.Status+" (2 = SERVFAIL, 5 = REFUSED).");return out;}
     var ans=res.Answer||[];
     if(!ans.length){out.push(tlabel+": no records of this type — the domain exists but publishes none.");return out;}
     ans.forEach(function(a){out.push("  "+(TNAMES[a.type]||a.type)+"  "+a.data+"   (TTL "+a.TTL+"s)");});
     return out;
   }
   if(type==="ANY"){
     var keys=["A","AAAA","MX","TXT","NS","CNAME","SOA"];
     return Promise.all(keys.map(function(k){return query(k).then(function(r){return [k,r];}).catch(function(e){return [k,null];});})).then(function(all){
       var out=["DNS for "+name+" — live from a public resolver (DNS-over-HTTPS):",""];
       all.forEach(function(pair){out.push(pair[0]+":");if(pair[1])out=out.concat(render(pair[1],pair[0]));else out.push("  lookup failed (network or resolver unreachable)");out.push("");});
       out.push("Answers come from the resolver's cache — after a DNS change, wait for the old TTL to expire before trusting a result.");
       return out.join("\n");
     });
   }
   return query(type).then(function(res){
     var out=["DNS for "+name+" — live from a public resolver (DNS-over-HTTPS):",""];
     out=out.concat(render(res,type));
     if(res.Question&&res.Question.length)out.push("","Queried: "+res.Question[0].name+" type "+type);
     out.push("Answers come from the resolver's cache — after a DNS change, wait for the old TTL to expire before trusting a result.");
     return out.join("\n");
   }).catch(function(e){throw new Error("The lookup failed — both public resolvers were unreachable from this browser ("+(e.message||e)+"). Check your connection and try again.");});
 }},
{id:"dns-deferred",cat:"Developer",name:"DNS & IP Lookup Tools",desc:"Partly shipped, partly impossible — read carefully. DNS record lookups now WORK: use the DNS Lookup (over HTTPS) tool in this category, the one tool here that talks to a public resolver. What remains impossible in any web page — and is therefore not faked here — is raw port scanning and direct socket checks: browsers expose no such API, so a port 'checker' in a page would be theatre. Offline, this hub offers the Subnet / CIDR Calculator, IP Address Converter, IP Range tools and IPv6 tools.",
 sample:"",noInput:true,
 run:function(){
   return "Deferred, on purpose:\n\n• DNS / MX / Nameserver Lookup — needs a live resolver query.\n• Hostname → IP and Website → IP — needs live DNS.\n• Open Port Checker — browsers cannot open raw TCP probes; any in-page version would be fake.\n• My IP — needs a server to see your address; this page has none.\n\nEverything Stackpile does offer runs 100% on this device. The offline IP tools (Subnet / CIDR, IP Converter, IP Range → CIDR, IPv6) are in this same Developer list.";
 }},
{id:"responsive-deferred",cat:"Developer",name:"Responsive Website Tester",desc:"Honestly deferred — not a working tool. Testing how an arbitrary website looks at phone / tablet / desktop widths means loading that site inside frames at several sizes and screenshotting it. Most real sites refuse to be framed (X-Frame-Options / CSP frame-ancestors), and a static page cannot screenshot cross-origin content at all — so an in-page version would show blank boxes for exactly the sites you would test. Your browser's own device toolbar (DevTools → Toggle device toolbar) does this job properly, locally, today.",
 sample:"",noInput:true,
 run:function(){
   return "Deferred, on purpose:\n\nA responsive tester needs (1) the target site framed at several widths — most sites block framing — and (2) screenshots of cross-origin frames — browsers forbid that to pages.\n\nUse instead: your browser DevTools device toolbar (Ctrl+Shift+M in Chrome / Firefox) — real rendering, every width, no upload. This entry stays in the list so the gap is visible rather than silently missing.";
 }}
);
TOOLS.push(
{id:"json5-tool",cat:"Data & Formats",name:"JSON5 Validator & Converter",desc:"Validate JSON5 — the relaxed JSON humans actually write (comments, unquoted keys, single quotes, trailing commas, hex numbers) — and convert it to strict JSON. Every relaxation that had to be normalised is listed under the result. NaN and Infinity have no strict-JSON form, so they become null and are called out.",
 sample:"{\n  // nightly job\n  warehouse: 'COMPUTE_WH',\n  retries: 0x3,\n  ratio: .5,\n  tags: ['etl', 'nightly',],\n}",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some JSON5 first.");
   var notes=[],s=inp,i=0,n=s.length,out="";
   function noteOnce(msg){if(notes.indexOf(msg)<0)notes.push(msg);}
   while(i<n){
     var c=s.charAt(i);
     if(c==="/"&&s.charAt(i+1)==="/"){while(i<n&&s.charAt(i)!=="\n")i++;noteOnce("comments removed");continue;}
     if(c==="/"&&s.charAt(i+1)==="*"){var e=s.indexOf("*/",i+2);i=e<0?n:e+2;noteOnce("comments removed");continue;}
     if(c==='"'){
       var str=c;i++;
       while(i<n){var ch=s.charAt(i);str+=ch;if(ch==="\\"){str+=s.charAt(i+1)||"";i+=2;continue;}if(ch===c){i++;break;}i++;}
       out+=str;continue;
     }
     if(c==="'"){
       var inner="";i++;
       while(i<n){var ch2=s.charAt(i);if(ch2==="\\"){var nx=s.charAt(i+1);if(nx==="'")inner+="'";else if(nx==="n")inner+="\n";else if(nx==="t")inner+="\t";else if(nx==="r")inner+="\r";else inner+=nx;i+=2;continue;}if(ch2==="'"){i++;break;}if(ch2==='"')inner+='\\"';else inner+=ch2;i++;}
       out+='"'+inner.replace(/\n/g,"\\n")+'"';
       noteOnce("single-quoted strings converted");
       continue;
     }
     out+=c;i++;
   }
   var t=out;
   t=t.replace(/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$]*)(\s*:)/g,function(m,p1,k,p3){noteOnce("unquoted keys quoted");return p1+'"'+k+'"'+p3;});
   t=t.replace(/,\s*([}\]])/g,function(m,p){noteOnce("trailing commas removed");return p;});
   t=t.replace(/:\s*0x([0-9a-fA-F]+)/g,function(m,h){noteOnce("hex numbers converted to decimal");return ": "+parseInt(h,16);});
   t=t.replace(/:\s*\+?(\.\d+)/g,function(m,d){noteOnce("leading-dot numbers normalised");return ": 0"+d;});
   t=t.replace(/:\s*\+(\d)/g,": $1");
   t=t.replace(/\bNaN\b/g,function(){noteOnce("NaN has no strict JSON form — written as null");return "null";});
   t=t.replace(/-?\bInfinity\b/g,function(){noteOnce("Infinity has no strict JSON form — written as null");return "null";});
   var obj;
   try{obj=JSON.parse(t);}
   catch(e){throw new Error("Still not valid after JSON5 normalisation: "+e.message);}
   return JSON.stringify(obj,null,2)+(notes.length?"\n\n— JSON5 relaxations normalised —\n"+notes.map(function(x){return "• "+x;}).join("\n"):"\n\n(No relaxations needed — this was already strict JSON.)");
 }},
{id:"json-fixer",cat:"Data & Formats",name:"JSON Fixer",desc:"Repair the JSON that arrives broken from logs, emails and hand edits: strip a BOM and // comments, single quotes → double, unquoted keys quoted, Python's True / False / None → true / false / null, trailing commas removed. Each fix applied is listed; if the result still will not parse, the real parse error is reported instead of a silent mangling.",
 sample:"{'name': 'nightly', 'active': True, 'tags': ['etl',], /* note */ 'owner': None}",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste the broken JSON first.");
   var fixes=[],s=inp.replace(/^\ufeff/,"");
   if(s!==inp)fixes.push("byte-order mark stripped");
   var t=s.replace(/'(?:\\.|[^'\\])*'/g,function(m){
     fixes.push("single-quoted strings converted");
     var inner=m.slice(1,-1).replace(/\\'/g,"'").replace(/"/g,'\\"');
     return '"'+inner+'"';
   });
   t=t.replace(/\/\/[^\n]*/g,function(){fixes.push("line comments removed");return "";});
   t=t.replace(/\/\*[\s\S]*?\*\//g,function(){fixes.push("block comments removed");return "";});
   t=t.replace(/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$]*)(\s*:)/g,function(m,p1,k,p3){fixes.push("unquoted keys quoted");return p1+'"'+k+'"'+p3;});
   t=t.replace(/\bTrue\b/g,function(){fixes.push("Python True → true");return "true";});
   t=t.replace(/\bFalse\b/g,function(){fixes.push("Python False → false");return "false";});
   t=t.replace(/\bNone\b/g,function(){fixes.push("Python None → null");return "null";});
   t=t.replace(/,\s*([}\]])/g,function(m,p){fixes.push("trailing commas removed");return p;});
   var obj;
   try{obj=JSON.parse(t);}
   catch(e){throw new Error("Could not fix this into valid JSON. After the automatic repairs, the parser says: "+e.message+" — the damage is structural (a missing bracket or comma), which no honest auto-fix should guess at.");}
   var uniq=[];fixes.forEach(function(f){if(uniq.indexOf(f)<0)uniq.push(f);});
   return JSON.stringify(obj,null,2)+"\n\n— Fixes applied —\n"+(uniq.length?uniq.map(function(x){return "• "+x;}).join("\n"):"• none needed; it parsed as-is");
 }},
{id:"json-cleaner",cat:"Data & Formats",name:"JSON Cleaner",desc:"Strip the noise out of a JSON document: null values, empty strings, empty objects and empty arrays removed recursively (tick what counts as noise), and duplicate values dropped from arrays of scalars. The result reports how many entries each rule removed — handy before feeding API payloads to a schema generator or a diff.",
 sample:'{"id":1,"name":"Asha","nickname":"","team":null,"tags":["etl","etl","nightly"],"meta":{},"history":[],"address":{"city":"Hyd","line2":""}}',
 extras:'<label class="check"><input type="checkbox" id="jcNulls" checked> Remove nulls</label><label class="check"><input type="checkbox" id="jcEmptyStr" checked> Remove empty strings</label><label class="check"><input type="checkbox" id="jcEmptyObj" checked> Remove empty objects / arrays</label><label class="check"><input type="checkbox" id="jcDupes" checked> De-duplicate scalar arrays</label>',
 run:function(inp){
   var obj;
   try{obj=JSON.parse(inp);}catch(e){throw new Error("Invalid JSON: "+e.message);}
   var counts={nulls:0,emptyStr:0,emptyObj:0,dupes:0};
   var dropNulls=$("jcNulls")&&$("jcNulls").checked,dropStr=$("jcEmptyStr")&&$("jcEmptyStr").checked,dropObj=$("jcEmptyObj")&&$("jcEmptyObj").checked,dropDup=$("jcDupes")&&$("jcDupes").checked;
   function isEmptyObj(v){return v&&typeof v==="object"&&Object.keys(v).length===0;}
   function clean(v){
     if(Array.isArray(v)){
       var arr=v.map(clean).filter(function(x){
         if(dropNulls&&x===null){counts.nulls++;return false;}
         if(dropStr&&x===""){counts.emptyStr++;return false;}
         if(dropObj&&isEmptyObj(x)){counts.emptyObj++;return false;}
         return true;
       });
       if(dropDup){
         var seen={},out=[];
         arr.forEach(function(x){
           if(x===null||typeof x!=="object"){var k=typeof x+":"+String(x);if(seen[k]){counts.dupes++;return;}seen[k]=1;}
           out.push(x);
         });
         arr=out;
       }
       return arr;
     }
     if(v&&typeof v==="object"){
       var o={};
       Object.keys(v).forEach(function(k){
         var cv=clean(v[k]);
         if(dropNulls&&cv===null){counts.nulls++;return;}
         if(dropStr&&cv===""){counts.emptyStr++;return;}
         if(dropObj&&isEmptyObj(cv)){counts.emptyObj++;return;}
         o[k]=cv;
       });
       return o;
     }
     return v;
   }
   var cleaned=clean(obj);
   var parts=[];
   if(dropNulls)parts.push(counts.nulls+" null(s)");
   if(dropStr)parts.push(counts.emptyStr+" empty string(s)");
   if(dropObj)parts.push(counts.emptyObj+" empty object/array entr(ies)");
   if(dropDup)parts.push(counts.dupes+" duplicate array value(s)");
   return JSON.stringify(cleaned,null,2)+"\n\n— Removed —\n"+parts.join(" · ");
 }},
{id:"json-proto",cat:"Data & Formats",name:"JSON → Protobuf Schema",desc:"Infer a proto3 message from a JSON example: strings, int64 / double by shape, bools, nested messages named after their keys, and repeated fields for arrays. Field numbers follow the key order of your example — re-order before you ship it, because in protobuf the numbers are the contract.",
 sample:'{"order_id":1024,"customer":"Asha","total":249.5,"paid":true,"tags":["etl"],"address":{"city":"Hyd","pin":500081}}',
 extras:'<label class="f" for="jpName">Message name</label><input type="text" id="jpName" value="Root">',
 run:function(inp){
   var obj;
   try{obj=JSON.parse(inp);}catch(e){throw new Error("Invalid JSON: "+e.message);}
   if(Array.isArray(obj))obj=obj[0];
   if(!obj||typeof obj!=="object")throw new Error("The top level needs to be a JSON object (or an array of objects).");
   var rootName=SPX.pascal((($("jpName")&&$("jpName").value)||"Root").trim()||"Root");
   var messages=[],seen={};
   function typeOfVal(v,key){
     if(Array.isArray(v)){
       var inner=v.length?v[0]:null;
       return "repeated "+typeOfVal(inner,key).replace(/^repeated /,"");
     }
     if(v===null)return "string";
     if(typeof v==="object"){
       var nm=SPX.pascal(key);
       build(v,nm);
       return nm;
     }
     if(typeof v==="number")return v%1===0?"int64":"double";
     if(typeof v==="boolean")return "bool";
     return "string";
   }
   function build(o,name){
     if(seen[name])return;
     seen[name]=1;
     var fields=Object.keys(o).map(function(k,idx){return "  "+typeOfVal(o[k],k)+" "+k+" = "+(idx+1)+";";});
     messages.push({name:name,fields:fields});
   }
   build(obj,rootName);
   var ordered=messages.filter(function(m){return m.name===rootName;}).concat(messages.filter(function(m){return m.name!==rootName;}));
   return 'syntax = "proto3";\n\n'+ordered.map(function(m){return "message "+m.name+" {\n"+m.fields.join("\n")+"\n}";}).join("\n\n");
 }},
{id:"json-php",cat:"Data & Formats",name:"JSON → PHP Array",desc:"Convert JSON to a PHP array literal — the format WordPress configs, Laravel seeds and legacy PHP services eat: array( 'key' => value ) with strings single-quoted and escaped, nested arrays indented, null as NULL.",
 sample:'{"name":"nightly","retries":2,"active":true,"tags":["etl","dbt"],"owner":{"team":"data"},"note":null}',
 run:function(inp){
   var obj;
   try{obj=JSON.parse(inp);}catch(e){throw new Error("Invalid JSON: "+e.message);}
   function phpStr(s){return "'"+String(s).replace(/\\/g,"\\\\").replace(/'/g,"\\'")+"'";}
   function conv(v,ind){
     var pad=new Array(ind+1).join("  ");
     if(v===null)return "NULL";
     if(typeof v==="boolean")return v?"true":"false";
     if(typeof v==="number")return String(v);
     if(typeof v==="string")return phpStr(v);
     if(Array.isArray(v)){
       if(!v.length)return "array()";
       return "array(\n"+v.map(function(x){return pad+"  "+conv(x,ind+1)+",";}).join("\n")+"\n"+pad+")";
     }
     var keys=Object.keys(v);
     if(!keys.length)return "array()";
     return "array(\n"+keys.map(function(k){return pad+"  "+phpStr(k)+" => "+conv(v[k],ind+1)+",";}).join("\n")+"\n"+pad+")";
   }
   return conv(obj,0)+";";
 }},
{id:"json-codegen",cat:"Data & Formats",name:"JSON → Code — Java · C# · Dart · Objective-C · JavaScript",desc:"Generate model classes from a JSON example in the five languages the dedicated generators do not cover: Java POJOs, C# classes, Dart classes, Objective-C interfaces and JavaScript classes with JSDoc typedefs. Nested objects become their own classes, named after their keys. (Python, Go, TypeScript and JSON Schema have their own generators in this hub.)",
 sample:'{"order_id":1024,"customer":"Asha","total":249.5,"paid":true,"tags":["etl"],"address":{"city":"Hyd","pin":500081}}',
 extras:'<div class="row"><div><label class="f" for="jcLang">Language</label><select id="jcLang"><option value="java">Java</option><option value="csharp">C#</option><option value="dart">Dart</option><option value="objc">Objective-C</option><option value="javascript">JavaScript (JSDoc)</option></select></div><div><label class="f" for="jcRoot">Root class name</label><input type="text" id="jcRoot" value="Root"></div></div>',
 run:function(inp){
   var obj;
   try{obj=JSON.parse(inp);}catch(e){throw new Error("Invalid JSON: "+e.message);}
   var lang=($("jcLang")&&$("jcLang").value)||"java";
   var root=SPX.pascal((($("jcRoot")&&$("jcRoot").value)||"Root").trim()||"Root");
   return SPX.codegen(obj,lang,root);
 }},
{id:"xml-codegen",cat:"Data & Formats",name:"XML → Code — 9 Languages",desc:"Generate model classes from an XML example — Java, C#, Dart, Objective-C, JavaScript, Python, Go, TypeScript or a JSON Schema. Attributes become @-prefixed fields, repeated elements become lists, and text content lands in #text. Types are inferred from the example's values, so feed it a representative document.",
 sample:"<order><id>1024</id><customer>Asha</customer><total>249.5</total><paid>true</paid><item><sku>A-1</sku><qty>2</qty></item><item><sku>B-2</sku><qty>1</qty></item></order>",
 extras:'<div class="row"><div><label class="f" for="xcLang">Language</label><select id="xcLang"><option value="java">Java</option><option value="csharp">C#</option><option value="dart">Dart</option><option value="objc">Objective-C</option><option value="javascript">JavaScript (JSDoc)</option><option value="python">Python</option><option value="go">Go</option><option value="typescript">TypeScript</option><option value="jsonschema">JSON Schema</option></select></div><div><label class="f" for="xcRoot">Root class name (blank = root element)</label><input type="text" id="xcRoot" value=""></div></div>',
 run:function(inp){
   var obj=SPX.xmlToObj(inp);
   var rootKey=Object.keys(obj)[0];
   var lang=($("xcLang")&&$("xcLang").value)||"java";
   var root=(($("xcRoot")&&$("xcRoot").value)||"").trim()||SPX.pascal(rootKey);
   var val=obj[rootKey];
   if(!val||typeof val!=="object"||Array.isArray(val))throw new Error("The root element needs child elements or attributes to generate classes from.");
   return SPX.codegen(val,lang,root);
 }},
{id:"yaml-codegen",cat:"Data & Formats",name:"YAML → Code — 9 Languages",desc:"Generate model classes from a YAML example — Java, C#, Dart, Objective-C, JavaScript, Python, Go, TypeScript or a JSON Schema. The YAML is parsed by this hub's own everyday-YAML parser (maps, lists, scalars), so deeply exotic YAML (anchors, multi-line documents) may need simplifying first — the tool reports what it cannot parse instead of guessing.",
 sample:"order_id: 1024\ncustomer: Asha\ntotal: 249.5\npaid: true\ntags:\n  - etl\n  - dbt\naddress:\n  city: Hyd\n  pin: 500081",
 extras:'<div class="row"><div><label class="f" for="ycLang">Language</label><select id="ycLang"><option value="java">Java</option><option value="csharp">C#</option><option value="dart">Dart</option><option value="objc">Objective-C</option><option value="javascript">JavaScript (JSDoc)</option><option value="python">Python</option><option value="go">Go</option><option value="typescript">TypeScript</option><option value="jsonschema">JSON Schema</option></select></div><div><label class="f" for="ycRoot">Root class name</label><input type="text" id="ycRoot" value="Root"></div></div>',
 run:function(inp){
   var obj=SPX.parseYAML(inp);
   if(!obj||typeof obj!=="object")throw new Error("The YAML needs to be a map (or a list of maps) at the top level.");
   var lang=($("ycLang")&&$("ycLang").value)||"java";
   var root=SPX.pascal((($("ycRoot")&&$("ycRoot").value)||"Root").trim()||"Root");
   return SPX.codegen(obj,lang,root);
 }},
{id:"xml-xpath",cat:"Data & Formats",name:"XPath Tester & XML Text Extractor",desc:"Run an XPath expression against an XML document with the browser's own XPath engine and see the matched nodes, values or text — or tick the box to skip XPath and pull the document's full text content out instead. Namespaced documents may need the prefixes your document declares; an expression the engine rejects is reported as-is.",
 sample:"<catalog><book id=\"1\"><title>Data Pipelines</title><price>10</price></book><book id=\"2\"><title>SQL Basics</title><price>12</price></book></catalog>",
 extras:'<div class="row"><div><label class="f" for="xxPath">XPath expression</label><input type="text" id="xxPath" value="//book/title"></div></div><label class="check"><input type="checkbox" id="xxText"> Extract all text content instead of running XPath</label>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some XML first.");
   var doc=new DOMParser().parseFromString(inp.trim(),"text/xml");
   if(doc.getElementsByTagName("parsererror").length)throw new Error("That is not valid XML — check for unclosed tags or unescaped & characters.");
   if($("xxText")&&$("xxText").checked){
     return (doc.documentElement.textContent||"").replace(/\s+\n/g,"\n").trim();
   }
   var expr=(($("xxPath")&&$("xxPath").value)||"").trim();
   if(!expr)throw new Error("Enter an XPath expression (or tick the text-extraction box).");
   var result;
   try{result=document.evaluate(expr,doc,null,XPathResult.ANY_TYPE,null);}
   catch(e){throw new Error("The XPath engine rejected that expression: "+e.message);}
   var out=[];
   if(result.resultType===XPathResult.NUMBER_TYPE)return "Number result: "+result.numberValue;
   if(result.resultType===XPathResult.STRING_TYPE)return "String result: "+result.stringValue;
   if(result.resultType===XPathResult.BOOLEAN_TYPE)return "Boolean result: "+result.booleanValue;
   var node;
   while((node=result.iterateNext())){
     if(node.nodeType===2)out.push("@"+node.name+" = "+node.value);
     else if(node.nodeType===3)out.push(node.nodeValue);
     else if(node.nodeType===1)out.push(new XMLSerializer().serializeToString(node));
     else out.push(String(node.nodeValue||""));
   }
   if(!out.length)return "No matches for "+expr;
   return out.length+" match(es):\n\n"+out.join("\n");
 }},
{id:"xml-xslt",cat:"Data & Formats",name:"XSLT Transformer",desc:"Apply an XSLT stylesheet to an XML document with the browser's built-in XSLT processor. Paste the XML, a line containing only ===, then the stylesheet — the same two-document convention as the XML Diff tool. Output is the transformed result (text, XML or HTML depending on the stylesheet's output method).",
 sample:"<catalog><book><title>Data Pipelines</title></book><book><title>SQL Basics</title></book></catalog>\n===\n<xsl:stylesheet version=\"1.0\" xmlns:xsl=\"http://www.w3.org/1999/XSL/Transform\"><xsl:output method=\"text\"/><xsl:template match=\"/\">Titles: <xsl:for-each select=\"//book\"><xsl:value-of select=\"title\"/>; </xsl:for-each></xsl:template></xsl:stylesheet>",
 run:function(inp){
   var parts=inp.split(/^\s*===\s*$/m);
   if(parts.length<2)throw new Error("Paste the XML, then a line with just ===, then the XSLT stylesheet.");
   if(typeof XSLTProcessor==="undefined")throw new Error("This browser has no XSLT processor (Safari removed it) — try Chrome or Firefox for this tool.");
   var xmlDoc=new DOMParser().parseFromString(parts[0].trim(),"text/xml");
   if(xmlDoc.getElementsByTagName("parsererror").length)throw new Error("The XML side is not valid XML.");
   var xslDoc=new DOMParser().parseFromString(parts.slice(1).join("\n===\n").trim(),"text/xml");
   if(xslDoc.getElementsByTagName("parsererror").length)throw new Error("The stylesheet side is not valid XML.");
   var proc=new XSLTProcessor();
   try{proc.importStylesheet(xslDoc);}
   catch(e){throw new Error("The stylesheet was rejected: "+e.message);}
   var frag=proc.transformToFragment(xmlDoc,document);
   var holder=document.createElement("div");
   holder.appendChild(frag);
   var xmlOut=Array.prototype.map.call(holder.childNodes,function(nd){
     return nd.nodeType===1?new XMLSerializer().serializeToString(nd):(nd.nodeValue||"");
   }).join("");
   return xmlOut||holder.textContent||"";
 }},
{id:"xml-validator",cat:"Data & Formats",name:"XML Validator",desc:"Check an XML document for well-formedness with the browser's real XML parser and get a structural summary: root element, element and attribute counts, maximum depth. If the document is malformed, the parser's own complaint is shown. (DTD / XSD schema validation needs the schema engine of a server tool — this checks the document itself, thoroughly.)",
 sample:"<catalog><book id=\"1\"><title>Data Pipelines</title></book></catalog>",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some XML first.");
   var doc=new DOMParser().parseFromString(inp.trim(),"text/xml");
   var err=doc.getElementsByTagName("parsererror");
   if(err.length){
     return "✗ Not well-formed XML.\n\nThe parser reports:\n"+(err[0].textContent||"").replace(/\s+/g," ").trim().slice(0,400);
   }
   var total=0,attrs=0,maxDepth=0;
   function walk(el,depth){
     total++;attrs+=el.attributes.length;maxDepth=Math.max(maxDepth,depth);
     for(var i=0;i<el.childNodes.length;i++)if(el.childNodes[i].nodeType===1)walk(el.childNodes[i],depth+1);
   }
   walk(doc.documentElement,1);
   var ns=doc.documentElement.namespaceURI;
   return ["✓ Well-formed XML.","",
     "Root element: <"+doc.documentElement.tagName+">",
     "Elements: "+total,
     "Attributes: "+attrs,
     "Maximum depth: "+maxDepth,
     ns&&ns!=="null"?"Namespace: "+ns:"Namespace: (none declared on the root)"].join("\n");
 }},
{id:"yaml-xml",cat:"Data & Formats",name:"YAML → XML",desc:"Convert YAML to XML: maps become nested elements, lists become repeated <item> elements under their key, scalars become text. Attribute-style data has no YAML equivalent here, so everything is elements — predictable output your pipelines can rely on.",
 sample:"name: nightly_etl\nretries: 2\ntags:\n  - etl\n  - nightly\nowner:\n  team: data",
 extras:'<label class="f" for="yxRoot">Root element name</label><input type="text" id="yxRoot" value="root">',
 run:function(inp){
   var obj=SPX.parseYAML(inp);
   function tagName(k){
     var t=String(k).replace(/[^a-zA-Z0-9_.-]/g,"_");
     if(!/^[a-zA-Z_]/.test(t))t="_"+t;
     return t;
   }
   function escX(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
   function conv(v,key,ind){
     var pad=new Array(ind+1).join("  "),tag=tagName(key);
     if(Array.isArray(v)){
       if(!v.length)return pad+"<"+tag+" />";
       return pad+"<"+tag+">\n"+v.map(function(x){return conv(x,"item",ind+1);}).join("\n")+"\n"+pad+"</"+tag+">";
     }
     if(v&&typeof v==="object"){
       var keys=Object.keys(v);
       if(!keys.length)return pad+"<"+tag+" />";
       return pad+"<"+tag+">\n"+keys.map(function(k){return conv(v[k],k,ind+1);}).join("\n")+"\n"+pad+"</"+tag+">";
     }
     if(v===null)return pad+"<"+tag+" />";
     return pad+"<"+tag+">"+escX(v)+"</"+tag+">";
   }
   var root=((($("yxRoot")&&$("yxRoot").value)||"root").trim())||"root";
   if(obj&&typeof obj==="object"&&!Array.isArray(obj)){
     var keys=Object.keys(obj);
     return "<"+tagName(root)+">\n"+keys.map(function(k){return conv(obj[k],k,1);}).join("\n")+"\n</"+tagName(root)+">";
   }
   return conv(obj,root,0);
 }},
{id:"yaml-csv",cat:"Data & Formats",name:"YAML → CSV",desc:"Convert a YAML list of records into CSV — the shape warehouse seed files and config exports actually ship in. A single map becomes a one-row CSV; anything else is reported, not mangled.",
 sample:"- id: 1\n  name: Asha\n  role: Data Engineer\n- id: 2\n  name: Ravi\n  role: Architect",
 run:function(inp){
   var obj=SPX.parseYAML(inp);
   var rows=Array.isArray(obj)?obj:(obj&&typeof obj==="object"?[obj]:null);
   if(!rows)throw new Error("The YAML needs to be a list of records (or one map).");
   if(!rows.length)return "";
   if(rows.some(function(r){return !r||typeof r!=="object"||Array.isArray(r);}))throw new Error("Every item in the list needs to be a map of fields.");
   var keys=[];
   rows.forEach(function(r){Object.keys(r).forEach(function(k){if(keys.indexOf(k)<0)keys.push(k);});});
   var lines=[keys.map(csvEscape).join(",")];
   rows.forEach(function(r){
     lines.push(keys.map(function(k){
       var v=r[k];
       if(v&&typeof v==="object")v=JSON.stringify(v);
       return csvEscape(v===null||v===undefined?"":String(v));
     }).join(","));
   });
   return lines.join("\n");
 }},
{id:"toml-validator",cat:"Data & Formats",name:"TOML Validator",desc:"Validate TOML configuration (pyproject.toml, Cargo.toml, dbt profiles) and see it as JSON: sections, key/value pairs, strings, numbers, booleans, dates, arrays and inline tables. Errors are reported with their line number. The parser covers everyday TOML; multi-line basic strings and dotted-key edge cases beyond that are reported rather than misread.",
 sample:"[tool.demo]\nname = \"nightly\"\nretries = 2\nactive = true\nports = [8000, 8001]",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some TOML first.");
   var root={},current=root;
   function setPath(base,path,val){
     var node=base;
     for(var i=0;i<path.length-1;i++){
       if(!node[path[i]]||typeof node[path[i]]!=="object")node[path[i]]={};
       node=node[path[i]];
     }
     node[path[path.length-1]]=val;
   }
   function parseValue(raw,lineNo){
     raw=raw.trim();
     if(raw.charAt(0)==='"'){
       if(raw.indexOf('"""')===0)throw new Error("Line "+lineNo+": multi-line strings are outside this validator's subset.");
       var m=raw.match(/^"((?:\\.|[^"\\])*)"\s*(#.*)?$/);
       if(!m)throw new Error("Line "+lineNo+": malformed string.");
       try{return JSON.parse('"'+m[1]+'"');}catch(e){return m[1];}
     }
     if(raw.charAt(0)==="'"){
       var m2=raw.match(/^'([^']*)'\s*(#.*)?$/);
       if(!m2)throw new Error("Line "+lineNo+": malformed literal string.");
       return m2[1];
     }
     if(raw.charAt(0)==="["){
       if(raw.charAt(raw.length-1)!=="]")throw new Error("Line "+lineNo+": array is not closed on this line (multi-line arrays are outside this subset).");
       var inner=raw.slice(1,-1).trim();
       if(!inner)return [];
       return splitTop(inner).map(function(x){return parseValue(x,lineNo);});
     }
     if(raw.charAt(0)==="{"){
       if(raw.charAt(raw.length-1)!=="}")throw new Error("Line "+lineNo+": inline table is not closed.");
       var obj={};
       var innerT=raw.slice(1,-1).trim();
       if(innerT)splitTop(innerT).forEach(function(pair){
         var eq=pair.indexOf("=");
         if(eq<0)throw new Error("Line "+lineNo+": bad inline table entry.");
         obj[pair.slice(0,eq).trim()]=parseValue(pair.slice(eq+1),lineNo);
       });
       return obj;
     }
     var bare=raw.replace(/\s*#.*$/,"").trim();
     if(bare==="true")return true;
     if(bare==="false")return false;
     if(/^-?\d+$/.test(bare.replace(/_/g,"")))return parseInt(bare.replace(/_/g,""),10);
     if(/^-?\d[\d_]*\.\d+([eE][+-]?\d+)?$/.test(bare)||/^-?\d+([eE][+-]?\d+)$/.test(bare.replace(/_/g,"")))return parseFloat(bare.replace(/_/g,""));
     if(/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?$/.test(bare))return bare;
     if(/^\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(bare))return bare;
     throw new Error("Line "+lineNo+": unrecognised value '"+bare.slice(0,40)+"'.");
   }
   function splitTop(s){
     var parts=[],depth=0,cur="",inStr=false,q="";
     for(var i=0;i<s.length;i++){
       var c=s.charAt(i);
       if(inStr){cur+=c;if(c===q)inStr=false;continue;}
       if(c==='"'||c==="'"){inStr=true;q=c;cur+=c;continue;}
       if(c==="["||c==="{")depth++;
       if(c==="]"||c==="}")depth--;
       if(c===","&&depth===0){parts.push(cur);cur="";continue;}
       cur+=c;
     }
     if(cur.trim())parts.push(cur);
     return parts;
   }
   var lines=inp.replace(/\r\n?/g,"\n").split("\n");
   for(var li=0;li<lines.length;li++){
     var line=lines[li].trim();
     if(!line||line.charAt(0)==="#")continue;
     if(line.charAt(0)==="["){
       var isArrTable=line.indexOf("[[")===0;
       var close=line.indexOf(isArrTable?"]]":"]");
       if(close<0)throw new Error("Line "+(li+1)+": section header is not closed.");
       var path=line.slice(isArrTable?2:1,close).split(".").map(function(p){return p.trim().replace(/^["']|["']$/g,"");});
       if(path.some(function(p){return !p;}))throw new Error("Line "+(li+1)+": empty section name.");
       if(isArrTable){
         var parent=root;
         for(var pi=0;pi<path.length-1;pi++){if(!parent[path[pi]])parent[path[pi]]={};parent=parent[path[pi]];}
         var lastKey=path[path.length-1];
         if(!Array.isArray(parent[lastKey]))parent[lastKey]=[];
         var fresh={};parent[lastKey].push(fresh);
         current=fresh;
       }else{
         current=root;
         path.forEach(function(p){if(!current[p]||typeof current[p]!=="object"||Array.isArray(current[p]))current[p]={};current=current[p];});
       }
       continue;
     }
     var eqIdx=line.indexOf("=");
     if(eqIdx<0)throw new Error("Line "+(li+1)+": expected 'key = value'.");
     var keyPath=line.slice(0,eqIdx).split(".").map(function(p){return p.trim().replace(/^["']|["']$/g,"");});
     if(keyPath.some(function(p){return !p;}))throw new Error("Line "+(li+1)+": empty key.");
     setPath(current,keyPath,parseValue(line.slice(eqIdx+1),li+1));
   }
   return "✓ Valid TOML (everyday subset) — parsed structure:\n\n"+JSON.stringify(root,null,2);
 }},
{id:"csv-multiline",cat:"Data & Formats",name:"CSV → Multiline Records",desc:"Expand CSV into readable multiline records — one block per row, 'Header: value' per line — for pasting a row into a ticket, an email or a review doc without the comma soup. The reverse direction of the multiline listings other CSV tools produce.",
 sample:"id,name,role\n1,Asha,Data Engineer\n2,Ravi,Architect",
 run:function(inp){
   var rows=parseCSV(inp);
   if(rows.length<2)throw new Error("CSV needs a header row plus at least one data row.");
   var head=rows[0];
   var out=[];
   for(var i=1;i<rows.length;i++){
     out.push("— Record "+i+" —");
     head.forEach(function(h,j){out.push(h+": "+(rows[i][j]===undefined?"":rows[i][j]));});
     out.push("");
   }
   return out.join("\n").trim();
 }},
{id:"csv-escape",cat:"Data & Formats",name:"CSV Escape / Unescape",desc:"The field-level CSV rules, isolated: escape one field per line into its quoted CSV form (quotes doubled, fields wrapped when they contain commas, quotes or newlines), unescape a CSV record back to plain fields, or wrap a whole block as a single field. What the converters do internally, visible.",
 sample:"He said \"hello, world\"\nplain field\ntrailing space ",
 extras:'<label class="f" for="ceMode">Action</label><select id="ceMode"><option value="escape">Escape — one field per line</option><option value="unescape">Unescape — parse one record into fields</option><option value="field">Escape the whole input as ONE field</option></select>',
 run:function(inp){
   var mode=($("ceMode")&&$("ceMode").value)||"escape";
   if(mode==="field")return csvEscape(inp);
   if(mode==="unescape"){
     var rows=parseCSV(inp);
     if(!rows.length)return "";
     return rows[0].map(function(f,i){return "Field "+(i+1)+": "+f;}).join("\n");
   }
   return inp.split("\n").map(function(l){return csvEscape(l);}).join("\n");
 }},
{id:"tsv-converter",cat:"Data & Formats",name:"TSV Converter — JSON · XML · HTML · CSV",desc:"The full TSV family in one tool: tab-separated data out to JSON, XML, an HTML table or CSV. (The TSV ⇄ CSV quick swap has its own tool; this one is the converter hub for TSV the way the CSV tools are for CSV.)",
 sample:"id\tname\trole\n1\tAsha\tData Engineer\n2\tRavi\tArchitect",
 extras:'<label class="f" for="tvTo">Convert to</label><select id="tvTo"><option value="json">JSON</option><option value="xml">XML</option><option value="html">HTML table</option><option value="csv">CSV</option></select>',
 run:function(inp){
   var lines=inp.replace(/\r\n?/g,"\n").split("\n").filter(function(l){return l.length;});
   if(lines.length<2)throw new Error("TSV needs a header row plus at least one data row (tab-separated).");
   var head=lines[0].split("\t"),rows=lines.slice(1).map(function(l){return l.split("\t");});
   var to=($("tvTo")&&$("tvTo").value)||"json";
   if(to==="csv")return [head.map(csvEscape).join(",")].concat(rows.map(function(r){return r.map(csvEscape).join(",");})).join("\n");
   if(to==="json"){
     return JSON.stringify(rows.map(function(r){var o={};head.forEach(function(h,j){o[h]=r[j]===undefined?"":r[j];});return o;}),null,2);
   }
   function escX(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
   function tag(k){var t=String(k).replace(/[^a-zA-Z0-9_.-]/g,"_");return /^[a-zA-Z_]/.test(t)?t:"_"+t;}
   if(to==="xml"){
     var out=["<rows>"];
     rows.forEach(function(r){
       out.push("  <row>");
       head.forEach(function(h,j){out.push("    <"+tag(h)+">"+escX(r[j]===undefined?"":r[j])+"</"+tag(h)+">");});
       out.push("  </row>");
     });
     out.push("</rows>");
     return out.join("\n");
   }
   var html=["<table>","  <thead>","    <tr>"+head.map(function(h){return "<th>"+escX(h)+"</th>";}).join("")+"</tr>","  </thead>","  <tbody>"];
   rows.forEach(function(r){html.push("    <tr>"+head.map(function(h,j){return "<td>"+escX(r[j]===undefined?"":r[j])+"</td>";}).join("")+"</tr>");});
   html.push("  </tbody>","</table>");
   return html.join("\n");
 }},
{id:"random-xml",cat:"Data & Formats",name:"Random XML Generator",desc:"Generate a plausible random XML document — a root element wrapping N item elements, each with an id attribute and name / amount / date / active fields drawn from built-in lists. Fixtures for parser tests, XSLT practice and pipeline drills; the values are invented for testing and labelled as such by their shape.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="rxRoot">Root element</label><input type="text" id="rxRoot" value="records"></div><div><label class="f" for="rxItem">Item element</label><input type="text" id="rxItem" value="record"></div><div><label class="f" for="rxCount">Items (1–50)</label><input type="number" id="rxCount" value="5" min="1" max="50"></div></div>',
 noInput:true,
 run:function(){
   function tag(k,fallback){var t=String(k||"").trim().replace(/[^a-zA-Z0-9_.-]/g,"_");return /^[a-zA-Z_]/.test(t)?t:fallback;}
   var root=tag(($("rxRoot")&&$("rxRoot").value),"records");
   var item=tag(($("rxItem")&&$("rxItem").value),"record");
   var count=Math.min(50,Math.max(1,parseInt(($("rxCount")&&$("rxCount").value)||"5",10)||5));
   var names=["Asha","Ravi","Meena","Kiran","Divya","Arjun","Priya","Vikram","Ananya","Rahul"];
   var cities=["Hyderabad","Bengaluru","Pune","Chennai","Mumbai","Delhi"];
   function pick(a){return a[Math.floor(Math.random()*a.length)];}
   var out=['<?xml version="1.0" encoding="UTF-8"?>',"<"+root+">"];
   for(var i=1;i<=count;i++){
     var d=new Date(Date.now()-Math.floor(Math.random()*365)*86400000);
     out.push("  <"+item+" id=\""+i+"\">");
     out.push("    <name>"+pick(names)+"</name>");
     out.push("    <city>"+pick(cities)+"</city>");
     out.push("    <amount>"+(Math.random()*10000).toFixed(2)+"</amount>");
     out.push("    <date>"+d.toISOString().slice(0,10)+"</date>");
     out.push("    <active>"+(Math.random()>0.3)+"</active>");
     out.push("  </"+item+">");
   }
   out.push("</"+root+">");
   return out.join("\n");
 }},
{id:"rtf-text",cat:"Data & Formats",name:"RTF → Plain Text",desc:"Extract the plain text from an RTF document: control words stripped, \\par becomes a line break, \\'hh hex escapes and \\uN Unicode escapes decoded, and the font / colour tables skipped. RTF written by Word, WordPad and old macOS TextEdit all reads the same way. Formatting is not preserved — the words are the point.",
 sample:"{\\rtf1\\ansi\\deff0 {\\fonttbl {\\f0 Arial;}}\\f0\\fs24 Hello \\b world\\b0, this is \\u8212? a test.\\par Second line.}",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some RTF first.");
   if(inp.indexOf("\\rtf")<0&&inp.charAt(0)!=="{")throw new Error("That does not look like RTF — RTF documents start with {\\rtf1.");
   var s=inp,out=[],i=0,n=s.length,depth=0,skipDepth=-1;
   var SKIP={fonttbl:1,colortbl:1,stylesheet:1,info:1,pict:1,object:1,header:1,footer:1,footnote:1};
   while(i<n){
     var c=s.charAt(i);
     if(c==="{"){
       var ahead=s.slice(i+1,i+40);
       var m=ahead.match(/^\\\*?\\?([a-zA-Z]+)/);
       var wordMatch=s.slice(i).match(/^\{\s*(\\\*)?\\([a-zA-Z]+)/);
       depth++;
       if(wordMatch&&SKIP[wordMatch[2]])skipDepth=depth;
       i++;continue;
     }
     if(c==="}"){if(skipDepth===depth)skipDepth=-1;depth--;i++;continue;}
     if(skipDepth>=0&&depth>=skipDepth){i++;continue;}
     if(c==="\\"){
       var rest=s.slice(i+1);
       var hex=rest.match(/^'([0-9a-fA-F]{2})/);
       if(hex){out.push(String.fromCharCode(parseInt(hex[1],16)));i+=4;continue;}
       var cw=rest.match(/^([a-zA-Z]+)(-?\d+)?\s?/);
       if(cw){
         var word=cw[1];
         if(word==="par"||word==="line")out.push("\n");
         else if(word==="tab")out.push("\t");
         else if(word==="u"&&cw[2]!==undefined){var cp=parseInt(cw[2],10);if(cp<0)cp+=65536;out.push(String.fromCodePoint(cp));i+=1+cw[0].length;if(s.charAt(i)==="?")i++;continue;}
         i+=1+cw[0].length;continue;
       }
       var sym=rest.charAt(0);
       if(sym==="\\"||sym==="{"||sym==="}"){out.push(sym);i+=2;continue;}
       if(sym==="~"){out.push(" ");i+=2;continue;}
       i+=2;continue;
     }
     if(c==="\n"||c==="\r"){i++;continue;}
     out.push(c);i++;
   }
   return out.join("").replace(/\n{3,}/g,"\n\n").trim();
 }}
);
TOOLS.push(
{id:"color-ops",cat:"Design",name:"Colour Tints, Shades, Invert & Desaturate",desc:"One base colour, the operations palette tools split across pages: a 10-step tint ramp (towards white), a 10-step shade ramp (towards black), the inverted colour, a desaturated version, and the complement. Every step given as HEX and RGB so it drops straight into CSS.",
 sample:"#F2517C",
 extras:'<label class="f" for="coMode">Operation</label><select id="coMode"><option value="all">Everything</option><option value="tints">Tints only</option><option value="shades">Shades only</option><option value="invert">Invert only</option><option value="desat">Desaturate only</option><option value="comp">Complement only</option></select>',
 run:function(inp){
   var h=inp.trim().replace(/^#/,"");
   if(/^([0-9a-fA-F]{3})$/.test(h))h=h.split("").map(function(c){return c+c;}).join("");
   if(!/^[0-9a-fA-F]{6}$/.test(h))throw new Error("Enter a HEX colour like #F2517C.");
   var r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);
   function hexOf(R,G,B){return "#"+[R,G,B].map(function(x){return Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,"0").toUpperCase();}).join("");}
   function line(label,R,G,B){return label.padEnd(16," ")+hexOf(R,G,B)+"   rgb("+Math.round(R)+", "+Math.round(G)+", "+Math.round(B)+")";}
   var mode=($("coMode")&&$("coMode").value)||"all";
   var out=[line("Base",r,g,b),""];
   if(mode==="all"||mode==="tints"){
     out.push("— Tints (towards white) —");
     for(var i=1;i<=10;i++){var f=i/10;out.push(line("Tint "+(i*10)+"%",r+(255-r)*f,g+(255-g)*f,b+(255-b)*f));}
     out.push("");
   }
   if(mode==="all"||mode==="shades"){
     out.push("— Shades (towards black) —");
     for(var j=1;j<=10;j++){var f2=1-j/10;out.push(line("Shade "+(j*10)+"%",r*f2,g*f2,b*f2));}
     out.push("");
   }
   if(mode==="all"||mode==="invert")out.push(line("Inverted",255-r,255-g,255-b));
   if(mode==="all"||mode==="desat"){
     var grey=0.2126*r+0.7152*g+0.0722*b;
     out.push(line("Desaturated",grey,grey,grey));
   }
   if(mode==="all"||mode==="comp"){
     var mx=Math.max(r,g,b),mn=Math.min(r,g,b),rr,gg,bb;
     if(mx===mn){rr=255-r;gg=255-g;bb=255-b;}
     else{rr=mx+mn-r;gg=mx+mn-g;bb=mx+mn-b;}
     out.push(line("Complement",rr,gg,bb));
   }
   return out.join("\n").trim();
 }},
{id:"css-bg-gen",cat:"Design",name:"CSS Background Generator",desc:"Build a background declaration the visual way: solid colour, a two-stop linear or radial gradient, or a dot / grid pattern made from layered gradients — with size, angle and repeat controls. The CSS comes out ready to paste; the pattern modes use the classic gradient-layer technique, no images involved.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="bgType">Type</label><select id="bgType"><option value="solid">Solid colour</option><option value="linear">Linear gradient</option><option value="radial">Radial gradient</option><option value="dots">Dot pattern</option><option value="grid">Grid pattern</option></select></div><div><label class="f" for="bgC1">Colour 1</label><input type="color" id="bgC1" value="#0f766e"></div><div><label class="f" for="bgC2">Colour 2 / background</label><input type="color" id="bgC2" value="#f2517c"></div></div><div class="row"><div><label class="f" for="bgAngle">Gradient angle (deg)</label><input type="number" id="bgAngle" value="135"></div><div><label class="f" for="bgSize">Pattern size (px)</label><input type="number" id="bgSize" value="24"></div></div>',
 noInput:true,
 run:function(){
   var type=($("bgType")&&$("bgType").value)||"solid";
   var c1=($("bgC1")&&$("bgC1").value)||"#0f766e";
   var c2=($("bgC2")&&$("bgC2").value)||"#f2517c";
   var angle=parseInt(($("bgAngle")&&$("bgAngle").value)||"135",10)||0;
   var size=Math.max(4,parseInt(($("bgSize")&&$("bgSize").value)||"24",10)||24);
   if(type==="solid")return ".box {\n  background-color: "+c1+";\n}";
   if(type==="linear")return ".box {\n  background: linear-gradient("+angle+"deg, "+c1+", "+c2+");\n}";
   if(type==="radial")return ".box {\n  background: radial-gradient(circle at center, "+c1+", "+c2+");\n}";
   if(type==="dots")return ".box {\n  background-color: "+c2+";\n  background-image: radial-gradient("+c1+" 1.5px, transparent 1.6px);\n  background-size: "+size+"px "+size+"px;\n}";
   return ".box {\n  background-color: "+c2+";\n  background-image:\n    linear-gradient("+c1+" 1px, transparent 1px),\n    linear-gradient(90deg, "+c1+" 1px, transparent 1px);\n  background-size: "+size+"px "+size+"px;\n}";
 }},
{id:"css-border-gen",cat:"Design",name:"CSS Border & Resize Generator",desc:"Borders and the resize property, dialled in: width, style, colour, per-corner radius, outline with offset, and resize: both / horizontal / vertical / none for textareas and panels. One snippet out, ready to paste — the border playground other sites split into four tools.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="bdWidth">Border width (px)</label><input type="number" id="bdWidth" value="2" min="0" max="40"></div><div><label class="f" for="bdStyle">Style</label><select id="bdStyle"><option value="solid">Solid</option><option value="dashed">Dashed</option><option value="dotted">Dotted</option><option value="double">Double</option><option value="groove">Groove</option><option value="ridge">Ridge</option><option value="inset">Inset</option><option value="outset">Outset</option><option value="none">None</option></select></div><div><label class="f" for="bdColor">Colour</label><input type="color" id="bdColor" value="#26190e"></div></div><div class="row"><div><label class="f" for="bdRadius">Corner radius (px)</label><input type="number" id="bdRadius" value="12" min="0" max="200"></div><div><label class="f" for="bdResize">Resize</label><select id="bdResize"><option value="">(not set)</option><option value="both">both</option><option value="horizontal">horizontal</option><option value="vertical">vertical</option><option value="none">none</option></select></div><div><label class="f" for="bdOutline">Outline offset (px, blank = no outline)</label><input type="number" id="bdOutline" value="" min="0" max="40"></div></div>',
 noInput:true,
 run:function(){
   var w=Math.max(0,parseInt(($("bdWidth")&&$("bdWidth").value)||"2",10)||0);
   var style=($("bdStyle")&&$("bdStyle").value)||"solid";
   var color=($("bdColor")&&$("bdColor").value)||"#26190e";
   var radius=Math.max(0,parseInt(($("bdRadius")&&$("bdRadius").value)||"0",10)||0);
   var resize=($("bdResize")&&$("bdResize").value)||"";
   var outOff=(($("bdOutline")&&$("bdOutline").value)||"").trim();
   var lines=[".box {"];
   lines.push("  border: "+w+"px "+style+" "+color+";");
   if(radius)lines.push("  border-radius: "+radius+"px;");
   if(outOff!=="")lines.push("  outline: 2px dashed "+color+";\n  outline-offset: "+(parseInt(outOff,10)||0)+"px;");
   if(resize)lines.push("  resize: "+resize+";\n  overflow: auto; /* resize needs a non-visible overflow */");
   lines.push("}");
   return lines.join("\n");
 }},
{id:"glitch-text",cat:"Text",name:"Glitch / Cursed Text Generator",desc:"Zalgo-style corrupted text: combining diacritical marks stacked above, through and below each character until it bleeds into the lines around it — the cursed / glitch effect from the fun-text tool sites. Three intensities; the underlying letters stay intact, so it still copies and searches as your original text.",
 sample:"Data Engineer",
 extras:'<label class="f" for="gtLevel">Intensity</label><select id="gtLevel"><option value="light">Light — a few marks</option><option value="medium" selected>Medium — properly glitchy</option><option value="heavy">Heavy — fully cursed</option></select>',
 run:function(inp){
   if(!inp.trim())throw new Error("Type some text first.");
   var level=($("gtLevel")&&$("gtLevel").value)||"medium";
   function pool(a,b){var p=[];for(var cp=a;cp<=b;cp++)p.push(String.fromCharCode(cp));return p;}
   var above=pool(0x0300,0x036f),mid=pool(0x0334,0x0338),below=pool(0x0316,0x0333).concat(pool(0x0347,0x0352));
   var counts={light:[1,0,1],medium:[3,1,3],heavy:[7,2,7]}[level]||[3,1,3];
   function pick(a){return a[Math.floor(Math.random()*a.length)];}
   function add(ch,pool,n){var s=ch;for(var i=0;i<n;i++)s+=pick(pool);return s;}
   return Array.from(inp).map(function(ch){
     if(/\s/.test(ch))return ch;
     var s=add(ch,above,counts[0]);
     s=add(s,mid,counts[1]);
     s=add(s,below,counts[2]);
     return s;
   }).join("");
 }},
{id:"text-scrub",cat:"Text",name:"Remove Punctuation & Accents",desc:"Two cleanups other sites sell separately, one pass: strip punctuation marks out of text, and / or strip accents and diacritics (é → e, ñ → n, ü → u) by decomposing characters and dropping the combining marks. Smart quotes can be straightened in the same pass. What was removed is counted under the result.",
 sample:"Café — “naïve” résumé, señor! It's 100% ready…",
 extras:'<label class="check"><input type="checkbox" id="tsPunct" checked> Remove punctuation</label><label class="check"><input type="checkbox" id="tsAccents" checked> Remove accents / diacritics</label><label class="check"><input type="checkbox" id="tsSmart"> Straighten smart quotes</label>',
 run:function(inp){
   var s=inp,notes=[];
   if($("tsSmart")&&$("tsSmart").checked){
     s=s.replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/…/g,"...");
     notes.push("smart quotes straightened");
   }
   if($("tsAccents")&&$("tsAccents").checked){
     var before=s.length;
     s=s.normalize("NFD").replace(/[̀-ͯ]/g,"");
     notes.push("accents stripped ("+(before-s.length)+" combining mark(s) dropped)");
   }
   if($("tsPunct")&&$("tsPunct").checked){
     var removed=(s.match(/[^\p{L}\p{N}\s]/gu)||[]).length;
     s=s.replace(/[^\p{L}\p{N}\s]/gu,"");
     notes.push(removed+" punctuation mark(s) removed");
   }
   if(!notes.length)throw new Error("Tick at least one cleanup first.");
   return s+"\n\n— "+notes.join(" · ");
 }},
{id:"lines-filter",cat:"Text",name:"Keep / Remove Lines Containing…",desc:"Filter a list by content: remove every line containing a word, keep only the lines that contain it, or remove the lines that do NOT contain it. Plain text or a real regular expression, case-sensitive or not — the line surgery that log files, exports and mailing lists always need.",
 sample:"INFO pipeline started\nERROR warehouse timeout\nINFO 42 rows loaded\nERROR disk full\nINFO done",
 extras:'<div class="row"><div><label class="f" for="lfText">Lines containing</label><input type="text" id="lfText" value="ERROR"></div><div><label class="f" for="lfMode">Action</label><select id="lfMode"><option value="remove">Remove matching lines</option><option value="keep">Keep only matching lines</option><option value="removeNot">Remove NON-matching lines (same as keep)</option></select></div></div><label class="check"><input type="checkbox" id="lfRegex"> Treat the text as a regular expression</label><label class="check"><input type="checkbox" id="lfCase"> Case-sensitive</label>',
 run:function(inp){
   var needle=(($("lfText")&&$("lfText").value)||"");
   if(!needle)throw new Error("Enter the text or pattern to match lines against.");
   var mode=($("lfMode")&&$("lfMode").value)||"remove";
   var caseSens=$("lfCase")&&$("lfCase").checked;
   var test;
   if($("lfRegex")&&$("lfRegex").checked){
     var re;
     try{re=new RegExp(needle,caseSens?"":"i");}
     catch(e){throw new Error("That is not a valid regular expression: "+e.message);}
     test=function(l){return re.test(l);};
   }else{
     var n2=caseSens?needle:needle.toLowerCase();
     test=function(l){return (caseSens?l:l.toLowerCase()).indexOf(n2)>=0;};
   }
   var lines=inp.split("\n");
   var kept=lines.filter(function(l){
     var m=test(l);
     return mode==="remove"?!m:m;
   });
   return kept.join("\n")+"\n\n— "+(lines.length-kept.length)+" line(s) removed, "+kept.length+" kept, of "+lines.length+".";
 }},
{id:"word-sorter",cat:"Text",name:"Word Sorter",desc:"Pull every word out of a text and sort the words themselves alphabetically — deduplicated, one per line, with the count. For glossaries, keyword lists, tag clouds and checking which words a document actually uses. (Sort Lines sorts whole lines; this sorts the words inside the text.)",
 sample:"the quick brown fox jumps over the lazy dog and the quick fox runs",
 extras:'<label class="check"><input type="checkbox" id="wsDesc"> Reverse (Z → A)</label><label class="check"><input type="checkbox" id="wsKeepDupes"> Keep duplicates</label>',
 run:function(inp){
   var words=inp.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu)||[];
   if(!words.length)throw new Error("No words found in that text.");
   var total=words.length;
   if(!($("wsKeepDupes")&&$("wsKeepDupes").checked)){
     var seen={},uniq=[];
     words.forEach(function(w){if(!seen[w]){seen[w]=1;uniq.push(w);}});
     words=uniq;
   }
   words.sort(function(a,b){return a<b?-1:a>b?1:0;});
   if($("wsDesc")&&$("wsDesc").checked)words.reverse();
   return words.join("\n")+"\n\n— "+words.length+" word(s) shown, from "+total+" in the text.";
 }},
{id:"bytes-text",cat:"Text",name:"Bytes ⇄ Text (Decimal Bytes)",desc:"Text as a list of decimal byte values (its UTF-8 bytes: 72 101 108 108 111) and back again — the form byte arrays take in packet dumps, firmware strings and C arrays. Commas or spaces both work on the way back.",
 sample:"Hello",
 extras:'<label class="check"><input type="checkbox" id="btDecode"> Decode (bytes → text) instead of encode</label>',
 run:function(inp){
   if($("btDecode")&&$("btDecode").checked){
     var parts=inp.split(/[\s,]+/).filter(Boolean);
     if(!parts.length)throw new Error("Enter byte values like 72 101 108 108 111.");
     var bs=parts.map(function(p){
       var v=/^0x/i.test(p)?parseInt(p,16):parseInt(p,10);
       if(isNaN(v)||v<0||v>255)throw new Error("'"+p+"' is not a byte value (0–255).");
       return v;
     });
     try{return new TextDecoder("utf-8",{fatal:true}).decode(new Uint8Array(bs));}
     catch(e){throw new Error("Those bytes are not valid UTF-8 text: "+e.message);}
   }
   var data=new TextEncoder().encode(inp);
   return Array.prototype.join.call(data," ")+"\n\n("+data.length+" byte(s) — the UTF-8 encoding of your text)";
 }},
{id:"vertical-text",cat:"Text",name:"Vertical Text Generator",desc:"Stack text vertically, one character per line — for narrow banners, spine labels, social posts and the classic acrostic look. Each input line becomes its own column block, separated by a blank line.",
 sample:"STACK",
 extras:'<label class="check"><input type="checkbox" id="vtSpaces"> Keep spaces as blank lines</label>',
 run:function(inp){
   if(!inp.trim())throw new Error("Type some text first.");
   var keepSpaces=$("vtSpaces")&&$("vtSpaces").checked;
   return inp.split("\n").map(function(line){
     return Array.from(line).map(function(ch){
       if(ch===" ")return keepSpaces?"":"·";
       return ch;
     }).join("\n");
   }).join("\n\n");
 }},
{id:"shuffle-letters",cat:"Text",name:"Shuffle Letters in Each Word",desc:"Shuffle the letters inside every word while the word order and punctuation stay put. Tick the classic option to keep the first and last letters fixed — the famous readability effect: aoccdrnig to rscheearch, the olny iprmoetnt tihng is the frist and lsat ltteer.",
 sample:"The quick brown fox jumps over the lazy dog",
 extras:'<label class="check"><input type="checkbox" id="slEnds" checked> Keep first & last letter of each word fixed</label>',
 run:function(inp){
   var keepEnds=$("slEnds")&&$("slEnds").checked;
   function shuffleWord(w){
     var m=w.match(/^([^A-Za-z]*)([A-Za-z]+)([^A-Za-z]*)$/);
     if(!m)return w;
     var core=m[2];
     if(core.length<3)return w;
     var start=keepEnds?1:0,end=keepEnds?core.length-1:core.length;
     var mid=core.slice(start,end).split("");
     for(var i=mid.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=mid[i];mid[i]=mid[j];mid[j]=t;}
     return m[1]+core.slice(0,start)+mid.join("")+core.slice(end)+m[3];
   }
   return inp.replace(/[^\s]+/g,shuffleWord);
 }},
{id:"number-sorter",cat:"Utilities",name:"Number Sorter & Range Generator",desc:"Two number chores in one: sort a pile of numbers found anywhere in pasted text (prices, IDs, measurements — real numeric order, not the alphabetical 1, 10, 2 trap), with count / min / max / sum / mean / median; or generate an integer range with a step.",
 sample:"42\n7\n19\n3\n19\n105",
 extras:'<div class="row"><div><label class="f" for="nsMode">Mode</label><select id="nsMode"><option value="sort">Sort numbers from the input</option><option value="range">Generate an integer range</option></select></div><div><label class="f" for="nsFrom">Range from</label><input type="number" id="nsFrom" value="1"></div><div><label class="f" for="nsTo">Range to</label><input type="number" id="nsTo" value="20"></div><div><label class="f" for="nsStep">Step</label><input type="number" id="nsStep" value="2"></div></div><label class="check"><input type="checkbox" id="nsDesc"> Sort descending</label>',
 run:function(inp){
   var mode=($("nsMode")&&$("nsMode").value)||"sort";
   if(mode==="range"){
     var from=parseInt(($("nsFrom")&&$("nsFrom").value)||"1",10);
     var to=parseInt(($("nsTo")&&$("nsTo").value)||"20",10);
     var step=Math.max(1,Math.abs(parseInt(($("nsStep")&&$("nsStep").value)||"1",10)||1));
     if(isNaN(from)||isNaN(to))throw new Error("Enter numeric range bounds.");
     if(Math.abs(to-from)/step>10000)throw new Error("That range would produce over 10,000 numbers — narrow it or raise the step.");
     var vals=[];
     if(from<=to){for(var v=from;v<=to;v+=step)vals.push(v);}
     else{for(var v2=from;v2>=to;v2-=step)vals.push(v2);}
     return vals.join("\n")+"\n\n— "+vals.length+" number(s), "+from+" → "+to+" by "+step+".";
   }
   var nums=(inp.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);
   if(!nums.length)throw new Error("No numbers found in the input.");
   var desc=$("nsDesc")&&$("nsDesc").checked;
   var sorted=nums.slice().sort(function(a,b){return desc?b-a:a-b;});
   var sum=nums.reduce(function(a,b){return a+b;},0);
   var mid=nums.slice().sort(function(a,b){return a-b;});
   var median=mid.length%2?mid[(mid.length-1)/2]:(mid[mid.length/2-1]+mid[mid.length/2])/2;
   return sorted.join("\n")+"\n\n— Count: "+nums.length+" · Min: "+Math.min.apply(null,nums)+" · Max: "+Math.max.apply(null,nums)+" · Sum: "+sum+" · Mean: "+(sum/nums.length).toFixed(4).replace(/\.?0+$/,"")+" · Median: "+median;
 }},
{id:"random-values",cat:"Utilities",name:"Random Value Generator — Hex · IP · Date · Prime & More",desc:"One generator for the small random values other sites split into a dozen tools: hex strings, binary, bytes, decimals, fractions, a random letter, a random word, IPv4 addresses, dates, times and prime numbers. Pick a type, pick a count, press Run.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="rvType">Type</label><select id="rvType"><option value="hex">Hex string</option><option value="binary">Binary string</option><option value="byte">Bytes (0–255)</option><option value="decimal">Decimal number</option><option value="fraction">Fraction</option><option value="letter">Letter</option><option value="word">Word</option><option value="ip">IPv4 address</option><option value="date">Date</option><option value="time">Time</option><option value="prime">Prime number</option></select></div><div><label class="f" for="rvCount">How many (1–100)</label><input type="number" id="rvCount" value="8" min="1" max="100"></div><div><label class="f" for="rvLen">Hex / binary length</label><input type="number" id="rvLen" value="16" min="1" max="256"></div></div>',
 noInput:true,
 run:function(){
   var type=($("rvType")&&$("rvType").value)||"hex";
   var count=Math.min(100,Math.max(1,parseInt(($("rvCount")&&$("rvCount").value)||"8",10)||8));
   var len=Math.min(256,Math.max(1,parseInt(($("rvLen")&&$("rvLen").value)||"16",10)||16));
   var WORDS=["pipeline","warehouse","schema","query","table","stream","batch","delta","index","cluster","vector","matrix","signal","harbor","meadow","copper","silver","meadow","falcon","willow","summit","timber","onyx","quartz","velvet","walnut","zephyr","cobalt","marble","saffron","tundra","lagoon","beacon","cipher","meadow","orchard","pebble","rocket","saddle","temple","umbra","violet","walnut","yonder","zealot","anchor","breeze","cinder","dagger","ember","fjord","glacier","herald","inkwell","jasmine","kindle","lantern","meridian","nomad","obsidian","prairie","quiver","ridgeline","solstice","thicket"];
   function ri(a,b){return a+Math.floor(Math.random()*(b-a+1));}
   function pick(arr){return arr[Math.floor(Math.random()*arr.length)];}
   var primes=null;
   function randomPrime(){
     if(!primes){
       var N=100000,sieve=new Array(N+1).fill(true);sieve[0]=sieve[1]=false;
       for(var i=2;i*i<=N;i++)if(sieve[i])for(var j=i*i;j<=N;j+=i)sieve[j]=false;
       primes=[];for(var k=2;k<=N;k++)if(sieve[k])primes.push(k);
     }
     return pick(primes);
   }
   function one(){
     if(type==="hex"){var s="";for(var i=0;i<len;i++)s+="0123456789abcdef".charAt(ri(0,15));return s;}
     if(type==="binary"){var s2="";for(var i2=0;i2<len;i2++)s2+=Math.random()<0.5?"0":"1";return s2;}
     if(type==="byte")return String(ri(0,255));
     if(type==="decimal")return (Math.random()*1000).toFixed(2);
     if(type==="fraction"){var d=ri(2,99);return ri(1,d-1)+"/"+d;}
     if(type==="letter")return "abcdefghijklmnopqrstuvwxyz".charAt(ri(0,25));
     if(type==="word")return pick(WORDS);
     if(type==="ip")return ri(1,254)+"."+ri(0,255)+"."+ri(0,255)+"."+ri(1,254);
     if(type==="date"){var dt=new Date(Date.UTC(2020,0,1)+Math.floor(Math.random()*3653)*86400000);return dt.toISOString().slice(0,10);}
     if(type==="time")return String(ri(0,23)).padStart(2,"0")+":"+String(ri(0,59)).padStart(2,"0")+":"+String(ri(0,59)).padStart(2,"0");
     if(type==="prime")return String(randomPrime());
     return "";
   }
   var out=[];
   for(var i=0;i<count;i++)out.push(one());
   return out.join("\n");
 }},
{id:"random-generator",cat:"Utilities",name:"Random Generator — Usernames · Business · Teams · Fantasy & More",desc:"The name-generator family as ONE tool with many categories, all from local word lists — no 150 near-identical pages: usernames, business names, team names, startup names, fantasy character names, pet names, band names, product names, project codenames, fictional cities, restaurant names and book titles. Pick a category, pick a count.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="rgCat">Category</label><select id="rgCat"><option value="username">Usernames</option><option value="business">Business names</option><option value="team">Team names</option><option value="startup">Startup names</option><option value="fantasy">Fantasy character names</option><option value="pet">Pet names</option><option value="band">Band names</option><option value="product">Product names</option><option value="codename">Project codenames</option><option value="city">Fictional cities</option><option value="restaurant">Restaurant names</option><option value="book">Book titles</option></select></div><div><label class="f" for="rgCount">How many (1–50)</label><input type="number" id="rgCount" value="10" min="1" max="50"></div></div>',
 noInput:true,
 run:function(){
   var cat=($("rgCat")&&$("rgCat").value)||"username";
   var count=Math.min(50,Math.max(1,parseInt(($("rgCount")&&$("rgCount").value)||"10",10)||10));
   function pick(a){return a[Math.floor(Math.random()*a.length)];}
   function cap(s){return s.charAt(0).toUpperCase()+s.slice(1);}
   var ADJ=["swift","bright","quiet","bold","clever","gentle","rapid","silent","golden","crimson","azure","velvet","cosmic","rustic","nimble","sturdy","lunar","solar","velvet","amber"];
   var NOUN=["falcon","willow","harbor","summit","meadow","cipher","beacon","orchard","quartz","timber","lagoon","pebble","rocket","saddle","temple","violet","walnut","zephyr","cobalt","marble"];
   var FIRST=["Asha","Ravi","Meena","Kiran","Divya","Arjun","Priya","Vikram","Ananya","Rahul","Sana","Omar","Lena","Yusuf","Mira","Dev","Tara","Nils","Ivy","Kai"];
   var FANT=["thor","wyn","ara","bel","cor","dra","el","fal","gal","hel","ith","kael","lor","mir","nor","oth","quil","rin","syl","tar"];
   var FEND=["ador","wyn","mir","dalf","rion","thas","viel","mond","kar","fell","nor","shade","born","crest","fall","gard","helm","spire","wick","ford"];
   function one(){
     switch(cat){
       case "username":return pick(NOUN)+pick(ADJ)+Math.floor(Math.random()*900+100);
       case "business":return "The "+cap(pick(ADJ))+" "+cap(pick(NOUN))+" "+pick(["Company","Collective","Studio","Works","Group","Partners"]);
       case "team":return "The "+cap(pick(ADJ))+" "+cap(pick(NOUN))+"s";
       case "startup":return cap(pick(NOUN))+pick(["ly","hub","base","stack","loop","flow","forge","wise","sync","beam"])+"";
       case "fantasy":return cap(pick(FANT))+pick(FEND)+" "+cap(pick(FANT))+pick(FEND);
       case "pet":return pick(["Biscuit","Mango","Pepper","Mochi","Ziggy","Ladoo","Simba","Coco","Rusty","Pixel","Chutney","Oreo","Milo","Kaju","Bolt","Daisy"]);
       case "band":return pick(["The",""])+" "+cap(pick(ADJ))+" "+cap(pick(NOUN))+"s";
       case "product":return cap(pick(NOUN))+pick(["Pro","Max","Lite","Air","Go","One","Plus","Mini"])+" "+(Math.floor(Math.random()*9)+2)+".0";
       case "codename":return "Project "+cap(pick(NOUN));
       case "city":return cap(pick(FANT))+pick(["pur","abad","nagar","ville","ford","mouth","haven","field","bridge","ton"]);
       case "restaurant":return "The "+cap(pick(ADJ))+" "+cap(pick(NOUN))+" "+pick(["Kitchen","Table","House","Café","Dhaba","Bistro"]);
       case "book":return "The "+cap(pick(NOUN))+" of "+cap(pick(ADJ))+" "+cap(pick(["Tides","Stars","Hours","Roads","Seasons","Letters","Echoes","Gardens"]));
     }
     return cap(pick(ADJ))+" "+cap(pick(NOUN));
   }
   var out=[];
   for(var i=0;i<count;i++)out.push(one());
   return out.join("\n")+"\n\n— Invented names from local word lists; check trademark / handle availability before real use.";
 }},
{id:"chinese-zodiac",cat:"Utilities",name:"Chinese Zodiac Finder",desc:"The Chinese zodiac animal and element for a birth year: the 12-year animal cycle (Rat → Pig) crossed with the 10-year element cycle (Wood, Fire, Earth, Metal, Water). One honest caveat, stated rather than hidden: the zodiac year starts at Lunar New Year (late Jan / Feb), so January and early-February birthdays belong to the previous sign — the tool flags those years' edge.",
 sample:"1996",
 run:function(inp){
   var y=parseInt(inp.trim(),10);
   if(isNaN(y)||y<1900||y>2100)throw new Error("Enter a birth year between 1900 and 2100.");
   var animals=["Rat","Ox","Tiger","Rabbit","Dragon","Snake","Horse","Goat","Monkey","Rooster","Dog","Pig"];
   var elements=["Wood","Wood","Fire","Fire","Earth","Earth","Metal","Metal","Water","Water"];
   var animal=animals[(y-4)%12];
   var element=elements[(y-4)%10];
   var traits={Rat:"resourceful, quick-thinking, observant",Ox:"steady, patient, dependable",Tiger:"bold, confident, competitive",Rabbit:"gentle, diplomatic, artistic",Dragon:"energetic, ambitious, charismatic",Snake:"wise, intuitive, private",Horse:"independent, warm, restless",Goat:"kind, creative, empathetic",Monkey:"clever, playful, inventive",Rooster:"observant, precise, outspoken",Dog:"loyal, fair, protective",Pig:"generous, diligent, easygoing"};
   return ["Year: "+y,
     "Sign: "+element+" "+animal,
     "Often described as: "+traits[animal]+".",
     "",
     "Edge case: if the birthday falls in January or early February (before that year's Lunar New Year), the sign is the previous year's — "+elements[((y-1)-4)%10]+" "+animals[((y-1)-4)%12]+"."].join("\n");
 }},
{id:"ielts-clb",cat:"Utilities",name:"IELTS ⇄ CLB Converter",desc:"Convert between IELTS band scores and Canadian Language Benchmark (CLB) levels, per skill — the table IRCC publishes for immigration programmes. Listening, reading, writing and speaking each convert differently (a 6.0 in listening is not the same CLB as a 6.0 in reading), so pick the skill. Always confirm against the current official table before filing anything.",
 sample:"7.5",
 extras:'<div class="row"><div><label class="f" for="icSkill">Skill</label><select id="icSkill"><option value="listening">Listening</option><option value="reading">Reading</option><option value="writing">Writing</option><option value="speaking">Speaking</option></select></div></div><label class="check"><input type="checkbox" id="icRev"> Input is a CLB level — convert to the IELTS range instead</label>',
 run:function(inp){
   var skill=($("icSkill")&&$("icSkill").value)||"listening";
   // IRCC equivalency: CLB -> [min IELTS, max IELTS]
   var TABLE={
     listening:{10:[8.5,9.0],9:[8.0,8.0],8:[7.5,7.5],7:[6.0,7.0],6:[5.5,5.5],5:[5.0,5.0],4:[4.5,4.5]},
     reading:{10:[8.0,9.0],9:[7.0,7.5],8:[6.5,6.5],7:[6.0,6.0],6:[5.0,5.5],5:[4.0,4.5],4:[3.5,3.5]},
     writing:{10:[7.5,9.0],9:[7.0,7.0],8:[6.5,6.5],7:[6.0,6.0],6:[5.5,5.5],5:[5.0,5.0],4:[4.0,4.0]},
     speaking:{10:[7.5,9.0],9:[7.0,7.0],8:[6.5,6.5],7:[6.0,6.0],6:[5.5,5.5],5:[5.0,5.0],4:[4.0,4.0]}
   };
   var tab=TABLE[skill];
   if($("icRev")&&$("icRev").checked){
     var clb=parseInt(inp.trim(),10);
     if(!tab[clb])throw new Error("Enter a CLB level between 4 and 10.");
     var r=tab[clb];
     return "CLB "+clb+" ("+skill+") = IELTS "+(r[0]===r[1]?r[0].toFixed(1):r[0].toFixed(1)+" – "+r[1].toFixed(1));
   }
   var score=parseFloat(inp.trim());
   if(isNaN(score)||score<0||score>9)throw new Error("Enter an IELTS band score between 0 and 9 (halves like 7.5 are fine).");
   var found=null;
   Object.keys(tab).forEach(function(k){
     var r=tab[k];
     if(score>=r[0]&&score<=r[1])found=k;
   });
   if(!found)return "IELTS "+score.toFixed(1)+" in "+skill+" is below CLB 4 — it does not reach the lowest level on the IRCC table.";
   return "IELTS "+score.toFixed(1)+" ("+skill+") = CLB "+found+"\n\nPer the IRCC-published equivalency table; programmes set their own minimums per skill, and Express Entry uses all four skills separately.";
 }},
{id:"multi-url-opener",cat:"Utilities",name:"Multiple URL Opener",desc:"Open many URLs at once — one per line — each in its own tab: the morning dashboard round, a list of docs to review, competitor pages to compare. Browsers limit how many tabs a single click may spawn (often around 10, and popup blockers vary), so the tool opens in order and tells you how many it attempted; anything blocked stays in the list for a second pass.",
 sample:"https://dataengineerhub.blog\nhttps://dbt.com\nhttps://snowflake.com",
 run:function(inp){
   var urls=inp.split("\n").map(function(l){return l.trim();}).filter(Boolean).map(function(l){
     return /^https?:\/\//i.test(l)?l:"https://"+l;
   });
   if(!urls.length)throw new Error("Paste at least one URL, one per line.");
   var opened=0;
   if(typeof window!=="undefined"&&window.open){
     urls.slice(0,20).forEach(function(u){
       var w=window.open(u,"_blank","noopener");
       if(w)opened++;
     });
   }
   return "Attempted "+Math.min(urls.length,20)+" URL(s); the browser accepted "+opened+" new tab(s).\n\n"+(opened<urls.length?"Your browser's popup blocker stopped the rest — allow popups for this page, or open the remaining ones from your list.\n\n":"")+urls.join("\n");
 }},
{id:"json-to-pdf",cat:"PDF",name:"JSON → PDF",desc:"Render a JSON document as a tidy, readable PDF — pretty-printed with its structure intact, one key per line — for attaching payloads to tickets, archiving API responses and sharing configs with people who do not read raw JSON. Long documents flow over as many pages as they need.",
 sample:'{"warehouse":"COMPUTE_WH","credits":12.5,"owner":{"team":"data","active":true},"tags":["etl","nightly"]}',
 run:function(inp){
   var obj;
   try{obj=JSON.parse(inp);}catch(e){throw new Error("Invalid JSON: "+e.message);}
   if(typeof PDFLib==="undefined")throw new Error("The PDF library didn't load — check your connection and reload.");
   var pretty=JSON.stringify(obj,null,2);
   return SPX.textToPdfBytes(pretty.split("\n"),"JSON document").then(function(bytes){
     dlBlob(new Blob([bytes],{type:"application/pdf"}),"document.pdf");
     return "Built document.pdf from "+pretty.split("\n").length+" line(s) of pretty-printed JSON — it is staged on the green Download bar below.";
   });
 }},
{id:"youtube-deferred",cat:"Social & Marketing",name:"YouTube Thumbnail Grabber & Looper",desc:"Honestly deferred — not working tools. A thumbnail grabber hotlinks images from YouTube's CDN (i.ytimg.com) — URLs this page would have to guess per video, on a third-party host whose terms govern that artwork; and a looper needs the YouTube IFrame player API, an external Google script with its own tracking, inside a hub whose promise is that your activity stays on your device. The honest route: a video's thumbnail lives at the video page itself (right-click → copy image on the watch page), and YouTube's own player has a native Loop toggle (right-click the player).",
 sample:"",noInput:true,
 run:function(){
   return "Deferred, on purpose:\n\n• Thumbnail Grabber — the images live on YouTube's CDN under YouTube's terms; this hub does not hotlink third-party artwork.\n• YouTube Looper — needs Google's IFrame API script (external, tracking-capable) in a hub that runs fully on-device.\n\nBoth jobs have first-party routes: the watch page itself (right-click → Loop; right-click the video → copy the thumbnail from the page).";
 }},
{id:"pdf-exotic-deferred",cat:"PDF",name:"PSD · XPS · MOBI · DjVu → PDF",desc:"Honestly deferred — not working converters. PSD (layered Photoshop files), XPS (Microsoft's print format), MOBI (legacy Kindle format) and DjVu (scanned-document format) each need a dedicated decoding engine — none exists as a browser library this page can bundle and verify, and a fake converter that emits a broken or empty PDF would be worse than none. What does convert here, honestly and on-device: images (incl. WebP / SVG / BMP / GIF), TXT, JSON, DOCX and XLSX (text-faithful), EPUB and CBZ (this batch), and Markdown via the text tools.",
 sample:"",noInput:true,
 run:function(){
   return "Deferred, on purpose:\n\n• PSD → PDF: layered PSD decoding has no verifiable in-browser engine to bundle.\n• XPS → PDF: XPS is a fixed-layout ZIP of XAML + resources; faithful rendering needs a layout engine.\n• MOBI → PDF: legacy Mobipocket DRM-adjacent format; unprotected files still need a dedicated parser.\n• DjVu → PDF: DjVu's wavelet image codec (IW44) has no browser decoder.\n\nIf a file matters, convert it once in a desktop tool (Photoshop / Calibre / DjVuLibre) and bring the PDF here — every PDF tool in this hub will then work on it, on-device.";
 }},
{id:"pdf-deskew-deferred",cat:"PDF",name:"PDF Deskew & Layer (OCG) Tools",desc:"Honestly deferred — not working tools. Deskewing means measuring each scanned page's skew angle from its pixels and counter-rotating: the angle estimation (projection-profile / Hough analysis over full-page rasters) is heavy, error-prone on sparse pages, and a wrong angle makes scans worse — this hub will not ship an estimator it cannot verify page by page. Layer (OCG) management needs optional-content group editing that pdf-lib does not expose; flattening or deleting layer dictionaries corrupts files that reference them. Both stay listed so the gap is visible.",
 sample:"",noInput:true,
 run:function(){
   return "Deferred, on purpose:\n\n• Deskew PDF — needs reliable skew-angle estimation per page; an unverified estimator damages as many scans as it fixes.\n• OCG / Layer Manager — pdf-lib exposes no optional-content editing, and hand-editing layer dictionaries risks corrupt output.\n\nRelated tools that DO work here: Rotate PDF (90° steps), Rotate by Custom Degrees, Crop PDF Margins, and the PDF Editor for page-level fixes.";
 }}
);
TOOLS.push(
{id:"file-base64",cat:"Files",name:"File → Base64 (Any File)",desc:"Encode any file — MP3 or other audio, PNG / JPEG / SVG / BMP / GIF / WebP images, a binary blob, a zip — as a Base64 string and a ready-to-embed data: URL. This is the one encoder behind the whole Base64 family: every 'X to Base64' tool on other sites is this operation with a different file picker. The result is copyable text; nothing is uploaded.",
 special:"file",sample:"",
 extras:'<label class="check"><input type="checkbox" id="fbPlain"> Plain Base64 only (no data: URL prefix)</label>'},
{id:"image-ascii",cat:"Images",name:"Image to ASCII Art",desc:"Render an image as ASCII art: the picture is sampled down to character size and each cell's brightness becomes a character from a light-to-dark ramp. Works best on high-contrast images; pick a wider canvas for detail, a narrower one for chunkier art.",
 special:"image",imgMode:"asciiart",sample:"",
 extras:'<label class="f" for="iaWidth">Art width (characters)</label><select id="iaWidth"><option value="60">60 — compact</option><option value="90" selected>90 — balanced</option><option value="120">120 — detailed</option><option value="160">160 — fine</option></select>'},
{id:"image-blur",cat:"Images",name:"Blur Image",desc:"Blur a whole photo in the browser. Pick a radius from a light soften to a heavy censor. For a box over just a face or a plate, use Image Redaction Studio instead — this tool blurs every pixel.",
 special:"image",imgMode:"blur",sample:"",
 extras:'<label class="f" for="ibRadius">Blur radius</label><select id="ibRadius"><option value="2">Light (2 px)</option><option value="8" selected>Medium (8 px)</option><option value="18">Heavy (18 px)</option><option value="36">Censor (36 px)</option></select>'},
{id:"image-pixelate",cat:"Images",name:"Pixelate / Censor Image",desc:"Pixelate an image into chunky mosaic blocks — the censor effect for faces, plates, screens and names in screenshots. The whole image is pixelated here (draw a box over just one area with the Image Redaction Studio instead). Block size is yours to pick; bigger blocks hide more.",
 special:"image",imgMode:"pixelate",sample:"",
 extras:'<label class="f" for="ipBlock">Block size</label><select id="ipBlock"><option value="8">Small blocks (8 px)</option><option value="14" selected>Medium blocks (14 px)</option><option value="24">Large blocks (24 px)</option><option value="40">Huge blocks (40 px)</option></select>'},
{id:"image-sharpen",cat:"Images",name:"Sharpen Image",desc:"Apply a classic 3×3 sharpening convolution to an image — edges and text in screenshots get crisper. One honest warning: sharpening cannot invent detail that is not there, and pushing soft photos too far adds halos; the original is never modified, the sharpened copy downloads as PNG.",
 special:"image",imgMode:"sharpen",sample:""},
{id:"image-round-corners",cat:"Images",name:"Round Image Corners",desc:"Round off an image's corners with a transparent mask — avatars, cards, app icons and thumbnails. The corners become true transparency, so the result is always a PNG.",
 special:"image",imgMode:"roundcorners",sample:"",
 extras:'<label class="f" for="irRadius">Corner radius</label><select id="irRadius"><option value="16">Subtle (16 px)</option><option value="40" selected>Rounded (40 px)</option><option value="90">Very round (90 px)</option><option value="50%">Circle / pill (50%)</option></select>'},
{id:"image-to-bmp",cat:"Images",name:"Image → BMP",desc:"Convert an image to a true BMP file, encoded by this hub (24-bit, uncompressed) — for the legacy software, embedded systems and Windows tooling that still ask for .bmp. Canvas cannot encode BMP natively, which is why most web converters skip it; this one writes the format directly.",
 special:"image",imgMode:"bmp",sample:""},
{id:"image-splitter",cat:"Images",name:"Image Splitter (Grid → ZIP)",desc:"Cut an image into a grid of tiles — 2×2, 3×3, 2×3 or 4×4 — and download them as one ZIP of PNGs, named by row and column. For Instagram grid posts, print tiling, map tiles and puzzle prints.",
 special:"image",imgMode:"splitimg",sample:"",
 extras:'<label class="f" for="isGrid">Grid</label><select id="isGrid"><option value="2x2">2 × 2 (4 tiles)</option><option value="3x3" selected>3 × 3 (9 tiles)</option><option value="2x3">2 × 3 (6 tiles)</option><option value="4x4">4 × 4 (16 tiles)</option></select>'},
{id:"pdf-anyimg",cat:"PDF",name:"Any Image → PDF (WebP · SVG · BMP · GIF)",desc:"Turn images your browser can display into a PDF — including the formats the plain JPG/PNG tool cannot embed: WebP, SVG, BMP, GIF (first frame), AVIF where the browser supports it. Each image is decoded by the browser and placed on its own page. TIFF and HEIC only work where the browser itself can decode them (Safari handles HEIC; most browsers cannot open TIFF) — the tool tells you per file rather than failing the batch.",
 special:"pdf",pdfMode:"anyimg2pdf",fileMultiple:true,fileAccept:"image/*,.svg",sample:""},
{id:"pdf-cbz",cat:"PDF",name:"CBZ Comic → PDF",desc:"Convert a CBZ comic archive (a ZIP of page images — the standard comic-book format) into a single PDF, pages in filename order. Images are decoded by the browser and embedded as pages; CBR (RAR) archives are not supported, because no browser-side RAR decoder exists to bundle.",
 special:"pdf",pdfMode:"cbzpdf",fileAccept:".cbz",sample:""},
{id:"pdf-eml",cat:"PDF",name:"Email (.eml) → PDF",desc:"Turn a saved email file (.eml — from Outlook, Thunderbird, Apple Mail or Gmail's 'Show original → Download') into a readable PDF: From / To / Subject / Date header block, then the plain-text body (the HTML part is converted to text when no plain part exists). Attachments are listed on the last page, not embedded.",
 special:"pdf",pdfMode:"emlpdf",fileAccept:".eml",sample:""},
{id:"pdf-epub",cat:"PDF",name:"EPUB → PDF (Text)",desc:"Convert an EPUB ebook into a PDF of its text, in the book's own reading order (the spine): chapters become sections, markup becomes plain paragraphs. Honest limits, as with the Word converter: the EPUB's fonts, layout and images do not carry over, and DRM-protected books cannot be opened at all. For reading and archiving text, it does the job on-device.",
 special:"pdf",pdfMode:"epubpdf",fileAccept:".epub",sample:""},
{id:"pdf-rotate-custom",cat:"PDF",name:"Rotate PDF by Custom Degrees",desc:"Rotate every page of a PDF by any angle — 5°, 30°, 137° — not just right angles: the fix for slightly skewed scans and deliberately angled layouts. Pages are re-drawn onto a canvas-sized page that fits the rotated content (nothing is clipped), so text stays selectable; the page size grows to the rotated bounding box.",
 special:"pdf",pdfMode:"rotatecustom",fileAccept:"application/pdf",fileOpts:'<label class="f" for="fpText">Angle in degrees (counterclockwise, e.g. 30 or -15)</label><input type="text" id="fpText" value="30">',sample:""},
{id:"pdf-divide",cat:"PDF",name:"Divide PDF Pages",desc:"Split every page of a PDF into two half-pages — left + right, or top + bottom — doubling the page count. For two-up scans (two book pages photographed as one) and wide slides that need to become single pages. The halves are true page crops: text stays selectable, nothing is re-rendered.",
 special:"pdf",pdfMode:"divide",fileAccept:"application/pdf",fileOpts:'<label class="f" for="fpText">Divide</label><select id="fpText"><option value="vertical">Vertically — left & right halves</option><option value="horizontal">Horizontally — top & bottom halves</option></select>',sample:""},
{id:"pdf-combine-single",cat:"PDF",name:"Combine PDF into a Single Page",desc:"Stack every page of a PDF onto one tall continuous page, in order — the single-scroll view of a short document, and the starting point for long-image exports. Pages keep their own widths, centred on the widest. Very long documents make very tall pages; viewers handle them, printers will not.",
 special:"pdf",pdfMode:"combine",fileAccept:"application/pdf",sample:""},
{id:"pdf-altmerge",cat:"PDF",name:"Alternate Merge (Interleave Two PDFs)",desc:"Merge two PDFs by alternating their pages — A1, B1, A2, B2… — for marrying two partial scans, interleaving a document with its annexes, or reuniting front/back passes that the Interleave tool's scan workflow does not fit. If one file runs out, the other's remaining pages follow in order.",
 special:"pdf",pdfMode:"altmerge",fileAccept:"application/pdf",fileMultiple:true,sample:""},
{id:"pdf-to-zip",cat:"PDF",name:"PDF → ZIP (One PDF per Page)",desc:"Explode a PDF into a ZIP archive of single-page PDFs — page-001.pdf, page-002.pdf, … — for per-page processing, uploads that accept one page at a time, and archival splits. Pages are copied, not re-rendered, so text and quality are untouched.",
 special:"pdf",pdfMode:"tozip",fileAccept:"application/pdf",sample:""},
{id:"pdf-posterize",cat:"PDF",name:"Posterize PDF (Poster Tiles)",desc:"Blow each page up into a grid of tiles — 2×2, 3×3 or 4×4 sheets at the original page size — so a big poster, chart or map spans several normal pages and tapes together. Tile order is row by row, left to right, top to bottom; each tile is labelled in the result so assembly is not guesswork.",
 special:"pdf",pdfMode:"posterize",fileAccept:"application/pdf",fileOpts:'<label class="f" for="fpText">Tiles per page</label><select id="fpText"><option value="2">2 × 2 (4 sheets per page)</option><option value="3">3 × 3 (9 sheets per page)</option><option value="4">4 × 4 (16 sheets per page)</option></select>',sample:""},
{id:"pdf-invert",cat:"PDF",name:"Invert PDF Colours",desc:"Invert every page's colours — white becomes black, black becomes white — for dark-mode reading of bright documents and negative-style print previews. As with the grayscale converter, pages are rendered and rebuilt as images (PDF.js), so text becomes part of the page image in the copy; the original is untouched.",
 special:"pdf",pdfMode:"invert",fileAccept:"application/pdf",sample:""},
{id:"pdf-to-bmp",cat:"PDF",name:"PDF → BMP Images",desc:"Render a PDF's pages as true BMP images (24-bit, encoded by this hub — the format canvas cannot produce on its own), one BMP per page in a single ZIP for multi-page files. For legacy tooling and embedded workflows that ask for .bmp by name.",
 special:"pdf",pdfMode:"bmp",fileAccept:"application/pdf",sample:""},
{id:"pdf-tables",cat:"PDF",name:"Extract Tables from PDF (CSV)",desc:"Pull table-shaped text out of a PDF into CSV: text items are grouped into rows by their vertical position and ordered left to right, page by page. Honest scope: this works on tables whose cells sit in clear rows (invoices, statements, reports). Borderless multi-column layouts and merged cells can scramble — check the CSV before you trust it, exactly as the PDF → Word tool warns for layout.",
 special:"pdf",pdfMode:"tables",fileAccept:"application/pdf",sample:""},
{id:"pdf-rasterize",cat:"PDF",name:"Rasterize PDF",desc:"Rebuild a PDF with every page rendered to a high-resolution image — flattening layers, fonts and vector art into pixels. Use it to freeze a document exactly as it looks, or to make content non-extractable before sharing. The trade-off is stated plainly: text in the copy is no longer selectable or searchable, and the file usually grows.",
 special:"pdf",pdfMode:"rasterize",fileAccept:"application/pdf",sample:""},
{id:"pdf-to-docx",cat:"PDF",name:"PDF → DOCX (Real .docx)",desc:"Convert a PDF into a genuine Word .docx file (not the .doc workaround): the text layer becomes real Word paragraphs, one page-section after another, in a standards-shaped package Word and Google Docs open natively. The honest limit stands: PDF stores positioned glyphs, not paragraphs — layout, tables and columns do not survive. For faithful layout conversion you still need a server engine.",
 special:"pdf",pdfMode:"todocx",fileAccept:"application/pdf",sample:""},
{id:"pdf-bgcolor",cat:"PDF",name:"PDF Background Colour",desc:"Put a colour behind every page of a PDF — a soft cream for reading, a brand tint for handouts, or black for an inverted look. Page content is embedded untouched on top of the colour (text stays selectable); pages that were transparent get the full tint, and white page backgrounds painted by the source may cover it — the tool says which happened.",
 special:"pdf",pdfMode:"bgcolor",fileAccept:"application/pdf",fileOpts:'<label class="f" for="fpText">Background</label><select id="fpText"><option value="fff6e9">Warm cream</option><option value="eef4ff">Pale blue</option><option value="eafaf1">Pale green</option><option value="111111">Near black</option><option value="f2517c">Stackpile pink</option></select>',sample:""},
{id:"pdf-stamp",cat:"PDF",name:"Add a Stamp to a PDF",desc:"Stamp a word or short phrase — APPROVED, PAID, DRAFT, RECEIVED — diagonally across every page in a bordered stamp, the way a rubber stamp lands on paper. For workflow states on internal documents; it is a visible mark, not a digital signature (the Sign tool covers signatures, and certified signing stays server-side by design).",
 special:"pdf",pdfMode:"stamp",fileAccept:"application/pdf",fileOpts:'<label class="f" for="fpText">Stamp text</label><input type="text" id="fpText" value="APPROVED">',sample:""},
{id:"pdf-toc",cat:"PDF",name:"Add a Table of Contents Page",desc:"Prepend a contents page to a PDF from your own list — one entry per line, 'Title — page' (the page numbers refer to the ORIGINAL document; the contents page itself becomes page 1, and the tool says so on the page it adds). For reports assembled from parts, scanned bundles and course packs.",
 special:"pdf",pdfMode:"tocpage",fileAccept:"application/pdf",fileOpts:'<label class="f" for="fpText">Contents entries — one per line: Title — page</label><textarea id="fpText" rows="5" style="width:100%">Introduction — 1\nMethods — 4\nResults — 9\nAppendix — 14</textarea>',sample:""},
{id:"pdf-bookmarks",cat:"PDF",name:"PDF Bookmarks — View & Edit",desc:"See a PDF's bookmark outline (the sidebar table of contents), or replace it with your own: leave the box empty and press Run to LIST the current bookmarks; type entries as 'Title — page' (indent with two spaces per level for nesting) to WRITE a new outline. pdf-lib has no outline API, so this tool writes the outline objects directly — verified round-trip: what it writes, it can read back.",
 special:"pdf",pdfMode:"bookmarks",fileAccept:"application/pdf",fileOpts:'<label class="f" for="fpText">New outline (blank = just list the current one). One per line: Title — page; indent with 2 spaces per level</label><textarea id="fpText" rows="5" style="width:100%" placeholder="Chapter 1 — 1&#10;  Section 1.1 — 2&#10;Chapter 2 — 5"></textarea>',sample:""}
);
TOOLS.push(
{id:"qs-parse",cat:"Developer",name:"Query String Parser",desc:"Parse a URL or bare query string into a readable parameter table and a JSON object — repeated keys become arrays, percent-encoding is decoded. The companion to the Query String Builder.",
 sample:"https://api.example.com/search?q=snowflake+cost&page=2&tag=etl&tag=nightly&empty=",
 run:function(inp){
   var s=inp.trim();if(!s)throw new Error("Paste a URL or a query string first.");
   var qs=s.indexOf("?")>=0?s.slice(s.indexOf("?")+1):s;
   qs=qs.split("#")[0];
   var params=new URLSearchParams(qs),obj={},lines=[],count=0;
   params.forEach(function(v,k){
     count++;
     lines.push(k+" = "+(v===""?"(empty)":v));
     if(obj[k]===undefined)obj[k]=v;else if(Array.isArray(obj[k]))obj[k].push(v);else obj[k]=[obj[k],v];
   });
   if(!count)throw new Error("No parameters found — expected something like ?a=1&b=2.");
   return count+" parameter(s):\n\n"+lines.join("\n")+"\n\nAs JSON:\n"+JSON.stringify(obj,null,2);
 }},
{id:"curl-builder",cat:"Developer",name:"cURL Generator",desc:"Build a ready-to-paste cURL command. Line 1 is the URL, then any Header: value lines, a blank line, then the request body. Method and auth are options — the everyday reverse of the cURL converters.",
 sample:"https://api.example.com/v1/orders\nAccept: application/json\nX-Team: data-platform\n\n{\"status\":\"open\",\"limit\":25}",
 extras:'<div class="sf-row"><div><label class="f" for="cbMethod">Method</label><select id="cbMethod"><option>GET</option><option selected>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select></div><div><label class="f" for="cbAuth">Auth</label><select id="cbAuth"><option value="none">None</option><option value="bearer">Bearer token</option><option value="basic">Basic (user:pass)</option></select></div><div style="flex:1;min-width:180px"><label class="f" for="cbCred">Token or user:pass</label><input type="text" id="cbCred" placeholder="paste token / user:pass"></div></div>',
 run:function(inp){
   var lines=inp.split("\n"),url=(lines.shift()||"").trim();
   if(!/^https?:\/\//i.test(url))throw new Error("Line 1 must be the full URL, including https://.");
   var headers=[],body=[],inBody=false;
   lines.forEach(function(l){
     if(inBody){body.push(l);return;}
     if(!l.trim()){inBody=true;return;}
     if(/^[A-Za-z0-9-]+:\s/.test(l)||/^[A-Za-z0-9-]+:$/.test(l))headers.push(l.trim());
     else body.push(l);
   });
   var method=($("cbMethod")&&$("cbMethod").value)||"GET";
   var auth=($("cbAuth")&&$("cbAuth").value)||"none";
   var cred=($("cbCred")&&$("cbCred").value)||"";
   var out=["curl --request "+method+" \\","  --url '"+url.replace(/'/g,"'\\''")+"' \\"];
   headers.forEach(function(h){out.push("  --header '"+h.replace(/'/g,"'\\''")+"' \\");});
   if(auth==="bearer"&&cred)out.push("  --header 'Authorization: Bearer "+cred.replace(/'/g,"'\\''")+"' \\");
   if(auth==="basic"&&cred)out.push("  --user '"+cred.replace(/'/g,"'\\''")+"' \\");
   var b=body.join("\n").trim();
   if(b)out.push("  --data '"+b.replace(/'/g,"'\\''")+"'");
   var last=out[out.length-1];if(last.slice(-2)===" \\")out[out.length-1]=last.slice(0,-2);
   return out.join("\n");
 }},
{id:"http-headers-ref",cat:"Developer",name:"HTTP Headers Reference",desc:"A searchable pocket reference for the HTTP headers that actually show up in API work — what each one does, which side sends it, and the gotcha that bites. Type to filter; leave the input empty for the full table.",
 sample:"cache",
 run:function(inp){
   var rows=[
["Accept","Request","Content negotiation: the media types the client can read (application/json, text/html…).","Sending Accept: application/json is the polite way to ask an API for JSON instead of its HTML error page."],
["Accept-Encoding","Request","Compression the client supports: gzip, br, deflate.","If you set this manually in some clients, you become responsible for decompressing the body."],
["Authorization","Request","Credentials: Bearer <token>, Basic <base64>, or a scheme-specific value.","Never log it. A leaked Bearer token is a leaked session until it expires."],
["Cache-Control","Both","Caching policy: no-store, no-cache, max-age=60, private, immutable.","no-cache means 'revalidate before reuse', not 'do not store' — that is no-store."],
["Content-Type","Both","The media type of the body: application/json; charset=utf-8.","APIs reject perfectly good JSON sent as text/plain. This header is the label on the box."],
["Content-Length","Both","Body size in bytes. Chunked responses omit it.","Do not set it by hand when your client computes it — a wrong value truncates or hangs the request."],
["Cookie","Request","Cookies the browser/client sends for the domain.","In browser fetch, cookies need credentials:'include' cross-origin, plus CORS permission."],
["Set-Cookie","Response","Asks the client to store a cookie; carries HttpOnly, Secure, SameSite attributes.","SameSite=Lax is the modern default; cross-site cookies need SameSite=None; Secure."],
["ETag","Response","A version fingerprint of the resource, quoted: \"abc123\".","Send it back as If-None-Match and an unchanged resource answers 304 with no body."],
["If-None-Match","Request","Conditional GET using a previously received ETag.","The cheapest bandwidth saver in HTTP — most APIs support it, few clients use it."],
["If-Modified-Since","Request","Conditional GET by timestamp, the older sibling of ETag.","One-second resolution and clock skew make ETag the safer choice when both exist."],
["Location","Response","Where to go next: the target of a 3xx redirect, or the URL of a resource a 201 just created.","A POST that creates should return 201 + Location of the new resource."],
["Retry-After","Response","How long to wait before retrying a 429 or 503 — seconds, or an HTTP date.","Honour it. Hammering a rate-limited API turns a pause into a ban."],
["User-Agent","Request","Identifies the client software. Servers use it for stats, quirks and (sadly) blocking.","Some APIs 403 the default library agents — set a descriptive one for your integration."],
["X-Request-Id","Both","A correlation id for one request, echoed and logged end-to-end.","Generate one per request in your client and log it — debugging across services becomes possible."],
["X-RateLimit-Remaining","Response","Calls left in the current rate-limit window (de-facto standard naming).","Read the X-RateLimit-* family instead of discovering the limit by hitting it."],
["Access-Control-Allow-Origin","Response","CORS: which origins may read this response from a browser.","'*' does not work with credentials. The server must echo your exact origin for credentialed calls."],
["Origin","Request","The origin that initiated a browser request; sent on CORS and POST requests.","Servers compare it (and Referer) against allow-lists for CSRF defence."],
["Referer","Request","The page that linked or submitted here. (Yes, the header name is misspelled — since 1996.)","Privacy tools strip it; never build security logic that requires it."],
["WWW-Authenticate","Response","Sent with 401: the auth scheme expected, e.g. Bearer realm=\"api\".","A 401 without this header is technically incomplete — and much harder to debug."],
["Content-Disposition","Response","attachment; filename=\"report.pdf\" tells the browser to download rather than display.","The filename here is a suggestion; sanitise it before trusting it server-side."],
["Range","Request","Ask for part of a resource: bytes=0-1023 — resumable downloads, video seeking.","The answer should be 206 Partial Content with a Content-Range header."],
["Host","Request","The virtual host being addressed; mandatory in HTTP/1.1, comes from the URL in HTTP/2.","Proxies and CDNs route on it — a wrong Host behind a CDN gives someone else's site."],
["Vary","Response","Lists request headers that change the response (Accept-Encoding, Accept…) so caches key correctly.","A missing Vary: Accept-Encoding once served gzipped bytes to clients that could not read them. Classic."]];
   var q=inp.trim().toLowerCase();
   var hits=rows.filter(function(r){return !q||(r[0]+" "+r[1]+" "+r[2]+" "+r[3]).toLowerCase().indexOf(q)>=0;});
   if(!hits.length)throw new Error("No header matches '"+inp.trim()+"' — try 'cache', 'auth', 'cors' or 'cookie'.");
   return hits.map(function(r){return r[0]+"  ("+r[1]+")\n  "+r[2]+"\n  → "+r[3];}).join("\n\n")+"\n\n"+hits.length+" of "+rows.length+" headers shown.";
 }},
{id:"git-ref",cat:"Developer",name:"Git Command Reference",desc:"The git commands working developers actually reach for, in plain words — search by what you are trying to do ('undo', 'stash', 'cherry'). The companion to the Git Command Builder, which assembles commands interactively.",
 sample:"undo",
 run:function(inp){
   var rows=[
["git status","See what is changed, staged and untracked right now. Run it constantly."],
["git switch -c feat/x","Create a branch and move to it (the modern spelling of checkout -b)."],
["git switch main","Move back to main. Uncommitted work travels with you if it does not conflict."],
["git add -p","Stage changes hunk by hunk — review as you stage, commit clean stories."],
["git commit --amend --no-edit","Fold staged changes into the last commit, keeping its message. Only before pushing."],
["git restore file.sql","Throw away unstaged edits to one file. Gone is gone — no undo for this undo."],
["git restore --staged file.sql","Unstage a file but keep the edits in your working tree."],
["git reset --soft HEAD~1","Undo the last commit, keep everything staged. The gentle reset."],
["git reset --hard HEAD~1","Undo the last commit AND its changes. The one to say out loud before running."],
["git stash push -m 'wip'","Park uncommitted work; git stash pop brings it back. -u includes untracked files."],
["git log --oneline --graph --all","The map of everything — branches, merges and where you are."],
["git diff --staged","What is about to be committed. Read it before every commit."],
["git blame -L 40,60 file.sql","Who last touched lines 40–60, and in which commit. For context, not blame."],
["git cherry-pick <sha>","Copy one commit onto this branch — a hotfix from main onto a release branch."],
["git rebase -i HEAD~4","Rewrite, squash, reorder or reword the last 4 commits. Interactive and powerful."],
["git pull --rebase","Replay your local commits on top of the freshly fetched remote — linear history."],
["git push --force-with-lease","Force-push a rewritten branch, but only if the remote is where you last saw it. The safe force."],
["git bisect start","Binary-search history for the commit that broke it: mark good/bad, git does the halving."],
["git worktree add ../hotfix main","A second working directory on another branch — fix production without disturbing your feature tree."],
["git reflog","Everywhere HEAD has been. The real undo history — lost commits live here for ~90 days."],
["git clean -nd","Preview deleting untracked files (-n = dry run). Run with -f only after the preview."],
["git remote -v","Where this repo pushes and pulls. Two lines per remote, fetch and push."],
["git tag -a v1.4.0 -m 'release'","An annotated, named snapshot — how releases are marked."],
["git shortlog -sn","Commits per author, counted. Standup archaeology."],
["git rev-parse --abbrev-ref HEAD","Print the current branch name — for scripts and prompts."]];
   var q=inp.trim().toLowerCase();
   var hits=rows.filter(function(r){return !q||(r[0]+" "+r[1]).toLowerCase().indexOf(q)>=0;});
   if(!hits.length)throw new Error("Nothing matches '"+inp.trim()+"' — try 'undo', 'stash', 'branch' or 'commit'.");
   return hits.map(function(r){return r[0]+"\n  "+r[1];}).join("\n\n")+"\n\n"+hits.length+" of "+rows.length+" commands shown.";
 }},
{id:"git-branch-gen",cat:"Developer",name:"Git Branch Name Generator",desc:"Turn a plain-English change description (and an optional ticket id) into clean, conventional branch names — slugified, lowercased, length-capped, with the variants teams actually use.",
 sample:"Fix login timeout on mobile Safari",
 extras:'<div class="sf-row"><div><label class="f" for="gbType">Type</label><select id="gbType"><option>feature</option><option selected>fix</option><option>hotfix</option><option>chore</option><option>docs</option><option>refactor</option><option>spike</option></select></div><div style="flex:1;min-width:160px"><label class="f" for="gbTicket">Ticket id (optional)</label><input type="text" id="gbTicket" placeholder="e.g. DATA-123"></div></div>',
 run:function(inp){
   var s=inp.trim().toLowerCase();
   if(!s)throw new Error("Describe the change first — e.g. 'Add retry logic to the loader'.");
   var slug=s.replace(/['']/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,48).replace(/-+$/,"");
   var type=($("gbType")&&$("gbType").value)||"feature";
   var ticket=($("gbTicket")&&$("gbTicket").value.trim())||"";
   var short=slug.split("-").slice(0,4).join("-");
   var out=[];
   if(ticket)out.push(type+"/"+ticket.toLowerCase()+"-"+slug);
   out.push(type+"/"+slug);
   out.push(type+"/"+short);
   out.push(slug);
   if(ticket)out.push(ticket.toLowerCase()+"/"+slug);
   return "Branch name options:\n\n"+out.map(function(x){return "  "+x;}).join("\n")+"\n\nCreate it with:\n  git switch -c "+out[0];
 }},
{id:"regex-split",cat:"Developer",name:"Regex Splitter",desc:"Split text wherever a regular expression matches — the split() companion to the Regex Tester. Shows every part, its index, and what the separator was.",
 sample:"orders_2026-01-15, refunds/2026-02-01; archive 2026-03-30",
 extras:'<div class="sf-row"><div style="flex:1;min-width:200px"><label class="f" for="rsPattern">Split pattern (regex)</label><input type="text" id="rsPattern" value="[^a-z0-9]+"></div><div><label class="f" for="rsFlags">Flags</label><input type="text" id="rsFlags" value="gi" style="width:70px"></div></div>',
 run:function(inp){
   var pat=($("rsPattern")&&$("rsPattern").value)||"",flags=(($("rsFlags")&&$("rsFlags").value)||"").replace(/[^gimsuy]/g,"");
   if(!pat)throw new Error("Enter a split pattern first.");
   var re;try{re=new RegExp(pat,flags);}catch(e){throw new Error("Invalid regex: "+e.message);}
   var seps=inp.match(new RegExp(pat,flags.indexOf("g")>=0?flags:flags+"g"))||[];
   var parts=inp.split(re);
   return parts.length+" part(s), split on "+seps.length+" match(es) ["+seps.slice(0,6).join(" | ")+(seps.length>6?" …":"")+"]:\n\n"+parts.map(function(p,i){return (i+1)+". "+(p===""?"(empty)":p);}).join("\n");
 }},
{id:"jwt-sign",cat:"Developer",name:"JWT Generator / Signer",desc:"Create and sign a real JWT (HS256 / HS384 / HS512) from a JSON payload and a shared secret, using Web Crypto — the token is signed in this tab and the secret never leaves it. Pair with the JWT Decoder to inspect the result.",
 sample:'{"sub":"user-42","name":"Asha Rao","role":"data-engineer","exp":1893456000}',
 extras:'<div class="sf-row"><div style="flex:1;min-width:200px"><label class="f" for="jsSecret">HMAC secret</label><input type="text" id="jsSecret" value="dev-only-secret"></div><div><label class="f" for="jsAlg">Algorithm</label><select id="jsAlg"><option>HS256</option><option>HS384</option><option>HS512</option></select></div></div>',
 run:function(inp){
   var payload;try{payload=JSON.parse(inp);}catch(e){throw new Error("The payload must be valid JSON: "+e.message);}
   var secret=($("jsSecret")&&$("jsSecret").value)||"";
   if(!secret)throw new Error("Enter the HMAC secret to sign with.");
   var alg=($("jsAlg")&&$("jsAlg").value)||"HS256";
   var hashName={"HS256":"SHA-256","HS384":"SHA-384","HS512":"SHA-512"}[alg];
   function b64u(bytes){var s="";var b=new Uint8Array(bytes);for(var i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
   function b64uStr(str){return b64u(new TextEncoder().encode(str));}
   var head=b64uStr(JSON.stringify({alg:alg,typ:"JWT"}));
   var body=b64uStr(JSON.stringify(payload));
   var data=head+"."+body;
   return crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:hashName},false,["sign"]).then(function(key){
     return crypto.subtle.sign("HMAC",key,new TextEncoder().encode(data));
   }).then(function(sig){
     var token=data+"."+b64u(sig);
     return token+"\n\nHeader:    "+JSON.stringify({alg:alg,typ:"JWT"})+"\nPayload:   "+JSON.stringify(payload)+"\nSignature: HMAC-"+hashName.replace("SHA-","")+" over header.payload, base64url-encoded.\n\nVerify it in the JWT Verifier, or decode it in the JWT Decoder.";
   });
 }},
{id:"secret-key-gen",cat:"Developer",name:"Secret Key Generator",desc:"Generate API keys, tokens and shared secrets from the browser's cryptographic random source — pick the encoding and length, get a batch of unique keys. Generated in this tab; nothing is stored or sent anywhere.",
 noInput:true,
 extras:'<div class="sf-row"><div><label class="f" for="skFormat">Format</label><select id="skFormat"><option value="hex">Hex</option><option value="base64">Base64</option><option value="base64url" selected>Base64 URL-safe</option><option value="alnum">Alphanumeric</option></select></div><div><label class="f" for="skBytes">Bytes of entropy</label><select id="skBytes"><option>16</option><option selected>32</option><option>48</option><option>64</option></select></div><div><label class="f" for="skCount">How many</label><input type="number" id="skCount" value="5" min="1" max="50"></div></div>',
 run:function(){
   var fmt=($("skFormat")&&$("skFormat").value)||"base64url";
   var nBytes=parseInt(($("skBytes")&&$("skBytes").value)||"32",10)||32;
   var count=Math.min(50,Math.max(1,parseInt(($("skCount")&&$("skCount").value)||"5",10)||5));
   function one(){
     var b=new Uint8Array(nBytes);crypto.getRandomValues(b);
     if(fmt==="hex")return Array.prototype.map.call(b,function(x){return x.toString(16).padStart(2,"0");}).join("");
     var s="";b.forEach(function(x){s+=String.fromCharCode(x);});
     var b64=btoa(s);
     if(fmt==="base64")return b64;
     if(fmt==="base64url")return b64.replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
     var alpha="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",out="";
     b.forEach(function(x){out+=alpha[x%alpha.length];});
     return out;
   }
   var keys=[];for(var i=0;i<count;i++)keys.push(one());
   return keys.join("\n")+"\n\n"+count+" key(s) · "+nBytes+" bytes ("+(nBytes*8)+" bits) of entropy each · format: "+fmt+".\nStore them in a secrets manager or environment variables — never in source code.";
 }},
{id:"ascii-table",cat:"Developer",name:"ASCII Table",desc:"The full 0–127 ASCII chart — decimal, hex, octal and the control-character names — the reference you need when a protocol doc says 'terminate with 0x0A' or a file starts with a BOM.",
 noInput:true,
 run:function(){
   var names=["NUL","SOH","STX","ETX","EOT","ENQ","ACK","BEL","BS","HT","LF","VT","FF","CR","SO","SI","DLE","DC1","DC2","DC3","DC4","NAK","SYN","ETB","CAN","EM","SUB","ESC","FS","GS","RS","US"];
   function cell(n){
     var ch=n===32?"SPC":(n<32?names[n]:(n===127?"DEL":String.fromCharCode(n)));
     return String(n).padStart(3," ")+"  0x"+n.toString(16).toUpperCase().padStart(2,"0")+"  "+n.toString(8).padStart(3,"0")+"  "+ch.padEnd(4," ");
   }
   var lines=["Dec  Hex  Oct  Char      (four columns of 32, read down each column)",""];
   for(var r=0;r<32;r++)lines.push([r,r+32,r+64,r+96].map(cell).join("   "));
   return lines.join("\n");
 }},
{id:"kb-shortcuts",cat:"Developer",name:"Keyboard Shortcuts Reference",desc:"The shortcuts that pay rent daily — VS Code, the browser, and the terminal — searchable by action. Type to filter ('palette', 'tab', 'kill'), or leave empty for the whole sheet.",
 sample:"",
 run:function(inp){
   var rows=[
["Ctrl+Shift+P","VS Code","Command palette — every command, searchable. The one shortcut to rule them all."],
["Ctrl+P","VS Code","Quick-open a file by name; type @ for symbols, : for line number."],
["Ctrl+D","VS Code","Select the next occurrence of the current word — poor-man's multi-cursor rename."],
["Alt+Click","VS Code","Add another cursor. Edits happen in all of them at once."],
["Ctrl+Shift+L","VS Code","Select every occurrence of the current word in the file."],
["Ctrl+/","VS Code","Toggle comment on the selection — every editor, every language."],
["Ctrl+Shift+F","VS Code","Search across the whole workspace. Ctrl+Shift+H is replace across files."],
["Ctrl+`","VS Code","Toggle the integrated terminal."],
["Ctrl+B","VS Code","Toggle the sidebar — reclaim the screen for code."],
["Ctrl+G","VS Code","Go to line number."],
["F12 / Alt+F12","VS Code","Go to definition / peek definition without leaving the file."],
["Shift+Alt+F","VS Code","Format the document with the configured formatter."],
["Ctrl+T","Browser","Reopen the last closed tab. Press again for the one before. Works in every major browser."],
["Ctrl+Shift+T","Browser","(Same as Ctrl+T in most browsers — reopen closed tab.)"],
["Ctrl+L","Browser","Jump to the address bar and select the URL."],
["Ctrl+Tab / Ctrl+PageDown","Browser","Next tab. Ctrl+Shift+Tab goes the other way."],
["Ctrl+W","Browser","Close the current tab. Ctrl+Shift+W closes the window."],
["Ctrl+Shift+N","Browser","New private/incognito window (Chrome/Edge); Firefox uses Ctrl+Shift+P."],
["Ctrl+Shift+J","Browser","Open the developer console directly (Chrome/Edge)."],
["Ctrl+R / F5","Browser","Reload. Ctrl+Shift+R reloads ignoring the cache — the 'is it just cache?' test."],
["Ctrl+A / Ctrl+E","Terminal","Start of line / end of line. The pair you will use a hundred times a day."],
["Ctrl+U / Ctrl+K","Terminal","Delete from cursor to start / to end of line."],
["Ctrl+W","Terminal","Delete the word before the cursor."],
["Ctrl+R","Terminal","Reverse-search history — start typing the command you half-remember."],
["Ctrl+L","Terminal","Clear the screen (keeps the scrollback in most terminals)."],
["Ctrl+C / Ctrl+Z","Terminal","Interrupt the running command / suspend it (fg brings it back, bg backgrounds it)."],
["Ctrl+D","Terminal","End of input / log out of an empty prompt. In Python and psql it exits the REPL."],
["Alt+B / Alt+F","Terminal","Move back / forward one word — faster than arrow-key tunnelling."],
["!!","Terminal","Not a shortcut but typed constantly: re-runs the last command. sudo !! is the classic."],
["Ctrl+Shift+C / Ctrl+Shift+V","Terminal","Copy / paste in most Linux terminals (plain Ctrl+C is interrupt)."]];
   var q=inp.trim().toLowerCase();
   var hits=rows.filter(function(r){return !q||(r[0]+" "+r[1]+" "+r[2]).toLowerCase().indexOf(q)>=0;});
   if(!hits.length)throw new Error("No shortcut matches '"+inp.trim()+"' — try 'tab', 'cursor', 'history' or 'terminal'.");
   return hits.map(function(r){return r[0]+"\n  ["+r[1]+"] "+r[2];}).join("\n\n")+"\n\n"+hits.length+" of "+rows.length+" shortcuts shown. (Ctrl = Cmd on macOS for the editor and browser rows.)";
 }},
{id:"grid-8px",cat:"Developer",name:"8px Grid Calculator",desc:"Snap sizes onto the 8-point spacing grid every design system is built on: for each value you get the nearest grid steps, the snapped value, and the rem equivalent. Paste one value or many.",
 sample:"13, 27, 42, 100",
 run:function(inp){
   var vals=inp.split(/[\s,]+/).map(function(x){return parseFloat(x);}).filter(function(x){return !isNaN(x);});
   if(!vals.length)throw new Error("Enter at least one pixel value — e.g. 13, 27, 42.");
   var lines=["8pt scale: "+[4,8,12,16,20,24,32,40,48,56,64,80,96].join(" · "),"",
   "Value → snapped (nearest ×8) · floor · ceil · rem (16px base)",""];
   vals.forEach(function(v){
     var fl=Math.floor(v/8)*8,ce=Math.ceil(v/8)*8;
     var near=(v-fl<=ce-v)?fl:ce;
     lines.push(v+"px → "+near+"px  ·  floor "+fl+"  ·  ceil "+ce+"  ·  "+(v/16)+"rem  ·  snapped "+(near/16)+"rem");
   });
   return lines.join("\n");
 }},
{id:"mock-json",cat:"Developer",name:"Mock JSON Generator",desc:"Generate realistic fake records as a JSON array — people, products, orders or events with coherent fields (an order's total matches its quantity × price). Fixtures for front-ends, demos and pipeline tests without touching real data.",
 sample:"",noInput:true,
 extras:'<div class="sf-row"><div><label class="f" for="mjKind">Records</label><select id="mjKind"><option value="people">People</option><option value="products">Products</option><option value="orders" selected>Orders</option><option value="events">Events</option></select></div><div><label class="f" for="mjRows">Rows</label><input type="number" id="mjRows" value="8" min="1" max="500"></div></div>',
 run:function(){
   var kind=($("mjKind")&&$("mjKind").value)||"orders";
   var n=Math.min(500,Math.max(1,parseInt(($("mjRows")&&$("mjRows").value)||"8",10)||8));
   var first=["Asha","Ravi","Meera","Kiran","Divya","Arun","Priya","Vikram","Sana","Rahul","Isha","Manoj","Kavya","Nikhil","Reema","Farhan"];
   var last=["Rao","Sharma","Iyer","Reddy","Khan","Patel","Nair","Gupta","Shetty","Verma"];
   var cities=["Hyderabad","Bengaluru","Chennai","Pune","Mumbai","Delhi","Kochi","Jaipur"];
   var prods=["Wireless Mouse","Mechanical Keyboard","USB-C Hub","Laptop Stand","Noise-Cancel Headphones","Webcam 1080p","Desk Lamp","Ergonomic Chair","Monitor Arm","SSD 1TB"];
   function pick(a){return a[Math.floor(Math.random()*a.length)];}
   function ri(a,b){return a+Math.floor(Math.random()*(b-a+1));}
   function money(){return Math.round((ri(199,49999)+Math.random())*100)/100;}
   var out=[];
   for(var i=1;i<=n;i++){
     if(kind==="people"){var fn=pick(first),ln=pick(last);out.push({id:i,name:fn+" "+ln,email:(fn+"."+ln+"@example.com").toLowerCase(),city:pick(cities),age:ri(21,58),active:Math.random()>0.25});}
     else if(kind==="products")out.push({sku:"SKU-"+(1000+i),name:pick(prods),price:money(),stock:ri(0,480),rating:Math.round((3+Math.random()*2)*10)/10});
     else if(kind==="events")out.push({event_id:"evt_"+(90000+i),user_id:ri(100,999),event:pick(["page_view","click","add_to_cart","checkout","signup"]),ts:new Date(Date.now()-ri(0,86400000)).toISOString(),source:pick(["web","ios","android"])});
     else{var q=ri(1,6),p=money();out.push({order_id:"ORD-"+(5000+i),customer:pick(first)+" "+pick(last),item:pick(prods),quantity:q,unit_price:p,total:Math.round(q*p*100)/100,status:pick(["paid","paid","shipped","pending","refunded"]),placed_on:new Date(Date.now()-ri(0,2592000000)).toISOString().slice(0,10)});}
   }
   return JSON.stringify(out,null,2);
 }},
{id:"semver-parse",cat:"Developer",name:"SemVer Parser & Comparator",desc:"Parse a semantic version into its parts, compare two versions, or test a version against a range (^, ~, >=, 1.2.x). Pre-release ordering follows the SemVer spec — alpha < alpha.1 < beta < rc.1 < release.",
 sample:"1.4.0 ^1.2.0",
 run:function(inp){
   var parts=inp.trim().split(/\s+/).filter(Boolean);
   if(!parts.length)throw new Error("Enter a version — e.g. 1.4.0, or a version and a range: 1.4.0 ^1.2.0, or two versions to compare.");
   function parse(v){
     var m=String(v).match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/);
     if(!m)return null;
     return {raw:v,major:+m[1],minor:+m[2],patch:+m[3],pre:m[4]?m[4].split("."):[],build:m[5]||null};
   }
   function cmp(a,b){
     if(a.major!==b.major)return a.major<b.major?-1:1;
     if(a.minor!==b.minor)return a.minor<b.minor?-1:1;
     if(a.patch!==b.patch)return a.patch<b.patch?-1:1;
     if(!a.pre.length&&!b.pre.length)return 0;
     if(!a.pre.length)return 1;if(!b.pre.length)return -1;
     for(var i=0;i<Math.max(a.pre.length,b.pre.length);i++){
       var x=a.pre[i],y=b.pre[i];
       if(x===undefined)return -1;if(y===undefined)return 1;
       var xn=/^\d+$/.test(x),yn=/^\d+$/.test(y);
       if(xn&&yn){if(+x!==+y)return +x<+y?-1:1;}
       else if(xn)return -1;else if(yn)return 1;
       else if(x!==y)return x<y?-1:1;
     }
     return 0;
   }
   var a=parse(parts[0]);
   if(!a)throw new Error("'"+parts[0]+"' is not a valid semantic version (expected MAJOR.MINOR.PATCH).");
   var out=["Version "+a.raw,
   "  major:  "+a.major+"  (breaking changes)",
   "  minor:  "+a.minor+"  (new features, backwards-compatible)",
   "  patch:  "+a.patch+"  (bug fixes)",
   "  pre-release: "+(a.pre.length?a.pre.join("."):"(none)"),
   "  build metadata: "+(a.build||"(none)")+" — ignored in ordering"];
   if(parts.length===1)return out.join("\n");
   var second=parts.slice(1).join(" ");
   var b=parse(second.replace(/^v/,""));
   if(b&&!/^[\^~<>=]/.test(second)&&!/x/.test(second)){
     var c=cmp(a,b);
     out.push("","Comparison with "+b.raw+": "+(c===0?"the two versions are equal in precedence (build metadata ignored).":(c<0?a.raw+" is OLDER than "+b.raw+".":a.raw+" is NEWER than "+b.raw+".")));
     return out.join("\n");
   }
   /* range test */
   var range=second,ok=null,why="";
   var rm=range.match(/^(\^|~|>=|<=|>|<|=)?\s*v?(\d+)(?:\.(\d+|x|\*))?(?:\.(\d+|x|\*))?(?:-([0-9A-Za-z.-]+))?$/);
   if(!rm)throw new Error("'"+second+"' is neither a plain version nor a simple range (^, ~, >=, <=, >, <, 1.2.x). Compound ranges are out of scope for this checker.");
   var op=rm[1]||"=";
   var rMaj=+rm[2],rMin=(rm[3]==="x"||rm[3]==="*"||rm[3]===undefined)?null:+rm[3],rPat=(rm[4]==="x"||rm[4]==="*"||rm[4]===undefined)?null:+rm[4];
   var base={major:rMaj,minor:rMin||0,patch:rPat||0,pre:rm[5]?rm[5].split("."):[],build:null};
   var c2=cmp(a,base);
   if(op==="^"){
     var upper=rMaj>0?{major:rMaj+1,minor:0,patch:0,pre:[],build:null}:(rMin>0?{major:0,minor:rMin+1,patch:0,pre:[],build:null}:{major:0,minor:0,patch:rPat+1,pre:[],build:null});
     ok=c2>=0&&cmp(a,upper)<0;why="^ allows changes below the left-most non-zero part: >="+base.major+"."+base.minor+"."+base.patch+" and <"+upper.major+"."+upper.minor+"."+upper.patch;
   }else if(op==="~"){
     var up2=rMin===null?{major:rMaj+1,minor:0,patch:0,pre:[],build:null}:{major:rMaj,minor:rMin+1,patch:0,pre:[],build:null};
     ok=c2>=0&&cmp(a,up2)<0;why="~ allows patch-level changes: >="+base.major+"."+base.minor+"."+base.patch+" and <"+up2.major+"."+up2.minor+"."+up2.patch;
   }else if(op===">=")ok=c2>=0;
   else if(op==="<=")ok=c2<=0;
   else if(op===">")ok=c2>0;
   else if(op==="<")ok=c2<0;
   else{
     if(rMin===null)ok=a.major===rMaj;
     else if(rPat===null)ok=a.major===rMaj&&a.minor===rMin;
     else ok=c2===0;
     why="exact / wildcard match";
   }
   out.push("","Range test: "+a.raw+" against '"+range+"' → "+(ok?"✓ SATISFIES":"✗ does NOT satisfy")+(why?"\n  ("+why+")":""));
   return out.join("\n");
 }},
{id:"unicode-inspector",cat:"Developer",name:"Unicode Character Inspector",desc:"Inspect every character in a string: code point, UTF-8 bytes, UTF-16 units, HTML entity and escape forms, plus the Unicode block it lives in — for debugging the invisible (zero-width spaces, smart quotes, emoji) in data.",
 sample:"Café → ₹5 😀",
 run:function(inp){
   if(!inp)throw new Error("Type or paste at least one character.");
   var blocks=[[0x0000,0x007F,"Basic Latin"],[0x0080,0x00FF,"Latin-1 Supplement"],[0x0100,0x024F,"Latin Extended"],[0x0900,0x097F,"Devanagari"],[0x2000,0x206F,"General Punctuation"],[0x20A0,0x20BF,"Currency Symbols"],[0x2190,0x21FF,"Arrows"],[0x2200,0x22FF,"Mathematical Operators"],[0x2500,0x257F,"Box Drawing"],[0x3000,0x30FF,"CJK / Kana"],[0x4E00,0x9FFF,"CJK Unified Ideographs"],[0x1F300,0x1F5FF,"Misc Symbols & Pictographs"],[0x1F600,0x1F64F,"Emoticons"],[0x1F680,0x1F6FF,"Transport & Map Symbols"]];
   function block(cp){for(var i=0;i<blocks.length;i++)if(cp>=blocks[i][0]&&cp<=blocks[i][1])return blocks[i][2];return "Other / unlisted block";}
   var lines=[];
   var chars=Array.from(inp);
   chars.slice(0,60).forEach(function(ch){
     var cp=ch.codePointAt(0);
     var utf8=Array.prototype.map.call(new TextEncoder().encode(ch),function(b){return b.toString(16).toUpperCase().padStart(2,"0");}).join(" ");
     var units=[];for(var i=0;i<ch.length;i++)units.push("\\u"+ch.charCodeAt(i).toString(16).toUpperCase().padStart(4,"0"));
     var shown=ch===" "?"␣ (space)":(ch==="\n"?"↵ (newline)":(ch==="\t"?"⇥ (tab)":ch));
     lines.push(shown+"   U+"+cp.toString(16).toUpperCase().padStart(4,"0")+"  ("+cp+")   UTF-8: "+utf8+"   JS escape: "+units.join(" ")+"   HTML: &#x"+cp.toString(16).toUpperCase()+";   "+block(cp));
   });
   if(chars.length>60)lines.push("… "+(chars.length-60)+" more character(s) not shown.");
   return lines.join("\n");
 }},
{id:"unicode-escape",cat:"Developer",name:"Unicode Escape Converter",desc:"Convert text to and from escape forms: \\uXXXX (with surrogate pairs for emoji), code-point lists (U+0041), and HTML numeric entities — the formats that show up in JSON, Java properties files and legacy feeds.",
 sample:"Café ₹ 😀",
 extras:'<label class="f" for="ueMode">Mode</label><select id="ueMode"><option value="toU">Text → \\uXXXX escapes</option><option value="fromU">\\uXXXX / \\xXX escapes → text</option><option value="toCp">Text → U+XXXX code points</option><option value="fromCp">U+XXXX / hex entities → text</option></select>',
 run:function(inp){
   var mode=($("ueMode")&&$("ueMode").value)||"toU";
   if(mode==="toU"){
     var out="";
     for(var i=0;i<inp.length;i++){var c=inp.charCodeAt(i);out+=(c<0x20||c>0x7E)?"\\u"+c.toString(16).toUpperCase().padStart(4,"0"):inp[i];}
     return out;
   }
   if(mode==="fromU"){
     return inp.replace(/\\u\{([0-9a-fA-F]+)\}/g,function(m,h){return String.fromCodePoint(parseInt(h,16));})
       .replace(/\\u([0-9a-fA-F]{4})/g,function(m,h){return String.fromCharCode(parseInt(h,16));})
       .replace(/\\x([0-9a-fA-F]{2})/g,function(m,h){return String.fromCharCode(parseInt(h,16));});
   }
   if(mode==="toCp")return Array.from(inp).map(function(ch){return "U+"+ch.codePointAt(0).toString(16).toUpperCase().padStart(4,"0");}).join(" ");
   return inp.replace(/&#x([0-9a-fA-F]+);?/g,function(m,h){return String.fromCodePoint(parseInt(h,16));})
     .replace(/&#(\d+);?/g,function(m,d){return String.fromCodePoint(+d);})
     .split(/[\s,]+/).filter(Boolean).map(function(tok){
       var m=tok.match(/^U\+([0-9a-fA-F]{1,6})$/i);
       return m?String.fromCodePoint(parseInt(m[1],16)):tok;
     }).join("");
 }},
{id:"graphql-builder",cat:"Developer",name:"GraphQL Query Builder",desc:"Build a GraphQL operation from an indented field list — two spaces per nesting level, one field per line, arguments in brackets kept as written. The structural companion to the GraphQL Formatter.",
 sample:"viewer\n  id\n  name\n  orders(first: 5)\n    id\n    total\n    lines\n      sku\n      qty",
 extras:'<div class="sf-row"><div><label class="f" for="gqOp">Operation</label><select id="gqOp"><option>query</option><option>mutation</option><option>subscription</option></select></div><div style="flex:1;min-width:160px"><label class="f" for="gqName">Operation name (optional)</label><input type="text" id="gqName" placeholder="e.g. ViewerOrders"></div></div>',
 run:function(inp){
   var lines=inp.split("\n").filter(function(l){return l.trim();});
   if(!lines.length)throw new Error("Write at least one field, indented two spaces per level.");
   var root={name:null,children:[]},stack=[root];
   lines.forEach(function(l){
     var indent=l.match(/^ */)[0].length;
     var level=Math.floor(indent/2);
     var node={name:l.trim(),children:[]};
     stack=stack.slice(0,level+1);
     stack[stack.length-1].children.push(node);
     stack.push(node);
   });
   function print(node,depth){
     var pad=new Array(depth+1).join("  ");
     if(!node.children.length)return [pad+node.name];
     var out=[pad+node.name+" {"];
     node.children.forEach(function(c){out=out.concat(print(c,depth+1));});
     out.push(pad+"}");
     return out;
   }
   var op=($("gqOp")&&$("gqOp").value)||"query";
   var nm=(($("gqName")&&$("gqName").value)||"").trim();
   var body=[];
   root.children.forEach(function(c){body=body.concat(print(c,1));});
   return op+(nm?" "+nm:"")+" {\n"+body.join("\n")+"\n}";
 }},
{id:"openapi-viewer",cat:"Developer",name:"OpenAPI / Swagger Viewer",desc:"Paste an OpenAPI 3.x or Swagger 2.0 spec (JSON or YAML) and get the human view: title, version, servers and every endpoint with its parameters and response codes — no upload, no account, the spec is parsed in this tab.",
 sample:'{"openapi":"3.0.3","info":{"title":"Orders API","version":"1.4.0"},"servers":[{"url":"https://api.example.com/v1"}],"paths":{"/orders":{"get":{"summary":"List orders","parameters":[{"name":"status","in":"query","required":false,"schema":{"type":"string"}},{"name":"limit","in":"query","schema":{"type":"integer"}}],"responses":{"200":{"description":"OK"},"401":{"description":"Unauthorised"}}},"post":{"summary":"Create an order","requestBody":{"content":{"application/json":{}}},"responses":{"201":{"description":"Created"}}}},"/orders/{id}":{"get":{"summary":"Get one order","parameters":[{"name":"id","in":"path","required":true,"schema":{"type":"string"}}],"responses":{"200":{"description":"OK"},"404":{"description":"Not found"}}}}}}',
 run:function(inp){
   var spec=null;
   var s=inp.trim();if(!s)throw new Error("Paste an OpenAPI or Swagger spec first (JSON or YAML).");
   try{spec=JSON.parse(s);}catch(e){
     if(typeof SPX!=="undefined"&&SPX.parseYAML){try{spec=SPX.parseYAML(s);}catch(e2){throw new Error("Could not parse that as JSON or YAML: "+e2.message);}}
     else throw new Error("That is not valid JSON: "+e.message);
   }
   if(!spec||typeof spec!=="object"||!spec.paths)throw new Error("Parsed, but there is no 'paths' object — is this an OpenAPI / Swagger document?");
   var info=spec.info||{};
   var out=[(info.title||"Untitled API")+"  "+(info.version?"v"+info.version:""),"Spec: "+(spec.openapi?"OpenAPI "+spec.openapi:"Swagger "+(spec.swagger||"?"))];
   var servers=spec.servers||(spec.host?[{url:(spec.schemes?spec.schemes[0]:"https")+"://"+spec.host+(spec.basePath||"")}]:[]);
   if(servers.length)out.push("Servers: "+servers.map(function(x){return x.url;}).join(", "));
   if(info.description)out.push("",String(info.description).slice(0,300));
   var methods=["get","post","put","patch","delete","head","options"];
   var count=0;
   Object.keys(spec.paths).forEach(function(path){
     var item=spec.paths[path]||{};
     methods.forEach(function(m){
       var op=item[m];if(!op)return;count++;
       out.push("",m.toUpperCase()+" "+path+(op.summary?" — "+op.summary:""));
       if(op.operationId)out.push("   operationId: "+op.operationId);
       var params=(item.parameters||[]).concat(op.parameters||[]);
       params.forEach(function(p){
         var t=(p.schema&&p.schema.type)||p.type||"";
         out.push("   · "+p.name+" ("+p.in+(p.required?", required":"")+(t?", "+t:"")+")"+(p.description?" — "+p.description:""));
       });
       if(op.requestBody)out.push("   · request body: "+Object.keys((op.requestBody.content)||{}).join(", ")||"   · request body");
       var resps=op.responses||{};
       var codes=Object.keys(resps);
       if(codes.length)out.push("   → "+codes.map(function(c){return c+" "+((resps[c]&&resps[c].description)||"");}).join(" · "));
     });
   });
   out.push("",""+count+" endpoint(s) across "+Object.keys(spec.paths).length+" path(s).");
   return out.join("\n");
 }},
{id:"ssh-keygen",cat:"Developer",name:"SSH Key Generator",desc:"Generate a real SSH key pair on this device with Web Crypto — RSA (2048 / 4096) or Ed25519. You get the OpenSSH public key line for authorized_keys and the private key as a PKCS#8 PEM. The pair is created in this tab and shown once: save the private key somewhere safe, it is not stored.",
 noInput:true,
 extras:'<div class="sf-row"><div><label class="f" for="sshType">Key type</label><select id="sshType"><option value="rsa2048">RSA 2048</option><option value="rsa4096">RSA 4096</option><option value="ed25519">Ed25519</option></select></div><div style="flex:1;min-width:160px"><label class="f" for="sshComment">Comment (usually your email)</label><input type="text" id="sshComment" value="stackpile-local"></div></div>',
 run:function(){
   var type=($("sshType")&&$("sshType").value)||"rsa2048";
   var comment=(($("sshComment")&&$("sshComment").value)||"").trim()||"stackpile-local";
   function b64(bytes){var s="";var b=new Uint8Array(bytes);for(var i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return btoa(s);}
   function sshStr(bytes){var b=new Uint8Array(bytes);var len=new Uint8Array(4);new DataView(len.buffer).setUint32(0,b.length);var out=new Uint8Array(4+b.length);out.set(len,0);out.set(b,4);return out;}
   function mpint(bytes){
     var b=new Uint8Array(bytes);
     var start=0;while(start<b.length-1&&b[start]===0)start++;
     b=b.slice(start);
     if(b[0]&0x80){var nb=new Uint8Array(b.length+1);nb.set(b,1);b=nb;}
     return sshStr(b);
   }
   function joinParts(parts){var n=0;parts.forEach(function(p){n+=p.length;});var out=new Uint8Array(n),o=0;parts.forEach(function(p){out.set(p,o);o+=p.length;});return out;}
   function pem(buf,label){
     var body=b64(buf).replace(/(.{64})/g,"$1\n");
     return "-----BEGIN "+label+"-----\n"+body+"\n-----END "+label+"-----";
   }
   function b64uToBytes(s){s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";var bin=atob(s);var b=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return b;}
   if(type==="ed25519"){
     if(!crypto.subtle||!crypto.subtle.generateKey)throw new Error("Web Crypto is not available in this browser context.");
     return crypto.subtle.generateKey({name:"Ed25519"},true,["sign","verify"]).then(function(pair){
       return Promise.all([crypto.subtle.exportKey("jwk",pair.publicKey),crypto.subtle.exportKey("pkcs8",pair.privateKey)]);
     }).then(function(res){
       var raw=b64uToBytes(res[0].x);
       var blob=joinParts([sshStr(new TextEncoder().encode("ssh-ed25519")),sshStr(raw)]);
       return "Public key (one line — goes into ~/.ssh/authorized_keys):\n\nssh-ed25519 "+b64(blob)+" "+comment+"\n\nPrivate key (PKCS#8 PEM — keep secret, chmod 600):\n\n"+pem(res[1],"PRIVATE KEY")+"\n\nNote: the private key is in standard PKCS#8 PEM form, which OpenSSH tools accept; convert with ssh-keygen -p -m if you ever need the legacy OpenSSH private format.";
     }).catch(function(e){throw new Error("Ed25519 is not supported by this browser's Web Crypto ("+(e.message||e)+") — use RSA instead.");});
   }
   var bits=type==="rsa4096"?4096:2048;
   return crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:bits,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]).then(function(pair){
     return Promise.all([crypto.subtle.exportKey("jwk",pair.publicKey),crypto.subtle.exportKey("pkcs8",pair.privateKey)]);
   }).then(function(res){
     var e=b64uToBytes(res[0].e),n=b64uToBytes(res[0].n);
     var blob=joinParts([sshStr(new TextEncoder().encode("ssh-rsa")),mpint(e),mpint(n)]);
     return "Public key (one line — goes into ~/.ssh/authorized_keys):\n\nssh-rsa "+b64(blob)+" "+comment+"\n\nPrivate key (PKCS#8 PEM — keep secret, chmod 600):\n\n"+pem(res[1],"PRIVATE KEY")+"\n\nRSA "+bits+" · generated locally with Web Crypto. The private key is in standard PKCS#8 PEM form, which OpenSSH tools accept.";
   });
 }},
{id:"html-to-pdf",cat:"Developer",name:"HTML to PDF",desc:"Turn an HTML snippet into a clean, text-faithful PDF — headings, paragraphs, lists and links become readable text pages (layout and styling are not preserved; for that, a browser print pipeline is the honest tool). Built locally with pdf-lib.",
 sample:"<h1>Release notes</h1><p>Version 2.4 ships the new loader.</p><ul><li>Retry logic for the API source</li><li>dbt 1.9 support</li></ul><p>See <a href='https://example.com/docs'>the docs</a> for details.</p>",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some HTML first.");
   if(typeof SPX==="undefined"||!SPX.textToPdfBytes)throw new Error("The PDF engine didn't load — reload the page.");
   var titleM=inp.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
   var title=titleM?titleM[1].replace(/<[^>]+>/g,"").trim():"HTML document";
   var html=inp.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<!--[\s\S]*?-->/g," ");
   html=html.replace(/<br\s*\/?>/gi,"\n").replace(/<\/(p|div|section|article|header|footer|tr|table|ul|ol|blockquote|pre|h[1-6])>/gi,"\n\n")
     .replace(/<li[^>]*>/gi,"\n  • ").replace(/<h([1-6])[^>]*>/gi,function(m,l){return "\n\n"+"=".repeat(7-l)+" ";})
     .replace(/<\/h[1-6]>/gi," "+"=".repeat(3)+"\n")
     .replace(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,"$2 [$1]")
     .replace(/<[^>]+>/g,"");
   html=html.replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#(\d+);/g,function(m,d){return String.fromCharCode(+d);});
   var lines=html.split("\n").map(function(l){return l.replace(/[ \t]+/g," ").trim();}).filter(function(l,i,a){return l!==""||(a[i-1]&&a[i-1]!=="");});
   while(lines.length&&lines[0]==="")lines.shift();
   if(!lines.length)throw new Error("No readable text was found in that HTML.");
   return SPX.textToPdfBytes(lines,title).then(function(bytes){
     dlBlob(new Blob([bytes],{type:"application/pdf"}),"html-document.pdf");
     return "Built html-document.pdf — "+lines.length+" text line(s) from '"+title+"', text-faithful (no layout or styling). It is staged on the green Download bar below.";
   });
 }}
);
TOOLS.push(
{id:"keyboard-inspector",cat:"Developer",name:"Keyboard Inspector",desc:"Press any key and see exactly what the browser reports: key, code, legacy keyCode, modifier state and repeat — for shortcut handling, game controls and 'why doesn't my handler fire?' debugging.",
 noInput:true,widget:"kbinspect",
 extras:'<div class="kbd-stage" id="kbStage" tabindex="0"><div class="kbd-big" id="kbBig">Click here, then press a key</div><div style="color:var(--ink-2);font-size:.88rem">The stage captures keydown / keyup while it has focus.</div></div>'
 +'<div class="kbd-grid" id="kbGrid">'
 +'<div class="kbd-cell"><b>key</b><span id="kbKey">—</span></div>'
 +'<div class="kbd-cell"><b>code</b><span id="kbCode">—</span></div>'
 +'<div class="kbd-cell"><b>keyCode (legacy)</b><span id="kbKeyCode">—</span></div>'
 +'<div class="kbd-cell"><b>modifiers</b><span id="kbMods">—</span></div>'
 +'<div class="kbd-cell"><b>location</b><span id="kbLoc">—</span></div>'
 +'<div class="kbd-cell"><b>repeat</b><span id="kbRepeat">—</span></div></div>'
 +'<div class="wbox"><b>Last 8 keys</b><div id="kbHist" class="mono" style="font-size:.88rem;margin-top:6px">Nothing yet.</div></div>'},
{id:"css-playground",cat:"Developer",name:"CSS Playground",desc:"A focused CSS sandbox: edit the stylesheet and watch a set of sample elements restyle live. Selectors are auto-scoped to the preview, so your experiments cannot leak into the hub's own styles.",
 noInput:true,widget:"cssplay",
 extras:'<label class="f" for="cpCss">CSS (applied to the preview below, scoped automatically)</label><textarea id="cpCss" spellcheck="false" style="min-height:150px">.demo-card { background: #fdebd5; border: 2px solid #26190e; border-radius: 16px; padding: 16px; }\n.demo-card h4 { margin: 0 0 6px; color: #0e7a5f; }\n.demo-btn { background: #26190e; color: #fff; border: 0; padding: 9px 18px; border-radius: 999px; cursor: pointer; }\n.demo-btn:hover { background: #f2517c; }\n.demo-note { color: #7d6c57; font-size: 0.9rem; }</textarea>'
 +'<label class="f">Live preview</label><div class="wbox" id="cpPrev"><div class="demo-card"><h4>Quarterly warehouse report</h4><p class="demo-note">Credits used this month, by team and warehouse size.</p><button type="button" class="demo-btn">Download CSV</button></div><p class="demo-note" style="margin-top:10px">A plain note outside the card — notice which rules reach it.</p></div>'},
{id:"js-playground",cat:"Developer",name:"JavaScript Playground",desc:"Run JavaScript in a sandboxed frame with its console captured beside the code — console.log, errors and all. Nothing runs in the hub's own page; the frame is rebuilt from scratch on every Run.",
 noInput:true,widget:"jsplay",
 extras:'<label class="f" for="jpCode">JavaScript</label><textarea id="jpCode" spellcheck="false" style="min-height:150px">const rows = [\n  { team: "data", credits: 120.5 },\n  { team: "platform", credits: 98.25 },\n  { team: "data", credits: 30 }\n];\nconst byTeam = {};\nfor (const r of rows) byTeam[r.team] = (byTeam[r.team] || 0) + r.credits;\nconsole.log("credits by team:", byTeam);\nconsole.table(byTeam);</textarea>'
 +'<div class="actions"><button type="button" class="act" id="jpRun">Run</button></div>'
 +'<label class="f">Console</label><iframe class="play-frame" id="jpFrame" sandbox="allow-scripts" title="JavaScript playground output" style="min-height:180px"></iframe>'},
{id:"code-to-image",cat:"Developer",name:"Code to Image",desc:"Turn a code snippet into a clean PNG for slides, docs and posts — monospace rendering with basic syntax colouring, on a dark or cream card. Rendered on a local canvas; download from the green bar.",
 noInput:true,widget:"codeimg",
 extras:'<label class="f" for="ciCode">Code</label><textarea id="ciCode" spellcheck="false" style="min-height:150px">select customer_id, count(*) as orders\nfrom orders\ngroup by 1\norder by 2 desc;</textarea>'
 +'<div class="sf-row"><div><label class="f" for="ciTheme">Theme</label><select id="ciTheme"><option value="dark">Dark</option><option value="cream">Cream</option></select></div><div><label class="f" for="ciFont">Font size</label><select id="ciFont"><option>15</option><option selected>17</option><option>20</option></select></div><div><label class="check"><input type="checkbox" id="ciNums" checked> Line numbers</label></div></div>'
 +'<div class="actions"><button type="button" class="act" id="ciRender">Render image</button></div>'
 +'<div class="wbox"><canvas id="ciCanvas" width="880" height="300"></canvas></div>'},
{id:"og-image-gen",cat:"Developer",name:"Open Graph Image Generator",desc:"Make the 1200×630 social-share image every page needs: title, subtitle and site name on a branded card, exported as a real PNG at full size. Drawn locally on canvas.",
 noInput:true,widget:"ogimg",
 extras:'<div class="sf-row"><div style="flex:1;min-width:220px"><label class="f" for="ogTitle">Title</label><input type="text" id="ogTitle" value="Snowflake cost, explained in credits"></div><div style="flex:1;min-width:200px"><label class="f" for="ogSub">Subtitle</label><input type="text" id="ogSub" value="What a credit buys on each edition — and where the waste hides."></div></div>'
 +'<div class="sf-row"><div style="flex:1;min-width:180px"><label class="f" for="ogSite">Site / brand line</label><input type="text" id="ogSite" value="dataengineerhub.blog"></div><div><label class="f" for="ogTheme">Theme</label><select id="ogTheme"><option value="cream">Cream</option><option value="dark">Dark</option><option value="teal">Teal</option><option value="pink">Pink</option></select></div></div>'
 +'<div class="actions"><button type="button" class="act" id="ogRender">Render 1200×630 PNG</button></div>'
 +'<div class="wbox"><canvas id="ogCanvas" width="1200" height="630"></canvas></div>'},
{id:"placeholder-image",cat:"Developer",name:"Placeholder Image Generator",desc:"Generate a placeholder PNG at any size with your own colours and label — for wireframes, layout tests and 'image goes here' slots, without hotlinking a placeholder service.",
 noInput:true,widget:"phimg",
 extras:'<div class="sf-row"><div><label class="f" for="phW">Width</label><input type="number" id="phW" value="800" min="16" max="4000"></div><div><label class="f" for="phH">Height</label><input type="number" id="phH" value="450" min="16" max="4000"></div><div><label class="f" for="phBg">Background</label><input type="color" id="phBg" value="#fdebd5"></div><div><label class="f" for="phFg">Text colour</label><input type="color" id="phFg" value="#26190e"></div><div style="flex:1;min-width:160px"><label class="f" for="phText">Label (blank = dimensions)</label><input type="text" id="phText" placeholder="800 × 450"></div></div>'
 +'<div class="actions"><button type="button" class="act" id="phRender">Render PNG</button></div>'
 +'<div class="wbox"><canvas id="phCanvas" width="800" height="450"></canvas></div>'},
{id:"websocket-tester",cat:"Developer",name:"WebSocket Tester",desc:"Connect to a WebSocket server from this tab, send messages and read the replies live. Honest limits: the browser cannot set custom headers on the handshake, the server must accept connections from this page's origin, and it must be reachable over wss:// — if a server refuses, the log says so plainly.",
 noInput:true,widget:"wstest",
 extras:'<div class="sf-row"><div style="flex:1;min-width:240px"><label class="f" for="wsUrl">Server URL</label><input type="text" id="wsUrl" placeholder="wss://your-server.example/socket"></div></div>'
 +'<div class="actions"><button type="button" class="act" id="wsConnect">Connect</button><button type="button" class="act2" id="wsClose">Disconnect</button></div>'
 +'<div class="sf-row"><div style="flex:1;min-width:220px"><label class="f" for="wsMsg">Message</label><input type="text" id="wsMsg" value="{\"type\":\"ping\"}"></div></div>'
 +'<div class="actions"><button type="button" class="act2" id="wsSend">Send message</button><button type="button" class="act2" id="wsClear">Clear log</button></div>'
 +'<div class="ws-log" id="wsLog">Not connected. Enter a wss:// URL and tap Connect.</div>'},
{id:"file-hash",cat:"Developer",name:"File Hash / Checksum",desc:"Drop any file and get its MD5, SHA-1, SHA-256, SHA-384, SHA-512 and CRC-32 checksums — verify downloads and compare files without uploading them anywhere. The file is read and hashed on this device only.",
 special:"file",fileAccept:"",sample:""},
{id:"sprite-sheet",cat:"Developer",name:"Image Sprite Sheet Generator",desc:"Combine several images into one sprite sheet PNG on a tidy grid, with the CSS background-position rules for each sprite written out — the classic web-performance trick, done locally.",
 special:"file",fileMultiple:true,fileAccept:"image/*",sample:"",
 fileOpts:'<div class="sf-row"><div><label class="f" for="ssCols">Columns</label><input type="number" id="ssCols" value="0" min="0" max="16"></div><div><label class="f" for="ssPad">Padding (px)</label><input type="number" id="ssPad" value="0" min="0" max="64"></div></div><p class="desc">Columns 0 = automatic (square-ish grid). Each image is centred in a cell sized to the largest image.</p>'},
{id:"app-icon-gen",cat:"Developer",name:"App Icon Generator",desc:"From one square image, the full app-icon set as a ZIP: iOS sizes (180 down to 40), Android sizes (512 down to 48) and a simple app manifest — generated locally, no upload, no watermark.",
 special:"file",fileAccept:"image/*",sample:""}
);
function initKbInspect(){
  var stage=$("kbStage");if(!stage)return;
  var hist=[];
  var locs=["standard","left","right","numpad"];
  function show(e,phase){
    var keyName=e.key===" "?"Space":e.key;
    $("kbBig").textContent=keyName;
    $("kbKey").textContent=e.key===" "?"' '(space)":e.key;
    $("kbCode").textContent=e.code||"—";
    $("kbKeyCode").textContent=(e.keyCode!=null?e.keyCode:"—");
    var mods=[];if(e.ctrlKey)mods.push("Ctrl");if(e.shiftKey)mods.push("Shift");if(e.altKey)mods.push("Alt");if(e.metaKey)mods.push("Meta");
    try{if(e.getModifierState&&e.getModifierState("CapsLock"))mods.push("CapsLock");}catch(err){}
    $("kbMods").textContent=mods.length?mods.join(" + "):"(none)";
    $("kbLoc").textContent=locs[e.location]||String(e.location||0);
    $("kbRepeat").textContent=e.repeat?"yes (held)":"no";
    if(phase==="down"){
      hist.unshift(keyName+"  ·  "+(e.code||""));
      hist=hist.slice(0,8);
      $("kbHist").innerHTML=hist.map(function(h){return esc(h);}).join("<br>");
    }
  }
  function onKey(e){
    if(e.key===" "||e.key.indexOf("Arrow")===0||e.key==="Tab")e.preventDefault();
    show(e,"down");
  }
  function onUp(e){show(e,"up");}
  stage.addEventListener("keydown",onKey);
  stage.addEventListener("keyup",onUp);
  stage.addEventListener("click",function(){stage.focus();});
  WIDGET.stops.push(function(){stage.removeEventListener("keydown",onKey);stage.removeEventListener("keyup",onUp);});
}
function initCssPlay(){
  var ta=$("cpCss"),prev=$("cpPrev");if(!ta||!prev)return;
  var styleEl=document.createElement("style");styleEl.id="cpStyleEl";
  prev.parentNode.insertBefore(styleEl,prev);
  function apply(){
    var css=ta.value||"";
    var scoped=css.replace(/([^{}]+)\{/g,function(m,sel){
      var s=sel.trim();
      if(!s||s.charAt(0)==="@"||s.indexOf("#cpPrev")===0)return m;
      return s.split(",").map(function(x){return "#cpPrev "+x.trim();}).join(", ")+" {";
    });
    styleEl.textContent=scoped;
  }
  ta.addEventListener("input",apply);
  apply();
  WIDGET.stops.push(function(){if(styleEl.parentNode)styleEl.parentNode.removeChild(styleEl);});
}
function initJsPlay(){
  var btn=$("jpRun"),frame=$("jpFrame"),ta=$("jpCode");
  if(!btn||!frame||!ta)return;
  function run(){
    var code=ta.value||"";
    var capture='<script>var _log=[];function _fmt(a){return a.map(function(x){try{return typeof x==="object"?JSON.stringify(x):String(x);}catch(e){return String(x);}}).join(" ");}["log","info","warn","error","table"].forEach(function(k){var orig=console[k];console[k]=function(){var line=(k==="log"?"":k.toUpperCase()+": ")+_fmt(Array.prototype.slice.call(arguments));_log.push(line);document.getElementById("out").textContent=_log.join("\\n");};});window.onerror=function(m,s,l){_log.push("ERROR: "+m+" (line "+l+")");document.getElementById("out").textContent=_log.join("\\n");};<\/script>';
    var user='<script>try{\n'+code.replace(/<\/script/gi,"<\\/script")+'\n}catch(e){console.error(e&&e.message?e.message:e);}<\/script>';
    var doc='<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;background:#1c1712;color:#f0e6d2}pre{margin:0;padding:12px 14px;white-space:pre-wrap}</style></head><body><pre id="out">Running…</pre>'+capture+user+'</body></html>';
    frame.srcdoc=doc;
  }
  btn.addEventListener("click",run);
  run();
}
function codeTokens(line){
  /* tiny heuristic colouriser: comments, strings, numbers, keywords */
  var kw=/\b(select|from|where|group|by|order|join|left|right|inner|outer|on|as|case|when|then|else|end|function|return|const|let|var|if|for|while|new|class|import|from|def|print|true|false|null|None|True|False)\b/gi;
  var escH=function(s){return s;};
  var parts=[];
  var re=/(\/\/[^\n]*|--[^\n]*|#[^\n]*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?\b)/g;
  var last=0,m;
  function pushKw(text){
    var l2=0,mm;
    kw.lastIndex=0;
    while((mm=kw.exec(text))){parts.push({t:"pl",v:text.slice(l2,mm.index)});parts.push({t:"kw",v:mm[0]});l2=mm.index+mm[0].length;}
    parts.push({t:"pl",v:text.slice(l2)});
  }
  while((m=re.exec(line))){
    if(m.index>last)pushKw(line.slice(last,m.index));
    if(m[1])parts.push({t:"cm",v:m[1]});
    else if(m[2])parts.push({t:"st",v:m[2]});
    else if(m[3])parts.push({t:"nm",v:m[3]});
    last=m.index+m[0].length;
  }
  if(last<line.length)pushKw(line.slice(last));
  return parts.filter(function(p){return p.v!=="";});
}
function initCodeImg(){
  var cv=$("ciCanvas");if(!cv)return;
  var themes={dark:{bg:"#1c1712",ink:"#f0e6d2",kw:"#c4b5fd",st:"#86efac",nm:"#fca5a5",cm:"#8d7f6a",ln:"#6b5d4a"},cream:{bg:"#fffdf7",ink:"#26190e",kw:"#7c3aed",st:"#15803d",nm:"#c2410c",cm:"#a08b6d",ln:"#b8a888"}};
  function render(){
    var code=($("ciCode")&&$("ciCode").value)||"";
    var th=themes[($("ciTheme")&&$("ciTheme").value)||"dark"]||themes.dark;
    var fs=parseInt(($("ciFont")&&$("ciFont").value)||"17",10)||17;
    var nums=$("ciNums")&&$("ciNums").checked;
    var lines=code.split("\n");
    var ctx=cv.getContext("2d");
    var font=fs+"px ui-monospace, Menlo, Consolas, monospace";
    ctx.font=font;
    var numW=nums?ctx.measureText(String(lines.length)).width+18:0;
    var maxW=0;lines.forEach(function(l){maxW=Math.max(maxW,ctx.measureText(l).width);});
    var pad=26,lh=Math.round(fs*1.5);
    cv.width=Math.ceil(pad*2+numW+maxW)+4;
    cv.height=pad*2+lines.length*lh;
    ctx.fillStyle=th.bg;ctx.fillRect(0,0,cv.width,cv.height);
    ctx.font=font;ctx.textBaseline="top";
    lines.forEach(function(l,i){
      var y=pad+i*lh;
      if(nums){ctx.fillStyle=th.ln;ctx.fillText(String(i+1),pad,y);}
      var x=pad+numW;
      codeTokens(l).forEach(function(p){
        ctx.fillStyle=p.t==="kw"?th.kw:(p.t==="st"?th.st:(p.t==="nm"?th.nm:(p.t==="cm"?th.cm:th.ink)));
        ctx.fillText(p.v,x,y);
        x+=ctx.measureText(p.v).width;
      });
    });
  }
  ["ciCode","ciTheme","ciFont","ciNums"].forEach(function(id){var e=$(id);if(e)e.addEventListener("input",render);});
  var rb=$("ciRender");
  if(rb)rb.addEventListener("click",function(){render();cv.toBlob(function(b){if(b)dlBlob(b,"code-snippet.png");},"image/png");});
  render();
}
function wrapTextCtx(ctx,text,x,y,maxW,lh){
  var words=text.split(/\s+/),line="",lines=0;
  words.forEach(function(w){
    var test=line?line+" "+w:w;
    if(ctx.measureText(test).width>maxW&&line){ctx.fillText(line,x,y+lines*lh);line=w;lines++;}
    else line=test;
  });
  if(line){ctx.fillText(line,x,y+lines*lh);lines++;}
  return lines*lh;
}
function initOgImg(){
  var cv=$("ogCanvas");if(!cv)return;
  var themes={cream:{bg:"#faf1e2",ink:"#26190e",sub:"#7d6c57",bar:"#f2517c",chip:"#0e7a5f"},dark:{bg:"#171310",ink:"#f5ecdd",sub:"#cdbca3",bar:"#f2517c",chip:"#3ecf8f"},teal:{bg:"#0e7a5f",ink:"#ffffff",sub:"#d7f0e6",bar:"#ffcf4d",chip:"#ffffff"},pink:{bg:"#f2517c",ink:"#ffffff",sub:"#ffe3ec",bar:"#26190e",chip:"#ffffff"}};
  function render(){
    var th=themes[($("ogTheme")&&$("ogTheme").value)||"cream"]||themes.cream;
    var ctx=cv.getContext("2d");
    ctx.fillStyle=th.bg;ctx.fillRect(0,0,1200,630);
    ctx.fillStyle=th.bar;ctx.fillRect(0,0,1200,18);ctx.fillRect(0,612,1200,18);
    ctx.fillStyle=th.ink;ctx.font="800 64px Georgia, 'Times New Roman', serif";ctx.textBaseline="top";
    var used=wrapTextCtx(ctx,($("ogTitle")&&$("ogTitle").value)||"Title",70,92,1060,78);
    ctx.fillStyle=th.sub;ctx.font="400 32px Georgia, 'Times New Roman', serif";
    wrapTextCtx(ctx,($("ogSub")&&$("ogSub").value)||"",70,110+used,1000,44);
    ctx.fillStyle=th.chip;ctx.font="700 30px ui-monospace, Menlo, monospace";
    ctx.fillText(($("ogSite")&&$("ogSite").value)||"",70,540);
  }
  ["ogTitle","ogSub","ogSite","ogTheme"].forEach(function(id){var e=$(id);if(e)e.addEventListener("input",render);});
  var rb=$("ogRender");
  if(rb)rb.addEventListener("click",function(){render();cv.toBlob(function(b){if(b)dlBlob(b,"og-image-1200x630.png");},"image/png");});
  render();
}
function initPhImg(){
  var cv=$("phCanvas");if(!cv)return;
  function render(){
    var w=Math.min(4000,Math.max(16,parseInt(($("phW")&&$("phW").value)||"800",10)||800));
    var h=Math.min(4000,Math.max(16,parseInt(($("phH")&&$("phH").value)||"450",10)||450));
    cv.width=w;cv.height=h;
    var ctx=cv.getContext("2d");
    ctx.fillStyle=($("phBg")&&$("phBg").value)||"#fdebd5";ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=($("phFg")&&$("phFg").value)||"#26190e";ctx.globalAlpha=0.35;ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(w,h);ctx.moveTo(w,0);ctx.lineTo(0,h);ctx.stroke();
    ctx.globalAlpha=1;
    var label=(($("phText")&&$("phText").value)||"").trim()||(w+" × "+h);
    var fs=Math.max(14,Math.min(64,Math.floor(Math.min(w,h)/8)));
    ctx.fillStyle=($("phFg")&&$("phFg").value)||"#26190e";
    ctx.font="700 "+fs+"px ui-monospace, Menlo, monospace";
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText(label,w/2,h/2);
  }
  ["phW","phH","phBg","phFg","phText"].forEach(function(id){var e=$(id);if(e)e.addEventListener("input",render);});
  var rb=$("phRender");
  if(rb)rb.addEventListener("click",function(){render();cv.toBlob(function(b){if(b)dlBlob(b,"placeholder-"+cv.width+"x"+cv.height+".png");},"image/png");});
  render();
}
function initWsTest(){
  var log=$("wsLog");if(!log)return;
  var sock=null;
  function line(txt){log.textContent+=(log.textContent?"\n":"")+txt;log.scrollTop=log.scrollHeight;}
  function connect(){
    var url=(($("wsUrl")&&$("wsUrl").value)||"").trim();
    if(!url){line("Enter a wss:// URL first.");return;}
    if(sock){try{sock.close();}catch(e){}sock=null;}
    line("Connecting to "+url+" …");
    try{sock=new WebSocket(url);}
    catch(e){line("Could not start the connection: "+(e.message||e));return;}
    sock.onopen=function(){line("✓ Connected. The server accepted the handshake from this page.");};
    sock.onmessage=function(ev){
      if(typeof ev.data==="string")line("← "+ev.data);
      else if(ev.data instanceof Blob)line("← (binary frame, "+ev.data.size+" bytes)");
      else line("← (frame received)");
    };
    sock.onerror=function(){line("✗ Connection error — the server may be down, may require wss://, or may reject connections from this origin.");};
    sock.onclose=function(ev){line("Closed (code "+ev.code+(ev.reason?": "+ev.reason:"")+").");sock=null;};
  }
  var c=$("wsConnect"),d=$("wsClose"),s=$("wsSend"),cl=$("wsClear");
  if(c)c.addEventListener("click",connect);
  if(d)d.addEventListener("click",function(){if(sock){sock.close();line("Disconnect requested.");}});
  if(s)s.addEventListener("click",function(){
    if(!sock||sock.readyState!==1){line("Not connected — connect first.");return;}
    var msg=($("wsMsg")&&$("wsMsg").value)||"";
    sock.send(msg);line("→ "+msg);
  });
  if(cl)cl.addEventListener("click",function(){log.textContent="Log cleared.";});
  WIDGET.stops.push(function(){if(sock){try{sock.close();}catch(e){}sock=null;}});
}
function runFileHash(f){
  fileMsg("Hashing locally…",true);
  f.arrayBuffer().then(function(buf){
    var bytes=new Uint8Array(buf);
    var jobs=[];
    function hexOf(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return x.toString(16).padStart(2,"0");}).join("");}
    if(crypto&&crypto.subtle){
      ["SHA-1","SHA-256","SHA-384","SHA-512"].forEach(function(alg){
        jobs.push(crypto.subtle.digest(alg,buf).then(function(d){return alg+":  "+hexOf(d);}).catch(function(){return alg+":  (unavailable in this browser)";}));
      });
    }
    return Promise.all(jobs).then(function(shaLines){
      var crcTable=runFileHash._t;
      if(!crcTable){crcTable=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);crcTable.push(c>>>0);}runFileHash._t=crcTable;}
      var crc=0xFFFFFFFF;
      for(var i=0;i<bytes.length;i++)crc=crcTable[(crc^bytes[i])&0xFF]^(crc>>>8);
      crc=((crc^0xFFFFFFFF)>>>0).toString(16).padStart(8,"0");
      var md5=(typeof SPX!=="undefined"&&SPX.md5Bytes)?SPX.md5Bytes(bytes):"(engine unavailable)";
      var lines=["File: "+f.name+"  ·  "+f.size.toLocaleString()+" bytes  ·  "+(f.type||"unknown type"),"","MD5:     "+md5].concat(shaLines).concat(["CRC-32:  "+crc,"","Compare these against the publisher's checksums — a single different character means a different file."]);
      $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.85rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(lines.join("\n"))+"</pre>";
      fileMsg("Done — hashed locally, nothing uploaded.",true);
    });
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runSpriteSheet(files){
  var list=Array.prototype.slice.call(files);
  if(!list.length){fileMsg(tStr("chooseFirst"),false);return;}
  fileMsg("Building sprite sheet locally…",true);
  var cols=parseInt(($("ssCols")&&$("ssCols").value)||"0",10)||0;
  var pad=parseInt(($("ssPad")&&$("ssPad").value)||"0",10)||0;
  var imgs=[],urls=[];
  var loads=list.map(function(f,i){
    return new Promise(function(res,rej){
      var url=URL.createObjectURL(f);urls.push(url);
      var im=new Image();
      im.onload=function(){imgs[i]=im;res();};
      im.onerror=function(){rej(new Error("Could not read '"+f.name+"' as an image."));};
      im.src=url;
    });
  });
  Promise.all(loads).then(function(){
    var cellW=0,cellH=0;
    imgs.forEach(function(im){cellW=Math.max(cellW,im.width);cellH=Math.max(cellH,im.height);});
    var n=imgs.length;
    var c=cols>0?cols:Math.ceil(Math.sqrt(n));
    var rows=Math.ceil(n/c);
    var cv=document.createElement("canvas");
    cv.width=c*cellW+(c+1)*pad;cv.height=rows*cellH+(rows+1)*pad;
    var ctx=cv.getContext("2d");
    var css=[];
    imgs.forEach(function(im,i){
      var col=i%c,row=Math.floor(i/c);
      var x=pad+col*(cellW+pad)+(cellW-im.width)/2;
      var y=pad+row*(cellH+pad)+(cellH-im.height)/2;
      ctx.drawImage(im,x,y);
      var bgx=-(pad+col*(cellW+pad)),bgy=-(pad+row*(cellH+pad));
      css.push(".sprite-"+(i+1)+" { width: "+cellW+"px; height: "+cellH+"px; background-position: "+bgx+"px "+bgy+"px; }  /* "+list[i].name+" */");
    });
    urls.forEach(function(u){URL.revokeObjectURL(u);});
    cv.toBlob(function(blob){
      if(!blob){fileMsg("The sprite sheet could not be rendered.",false);return;}
      dlBlob(blob,"sprite-sheet.png");
      var prev=URL.createObjectURL(blob);
      $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">'+n+' image(s) → one sheet, '+cv.width+'×'+cv.height+' px, cells '+cellW+'×'+cellH+'. sprite-sheet.png is staged on the green Download bar.</p><img src="'+prev+'" alt="Sprite sheet preview" style="max-width:100%;border:1px solid var(--line);border-radius:10px"><label class="f">CSS (with background-image: url(sprite-sheet.png))</label><textarea class="out" readonly style="min-height:130px">'+esc(css.join("\n"))+"</textarea>";
      fileMsg("Done — sprite sheet built locally.",true);
    },"image/png");
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runAppIcons(f){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP engine didn't load — reload the page.",false);return;}
  fileMsg("Generating icon set locally…",true);
  var url=URL.createObjectURL(f);
  var im=new Image();
  im.onload=function(){
    URL.revokeObjectURL(url);
    var zip=new JSZip();
    var sizes=[[180,"icon-180.png","iOS apple-touch-icon"],[167,"icon-167.png","iOS iPad"],[152,"icon-152.png","iOS iPad"],[120,"icon-120.png","iOS iPhone"],[87,"icon-87.png","iOS Spotlight"],[80,"icon-80.png","iOS Spotlight"],[58,"icon-58.png","iOS Settings"],[40,"icon-40.png","iOS Spotlight small"],[512,"icon-512.png","Android / PWA"],[192,"icon-192.png","Android / PWA"],[144,"icon-144.png","Android"],[96,"icon-96.png","Android"],[72,"icon-72.png","Android"],[48,"icon-48.png","Android"],[32,"favicon-32.png","Browser favicon"],[16,"favicon-16.png","Browser favicon"]];
    var side=Math.min(im.width,im.height);
    var jobs=sizes.map(function(sz){
      return new Promise(function(res){
        var cv=document.createElement("canvas");cv.width=sz[0];cv.height=sz[0];
        var ctx=cv.getContext("2d");
        ctx.drawImage(im,(im.width-side)/2,(im.height-side)/2,side,side,0,0,sz[0],sz[0]);
        cv.toBlob(function(b){
          if(b)b.arrayBuffer().then(function(ab){zip.file(sz[1],ab);res();});
          else res();
        },"image/png");
      });
    });
    Promise.all(jobs).then(function(){
      var manifest={name:"App",short_name:"App",icons:sizes.filter(function(s){return s[0]===192||s[0]===512;}).map(function(s){return {src:s[1],sizes:s[0]+"x"+s[0],type:"image/png"};}),display:"standalone"};
      zip.file("manifest.webmanifest",JSON.stringify(manifest,null,2));
      zip.file("README.txt","App icon set generated locally by Stackpile.\n\n"+sizes.map(function(s){return s[1]+" — "+s[2];}).join("\n")+"\n\nThe source image was centre-cropped to a square ("+side+"×"+side+" from "+im.width+"×"+im.height+").");
      return zip.generateAsync({type:"blob"});
    }).then(function(blob){
      dlBlob(blob,"app-icons.zip");
      $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">'+sizes.length+' icons + manifest.webmanifest + README — app-icons.zip is staged on the green Download bar below.</p>';
      fileMsg("Done — icon set generated locally.",true);
    }).catch(function(e){fileMsg(e.message||String(e),false);});
  };
  im.onerror=function(){URL.revokeObjectURL(url);fileMsg("That file could not be read as an image.",false);};
  im.src=url;
}
var SLUG2CAT={};
toolCats().forEach(function(c){SLUG2CAT[catSlug(c[0])]=c[0];});
/* First path segments that are never category slugs. Category slugs come
   from catSlug(CATORDER): data-formats, sql-databases, data-engineering,
   developer, ai-tools, agent-skills, medical-coding, pdf, images, media,
   files, text, security, design, business-finance, social-marketing, utilities. */
var RESERVED_ROUTE={tool:1,blog:1,categories:1,discovery:1,directory:1,search:1,settings:1,library:1,recent:1,favorites:1,favourites:1,page:1,assets:1};
function readRouteRaw(){
  var hash=location.hash||"";
  if(hash.indexOf("#/")===0&&hash!=="#/")return hash.slice(2);
  if(location.protocol==="file:")return "";
  var path=location.pathname||"/";
  path=path.replace(/\/index\.html$/i,"/");
  if(path.length>1&&path.charAt(path.length-1)==="/")path=path.slice(0,-1);
  var rel=(!path||path==="/")?"":path.replace(/^\//,"");
  var search=(location.search||"").replace(/^\?/,"");
  if(!search)return rel;
  return rel?rel+"?"+search:"?"+search;
}
function routeNeedsApply(){
  var raw=readRouteRaw();
  return !!(raw&&raw!=="/");
}
function locKey(){
  var path=location.pathname||"/";
  path=path.replace(/\/index\.html$/i,"/");
  if(path.length>1&&path.charAt(path.length-1)==="/")path=path.slice(0,-1);
  if(!path)path="/";
  return path+(location.search||"");
}
function currentRoute(){
  var cl=document.body.classList,q=typeof routeQuery==="function"?routeQuery():"";
  if(cl.contains("focus")&&activeTool)return "/tool/"+activeTool.id;
  if(cl.contains("catv")&&typeof CATVIEW!=="undefined"&&CATVIEW.cat)return "/"+catSlug(CATVIEW.cat)+q;
  if(cl.contains("blogv"))return "/blog";
  if(cl.contains("pagev")&&typeof CURPAGE!=="undefined"&&CURPAGE){
    if(CURPAGE.article)return "/blog/"+CURPAGE.article;
    if(CURPAGE.key)return "/page/"+CURPAGE.key;
    return "/blog";
  }
  if(cl.contains("discv"))return "/discovery";
  if(cl.contains("dirv"))return "/directory";
  if(cl.contains("catsv"))return "/categories";
  if(cl.contains("wb"))return "/search"+q;
  if(cl.contains("settings"))return "/settings";
  if(cl.contains("library"))return (typeof navLib!=="undefined"&&navLib==="fav")?"/favorites":"/recent";
  return "/"+q;
}
TOOLS.push(
{id:"img-crop",cat:"Images",name:"Image Cropper (Any Ratio)",desc:"Crop an image to any aspect ratio or a free region: pick a ratio (1:1, 4:5, 3:2, 16:9, 9:16) for a centred crop, or set the region yourself in percent of width and height. Drawn locally on a canvas; the original file is untouched.",
 special:"image",imgMode:"crop42",sample:"",
 extras:'<div class="row"><div><label class="f" for="icRatio">Aspect ratio (centred crop)</label><select id="icRatio"><option value="">Free region (use the fields below)</option><option value="1">1:1 — square</option><option value="0.8">4:5 — portrait</option><option value="1.5">3:2 — classic photo</option><option value="1.7778">16:9 — widescreen</option><option value="0.5625">9:16 — story / reel</option><option value="1.3333">4:3</option></select></div><div><label class="f" for="icW">Crop width (% of image, ratio mode)</label><input type="number" id="icW" value="90" min="5" max="100"></div></div><div class="row"><div><label class="f" for="icX">Region left (%)</label><input type="number" id="icX" value="10" min="0" max="99"></div><div><label class="f" for="icY">Region top (%)</label><input type="number" id="icY" value="10" min="0" max="99"></div><div><label class="f" for="icRW">Region width (%)</label><input type="number" id="icRW" value="80" min="1" max="100"></div><div><label class="f" for="icRH">Region height (%)</label><input type="number" id="icRH" value="80" min="1" max="100"></div></div>'},
{id:"img-stripmeta",cat:"Images",name:"Remove Image Metadata (EXIF Stripper)",desc:"Strip EXIF, GPS and camera metadata from a photo by re-encoding its pixels — the metadata blocks simply are not carried into the new file. Verify with the EXIF Viewer before and after. Re-encoding is the honest trade: a JPG re-saves at the quality you pick.",
 special:"image",imgMode:"stripmeta",sample:"",
 extras:'<label class="f" for="smFmt">Save as</label><select id="smFmt"><option value="image/jpeg">JPG (smallest, quality from the slider below)</option><option value="image/png">PNG (lossless, larger)</option></select>'},
{id:"img-effects",cat:"Images",name:"Image Effects Studio",desc:"Twenty-one one-click effects on a local canvas: film presets (Noir, Warm, Matte), Sepia, Duotone, Posterize, Threshold, Emboss, Edge Detection, Pencil Sketch, Halftone, Tint, Vignette, Film Grain, Blur, Gamma, Hue Shift and Solarize — with a strength slider so an effect can be a hint or a sledgehammer.",
 special:"image",imgMode:"fxstudio",sample:"",
 extras:'<div class="row"><div><label class="f" for="fxEffect">Effect</label><select id="fxEffect"><option value="noir">Preset — Noir (moody black &amp; white)</option><option value="warm">Preset — Warm (golden cast)</option><option value="matte">Preset — Matte (faded film)</option><option value="sepia">Sepia</option><option value="duotone">Duotone (two colours)</option><option value="posterize">Posterize</option><option value="threshold">Black &amp; White Threshold</option><option value="emboss">Emboss</option><option value="edges">Edge Detection (Sobel)</option><option value="sketch">Pencil Sketch</option><option value="halftone">Halftone Dots</option><option value="tint">Tint / Colorize</option><option value="vignette">Vignette</option><option value="grain">Film Grain</option><option value="blur">Blur</option><option value="gamma">Gamma Correction</option><option value="hue">Hue Shift</option><option value="solarize">Solarize</option></select></div><div><label class="f" for="fxAmt">Strength — <span id="fxAmtVal">80</span>%</label><input type="range" id="fxAmt" min="0" max="100" value="80"></div><div><label class="f" for="fxColor">Duotone shadow / tint colour</label><input type="color" id="fxColor" value="#26190e"></div><div><label class="f" for="fxColor2">Duotone highlight colour</label><input type="color" id="fxColor2" value="#ffe9c9"></div></div>'},
{id:"img-cbsim",cat:"Images",name:"Colour Blindness Simulator (Image)",desc:"See a photo, screenshot or chart as a reader with a colour-vision deficiency does: protanopia, deuteranopia, tritanopia, achromatopsia and the two common -anomaly forms, simulated with the standard Brettel / Machado-style matrices on a local canvas. For palette colours, the HEX simulator in Design does the same job per swatch.",
 special:"image",imgMode:"cbsim",sample:"",
 extras:'<label class="f" for="cbType">Simulate</label><select id="cbType"><option value="protanopia">Protanopia (no red)</option><option value="deuteranopia">Deuteranopia (no green)</option><option value="tritanopia">Tritanopia (no blue)</option><option value="achromatopsia">Achromatopsia (no colour)</option><option value="protanomaly">Protanomaly (weak red)</option><option value="deuteranomaly">Deuteranomaly (weak green)</option></select>'},
{id:"img-circle",cat:"Images",name:"Circle Crop",desc:"Centre-crop an image to a square, then cut it to a circle with a transparent surround — avatars and profile photos, exported as PNG so the corners stay transparent.",
 special:"image",imgMode:"circlecrop",sample:""},
{id:"img-border",cat:"Images",name:"Add Border & Frame",desc:"Put a photo in a frame: padding in a background colour, a solid border line, and an optional soft shadow — the clean bordered look for posts, listings and print. Drawn locally; exported as PNG.",
 special:"image",imgMode:"borderframe",sample:"",
 extras:'<div class="row"><div><label class="f" for="bfPad">Padding (% of width)</label><input type="number" id="bfPad" value="6" min="0" max="30"></div><div><label class="f" for="bfBorder">Border width (px)</label><input type="number" id="bfBorder" value="6" min="0" max="60"></div><div><label class="f" for="bfBg">Background colour</label><input type="color" id="bfBg" value="#ffffff"></div><div><label class="f" for="bfBorderColor">Border colour</label><input type="color" id="bfBorderColor" value="#26190e"></div></div><label class="check"><input type="checkbox" id="bfShadow" checked> Soft drop shadow under the photo</label>'},
{id:"img-caption",cat:"Images",name:"Add Caption Bar to Image",desc:"Add a clean caption bar above or below an image — the editorial strip used for listings, before/afters and social posts — with your text, bar colour and text colour. The photo itself is not drawn on; the bar is added canvas around it.",
 special:"image",imgMode:"captionbar",sample:"",
 extras:'<div class="row"><div><label class="f" for="capText">Caption text</label><input type="text" id="capText" value="Before — the original photo"></div><div><label class="f" for="capPos">Bar position</label><select id="capPos"><option value="bottom">Below the image</option><option value="top">Above the image</option></select></div><div><label class="f" for="capBg">Bar colour</label><input type="color" id="capBg" value="#26190e"></div><div><label class="f" for="capColor">Text colour</label><input type="color" id="capColor" value="#fff6e9"></div></div>'},
{id:"img-bgremove",cat:"Images",name:"Background Remover (Colour Key)",desc:"Make a plain background transparent by colour key: sample the corner colour automatically, or key out white, green-screen green or blue, with a tolerance slider for soft edges and spill control. This is chroma keying for logos, product shots on plain backdrops and signatures — for messy real-world photo backgrounds, the AI Background Removal tool in AI Tools is the right engine.",
 special:"image",imgMode:"bgremove",sample:"",
 extras:'<div class="row"><div><label class="f" for="bgKey">Key colour</label><select id="bgKey"><option value="auto">Auto — sample the corners</option><option value="white">White</option><option value="green">Green screen</option><option value="blue">Blue screen</option><option value="custom">Custom colour →</option></select></div><div><label class="f" for="bgColor">Custom colour</label><input type="color" id="bgColor" value="#ffffff"></div><div><label class="f" for="bgTol">Tolerance — <span id="bgTolVal">48</span></label><input type="range" id="bgTol" min="4" max="160" value="48"></div></div>'},
{id:"img-sigextract",cat:"Images",name:"Signature Extractor",desc:"Lift a handwritten signature off a photo of paper: everything brighter than the threshold becomes transparent, the ink stays as dark pixels on transparency — a clean signature PNG for documents. Photograph the signature flat, in good light, for the cleanest edge.",
 special:"image",imgMode:"sigextract",sample:"",
 extras:'<label class="f" for="sigThresh">Paper threshold — <span id="sigThreshVal">200</span> (raise it if paper texture leaks in, lower it if faint strokes drop out)</label><input type="range" id="sigThresh" min="80" max="250" value="200">'},
{id:"img-winframe",cat:"Images",name:"Window Frame Mockup (macOS · Windows)",desc:"Drop a screenshot into an operating-system window frame — macOS with its traffic-light buttons or Windows with its title bar and window controls — for docs, changelogs and store listings. Drawn locally; the Device Mockup Studio covers phones, tablets and laptops.",
 special:"image",imgMode:"winframe",sample:"",
 extras:'<div class="row"><div><label class="f" for="wfStyle">Frame style</label><select id="wfStyle"><option value="mac">macOS window</option><option value="win">Windows window</option></select></div><div><label class="f" for="wfTitle">Window title</label><input type="text" id="wfTitle" value="Quarterly report — dashboard"></div></div>'},
{id:"img-viewer",cat:"Images",name:"Image Viewer",desc:"Open an image and actually look at it: zoom in and out, reset to fit, and read its dimensions — a quiet viewer for checking a photo or screenshot before you share it. The image is shown from your device only.",
 special:"file",fileAccept:"image/*",sample:""},
{id:"img-dimensions",cat:"Images",name:"Image Dimensions & Details",desc:"Width, height, aspect ratio, megapixels, file size and format of an image — the numbers every upload form, ad spec and print brief asks for, read locally in a second.",
 special:"file",fileAccept:"image/*",sample:""},
{id:"img-compare",cat:"Images",name:"Image Compare (Difference View)",desc:"Compare two versions of an image: a side-by-side composite, a difference view that lights up what changed, and the share of pixels that differ. Pick the original first, then the edited version — same dimensions work best; the smaller is scaled up to match.",
 special:"file",fileMultiple:true,fileAccept:"image/*",sample:""},
{id:"img-combine",cat:"Images",name:"Image Combiner & Stitcher",desc:"Join images into one: side by side, stacked vertically (the long-screenshot stitch), or in a grid — with a gap and background colour of your choice. Product comparisons, before/afters and chat-screenshot stitches, drawn locally and exported as one PNG.",
 special:"file",fileMultiple:true,fileAccept:"image/*",
 fileOpts:'<div class="row"><div><label class="f" for="cbLayout">Layout</label><select id="cbLayout"><option value="side">Side by side</option><option value="stack">Stacked vertically (stitch)</option><option value="grid">Grid</option></select></div><div><label class="f" for="cbGap">Gap (px)</label><input type="number" id="cbGap" value="12" min="0" max="120"></div><div><label class="f" for="cbBg">Background</label><input type="color" id="cbBg" value="#ffffff"></div></div>',sample:""},
{id:"contact-sheet",cat:"Images",name:"Contact Sheet Maker",desc:"Lay out many images in one captioned grid — the photographer's contact sheet: each frame labelled with its file name, ready to review, print or send for picks. Built locally as one PNG.",
 special:"file",fileMultiple:true,fileAccept:"image/*",
 fileOpts:'<label class="f" for="csCols">Columns</label><select id="csCols"><option value="3">3</option><option value="4" selected>4</option><option value="5">5</option><option value="6">6</option></select>',sample:""},
{id:"batch-transform",cat:"Images",name:"Batch Rotate, Flip & Crop",desc:"Fix a whole folder of images in one pass: rotate every file, flip horizontally or vertically, and crop each to the same aspect ratio — then download them all as one ZIP. The batch companion to the single-image tools.",
 special:"file",fileMultiple:true,fileAccept:"image/*",
 fileOpts:'<div class="row"><div><label class="f" for="btRotate">Rotate</label><select id="btRotate"><option value="0">No rotation</option><option value="90">90° clockwise</option><option value="180">180°</option><option value="270">270° clockwise</option></select></div><div><label class="f" for="btFlip">Flip</label><select id="btFlip"><option value="">None</option><option value="h">Horizontal (mirror)</option><option value="v">Vertical</option></select></div><div><label class="f" for="btRatio">Crop to ratio</label><select id="btRatio"><option value="">Keep original</option><option value="1">1:1</option><option value="0.8">4:5</option><option value="1.5">3:2</option><option value="1.7778">16:9</option></select></div></div>',sample:""},
{id:"gif-maker",cat:"Images",name:"GIF Maker (Images → GIF)",desc:"Turn a sequence of images into an animated GIF: pick the frames in play order, set the width and frame delay, and the hub's own GIF encoder assembles it locally — no upload, no watermark.",
 special:"file",fileMultiple:true,fileAccept:"image/*",
 fileOpts:'<div class="row"><div><label class="f" for="gmWidth">Width (px)</label><input type="number" id="gmWidth" value="480" min="40" max="1600"></div><div><label class="f" for="gmDelay">Frame delay</label><select id="gmDelay"><option value="10">100 ms — snappy</option><option value="20" selected>200 ms</option><option value="30">300 ms</option><option value="50">500 ms — slideshow</option><option value="100">1 s — slideshow</option></select></div></div>',sample:""},
{id:"wallpaper-gen",cat:"Images",name:"Wallpaper & Background Generator",desc:"Generate a background image at any size: mesh gradients, linear gradients, noise grain, dots, grids, stripes, waves and checks in your two colours — for slides, posts, stream overlays and phone wallpapers. Drawn on a local canvas and downloaded as PNG.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="wpSize">Size</label><select id="wpSize"><option value="1920x1080">1920 × 1080 — desktop / slide</option><option value="1080x1920">1080 × 1920 — phone</option><option value="2560x1440">2560 × 1440 — QHD desktop</option><option value="1200x630">1200 × 630 — link preview</option><option value="1080x1080">1080 × 1080 — square post</option></select></div><div><label class="f" for="wpStyle">Style</label><select id="wpStyle"><option value="mesh">Mesh gradient</option><option value="linear">Linear gradient</option><option value="noise">Noise texture</option><option value="dots">Dots pattern</option><option value="grid">Grid pattern</option><option value="stripes">Stripes</option><option value="waves">Waves</option><option value="checks">Checks</option></select></div><div><label class="f" for="wpC1">Colour 1</label><input type="color" id="wpC1" value="#f2517c"></div><div><label class="f" for="wpC2">Colour 2</label><input type="color" id="wpC2" value="#ffd9a0"></div></div><canvas id="wpCanvas" width="480" height="270" style="width:100%;border-radius:12px;border:2px solid var(--ink)"></canvas>',
 run:function(){
   var size=(($("wpSize")&&$("wpSize").value)||"1920x1080").split("x").map(Number),W=size[0],H=size[1];
   var style=($("wpStyle")&&$("wpStyle").value)||"mesh";
   var c1=($("wpC1")&&$("wpC1").value)||"#f2517c",c2=($("wpC2")&&$("wpC2").value)||"#ffd9a0";
   var cv=document.createElement("canvas");cv.width=W;cv.height=H;var ctx=cv.getContext("2d");
   function hx(c){var n=parseInt(c.slice(1),16);return [n>>16&255,n>>8&255,n&255];}
   function mix(a,b,t){var A=hx(a),B=hx(b);return "rgb("+Math.round(A[0]+(B[0]-A[0])*t)+","+Math.round(A[1]+(B[1]-A[1])*t)+","+Math.round(A[2]+(B[2]-A[2])*t)+")";}
   if(style==="linear"||style==="mesh"){
     ctx.fillStyle=mix(c1,c2,0.5);ctx.fillRect(0,0,W,H);
     if(style==="linear"){var g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,c1);g.addColorStop(1,c2);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
     else{
       var blobs=[[0.2,0.25,0.55,c1],[0.8,0.2,0.5,c2],[0.65,0.85,0.55,mix(c1,c2,0.25)],[0.25,0.8,0.45,mix(c1,c2,0.75)],[0.5,0.5,0.4,c2]];
       blobs.forEach(function(b){var rg=ctx.createRadialGradient(b[0]*W,b[1]*H,0,b[0]*W,b[1]*H,b[2]*Math.max(W,H));var col=hx(b[3]);rg.addColorStop(0,"rgba("+col[0]+","+col[1]+","+col[2]+",0.85)");rg.addColorStop(1,"rgba("+col[0]+","+col[1]+","+col[2]+",0)");ctx.fillStyle=rg;ctx.fillRect(0,0,W,H);});
     }
   }else if(style==="noise"){
     ctx.fillStyle=mix(c1,c2,0.5);ctx.fillRect(0,0,W,H);
     var id=ctx.getImageData(0,0,W,H),d=id.data;
     for(var i=0;i<d.length;i+=4){var n=(Math.random()-0.5)*46;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}
     ctx.putImageData(id,0,0);
   }else{
     ctx.fillStyle=c2;ctx.fillRect(0,0,W,H);ctx.fillStyle=c1;
     var step=Math.max(18,Math.round(W/36));
     if(style==="dots"){var r=step*0.16;for(var y=step/2;y<H;y+=step)for(var x=step/2;x<W;x+=step){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}}
     else if(style==="grid"){ctx.fillRect(0,0,W,2);for(var gx=0;gx<W;gx+=step)ctx.fillRect(gx,0,2,H);for(var gy=0;gy<H;gy+=step)ctx.fillRect(0,gy,W,2);}
     else if(style==="stripes"){for(var sx=-H;sx<W;sx+=step*2){ctx.beginPath();ctx.moveTo(sx,0);ctx.lineTo(sx+H,H);ctx.lineTo(sx+H+step,H);ctx.lineTo(sx+step,0);ctx.fill();}}
     else if(style==="waves"){ctx.lineWidth=step*0.32;ctx.strokeStyle=c1;for(var wy=-step;wy<H+step;wy+=step){ctx.beginPath();for(var wx=0;wx<=W;wx+=8){var yy=wy+Math.sin(wx/W*Math.PI*4+wy)*step*0.3;if(wx===0)ctx.moveTo(wx,yy);else ctx.lineTo(wx,yy);}ctx.stroke();}}
     else if(style==="checks"){for(var cy=0;cy<H;cy+=step)for(var cx=0;cx<W;cx+=step){if(((cx+cy)/step)%2===0)ctx.fillRect(cx,cy,step,step);}}
   }
   var prev=$("wpCanvas");
   if(prev){prev.width=480;prev.height=Math.round(480*H/W);var pctx=prev.getContext("2d");pctx.drawImage(cv,0,0,prev.width,prev.height);}
   var self=this;
   cv.toBlob(function(b){if(b)dlBlob(b,"background-"+style+"-"+W+"x"+H+".png");},"image/png");
   return "Background generated: "+style+" · "+W+" × "+H+" · colours "+c1+" → "+c2+". The full-size PNG is staged on the green Download bar below; the canvas above is the preview.";
 }},
{id:"audio-inspect",cat:"Media",name:"Audio Inspector",desc:"Format, duration, sample rate, channels, peak and RMS level and approximate bitrate of an audio file — decoded locally with WebAudio, so the numbers describe the actual samples, not the file extension.",
 special:"audiotool",audioMode:"inspect",fileAccept:"audio/*",sample:""},
{id:"audio-waveform",cat:"Media",name:"Waveform Viewer",desc:"Render an audio file's waveform as a PNG — the shape of the sound, channel 1, drawn locally from the decoded samples. For frequency-over-time, the Spectrogram Viewer is its sibling.",
 special:"audiotool",audioMode:"waveform",fileAccept:"audio/*",sample:""},
{id:"audio-tempo-change",cat:"Media",name:"Change Tempo (Keep Pitch)",desc:"Make audio faster or slower WITHOUT the chipmunk effect: an overlap-add time-stretch (the same engine as the Pitch Shifter, run the other way) changes duration while pitch stays put. Exported as WAV, processed locally.",
 special:"audiotool",audioMode:"tempo",fileAccept:"audio/*",
 fileOpts:'<label class="f" for="atRate">Tempo</label><select id="atRate"><option value="0.5">0.5× — half speed</option><option value="0.75">0.75×</option><option value="1.25" selected>1.25×</option><option value="1.5">1.5×</option><option value="2">2× — double speed</option></select>',sample:""},
{id:"audio-silence",cat:"Media",name:"Remove Silence",desc:"Cut the dead air out of a recording: silences below a threshold that last longer than a minimum are removed, keeping a little padding at each cut so words are not clipped. Lectures, podcasts and voice notes, tightened locally and exported as WAV.",
 special:"audiotool",audioMode:"silence",fileAccept:"audio/*",
 fileOpts:'<div class="row"><div><label class="f" for="asThresh">Silence threshold</label><select id="asThresh"><option value="-35">-35 dB — roomy (catches quiet rooms)</option><option value="-45" selected>-45 dB — typical speech</option><option value="-55">-55 dB — strict (only true gaps)</option></select></div><div><label class="f" for="asMinSil">Minimum silence (seconds)</label><input type="number" id="asMinSil" value="0.6" min="0.1" step="0.1"></div><div><label class="f" for="asPad">Padding kept at cuts (seconds)</label><input type="number" id="asPad" value="0.1" min="0" step="0.05"></div></div>',sample:""},
{id:"audio-channels",cat:"Media",name:"Stereo ↔ Mono Converter",desc:"Channel surgery on an audio file: mix stereo down to mono, duplicate mono to stereo, swap left and right, or keep only one channel. Exported as WAV, processed locally.",
 special:"audiotool",audioMode:"channels",fileAccept:"audio/*",
 fileOpts:'<label class="f" for="acOp">Operation</label><select id="acOp"><option value="mono">Stereo → mono (average L+R)</option><option value="stereo">Mono → stereo (duplicate)</option><option value="swap">Swap left ↔ right</option><option value="left">Left channel only</option><option value="right">Right channel only</option></select>',sample:""},
{id:"audio-towav",cat:"Media",name:"Audio to WAV Converter",desc:"Convert MP3, M4A, Ogg, FLAC — anything this browser can decode — to a WAV file, optionally resampled to 48 kHz, 44.1 kHz, 22.05 kHz or 16 kHz (the speech rate). WAV is uncompressed PCM: bigger files, zero further quality loss.",
 special:"audiotool",audioMode:"towav",fileAccept:"audio/*,video/*",
 fileOpts:'<label class="f" for="awRate">Sample rate</label><select id="awRate"><option value="0">Keep the source rate</option><option value="48000">48,000 Hz — video standard</option><option value="44100">44,100 Hz — CD</option><option value="22050">22,050 Hz</option><option value="16000">16,000 Hz — speech / ML</option></select>',sample:""},
{id:"video-metadata",cat:"Media",name:"Video Metadata & Preview Frame",desc:"Duration, resolution, aspect ratio and file size of a video, plus a preview frame from its first second — the quick facts before you trim, convert or share, read locally without uploading the file.",
 special:"videotool",videoMode:"vmeta",fileAccept:"video/*",sample:""},
{id:"video-thumbs",cat:"Media",name:"Video Thumbnails Grid",desc:"A grid of evenly spaced thumbnails from across a video — the storyboard view for picking a moment, checking a render or making a preview sheet. Captured locally and exported as one PNG.",
 special:"videotool",videoMode:"thumbs",fileAccept:"video/*",
 fileOpts:'<label class="f" for="vtCount">Thumbnails</label><select id="vtCount"><option value="6">6</option><option value="9" selected>9</option><option value="12">12</option><option value="16">16</option></select>',sample:""},
{id:"video-crop",cat:"Media",name:"Crop Video",desc:"Crop a video to 1:1, 9:16, 4:5 or 16:9 (centred) and re-encode it in real time — the clip plays once while it is captured, exactly like the hub's other video tools. Output is WebM or MP4, whichever this browser can encode.",
 special:"videotool",videoMode:"crop",fileAccept:"video/*",
 fileOpts:'<label class="f" for="vcrRatio">Crop to</label><select id="vcrRatio"><option value="1">1:1 — square</option><option value="0.5625">9:16 — reels / shorts</option><option value="0.8">4:5 — feed portrait</option><option value="1.7778">16:9 — widescreen</option></select>',sample:""},
{id:"video-rotate",cat:"Media",name:"Rotate / Flip Video",desc:"Turn a sideways video upright (90°, 180°, 270°) or mirror it, re-encoded in real time while it plays once. Output is WebM or MP4, whichever this browser can encode.",
 special:"videotool",videoMode:"vrotate",fileAccept:"video/*",
 fileOpts:'<label class="f" for="vrOp">Transform</label><select id="vrOp"><option value="r90">Rotate 90° clockwise</option><option value="r180">Rotate 180°</option><option value="r270">Rotate 270° clockwise</option><option value="fliph">Flip horizontal (mirror)</option><option value="flipv">Flip vertical</option></select>',sample:""},
{id:"video-speed",cat:"Media",name:"Change Video Speed",desc:"Speed a video up or slow it down, re-encoded in real time. Where the browser supports it the audio keeps its pitch (the preservesPitch setting); otherwise the soundtrack shifts with the picture, like tape.",
 special:"videotool",videoMode:"vspeed",fileAccept:"video/*",
 fileOpts:'<label class="f" for="vsRate">Speed</label><select id="vsRate"><option value="0.5">0.5× — slow motion</option><option value="0.75">0.75×</option><option value="1.5">1.5×</option><option value="2">2× — timelapse feel</option></select>',sample:""},
{id:"video-mute",cat:"Media",name:"Remove Audio from Video",desc:"A silent copy of your video: the picture is re-encoded in real time with no audio track at all — not muted, removed. For screen recordings, B-roll and clips headed for a caption-only post.",
 special:"videotool",videoMode:"mute",fileAccept:"video/*",sample:""},
{id:"video-extract-audio",cat:"Media",name:"Extract Audio from Video",desc:"Save a video's soundtrack on its own: the audio track is captured while the clip plays once and saved as a WebM audio file. For WAV or MP3-shaped needs, run the result through the Audio to WAV Converter afterwards.",
 special:"videotool",videoMode:"extractaudio",fileAccept:"video/*",sample:""},
{id:"webcam-photo",cat:"Media",name:"Webcam Photo",desc:"Take a photo with your camera, with an optional 3- or 5-second countdown — the frame is captured on this device and downloaded as a PNG; nothing is streamed or uploaded anywhere. The browser will ask for camera permission.",
 sample:"",noInput:true,widget:"webcam",
 extras:'<video id="wCamVideo" playsinline muted style="width:100%;border-radius:14px;border:2px solid var(--ink);background:#171310" hidden></video><div class="w-row"><button type="button" class="act2" id="wCamOpen">Open camera</button><label class="f" for="wCamDelay" style="margin:0">Countdown</label><select id="wCamDelay"><option value="0">None</option><option value="3">3 s</option><option value="5">5 s</option></select><button type="button" class="act" id="wCamSnap" disabled>Take photo</button></div><p class="mono" id="wCamMsg" style="font-size:.88rem">Camera is off. Open it when you are ready — the photo never leaves this device.</p><div id="wCamShot"></div>',
 run:function(){return "The webcam studio is above: open the camera, optionally pick a countdown, and take the photo — it downloads as a PNG from this device only.";}},
{id:"webcam-recorder",cat:"Media",name:"Webcam Recorder",desc:"Record video from your camera and microphone and save it as a WebM clip — talking-head takes, quick demos and video notes, recorded entirely on this device. The browser will ask for camera and microphone permission.",
 sample:"",noInput:true,widget:"webcam",
 extras:'<video id="wCamVideo" playsinline muted style="width:100%;border-radius:14px;border:2px solid var(--ink);background:#171310" hidden></video><div class="w-row"><button type="button" class="act2" id="wCamOpen">Open camera</button><button type="button" class="act" id="wRecStart" disabled>Start recording</button><button type="button" class="act2" id="wRecStop" disabled>Stop &amp; save</button></div><p class="mono" id="wCamMsg" style="font-size:.88rem">Camera is off. Open it when you are ready — the recording never leaves this device.</p>',
 run:function(){return "The webcam recorder is above: open the camera, record, and stop to save the WebM clip — all on this device.";}},
{id:"freq-sweep",cat:"Media",name:"Frequency Sweep Generator",desc:"A tone that glides from a low frequency to a high one — for testing speakers and headphones, finding room rattles, and checking what your ears still catch. Rendered locally to a WAV file.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="fsStart">Start (Hz)</label><input type="number" id="fsStart" value="20" min="10" max="20000"></div><div><label class="f" for="fsEnd">End (Hz)</label><input type="number" id="fsEnd" value="16000" min="20" max="22050"></div><div><label class="f" for="fsSecs">Duration (seconds)</label><input type="number" id="fsSecs" value="10" min="1" max="60"></div><div><label class="f" for="fsType">Waveform</label><select id="fsType"><option value="sine">Sine (clean test tone)</option><option value="triangle">Triangle</option></select></div></div>',
 run:function(){
   var f0=parseFloat(($("fsStart")&&$("fsStart").value)||"20")||20,f1=parseFloat(($("fsEnd")&&$("fsEnd").value)||"16000")||16000;
   var secs=Math.max(1,Math.min(60,parseFloat(($("fsSecs")&&$("fsSecs").value)||"10")||10));
   var type=($("fsType")&&$("fsType").value)||"sine";
   var sr=44100,off=new OfflineAudioContext(1,Math.floor(secs*sr),sr),osc=off.createOscillator(),g=off.createGain();
   osc.type=type;osc.frequency.setValueAtTime(Math.max(10,f0),0);osc.frequency.exponentialRampToValueAtTime(Math.max(20,f1),secs);
   g.gain.setValueAtTime(0.0001,0);g.gain.exponentialRampToValueAtTime(0.5,0.3);g.gain.setValueAtTime(0.5,Math.max(0.3,secs-0.4));g.gain.exponentialRampToValueAtTime(0.0001,secs);
   osc.connect(g);g.connect(off.destination);osc.start();
   off.startRendering().then(function(r){dlBlob(wavBlobFromBuffer(r),"frequency-sweep.wav");});
   return "Rendering a "+secs+" s "+type+" sweep from "+f0+" Hz to "+f1+" Hz (logarithmic glide, short fades at both ends to avoid clicks). The WAV lands on the green Download bar when rendering finishes — play it quietly first: sweeps get loud in the midrange.";
 }},
{id:"dtmf-audio",cat:"Media",name:"DTMF Tone Generator (Audio)",desc:"Hear the actual dual tones behind a phone number: type digits (0-9, *, #, A-D) and get a WAV of the keypad tones, 120 ms per digit with short gaps — the audible sibling of the DTMF Tone Chart.",
 sample:"1800555",
 run:function(inp){
   var rows={"1":[697,1209],"2":[697,1336],"3":[697,1477],"A":[697,1633],"4":[770,1209],"5":[770,1336],"6":[770,1477],"B":[770,1633],"7":[852,1209],"8":[852,1336],"9":[852,1477],"C":[852,1633],"*":[941,1209],"0":[941,1336],"#":[941,1477],"D":[941,1633]};
   var chars=inp.trim().toUpperCase().split("").filter(function(c){return c.trim();});
   if(!chars.length||chars.some(function(c){return !rows[c];}))throw new Error("Type keypad characters only: 0-9, *, #, A-D.");
   if(chars.length>64)throw new Error("Keep it to 64 digits or fewer.");
   var sr=44100,tone=0.12,gap=0.05,total=chars.length*(tone+gap);
   var off=new OfflineAudioContext(1,Math.ceil(total*sr),sr);
   chars.forEach(function(c,i){
     var t=i*(tone+gap),pair=rows[c];
     pair.forEach(function(fr){
       var o=off.createOscillator(),g=off.createGain();
       o.type="sine";o.frequency.value=fr;
       g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.22,t+0.012);g.gain.setValueAtTime(0.22,t+tone-0.012);g.gain.exponentialRampToValueAtTime(0.0001,t+tone);
       o.connect(g);g.connect(off.destination);o.start(t);o.stop(t+tone+0.02);
     });
   });
   off.startRendering().then(function(r){dlBlob(wavBlobFromBuffer(r),"dtmf-tones.wav");});
   return "Rendering "+chars.length+" DTMF digit(s) — "+chars.join(" ")+" — as a WAV ("+total.toFixed(1)+" s). It lands on the green Download bar when rendering finishes.";
 }}
);
TOOLS.push(
{id:"pdf-pagesizes",cat:"PDF",name:"PDF Page Size & Orientation",desc:"Every page's exact size — points, inches and millimetres — plus orientation, rotation and the nearest standard paper name (A4, Letter, A3…). The preflight answer to 'what size is this PDF, really?', read locally.",
 special:"pdf",pdfMode:"pagesizes",fileAccept:"application/pdf",sample:""},
{id:"pdf-size-analyzer",cat:"PDF",name:"PDF Size Analyzer",desc:"See what makes a PDF large: the bytes split between embedded images, font programs, page content streams and everything else — so you know whether compressing, downscaling images or subsetting fonts is the fix. Read locally from the file's own object streams.",
 special:"pdf",pdfMode:"sizeanalyze",fileAccept:"application/pdf",sample:""},
{id:"pdf-font-inspector",cat:"PDF",name:"PDF Font Inspector",desc:"Which fonts a PDF actually uses, and on which pages — read from the renderer's own font table, including subset prefixes and substituted fallbacks. Pair with the PDF Inspector for the structural view.",
 special:"pdf",pdfMode:"fontinspect",fileAccept:"application/pdf",sample:""},
{id:"pdf-colorspace",cat:"PDF",name:"PDF Colour Space Inspector",desc:"The colour spaces of a PDF's embedded images (DeviceRGB, DeviceCMYK, ICC-based…) and its annotation types — the print-intent check before a file goes to a press or a picky client portal.",
 special:"pdf",pdfMode:"colorspace",fileAccept:"application/pdf",sample:""},
{id:"pdf-screenshot",cat:"PDF",name:"PDF Page Screenshot (Region Capture)",desc:"Capture a region of one PDF page as a crisp PNG: pick the page and the region in percent of the page — a chart out of a report, a table out of a statement — rendered locally at 2× for sharpness.",
 special:"pdf",pdfMode:"screenshot",fileAccept:"application/pdf",
 fileOpts:'<div class="row"><div><label class="f" for="fpText">Page number</label><input type="number" id="fpText" value="1" min="1"></div><div><label class="f" for="fpRx">Region left (%)</label><input type="number" id="fpRx" value="0" min="0" max="99"></div><div><label class="f" for="fpRy">Region top (%)</label><input type="number" id="fpRy" value="0" min="0" max="99"></div><div><label class="f" for="fpRw">Region width (%)</label><input type="number" id="fpRw" value="100" min="1" max="100"></div><div><label class="f" for="fpRh">Region height (%)</label><input type="number" id="fpRh" value="50" min="1" max="100"></div></div>',sample:""},
{id:"pptx-pdf",cat:"PDF",name:"PowerPoint (PPTX) → PDF",desc:"Convert a PowerPoint deck to a PDF, one slide per page with the slide's text laid out — titles large, bullets beneath. Honest scope: this is a text-faithful conversion; slide designs, images and animations do not carry over (a layout-perfect render needs the full Office engine).",
 special:"file",fileAccept:".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation",sample:""},
{id:"csv-charts",cat:"Data & Formats",name:"CSV Charts",desc:"Chart a CSV in one paste: first column is the labels, the numeric columns become the series — bar, line or pie (pie uses the first numeric column). Rendered as a crisp SVG above the output; the numbers stay yours and local.",
 sample:"month,signups,upgrades\nJan,120,30\nFeb,180,44\nMar,240,61\nApr,310,80",
 extras:'<div class="row"><div><label class="f" for="ccType">Chart type</label><select id="ccType"><option value="bar">Bar</option><option value="line">Line</option><option value="pie">Pie (first numeric column)</option></select></div></div><div id="ccPrev" class="md-preview" style="min-height:120px"><p style="margin:0;color:var(--ink-2)">The chart appears here when you run the tool.</p></div>',
 run:function(inp){
   var rows=parseCsvText(inp);
   if(rows.length<3)throw new Error("Paste a CSV with a header row and at least two data rows.");
   var head=rows[0],data=rows.slice(1).filter(function(r){return r.join("").trim();});
   var type=($("ccType")&&$("ccType").value)||"bar";
   var numCols=[];for(var c=1;c<head.length;c++){if(data.every(function(r){return !isNaN(parseFloat(r[c]));}))numCols.push(c);}
   if(!numCols.length)throw new Error("No fully numeric column found after the first (labels) column.");
   var labels=data.map(function(r){return r[0];});
   var series=numCols.map(function(c){return {name:head[c],vals:data.map(function(r){return parseFloat(r[c]);})};});
   var colors=["#f2517c","#0e7a5f","#f5a623","#3a7bd5","#8e44ad","#d35400"];
   var W=720,H=360,padL=56,padB=34,padT=18,padR=14,cw=W-padL-padR,ch=H-padT-padB;
   var maxV=0;series.forEach(function(s){s.vals.forEach(function(v){if(v>maxV)maxV=v;});});
   if(maxV<=0)maxV=1;
   var svg='<svg viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto" role="img" aria-label="CSV chart">';
   svg+='<rect x="0" y="0" width="'+W+'" height="'+H+'" fill="var(--panel)"/>';
   for(var gI=0;gI<=4;gI++){var gy=padT+ch-(ch*gI/4);svg+='<line x1="'+padL+'" y1="'+gy+'" x2="'+(W-padR)+'" y2="'+gy+'" stroke="var(--line)" stroke-width="1"/><text x="'+(padL-6)+'" y="'+(gy+4)+'" font-size="11" text-anchor="end" fill="var(--ink-2)">'+(maxV*gI/4).toLocaleString(undefined,{maximumFractionDigits:1})+'</text>';}
   if(type==="pie"){
     var vals=series[0].vals,tot=vals.reduce(function(a,b){return a+b;},0)||1,ang=-Math.PI/2,cx=W/2,cy=H/2,rr=Math.min(W,H)/2-30;
     vals.forEach(function(v,i){var sweep=v/tot*Math.PI*2,x1=cx+rr*Math.cos(ang),y1=cy+rr*Math.sin(ang);ang+=sweep;var x2=cx+rr*Math.cos(ang),y2=cy+rr*Math.sin(ang);var large=sweep>Math.PI?1:0;svg+='<path d="M'+cx+','+cy+' L'+x1.toFixed(1)+','+y1.toFixed(1)+' A'+rr+','+rr+' 0 '+large+' 1 '+x2.toFixed(1)+','+y2.toFixed(1)+' Z" fill="'+colors[i%colors.length]+'" stroke="var(--panel)" stroke-width="2"><title>'+esc(labels[i])+": "+v+" ("+(v/tot*100).toFixed(1)+"%)</title></path>";});
     labels.forEach(function(l,i){svg+='<rect x="'+(W-170)+'" y="'+(30+i*20)+'" width="11" height="11" fill="'+colors[i%colors.length]+'"/><text x="'+(W-154)+'" y="'+(40+i*20)+'" font-size="12" fill="var(--ink)">'+esc(l)+" — "+series[0].vals[i]+"</text>";});
   }else if(type==="line"){
     series.forEach(function(s,si){
       var pts=s.vals.map(function(v,i){var x=padL+cw*(labels.length===1?0.5:i/(labels.length-1)),y=padT+ch-(v/maxV*ch);return x.toFixed(1)+","+y.toFixed(1);}).join(" ");
       svg+='<polyline points="'+pts+'" fill="none" stroke="'+colors[si%colors.length]+'" stroke-width="2.5"/>';
       s.vals.forEach(function(v,i){var x=padL+cw*(labels.length===1?0.5:i/(labels.length-1)),y=padT+ch-(v/maxV*ch);svg+='<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="'+colors[si%colors.length]+'"><title>'+esc(s.name)+" · "+esc(labels[i])+": "+v+"</title></circle>";});
     });
     labels.forEach(function(l,i){var x=padL+cw*(labels.length===1?0.5:i/(labels.length-1));svg+='<text x="'+x+'" y="'+(H-10)+'" font-size="11" text-anchor="middle" fill="var(--ink-2)">'+esc(l)+"</text>";});
   }else{
     var groupW=cw/labels.length,barW=Math.min(46,groupW/(series.length+0.6));
     labels.forEach(function(l,i){
       series.forEach(function(s,si){var v=s.vals[i],bh=v/maxV*ch,x=padL+groupW*i+groupW/2-barW*series.length/2+si*barW,y=padT+ch-bh;svg+='<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+(barW-2)+'" height="'+bh.toFixed(1)+'" fill="'+colors[si%colors.length]+'"><title>'+esc(s.name)+" · "+esc(l)+": "+v+"</title></rect>";});
       svg+='<text x="'+(padL+groupW*i+groupW/2)+'" y="'+(H-10)+'" font-size="11" text-anchor="middle" fill="var(--ink-2)">'+esc(l)+"</text>";
     });
   }
   svg+="</svg>";
   var legend=series.map(function(s,si){return '<span style="display:inline-block;margin-right:14px"><span style="display:inline-block;width:11px;height:11px;background:'+colors[si%colors.length]+';border-radius:3px"></span> '+esc(s.name)+"</span>";}).join("");
   var prev=$("ccPrev");if(prev)prev.innerHTML=svg+'<p style="margin:8px 0 0;font-size:.88rem">'+legend+"</p>";
   var totals=series.map(function(s){return s.name+": total "+s.vals.reduce(function(a,b){return a+b;},0).toLocaleString()+", max "+Math.max.apply(null,s.vals).toLocaleString()+" ("+labels[s.vals.indexOf(Math.max.apply(null,s.vals))]+")";});
   return ["CSV chart — "+type+" · "+labels.length+" categories · "+series.length+" series.",""].concat(totals).join("\n");
 }},
{id:"http-codegen",cat:"Developer",name:"HTTP Request Code Generator (fetch · Axios · HTTPie · cURL)",desc:"Write a request once — method and URL on the first line, headers below, a blank line, then the body — and get the same call as fetch(), Axios, HTTPie and cURL code, ready to paste. The converter sibling of the cURL Generator.",
 sample:"POST https://api.example.com/v1/users\nContent-Type: application/json\nX-Api-Key: demo-key\n\n{\"name\": \"Asha\", \"role\": \"data-engineer\"}",
 run:function(inp){
   var lines=inp.replace(/\r\n/g,"\n").split("\n");
   var first=(lines[0]||"").trim();var m=first.match(/^([A-Za-z]+)\s+(https?:\/\/\S+)$/);
   if(!m)throw new Error("First line must look like: POST https://api.example.com/path");
   var method=m[1].toUpperCase(),url=m[2],headers={},bodyLines=[],inBody=false;
   for(var i=1;i<lines.length;i++){
     var ln=lines[i];
     if(!ln.trim()){inBody=true;continue;}
     if(!inBody){var hm=ln.match(/^([^:]+):\s*(.*)$/);if(hm)headers[hm[1].trim()]=hm[2].trim();else throw new Error("Header line not understood: "+ln);}
     else bodyLines.push(ln);
   }
   var body=bodyLines.join("\n").trim();
   var hkeys=Object.keys(headers);
   var hObj=hkeys.length?"{"+hkeys.map(function(k){return JSON.stringify(k)+": "+JSON.stringify(headers[k]);}).join(", ")+"}":null;
   var fetchParts=["method: "+JSON.stringify(method)];if(hObj)fetchParts.push("headers: "+hObj);if(body)fetchParts.push("body: "+(headers["Content-Type"]&&headers["Content-Type"].indexOf("json")>=0?"JSON.stringify("+body+")":JSON.stringify(body)));
   var fetchCode="const res = await fetch("+JSON.stringify(url)+", {\n  "+fetchParts.join(",\n  ")+"\n});\nconst data = await res.json();";
   var axiosCfg=["method: "+JSON.stringify(method),"url: "+JSON.stringify(url)];if(hObj)axiosCfg.push("headers: "+hObj);if(body)axiosCfg.push("data: "+body);
   var axiosCode="const { data } = await axios({\n  "+axiosCfg.join(",\n  ")+"\n});";
   var httpie="http "+method+" "+url+hkeys.map(function(k){return " "+k+":"+JSON.stringify(headers[k]);}).join("")+(body?" "+body.replace(/\n/g," "):"");
   var curl="curl -X "+method+" "+JSON.stringify(url)+hkeys.map(function(k){return " \\\n  -H "+JSON.stringify(k+": "+headers[k]);}).join("")+(body?" \\\n  -d "+JSON.stringify(body):"");
   return ["--- fetch() ---",fetchCode,"","--- Axios ---",axiosCode,"","--- HTTPie ---",httpie,"","--- cURL ---",curl].join("\n");
 }},
{id:"dup-words",cat:"Text",name:"Duplicate Word Finder",desc:"The words you lean on too hard — and the accidental doubles ('the the') that spellcheck waves through. Counts every repeated word with its frequency, then lists the back-to-back doubles separately, because they are different problems.",
 sample:"The the roadmap says the platform team will ship the the new platform dashboard, and the platform metrics will prove the platform works.",
 run:function(inp){
   var text=inp.toLowerCase();
   var words=text.match(/[a-z0-9']+/g)||[];
   if(!words.length)throw new Error("Paste some text first.");
   var counts={};words.forEach(function(w){counts[w]=(counts[w]||0)+1;});
   var dups=Object.keys(counts).filter(function(w){return counts[w]>1;}).sort(function(a,b){return counts[b]-counts[a];});
   var doubles=[];for(var i=1;i<words.length;i++){if(words[i]===words[i-1])doubles.push(words[i]+" "+words[i]);}
   var lines=["Words: "+words.length+" · unique: "+Object.keys(counts).length+" · repeated words: "+dups.length,"","Most repeated:"];
   dups.slice(0,20).forEach(function(w){lines.push("• "+w+" — "+counts[w]+"× ("+(counts[w]/words.length*100).toFixed(1)+"%)");});
   if(!dups.length)lines.push("• none — every word is used once.");
   lines.push("","Accidental doubles (same word twice in a row):");
   if(doubles.length){var seen={};doubles.forEach(function(d){if(!seen[d]){lines.push("• \""+d+"\"");seen[d]=1;}});}
   else lines.push("• none found.");
   return lines.join("\n");
 }},
{id:"repeat-phrases",cat:"Text",name:"Repeated Phrase Finder",desc:"Phrases of two to four words that appear more than once in a text — the boilerplate, the verbal tics and the copy-paste seams in docs, posts and proposals. Longest phrases first, with counts.",
 sample:"Time and again the data team said the data platform would save time, and time and again the data platform slipped. In the end, the data team shipped a smaller data platform.",
 run:function(inp){
   var words=(inp.toLowerCase().match(/[a-z0-9']+/g)||[]);
   if(words.length<4)throw new Error("Paste a longer text — phrases need a few words to repeat.");
   var found={};
   [4,3,2].forEach(function(n){
     for(var i=0;i+n<=words.length;i++){
       var gram=words.slice(i,i+n).join(" ");
       found[gram]=found[gram]||{n:n,count:0};found[gram].count++;
     }
   });
   var list=Object.keys(found).filter(function(g){return found[g].count>1;}).sort(function(a,b){return found[b].n-found[a].n||found[b].count-found[a].count;});
   var kept=[];
   list.forEach(function(g){
     var subsumed=kept.some(function(k){return k.indexOf(g)>=0&&found[k].count===found[g].count;});
     if(!subsumed)kept.push(g);
   });
   if(!kept.length)return "No repeated phrases of 2–4 words — every phrase in this text is used once.";
   return ["Repeated phrases ("+kept.length+"):",""].concat(kept.slice(0,25).map(function(g){return "• \""+g+"\" — "+found[g].count+"×";})).join("\n");
 }},
{id:"fancy-plain",cat:"Text",name:"Fancy Text to Plain Text",desc:"Turn Unicode-styled text (𝐛𝐨𝐥𝐝, 𝓈𝒸𝓇𝒾𝓅𝓉, Ⓑⓤⓑⓑⓛⓔ, sᴍᴀʟʟ ᴄᴀᴘs, strikethrough and upside-down pastes from social posts) back into ordinary letters you can search, sort and paste into a spreadsheet.",
 sample:"𝐃𝐚𝐭𝐚 𝐄𝐧𝐠𝐢𝐧𝐞𝐞𝐫 — 𝒽𝒾𝓇𝒾𝓃ℊ 𝓃ℴ𝓌",
 run:function(inp){
   var smallCapsMap={"ᴀ":"a","ʙ":"b","ᴄ":"c","ᴅ":"d","ᴇ":"e","ꜰ":"f","ɢ":"g","ʜ":"h","ɪ":"i","ᴊ":"j","ᴋ":"k","ʟ":"l","ᴍ":"m","ɴ":"n","ᴏ":"o","ᴘ":"p","ǫ":"q","ʀ":"r","ᴛ":"t","ᴜ":"u","ᴠ":"v","ᴡ":"w","ʏ":"y","ᴢ":"z"};
   var scriptExceptions={"ℬ":"B","ℰ":"E","ℱ":"F","ℋ":"H","ℐ":"I","ℒ":"L","ℳ":"M","ℛ":"R","ℯ":"e","ℊ":"g","ℴ":"o"};
   var out="";
   for(var ch of inp){
     var cp=ch.codePointAt(0);
     if(cp===0x336){continue;}
     if(scriptExceptions[ch]){out+=scriptExceptions[ch];continue;}
     if(smallCapsMap[ch]){out+=smallCapsMap[ch];continue;}
     if(cp>=0x1D400&&cp<=0x1D7CB){
       var rel=-1,kind="";
       var blocks=[[0x1D400,0x1D419,"A"],[0x1D41A,0x1D433,"a"],[0x1D434,0x1D44D,"A"],[0x1D44E,0x1D467,"a"],[0x1D468,0x1D481,"A"],[0x1D482,0x1D49B,"a"],[0x1D49C,0x1D4B5,"A"],[0x1D4B6,0x1D4CF,"a"],[0x1D4D0,0x1D4E9,"A"],[0x1D4EA,0x1D503,"a"],[0x1D504,0x1D51D,"A"],[0x1D51E,0x1D537,"a"],[0x1D538,0x1D551,"A"],[0x1D552,0x1D56B,"a"],[0x1D56C,0x1D585,"A"],[0x1D586,0x1D59F,"a"],[0x1D5A0,0x1D5B9,"A"],[0x1D5BA,0x1D5D3,"a"],[0x1D5D4,0x1D5ED,"A"],[0x1D5EE,0x1D607,"a"],[0x1D608,0x1D621,"A"],[0x1D622,0x1D63B,"a"],[0x1D63C,0x1D655,"A"],[0x1D656,0x1D66F,"a"],[0x1D670,0x1D689,"A"],[0x1D68A,0x1D6A3,"a"]];
       for(var bi=0;bi<blocks.length;bi++){if(cp>=blocks[bi][0]&&cp<=blocks[bi][1]){rel=cp-blocks[bi][0];kind=blocks[bi][2];break;}}
       if(rel>=0){out+=String.fromCharCode((kind==="A"?65:97)+rel);continue;}
     }
     if(cp>=0x1D7CE&&cp<=0x1D7FF){out+=String((cp-0x1D7CE)%10);continue;}
     if(cp>=0x24B6&&cp<=0x24CF){out+=String.fromCharCode(65+(cp-0x24B6));continue;}
     if(cp>=0x24D0&&cp<=0x24E9){out+=String.fromCharCode(97+(cp-0x24D0));continue;}
     if(cp>=0x2460&&cp<=0x2468){out+=String(cp-0x2460+1);continue;}
     if(cp===0x24EA){out+="0";continue;}
     out+=ch;
   }
   return out+"\n\n(Styled characters mapped back to plain ASCII; anything without a plain equivalent is left as it was.)";
 }},
{id:"font-pairing",cat:"Design",name:"Font Pairing Guide & CSS",desc:"Heading + body font pairings that actually work, with the CSS for each: type a mood — modern, editorial, playful, serious, technical, warm — or leave the box empty for the whole shelf. Every pairing uses widely available stacks, so the CSS drops straight into a project.",
 sample:"editorial",
 run:function(inp){
   var pairs=[
     {mood:"modern",h:"'Inter', system-ui, sans-serif",b:"'Inter', system-ui, sans-serif",note:"One family, two weights — the product-UI default that never fights the content."},
     {mood:"editorial",h:"'Playfair Display', Georgia, serif",b:"'Source Serif 4', Georgia, serif",note:"High-contrast display serif over a reading serif — magazines and long-form blogs."},
     {mood:"editorial",h:"Georgia, 'Times New Roman', serif",b:"system-ui, -apple-system, sans-serif",note:"Serif headlines, system body: the newspaper site pattern, zero webfont cost for body text."},
     {mood:"playful",h:"'Fredoka', 'Trebuchet MS', sans-serif",b:"'Nunito', 'Trebuchet MS', sans-serif",note:"Rounded on rounded — friendly SaaS, kids' products, community tools."},
     {mood:"serious",h:"'Libre Franklin', 'Helvetica Neue', Arial, sans-serif",b:"'Libre Franklin', 'Helvetica Neue', Arial, sans-serif",note:"Grotesque discipline — finance, legal and B2B where warmth is a liability."},
     {mood:"technical",h:"'Space Grotesk', 'Segoe UI', sans-serif",b:"'IBM Plex Sans', 'Segoe UI', sans-serif",note:"Dev-tool energy; pair with 'IBM Plex Mono' or 'JetBrains Mono' for code."},
     {mood:"technical",h:"'JetBrains Mono', ui-monospace, monospace",b:"system-ui, sans-serif",note:"Mono headlines are a statement — docs sites and hacker brands only."},
     {mood:"warm",h:"'Fraunces', Georgia, serif",b:"'Work Sans', 'Segoe UI', sans-serif",note:"Soft serif character over a neutral sans — food, craft, hospitality."},
     {mood:"modern",h:"'Sora', 'Segoe UI', sans-serif",b:"'Inter', system-ui, sans-serif",note:"Geometric headline, neutral body — the current startup landing-page pairing."}
   ];
   var want=inp.trim().toLowerCase();
   var hits=pairs.filter(function(p){return !want||p.mood===want;});
   if(!hits.length)throw new Error("Try a mood: "+Array.from(new Set(pairs.map(function(p){return p.mood;}))).join(", ")+".");
   return hits.map(function(p){
     return ["■ "+p.mood.toUpperCase()+" — "+p.note,"  Headings: font-family: "+p.h+";","  Body:     font-family: "+p.b+";","  CSS:","  h1, h2, h3 { font-family: "+p.h+"; }","  body { font-family: "+p.b+"; }"].join("\n");
   }).join("\n\n");
 }},
{id:"font-preview",cat:"Design",name:"Font Preview & Specimen",desc:"Preview a font file (TTF, OTF, WOFF, WOFF2) before you install or ship it: the file is loaded in this tab only, and a specimen renders in it — alphabet, figures and a headline at several sizes. Nothing is uploaded or installed.",
 special:"file",fileAccept:".ttf,.otf,.woff,.woff2,font/*",sample:""},
{id:"svg-viewer",cat:"Design",name:"SVG Viewer & Inspector",desc:"Paste an SVG and see it rendered (scripts and event handlers stripped first), with its viewBox, dimensions, element counts and file size — the safe way to eyeball an icon or illustration you were handed.",
 sample:"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#f2517c\"/></svg>",
 extras:'<div id="svgPrev" class="md-preview" style="min-height:120px;display:flex;align-items:center;justify-content:center"><p style="margin:0;color:var(--ink-2)">The sanitised preview appears here when you run the tool.</p></div>',
 run:function(inp){
   if(!/<svg[\s>]/i.test(inp))throw new Error("Paste an <svg> document first.");
   var doc=new DOMParser().parseFromString(inp,"image/svg+xml");
   var root=doc.querySelector("svg");
   if(!root)throw new Error("That did not parse as SVG.");
   var counts={};
   doc.querySelectorAll("*").forEach(function(el){
     var tag=el.tagName.toLowerCase();counts[tag]=(counts[tag]||0)+1;
     Array.prototype.slice.call(el.attributes||[]).forEach(function(a){if(/^on/i.test(a.name)||(/^(href|xlink:href)$/.test(a.name)&&/^\s*javascript:/i.test(a.value)))el.removeAttribute(a.name);});
   });
   doc.querySelectorAll("script,foreignObject,iframe,object,embed").forEach(function(el){el.remove();});
   var clean=new XMLSerializer().serializeToString(root);
   var prev=$("svgPrev");if(prev)prev.innerHTML=clean.replace("<svg","<svg style=\"max-width:100%;max-height:300px\"");
   var vb=root.getAttribute("viewBox")||"—",w=root.getAttribute("width")||"—",h=root.getAttribute("height")||"—";
   return ["SVG — viewBox: "+vb+" · width: "+w+" · height: "+h+" · size: "+(new Blob([inp]).size/1024).toFixed(2)+" KB","Elements: "+Object.keys(counts).map(function(k){return k+" ×"+counts[k];}).join(" · "),"","Preview above is the sanitised copy (scripts, event handlers and javascript: links removed)."].join("\n");
 }},
{id:"neumorphism",cat:"Design",name:"Neumorphism CSS Generator",desc:"Soft-UI surfaces done properly: pick the background colour and get the flat, concave, convex and pressed variants as CSS — the two-shadow trick (dark bottom-right, light top-left) computed from your colour, with a live preview.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="nmColor">Surface colour</label><input type="color" id="nmColor" value="#e8e2d6"></div><div><label class="f" for="nmDist">Shadow distance (px)</label><input type="number" id="nmDist" value="8" min="2" max="30"></div><div><label class="f" for="nmRadius">Corner radius (px)</label><input type="number" id="nmRadius" value="18" min="0" max="60"></div></div><div id="nmPrev" style="border-radius:14px;padding:26px;display:flex;gap:18px;flex-wrap:wrap;align-items:center"></div>',
 run:function(){
   var col=($("nmColor")&&$("nmColor").value)||"#e8e2d6";
   var dist=parseInt(($("nmDist")&&$("nmDist").value)||"8",10)||8;
   var rad=parseInt(($("nmRadius")&&$("nmRadius").value)||"18",10)||18;
   function shade(hex,amt){var n=parseInt(hex.slice(1),16),r=Math.max(0,Math.min(255,(n>>16)+amt)),g=Math.max(0,Math.min(255,((n>>8)&255)+amt)),b=Math.max(0,Math.min(255,(n&255)+amt));return "#"+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);}
   var dark=shade(col,-28),light=shade(col,28);
   var blur=dist*2;
   var flat=dist+"px "+dist+"px "+blur+"px "+dark+", -"+dist+"px -"+dist+"px "+blur+"px "+light;
   var prev=$("nmPrev");
   if(prev){prev.style.background=col;prev.innerHTML=["flat","concave","convex","pressed"].map(function(k){
     var sh=k==="pressed"?"inset "+flat:(k==="concave"||k==="convex")?flat:flat;
     var bg=k==="concave"?"linear-gradient(145deg, "+shade(col,-10)+", "+shade(col,10)+")":k==="convex"?"linear-gradient(145deg, "+shade(col,10)+", "+shade(col,-10)+")":col;
     return '<div style="width:92px;height:92px;border-radius:'+rad+'px;background:'+bg+';box-shadow:'+sh+';display:flex;align-items:center;justify-content:center;font-size:.78rem;font-weight:700;color:'+shade(col,-70)+'">'+k+"</div>";
   }).join("");}
   return [".neu-flat    { background: "+col+"; border-radius: "+rad+"px; box-shadow: "+flat+"; }",
     ".neu-pressed { background: "+col+"; border-radius: "+rad+"px; box-shadow: inset "+flat+"; }",
     ".neu-concave { background: linear-gradient(145deg, "+shade(col,-10)+", "+shade(col,10)+"); border-radius: "+rad+"px; box-shadow: "+flat+"; }",
     ".neu-convex  { background: linear-gradient(145deg, "+shade(col,10)+", "+shade(col,-10)+"); border-radius: "+rad+"px; box-shadow: "+flat+"; }",
     "","Neumorphism only works when the surface and the page share one colour ("+col+" here) and the contrast stays low — it fails accessibility checks for text, so keep it to containers and controls, never body copy."].join("\n");
 }},
{id:"neobrutalism",cat:"Design",name:"Neo-Brutalism CSS Generator",desc:"The thick-border, hard-shadow style this hub itself wears: pick an accent and a shadow offset and get card, button and input CSS with hover/active states that press the shadow down instead of fading it.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="nbColor">Accent colour</label><input type="color" id="nbColor" value="#f2517c"></div><div><label class="f" for="nbShadow">Shadow offset (px)</label><input type="number" id="nbShadow" value="5" min="2" max="12"></div><div><label class="f" for="nbBorder">Border width (px)</label><input type="number" id="nbBorder" value="2" min="1" max="5"></div></div><div id="nbPrev" style="border-radius:14px;padding:22px;background:var(--panel)"></div>',
 run:function(){
   var col=($("nbColor")&&$("nbColor").value)||"#f2517c";
   var sh=parseInt(($("nbShadow")&&$("nbShadow").value)||"5",10)||5;
   var bw=parseInt(($("nbBorder")&&$("nbBorder").value)||"2",10)||2;
   var ink="#26190e";
   var prev=$("nbPrev");
   if(prev)prev.innerHTML='<div style="background:#fffdf7;border:'+bw+'px solid '+ink+';border-radius:16px;box-shadow:'+sh+'px '+sh+'px 0 '+ink+';padding:16px;max-width:340px"><b style="display:block;margin-bottom:6px">Card title</b><span style="font-size:.9rem">A neo-brutalist card: hard shadow, no blur, no apology.</span><div style="margin-top:12px"><span style="display:inline-block;background:'+col+';color:#fff;border:'+bw+'px solid '+ink+';border-radius:999px;padding:7px 16px;font-weight:700;box-shadow:3px 3px 0 '+ink+'">Button</span></div></div>';
   return [".nb-card { background: #fffdf7; border: "+bw+"px solid "+ink+"; border-radius: 16px; box-shadow: "+sh+"px "+sh+"px 0 "+ink+"; padding: 20px; }",
     ".nb-btn { background: "+col+"; color: #fff; border: "+bw+"px solid "+ink+"; border-radius: 999px; padding: 9px 20px; font-weight: 700; box-shadow: 3px 3px 0 "+ink+"; cursor: pointer; transition: transform .08s, box-shadow .08s; }",
     ".nb-btn:hover { transform: translate(-1px,-1px); box-shadow: 4px 4px 0 "+ink+"; }",
     ".nb-btn:active { transform: translate(2px,2px); box-shadow: 1px 1px 0 "+ink+"; }",
     ".nb-input { background: #fff; border: "+bw+"px solid "+ink+"; border-radius: 12px; padding: 10px 14px; box-shadow: inset 2px 2px 0 rgba(38,25,14,.08); }",
     ".nb-input:focus { outline: 3px solid "+col+"; outline-offset: 1px; }"].join("\n");
 }},
{id:"css-noise",cat:"Design",name:"CSS Noise Generator",desc:"Film-grain texture as pure CSS: a tiny inline SVG turbulence tile, no image file to host. Set the opacity and tile size, copy the snippet onto any element.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="cnOpacity">Opacity (0–1)</label><input type="number" id="cnOpacity" value="0.5" min="0.05" max="1" step="0.05"></div><div><label class="f" for="cnSize">Tile size (px)</label><input type="number" id="cnSize" value="180" min="60" max="400"></div></div>',
 run:function(){
   var op=parseFloat(($("cnOpacity")&&$("cnOpacity").value)||"0.5")||0.5;
   var size=parseInt(($("cnSize")&&$("cnSize").value)||"180",10)||180;
   var svg="<svg xmlns='http://www.w3.org/2000/svg' width='"+size+"' height='"+size+"'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)' opacity='"+op+"'/></svg>";
   var uri="url(\"data:image/svg+xml,"+encodeURIComponent(svg)+"\")";
   return [".noise { position: relative; }",
     ".noise::after {",
     "  content: \"\"; position: absolute; inset: 0; pointer-events: none;",
     "  background-image: "+uri+";",
     "  background-size: "+size+"px "+size+"px;",
     "}",
     "",
     "The tile is "+size+"×"+size+" px at opacity "+op+" — small enough to inline in a stylesheet, large enough that the repeat never shows. Raise numOctaves to 3–4 for a rougher grain."].join("\n");
 }},
{id:"folder-analyzer",cat:"Files",name:"Folder Overview & Size Analyzer",desc:"Drop in a folder's worth of files and see the shape of it: counts and total size by type, the largest files, and what share of the space each kind eats — the clean-up map before you archive, share or delete anything. Read locally; nothing is uploaded.",
 special:"file",fileMultiple:true,fileAccept:"",sample:""},
{id:"batch-rename-zip",cat:"Files",name:"Batch Rename (Real Files → ZIP)",desc:"The rename, actually applied: choose files, give a pattern like photo-{n}.jpg ({n} is a padded counter), and download a ZIP holding renamed copies — originals untouched on disk. The Rename Plan tool is the dry-run sibling; this one does it.",
 special:"file",fileMultiple:true,fileAccept:"",
 fileOpts:'<div class="row"><div><label class="f" for="brPattern">Name pattern ({n} = counter, {name} = original name)</label><input type="text" id="brPattern" value="photo-{n}"></div><div><label class="f" for="brStart">Counter starts at</label><input type="number" id="brStart" value="1" min="0"></div></div>',sample:""},
{id:"resolution-calc",cat:"Utilities",name:"Resolution Calculator",desc:"Megapixels, simplified aspect ratio and pixel density from a width, a height and (optionally) a screen diagonal — the three numbers behind every 'what resolution is this?' question.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="rcW">Width (px)</label><input type="number" id="rcW" value="1920" min="1"></div><div><label class="f" for="rcH">Height (px)</label><input type="number" id="rcH" value="1080" min="1"></div><div><label class="f" for="rcIn">Diagonal (inches, optional — for PPI)</label><input type="number" id="rcIn" value="24" min="0" step="0.1"></div></div>',
 run:function(){
   var w=parseFloat(($("rcW")&&$("rcW").value)||"0"),h=parseFloat(($("rcH")&&$("rcH").value)||"0"),inch=parseFloat(($("rcIn")&&$("rcIn").value)||"0");
   if(!w||!h)throw new Error("Enter width and height in pixels.");
   function gcd(a,b){return b?gcd(b,a%b):a;}
   var g=gcd(Math.round(w),Math.round(h));
   var lines=["Resolution: "+w+" × "+h,"Megapixels: "+(w*h/1e6).toFixed(2)+" MP","Aspect ratio: "+(w/g)+":"+(h/g)+" ("+(w/h).toFixed(3)+":1)","Total pixels: "+(w*h).toLocaleString()];
   if(inch>0){var ppi=Math.sqrt(w*w+h*h)/inch;lines.push("Pixel density at "+inch+"″ diagonal: "+ppi.toFixed(1)+" PPI","At 100% scale, one inch of screen holds "+Math.round(ppi)+" pixels — print wants ~300 PPI at final size, screens are fine at 110+.");}
   return lines.join("\n");
 }},
{id:"factorial-calc",cat:"Utilities",name:"Factorial Calculator (Exact)",desc:"Exact n! for large n — computed with big integers, so 100! comes out with every one of its 158 digits, plus the digit count and trailing zeros. Ordinary calculators quietly round these; this one cannot.",
 sample:"100",
 run:function(inp){
   var n=parseInt(inp.trim(),10);
   if(isNaN(n)||n<0)throw new Error("Enter a non-negative whole number.");
   if(n>5000)throw new Error("Up to 5000! — beyond that the output stops being readable (5000! already has 20,009 digits).");
   var r=1n;for(var i=2n;i<=BigInt(n);i++)r*=i;
   var s=r.toString();
   var zeros=0;for(var z=5;z<=n;z*=5)zeros+=Math.floor(n/z);
   return [n+"! = "+s,"","Digits: "+s.length.toLocaleString(),"Trailing zeros: "+zeros].join("\n");
 }},
{id:"log-calc",cat:"Utilities",name:"Logarithm Calculator",desc:"Logarithms in any base, plus the three that have their own names — ln (base e), log₂ and log₁₀ — with the change-of-base shown so the number is never a black box.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="lgVal">Value (x)</label><input type="number" id="lgVal" value="1000" min="0" step="any"></div><div><label class="f" for="lgBase">Base (b)</label><input type="number" id="lgBase" value="10" min="0" step="any"></div></div>',
 run:function(){
   var x=parseFloat(($("lgVal")&&$("lgVal").value)||"0"),b=parseFloat(($("lgBase")&&$("lgBase").value)||"0");
   if(!(x>0))throw new Error("The value must be greater than 0 — logs of 0 and negatives are not real numbers.");
   if(!(b>0)||b===1)throw new Error("The base must be greater than 0 and not 1.");
   function f(v){return v.toLocaleString(undefined,{maximumFractionDigits:8});}
   return ["log_"+b+"("+x+") = "+f(Math.log(x)/Math.log(b)),"","ln("+x+") = "+f(Math.log(x))+"  (base e)","log₂("+x+") = "+f(Math.log2(x)),"log₁₀("+x+") = "+f(Math.log10(x)),"","Change of base: log_b(x) = ln(x) / ln(b) = "+f(Math.log(x))+" / "+f(Math.log(b))+"."].join("\n");
 }},
{id:"modulo-calc",cat:"Utilities",name:"Modulo Calculator",desc:"Modulo done carefully: the mathematical mod (always the divisor's sign — what clock arithmetic and hashing want), the programming remainder (truncated, what % gives in JS/C), and both quotients, side by side so the negative-number surprise stops being one.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="mdA">Dividend (a)</label><input type="number" id="mdA" value="-17" step="any"></div><div><label class="f" for="mdB">Divisor (b)</label><input type="number" id="mdB" value="5" step="any"></div></div>',
 run:function(){
   var a=parseFloat(($("mdA")&&$("mdA").value)||"0"),b=parseFloat(($("mdB")&&$("mdB").value)||"0");
   if(!b)throw new Error("The divisor cannot be zero.");
   var mod=((a%b)+b)%b,qFloor=Math.floor(a/b),rem=a-Math.trunc(a/b)*b,qTrunc=Math.trunc(a/b);
   return ["a = "+a+" · b = "+b,"","Mathematical modulo:  a mod b = "+mod+"   (quotient ⌊a/b⌋ = "+qFloor+")","Programming remainder: a % b = "+rem+"   (quotient trunc(a/b) = "+qTrunc+")","","They agree until a goes negative: -17 mod 5 is 3 (you land inside the cycle), while -17 % 5 is -2 in JS, C and Java. Python's % is the mathematical one."].join("\n");
 }},
{id:"working-days",cat:"Utilities",name:"Working Days Calculator",desc:"Business days between two dates, skipping weekends and any holidays you list: start | end | optional comma-separated holiday dates. Reports working days, weekend days, holidays that fell on weekdays, and the total span.",
 sample:"2026-12-01 | 2026-12-31 | 2026-12-25",
 run:function(inp){
   var parts=inp.split("|").map(function(s){return s.trim();});
   if(parts.length<2)throw new Error("Use: start date | end date | holidays (optional) — dates as YYYY-MM-DD.");
   var start=new Date(parts[0]+"T00:00:00"),end=new Date(parts[1]+"T00:00:00");
   if(isNaN(start)||isNaN(end))throw new Error("Dates must look like 2026-12-01.");
   if(end<start){var t=start;start=end;end=t;}
   var holidays={};
   if(parts[2])parts[2].split(",").forEach(function(d){var k=d.trim();if(k)holidays[k]=1;});
   var work=0,weekend=0,hol=0,total=0,cur=new Date(start);
   while(cur<=end){
     total++;
     var dow=cur.getDay(),iso=cur.toISOString().slice(0,10);
     if(dow===0||dow===6)weekend++;
     else if(holidays[iso])hol++;
     else work++;
     cur.setDate(cur.getDate()+1);
   }
   return ["Period: "+start.toISOString().slice(0,10)+" → "+end.toISOString().slice(0,10)+" (inclusive)","Total days: "+total,"Working days: "+work,"Weekend days: "+weekend,"Holidays on weekdays: "+hol,"","Working days are what SLAs, sprint plans and notice periods count — list your local holidays in the third field so they stop inflating the number."].join("\n");
 }},
{id:"noise-gen",cat:"Utilities",name:"Noise Generator (White · Pink · Brown)",desc:"Focus, sleep and test noise, generated locally and saved as WAV: white (equal energy per Hz), pink (equal per octave — the natural one), brown (deep rumble). Pick a type and a length; the file renders on this device.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="ngType">Noise type</label><select id="ngType"><option value="white">White — hiss, fans, masking</option><option value="pink">Pink — rain-like, sleep &amp; focus</option><option value="brown">Brown — deep rumble, storms</option></select></div><div><label class="f" for="ngSecs">Length (seconds)</label><input type="number" id="ngSecs" value="30" min="1" max="300"></div></div>',
 run:function(){
   var type=($("ngType")&&$("ngType").value)||"white";
   var secs=Math.max(1,Math.min(300,parseFloat(($("ngSecs")&&$("ngSecs").value)||"30")||30));
   var sr=44100,off=new OfflineAudioContext(1,Math.floor(secs*sr),sr),src=off.createBufferSource(),g=off.createGain();
   var buf=off.createBuffer(1,Math.floor(secs*sr),sr),d=buf.getChannelData(0);
   if(type==="white"){for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
   else if(type==="pink"){var b0=0,b1=0,b2=0;for(var j=0;j<d.length;j++){var w=Math.random()*2-1;b0=0.997*b0+0.029*w;b1=0.985*b1+0.032*w;b2=0.95*b2+0.048*w;d[j]=(b0+b1+b2+w*0.05)*3.2;}}
   else{var last=0;for(var k=0;k<d.length;k++){var w2=Math.random()*2-1;last=(last+0.02*w2)/1.02;d[k]=last*3.5;}}
   var fade=Math.min(sr,Math.floor(secs*sr/2));for(var fI=0;fI<fade;fI++){var t=fI/fade;d[fI]*=t;d[d.length-1-fI]*=t;}
   src.buffer=buf;g.gain.value=0.6;src.connect(g);g.connect(off.destination);src.start();
   off.startRendering().then(function(r){dlBlob(wavBlobFromBuffer(r),type+"-noise-"+secs+"s.wav");});
   return "Rendering "+secs+" s of "+type+" noise ("+(secs*44100*2/1048576).toFixed(1)+" MB as WAV). It lands on the green Download bar when rendering finishes — loop it in your player for all-night use.";
 }},
{id:"revenue-calc",cat:"Business & Finance",name:"Revenue Calculator",desc:"Revenue now, and revenue projected month by month at a steady growth rate — the two-line model behind every forecast deck, with the cumulative total so the compounding is visible, not vibes.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="rvNow">Current monthly revenue (₹)</label><input type="number" id="rvNow" value="500000" min="0"></div><div><label class="f" for="rvGrowth">Monthly growth (%)</label><input type="number" id="rvGrowth" value="5" step="0.1"></div><div><label class="f" for="rvMonths">Months to project</label><input type="number" id="rvMonths" value="12" min="1" max="36"></div></div>',
 run:function(){
   var now=parseFloat(($("rvNow")&&$("rvNow").value)||"0")||0,g=(parseFloat(($("rvGrowth")&&$("rvGrowth").value)||"0")||0)/100,months=Math.max(1,Math.min(36,parseInt(($("rvMonths")&&$("rvMonths").value)||"12",10)||12));
   if(!now)throw new Error("Enter the current monthly revenue.");
   function inr(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   var lines=["Month 0 (now): "+inr(now),""],rev=now,total=0;
   for(var m=1;m<=months;m++){rev*=(1+g);total+=rev;lines.push("Month "+m+": "+inr(rev));}
   lines.push("","Projected revenue over "+months+" months: "+inr(total),"Final month: "+inr(rev)+" — "+(g?((rev/now-1)*100).toFixed(1)+"% above today":"no growth applied"),"","Steady-rate projections are a planning floor, not a promise — churn and seasonality bend the real curve.");
   return lines.join("\n");
 }},
{id:"conversion-rate",cat:"Business & Finance",name:"Conversion Rate Calculator",desc:"Conversions as a share of visitors — and the reverse question every target asks: how many conversions (or visitors) a goal rate actually needs. The CTR / CPC / CPM / ROAS family lives in the Ad Metrics Calculator; this is the funnel one.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="cvVisits">Visitors / sessions</label><input type="number" id="cvVisits" value="10000" min="0"></div><div><label class="f" for="cvConv">Conversions</label><input type="number" id="cvConv" value="240" min="0"></div><div><label class="f" for="cvTarget">Target rate (%)</label><input type="number" id="cvTarget" value="4" min="0" step="0.1"></div></div>',
 run:function(){
   var v=parseFloat(($("cvVisits")&&$("cvVisits").value)||"0")||0,c=parseFloat(($("cvConv")&&$("cvConv").value)||"0")||0,t=parseFloat(($("cvTarget")&&$("cvTarget").value)||"0")||0;
   if(!v)throw new Error("Enter the visitor count.");
   var rate=c/v*100;
   var lines=["Conversion rate: "+c.toLocaleString()+" ÷ "+v.toLocaleString()+" = "+rate.toFixed(2)+"%","Non-converting visitors: "+(v-c).toLocaleString()+" ("+(100-rate).toFixed(2)+"%)"];
   if(t>0){var need=Math.ceil(v*t/100);lines.push("","To hit "+t+"% at this traffic: "+need.toLocaleString()+" conversions ("+(need-c>0?"+"+(need-c).toLocaleString()+" more than now":"already there"),"At the current "+rate.toFixed(2)+"% rate, "+t+"% worth of conversions needs "+Math.ceil(c/(t/100)).toLocaleString()+" visitors.");}
   return lines.join("\n");
 }},
{id:"social-canvas",cat:"Social & Marketing",name:"Social Post Canvas (All Platform Sizes)",desc:"One canvas for every platform size — Instagram post and story, X post and header, LinkedIn post and banner, YouTube thumbnail and channel banner, Open Graph — with your photo cover-fitted, a headline band, and an optional safe-area guide so nothing important hides under a profile picture or a progress bar.",
 special:"image",imgMode:"socialsizes",sample:"",
 extras:'<div class="row"><div><label class="f" for="scSize">Canvas size</label><select id="scSize"><option value="1080x1080">Instagram post — 1080×1080</option><option value="1080x1920">Instagram story / reel cover — 1080×1920</option><option value="1600x900">X / Twitter post — 1600×900</option><option value="1500x500">X / Twitter header — 1500×500</option><option value="1200x627">LinkedIn post — 1200×627</option><option value="1584x396">LinkedIn banner — 1584×396</option><option value="1280x720">YouTube thumbnail — 1280×720</option><option value="2560x1440">YouTube banner — 2560×1440</option><option value="1200x630">Open Graph / link preview — 1200×630</option></select></div><div><label class="f" for="scPos">Headline band</label><select id="scPos"><option value="bottom">Bottom</option><option value="top">Top</option><option value="none">No band — photo only</option></select></div></div><div class="row"><div><label class="f" for="scTitle">Headline</label><input type="text" id="scTitle" value="Ship it on Friday"></div><div><label class="f" for="scSub">Sub-line</label><input type="text" id="scSub" value="A field guide, in one picture"></div></div><label class="check"><input type="checkbox" id="scSafe"> Draw the safe-area guide (stays in the export — a checking copy, not the final)</label>'},
{id:"caption-formatter",cat:"Social & Marketing",name:"Caption Formatter (Line Breaks & Hashtags)",desc:"Tidy a social caption the way the platforms demand: blank lines that survive Instagram and LinkedIn (a line of invisible filler where the apps would collapse yours), hashtags gathered into a clean block at the end, trailing spaces stripped — plus character counts for the caption as written.",
 sample:"Launch day for the new dashboard\n\nThree months of work, one very tired team.\n\n#DataEngineering #Snowflake #LaunchDay",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste a caption first.");
   var tags=[];var seen={};
   var body=inp.replace(/#[\p{L}\p{N}_]+/gu,function(t){var k=t.toLowerCase();if(!seen[k]){seen[k]=1;tags.push(t);}return "";});
   body=body.split("\n").map(function(l){return l.replace(/\s+$/,"");}).join("\n").replace(/\n{3,}/g,"\n\n").trim();
   var kept=body.split("\n").map(function(l){return l.trim()===""?"⠀":l;}).join("\n");
   var out=kept+(tags.length?"\n\n"+tags.join(" "):"");
   return ["--- Formatted caption (copy this) ---",out,"","--- Counts ---","Characters: "+out.length+" · words: "+(out.split(/\s+/).filter(Boolean).length)+" · hashtags: "+tags.length,"Blank lines carry an invisible braille-blank line (U+2800) — that is what stops Instagram and LinkedIn collapsing them. X and Threads keep real blank lines, so for those, paste the caption as you typed it."].join("\n");
 }}
);
function runImageMode4(f,mode,msg){
  var url=URL.createObjectURL(f),img=new Image();
  img.onload=function(){
    function done(){URL.revokeObjectURL(url);}
    function finish(cv,name,label,mime){
      cv.toBlob(function(blob){
        if(!blob){msg.textContent="This browser could not produce that image.";msg.className="msg err";done();return;}
        var out=URL.createObjectURL(blob);
        $("imgResult").innerHTML='<p class="mono" style="font-size:.9rem">'+esc(label)+': '+(blob.size/1024).toFixed(1)+' KB · '+cv.width+'×'+cv.height+'</p><img src="'+out+'" alt="'+esc(label)+' version of your image"><div class="actions"><a class="act" style="text-decoration:none;display:inline-block" href="'+out+'" download="'+name+'">Download image</a></div>';
        msg.textContent="Done.";msg.className="msg ok";done();
      },mime||"image/png");
    }
    function baseCanvas(w,h){var cv=document.createElement("canvas");cv.width=w||img.width;cv.height=h||img.height;return cv;}
    function hexRgb(hex){var n=parseInt((hex||"#000000").slice(1),16);return [n>>16&255,n>>8&255,n&255];}
    if(mode==="crop42"){
      var ratio=parseFloat(($("icRatio")&&$("icRatio").value)||"")||0;
      var sx,sy,sw,sh;
      if(ratio){
        var wpct=Math.max(5,Math.min(100,parseFloat(($("icW")&&$("icW").value)||"90")||90));
        sw=img.width*wpct/100;sh=sw/ratio;
        if(sh>img.height){sh=img.height;sw=sh*ratio;}
        sx=(img.width-sw)/2;sy=(img.height-sh)/2;
      }else{
        var px=parseFloat(($("icX")&&$("icX").value)||"0")||0,py=parseFloat(($("icY")&&$("icY").value)||"0")||0;
        var pw=parseFloat(($("icRW")&&$("icRW").value)||"100")||100,ph=parseFloat(($("icRH")&&$("icRH").value)||"100")||100;
        sx=img.width*px/100;sy=img.height*py/100;sw=img.width*Math.min(pw,100-px)/100;sh=img.height*Math.min(ph,100-py)/100;
      }
      var cvC=baseCanvas(Math.max(1,Math.round(sw)),Math.max(1,Math.round(sh)));
      cvC.getContext("2d").drawImage(img,sx,sy,sw,sh,0,0,cvC.width,cvC.height);
      finish(cvC,"cropped.png","Cropped");return;
    }
    if(mode==="stripmeta"){
      var fmt=($("smFmt")&&$("smFmt").value)||"image/jpeg";
      var cvS=baseCanvas();var ctxS=cvS.getContext("2d");
      if(fmt==="image/jpeg"){ctxS.fillStyle="#ffffff";ctxS.fillRect(0,0,cvS.width,cvS.height);}
      ctxS.drawImage(img,0,0);
      cvS.toBlob(function(blob){
        if(!blob){msg.textContent="This browser could not re-encode that image.";msg.className="msg err";done();return;}
        var out=URL.createObjectURL(blob),ext=fmt==="image/png"?"png":"jpg";
        $("imgResult").innerHTML='<p class="mono" style="font-size:.9rem">Original: '+(f.size/1024).toFixed(1)+' KB ('+esc(f.type||"unknown type")+')<br>Re-encoded, metadata-free: '+(blob.size/1024).toFixed(1)+' KB · '+cvS.width+'×'+cvS.height+'</p><img src="'+out+'" alt="Your image re-encoded without metadata"><div class="actions"><a class="act" style="text-decoration:none;display:inline-block" href="'+out+'" download="stripped.'+ext+'">Download clean image</a></div><p class="mono" style="font-size:.85rem">The new file was drawn pixel-by-pixel onto a fresh canvas, so EXIF, GPS, XMP and thumbnail blocks are simply absent. Check it with the EXIF Viewer to confirm.</p>';
        msg.textContent="Done — metadata stripped.";msg.className="msg ok";done();
      },fmt,(parseInt(($("imgQuality")&&$("imgQuality").value)||"80",10)||80)/100);
      return;
    }
    if(mode==="circlecrop"){
      var side=Math.min(img.width,img.height);
      var cvCi=baseCanvas(side,side),ctxCi=cvCi.getContext("2d");
      ctxCi.beginPath();ctxCi.arc(side/2,side/2,side/2,0,7);ctxCi.clip();
      ctxCi.drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,side,side);
      finish(cvCi,"circle.png","Circle-cropped");return;
    }
    if(mode==="cbsim"){
      var matrices={
        protanopia:[0.567,0.433,0,0.558,0.442,0,0,0.242,0.758],
        deuteranopia:[0.625,0.375,0,0.7,0.3,0,0,0.3,0.7],
        tritanopia:[0.95,0.05,0,0,0.433,0.567,0,0.475,0.525],
        achromatopsia:[0.299,0.587,0.114,0.299,0.587,0.114,0.299,0.587,0.114],
        protanomaly:[0.817,0.183,0,0.333,0.667,0,0,0.125,0.875],
        deuteranomaly:[0.8,0.2,0,0.258,0.742,0,0,0.142,0.858]
      };
      var type=($("cbType")&&$("cbType").value)||"protanopia",M=matrices[type]||matrices.protanopia;
      var cvB=baseCanvas(),ctxB=cvB.getContext("2d");ctxB.drawImage(img,0,0);
      var idB;try{idB=ctxB.getImageData(0,0,cvB.width,cvB.height);}catch(e){msg.textContent="Could not read pixels from that image.";msg.className="msg err";done();return;}
      var dB=idB.data;
      for(var iB=0;iB<dB.length;iB+=4){var rB=dB[iB],gB=dB[iB+1],bB=dB[iB+2];dB[iB]=rB*M[0]+gB*M[1]+bB*M[2];dB[iB+1]=rB*M[3]+gB*M[4]+bB*M[5];dB[iB+2]=rB*M[6]+gB*M[7]+bB*M[8];}
      ctxB.putImageData(idB,0,0);
      finish(cvB,"colour-vision-"+type+".png","Simulated ("+type+")");return;
    }
    if(mode==="fxstudio"){
      var effect=($("fxEffect")&&$("fxEffect").value)||"noir";
      var amt=Math.max(0,Math.min(100,parseFloat(($("fxAmt")&&$("fxAmt").value)||"80")||80))/100;
      var cvF=baseCanvas(),ctxF=cvF.getContext("2d");
      var filterMap={noir:"grayscale(1) contrast(1.15)",warm:"sepia(0.45) saturate(1.25) brightness(1.05)",matte:"contrast(0.82) brightness(1.12) saturate(0.75)",blur:"blur(6px)",hue:"hue-rotate(120deg)"};
      if(filterMap[effect]){
        try{ctxF.filter=filterMap[effect];}catch(e){}
        ctxF.drawImage(img,0,0);
        try{ctxF.filter="none";}catch(e){}
        if(amt<1){ctxF.globalAlpha=1-amt;ctxF.drawImage(img,0,0);ctxF.globalAlpha=1;}
        finish(cvF,"effect-"+effect+".png","Effect applied ("+effect+")");return;
      }
      ctxF.drawImage(img,0,0);
      var idF;try{idF=ctxF.getImageData(0,0,cvF.width,cvF.height);}catch(e){msg.textContent="Could not read pixels from that image.";msg.className="msg err";done();return;}
      var d=idF.data,W=cvF.width,H=cvF.height;
      var orig=new Uint8ClampedArray(d);
      function blend(){if(amt<1){for(var bi=0;bi<d.length;bi++){if(bi%4===3)continue;d[bi]=orig[bi]+(d[bi]-orig[bi])*amt;}}}
      var cA=hexRgb(($("fxColor")&&$("fxColor").value)||"#26190e"),cB=hexRgb(($("fxColor2")&&$("fxColor2").value)||"#ffe9c9");
      var i,x,y;
      if(effect==="sepia"){
        for(i=0;i<d.length;i+=4){var r=d[i],g=d[i+1],b=d[i+2];d[i]=Math.min(255,0.393*r+0.769*g+0.189*b);d[i+1]=Math.min(255,0.349*r+0.686*g+0.168*b);d[i+2]=Math.min(255,0.272*r+0.534*g+0.131*b);}
      }else if(effect==="duotone"){
        for(i=0;i<d.length;i+=4){var lum=(0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2])/255;d[i]=cA[0]+(cB[0]-cA[0])*lum;d[i+1]=cA[1]+(cB[1]-cA[1])*lum;d[i+2]=cA[2]+(cB[2]-cA[2])*lum;}
      }else if(effect==="posterize"){
        var levels=Math.max(2,Math.round(2+(1-amt)*6)),step=255/(levels-1);
        for(i=0;i<d.length;i+=4){for(var ch=0;ch<3;ch++)d[i+ch]=Math.round(Math.round(d[i+ch]/step)*step);}
        ctxF.putImageData(idF,0,0);finish(cvF,"effect-posterize.png","Effect applied (posterize)");return;
      }else if(effect==="threshold"){
        var th=128+(amt-0.8)*160;
        for(i=0;i<d.length;i+=4){var l2=0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2];var v=l2>=th?255:0;d[i]=d[i+1]=d[i+2]=v;}
      }else if(effect==="solarize"){
        var th2=255-amt*255;
        for(i=0;i<d.length;i+=4){for(var ch2=0;ch2<3;ch2++){if(d[i+ch2]>th2)d[i+ch2]=255-d[i+ch2];}}
      }else if(effect==="gamma"){
        var gam=0.4+amt*1.8,lut=[];for(var lv=0;lv<256;lv++)lut[lv]=Math.round(255*Math.pow(lv/255,1/gam));
        for(i=0;i<d.length;i+=4){d[i]=lut[d[i]];d[i+1]=lut[d[i+1]];d[i+2]=lut[d[i+2]];}
      }else if(effect==="tint"){
        for(i=0;i<d.length;i+=4){for(var chT=0;chT<3;chT++){d[i+chT]=Math.min(255,d[i+chT]*(0.35+0.65*cA[chT]/255)+cA[chT]*0.25);}}
      }else if(effect==="emboss"||effect==="edges"||effect==="sketch"){
        var gray=new Float32Array(W*H);
        for(i=0;i<W*H;i++)gray[i]=0.2126*orig[i*4]+0.7152*orig[i*4+1]+0.0722*orig[i*4+2];
        for(y=1;y<H-1;y++)for(x=1;x<W-1;x++){
          var idx=(y*W+x)*4,gx=-gray[(y-1)*W+x-1]-2*gray[y*W+x-1]-gray[(y+1)*W+x-1]+gray[(y-1)*W+x+1]+2*gray[y*W+x+1]+gray[(y+1)*W+x+1];
          var gy=-gray[(y-1)*W+x-1]-2*gray[(y-1)*W+x]-gray[(y-1)*W+x+1]+gray[(y+1)*W+x-1]+2*gray[(y+1)*W+x]+gray[(y+1)*W+x+1];
          if(effect==="emboss"){var ev=128+gx*0.6+gy*0.6;d[idx]=d[idx+1]=d[idx+2]=Math.max(0,Math.min(255,ev));}
          else if(effect==="edges"){var mg=Math.min(255,Math.sqrt(gx*gx+gy*gy));d[idx]=d[idx+1]=d[idx+2]=mg;}
          else{var sk=Math.min(255,Math.sqrt(gx*gx+gy*gy));var base=gray[y*W+x];var sv=255-Math.min(255,sk*1.4);d[idx]=d[idx+1]=d[idx+2]=Math.max(0,Math.min(255,sv*0.4+base*0.6*(sv/255)+40));}
        }
      }else if(effect==="halftone"){
        var cell=Math.max(4,Math.round(4+(1-amt)*10));
        ctxF.fillStyle="#ffffff";ctxF.fillRect(0,0,W,H);
        ctxF.putImageData(idF,0,0);
        var small=document.createElement("canvas");small.width=Math.ceil(W/cell);small.height=Math.ceil(H/cell);
        var sctx=small.getContext("2d");sctx.drawImage(img,0,0,small.width,small.height);
        var sd;try{sd=sctx.getImageData(0,0,small.width,small.height).data;}catch(e){sd=null;}
        ctxF.fillStyle="#ffffff";ctxF.fillRect(0,0,W,H);ctxF.fillStyle="#171310";
        if(sd){for(var hy=0;hy<small.height;hy++)for(var hx2=0;hx2<small.width;hx2++){var si=(hy*small.width+hx2)*4;var dl=1-(0.2126*sd[si]+0.7152*sd[si+1]+0.0722*sd[si+2])/255;var rr=dl*cell*0.62;if(rr>0.3){ctxF.beginPath();ctxF.arc(hx2*cell+cell/2,hy*cell+cell/2,rr,0,7);ctxF.fill();}}}
        finish(cvF,"effect-halftone.png","Effect applied (halftone)");return;
      }else if(effect==="vignette"){
        ctxF.putImageData(idF,0,0);
        var vg=ctxF.createRadialGradient(W/2,H/2,Math.min(W,H)*0.32,W/2,H/2,Math.max(W,H)*0.72);
        vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,"+(0.25+amt*0.55)+")");
        ctxF.fillStyle=vg;ctxF.fillRect(0,0,W,H);
        finish(cvF,"effect-vignette.png","Effect applied (vignette)");return;
      }else if(effect==="grain"){
        var amp=10+amt*50;
        for(i=0;i<d.length;i+=4){var nz=(Math.random()-0.5)*2*amp;d[i]+=nz;d[i+1]+=nz;d[i+2]+=nz;}
      }
      blend();
      ctxF.putImageData(idF,0,0);
      finish(cvF,"effect-"+effect+".png","Effect applied ("+effect+")");return;
    }
    if(mode==="borderframe"){
      var padPct=Math.max(0,Math.min(30,parseFloat(($("bfPad")&&$("bfPad").value)||"6")||6));
      var bw=parseFloat(($("bfBorder")&&$("bfBorder").value)||"6")||6;
      var pad=Math.round(img.width*padPct/100),off=pad+bw;
      var cvBd=baseCanvas(img.width+off*2,img.height+off*2),ctxBd=cvBd.getContext("2d");
      ctxBd.fillStyle=($("bfBg")&&$("bfBg").value)||"#ffffff";ctxBd.fillRect(0,0,cvBd.width,cvBd.height);
      if($("bfShadow")&&$("bfShadow").checked){ctxBd.save();ctxBd.shadowColor="rgba(23,19,16,0.35)";ctxBd.shadowBlur=Math.max(8,pad*0.5);ctxBd.shadowOffsetY=Math.max(3,pad*0.16);ctxBd.fillStyle="#ffffff";ctxBd.fillRect(off,off,img.width,img.height);ctxBd.restore();}
      ctxBd.drawImage(img,off,off);
      if(bw>0){ctxBd.lineWidth=bw;ctxBd.strokeStyle=($("bfBorderColor")&&$("bfBorderColor").value)||"#26190e";ctxBd.strokeRect(off-bw/2,off-bw/2,img.width+bw,img.height+bw);}
      finish(cvBd,"framed.png","Border & frame added");return;
    }
    if(mode==="captionbar"){
      var text=(($("capText")&&$("capText").value)||"").trim();
      if(!text){msg.textContent="Enter the caption text first.";msg.className="msg err";done();return;}
      var fs=Math.max(16,Math.round(img.width*0.032)),barH=Math.round(fs*2.1),pos=($("capPos")&&$("capPos").value)||"bottom";
      var cvCp=baseCanvas(img.width,img.height+barH),ctxCp=cvCp.getContext("2d");
      var barY=pos==="top"?0:img.height,imgY=pos==="top"?barH:0;
      ctxCp.fillStyle=($("capBg")&&$("capBg").value)||"#26190e";ctxCp.fillRect(0,barY,cvCp.width,barH);
      ctxCp.drawImage(img,0,imgY);
      ctxCp.font="600 "+fs+"px Arial, sans-serif";ctxCp.fillStyle=($("capColor")&&$("capColor").value)||"#fff6e9";
      ctxCp.textAlign="center";ctxCp.textBaseline="middle";
      var disp=text;while(ctxCp.measureText(disp).width>cvCp.width*0.94&&disp.length>4)disp=disp.slice(0,-2);
      if(disp!==text)disp=disp.trim()+"…";
      ctxCp.fillText(disp,cvCp.width/2,barY+barH/2);
      finish(cvCp,"captioned.png","Caption bar added");return;
    }
    if(mode==="bgremove"){
      var keySel=($("bgKey")&&$("bgKey").value)||"auto";
      var tol=parseFloat(($("bgTol")&&$("bgTol").value)||"48")||48;
      var cvK=baseCanvas(),ctxK=cvK.getContext("2d");ctxK.drawImage(img,0,0);
      var idK;try{idK=ctxK.getImageData(0,0,cvK.width,cvK.height);}catch(e){msg.textContent="Could not read pixels from that image.";msg.className="msg err";done();return;}
      var dK=idK.data,key;
      if(keySel==="white")key=[255,255,255];
      else if(keySel==="green")key=[0,255,0];
      else if(keySel==="blue")key=[0,0,255];
      else if(keySel==="custom")key=hexRgb(($("bgColor")&&$("bgColor").value)||"#ffffff");
      else{
        var corners=[[0,0],[cvK.width-1,0],[0,cvK.height-1],[cvK.width-1,cvK.height-1]],ar=0,ag=0,ab=0;
        corners.forEach(function(cn){var ci=(cn[1]*cvK.width+cn[0])*4;ar+=dK[ci];ag+=dK[ci+1];ab+=dK[ci+2];});
        key=[ar/4,ag/4,ab/4];
      }
      var isGreenBlue=(keySel==="green"||keySel==="blue");
      for(var iK=0;iK<dK.length;iK+=4){
        var dr=dK[iK]-key[0],dg=dK[iK+1]-key[1],db=dK[iK+2]-key[2];
        var dist=Math.sqrt(dr*dr+dg*dg+db*db);
        if(dist<tol)dK[iK+3]=0;
        else if(dist<tol*1.9)dK[iK+3]=Math.round(dK[iK+3]*(dist-tol)/(tol*0.9));
        if(isGreenBlue&&dK[iK+3]>0){var dom=keySel==="green"?dK[iK+1]:dK[iK+2];var other=Math.max(dK[iK],keySel==="green"?dK[iK+2]:dK[iK+1]);if(dom>other){if(keySel==="green")dK[iK+1]=other;else dK[iK+2]=other;}}
      }
      ctxK.putImageData(idK,0,0);
      finish(cvK,"background-removed.png","Background keyed out (PNG with transparency)");return;
    }
    if(mode==="sigextract"){
      var thS=parseFloat(($("sigThresh")&&$("sigThresh").value)||"200")||200;
      var cvSi=baseCanvas(),ctxSi=cvSi.getContext("2d");ctxSi.drawImage(img,0,0);
      var idSi;try{idSi=ctxSi.getImageData(0,0,cvSi.width,cvSi.height);}catch(e){msg.textContent="Could not read pixels from that image.";msg.className="msg err";done();return;}
      var dSi=idSi.data;
      for(var iSi=0;iSi<dSi.length;iSi+=4){
        var lumS=0.2126*dSi[iSi]+0.7152*dSi[iSi+1]+0.0722*dSi[iSi+2];
        if(lumS>=thS)dSi[iSi+3]=0;
        else if(lumS>thS-60)dSi[iSi+3]=Math.round(255*(thS-lumS)/60);
      }
      ctxSi.putImageData(idSi,0,0);
      finish(cvSi,"signature.png","Signature extracted (transparent PNG)");return;
    }
    if(mode==="winframe"){
      var styleW=($("wfStyle")&&$("wfStyle").value)||"mac";
      var titleW=(($("wfTitle")&&$("wfTitle").value)||"").trim();
      var maxWW=1100,scW=Math.min(1,maxWW/img.width),Wi=Math.round(img.width*scW),Hi=Math.round(img.height*scW),barW=44;
      var cvW2=baseCanvas(Wi,Hi+barW),ctxW2=cvW2.getContext("2d");
      ctxW2.fillStyle=styleW==="mac"?"#ececec":"#f3f3f3";ctxW2.fillRect(0,0,Wi,barW);
      ctxW2.fillStyle="rgba(0,0,0,0.08)";ctxW2.fillRect(0,barW-1,Wi,1);
      if(styleW==="mac"){
        ["#ff5f57","#febc2e","#28c840"].forEach(function(cc,ix){ctxW2.beginPath();ctxW2.fillStyle=cc;ctxW2.arc(20+ix*22,barW/2,6.5,0,7);ctxW2.fill();});
        ctxW2.fillStyle="#333";ctxW2.font="500 14px Arial, sans-serif";ctxW2.textAlign="center";ctxW2.textBaseline="middle";
        ctxW2.fillText(titleW,Wi/2,barW/2);
      }else{
        ctxW2.fillStyle="#222";ctxW2.font="400 13px 'Segoe UI', Arial, sans-serif";ctxW2.textAlign="left";ctxW2.textBaseline="middle";
        ctxW2.fillText(titleW,14,barW/2);
        ctxW2.font="400 15px 'Segoe UI', Arial, sans-serif";ctxW2.textAlign="center";
        ctxW2.fillText("—",Wi-118,barW/2);ctxW2.fillText("▢",Wi-74,barW/2);
        ctxW2.fillStyle="#c42b1c";ctxW2.fillRect(Wi-46,0,46,barW);ctxW2.fillStyle="#fff";ctxW2.fillText("✕",Wi-23,barW/2);
      }
      ctxW2.drawImage(img,0,barW,Wi,Hi);
      finish(cvW2,(styleW==="mac"?"macos":"windows")+"-window.png",(styleW==="mac"?"macOS":"Windows")+" window frame");return;
    }
    if(mode==="socialsizes"){
      var sizeStr=($("scSize")&&$("scSize").value)||"1080x1080";
      var dims=sizeStr.split("x").map(Number),TW=dims[0],TH=dims[1];
      var cvSc=baseCanvas(TW,TH),ctxSc=cvSc.getContext("2d");
      ctxSc.fillStyle="#171310";ctxSc.fillRect(0,0,TW,TH);
      var scCover=Math.max(TW/img.width,TH/img.height),dw=img.width*scCover,dh=img.height*scCover;
      ctxSc.drawImage(img,(TW-dw)/2,(TH-dh)/2,dw,dh);
      var posSc=($("scPos")&&$("scPos").value)||"bottom";
      var titleSc=(($("scTitle")&&$("scTitle").value)||"").trim(),subSc=(($("scSub")&&$("scSub").value)||"").trim();
      if(posSc!=="none"&&(titleSc||subSc)){
        var bandH=Math.round(TH*0.2),bandY=posSc==="top"?0:TH-bandH;
        var grd=ctxSc.createLinearGradient(0,bandY,0,bandY+bandH);
        if(posSc==="top"){grd.addColorStop(0,"rgba(23,19,16,0.88)");grd.addColorStop(1,"rgba(23,19,16,0)");}
        else{grd.addColorStop(0,"rgba(23,19,16,0)");grd.addColorStop(1,"rgba(23,19,16,0.88)");}
        ctxSc.fillStyle=grd;ctxSc.fillRect(0,bandY,TW,bandH);
        var fsT=Math.round(TW*0.052);
        ctxSc.fillStyle="#ffffff";ctxSc.textAlign="left";ctxSc.textBaseline="alphabetic";
        ctxSc.font="800 "+fsT+"px Arial, sans-serif";
        var ty=posSc==="top"?bandY+fsT*1.5:TH-bandH+fsT*1.6;
        if(titleSc)ctxSc.fillText(titleSc,TW*0.05,ty);
        if(subSc){ctxSc.font="400 "+Math.round(fsT*0.55)+"px Arial, sans-serif";ctxSc.fillStyle="rgba(255,255,255,0.85)";ctxSc.fillText(subSc,TW*0.05,ty+fsT*0.85);}
      }
      if($("scSafe")&&$("scSafe").checked){
        ctxSc.save();ctxSc.strokeStyle="#ffd23e";ctxSc.lineWidth=3;ctxSc.setLineDash([14,10]);
        var mx=TW*0.06,my=TH*0.06;ctxSc.strokeRect(mx,my,TW-mx*2,TH-my*2);
        if(TH>TW*1.4){ctxSc.strokeRect(0,TH*0.25,TW,TH*0.5);}
        if(TW>TH*2){ctxSc.strokeRect(TW*0.27,TH*0.06,TW*0.46,TH*0.62);}
        ctxSc.fillStyle="#ffd23e";ctxSc.font="700 "+Math.round(TW*0.02)+"px Arial, sans-serif";ctxSc.textAlign="left";
        ctxSc.fillText("SAFE AREA — keep text & faces inside",mx+10,my+Math.round(TW*0.03));
        ctxSc.restore();
      }
      finish(cvSc,"social-"+TW+"x"+TH+".png","Social canvas "+TW+"×"+TH);return;
    }
    msg.textContent="Unknown image mode.";msg.className="msg err";done();
  };
  img.onerror=function(){msg.textContent="That file could not be read as an image.";msg.className="msg err";URL.revokeObjectURL(url);};
  img.src=url;
}
function b42LoadImage(f){
  return new Promise(function(res,rej){
    var url=URL.createObjectURL(f),img=new Image();
    img.onload=function(){res({img:img,url:url});};
    img.onerror=function(){URL.revokeObjectURL(url);rej(new Error("Could not read "+f.name+" as an image."));};
    img.src=url;
  });
}
function b42Result(html){$("fileResult").innerHTML=html;}
function b42Pre(text){return '<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(text)+"</pre>";}
function runImgViewer(f){
  fileBusy(true);
  b42LoadImage(f).then(function(r){
    fileBusy(false);
    var zoom=1;
    b42Result('<p class="mono" style="font-size:.9rem">'+esc(f.name)+' · '+r.img.width+'×'+r.img.height+' · '+(f.size/1024).toFixed(1)+' KB</p><div class="w-row"><button type="button" class="act2" id="vwOut">− Zoom out</button><button type="button" class="act2" id="vwFit">Fit</button><button type="button" class="act2" id="vwIn">+ Zoom in</button><span class="mono" id="vwPct" style="font-size:.88rem">fit</span></div><div style="overflow:auto;max-height:70vh;border:2px solid var(--ink);border-radius:14px;background:var(--panel)"><img id="vwImg" src="'+r.url+'" alt="'+esc(f.name)+'" style="display:block;max-width:100%;margin:0 auto"></div>');
    var imgEl=$("vwImg");
    function apply(){
      if(zoom===1){imgEl.style.width="";imgEl.style.maxWidth="100%";$("vwPct").textContent="fit";}
      else{imgEl.style.maxWidth="none";imgEl.style.width=Math.round(r.img.width*zoom)+"px";$("vwPct").textContent=Math.round(zoom*100)+"%";}
    }
    $("vwIn").addEventListener("click",function(){zoom=Math.min(6,zoom*1.3);apply();});
    $("vwOut").addEventListener("click",function(){zoom=Math.max(0.15,zoom/1.3);apply();});
    $("vwFit").addEventListener("click",function(){zoom=1;apply();});
    fileMsg("Done — viewing locally. Scroll inside the frame when zoomed.",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function runImgDimensions(f){
  fileBusy(true);
  b42LoadImage(f).then(function(r){
    fileBusy(false);URL.revokeObjectURL(r.url);
    var w=r.img.width,h=r.img.height;
    function gcd(a,b){return b?gcd(b,a%b):a;}
    var g=gcd(w,h);
    b42Result(b42Pre([f.name,"Dimensions: "+w+" × "+h+" px","Aspect ratio: "+(w/g)+":"+(h/g)+" ("+(w/h).toFixed(3)+":1)","Megapixels: "+(w*h/1e6).toFixed(2)+" MP","File size: "+(f.size/1024).toFixed(1)+" KB","Format (browser-reported): "+(f.type||"unknown"),"Print size at 300 DPI: "+(w/300).toFixed(1)+" × "+(h/300).toFixed(1)+" in · at 150 DPI: "+(w/150).toFixed(1)+" × "+(h/150).toFixed(1)+" in"].join("\n")));
    fileMsg("Done.",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function runImgCompare(files){
  if(files.length<2){fileMsg("Choose two images: the original first, then the edited version.",false);return;}
  fileBusy(true);fileMsg("Comparing…",true);
  Promise.all([b42LoadImage(files[0]),b42LoadImage(files[1])]).then(function(rs){
    var a=rs[0].img,b=rs[1].img,W=Math.max(a.width,b.width),H=Math.max(a.height,b.height);
    function flat(img){var cv=document.createElement("canvas");cv.width=W;cv.height=H;var cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,W,H);cx.drawImage(img,0,0,W,H);return cx.getImageData(0,0,W,H).data;}
    var da=flat(a),db=flat(b),diff=0,sum=0;
    var cvD=document.createElement("canvas");cvD.width=W;cvD.height=H;var cxD=cvD.getContext("2d");var idD=cxD.createImageData(W,H);
    for(var i=0;i<da.length;i+=4){
      var dr=Math.abs(da[i]-db[i]),dg=Math.abs(da[i+1]-db[i+1]),dbb=Math.abs(da[i+2]-db[i+2]);
      var m=(dr+dg+dbb)/3;sum+=m;if(m>8)diff++;
      idD.data[i]=Math.min(255,m*3);idD.data[i+1]=40;idD.data[i+2]=60;idD.data[i+3]=255;
    }
    cxD.putImageData(idD,0,0);
    var totalPx=W*H,pct=(diff/totalPx*100),mean=(sum/totalPx).toFixed(2);
    var cvS=document.createElement("canvas");cvS.width=W*2+12;cvS.height=H;var cxS=cvS.getContext("2d");
    cxS.fillStyle="#ffffff";cxS.fillRect(0,0,cvS.width,H);cxS.drawImage(a,0,0,W,H);cxS.drawImage(b,W+12,0,W,H);
    fileBusy(false);
    b42Result('<p class="mono" style="font-size:.9rem">Pixels changed: '+pct.toFixed(2)+'% · mean absolute difference: '+mean+' / 255 · compared at '+W+'×'+H+'</p>');
    [["Side by side (original | edited)",cvS],["Difference view — brighter = more changed",cvD]].forEach(function(pair){
      var p=document.createElement("p");p.className="mono";p.style.fontSize=".88rem";p.textContent=pair[0];$("fileResult").appendChild(p);
      pair[1].style.width="100%";pair[1].style.borderRadius="12px";pair[1].style.border="2px solid var(--ink)";$("fileResult").appendChild(pair[1]);
    });
    rs.forEach(function(r){URL.revokeObjectURL(r.url);});
    fileMsg("Done — compared locally.",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function runImgCombine(files){
  if(files.length<2){fileMsg("Choose at least two images to combine.",false);return;}
  fileBusy(true);fileMsg("Combining…",true);
  var layout=($("cbLayout")&&$("cbLayout").value)||"side";
  var gap=parseInt(($("cbGap")&&$("cbGap").value)||"12",10)||0;
  var bg=($("cbBg")&&$("cbBg").value)||"#ffffff";
  Promise.all(Array.prototype.map.call(files,function(f){return b42LoadImage(f);})).then(function(rs){
    var imgs=rs.map(function(r){return r.img;});
    var cv=document.createElement("canvas"),ctx;
    if(layout==="side"){
      var Hc=Math.min.apply(null,imgs.map(function(im){return im.height;}));
      var widths=imgs.map(function(im){return Math.round(im.width*Hc/im.height);});
      cv.width=widths.reduce(function(a,b){return a+b;},0)+gap*(imgs.length-1);cv.height=Hc;
      ctx=cv.getContext("2d");ctx.fillStyle=bg;ctx.fillRect(0,0,cv.width,cv.height);
      var x=0;imgs.forEach(function(im,i){ctx.drawImage(im,x,0,widths[i],Hc);x+=widths[i]+gap;});
    }else if(layout==="stack"){
      var Wc=Math.min.apply(null,imgs.map(function(im){return im.width;}));
      var heights=imgs.map(function(im){return Math.round(im.height*Wc/im.width);});
      cv.width=Wc;cv.height=heights.reduce(function(a,b){return a+b;},0)+gap*(imgs.length-1);
      ctx=cv.getContext("2d");ctx.fillStyle=bg;ctx.fillRect(0,0,cv.width,cv.height);
      var y=0;imgs.forEach(function(im,i){ctx.drawImage(im,0,y,Wc,heights[i]);y+=heights[i]+gap;});
    }else{
      var cols=Math.ceil(Math.sqrt(imgs.length)),rows=Math.ceil(imgs.length/cols);
      var cellW=Math.min.apply(null,imgs.map(function(im){return im.width;})),cellH=Math.round(cellW*0.75);
      cv.width=cols*cellW+gap*(cols-1);cv.height=rows*cellH+gap*(rows-1);
      ctx=cv.getContext("2d");ctx.fillStyle=bg;ctx.fillRect(0,0,cv.width,cv.height);
      imgs.forEach(function(im,i){
        var cx=(i%cols)*(cellW+gap),cy=Math.floor(i/cols)*(cellH+gap);
        var sc=Math.max(cellW/im.width,cellH/im.height),dw=im.width*sc,dh=im.height*sc;
        ctx.save();ctx.beginPath();ctx.rect(cx,cy,cellW,cellH);ctx.clip();
        ctx.drawImage(im,cx+(cellW-dw)/2,cy+(cellH-dh)/2,dw,dh);ctx.restore();
      });
    }
    rs.forEach(function(r){URL.revokeObjectURL(r.url);});
    cv.toBlob(function(blob){
      fileBusy(false);
      if(!blob){fileMsg("This browser could not produce the combined image.",false);return;}
      dlBlob(blob,"combined.png");
      var u=URL.createObjectURL(blob);
      b42Result('<p class="mono" style="font-size:.9rem">Combined '+imgs.length+' images · '+cv.width+'×'+cv.height+' · '+(blob.size/1024).toFixed(1)+' KB</p><img src="'+u+'" alt="Combined image" style="max-width:100%;border-radius:12px;border:2px solid var(--ink)">');
      fileMsg("Done — combined image is ready: tap the green Download button below to save it.",true);
    },"image/png");
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function runContactSheet(files){
  if(!files.length){fileMsg("Choose the images for the sheet first.",false);return;}
  fileBusy(true);fileMsg("Building the sheet…",true);
  var cols=parseInt(($("csCols")&&$("csCols").value)||"4",10)||4;
  Promise.all(Array.prototype.map.call(files,function(f){return b42LoadImage(f).then(function(r){return {img:r.img,url:r.url,name:f.name};});})).then(function(items){
    var cellW=360,cellH=270,capH=30;
    var rows=Math.ceil(items.length/cols);
    var cv=document.createElement("canvas");cv.width=cols*cellW+(cols+1)*10;cv.height=rows*(cellH+capH)+(rows+1)*10;
    var ctx=cv.getContext("2d");ctx.fillStyle="#fffdf7";ctx.fillRect(0,0,cv.width,cv.height);
    items.forEach(function(it,i){
      var cx=10+(i%cols)*(cellW+10),cy=10+Math.floor(i/cols)*(cellH+capH+10);
      var sc=Math.min(cellW/it.img.width,cellH/it.img.height),dw=it.img.width*sc,dh=it.img.height*sc;
      ctx.fillStyle="#171310";ctx.fillRect(cx,cy,cellW,cellH);
      ctx.drawImage(it.img,cx+(cellW-dw)/2,cy+(cellH-dh)/2,dw,dh);
      ctx.fillStyle="#26190e";ctx.font="600 15px Arial, sans-serif";ctx.textAlign="center";
      var nm=it.name;while(ctx.measureText(nm).width>cellW-12&&nm.length>4)nm=nm.slice(0,-2);
      if(nm!==it.name)nm=nm.trim()+"…";
      ctx.fillText(nm,cx+cellW/2,cy+cellH+21);
      URL.revokeObjectURL(it.url);
    });
    cv.toBlob(function(blob){
      fileBusy(false);
      if(!blob){fileMsg("This browser could not produce the contact sheet.",false);return;}
      dlBlob(blob,"contact-sheet.png");
      var u=URL.createObjectURL(blob);
      b42Result('<p class="mono" style="font-size:.9rem">Contact sheet — '+items.length+' image(s) · '+cols+' across · '+(blob.size/1024).toFixed(1)+' KB</p><img src="'+u+'" alt="Contact sheet of your images" style="max-width:100%;border-radius:12px;border:2px solid var(--ink)">');
      fileMsg("Done — contact sheet is ready: tap the green Download button below to save it.",true);
    },"image/png");
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function runBatchTransform(files){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP library didn't load — check your connection and reload the page.",false);return;}
  fileBusy(true);fileMsg("Transforming "+files.length+" image(s)…",true);
  var rot=parseInt(($("btRotate")&&$("btRotate").value)||"0",10)||0;
  var flip=($("btFlip")&&$("btFlip").value)||"";
  var ratio=parseFloat(($("btRatio")&&$("btRatio").value)||"")||0;
  var zip=new JSZip(),chain=Promise.resolve(),doneCount=0;
  Array.prototype.forEach.call(files,function(f){
    chain=chain.then(function(){
      return b42LoadImage(f).then(function(r){
        var img=r.img;
        var sw=img.width,sh=img.height;
        if(ratio){var tw=sw,th=sw/ratio;if(th>sh){th=sh;tw=sh*ratio;}var sx0=(sw-tw)/2,sy0=(sh-th)/2;}
        else{var tw=sw,th=sh,sx0=0,sy0=0;}
        var swap=rot===90||rot===270;
        var cv=document.createElement("canvas");cv.width=Math.round(swap?th:tw);cv.height=Math.round(swap?tw:th);
        var ctx=cv.getContext("2d");
        ctx.translate(cv.width/2,cv.height/2);
        ctx.rotate(rot*Math.PI/180);
        if(flip==="h")ctx.scale(-1,1);if(flip==="v")ctx.scale(1,-1);
        ctx.drawImage(img,sx0,sy0,tw,th,-tw/2,-th/2,tw,th);
        URL.revokeObjectURL(r.url);
        return new Promise(function(res){cv.toBlob(function(b){if(b){var nm=f.name.replace(/\.[^.]+$/,"")+".png";zip.file(nm,b);doneCount++;}res();},"image/png");});
      }).catch(function(){});
    });
  });
  chain.then(function(){
    if(!doneCount)throw new Error("None of those files could be read as images.");
    return zip.generateAsync({type:"blob"});
  }).then(function(zb){
    fileBusy(false);dlBlob(zb,"batch-transformed.zip");
    b42Result(b42Pre(doneCount+" image(s) transformed (rotate "+rot+"°"+(flip?", flip "+flip:"")+(ratio?", cropped to ratio "+ratio:"")+") and zipped as PNGs."));
    fileMsg("Done — the ZIP is ready: tap the green Download button below to save it.",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function runGifMaker(files){
  if(files.length<2){fileMsg("Choose at least two images — they become the frames, in the order picked.",false);return;}
  fileBusy(true);fileMsg("Encoding GIF…",true);
  var targetW=parseInt(($("gmWidth")&&$("gmWidth").value)||"480",10)||480;
  var delay=parseInt(($("gmDelay")&&$("gmDelay").value)||"20",10)||20;
  Promise.all(Array.prototype.map.call(files,function(f){return b42LoadImage(f);})).then(function(rs){
    var first=rs[0].img;
    var W=targetW,H=Math.max(2,Math.round(first.height*(targetW/first.width)));
    var cv=document.createElement("canvas");cv.width=W;cv.height=H;var ctx=cv.getContext("2d");
    var frames=rs.map(function(r){
      ctx.fillStyle="#ffffff";ctx.fillRect(0,0,W,H);
      var sc=Math.max(W/r.img.width,H/r.img.height),dw=r.img.width*sc,dh=r.img.height*sc;
      ctx.drawImage(r.img,(W-dw)/2,(H-dh)/2,dw,dh);
      URL.revokeObjectURL(r.url);
      return gifQuantize(ctx.getImageData(0,0,W,H).data);
    });
    var bytes=gifEncode(frames,W,H,delay);
    var blob=new Blob([bytes],{type:"image/gif"}),u=URL.createObjectURL(blob);
    fileBusy(false);
    b42Result('<p class="mono" style="font-size:.9rem">'+frames.length+' frames · '+W+'×'+H+' · '+(blob.size/1024).toFixed(0)+' KB GIF</p><img src="'+u+'" alt="Animated GIF made from your images" style="max-width:100%;border-radius:14px;border:2px solid var(--ink)"><div class="actions"><a class="act" style="text-decoration:none" href="'+u+'" download="animation.gif">Download GIF</a></div>');
    fileMsg("Done — GIF encoded locally.",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function runFolderAnalyzer(files){
  if(!files.length){fileMsg("Choose the files (or a folder's contents) first.",false);return;}
  fileBusy(true);
  var byExt={},total=0,largest=[];
  Array.prototype.forEach.call(files,function(f){
    total+=f.size;
    var ext=(f.name.indexOf(".")>0?f.name.split(".").pop():"(none)").toLowerCase().slice(0,10);
    byExt[ext]=byExt[ext]||{count:0,size:0};byExt[ext].count++;byExt[ext].size+=f.size;
    largest.push(f);
  });
  largest.sort(function(a,b){return b.size-a.size;});
  var exts=Object.keys(byExt).sort(function(a,b){return byExt[b].size-byExt[a].size;});
  function barRow(label,count,size){
    var pct=total?size/total*100:0;
    return '<div style="margin:0 0 8px"><span class="mono" style="font-size:.86rem">'+esc(label)+' — '+count+' file(s) · '+fmtBytes(size)+' ('+pct.toFixed(1)+'%)</span><div style="height:10px;border:2px solid var(--ink);border-radius:6px;overflow:hidden;background:var(--panel)"><div style="height:100%;width:'+Math.max(1,pct)+'%;background:var(--accent)"></div></div></div>';
  }
  fileBusy(false);
  b42Result('<p class="mono" style="font-size:.92rem">'+files.length+' files · '+fmtBytes(total)+' total · average '+fmtBytes(Math.round(total/files.length))+' per file</p>'
    +exts.map(function(e){return barRow("."+e,byExt[e].count,byExt[e].size);}).join("")
    +'<p class="mono" style="font-size:.88rem;margin-top:12px">Largest files:</p>'
    +largest.slice(0,10).map(function(f,i){return '<p class="mono" style="font-size:.86rem;margin:2px 0">'+(i+1)+'. '+esc(f.name)+' — '+fmtBytes(f.size)+"</p>";}).join(""));
  fileMsg("Done — analysed locally.",true);
}
function runFontPreview(f){
  fileBusy(true);fileMsg("Loading font…",true);
  var url=URL.createObjectURL(f),fam="b42font"+Date.now();
  var face;
  try{face=new FontFace(fam,"url("+url+")");}catch(e){fileBusy(false);fileMsg("This browser cannot load font files this way (FontFace API missing).",false);return;}
  face.load().then(function(loaded){
    document.fonts.add(loaded);
    fileBusy(false);
    function spec(size,weight,text){return '<p style="font-family:\''+fam+'\',sans-serif;font-size:'+size+'px;font-weight:'+weight+';margin:6px 0;line-height:1.25">'+esc(text)+"</p>";}
    b42Result('<p class="mono" style="font-size:.9rem">'+esc(f.name)+' · '+(f.size/1024).toFixed(1)+' KB — loaded for this tab only, not installed.</p>'
      +spec(44,700,"Quarterly warehouse report")
      +spec(30,400,"Pack my box with five dozen liquor jugs")
      +spec(20,400,"ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz")
      +spec(20,700,"0123456789 ₹ $ € £ % & @ #")
      +spec(15,400,"The quick brown fox jumps over the lazy dog — Snowflake credits, dbt models and Airflow DAGs at 0123456789."));
    fileMsg("Done — specimen rendered in your font.",true);
  }).catch(function(){fileBusy(false);fileMsg("That file could not be parsed as a font.",false);});
}
function runBatchRenameZip(files){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP library didn't load — check your connection and reload the page.",false);return;}
  var pat=(($("brPattern")&&$("brPattern").value)||"").trim();
  if(!pat){fileMsg("Enter a name pattern first, e.g. photo-{n} or {name}-copy.",false);return;}
  var start=parseInt(($("brStart")&&$("brStart").value)||"1",10)||1;
  fileBusy(true);fileMsg("Renaming into a ZIP…",true);
  var zip=new JSZip(),used={},lines=[];
  Array.prototype.forEach.call(files,function(f,i){
    var n=String(start+i).padStart(3,"0");
    var base=f.name.replace(/\.[^.]+$/,""),ext=f.name.indexOf(".")>0?"."+f.name.split(".").pop():"";
    var out=pat.replace(/\{n\}/g,n).replace(/\{name\}/g,base);
    if(!/\.[A-Za-z0-9]{1,6}$/.test(out))out+=ext;
    if(used[out]){out=out.replace(/(\.[^.]+)?$/,function(m){return "-"+n+(m||"");});}
    used[out]=1;
    zip.file(out,f);
    lines.push(f.name+"  →  "+out);
  });
  zip.generateAsync({type:"blob"}).then(function(zb){
    fileBusy(false);dlBlob(zb,"renamed-files.zip");
    b42Result(b42Pre(lines.join("\n")+"\n\n"+files.length+" renamed cop"+(files.length===1?"y":"ies")+" in renamed-files.zip — your originals on disk are untouched."));
    fileMsg("Done — the ZIP is ready: tap the green Download button below to save it.",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function runPptxPdf(f){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP library didn't load — check your connection and reload the page.",false);return;}
  if(typeof PDFLib==="undefined"){fileMsg("The PDF library didn't load — check your connection and reload the page.",false);return;}
  fileBusy(true);fileMsg("Reading the deck…",true);
  f.arrayBuffer().then(function(ab){return JSZip.loadAsync(ab);}).then(async function(zip){
    var names=Object.keys(zip.files).filter(function(n){return /^ppt\/slides\/slide\d+\.xml$/.test(n);}).sort(function(a,b){return parseInt(a.match(/\d+/)[0],10)-parseInt(b.match(/\d+/)[0],10);});
    if(!names.length)throw new Error("No slides found — is this really a .pptx file?");
    var doc=await PDFLib.PDFDocument.create();
    var font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
    var fontB=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
    function wrapText(t,maxCh){var words=t.split(/\s+/),lines=[],cur="";words.forEach(function(w){if((cur+" "+w).trim().length>maxCh&&cur){lines.push(cur);cur=w;}else cur=(cur?cur+" ":"")+w;});if(cur)lines.push(cur);return lines;}
    for(var si=0;si<names.length;si++){
      var xml=await zip.file(names[si]).async("string");
      var texts=[];var re=/<a:t>([^<]*)<\/a:t>/g,m;
      while((m=re.exec(xml))!==null){var tx=m[1].replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").trim();if(tx)texts.push(tx);}
      var page=doc.addPage([960,540]);
      page.drawRectangle({x:0,y:0,width:960,height:540,color:PDFLib.rgb(1,0.992,0.969)});
      var y=486;
      texts.forEach(function(tx,ti){
        var isTitle=ti===0,size=isTitle?30:17,fn=isTitle?fontB:font,maxCh=isTitle?44:88;
        wrapText(pdfSafeText(tx),maxCh).forEach(function(line){
          if(y<48)return;
          page.drawText(pdfSafeText(line).slice(0,110),{x:54,y:y,size:size,font:fn,color:PDFLib.rgb(0.15,0.1,0.05)});
          y-=size*1.45;
        });
        y-=isTitle?16:8;
      });
      page.drawText("Slide "+(si+1)+" of "+names.length,{x:54,y:24,size:10,font:font,color:PDFLib.rgb(0.55,0.48,0.4)});
    }
    var bytes=verifyPdfBytes(await doc.save());
    fileBusy(false);
    dlBlob(new Blob([bytes],{type:"application/pdf"}),"slides.pdf");
    b42Result(b42Pre(names.length+" slide(s) converted to slides.pdf — text-faithful: slide designs, images and animations do not carry over, as the tool states."));
    fileMsg("Done — slides.pdf is ready: tap the green Download button below to save it.",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function b42LoadVideo(f){
  return new Promise(function(res,rej){
    var url=URL.createObjectURL(f),video=document.createElement("video");
    video.src=url;video.muted=true;video.playsInline=true;video.preload="auto";
    video.addEventListener("loadedmetadata",function(){res({video:video,url:url});});
    video.onerror=function(){URL.revokeObjectURL(url);rej(new Error("That file could not be played as a video in this browser."));};
  });
}
function runVideoMode2(mode,files){
  var f=files[0];
  function fail(e){fileBusy(false);fileMsg(e.message||String(e),false);}
  if(mode==="vmeta"){
    b42LoadVideo(f).then(function(r){
      var v=r.video,dur=v.duration||0;
      var lines=["File: "+f.name,"Duration: "+dur.toFixed(1)+" s","Resolution: "+v.videoWidth+" × "+v.videoHeight,"Aspect ratio: "+(v.videoWidth/Math.max(1,v.videoHeight)).toFixed(3)+":1","Size: "+(f.size/1048576).toFixed(2)+" MB","Approx. bitrate: "+(dur?Math.round(f.size*8/dur/1000)+" kbps":"—")];
      function showFrame(){
        var cv=document.createElement("canvas");cv.width=v.videoWidth;cv.height=v.videoHeight;
        cv.getContext("2d").drawImage(v,0,0);
        fileBusy(false);URL.revokeObjectURL(r.url);
        b42Result(b42Pre(lines.join("\n")));
        var p=document.createElement("p");p.className="mono";p.style.fontSize=".88rem";p.textContent="Preview frame (~1 s in):";$("fileResult").appendChild(p);
        cv.style.width="100%";cv.style.borderRadius="12px";cv.style.border="2px solid var(--ink)";$("fileResult").appendChild(cv);
        fileMsg("Done — video read locally.",true);
      }
      v.addEventListener("seeked",function onS(){v.removeEventListener("seeked",onS);showFrame();});
      try{v.currentTime=Math.min(1,Math.max(0,dur-0.1));}catch(e){showFrame();}
    }).catch(fail);
    return;
  }
  if(mode==="thumbs"){
    fileMsg("Capturing thumbnails…",true);
    b42LoadVideo(f).then(function(r){
      var v=r.video,dur=v.duration||0;
      if(!dur){fail(new Error("Could not read this video's duration."));return;}
      var count=parseInt(($("vtCount")&&$("vtCount").value)||"9",10)||9;
      var cols=count<=6?3:4,rows=Math.ceil(count/cols);
      var cellW=320,cellH=Math.max(2,Math.round(320*v.videoHeight/Math.max(1,v.videoWidth)));
      var cv=document.createElement("canvas");cv.width=cols*cellW;cv.height=rows*cellH;var ctx=cv.getContext("2d");
      ctx.fillStyle="#171310";ctx.fillRect(0,0,cv.width,cv.height);
      var idx=0;
      function step(){
        if(idx>=count){
          fileBusy(false);URL.revokeObjectURL(r.url);
          cv.toBlob(function(b){
            if(b){var u=URL.createObjectURL(b);b42Result('<p class="mono" style="font-size:.9rem">'+count+' thumbnails across '+dur.toFixed(1)+' s · '+cv.width+'×'+cv.height+'</p><img src="'+u+'" alt="Thumbnail grid from your video" style="max-width:100%;border-radius:12px;border:2px solid var(--ink)"><div class="actions"><a class="act" style="text-decoration:none" href="'+u+'" download="thumbnails.png">Download grid PNG</a></div>');}
            fileMsg("Done — thumbnails captured locally.",true);
          },"image/png");
          return;
        }
        v.currentTime=Math.min(dur-0.05,(idx+0.5)*dur/count);
      }
      v.addEventListener("seeked",function(){
        var cx=(idx%cols)*cellW,cy=Math.floor(idx/cols)*cellH;
        ctx.drawImage(v,cx,cy,cellW,cellH);
        ctx.fillStyle="rgba(23,19,16,0.75)";ctx.fillRect(cx,cy+cellH-22,64,22);
        ctx.fillStyle="#fff";ctx.font="600 12px Arial, sans-serif";
        ctx.fillText(((idx+0.5)*dur/count).toFixed(1)+"s",cx+6,cy+cellH-7);
        idx++;fileMsg("Capturing thumbnail "+idx+" of "+count+"…",true);
        step();
      });
      step();
    }).catch(fail);
    return;
  }
  if(mode==="mute"){
    fileMsg("Re-encoding silently in real time — the clip plays once while it is captured…",true);
    recordVideoReencode(f,{mute:true,bitrate:4000000,mimes:["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm","video/mp4"]}).then(function(res){
      fileBusy(false);showVideoResult(res,f,"Silent copy — the audio track was not carried into this file at all.",res.mime.indexOf("mp4")>=0?"silent.mp4":"silent.webm");
      fileMsg("Done — silent copy ready below.",true);
    }).catch(fail);
    return;
  }
  if(mode==="extractaudio"){
    if(typeof MediaRecorder==="undefined"){fail(new Error("MediaRecorder is not available in this browser."));return;}
    fileMsg("Extracting audio in real time — the clip plays once while its soundtrack is captured…",true);
    var urlX=URL.createObjectURL(f),vX=document.createElement("video");
    vX.src=urlX;vX.playsInline=true;vX.preload="auto";
    vX.onerror=function(){fail(new Error("That file could not be played as a video in this browser."));};
    vX.addEventListener("loadedmetadata",function(){
      var stream=null;
      try{stream=vX.captureStream?vX.captureStream():(vX.mozCaptureStream?vX.mozCaptureStream():null);}catch(e){}
      if(!stream||!stream.getAudioTracks().length){URL.revokeObjectURL(urlX);fail(new Error("This browser could not expose the video's audio track — the file may have no audio, or the browser blocks track capture for it."));return;}
      var audioOnly=new MediaStream(stream.getAudioTracks());
      var mimeX=["audio/webm;codecs=opus","audio/webm","audio/mp4"].filter(function(m){return MediaRecorder.isTypeSupported(m);})[0];
      if(!mimeX){URL.revokeObjectURL(urlX);fail(new Error("This browser offers no audio codec for MediaRecorder."));return;}
      var recX=new MediaRecorder(audioOnly,{mimeType:mimeX}),chunksX=[];
      recX.ondataavailable=function(ev){if(ev.data&&ev.data.size)chunksX.push(ev.data);};
      recX.onstop=function(){
        URL.revokeObjectURL(urlX);
        var blob=new Blob(chunksX,{type:mimeX}),u=URL.createObjectURL(blob);
        fileBusy(false);
        b42Result('<p class="mono" style="font-size:.9rem">Soundtrack extracted · '+(blob.size/1024).toFixed(0)+' KB · '+esc(mimeX)+'</p><audio controls src="'+u+'" style="width:100%"></audio><div class="actions"><a class="act" style="text-decoration:none" href="'+u+'" download="soundtrack.webm">Download audio</a></div>');
        fileMsg("Done — soundtrack ready below.",true);
      };
      WIDGET.stops.push(function(){try{if(recX.state!=="inactive")recX.stop();}catch(e){}try{vX.pause();}catch(e){}});
      vX.addEventListener("ended",function(){if(recX.state!=="inactive")recX.stop();});
      recX.start(200);
      vX.play().catch(function(){fail(new Error("The browser blocked playback — click the page once and run again."));});
    });
    return;
  }
  /* crop / vrotate / vspeed — one transform recorder */
  var op=mode;
  fileMsg("Re-encoding in real time — the clip plays once while it is captured…",true);
  b42RecordTransform(f,op).then(function(res){
    fileBusy(false);
    var note={crop:"Cropped (centred) and re-encoded.",vrotate:"Transformed and re-encoded.",vspeed:"Speed changed and re-encoded."}[op]||"Re-encoded.";
    showVideoResult(res,f,note,res.mime.indexOf("mp4")>=0?"video.mp4":"video.webm");
    fileMsg("Done — new copy ready below.",true);
  }).catch(fail);
}
function b42RecordTransform(file,op){
  return new Promise(function(resolve,reject){
    if(typeof MediaRecorder==="undefined"){reject(new Error("MediaRecorder is not available in this browser — video re-encoding needs Chrome, Edge, Firefox or Safari 14.1+."));return;}
    var mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm","video/mp4"].filter(function(m){return MediaRecorder.isTypeSupported(m);})[0];
    if(!mime){reject(new Error("This browser offers no usable MediaRecorder video codec."));return;}
    var url=URL.createObjectURL(file),video=document.createElement("video");
    video.src=url;video.playsInline=true;video.preload="auto";video.volume=0.25;
    var settled=false;
    function fail(e){if(settled)return;settled=true;URL.revokeObjectURL(url);reject(e);}
    video.onerror=function(){fail(new Error("That file could not be played as a video in this browser."));};
    video.addEventListener("loadedmetadata",function(){
      var vw=video.videoWidth,vh=video.videoHeight;
      var sx=0,sy=0,sw=vw,sh=vh,rot=0,flipH=false,flipV=false,rate=1;
      if(op==="crop"){
        var ratio=parseFloat(($("vcrRatio")&&$("vcrRatio").value)||"1")||1;
        if(vw/vh>ratio){sw=Math.round(vh*ratio);sx=Math.round((vw-sw)/2);}
        else{sh=Math.round(vw/ratio);sy=Math.round((vh-sh)/2);}
      }
      if(op==="vrotate"){
        var vop=($("vrOp")&&$("vrOp").value)||"r90";
        if(vop==="r90")rot=90;else if(vop==="r180")rot=180;else if(vop==="r270")rot=270;
        else if(vop==="fliph")flipH=true;else if(vop==="flipv")flipV=true;
      }
      if(op==="vspeed"){rate=parseFloat(($("vsRate")&&$("vsRate").value)||"1.5")||1.5;video.playbackRate=rate;try{video.preservesPitch=true;video.mozPreservesPitch=true;video.webkitPreservesPitch=true;}catch(e){}}
      var swap=rot===90||rot===270;
      var W=Math.max(2,Math.round((swap?sh:sw)/2)*2),H=Math.max(2,Math.round((swap?sw:sh)/2)*2);
      var cv=document.createElement("canvas");cv.width=W;cv.height=H;var ctx=cv.getContext("2d");
      var stream=cv.captureStream(30);
      if(video.captureStream){try{var vs=video.captureStream();vs.getAudioTracks().forEach(function(t){stream.addTrack(t);});}catch(e){}}
      var rec;
      try{rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4000000});}catch(e){fail(e);return;}
      var chunks=[];
      rec.ondataavailable=function(ev){if(ev.data&&ev.data.size)chunks.push(ev.data);};
      var raf=0;
      function draw(){
        ctx.save();
        ctx.fillStyle="#000";ctx.fillRect(0,0,W,H);
        ctx.translate(W/2,H/2);
        if(rot)ctx.rotate(rot*Math.PI/180);
        if(flipH)ctx.scale(-1,1);if(flipV)ctx.scale(1,-1);
        ctx.drawImage(video,sx,sy,sw,sh,-sw/2,-sh/2,sw,sh);
        ctx.restore();
        if(!settled)raf=requestAnimationFrame(draw);
      }
      rec.onstop=function(){
        cancelAnimationFrame(raf);if(settled)return;settled=true;
        URL.revokeObjectURL(url);
        resolve({blob:new Blob(chunks,{type:mime}),mime:mime,w:W,h:H,secs:(video.duration||0)/rate});
      };
      function stopRec(){try{video.pause();}catch(e){}if(rec.state!=="inactive")rec.stop();}
      video.addEventListener("ended",stopRec);
      var watcher=setInterval(function(){
        if(settled){clearInterval(watcher);return;}
        if(video.duration&&video.currentTime>=video.duration-0.05){clearInterval(watcher);stopRec();}
      },150);
      WIDGET.stops.push(function(){clearInterval(watcher);cancelAnimationFrame(raf);try{if(rec.state!=="inactive")rec.stop();}catch(e){}try{video.pause();}catch(e){}});
      rec.start(200);draw();
      video.play().catch(function(){fail(new Error("The browser blocked playback — click the page once and run again."));});
    });
  });
}
function initWebcam(){
  var video=$("wCamVideo"),msg=$("wCamMsg");
  if(!video)return;
  var d={stream:null,rec:null,chunks:[]};WIDGET.data.webcam=d;
  function say(t){if(msg)msg.textContent=t;}
  function stopStream(){if(d.stream){d.stream.getTracks().forEach(function(t){t.stop();});d.stream=null;}}
  WIDGET.stops.push(function(){if(d.rec&&d.rec.state!=="inactive"){try{d.rec.stop();}catch(e){}}stopStream();});
  var openBtn=$("wCamOpen");
  if(openBtn)openBtn.addEventListener("click",function(){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){say("This browser cannot open a camera here.");return;}
    var wantAudio=!!$("wRecStart");
    navigator.mediaDevices.getUserMedia({video:true,audio:wantAudio}).then(function(st){
      d.stream=st;video.srcObject=st;video.hidden=false;video.play();
      openBtn.disabled=true;
      var snap=$("wCamSnap");if(snap)snap.disabled=false;
      var rs=$("wRecStart");if(rs)rs.disabled=false;
      say("Camera on — everything stays on this device.");
    }).catch(function(){say("Camera permission was denied — allow it in the browser prompt, then open the camera again.");});
  });
  var snapBtn=$("wCamSnap");
  if(snapBtn)snapBtn.addEventListener("click",function(){
    if(!d.stream||!video.videoWidth){say("The camera is not ready yet.");return;}
    var delay=parseInt(($("wCamDelay")&&$("wCamDelay").value)||"0",10)||0;
    snapBtn.disabled=true;
    function shoot(){
      var cv=document.createElement("canvas");cv.width=video.videoWidth;cv.height=video.videoHeight;
      cv.getContext("2d").drawImage(video,0,0);
      cv.toBlob(function(b){
        snapBtn.disabled=false;
        if(!b){say("That photo could not be captured.");return;}
        dlBlob(b,"webcam-photo.png");
        var u=URL.createObjectURL(b),shot=$("wCamShot");
        if(shot)shot.innerHTML='<img src="'+u+'" alt="Your webcam photo" style="max-width:100%;border-radius:12px;border:2px solid var(--ink)">';
        say("Photo taken — it is staged on the green Download bar below. Take another whenever you like.");
      },"image/png");
    }
    if(delay>0){var left=delay;say("Smile — photo in "+left+"…");var iv=setInterval(function(){left--;if(left<=0){clearInterval(iv);shoot();}else say("Smile — photo in "+left+"…");},1000);WIDGET.timers.push(iv);}
    else shoot();
  });
  var recStart=$("wRecStart"),recStop=$("wRecStop");
  if(recStart)recStart.addEventListener("click",function(){
    if(!d.stream){say("Open the camera first.");return;}
    if(typeof MediaRecorder==="undefined"){say("MediaRecorder is not available in this browser.");return;}
    d.chunks=[];
    try{d.rec=new MediaRecorder(d.stream);}catch(e){say("This browser could not start recording: "+(e.message||e));return;}
    d.rec.ondataavailable=function(ev){if(ev.data&&ev.data.size)d.chunks.push(ev.data);};
    d.rec.onstop=function(){
      var blob=new Blob(d.chunks,{type:d.rec.mimeType||"video/webm"});
      dlBlob(blob,"webcam-recording.webm");
      say("Recording saved — it is staged on the green Download bar below ("+(blob.size/1048576).toFixed(2)+" MB).");
      if(recStart)recStart.disabled=false;if(recStop)recStop.disabled=true;
    };
    d.rec.start(200);
    recStart.disabled=true;if(recStop)recStop.disabled=false;
    say("Recording… press Stop & save when you are done.");
  });
  if(recStop)recStop.addEventListener("click",function(){if(d.rec&&d.rec.state!=="inactive")d.rec.stop();});
}
var ROUTE_SYNCING=false;
function syncRoute(){
  /* file:// has no server to resolve /tool/<id>. Keep the local file URL. */
  if(location.protocol==="file:")return;
  var r=currentRoute();
  var hashLeft=location.hash&&location.hash.indexOf("#/")===0&&location.hash!=="#/";
  if(locKey()===r&&!hashLeft)return;
  ROUTE_SYNCING=true;
  try{history.replaceState({sp:1},"",r);}catch(e){}
  ROUTE_SYNCING=false;
}
function applyRoute(finalPass){
  var raw=readRouteRaw();
  var qpos=raw.indexOf("?");
  var h=raw;
  if(qpos>=0){ROUTEQ=parseRouteQuery(raw.slice(qpos+1));h=raw.slice(0,qpos);}
  var parts=h.split("/").filter(function(x){return x.length;});
  /* Tools and auto-articles registered by later scripts are not in TOOLS yet.
     Hold the URL so the next boot pass can open them instead of rewriting Home. */
  var holdUrl=false;
  NAVRESTORING=true;
  try{
    if(!parts.length)goHome();
    else if(parts[0]==="tool"&&parts[1]){
      if(typeof toolById==="function"&&toolById(parts[1]))gotoTool(parts[1]);
      else if(finalPass)goHome();
      else holdUrl=true;
    }
    else if(parts[0]==="categories")openCategories();
    else if(parts[0]==="blog"&&parts[1]){
      if(typeof articleBySlug==="function"&&articleBySlug(parts[1]))openArticle(parts[1]);
      else if(finalPass)openArticle(parts[1]);
      else holdUrl=true;
    }
    else if(parts[0]==="blog")openBlog();
    else if(parts[0]==="discovery")openDiscovery();
    else if(parts[0]==="directory")openDirectory();
    else if(parts[0]==="search")openSearch();
    else if(parts[0]==="settings")openSettings();
    else if(parts[0]==="recent")openLibrary("recent");
    else if(parts[0]==="favorites"||parts[0]==="favourites")openLibrary("fav");
    else if(parts[0]==="library")openLibrary(parts[1]==="fav"||parts[1]==="favorites"||parts[1]==="favourites"?"fav":"recent");
    else if(parts[0]==="page"&&parts[1]&&typeof PAGES!=="undefined"&&PAGES[parts[1]])openPage(parts[1]);
    else if(parts[0]&&!RESERVED_ROUTE[parts[0]]&&parts[0].indexOf(".")<0&&typeof SLUG2CAT!=="undefined"&&SLUG2CAT[parts[0]])openCategory(SLUG2CAT[parts[0]]);
    else goHome();
  }finally{NAVRESTORING=false;}
  if(!holdUrl&&typeof syncNav==="function")syncNav();
}
window.addEventListener("popstate",function(){
  if(ROUTE_SYNCING)return;
  applyRoute(true);
});
window.addEventListener("hashchange",function(){
  if(ROUTE_SYNCING)return;
  if(location.hash.indexOf("#/")===0)applyRoute(true);
});
document.addEventListener("click",function(e){
  if(!SHARE_FILES_OK)return;
  if(!(window.matchMedia&&window.matchMedia("(pointer: coarse)").matches))return;
  var t=e.target;
  if(!t||typeof t.closest!=="function")return;
  var a=t.closest('a[download]');
  if(!a)return;
  var href=a.getAttribute("href")||"";
  if(href.indexOf("blob:")!==0)return;
  e.preventDefault();
  var name=a.getAttribute("download")||"download";
  fetch(href).then(function(r){return r.blob();}).then(function(b){
    var f=new File([b],name,{type:b.type||"application/octet-stream"});
    if(navigator.canShare&&navigator.canShare({files:[f]}))return navigator.share({files:[f],title:name});
    throw new Error("share-unsupported");
  }).catch(function(err){
    if(err&&err.name==="AbortError")return;
    toast("That save was blocked here — the staged Download / Share buttons in the green bar are the reliable path.");
  });
},true);
if($("statTools"))$("statTools").textContent=TOOLS.length;
if($("statTools2"))$("statTools2").textContent=TOOLS.length;
if($("statTools3"))$("statTools3").textContent=TOOLS.length;
if($("statDir"))$("statDir").textContent=DIR.length;
if($("statDir3"))$("statDir3").textContent=DIR.length;
renderToolList();
selectTool("json-format");
renderChips();
renderDir();
renderChrome();
buildDropzones();
wireHomeDrop();
if(routeNeedsApply())applyRoute(false);
else if(typeof updateSiteMeta==="function")updateSiteMeta();
if($("statTools4"))$("statTools4").textContent=TOOLS.length;
if($("statTools5"))$("statTools5").textContent=TOOLS.length;
if($("mTools"))$("mTools").textContent=TOOLS.length;
if($("mCats"))$("mCats").textContent=toolCats().length;
if($("mDir"))$("mDir").textContent=DIR.length;
if($("mAi"))$("mAi").textContent=TOOLS.filter(function(t){return t.cat==="AI Tools";}).length;
renderFavs();
var sideToggleEl=$("sideToggle");
if(sideToggleEl)sideToggleEl.addEventListener("click",function(){
  var sb=document.querySelector(".sidebar"),open=sb.classList.toggle("open");
  sideToggleEl.setAttribute("aria-expanded",open?"true":"false");
});