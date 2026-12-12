/* Stackpile tool: gst-invoice (Business & Finance). Loaded on demand by assets/js/tool-lazy.js.
   A full GST tax-invoice builder that runs entirely in this tab: seller / buyer /
   invoice / items sections with a row editor, GSTIN format + checksum checks,
   CGST+SGST vs IGST decided by seller state vs place of supply, per-item
   HSN/SAC and rate, amount in words, tax summary, UPI QR, logo/signature,
   themes, a live A4 preview, PDF/print export and a compliance checklist.
   Nothing is stored unless the person turns on "Remember on this device"
   (off by default); saved data lives under a stackpile_ key so Settings ->
   Clear data removes it, and the tool has its own clear button too.
   Pure helpers are exposed on window.__BIZ5.gstInvoice for headless tests. */
"use strict";
(function(){
var SLABS=[0,5,18,40]; /* GST-2.0 slabs; custom rates stay allowed per row */
var STATES={"01":"Jammu & Kashmir","02":"Himachal Pradesh","03":"Punjab","04":"Chandigarh","05":"Uttarakhand","06":"Haryana","07":"Delhi","08":"Rajasthan","09":"Uttar Pradesh","10":"Bihar","11":"Sikkim","12":"Arunachal Pradesh","13":"Nagaland","14":"Manipur","15":"Mizoram","16":"Tripura","17":"Meghalaya","18":"Assam","19":"West Bengal","20":"Jharkhand","21":"Odisha","22":"Chhattisgarh","23":"Madhya Pradesh","24":"Gujarat","25":"Daman & Diu","26":"Dadra & Nagar Haveli and Daman & Diu","27":"Maharashtra","28":"Andhra Pradesh (old)","29":"Karnataka","30":"Goa","31":"Lakshadweep","32":"Kerala","33":"Tamil Nadu","34":"Puducherry","35":"Andaman & Nicobar Islands","36":"Telangana","37":"Andhra Pradesh","38":"Ladakh","97":"Other Territory","99":"Centre Jurisdiction"};
function r2(x){return Math.round((+x||0)*100)/100;}
function inr(x){return "₹"+r2(x).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function gstinCheckChar(first14){
  var chars="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ",sum=0,factor=1,i,p;
  for(i=0;i<14;i++){p=chars.indexOf(first14[i])*factor;sum+=Math.floor(p/36)+(p%36);factor=factor===1?2:1;}
  return chars[(36-(sum%36))%36];
}
function validateGstin(raw){
  var g=String(raw||"").trim().toUpperCase();
  if(!g)return {ok:false,empty:true,msg:"No GSTIN entered."};
  if(g.length!==15)return {ok:false,msg:"GSTIN must be 15 characters — this one has "+g.length+"."};
  if(!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g))
    return {ok:false,msg:"GSTIN format looks wrong: expected 2-digit state code, 10-character PAN, one entity character, Z, then a check character."};
  var state=g.slice(0,2);
  if(!STATES[state])return {ok:false,msg:"State code "+state+" is not a recognised GST state code."};
  var want=gstinCheckChar(g.slice(0,14));
  if(g[14]!==want)return {ok:false,msg:"GSTIN check character does not match (expected "+want+"). One character is probably mistyped — compare it with the registration certificate."};
  return {ok:true,state:state,stateName:STATES[state],pan:g.slice(2,12),msg:"Valid GSTIN — "+STATES[state]+" ("+state+"), PAN "+g.slice(2,12)+"."};
}
var ONES=["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
var TENS=["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
function twoDigits(n){return n<20?ONES[n]:(TENS[Math.floor(n/10)]+(n%10?" "+ONES[n%10]:""));}
function amountWords(amount){
  var total=r2(Math.abs(+amount||0)),rupees=Math.floor(total),paise=Math.round((total-rupees)*100);
  if(paise===100){rupees++;paise=0;}
  function words(n){
    if(n===0)return "Zero";
    var out=[],crore=Math.floor(n/10000000);n%=10000000;
    var lakh=Math.floor(n/100000);n%=100000;
    var thou=Math.floor(n/1000);n%=1000;
    var hund=Math.floor(n/100);n%=100;
    if(crore)out.push(words(crore)+" Crore");
    if(lakh)out.push(twoDigits(lakh)+" Lakh");
    if(thou)out.push(twoDigits(thou)+" Thousand");
    if(hund)out.push(ONES[hund]+" Hundred");
    if(n)out.push(twoDigits(n));
    return out.join(" ");
  }
  var s=words(rupees)+" Rupee"+(rupees===1?"":"s");
  if(paise)s+=" and "+twoDigits(paise)+" Paise";
  return s+" only";
}
function compute(inv){
  var sellerState=inv.sellerState||"",pos=inv.placeOfSupply||inv.buyerState||"";
  var intra=!!sellerState&&sellerState===pos;
  var lines=(inv.items||[]).map(function(it){
    var qty=+it.qty||0,price=+it.price||0,disc=Math.min(100,Math.max(0,+it.discount||0)),rate=+it.rate||0;
    var taxable=r2(qty*price*(1-disc/100)),tax=r2(taxable*rate/100);
    return {desc:it.desc||"",hsn:it.hsn||"",qty:qty,unit:it.unit||"",price:price,discount:disc,rate:rate,
      taxable:taxable,cgst:intra?r2(tax/2):0,sgst:intra?r2(tax-r2(tax/2)):0,igst:intra?0:tax,tax:tax,total:r2(taxable+tax)};
  });
  var taxable=r2(lines.reduce(function(a,l){return a+l.taxable;},0));
  var cgst=r2(lines.reduce(function(a,l){return a+l.cgst;},0));
  var sgst=r2(lines.reduce(function(a,l){return a+l.sgst;},0));
  var igst=r2(lines.reduce(function(a,l){return a+l.igst;},0));
  var tax=r2(cgst+sgst+igst),other=r2(+inv.otherCharges||0);
  var gross=r2(taxable+(inv.reverseCharge?0:tax)+other);
  var roundOff=inv.roundOff?r2(Math.round(gross)-gross):0;
  var total=r2(gross+roundOff),byRate={};
  lines.forEach(function(l){
    var k=String(l.rate);
    if(!byRate[k])byRate[k]={rate:l.rate,taxable:0,cgst:0,sgst:0,igst:0,tax:0};
    byRate[k].taxable=r2(byRate[k].taxable+l.taxable);byRate[k].cgst=r2(byRate[k].cgst+l.cgst);
    byRate[k].sgst=r2(byRate[k].sgst+l.sgst);byRate[k].igst=r2(byRate[k].igst+l.igst);
    byRate[k].tax=r2(byRate[k].tax+l.tax);
  });
  return {intra:intra,taxHead:intra?"CGST + SGST":"IGST",lines:lines,taxable:taxable,cgst:cgst,sgst:sgst,igst:igst,
    tax:tax,otherCharges:other,roundOff:roundOff,total:total,words:amountWords(total),
    byRate:Object.keys(byRate).map(function(k){return byRate[k];}).sort(function(a,b){return a.rate-b.rate;})};
}
function checklist(inv,c){
  var sv=validateGstin(inv.sellerGstin),bv=validateGstin(inv.buyerGstin),out=[];
  function add(ok,label,fix){out.push({ok:!!ok,label:label,fix:ok?"":fix});}
  add(!!(inv.sellerName||"").trim(),"Seller name on the invoice","Add the seller's legal/trade name in the Seller section.");
  add(sv.ok,"Seller GSTIN passes format + checksum",sv.msg);
  add(!!(inv.buyerName||"").trim(),"Buyer name on the invoice","Add the buyer's name in the Buyer section.");
  if((inv.buyerGstin||"").trim())add(bv.ok,"Buyer GSTIN passes format + checksum",bv.msg);
  else add(true,"Buyer GSTIN blank — treated as an unregistered (B2C) buyer","");
  add(!!(inv.number||"").trim(),"Invoice number present","Give the invoice a number.");
  add(!!inv.date,"Invoice date present","Pick the invoice date.");
  add(!!(inv.placeOfSupply||inv.buyerState),"Place of supply chosen — decides CGST+SGST vs IGST","Choose the place of supply in the Invoice section.");
  add(c.lines.length>0&&c.lines.every(function(l){return l.desc.trim()&&l.qty>0;}),"Every item has a description and quantity","Fill in each item row, or remove empty rows.");
  add(c.lines.length>0&&c.lines.every(function(l){return (l.hsn||"").trim();}),"HSN/SAC code on every item","Add the HSN (goods) or SAC (services) code to each row.");
  add(c.lines.every(function(l){return SLABS.indexOf(l.rate)>=0;}),"Every rate is a GST-2.0 slab (0/5/18/40) or a deliberate custom rate","Double-check any custom rate against the official slab for your goods/service.");
  if(inv.upiId)add(/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(inv.upiId.trim()),"UPI id format looks right","UPI ids look like name@bank — check for typos, the QR pays exactly this id.");
  add(c.total>0,"Invoice total is above zero","Add items with prices so the total is not zero.");
  return out;
}
function upiString(inv,total){
  if(!(inv.upiId||"").trim())return "";
  var p=["pa="+encodeURIComponent(inv.upiId.trim())];
  if(inv.sellerName)p.push("pn="+encodeURIComponent(inv.sellerName.trim()));
  if(total>0)p.push("am="+total.toFixed(2));
  p.push("cu=INR");
  if(inv.number)p.push("tn="+encodeURIComponent("Invoice "+inv.number));
  return "upi://pay?"+p.join("&");
}
if(typeof window!=="undefined"){window.__BIZ5=window.__BIZ5||{};window.__BIZ5.gstInvoice={SLABS:SLABS,STATES:STATES,validateGstin:validateGstin,gstinCheckChar:gstinCheckChar,compute:compute,amountWords:amountWords,checklist:checklist,upiString:upiString,inr:inr};}
var THEMES={classic:{name:"Classic teal",main:"#0e7a5f",soft:"#e6f2ee",ink:"#1d2a24"},
  minimal:{name:"Minimal grey",main:"#4a4a44",soft:"#f1efe9",ink:"#26261f"},
  maroon:{name:"Deep maroon",main:"#7a1f2b",soft:"#f7e8ea",ink:"#2b1418"},
  ledger:{name:"Ledger brown",main:"#8a5a1e",soft:"#f6ecda",ink:"#2a1d0c"}};
var LS_KEY="stackpile_biz5_gst_invoice_v1";
function today(){var d=new Date(),p=function(n){return (n<10?"0":"")+n;};return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate());}
function blankInvoice(){
  return {sellerName:"",sellerAddress:"",sellerGstin:"",sellerState:"",sellerPan:"",sellerPhone:"",sellerEmail:"",
    buyerName:"",buyerAddress:"",buyerGstin:"",buyerState:"",shipTo:"",
    number:"INV-001",date:today(),dueDate:"",placeOfSupply:"",reverseCharge:false,roundOff:true,
    items:[{desc:"",hsn:"",qty:1,unit:"Nos",price:0,discount:0,rate:18}],
    otherCharges:0,otherLabel:"Other charges",bankName:"",bankAccount:"",bankIfsc:"",upiId:"",
    notes:"",terms:"Payment due within 15 days of the invoice date.",theme:"classic",logo:"",signature:"",signName:""};
}
function demoInvoice(){
  var inv=blankInvoice();
  inv.sellerName="Example Traders Pvt Ltd (demo)";inv.sellerAddress="12 Demo Street, Hyderabad 500001";
  inv.sellerGstin="36ABCDE1234F1Z1";inv.sellerState="36";inv.sellerPan="ABCDE1234F";inv.sellerPhone="+91 90000 00000";
  inv.buyerName="Sample Client LLP (demo)";inv.buyerAddress="4 Sample Road, Bengaluru 560001";
  inv.buyerGstin="29ABCDE1234F1ZW";inv.buyerState="29";inv.placeOfSupply="29";
  inv.number="DEMO-001";inv.upiId="exampletraders@okhdfcbank";
  inv.bankName="Example Bank";inv.bankAccount="000000000000";inv.bankIfsc="EXAM0000001";
  inv.items=[{desc:"Website design service",hsn:"998314",qty:1,unit:"Job",price:50000,discount:0,rate:18},
             {desc:"Hosting (one year)",hsn:"998315",qty:1,unit:"Year",price:12000,discount:10,rate:18}];
  return inv;
}
var S={inv:blankInvoice(),remember:false,templates:[],history:[],counter:1,tab:"seller"};
function loadSaved(){try{var raw=localStorage.getItem(LS_KEY);return raw?JSON.parse(raw):null;}catch(e){return null;}}
function save(){if(!S.remember)return;try{localStorage.setItem(LS_KEY,JSON.stringify({inv:S.inv,templates:S.templates,history:S.history,counter:S.counter}));}catch(e){}}
function stateOptions(sel){
  var h='<option value="">— choose state —</option>';
  Object.keys(STATES).sort().forEach(function(k){h+='<option value="'+k+'"'+(k===sel?" selected":"")+">"+k+" · "+esc(STATES[k])+"</option>";});
  return h;
}
function field(label,k,type,ph,extra){
  return '<div><label class="f" for="gi-'+k+'">'+label+'</label><input type="'+(type||"text")+'" id="gi-'+k+'" data-k="'+k+'" value="'+esc(S.inv[k])+'" placeholder="'+esc(ph||"")+'" '+(extra||"")+"></div>";
}
function area(label,k,ph,rows){
  return '<div><label class="f" for="gi-'+k+'">'+label+'</label><textarea id="gi-'+k+'" data-k="'+k+'" rows="'+(rows||2)+'" placeholder="'+esc(ph||"")+'">'+esc(S.inv[k])+"</textarea></div>";
}
function buildUI(root){
  var inv=S.inv;
  root.innerHTML=
  '<style>'
  +'#giRoot{box-sizing:border-box;max-width:100%}#giRoot *{box-sizing:border-box}'
  +'#giRoot .gi-note{background:var(--panel-2);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:10px 0;font-size:.92rem}'
  +'#giRoot .gi-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}'
  +'#giRoot .gi-tab{border:2px solid var(--ink);background:var(--panel);color:var(--ink);border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer;min-height:44px}'
  +'#giRoot .gi-tab[aria-selected="true"]{background:var(--accent);color:var(--accent-ink)}'
  +'#giRoot .gi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}'
  +'#giRoot input,#giRoot select,#giRoot textarea{width:100%;max-width:100%}'
  +'#giRoot .gi-msg{font-size:.9rem;margin:6px 0}#giRoot .gi-ok{color:var(--ok);font-weight:700}#giRoot .gi-err{color:var(--err);font-weight:700}#giRoot .gi-warn{color:var(--warn);font-weight:700}'
  +'#giRoot .gi-items{overflow-x:auto;border:1px solid var(--line);border-radius:12px}'
  +'#giRoot table{border-collapse:collapse;width:100%;font-size:.9rem}'
  +'#giRoot th,#giRoot td{border-bottom:1px solid var(--line);padding:6px;text-align:left;vertical-align:top}'
  +'#giRoot td input,#giRoot td select{min-width:64px;padding:6px}'
  +'#giRoot .gi-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0;align-items:center}'
  +'#giRoot .gi-actions button{min-height:48px}'
  +'#giRoot .gi-prevwrap{overflow-x:auto;background:var(--panel-2);border:1px solid var(--line);border-radius:12px;padding:12px}'
  +'#giRoot .gi-check{list-style:none;padding:0;margin:8px 0}#giRoot .gi-check li{padding:6px 0;border-bottom:1px solid var(--line)}'
  +'#giRoot .gi-card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px;margin:10px 0}'
  +'@media(max-width:480px){#giRoot .gi-tab{flex:1 1 30%;padding:8px 6px}}'
  +'</style>'
  +'<p class="gi-note"><strong>How to use:</strong> fill the Seller, Buyer, Invoice and Items sections, watch the A4 preview update, run the checklist, then Download PDF, Print, or Share PDF via P2P to send it browser-to-browser with no upload. Everything stays in this tab — nothing is uploaded, and nothing is saved unless you turn on “Remember on this device” below.</p>'
  +'<div class="gi-actions"><button type="button" class="act2" id="giDemo">Load a fictional demo invoice</button>'
  +'<button type="button" class="act2" id="giBlank">Start blank</button></div>'
  +'<div class="gi-tabs" role="tablist" aria-label="Invoice sections">'
  +["seller","buyer","invoice","items","payment"].map(function(t){
      var names={seller:"Seller",buyer:"Buyer",invoice:"Invoice",items:"Items",payment:"Payment & notes"};
      return '<button type="button" class="gi-tab" role="tab" data-tab="'+t+'" aria-selected="'+(S.tab===t)+'">'+names[t]+"</button>";}).join("")
  +'</div>'
  +'<section data-panel="seller"><div class="gi-grid">'
  +field("Seller / business name","sellerName","text","e.g. Sharma Enterprises")
  +field("Seller GSTIN","sellerGstin","text","15 characters, e.g. 36ABCDE1234F1Z1")
  +'<div><label class="f" for="gi-sellerState">Seller state</label><select id="gi-sellerState" data-k="sellerState">'+stateOptions(inv.sellerState)+"</select></div>"
  +field("PAN (optional)","sellerPan","text","ABCDE1234F")
  +field("Phone","sellerPhone","tel","+91 …")
  +field("Email","sellerEmail","email","you@example.com")
  +'</div>'+area("Seller address","sellerAddress","Street, city, PIN",2)
  +'<p class="gi-msg" id="giSellerGstinMsg" aria-live="polite"></p></section>'
  +'<section data-panel="buyer" hidden><div class="gi-grid">'
  +field("Buyer name","buyerName","text","Client / customer name")
  +field("Buyer GSTIN (blank if unregistered)","buyerGstin","text","15 characters, or leave blank for B2C")
  +'<div><label class="f" for="gi-buyerState">Buyer state</label><select id="gi-buyerState" data-k="buyerState">'+stateOptions(inv.buyerState)+"</select></div>"
  +'</div>'+area("Buyer address","buyerAddress","Street, city, PIN",2)
  +area("Ship-to address (optional, if different)","shipTo","",2)
  +'<p class="gi-msg" id="giBuyerGstinMsg" aria-live="polite"></p></section>'
  +'<section data-panel="invoice" hidden><div class="gi-grid">'
  +field("Invoice number","number","text","INV-001")
  +field("Invoice date","date","date")
  +field("Due date (optional)","dueDate","date")
  +'<div><label class="f" for="gi-placeOfSupply">Place of supply (state)</label><select id="gi-placeOfSupply" data-k="placeOfSupply">'+stateOptions(inv.placeOfSupply)+"</select></div>"
  +'<div><label class="f" for="gi-theme">Invoice theme</label><select id="gi-theme" data-k="theme">'
  +Object.keys(THEMES).map(function(k){return '<option value="'+k+'"'+(inv.theme===k?" selected":"")+">"+THEMES[k].name+"</option>";}).join("")+"</select></div>"
  +'</div>'
  +'<label style="display:block;padding:8px 0"><input type="checkbox" id="gi-reverseCharge" '+(inv.reverseCharge?"checked":"")+'> Reverse charge — tax is payable by the recipient, so it is shown but not added to the amount payable</label>'
  +'<label style="display:block;padding:8px 0"><input type="checkbox" id="gi-roundOff" '+(inv.roundOff?"checked":"")+'> Round the total to the nearest rupee</label>'
  +'<p class="gi-msg" id="giTaxHeadMsg" aria-live="polite"></p></section>'
  +'<section data-panel="items" hidden>'
  +'<div class="gi-items"><table aria-label="Invoice items"><thead><tr><th>Description</th><th>HSN/SAC</th><th>Qty</th><th>Unit</th><th>Price ₹</th><th>Disc %</th><th>GST %</th><th>Amount</th><th></th></tr></thead><tbody id="giItemRows"></tbody></table></div>'
  +'<div class="gi-actions"><button type="button" class="act2" id="giAddItem">+ Add item row</button></div>'
  +'<div class="gi-grid">'+field("Other charges label","otherLabel","text","e.g. Delivery")
  +field("Other charges ₹ (added after tax)","otherCharges","number","0",'min="0" step="0.01"')+'</div>'
  +'<datalist id="giSlabs">'+SLABS.map(function(r){return '<option value="'+r+'">'+r+'%</option>';}).join("")+'</datalist>'
  +'<p class="gi-msg">Rates are the GST-2.0 slabs 0 / 5 / 18 / 40% — type any other rate in the row for a custom/special rate (for example 3% on gold). Confirm the slab for your goods or service on the official GST portal before issuing — this tool does not decide the rate for you.</p></section>'
  +'<section data-panel="payment" hidden><div class="gi-grid">'
  +field("UPI id for QR (optional)","upiId","text","name@bank")
  +field("Bank name","bankName","text","")
  +field("Account number","bankAccount","text","")
  +field("IFSC","bankIfsc","text","")
  +field("Signatory name","signName","text","For the seller")
  +'</div>'+area("Notes","notes","Anything the buyer should know",2)
  +area("Terms","terms","",2)
  +'<div class="gi-grid"><div><label class="f" for="giLogo">Logo image (PNG/JPG, optional)</label><input type="file" id="giLogo" accept="image/png,image/jpeg"></div>'
  +'<div><label class="f" for="giSign">Signature image (PNG/JPG, optional)</label><input type="file" id="giSign" accept="image/png,image/jpeg"></div></div>'
  +'<p class="gi-msg">Logo and signature are read on this device and placed on the invoice; they are only saved if “Remember on this device” is on.</p></section>'
  +'<div class="gi-card"><h3 style="margin:4px 0">Live A4 preview</h3><div class="gi-prevwrap" id="giPreview" aria-live="polite"></div>'
  +'<div id="giTotals"></div></div>'
  +'<div class="gi-card"><h3 style="margin:4px 0">Compliance checklist</h3><ul class="gi-check" id="giChecklist"></ul>'
  +'<p class="gi-msg">A prep aid, not tax advice. Verify the invoice against the GST rules that apply to you before issuing it.</p></div>'
  +'<div class="gi-actions">'
  +'<button type="button" class="act" id="giPdf">Download PDF</button>'
  +'<button type="button" class="act2" id="giPrint">Print / Save as PDF</button>'
  +'<button type="button" class="act2" id="giJson">Download JSON backup</button>'
  +'<button type="button" class="act2" id="giShare">Share PDF via P2P</button>'
  +'<label class="act2" for="giImport" style="cursor:pointer;display:inline-flex;align-items:center;padding:0 14px;min-height:48px">Import JSON</label>'
  +'<input type="file" id="giImport" accept=".json,application/json" hidden>'
  +'</div><p class="gi-msg" id="giMsg" aria-live="polite"></p>'
  +'<div class="gi-card"><h3 style="margin:4px 0">Saving on this device (optional)</h3>'
  +'<label style="display:block;padding:8px 0"><input type="checkbox" id="giRemember" '+(S.remember?"checked":"")+'> Remember on this device — save my seller profile, templates, invoice history and next invoice number in this browser only. Off by default; turning it off deletes the saved data. Settings → Clear data also removes it.</label>'
  +'<div class="gi-actions"><button type="button" class="act2" id="giSaveTemplate">Save current as template</button>'
  +'<select id="giTemplatePick" aria-label="Saved templates" style="max-width:260px"></select>'
  +'<button type="button" class="act2" id="giLoadTemplate">Load template</button>'
  +'<button type="button" class="act2" id="giClearSaved">Clear saved data</button></div>'
  +'<div id="giHistory"></div></div>';
  wire(root);
  renderAll(root);
}
function itemRowsHTML(){
  var c=compute(S.inv);
  return S.inv.items.map(function(it,i){
    var line=c.lines[i];
    return "<tr>"
    +'<td><input data-i="'+i+'" data-f="desc" value="'+esc(it.desc)+'" placeholder="Description" aria-label="Item '+(i+1)+' description"></td>'
    +'<td><input data-i="'+i+'" data-f="hsn" value="'+esc(it.hsn)+'" placeholder="HSN/SAC" aria-label="Item '+(i+1)+' HSN or SAC"></td>'
    +'<td><input data-i="'+i+'" data-f="qty" type="number" min="0" step="any" value="'+esc(it.qty)+'" aria-label="Item '+(i+1)+' quantity"></td>'
    +'<td><input data-i="'+i+'" data-f="unit" value="'+esc(it.unit)+'" aria-label="Item '+(i+1)+' unit"></td>'
    +'<td><input data-i="'+i+'" data-f="price" type="number" min="0" step="0.01" value="'+esc(it.price)+'" aria-label="Item '+(i+1)+' price"></td>'
    +'<td><input data-i="'+i+'" data-f="discount" type="number" min="0" max="100" step="any" value="'+esc(it.discount)+'" aria-label="Item '+(i+1)+' discount percent"></td>'
    +'<td><input data-i="'+i+'" data-f="rate" type="number" min="0" step="any" list="giSlabs" value="'+esc(it.rate)+'" aria-label="Item '+(i+1)+' GST rate percent (GST-2.0 slabs 0, 5, 18, 40, or a custom rate)"></td>' 
    +"<td>"+inr(line?line.taxable:0)+"</td>"
    +'<td><button type="button" class="act2" data-del="'+i+'" aria-label="Remove item '+(i+1)+'">✕</button></td></tr>';
  }).join("");
}
function previewHTML(){
  var inv=S.inv,c=compute(inv),t=THEMES[inv.theme]||THEMES.classic,qr="";
  var upi=upiString(inv,c.total);
  if(upi&&typeof QRCode!=="undefined")QRCode.toString(upi,{type:"svg",margin:1,width:110},function(err,svg){if(!err)qr=svg;});
  var rows=c.lines.map(function(l,i){
    return "<tr><td>"+(i+1)+"</td><td>"+esc(l.desc||"—")+"</td><td>"+esc(l.hsn||"—")+"</td><td style='text-align:right'>"+l.qty+" "+esc(l.unit)+"</td><td style='text-align:right'>"+inr(l.price)+"</td><td style='text-align:right'>"+(l.discount?l.discount+"%":"—")+"</td><td style='text-align:right'>"+l.rate+"%</td><td style='text-align:right'>"+inr(l.taxable)+"</td></tr>";
  }).join("");
  var taxRows=c.byRate.map(function(b){
    return "<tr><td>"+b.rate+"%</td><td style='text-align:right'>"+inr(b.taxable)+"</td>"
      +(c.intra?"<td style='text-align:right'>"+inr(b.cgst)+"</td><td style='text-align:right'>"+inr(b.sgst)+"</td>"
               :"<td style='text-align:right'>"+inr(b.igst)+"</td>")
      +"<td style='text-align:right'>"+inr(b.tax)+"</td></tr>";
  }).join("");
  function party(title,name,addr,gstin,state){
    return "<div style='flex:1;min-width:200px'><div style='font-weight:700;color:"+t.main+"'>"+title+"</div>"
      +"<div style='font-weight:700'>"+esc(name||"—")+"</div>"
      +(addr?"<div style='white-space:pre-line'>"+esc(addr)+"</div>":"")
      +(gstin?"<div>GSTIN: "+esc(gstin.toUpperCase())+"</div>":"")
      +(state?"<div>State: "+state+" · "+esc(STATES[state]||"")+"</div>":"")+"</div>";
  }
  return "<div style='background:#fff;color:"+t.ink+";width:794px;min-width:680px;margin:0 auto;padding:36px;font-family:Georgia,serif;font-size:14px;line-height:1.45;box-shadow:0 2px 14px rgba(0,0,0,.18)'>"
  +"<div style='display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;border-bottom:3px solid "+t.main+";padding-bottom:12px'>"
  +"<div>"+(inv.logo?"<img src='"+inv.logo+"' alt='Logo' style='max-height:56px;max-width:180px;display:block;margin-bottom:6px'>":"")
  +"<div style='font-size:22px;font-weight:700;color:"+t.main+"'>TAX INVOICE</div>"
  +(inv.reverseCharge?"<div style='font-weight:700'>Reverse charge applicable</div>":"")+"</div>"
  +"<div style='text-align:right'><div>Invoice no: <strong>"+esc(inv.number||"—")+"</strong></div>"
  +"<div>Date: "+esc(inv.date||"—")+"</div>"+(inv.dueDate?"<div>Due: "+esc(inv.dueDate)+"</div>":"")
  +"<div>Place of supply: "+esc((inv.placeOfSupply||inv.buyerState||"—")+" "+(STATES[inv.placeOfSupply||inv.buyerState]||""))+"</div></div></div>"
  +"<div style='display:flex;gap:24px;flex-wrap:wrap;margin:16px 0'>"
  +party("Seller",inv.sellerName,inv.sellerAddress,inv.sellerGstin,inv.sellerState)
  +party("Buyer (bill to)",inv.buyerName,inv.buyerAddress,inv.buyerGstin,inv.buyerState)
  +(inv.shipTo?"<div style='flex:1;min-width:200px'><div style='font-weight:700;color:"+t.main+"'>Ship to</div><div style='white-space:pre-line'>"+esc(inv.shipTo)+"</div></div>":"")
  +"</div>"
  +"<div style='overflow-x:auto'><table style='width:100%;border-collapse:collapse'><thead><tr style='background:"+t.soft+"'>"
  +["#","Description","HSN/SAC","Qty","Price","Disc","GST","Taxable"].map(function(h){return "<th style='border:1px solid #ccc;padding:6px;text-align:left'>"+h+"</th>";}).join("")
  +"</tr></thead><tbody>"+rows+"</tbody></table></div>"
  +"<div style='display:flex;gap:24px;flex-wrap:wrap;margin-top:16px'>"
  +"<div style='flex:1;min-width:240px'><div style='font-weight:700;color:"+t.main+"'>Tax summary</div>"
  +"<table style='width:100%;border-collapse:collapse'><thead><tr style='background:"+t.soft+"'><th style='border:1px solid #ccc;padding:5px;text-align:left'>Rate</th><th style='border:1px solid #ccc;padding:5px'>Taxable</th>"
  +(c.intra?"<th style='border:1px solid #ccc;padding:5px'>CGST</th><th style='border:1px solid #ccc;padding:5px'>SGST</th>":"<th style='border:1px solid #ccc;padding:5px'>IGST</th>")
  +"<th style='border:1px solid #ccc;padding:5px'>Tax</th></tr></thead><tbody>"+taxRows+"</tbody></table>"
  +"<p style='margin:10px 0 0'><strong>Amount in words:</strong> "+esc(c.words)+"</p>"
  +(inv.notes?"<p style='white-space:pre-line'><strong>Notes:</strong> "+esc(inv.notes)+"</p>":"")
  +(inv.terms?"<p style='white-space:pre-line'><strong>Terms:</strong> "+esc(inv.terms)+"</p>":"")
  +"</div>"
  +"<div style='min-width:230px'><table style='width:100%;border-collapse:collapse'>"
  +"<tr><td>Taxable value</td><td style='text-align:right'>"+inr(c.taxable)+"</td></tr>"
  +(c.intra?"<tr><td>CGST</td><td style='text-align:right'>"+inr(c.cgst)+"</td></tr><tr><td>SGST</td><td style='text-align:right'>"+inr(c.sgst)+"</td></tr>"
           :"<tr><td>IGST</td><td style='text-align:right'>"+inr(c.igst)+"</td></tr>")
  +(inv.reverseCharge?"<tr><td colspan='2' style='font-size:12px'>Tax payable by recipient under reverse charge — not added below.</td></tr>":"")
  +(c.otherCharges?"<tr><td>"+esc(inv.otherLabel||"Other charges")+"</td><td style='text-align:right'>"+inr(c.otherCharges)+"</td></tr>":"")
  +(c.roundOff?"<tr><td>Round off</td><td style='text-align:right'>"+inr(c.roundOff)+"</td></tr>":"")
  +"<tr style='font-weight:700;font-size:17px;border-top:2px solid "+t.main+"'><td>Total payable</td><td style='text-align:right'>"+inr(c.total)+"</td></tr>"
  +"</table>"
  +(qr?"<div style='margin-top:12px;text-align:center'>"+qr+"<div style='font-size:12px'>Scan to pay "+inr(c.total)+" via UPI<br>"+esc(inv.upiId)+"</div></div>":"")
  +"</div></div>"
  +"<div style='display:flex;gap:24px;flex-wrap:wrap;margin-top:20px;border-top:1px solid #ccc;padding-top:12px'>"
  +"<div style='flex:1;min-width:220px'>"+(inv.bankName||inv.bankAccount?"<strong>Bank details</strong><br>"+esc(inv.bankName)+"<br>A/c: "+esc(inv.bankAccount)+"<br>IFSC: "+esc(inv.bankIfsc):"")+"</div>"
  +"<div style='text-align:right;min-width:200px'>For "+esc(inv.sellerName||"the seller")
  +(inv.signature?"<br><img src='"+inv.signature+"' alt='Signature' style='max-height:52px;max-width:180px'>":"<br><br><br>")
  +"<br>"+esc(inv.signName||"Authorised signatory")+"</div></div>"
  +"</div>";
}
function summaryText(){
  var inv=S.inv,c=compute(inv);
  var lines=["TAX INVOICE "+(inv.number||""),"Seller: "+inv.sellerName+"  GSTIN: "+(inv.sellerGstin||"-"),
    "Buyer: "+inv.buyerName+"  GSTIN: "+(inv.buyerGstin||"Unregistered"),
    "Date: "+inv.date+"  Place of supply: "+(inv.placeOfSupply||inv.buyerState||"-")+" ("+(STATES[inv.placeOfSupply||inv.buyerState]||"")+")",
    "Tax head: "+c.taxHead+(inv.reverseCharge?" (reverse charge)":""),""];
  c.lines.forEach(function(l,i){lines.push((i+1)+". "+l.desc+" ["+(l.hsn||"no HSN")+"] "+l.qty+" "+l.unit+" x "+inr(l.price)+(l.discount?" less "+l.discount+"%":"")+" = "+inr(l.taxable)+" + "+l.rate+"% GST");});
  lines.push("","Taxable: "+inr(c.taxable));
  if(c.intra){lines.push("CGST: "+inr(c.cgst),"SGST: "+inr(c.sgst));}else lines.push("IGST: "+inr(c.igst));
  if(c.otherCharges)lines.push((inv.otherLabel||"Other charges")+": "+inr(c.otherCharges));
  if(c.roundOff)lines.push("Round off: "+inr(c.roundOff));
  lines.push("TOTAL PAYABLE: "+inr(c.total),"Amount in words: "+c.words);
  var fails=checklist(inv,c).filter(function(x){return !x.ok;});
  lines.push("",fails.length?("Checklist: "+fails.length+" item(s) to fix — "+fails.map(function(f){return f.label;}).join("; ")):"Checklist: all items pass.");
  return lines.join("\n");
}
function renderAll(root){
  var inv=S.inv,c=compute(inv);
  var rows=root.querySelector("#giItemRows");if(rows)rows.innerHTML=itemRowsHTML();
  var prev=root.querySelector("#giPreview");if(prev)prev.innerHTML=previewHTML();
  var tot=root.querySelector("#giTotals");
  if(tot)tot.innerHTML="<p class='gi-msg'><strong>Taxable "+inr(c.taxable)+" · "+c.taxHead+" "+inr(c.tax)+" · Total payable "+inr(c.total)+"</strong><br>"+esc(c.words)+"</p>";
  var sv=validateGstin(inv.sellerGstin),sm=root.querySelector("#giSellerGstinMsg");
  if(sm)sm.innerHTML=inv.sellerGstin?("<span class='"+(sv.ok?"gi-ok":"gi-err")+"'>"+esc(sv.msg)+"</span>"):"";
  var bv=validateGstin(inv.buyerGstin),bm=root.querySelector("#giBuyerGstinMsg");
  if(bm)bm.innerHTML=inv.buyerGstin?("<span class='"+(bv.ok?"gi-ok":"gi-err")+"'>"+esc(bv.msg)+"</span>"):"<span>Blank buyer GSTIN = unregistered buyer (B2C).</span>";
  var th=root.querySelector("#giTaxHeadMsg");
  if(th)th.innerHTML="Tax head: <strong>"+c.taxHead+"</strong> — "+(c.intra
    ?"seller state and place of supply are the same, so GST splits into CGST + SGST."
    :"seller state and place of supply differ (or one is not chosen yet), so GST is charged as IGST.");
  var cl=root.querySelector("#giChecklist");
  if(cl)cl.innerHTML=checklist(inv,c).map(function(x){
    return "<li>"+(x.ok?"✅ ":"⚠️ ")+esc(x.label)+(x.ok?"":"<br><span class='gi-warn'>Fix: "+esc(x.fix)+"</span>")+"</li>";
  }).join("");
  var pick=root.querySelector("#giTemplatePick");
  if(pick)pick.innerHTML=S.templates.length?S.templates.map(function(t,i){return '<option value="'+i+'">'+esc(t.name)+"</option>";}).join(""):'<option value="">No saved templates</option>';
  var hist=root.querySelector("#giHistory");
  if(hist)hist.innerHTML=S.remember&&S.history.length
    ?"<p class='gi-msg'><strong>Recent invoices saved on this device:</strong><br>"+S.history.slice(-8).reverse().map(function(h){return esc(h.number)+" · "+esc(h.date)+" · "+esc(h.buyer)+" · "+inr(h.total);}).join("<br>")+"</p>"
    :(S.remember?"<p class='gi-msg'>No invoice history yet — downloading or printing an invoice adds it here.</p>":"");
  ["giSaveTemplate","giLoadTemplate","giClearSaved"].forEach(function(id){
    var b=root.querySelector("#"+id);if(!b)return;
    b.disabled=!S.remember;
    b.title=!S.remember?"Turn on “Remember on this device” first — templates are only saved with your explicit opt-in.":"";
  });
  ["giPdf","giPrint"].forEach(function(id){
    var b=root.querySelector("#"+id);if(!b)return;
    b.disabled=c.total<=0;
    b.title=c.total<=0?"Add at least one item with a price first — the total is currently zero.":"";
  });
}
function recordHistory(){
  if(!S.remember)return;
  var c=compute(S.inv);
  S.history.push({number:S.inv.number,date:S.inv.date,buyer:S.inv.buyerName,total:c.total});
  if(S.history.length>50)S.history=S.history.slice(-50);
  S.counter++;save();
}
function msg(root,text,cls){var m=root.querySelector("#giMsg");if(m){m.textContent=text;m.className="gi-msg "+(cls||"");}}
function safePdfText(s){return String(s==null?"":s).replace(/₹/g,"Rs. ").replace(/[^\x20-\x7E]/g,"?");}
async function makePdf(){
  if(typeof PDFLib==="undefined")throw new Error("The PDF engine did not load — reload the page and try again. Your invoice entries stay in the form.");
  var inv=S.inv,c=compute(inv),t=THEMES[inv.theme]||THEMES.classic;
  function hex(h){return PDFLib.rgb(parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255);}
  var doc=await PDFLib.PDFDocument.create();
  var font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
  var bold=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
  var page=doc.addPage([595.28,841.89]),W=595.28,M=42,y=841.89-M;
  function text(s,x,size,f,color){page.drawText(safePdfText(s),{x:x,y:y,size:size||10,font:f||font,color:color||hex(t.ink)});}
  function right(s,x,size,f){var w=(f||font).widthOfTextAtSize(safePdfText(s),size||10);page.drawText(safePdfText(s),{x:x-w,y:y,size:size||10,font:f||font,color:hex(t.ink)});}
  function line(){page.drawLine({start:{x:M,y:y},end:{x:W-M,y:y},thickness:0.7,color:hex(t.main)});y-=14;}
  if(inv.logo){try{var lb=await (await fetch(inv.logo)).arrayBuffer();
    var img=inv.logo.indexOf("image/png")>=0?await doc.embedPng(lb):await doc.embedJpg(lb);
    var sc=Math.min(150/img.width,48/img.height,1);page.drawImage(img,{x:M,y:y-48,width:img.width*sc,height:img.height*sc});}catch(e){}}
  y-=6;text("TAX INVOICE",M+170,20,bold,hex(t.main));
  if(inv.reverseCharge){y-=16;text("Reverse charge applicable",M+170,10,bold);}
  y-=22;right("Invoice no: "+(inv.number||"-"),W-M,10,bold);
  y-=14;right("Date: "+(inv.date||"-"),W-M,10);
  if(inv.dueDate){y-=14;right("Due: "+inv.dueDate,W-M,10);}
  y-=14;right("Place of supply: "+(inv.placeOfSupply||inv.buyerState||"-")+" "+(STATES[inv.placeOfSupply||inv.buyerState]||""),W-M,10);
  y-=10;line();
  function party(x,title,name,addr,gstin,state){
    var yy=y;
    page.drawText(title,{x:x,y:yy,size:10,font:bold,color:hex(t.main)});yy-=14;
    page.drawText(safePdfText(name||"-"),{x:x,y:yy,size:11,font:bold,color:hex(t.ink)});yy-=13;
    String(addr||"").split("\n").forEach(function(l){if(l){page.drawText(safePdfText(l),{x:x,y:yy,size:9.5,font:font,color:hex(t.ink)});yy-=12;}});
    if(gstin){page.drawText("GSTIN: "+safePdfText(gstin.toUpperCase()),{x:x,y:yy,size:9.5,font:font,color:hex(t.ink)});yy-=12;}
    if(state){page.drawText("State: "+state+" "+safePdfText(STATES[state]||""),{x:x,y:yy,size:9.5,font:font,color:hex(t.ink)});yy-=12;}
    return yy;
  }
  var y1=party(M,"Seller",inv.sellerName,inv.sellerAddress,inv.sellerGstin,inv.sellerState);
  var y2=party(W/2+10,"Buyer (bill to)",inv.buyerName,inv.buyerAddress,inv.buyerGstin,inv.buyerState);
  y=Math.min(y1,y2)-8;line();
  var cols=[M,M+24,M+250,M+310,M+360,M+410,M+450];
  ["#","Description","HSN/SAC","Qty","Price","GST","Taxable"].forEach(function(h,i){text(h,cols[i],9,bold,hex(t.main));});
  y-=6;line();
  c.lines.forEach(function(l,i){
    if(y<180){page=doc.addPage([595.28,841.89]);y=841.89-M;}
    text(String(i+1),cols[0],9.5);text((l.desc||"-").slice(0,42),cols[1],9.5);
    text(l.hsn||"-",cols[2],9.5);text(l.qty+" "+l.unit,cols[3],9.5);
    right(inr(l.price),cols[4]+44,9.5);text(l.rate+"%",cols[5],9.5);
    right(inr(l.taxable),W-M,9.5);y-=15;
  });
  line();y-=4;text("Tax summary",M,11,bold,hex(t.main));y-=15;
  c.byRate.forEach(function(b){
    text(b.rate+"% on "+inr(b.taxable)+(c.intra?("  CGST "+inr(b.cgst)+"  SGST "+inr(b.sgst)):("  IGST "+inr(b.igst)))+"  Tax "+inr(b.tax),M,9.5);y-=13;
  });
  y-=6;
  [["Taxable value",c.taxable]].concat(c.intra?[["CGST",c.cgst],["SGST",c.sgst]]:[["IGST",c.igst]])
    .concat(c.otherCharges?[[inv.otherLabel||"Other charges",c.otherCharges]]:[])
    .concat(c.roundOff?[["Round off",c.roundOff]]:[])
    .forEach(function(r){text(r[0],W-M-190,10);right(inr(r[1]),W-M,10);y-=14;});
  if(inv.reverseCharge){text("Tax payable by recipient (reverse charge).",W-M-190,8.5);y-=13;}
  text("Total payable",W-M-190,12,bold);right(inr(c.total),W-M,12,bold);y-=20;
  text("Amount in words: "+c.words,M,9.5);y-=22;
  if(inv.notes){String(inv.notes).split("\n").forEach(function(l){text(l,M,9.5);y-=12;});y-=6;}
  if(inv.terms){String(inv.terms).split("\n").forEach(function(l){text(l,M,9.5);y-=12;});y-=6;}
  var upi=upiString(inv,c.total);
  if(upi&&typeof qrcode!=="undefined"){
    try{var qr=qrcode(0,"M");qr.addData(upi);qr.make();
      var n=qr.getModuleCount(),cell=110/n,qx=M,qy=y-110;
      for(var r=0;r<n;r++)for(var col=0;col<n;col++)
        if(qr.isDark(r,col))page.drawRectangle({x:qx+col*cell,y:qy+(n-1-r)*cell,width:cell,height:cell,color:PDFLib.rgb(0,0,0)});
      y=qy-14;text("Scan to pay "+inr(c.total)+" via UPI: "+inv.upiId,M,8.5);y-=16;
    }catch(e){}
  }
  if(inv.bankName||inv.bankAccount){text("Bank: "+inv.bankName+"  A/c: "+inv.bankAccount+"  IFSC: "+inv.bankIfsc,M,9.5);y-=16;}
  right("For "+(inv.sellerName||"the seller"),W-M,10);
  if(inv.signature){try{var sb=await (await fetch(inv.signature)).arrayBuffer();
    var simg=inv.signature.indexOf("image/png")>=0?await doc.embedPng(sb):await doc.embedJpg(sb);
    var ss=Math.min(150/simg.width,44/simg.height,1);
    page.drawImage(simg,{x:W-M-simg.width*ss,y:y-52,width:simg.width*ss,height:simg.height*ss});}catch(e){}}
  y-=62;right(inv.signName||"Authorised signatory",W-M,10);
  doc.setTitle("Tax invoice "+(inv.number||""));
  return await doc.save();
}
function wire(root){
  root.addEventListener("click",function(e){
    var tab=e.target.closest("[data-tab]");
    if(tab){S.tab=tab.getAttribute("data-tab");
      root.querySelectorAll("[data-tab]").forEach(function(b){b.setAttribute("aria-selected",String(b===tab));});
      root.querySelectorAll("[data-panel]").forEach(function(p){p.hidden=p.getAttribute("data-panel")!==S.tab;});
      return;}
    var del=e.target.closest("[data-del]");
    if(del){S.inv.items.splice(+del.getAttribute("data-del"),1);
      if(!S.inv.items.length)S.inv.items.push({desc:"",hsn:"",qty:1,unit:"Nos",price:0,discount:0,rate:18});
      save();renderAll(root);}
  });
  root.addEventListener("input",function(e){
    var el=e.target;
    if(el.hasAttribute&&el.hasAttribute("data-k")){
      var k=el.getAttribute("data-k");
      S.inv[k]=k==="otherCharges"?(parseFloat(el.value)||0):el.value;
      if(k==="sellerGstin"){var v=validateGstin(el.value);
        if(v.ok&&!S.inv.sellerState){S.inv.sellerState=v.state;var sel=root.querySelector("#gi-sellerState");if(sel)sel.value=v.state;}
        if(v.ok&&!S.inv.sellerPan){S.inv.sellerPan=v.pan;var p=root.querySelector("#gi-sellerPan");if(p)p.value=v.pan;}}
      if(k==="buyerGstin"){var bv=validateGstin(el.value);
        if(bv.ok&&!S.inv.buyerState){S.inv.buyerState=bv.state;var bs=root.querySelector("#gi-buyerState");if(bs)bs.value=bv.state;}}
      if(k==="buyerState"&&!S.inv.placeOfSupply){S.inv.placeOfSupply=el.value;var ps=root.querySelector("#gi-placeOfSupply");if(ps)ps.value=el.value;}
      save();renderAll(root);return;
    }
    if(el.hasAttribute&&el.hasAttribute("data-i")){
      var i=+el.getAttribute("data-i"),f=el.getAttribute("data-f");
      S.inv.items[i][f]=(f==="qty"||f==="price"||f==="discount"||f==="rate")?(parseFloat(el.value)||0):el.value;
      save();renderAll(root);
      var again=root.querySelector('[data-i="'+i+'"][data-f="'+f+'"]');
      if(again&&document.activeElement!==again){again.focus();var v=again.value;again.value="";again.value=v;}
    }
  });
  root.addEventListener("change",function(e){
    var el=e.target;
    if(el.id==="gi-reverseCharge"){S.inv.reverseCharge=el.checked;save();renderAll(root);}
    if(el.id==="gi-roundOff"){S.inv.roundOff=el.checked;save();renderAll(root);}
    if(el.id==="giRemember"){
      S.remember=el.checked;
      if(S.remember){save();msg(root,"Saving is on: profile, templates, history and the next invoice number will be kept in this browser only.","gi-ok");}
      else{try{localStorage.removeItem(LS_KEY);}catch(err){}S.templates=[];S.history=[];
        msg(root,"Saving is off and previously saved invoice data was deleted from this browser.","gi-ok");}
      renderAll(root);
    }
    if(el.id==="giLogo"||el.id==="giSign"){
      var file=el.files&&el.files[0];if(!file)return;
      if(file.size>2*1024*1024){msg(root,"That image is over 2 MB — choose a smaller logo/signature image.","gi-err");return;}
      var rd=new FileReader();
      rd.onload=function(){S.inv[el.id==="giLogo"?"logo":"signature"]=String(rd.result);save();renderAll(root);};
      rd.readAsDataURL(file);
    }
    if(el.id==="giImport"){
      var f2=el.files&&el.files[0];if(!f2)return;
      f2.text().then(function(txt){
        try{var data=JSON.parse(txt),inv=data.inv||data;
          if(!inv||!Array.isArray(inv.items))throw new Error("shape");
          S.inv=Object.assign(blankInvoice(),inv);buildUI(root);save();
          msg(root,"Invoice imported from JSON.","gi-ok");
        }catch(err){msg(root,"That file is not a GST invoice JSON backup from this tool — nothing was changed.","gi-err");}
      });
    }
  });
  function on(id,fn){var b=root.querySelector("#"+id);if(b)b.addEventListener("click",fn);}
  on("giDemo",function(){S.inv=demoInvoice();buildUI(root);msg(root,"Fictional demo loaded — replace every value with your own before issuing. The demo GSTINs are invented (checksum-valid so you can see the green tick).","gi-warn");});
  on("giBlank",function(){S.inv=blankInvoice();buildUI(root);});
  on("giAddItem",function(){S.inv.items.push({desc:"",hsn:"",qty:1,unit:"Nos",price:0,discount:0,rate:18});save();renderAll(root);});
  on("giPdf",async function(){
    try{var bytes=await makePdf();
      dlBlob(new Blob([bytes],{type:"application/pdf"}),"invoice-"+(S.inv.number||"gst")+".pdf");
      recordHistory();renderAll(root);msg(root,"PDF ready in the download bar below.","gi-ok");
    }catch(err){msg(root,err.message,"gi-err");}
  });
  on("giShare",async function(){
    try{var bytes=await makePdf();
      window.__spPendingShare={name:"invoice-"+(S.inv.number||"gst")+".pdf",
        type:"application/pdf",blob:new Blob([bytes],{type:"application/pdf"})};
      recordHistory();
      if(typeof gotoTool==="function")gotoTool("p2p-share");
      else msg(root,"P2P Share could not be opened — download the PDF and send it from the P2P Share tool.","gi-err");
    }catch(err){msg(root,err.message,"gi-err");}
  });
  on("giPrint",function(){
    var w=window.open("","_blank");
    if(!w){msg(root,"The print window was blocked by the browser — allow pop-ups for this site, or use Download PDF instead.","gi-err");return;}
    w.document.write("<!doctype html><html><head><meta charset='utf-8'><title>Tax invoice "+esc(S.inv.number)+"</title><style>@page{size:A4;margin:12mm}body{margin:0}</style></head><body>"+previewHTML()+"<script>window.onload=function(){window.print();}<\/script></body></html>");
    w.document.close();recordHistory();renderAll(root);
  });
  on("giJson",function(){
    dlBlob(new Blob([JSON.stringify({tool:"gst-invoice",version:1,inv:S.inv},null,2)],{type:"application/json"}),"invoice-"+(S.inv.number||"gst")+".json");
    msg(root,"JSON backup ready in the download bar — import it here any time to restore this invoice.","gi-ok");
  });
  on("giSaveTemplate",function(){
    var name=(S.inv.sellerName||"Template")+" · "+(S.inv.number||"");
    S.templates.push({name:name,inv:JSON.parse(JSON.stringify(S.inv))});
    save();renderAll(root);msg(root,"Template saved on this device: "+name,"gi-ok");
  });
  on("giLoadTemplate",function(){
    var pick=root.querySelector("#giTemplatePick"),t=pick&&S.templates[+pick.value];
    if(!t){msg(root,"No template selected — save one first (saving must be on).","gi-err");return;}
    S.inv=Object.assign(blankInvoice(),JSON.parse(JSON.stringify(t.inv)));
    S.inv.number="INV-"+String(S.counter+1).padStart(3,"0");S.inv.date=today();
    buildUI(root);save();msg(root,"Template loaded with a fresh invoice number and today's date.","gi-ok");
  });
  on("giClearSaved",function(){
    try{localStorage.removeItem(LS_KEY);}catch(e){}
    S.templates=[];S.history=[];S.counter=1;
    if(S.remember)save();
    renderAll(root);msg(root,"Saved templates and history cleared from this browser.","gi-ok");
  });
}
function init(){
  var root=document.getElementById("giRoot");if(!root)return;
  var saved=loadSaved();
  if(saved){S.remember=true;S.inv=Object.assign(blankInvoice(),saved.inv||{});
    S.templates=saved.templates||[];S.history=saved.history||[];S.counter=saved.counter||1;}
  buildUI(root);
}
if(typeof window!=="undefined"){window.__widgetInit=window.__widgetInit||{};window.__widgetInit.gstinvoice=init;}
__lazyFill("gst-invoice",{id:"gst-invoice",cat:"Business & Finance",name:"GST Invoice Generator",
 desc:"Build a complete Indian GST tax invoice in your browser: seller, buyer, invoice and item sections with a row editor, GSTIN format and checksum validation, CGST + SGST or IGST decided by state and place of supply, per-item HSN/SAC and rates (GST-2.0 slabs 0/5/18/40 or a custom rate), amount in words, tax summary, UPI QR, logo and signature, themes, a live A4 preview, a compliance checklist, and PDF or print export. Nothing is uploaded; saving your profile, templates and history is off unless you explicitly turn it on.",
 sample:"",noInput:true,widget:"gstinvoice",
 extras:'<div id="giRoot"><p class="msg">Loading the invoice builder…</p></div>',
 run:function(){return summaryText();}});
})();
