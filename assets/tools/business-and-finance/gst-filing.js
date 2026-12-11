/* Stackpile tool: gst-filing (Business & Finance). Loaded on demand by assets/js/tool-lazy.js.
   GST filing preparation aid that runs entirely in this tab: enter or import
   invoices (CSV / JSON / pasted lines / OCR from an invoice image), review them
   in an editable table, catch duplicates, GSTIN checksum errors and tax-maths
   mismatches, then export GSTR-1 style B2B and B2C sheets (Excel/CSV) and a
   GSTR-3B style summary. Prep only: it does not file anything, and every figure
   must be verified against your books and the GST portal before filing.
   Nothing is stored. Pure helpers on window.__BIZ5.gstFiling for headless tests. */
"use strict";
(function(){
function r2(x){return Math.round((+x||0)*100)/100;}
function inr(x){return "₹"+r2(x).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
var STATES={"01":"Jammu & Kashmir","02":"Himachal Pradesh","03":"Punjab","04":"Chandigarh","05":"Uttarakhand","06":"Haryana","07":"Delhi","08":"Rajasthan","09":"Uttar Pradesh","10":"Bihar","11":"Sikkim","12":"Arunachal Pradesh","13":"Nagaland","14":"Manipur","15":"Mizoram","16":"Tripura","17":"Meghalaya","18":"Assam","19":"West Bengal","20":"Jharkhand","21":"Odisha","22":"Chhattisgarh","23":"Madhya Pradesh","24":"Gujarat","25":"Daman & Diu","26":"Dadra & Nagar Haveli and Daman & Diu","27":"Maharashtra","28":"Andhra Pradesh (old)","29":"Karnataka","30":"Goa","31":"Lakshadweep","32":"Kerala","33":"Tamil Nadu","34":"Puducherry","35":"Andaman & Nicobar Islands","36":"Telangana","37":"Andhra Pradesh","38":"Ladakh","97":"Other Territory","99":"Centre Jurisdiction"};
function gstinCheckChar(first14){
  var chars="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ",sum=0,factor=1,i,p;
  for(i=0;i<14;i++){p=chars.indexOf(first14[i])*factor;sum+=Math.floor(p/36)+(p%36);factor=factor===1?2:1;}
  return chars[(36-(sum%36))%36];
}
function validateGstin(raw){
  var g=String(raw||"").trim().toUpperCase();
  if(!g)return {ok:false,empty:true,msg:"No GSTIN."};
  if(g.length!==15)return {ok:false,msg:"GSTIN must be 15 characters, this one has "+g.length+"."};
  if(!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g))return {ok:false,msg:"GSTIN format looks wrong."};
  if(!STATES[g.slice(0,2)])return {ok:false,msg:"Unknown GST state code "+g.slice(0,2)+"."};
  var want=gstinCheckChar(g.slice(0,14));
  if(g[14]!==want)return {ok:false,msg:"GSTIN check character mismatch (expected "+want+")."};
  return {ok:true,state:g.slice(0,2),msg:"Valid GSTIN ("+STATES[g.slice(0,2)]+")."};
}
function blankRow(){return {number:"",date:"",buyer:"",gstin:"",pos:"",taxable:0,rate:18,cgst:0,sgst:0,igst:0,value:0};}
function isB2B(row){return !!(row.gstin||"").trim()&&String(row.gstin).trim().toUpperCase()!=="URD";}
function expectedTax(row,sellerState){
  var tax=r2((+row.taxable||0)*(+row.rate||0)/100);
  var pos=row.pos||(validateGstin(row.gstin).state||"");
  var intra=!!sellerState&&!!pos&&sellerState===pos;
  return {tax:tax,intra:intra,cgst:intra?r2(tax/2):0,sgst:intra?r2(tax-r2(tax/2)):0,igst:intra?0:tax,
    value:r2((+row.taxable||0)+tax)};
}
function validateRows(rows,sellerState){
  var seen={},out=[];
  rows.forEach(function(row,i){
    var issues=[];
    if(!(row.number||"").trim())issues.push("Invoice number is blank.");
    var key=(row.number||"").trim().toUpperCase()+"|"+(row.gstin||"").trim().toUpperCase();
    if((row.number||"").trim()){
      if(seen[key]!==undefined)issues.push("Possible duplicate of row "+(seen[key]+1)+" (same invoice number and buyer GSTIN).");
      else seen[key]=i;
    }
    if(isB2B(row)){
      var v=validateGstin(row.gstin);
      if(!v.ok)issues.push("Buyer GSTIN: "+v.msg);
    }
    if(!(+row.taxable>0))issues.push("Taxable value is zero or blank.");
    var exp=expectedTax(row,sellerState);
    var charged=r2((+row.cgst||0)+(+row.sgst||0)+(+row.igst||0));
    if(Math.abs(charged-exp.tax)>1)
      issues.push("Tax charged "+inr(charged)+" does not match "+row.rate+"% of taxable "+inr(row.taxable)+" = "+inr(exp.tax)+".");
    if(exp.intra&&(+row.igst||0)>0)issues.push("Place of supply is in your state, so IGST should normally be CGST + SGST instead.");
    if(!exp.intra&&((+row.cgst||0)>0||(+row.sgst||0)>0)&&sellerState&&(row.pos||validateGstin(row.gstin).state))
      issues.push("Place of supply is outside your state, so CGST/SGST should normally be IGST instead.");
    if(+row.value>0&&Math.abs(+row.value-exp.value)>1)
      issues.push("Invoice value "+inr(row.value)+" does not equal taxable + tax = "+inr(exp.value)+".");
    out.push({index:i,b2b:isB2B(row),issues:issues,expected:exp});
  });
  return out;
}
function summarise(rows,sellerState){
  var s={count:rows.length,taxable:0,cgst:0,sgst:0,igst:0,tax:0,value:0,
    b2b:{count:0,taxable:0,tax:0},b2c:{count:0,taxable:0,tax:0},byRate:{}};
  rows.forEach(function(row){
    var tax=r2((+row.cgst||0)+(+row.sgst||0)+(+row.igst||0));
    var val=+row.value>0?+row.value:r2((+row.taxable||0)+tax);
    s.taxable=r2(s.taxable+(+row.taxable||0));s.cgst=r2(s.cgst+(+row.cgst||0));
    s.sgst=r2(s.sgst+(+row.sgst||0));s.igst=r2(s.igst+(+row.igst||0));
    s.tax=r2(s.tax+tax);s.value=r2(s.value+val);
    var bucket=isB2B(row)?s.b2b:s.b2c;
    bucket.count++;bucket.taxable=r2(bucket.taxable+(+row.taxable||0));bucket.tax=r2(bucket.tax+tax);
    var k=String(+row.rate||0);
    if(!s.byRate[k])s.byRate[k]={rate:+row.rate||0,taxable:0,cgst:0,sgst:0,igst:0,tax:0};
    s.byRate[k].taxable=r2(s.byRate[k].taxable+(+row.taxable||0));
    s.byRate[k].cgst=r2(s.byRate[k].cgst+(+row.cgst||0));
    s.byRate[k].sgst=r2(s.byRate[k].sgst+(+row.sgst||0));
    s.byRate[k].igst=r2(s.byRate[k].igst+(+row.igst||0));
    s.byRate[k].tax=r2(s.byRate[k].tax+tax);
  });
  s.byRate=Object.keys(s.byRate).map(function(k){return s.byRate[k];}).sort(function(a,b){return a.rate-b.rate;});
  return s;
}
function gstr1Rows(rows,which){
  var head=["Invoice number","Invoice date","Buyer name","Buyer GSTIN","Place of supply","Taxable value","GST rate %","CGST","SGST","IGST","Invoice value"];
  var body=rows.filter(function(r){return which==="b2b"?isB2B(r):!isB2B(r);}).map(function(r){
    var tax=r2((+r.cgst||0)+(+r.sgst||0)+(+r.igst||0));
    return [r.number,r.date,r.buyer,isB2B(r)?String(r.gstin).toUpperCase():"URD",
      (r.pos||validateGstin(r.gstin).state||"")+" "+(STATES[r.pos||validateGstin(r.gstin).state]||""),
      r2(r.taxable),+r.rate||0,r2(r.cgst),r2(r.sgst),r2(r.igst),
      +r.value>0?r2(r.value):r2((+r.taxable||0)+tax)];
  });
  return [head].concat(body);
}
function gstr3bRows(rows,period){
  var s=summarise(rows);
  return [["GSTR-3B style summary (prep aid - verify before filing)"],["Return period",period||""],
    ["","Taxable value","CGST","SGST","IGST","Total tax"],
    ["3.1(a) Outward taxable supplies",s.taxable,s.cgst,s.sgst,s.igst,s.tax],
    ["of which B2B",s.b2b.taxable,"","","",s.b2b.tax],
    ["of which B2C",s.b2c.taxable,"","","",s.b2c.tax],
    [],["Rate-wise","Taxable value","CGST","SGST","IGST","Total tax"]]
    .concat(s.byRate.map(function(b){return [b.rate+"%",b.taxable,b.cgst,b.sgst,b.igst,b.tax];}))
    .concat([[],["Invoice count",s.count],["Total invoice value",s.value]]);
}
function parseCsv(text){
  var rows=[],row=[],cur="",q=false,i,c;
  for(i=0;i<text.length;i++){c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=c;}
    else if(c==='"')q=true;
    else if(c===','){row.push(cur);cur="";}
    else if(c==='\n'){row.push(cur);rows.push(row);row=[];cur="";}
    else if(c!=='\r')cur+=c;
  }
  if(cur!==""||row.length){row.push(cur);rows.push(row);}
  return rows.filter(function(r){return r.some(function(x){return String(x).trim();});});
}
function rowsFromCsv(text){
  var grid=parseCsv(text);
  if(!grid.length)throw new Error("That CSV has no rows.");
  var head=grid[0].map(function(h){return String(h).trim().toLowerCase();});
  function col(names){for(var i=0;i<head.length;i++)for(var j=0;j<names.length;j++)if(head[i].indexOf(names[j])>=0)return i;return -1;}
  var hasHeader=col(["invoice","gstin","taxable"])>=0;
  var idx=hasHeader?{
    number:col(["invoice no","invoice number","invoice","inv"]),date:col(["date"]),
    buyer:col(["buyer","customer","party","name"]),gstin:col(["gstin"]),
    pos:col(["place of supply","pos","state"]),taxable:col(["taxable"]),
    rate:col(["rate"]),cgst:col(["cgst"]),sgst:col(["sgst"]),igst:col(["igst"]),
    value:col(["invoice value","total","value"])}
    :{number:0,date:1,buyer:2,gstin:3,pos:4,taxable:5,rate:6,cgst:7,sgst:8,igst:9,value:10};
  if(idx.taxable<0)throw new Error("Could not find a Taxable value column. Use headers like: Invoice number, Date, Buyer, GSTIN, Place of supply, Taxable, Rate, CGST, SGST, IGST, Invoice value.");
  function num(v){return parseFloat(String(v==null?"":v).replace(/[₹,]/g,""))||0;}
  return grid.slice(hasHeader?1:0).map(function(r){
    function get(k){return idx[k]>=0?String(r[idx[k]]==null?"":r[idx[k]]).trim():"";}
    var pos=get("pos");var m=/^(\d{2})\b/.exec(pos);if(m)pos=m[1];
    else{var code=Object.keys(STATES).filter(function(k){return STATES[k].toLowerCase()===pos.toLowerCase();})[0];pos=code||"";}
    return {number:get("number"),date:get("date"),buyer:get("buyer"),gstin:get("gstin").toUpperCase(),
      pos:pos,taxable:num(get("taxable")),rate:num(get("rate")),cgst:num(get("cgst")),
      sgst:num(get("sgst")),igst:num(get("igst")),value:num(get("value"))};
  }).filter(function(r){return r.number||r.taxable;});
}
function rowsFromPipe(text,sellerState){
  return text.split("\n").filter(function(l){return l.trim();}).map(function(l){
    var p=l.split("|").map(function(x){return x.trim();});
    var row=blankRow();
    row.number=p[0]||"";row.gstin=(p[1]||"").toUpperCase();row.taxable=parseFloat(p[2])||0;row.rate=parseFloat(p[3])||0;
    var v=validateGstin(row.gstin);row.pos=v.state||sellerState||"";
    var exp=expectedTax(row,sellerState);
    row.cgst=exp.cgst;row.sgst=exp.sgst;row.igst=exp.igst;row.value=exp.value;
    return row;
  });
}
function extractFromOcrText(text){
  var row=blankRow(),notes=[];
  var g=/\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/.exec(text.toUpperCase());
  if(g){row.gstin=g[0];row.pos=g[0].slice(0,2);notes.push("GSTIN "+g[0]);}
  var inv=/(?:invoice|inv|bill)\s*(?:no\.?|number|#)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-\/]{2,})/i.exec(text);
  if(inv){row.number=inv[1];notes.push("invoice number "+inv[1]);}
  var amounts=[];
  var re=/(?:₹|rs\.?|inr)?\s*([0-9]{1,3}(?:,[0-9]{2,3})+(?:\.[0-9]{1,2})?|[0-9]+\.[0-9]{2})/gi,m;
  while((m=re.exec(text))){var v=parseFloat(m[1].replace(/,/g,""));if(v>0)amounts.push(v);}
  amounts.sort(function(a,b){return b-a;});
  if(amounts.length){row.value=amounts[0];notes.push("largest amount "+inr(amounts[0])+" taken as invoice value - verify");}
  var rate=/(?:gst|igst|cgst|sgst)[^\d%]{0,12}(\d{1,2})\s*%/i.exec(text);
  if(rate){row.rate=parseFloat(rate[1]);notes.push("rate "+row.rate+"%");}
  if(row.value&&row.rate)row.taxable=r2(row.value/(1+row.rate/100));
  return {row:row,notes:notes};
}
if(typeof window!=="undefined"){window.__BIZ5=window.__BIZ5||{};window.__BIZ5.gstFiling={validateGstin:validateGstin,validateRows:validateRows,summarise:summarise,gstr1Rows:gstr1Rows,gstr3bRows:gstr3bRows,rowsFromCsv:rowsFromCsv,rowsFromPipe:rowsFromPipe,extractFromOcrText:extractFromOcrText,expectedTax:expectedTax,isB2B:isB2B};}

var S={rows:[],sellerGstin:"",sellerState:"",period:""};
function demoRows(){
  S.sellerGstin="36ABCDE1234F1Z1";S.sellerState="36";S.period="Demo period";
  return [
    {number:"DEMO-001",date:"2026-11-05",buyer:"Sample Client LLP (demo)",gstin:"29ABCDE1234F1ZW",pos:"29",taxable:50000,rate:18,cgst:0,sgst:0,igst:9000,value:59000},
    {number:"DEMO-002",date:"2026-11-09",buyer:"Walk-in customer (demo)",gstin:"",pos:"36",taxable:1200,rate:5,cgst:30,sgst:30,igst:0,value:1260},
    {number:"DEMO-003",date:"2026-11-14",buyer:"Example Retail (demo)",gstin:"36ABCDE1234F1Z1",pos:"36",taxable:20000,rate:18,cgst:1800,sgst:1800,igst:0,value:23600}];
}
function stateOptions(sel){
  return '<option value="">— state —</option>'+Object.keys(STATES).sort().map(function(k){
    return '<option value="'+k+'"'+(k===sel?" selected":"")+">"+k+" · "+esc(STATES[k])+"</option>";}).join("");
}
function buildUI(root){
  root.innerHTML=
  '<style>'
  +'#gfRoot{box-sizing:border-box;max-width:100%}#gfRoot *{box-sizing:border-box}'
  +'#gfRoot .gf-note{background:var(--panel-2);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:10px 0;font-size:.92rem}'
  +'#gfRoot .gf-warnbox{background:var(--panel);border:2px solid var(--accent);border-radius:12px;padding:10px 12px;margin:10px 0;font-size:.92rem}'
  +'#gfRoot .gf-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}'
  +'#gfRoot input,#gfRoot select,#gfRoot textarea{width:100%;max-width:100%}'
  +'#gfRoot .gf-card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px;margin:10px 0}'
  +'#gfRoot .gf-tablewrap{overflow-x:auto;border:1px solid var(--line);border-radius:12px}'
  +'#gfRoot table{border-collapse:collapse;width:100%;font-size:.88rem;min-width:980px}'
  +'#gfRoot th,#gfRoot td{border-bottom:1px solid var(--line);padding:5px;text-align:left;vertical-align:top}'
  +'#gfRoot td input,#gfRoot td select{min-width:76px;padding:5px}'
  +'#gfRoot .gf-actions{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;align-items:center}'
  +'#gfRoot .gf-actions button{min-height:48px}'
  +'#gfRoot .gf-msg{font-size:.9rem;margin:6px 0}#gfRoot .gf-ok{color:var(--ok);font-weight:700}#gfRoot .gf-err{color:var(--err);font-weight:700}#gfRoot .gf-warn{color:var(--warn);font-weight:700}'
  +'#gfRoot tr.gf-bad{background:var(--accent-soft)}'
  +'</style>'
  +'<p class="gf-warnbox"><strong>Prep aid only — verify before filing.</strong> This tool summarises the invoices you enter and exports GSTR-1 style B2B/B2C sheets and a GSTR-3B style summary. It does not file anything, does not connect to the GST portal, and does not decide your rates: the rate on each row is the rate you select or import. Cross-check every figure with your books and the portal.</p>'
  +'<p class="gf-note"><strong>How to use:</strong> set your GSTIN and return period, then add invoices by typing rows, importing CSV or JSON, pasting pipe lines, or extracting a row from an invoice image. Fix anything the review flags, then export.</p>'
  +'<div class="gf-grid">'
  +'<div><label class="f" for="gfSellerGstin">Your (seller) GSTIN</label><input type="text" id="gfSellerGstin" value="'+esc(S.sellerGstin)+'" placeholder="15 characters"></div>'
  +'<div><label class="f" for="gfSellerState">Your state</label><select id="gfSellerState">'+stateOptions(S.sellerState)+'</select></div>'
  +'<div><label class="f" for="gfPeriod">Return period</label><input type="text" id="gfPeriod" value="'+esc(S.period)+'" placeholder="e.g. November 2026"></div>'
  +'</div><p class="gf-msg" id="gfSellerMsg" aria-live="polite"></p>'
  +'<div class="gf-actions"><button type="button" class="act2" id="gfDemo">Load fictional demo invoices</button>'
  +'<button type="button" class="act2" id="gfAddRow">+ Add invoice row</button>'
  +'<button type="button" class="act2" id="gfAutoTax">Fill tax split from rate</button></div>'
  +'<div class="gf-card"><h3 style="margin:4px 0">Import</h3>'
  +'<div class="gf-actions">'
  +'<label class="act2" for="gfCsv" style="cursor:pointer;display:inline-flex;align-items:center;padding:0 14px;min-height:48px">Import CSV</label><input type="file" id="gfCsv" accept=".csv,text/csv" hidden>'
  +'<label class="act2" for="gfJson" style="cursor:pointer;display:inline-flex;align-items:center;padding:0 14px;min-height:48px">Import JSON</label><input type="file" id="gfJson" accept=".json,application/json" hidden>'
  +'<label class="act2" for="gfOcr" style="cursor:pointer;display:inline-flex;align-items:center;padding:0 14px;min-height:48px">Extract row from invoice image (OCR)</label><input type="file" id="gfOcr" accept="image/*" hidden>'
  +'</div>'
  +'<label class="f" for="gfPaste">Or paste lines: Invoice | Buyer GSTIN (or URD) | Taxable | Rate</label>'
  +'<textarea id="gfPaste" rows="3" placeholder="INV-001 | 29ABCDE1234F1ZW | 50000 | 18"></textarea>'
  +'<div class="gf-actions"><button type="button" class="act2" id="gfPasteBtn">Add pasted lines</button></div>'
  +'<p class="gf-msg">CSV headers understood: Invoice number, Date, Buyer, GSTIN, Place of supply, Taxable, Rate, CGST, SGST, IGST, Invoice value. OCR reads the image on this device and adds one draft row — always review extracted values before trusting them.</p></div>'
  +'<div class="gf-tablewrap"><table aria-label="Invoices to review"><thead><tr>'
  +["#","Invoice no","Date","Buyer","Buyer GSTIN","Place of supply","Taxable ₹","Rate %","CGST ₹","SGST ₹","IGST ₹","Invoice value ₹","Type",""].map(function(h){return "<th>"+h+"</th>";}).join("")
  +'</tr></thead><tbody id="gfRows"></tbody></table></div>'
  +'<div class="gf-card" id="gfReview"></div>'
  +'<div class="gf-card" id="gfSummary"></div>'
  +'<div class="gf-actions">'
  +'<button type="button" class="act" id="gfXlsx">Download Excel (GSTR-1 B2B + B2C + 3B)</button>'
  +'<button type="button" class="act2" id="gfB2bCsv">GSTR-1 B2B CSV</button>'
  +'<button type="button" class="act2" id="gfB2cCsv">GSTR-1 B2C CSV</button>'
  +'<button type="button" class="act2" id="gf3bCsv">GSTR-3B summary CSV</button>'
  +'<button type="button" class="act2" id="gfJsonOut">JSON backup</button>'
  +'</div><p class="gf-msg" id="gfMsg" aria-live="polite"></p>';
  wire(root);
  renderAll(root);
}
function renderAll(root){
  var checks=validateRows(S.rows,S.sellerState);
  var tbody=root.querySelector("#gfRows");
  if(tbody)tbody.innerHTML=S.rows.length?S.rows.map(function(r,i){
    function inp(f,type){return '<input data-i="'+i+'" data-f="'+f+'" type="'+(type||"text")+'" value="'+esc(r[f])+'" aria-label="Row '+(i+1)+' '+f+'">';}
    return '<tr class="'+(checks[i].issues.length?"gf-bad":"")+'"><td>'+(i+1)+"</td>"
      +"<td>"+inp("number")+"</td><td>"+inp("date","date")+"</td><td>"+inp("buyer")+"</td><td>"+inp("gstin")+"</td>"
      +'<td><select data-i="'+i+'" data-f="pos" aria-label="Row '+(i+1)+' place of supply">'+stateOptions(r.pos)+"</select></td>"
      +"<td>"+inp("taxable","number")+"</td><td>"+inp("rate","number")+"</td>"
      +"<td>"+inp("cgst","number")+"</td><td>"+inp("sgst","number")+"</td><td>"+inp("igst","number")+"</td>"
      +"<td>"+inp("value","number")+"</td><td>"+(checks[i].b2b?"B2B":"B2C")+"</td>"
      +'<td><button type="button" class="act2" data-del="'+i+'" aria-label="Remove row '+(i+1)+'">✕</button></td></tr>';
  }).join(""):'<tr><td colspan="14">No invoices yet — add a row, import a file, paste lines, or load the fictional demo.</td></tr>';
  var bad=checks.filter(function(c){return c.issues.length;});
  var rev=root.querySelector("#gfReview");
  if(rev)rev.innerHTML="<h3 style='margin:4px 0'>Review</h3>"
    +(S.rows.length===0?"<p class='gf-msg'>Nothing to review yet.</p>"
      :bad.length===0?"<p class='gf-ok'>✅ All "+S.rows.length+" row(s) pass duplicate, GSTIN checksum and tax-maths checks.</p>"
      :"<p class='gf-err'>⚠️ "+bad.length+" of "+S.rows.length+" row(s) need attention:</p><ul>"
        +bad.map(function(c){return "<li>Row "+(c.index+1)+" ("+esc(S.rows[c.index].number||"no number")+"): "+c.issues.map(esc).join(" ")+"</li>";}).join("")+"</ul>");
  var s=summarise(S.rows),sum=root.querySelector("#gfSummary");
  if(sum)sum.innerHTML="<h3 style='margin:4px 0'>Summary"+(S.period?" — "+esc(S.period):"")+"</h3>"
    +"<p class='gf-msg'><strong>"+s.count+" invoice(s) · Taxable "+inr(s.taxable)+" · CGST "+inr(s.cgst)+" · SGST "+inr(s.sgst)+" · IGST "+inr(s.igst)+" · Invoice value "+inr(s.value)+"</strong><br>"
    +"B2B: "+s.b2b.count+" invoice(s), taxable "+inr(s.b2b.taxable)+", tax "+inr(s.b2b.tax)
    +" · B2C: "+s.b2c.count+" invoice(s), taxable "+inr(s.b2c.taxable)+", tax "+inr(s.b2c.tax)+"<br>"
    +s.byRate.map(function(b){return b.rate+"%: taxable "+inr(b.taxable)+", tax "+inr(b.tax);}).join(" · ")
    +"</p><p class='gf-msg'>GSTR-3B style 3.1(a) outward taxable supplies: taxable "+inr(s.taxable)+", CGST "+inr(s.cgst)+", SGST "+inr(s.sgst)+", IGST "+inr(s.igst)+". Verify before filing.</p>";
  var sv=validateGstin(S.sellerGstin),sm=root.querySelector("#gfSellerMsg");
  if(sm)sm.innerHTML=S.sellerGstin?("<span class='"+(sv.ok?"gf-ok":"gf-err")+"'>"+esc(sv.msg)+"</span>"):"";
  ["gfXlsx","gfB2bCsv","gfB2cCsv","gf3bCsv","gfJsonOut","gfAutoTax"].forEach(function(id){
    var b=root.querySelector("#"+id);if(!b)return;
    b.disabled=S.rows.length===0;
    b.title=S.rows.length===0?"Add or import at least one invoice first.":"";
  });
}
function msg(root,text,cls){var m=root.querySelector("#gfMsg");if(m){m.textContent=text;m.className="gf-msg "+(cls||"");}}
function csvOf(rows){
  return rows.map(function(r){return r.map(function(v){
    v=v==null?"":String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}).join(",");}).join("\n");
}
function summaryText(){
  var s=summarise(S.rows),checks=validateRows(S.rows,S.sellerState);
  var bad=checks.filter(function(c){return c.issues.length;});
  var out=["GST FILING PREP SUMMARY"+(S.period?" — "+S.period:""),"Prep only - verify before filing.","",
    "Invoices: "+s.count+" (B2B "+s.b2b.count+", B2C "+s.b2c.count+")",
    "Taxable value: "+inr(s.taxable),"CGST: "+inr(s.cgst),"SGST: "+inr(s.sgst),"IGST: "+inr(s.igst),
    "Total tax: "+inr(s.tax),"Invoice value: "+inr(s.value),"","By rate:"];
  s.byRate.forEach(function(b){out.push("  "+b.rate+"% - taxable "+inr(b.taxable)+", tax "+inr(b.tax));});
  out.push("",bad.length?("Review: "+bad.length+" row(s) flagged - fix them in the table above."):"Review: all rows pass duplicate, checksum and tax-maths checks.");
  return out.join("\n");
}
function wire(root){
  root.addEventListener("input",function(e){
    var el=e.target;
    if(el.id==="gfSellerGstin"){S.sellerGstin=el.value;
      var v=validateGstin(el.value);
      if(v.ok&&!S.sellerState){S.sellerState=v.state;var sel=root.querySelector("#gfSellerState");if(sel)sel.value=v.state;}
      renderAll(root);return;}
    if(el.id==="gfSellerState"){S.sellerState=el.value;renderAll(root);return;}
    if(el.id==="gfPeriod"){S.period=el.value;renderAll(root);return;}
    if(el.hasAttribute&&el.hasAttribute("data-i")){
      var i=+el.getAttribute("data-i"),f=el.getAttribute("data-f");
      S.rows[i][f]=["taxable","rate","cgst","sgst","igst","value"].indexOf(f)>=0?(parseFloat(el.value)||0):el.value;
      renderAll(root);
      var again=root.querySelector('[data-i="'+i+'"][data-f="'+f+'"]');
      if(again&&document.activeElement!==again){again.focus();var v=again.value;again.value="";again.value=v;}
    }
  });
  root.addEventListener("click",function(e){
    var del=e.target.closest("[data-del]");
    if(del){S.rows.splice(+del.getAttribute("data-del"),1);renderAll(root);}
  });
  root.addEventListener("change",function(e){
    var el=e.target,file=el.files&&el.files[0];
    if(!file)return;
    if(el.id==="gfCsv"){
      file.text().then(function(txt){
        try{var rows=rowsFromCsv(txt);S.rows=S.rows.concat(rows);renderAll(root);
          msg(root,"Imported "+rows.length+" invoice row(s) from CSV. Review the flagged rows before exporting.","gf-ok");
        }catch(err){msg(root,err.message,"gf-err");}
      });
    }
    if(el.id==="gfJson"){
      file.text().then(function(txt){
        try{var data=JSON.parse(txt),rows=data.rows||data;
          if(!Array.isArray(rows))throw new Error("shape");
          S.rows=S.rows.concat(rows.map(function(r){return Object.assign(blankRow(),r);}));
          if(data.sellerGstin)S.sellerGstin=data.sellerGstin;
          if(data.sellerState)S.sellerState=data.sellerState;
          if(data.period)S.period=data.period;
          buildUI(root);msg(root,"Imported "+rows.length+" invoice row(s) from JSON.","gf-ok");
        }catch(err){msg(root,"That file is not a GST filing JSON backup from this tool - nothing was changed.","gf-err");}
      });
    }
    if(el.id==="gfOcr"){
      if(typeof Tesseract==="undefined"){msg(root,"The OCR engine did not load - check your connection and reload, or type the row by hand.","gf-err");return;}
      msg(root,"Reading the invoice image on this device…","");
      Tesseract.recognize(file,"eng").then(function(res){
        var out=extractFromOcrText(res.data.text||"");
        var exp=expectedTax(out.row,S.sellerState);out.row.cgst=exp.cgst;out.row.sgst=exp.sgst;out.row.igst=exp.igst;
        S.rows.push(out.row);renderAll(root);
        msg(root,"OCR added one draft row ("+(out.notes.join("; ")||"nothing recognised")+") - review every value in the table before trusting it.","gf-warn");
      }).catch(function(){msg(root,"OCR could not read that image - try a clearer photo, or type the row by hand.","gf-err");});
    }
  });
  function on(id,fn){var b=root.querySelector("#"+id);if(b)b.addEventListener("click",fn);}
  on("gfDemo",function(){S.rows=demoRows();buildUI(root);
    msg(root,"Fictional demo invoices loaded - replace them with your own. GSTINs are invented.","gf-warn");});
  on("gfAddRow",function(){S.rows.push(blankRow());renderAll(root);});
  on("gfAutoTax",function(){
    S.rows.forEach(function(r){var exp=expectedTax(r,S.sellerState);
      r.cgst=exp.cgst;r.sgst=exp.sgst;r.igst=exp.igst;if(!( +r.value>0))r.value=exp.value;});
    renderAll(root);msg(root,"Tax split filled from each row rate and place of supply. Check it against the actual invoices.","gf-ok");
  });
  on("gfPasteBtn",function(){
    var txt=root.querySelector("#gfPaste").value;
    if(!txt.trim()){msg(root,"Paste at least one line first: Invoice | Buyer GSTIN | Taxable | Rate.","gf-err");return;}
    var rows=rowsFromPipe(txt,S.sellerState);
    S.rows=S.rows.concat(rows);renderAll(root);
    msg(root,"Added "+rows.length+" pasted row(s) with the tax split filled in.","gf-ok");
  });
  on("gfXlsx",async function(){
    try{
      if(typeof OFFICE==="undefined"||!OFFICE.writeWorkbook)throw new Error("The Excel writer did not load - reload the page, or use the CSV exports.");
      var blob=await OFFICE.writeWorkbook([
        {name:"GSTR-1 B2B",rows:gstr1Rows(S.rows,"b2b")},
        {name:"GSTR-1 B2C",rows:gstr1Rows(S.rows,"b2c")},
        {name:"GSTR-3B summary",rows:gstr3bRows(S.rows,S.period)}],"xlsx");
      dlBlob(blob,"gst-filing-prep.xlsx");
      msg(root,"Excel workbook ready in the download bar. Verify before filing.","gf-ok");
    }catch(err){msg(root,err.message,"gf-err");}
  });
  function dlCsv(rows,name){dlBlob(new Blob(["\ufeff"+csvOf(rows)],{type:"text/csv;charset=utf-8"}),name);
    msg(root,name+" ready in the download bar. Verify before filing.","gf-ok");}
  on("gfB2bCsv",function(){dlCsv(gstr1Rows(S.rows,"b2b"),"gstr1-b2b.csv");});
  on("gfB2cCsv",function(){dlCsv(gstr1Rows(S.rows,"b2c"),"gstr1-b2c.csv");});
  on("gf3bCsv",function(){dlCsv(gstr3bRows(S.rows,S.period),"gstr3b-summary.csv");});
  on("gfJsonOut",function(){
    dlBlob(new Blob([JSON.stringify({tool:"gst-filing",version:1,sellerGstin:S.sellerGstin,sellerState:S.sellerState,period:S.period,rows:S.rows},null,2)],{type:"application/json"}),"gst-filing-prep.json");
    msg(root,"JSON backup ready - import it here to restore these rows.","gf-ok");
  });
}
function init(){var root=document.getElementById("gfRoot");if(root)buildUI(root);}
if(typeof window!=="undefined"){window.__widgetInit=window.__widgetInit||{};window.__widgetInit.gstfiling=init;}
__lazyFill("gst-filing",{id:"gst-filing",cat:"Business & Finance",name:"GST Filing Prep (GSTR-1 Summary)",
 desc:"Prepare GST filing data in your browser: enter invoices in an editable review table or import them from CSV, JSON, pasted lines or OCR of an invoice image, catch duplicate invoices, GSTIN checksum errors and tax-maths mismatches, then export GSTR-1 style B2B and B2C sheets as Excel or CSV plus a GSTR-3B style summary. A prep aid only - it does not file anything, rates are the ones you select, and every figure must be verified against your books and the GST portal before filing. Nothing is uploaded or stored.",
 sample:"",noInput:true,widget:"gstfiling",
 extras:'<div id="gfRoot"><p class="msg">Loading the filing prep table…</p></div>',
 run:function(){return S.rows.length?summaryText():"Add or import invoices in the table above, then press Run for the summary. Prep only - verify before filing.";}});
})();
