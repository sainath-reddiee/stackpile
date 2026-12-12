/* Stackpile tool: pos-bill (Business & Finance). Loaded on demand by assets/js/tool-lazy.js.
   A point-of-sale billing counter that runs entirely in this tab: product
   catalogue with categories, search, SKU lookup and optional stock counts,
   a cart with quantity steppers and line/bill discounts, customer details,
   Cash / UPI / Card / split payments with change, hold and resume bills,
   camera barcode scanning (BarcodeDetector with manual, image-file and
   hardware-scanner fallbacks), thermal 58mm / 80mm and A4 receipts (print,
   PDF or ESC/POS bytes to a .bin file, WebUSB or Web Serial printer),
   bill history with
   reprint and void, day totals and payment/tax reports, and JSON backup.
   Nothing is stored unless "Remember on this device" is turned on; saved data
   uses a stackpile_ key so Settings -> Clear data removes it.
   Pure helpers on window.__BIZ5.pos for headless tests. */
"use strict";
(function(){
function r2(x){return Math.round((+x||0)*100)/100;}
function inr(x){return "₹"+r2(x).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function cartTotals(lines,billDiscountPct,taxInclusive){
  /* A bill discount given at the time of supply reduces the taxable
     value (and therefore the tax), not just the payable total — so it
     is applied to each line BEFORE the tax split, in both
     tax-inclusive and tax-exclusive modes. */
  var bd=Math.min(100,Math.max(0,+billDiscountPct||0));
  var gross=0,taxable=0,tax=0,cgst=0,sgst=0,byRate={},preTotal=0;
  var out=lines.map(function(l){
    var qty=+l.qty||0,price=+l.price||0,disc=Math.min(100,Math.max(0,+l.discount||0)),rate=+l.rate||0;
    var rawAmount=r2(qty*price*(1-disc/100));
    var amount=r2(rawAmount*(1-bd/100));
    var base,lineTax;
    if(taxInclusive){base=r2(amount/(1+rate/100));lineTax=r2(amount-base);}
    else{base=amount;lineTax=r2(base*rate/100);}
    gross=r2(gross+rawAmount);taxable=r2(taxable+base);tax=r2(tax+lineTax);
    preTotal=r2(preTotal+(taxInclusive?rawAmount:r2(rawAmount+rawAmount*rate/100)));
    cgst=r2(cgst+r2(lineTax/2));sgst=r2(sgst+r2(lineTax-r2(lineTax/2)));
    var k=String(rate);
    if(!byRate[k])byRate[k]={rate:rate,taxable:0,tax:0};
    byRate[k].taxable=r2(byRate[k].taxable+base);byRate[k].tax=r2(byRate[k].tax+lineTax);
    return {name:l.name,sku:l.sku||"",qty:qty,price:price,discount:disc,rate:rate,
      amount:amount,taxable:base,tax:lineTax,total:taxInclusive?amount:r2(base+lineTax)};
  });
  var subtotal=r2(out.reduce(function(a,l){return a+l.total;},0));
  var billDiscount=r2(preTotal-subtotal);
  var total=subtotal;
  var roundOff=r2(Math.round(total)-total);
  return {lines:out,gross:gross,taxable:taxable,tax:tax,cgst:cgst,sgst:sgst,
    subtotal:subtotal,billDiscountPct:bd,billDiscount:billDiscount,
    total:r2(total+roundOff),roundOff:roundOff,
    byRate:Object.keys(byRate).map(function(k){return byRate[k];}).sort(function(a,b){return a.rate-b.rate;})};
}
function paymentCheck(total,payments){
  var paid=r2((+payments.cash||0)+(+payments.upi||0)+(+payments.card||0));
  return {paid:paid,change:r2(Math.max(0,paid-total)),due:r2(Math.max(0,total-paid)),
    ok:paid+0.005>=total};
}
/* Local calendar day (YYYY-MM-DD in the shop's timezone), never the
   UTC date: a bill at 00:30 IST is that local day, not yesterday UTC. */
function localDateStr(d){
  d=(d instanceof Date)?d:new Date(d);
  if(isNaN(d.getTime()))return "";
  var p=function(n){return (n<10?"0":"")+n;};
  return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate());
}
function billLocalDay(b){
  var s=localDateStr(b&&b.at);
  return s||String((b&&b.at)||"").slice(0,10);
}
function dayTotals(bills,dateStr){
  var day=bills.filter(function(b){return !b.voided&&billLocalDay(b)===dateStr;});
  var out={date:dateStr,bills:day.length,sales:0,tax:0,cgst:0,sgst:0,
    payments:{cash:0,upi:0,card:0},byRate:{}};
  day.forEach(function(b){
    out.sales=r2(out.sales+b.total);out.tax=r2(out.tax+b.tax);
    out.cgst=r2(out.cgst+b.cgst);out.sgst=r2(out.sgst+b.sgst);
    ["cash","upi","card"].forEach(function(k){out.payments[k]=r2(out.payments[k]+(+b.payments[k]||0));});
    (b.byRate||[]).forEach(function(r){
      var k=String(r.rate);
      if(!out.byRate[k])out.byRate[k]={rate:r.rate,taxable:0,tax:0};
      out.byRate[k].taxable=r2(out.byRate[k].taxable+r.taxable);
      out.byRate[k].tax=r2(out.byRate[k].tax+r.tax);
    });
  });
  out.byRate=Object.keys(out.byRate).map(function(k){return out.byRate[k];}).sort(function(a,b){return a.rate-b.rate;});
  out.voided=bills.filter(function(b){return b.voided&&billLocalDay(b)===dateStr;}).length;
  return out;
}

function normalizeCode(code){return String(code==null?"":code).trim().toUpperCase();}
function findByCode(catalogue,code){
  var q=normalizeCode(code);if(!q)return -1;
  for(var i=0;i<catalogue.length;i++)
    if(normalizeCode(catalogue[i].barcode)===q||normalizeCode(catalogue[i].sku)===q)return i;
  return -1;
}
function barcodeSupport(env){
  env=env||{};
  return {detector:!!env.BarcodeDetector,camera:!!(env.mediaDevices&&env.mediaDevices.getUserMedia),
    imageBitmap:!!env.createImageBitmap,
    mode:env.BarcodeDetector&&env.mediaDevices&&env.mediaDevices.getUserMedia?"camera"
      :env.BarcodeDetector&&env.createImageBitmap?"image":"manual"};
}
function escposBytes(text,opts){
  opts=opts||{};
  var out=[0x1B,0x40]; /* ESC @ initialise */
  if(opts.drawerKick)out.push(0x1B,0x70,0x00,0x19,0xFA); /* ESC p drawer kick */
  out.push(0x1B,0x61,0x00); /* ESC a 0 left align */
  var clean=String(text||"").replace(/₹/g,"Rs.").replace(/\r\n/g,"\n");
  for(var i=0;i<clean.length;i++){
    var c=clean.charCodeAt(i);
    out.push(c===10?10:(c>=32&&c<=126)?c:63); /* printable ASCII or ? */
  }
  out.push(10,10,10,10); /* feed past the tear bar */
  if(opts.cut!==false)out.push(0x1D,0x56,0x42,0x00); /* GS V B 0 partial cut */
  return new Uint8Array(out);
}
function printerSupport(env){
  env=env||{};
  return {usb:!!env.usb,serial:!!env.serial,file:true,browser:true};
}
if(typeof window!=="undefined"){window.__BIZ5=window.__BIZ5||{};window.__BIZ5.pos={cartTotals:cartTotals,localDateStr:localDateStr,billLocalDay:billLocalDay,paymentCheck:paymentCheck,dayTotals:dayTotals,inr:inr,normalizeCode:normalizeCode,findByCode:findByCode,barcodeSupport:barcodeSupport,escposBytes:escposBytes,printerSupport:printerSupport};}

var LS_KEY="stackpile_biz5_pos_v1";
function demoCatalogue(){
  return [
    {name:"Masala Dosa (demo)",category:"Food",sku:"FD001",barcode:"DEMO-BC-001",price:120,rate:5,stock:40},
    {name:"Filter Coffee (demo)",category:"Drinks",sku:"DR001",barcode:"DEMO-BC-002",price:40,rate:5,stock:100},
    {name:"Veg Biryani (demo)",category:"Food",sku:"FD002",barcode:"DEMO-BC-003",price:180,rate:5,stock:25},
    {name:"Mineral Water 1L (demo)",category:"Drinks",sku:"DR002",barcode:"DEMO-BC-004",price:20,rate:5,stock:60},
    {name:"Notebook A5 (demo)",category:"Stationery",sku:"ST001",barcode:"DEMO-BC-005",price:99,rate:18,stock:15}];
}
var S={settings:{shop:"My Store (demo)",gstin:"",address:"",footer:"Thank you! Visit again.",taxInclusive:true,width:"80",printerMethod:"browser",printerBaud:9600,printerCut:true,drawerKick:false},
  catalogue:demoCatalogue(),cart:[],billDiscount:0,customer:"",phone:"",
  payments:{cash:0,upi:0,card:0},held:[],history:[],counter:1,remember:false,search:"",category:"All",tab:"bill"};
function loadSaved(){try{var raw=localStorage.getItem(LS_KEY);return raw?JSON.parse(raw):null;}catch(e){return null;}}
function save(){if(!S.remember)return;
  try{localStorage.setItem(LS_KEY,JSON.stringify({settings:S.settings,catalogue:S.catalogue,
    held:S.held,history:S.history,counter:S.counter}));}catch(e){}}
function totals(){return cartTotals(S.cart,S.billDiscount,S.settings.taxInclusive);}
function categories(){
  var seen={};S.catalogue.forEach(function(p){seen[p.category||"General"]=1;});
  return ["All"].concat(Object.keys(seen).sort());
}
function buildUI(root){
  root.innerHTML=
  '<style>'
  +'#posRoot{box-sizing:border-box;max-width:100%}#posRoot *{box-sizing:border-box}'
  +'#posRoot .pos-note{background:var(--panel-2);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:10px 0;font-size:.92rem}'
  +'#posRoot .pos-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}'
  +'#posRoot .pos-tab{border:2px solid var(--ink);background:var(--panel);color:var(--ink);border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer;min-height:44px}'
  +'#posRoot .pos-tab[aria-selected="true"]{background:var(--accent);color:var(--accent-ink)}'
  +'#posRoot .pos-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}'
  +'#posRoot input,#posRoot select,#posRoot textarea{width:100%;max-width:100%}'
  +'#posRoot .pos-card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px;margin:10px 0}'
  +'#posRoot .pos-products{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:10px 0}'
  +'#posRoot .pos-prod{border:2px solid var(--line);background:var(--panel);color:var(--ink);border-radius:12px;padding:10px;text-align:left;cursor:pointer;min-height:64px}'
  +'#posRoot .pos-prod:hover{border-color:var(--accent)}'
  +'#posRoot .pos-actions{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;align-items:center}'
  +'#posRoot .pos-actions button{min-height:48px}'
  +'#posRoot .pos-msg{font-size:.9rem;margin:6px 0}#posRoot .pos-ok{color:var(--ok);font-weight:700}#posRoot .pos-err{color:var(--err);font-weight:700}#posRoot .pos-warn{color:var(--warn);font-weight:700}'
  +'#posRoot table{border-collapse:collapse;width:100%;font-size:.9rem}'
  +'#posRoot th,#posRoot td{border-bottom:1px solid var(--line);padding:6px;text-align:left;vertical-align:middle}'
  +'#posRoot .pos-step{width:44px;height:44px;font-size:1.1rem}'
  +'#posRoot .pos-receipt{background:#fff;color:#111;font-family:"Courier New",monospace;font-size:13px;line-height:1.5;padding:14px;margin:0 auto;box-shadow:0 2px 12px rgba(0,0,0,.18);white-space:pre-wrap;word-break:break-word}'
  +'#posRoot .pos-total{font-size:1.5rem;font-weight:800}'
  +'@media(max-width:480px){#posRoot .pos-tab{flex:1 1 30%;padding:8px 6px}}'
  +'</style>'
  +'<p class="pos-note"><strong>How to use:</strong> tap products to build the bill (or search by name/SKU), adjust quantities and discounts, take Cash, UPI, Card or a split, then complete the bill and print the receipt. The starter catalogue is fictional. Nothing is saved unless you turn on “Remember on this device” in Settings.</p>'
  +'<div class="pos-tabs" role="tablist" aria-label="Point of sale">'
  +[["bill","Bill"],["catalogue","Catalogue"],["history","History & day totals"],["settings","Settings"]].map(function(t){
      return '<button type="button" class="pos-tab" role="tab" data-tab="'+t[0]+'" aria-selected="'+(S.tab===t[0])+'">'+t[1]+"</button>";}).join("")
  +'</div>'
  +'<section data-panel="bill">'
  +'<div class="pos-grid"><div><label class="f" for="posSearch">Search products / SKU</label><input type="search" id="posSearch" placeholder="Type a name or SKU, Enter adds exact SKU"></div>'
  +'<div><label class="f" for="posCategory">Category</label><select id="posCategory"></select></div></div>'
  +'<div class="pos-card"><h3 style="margin:4px 0">Scan barcode</h3>'
  +'<video id="posScanVideo" playsinline muted hidden style="width:100%;max-width:420px;border-radius:12px;background:#000"></video>'
  +'<div class="pos-actions"><button type="button" class="act2" id="posScanStart">Start camera scan</button>'
  +'<button type="button" class="act2" id="posScanStop" hidden>Stop camera</button>'
  +'<label class="act2" for="posScanFile" style="cursor:pointer;display:inline-flex;align-items:center;padding:0 14px;min-height:48px">Scan from image</label><input type="file" id="posScanFile" accept="image/*" hidden></div>'
  +'<div class="pos-grid"><div><label class="f" for="posCode">Barcode or SKU (manual / hardware scanner)</label><input type="text" id="posCode" placeholder="Type or scan a code, then Enter"></div></div>'
  +'<div class="pos-actions"><button type="button" class="act2" id="posCodeAdd">Add by code</button></div>'
  +'<p class="pos-msg" id="posScanMsg" aria-live="polite">Camera scanning uses your browser\u2019s BarcodeDetector where available. Without it, use Scan from image if supported, type the code, or use a USB/Bluetooth hardware scanner — it types the code and Enter for you. Set each product\u2019s barcode in the Catalogue tab.</p></div>'
  +'<div class="pos-products" id="posProducts"></div>'
  +'<div class="pos-card"><h3 style="margin:4px 0">Current bill</h3><div id="posCart"></div>'
  +'<div class="pos-grid"><div><label class="f" for="posCustomer">Customer name (optional)</label><input type="text" id="posCustomer" value="'+esc(S.customer)+'"></div>'
  +'<div><label class="f" for="posPhone">Customer phone (optional)</label><input type="tel" id="posPhone" value="'+esc(S.phone)+'"></div>'
  +'<div><label class="f" for="posBillDiscount">Bill discount %</label><input type="number" id="posBillDiscount" min="0" max="100" step="any" placeholder="0" value="'+(S.billDiscount||"")+'"></div></div>'
  +'<div id="posTotals"></div>'
  +'<h4 style="margin:10px 0 4px">Payment (split across modes if needed)</h4>'
  +'<div class="pos-grid">'
  +'<div><label class="f" for="posPayCash">Cash ₹</label><input type="number" id="posPayCash" min="0" step="0.01" placeholder="0"></div>'
  +'<div><label class="f" for="posPayUpi">UPI ₹</label><input type="number" id="posPayUpi" min="0" step="0.01" placeholder="0"></div>'
  +'<div><label class="f" for="posPayCard">Card ₹</label><input type="number" id="posPayCard" min="0" step="0.01" placeholder="0"></div>'
  +'</div><div class="pos-actions">'
  +'<button type="button" class="act2" data-quickpay="cash">Exact cash</button>'
  +'<button type="button" class="act2" data-quickpay="upi">Exact UPI</button>'
  +'<button type="button" class="act2" data-quickpay="card">Exact card</button></div>'
  +'<p class="pos-msg" id="posPayMsg" aria-live="polite"></p>'
  +'<div class="pos-actions"><button type="button" class="act" id="posComplete">Complete bill</button>'
  +'<button type="button" class="act2" id="posHold">Hold bill</button>'
  +'<button type="button" class="act2" id="posClearCart">Clear bill</button></div>'
  +'<div id="posHeld"></div></div>'
  +'<div class="pos-card"><h3 style="margin:4px 0">Receipt preview</h3>'
  +'<div class="pos-actions"><label>Paper <select id="posWidth" style="width:auto">'
  +'<option value="58">Thermal 58mm</option><option value="80">Thermal 80mm</option><option value="a4">A4</option></select></label>'
  +'<button type="button" class="act2" id="posPrint">Print receipt</button>'
  +'<button type="button" class="act2" id="posPdf">Receipt PDF</button>'
  +'<button type="button" class="act2" id="posEscpos">Send to printer (ESC/POS)</button></div>'
  +'<div id="posReceipt"></div></div>'
  +'</section>'
  +'<section data-panel="catalogue" hidden><div class="pos-card"><h3 style="margin:4px 0">Add / edit products</h3>'
  +'<div id="posCatalogue"></div>'
  +'<div class="pos-actions"><button type="button" class="act2" id="posAddProduct">+ Add product</button></div>'
  +'<p class="pos-msg">Leave stock blank for items you do not track. Tracked stock goes down when a bill completes and comes back if the bill is voided. Prices follow the tax-inclusive setting.</p></div></section>'
  +'<section data-panel="history" hidden><div class="pos-card" id="posDay"></div>'
  +'<div class="pos-card"><h3 style="margin:4px 0">Bill history</h3><div id="posHistory"></div>'
  +'<div class="pos-actions"><button type="button" class="act2" id="posReportCsv">Download day report CSV</button></div></div></section>'
  +'<section data-panel="settings" hidden><div class="pos-card"><h3 style="margin:4px 0">Shop settings</h3>'
  +'<div class="pos-grid">'
  +'<div><label class="f" for="posShop">Shop name</label><input type="text" id="posShop" value="'+esc(S.settings.shop)+'"></div>'
  +'<div><label class="f" for="posGstin">Shop GSTIN (optional)</label><input type="text" id="posGstin" value="'+esc(S.settings.gstin)+'"></div>'
  +'<div><label class="f" for="posFooter">Receipt footer</label><input type="text" id="posFooter" value="'+esc(S.settings.footer)+'"></div>'
  +'</div><label class="f" for="posAddress">Shop address</label><textarea id="posAddress" rows="2">'+esc(S.settings.address)+'</textarea>'
  +'<label style="display:block;padding:8px 0"><input type="checkbox" id="posTaxInclusive" '+(S.settings.taxInclusive?"checked":"")+'> Catalogue prices already include GST (tax is backed out for the split). Untick if prices are before GST.</label>'
  +'</div>'
  +'<div class="pos-card"><h3 style="margin:4px 0">Receipt printer</h3>'
  +'<div class="pos-grid"><div><label class="f" for="posPrinterMethod">Printer method</label><select id="posPrinterMethod">'
  +'<option value="browser">Browser print / PDF (default)</option>'
  +'<option value="escpos-file">ESC/POS .bin file (send with your printer utility)</option>'
  +'<option value="webusb">ESC/POS over WebUSB (Chrome/Edge, USB printer)</option>'
  +'<option value="webserial">ESC/POS over Web Serial (Chrome/Edge, serial/Bluetooth SPP)</option></select></div>'
  +'<div><label class="f" for="posPrinterBaud">Serial baud rate</label><input type="number" id="posPrinterBaud" min="1200" step="100" value="'+esc(S.settings.printerBaud||9600)+'"></div></div>'
  +'<label style="display:block;padding:6px 0"><input type="checkbox" id="posPrinterCut" '+(S.settings.printerCut!==false?"checked":"")+'> Cut paper after the receipt (ESC/POS partial cut)</label>'
  +'<label style="display:block;padding:6px 0"><input type="checkbox" id="posDrawerKick" '+(S.settings.drawerKick?"checked":"")+'> Kick the cash drawer when sending ESC/POS</label>'
  +'<p class="pos-msg">Paper width above (58mm / 80mm) sets the ESC/POS line width too. WebUSB and Web Serial ask you to pick the printer each session and only work in browsers that expose them; the .bin file works everywhere. Test with one small bill first — printer dialects vary.</p></div>'
  +'<div class="pos-card"><h3 style="margin:4px 0">Saving and backup</h3>'
  +'<label style="display:block;padding:6px 0"><input type="checkbox" id="posRemember" '+(S.remember?"checked":"")+'> Remember on this device — save catalogue, settings, held bills and history in this browser only. Off by default; turning it off deletes the saved data. Settings → Clear data also removes it.</label>'
  +'<div class="pos-actions"><button type="button" class="act2" id="posBackup">Download backup JSON</button>'
  +'<label class="act2" for="posRestore" style="cursor:pointer;display:inline-flex;align-items:center;padding:0 14px;min-height:48px">Restore backup JSON</label>'
  +'<input type="file" id="posRestore" accept=".json,application/json" hidden>'
  +'<button type="button" class="act2" id="posClearSaved">Clear saved data</button></div></div></section>'
  +'<p class="pos-msg" id="posMsg" aria-live="polite"></p>';
  var w=root.querySelector("#posWidth");if(w)w.value=S.settings.width;
  var pm=root.querySelector("#posPrinterMethod");if(pm)pm.value=S.settings.printerMethod||"browser";
  wire(root);
  renderAll(root);
}
function receiptText(bill){
  var width=S.settings.width==="58"?32:S.settings.width==="80"?42:64;
  function centre(s){s=String(s);var pad=Math.max(0,Math.floor((width-s.length)/2));return " ".repeat(pad)+s;}
  function row(left,right){
    left=String(left);right=String(right);
    if(left.length+right.length+1>width)left=left.slice(0,Math.max(0,width-right.length-1));
    return left+" ".repeat(Math.max(1,width-left.length-right.length))+right;
  }
  var bar="=".repeat(width),dash="-".repeat(width),out=[bar,centre(S.settings.shop||"Shop")];
  if(S.settings.address)String(S.settings.address).split("\n").forEach(function(l){out.push(centre(l));});
  if(S.settings.gstin)out.push(centre("GSTIN: "+S.settings.gstin));
  out.push(bar);
  out.push(row("Bill: "+bill.number,new Date(bill.at).toLocaleString("en-IN")));
  if(bill.customer)out.push("Customer: "+bill.customer+(bill.phone?" ("+bill.phone+")":""));
  out.push(dash);
  bill.lines.forEach(function(l){
    out.push(row(l.name+" x"+l.qty,inr(l.total).replace("₹","Rs.")));
    out.push("  "+l.qty+" x "+inr(l.price).replace("₹","Rs.")+(l.discount?" less "+l.discount+"%":"")+"  GST "+l.rate+"%");
  });
  out.push(dash);
  out.push(row("Taxable",inr(bill.taxable).replace("₹","Rs.")));
  out.push(row("CGST",inr(bill.cgst).replace("₹","Rs.")));
  out.push(row("SGST",inr(bill.sgst).replace("₹","Rs.")));
  if(bill.billDiscount)out.push(row("Bill discount "+bill.billDiscountPct+"% (in taxable/tax above)","-"+inr(bill.billDiscount).replace("₹","Rs.")));
  if(bill.roundOff)out.push(row("Round off",inr(bill.roundOff).replace("₹","Rs.")));
  out.push(row("TOTAL",inr(bill.total).replace("₹","Rs.")));
  ["cash","upi","card"].forEach(function(k){
    if(+bill.payments[k]>0)out.push(row("Paid by "+k.toUpperCase(),inr(bill.payments[k]).replace("₹","Rs.")));
  });
  if(bill.change>0)out.push(row("Change",inr(bill.change).replace("₹","Rs.")));
  out.push(bar,centre(S.settings.footer||"Thank you!"));
  if(bill.voided)out.push(centre("*** VOID ***"));
  return out.join("\n");
}
function currentBillDraft(){
  var t=totals(),pay=paymentCheck(t.total,S.payments);
  return {number:"BILL-"+String(S.counter).padStart(4,"0"),at:new Date().toISOString(),
    customer:S.customer,phone:S.phone,lines:t.lines,taxable:t.taxable,cgst:t.cgst,sgst:t.sgst,
    tax:t.tax,byRate:t.byRate,billDiscount:t.billDiscount,billDiscountPct:t.billDiscountPct,
    roundOff:t.roundOff,total:t.total,payments:Object.assign({},S.payments),change:pay.change,voided:false};
}
function renderAll(root){
  var cat=root.querySelector("#posCategory");
  if(cat){var cur=S.category;
    cat.innerHTML=categories().map(function(c){return '<option'+(c===cur?" selected":"")+">"+esc(c)+"</option>";}).join("");}
  var q=S.search.trim().toLowerCase();
  var prods=root.querySelector("#posProducts");
  if(prods)prods.innerHTML=S.catalogue.map(function(p,i){return {p:p,i:i};})
    .filter(function(x){return (S.category==="All"||(x.p.category||"General")===S.category)
      &&(!q||x.p.name.toLowerCase().indexOf(q)>=0||(x.p.sku||"").toLowerCase().indexOf(q)>=0||(x.p.barcode||"").toLowerCase().indexOf(q)>=0);})
    .map(function(x){
      var out=x.p.stock!==""&&x.p.stock!=null&&+x.p.stock<=0;
      return '<button type="button" class="pos-prod" data-add="'+x.i+'" '+(out?"disabled":"")+">"
        +"<strong>"+esc(x.p.name)+"</strong><br>"+inr(x.p.price)+" · GST "+x.p.rate+"%"
        +"<br><small>"+esc(x.p.category||"General")+(x.p.sku?" · "+esc(x.p.sku):"")+(x.p.barcode?" · "+esc(x.p.barcode):"")
        +(x.p.stock!==""&&x.p.stock!=null?(" · stock "+x.p.stock+(out?" (out of stock)":+x.p.stock<=5?" (low)":"")):"")
        +"</small></button>";}).join("")
    ||'<p class="pos-msg">No products match. Add products in the Catalogue tab.</p>';
  var t=totals(),cart=root.querySelector("#posCart");
  if(cart)cart.innerHTML=S.cart.length
    ?"<table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Disc %</th><th>Amount</th><th></th></tr></thead><tbody>"
      +S.cart.map(function(l,i){
        return "<tr><td><strong>"+esc(l.name)+"</strong><br><small>GST "+l.rate+"%</small></td>"
        +'<td><button type="button" class="act2 pos-step" data-dec="'+i+'" aria-label="Decrease quantity">−</button> <strong>'+l.qty+'</strong> '
        +'<button type="button" class="act2 pos-step" data-inc="'+i+'" aria-label="Increase quantity">+</button></td>'
        +"<td>"+inr(l.price)+"</td>"
        +'<td><input type="number" min="0" max="100" step="any" data-disc="'+i+'" value="'+l.discount+'" style="width:76px" aria-label="Line discount percent"></td>'
        +"<td>"+inr(t.lines[i].total)+"</td>"
        +'<td><button type="button" class="act2" data-remove="'+i+'" aria-label="Remove line">✕</button></td></tr>';}).join("")
      +"</tbody></table>"
    :'<p class="pos-msg">The bill is empty — tap a product above to add it.</p>';
  var tot=root.querySelector("#posTotals");
  if(tot)tot.innerHTML="<p class='pos-msg'>Taxable "+inr(t.taxable)+" · CGST "+inr(t.cgst)+" · SGST "+inr(t.sgst)
    +(t.billDiscount?" · Bill discount −"+inr(t.billDiscount):"")
    +(t.roundOff?" · Round off "+inr(t.roundOff):"")
    +"<br><span class='pos-total'>Total "+inr(t.total)+"</span>"
    +" <small>("+(S.settings.taxInclusive?"prices include GST":"GST added on top")+")</small></p>";
  var pay=paymentCheck(t.total,S.payments),pm=root.querySelector("#posPayMsg");
  if(pm)pm.innerHTML=S.cart.length===0?""
    :pay.ok?"<span class='pos-ok'>Paid "+inr(pay.paid)+(pay.change>0?" · Change to return "+inr(pay.change):" · Exact payment")+"</span>"
    :"<span class='pos-warn'>Still to pay "+inr(pay.due)+" of "+inr(t.total)+" — enter Cash, UPI or Card amounts, or use an Exact button.</span>";
  var complete=root.querySelector("#posComplete");
  if(complete){complete.disabled=S.cart.length===0||!pay.ok;
    complete.title=S.cart.length===0?"Add at least one product first.":!pay.ok?"Payment is short by "+inr(pay.due)+" — complete the payment first.":"";}
  var hold=root.querySelector("#posHold");
  if(hold){hold.disabled=S.cart.length===0;hold.title=S.cart.length===0?"Nothing to hold yet — add a product first.":"";}
  var held=root.querySelector("#posHeld");
  if(held)held.innerHTML=S.held.length?"<h4 style='margin:10px 0 4px'>Held bills</h4>"
    +S.held.map(function(h,i){
      var ht=cartTotals(h.cart,h.billDiscount,S.settings.taxInclusive);
      return "<p class='pos-msg'>"+esc(h.label)+" · "+h.cart.length+" line(s) · "+inr(ht.total)
        +' <button type="button" class="act2" data-resume="'+i+'">Resume</button>'
        +' <button type="button" class="act2" data-drophold="'+i+'">Discard</button></p>';}).join(""):"";
  var rec=root.querySelector("#posReceipt");
  if(rec){var wpx=S.settings.width==="58"?240:S.settings.width==="80"?320:640;
    rec.innerHTML='<div class="pos-receipt" style="width:'+wpx+'px;max-width:100%">'+esc(receiptText(currentBillDraft()))+"</div>";}
  var catWrap=root.querySelector("#posCatalogue");
  if(catWrap)catWrap.innerHTML="<div style=\"overflow-x:auto\"><table><thead><tr><th>Name</th><th>Category</th><th>SKU</th><th>Barcode</th><th>Price ₹</th><th>GST %</th><th>Stock</th><th></th></tr></thead><tbody>"
    +S.catalogue.map(function(p,i){
      function inp(f,type){return '<input data-p="'+i+'" data-f="'+f+'" type="'+(type||"text")+'" value="'+esc(p[f]==null?"":p[f])+'" aria-label="Product '+(i+1)+' '+f+'">';}
      return "<tr><td>"+inp("name")+"</td><td>"+inp("category")+"</td><td>"+inp("sku")+"</td><td>"+inp("barcode")+"</td>"
        +"<td>"+inp("price","number")+"</td><td>"+inp("rate","number")+"</td><td>"+inp("stock","number")+"</td>"
        +'<td><button type="button" class="act2" data-pdel="'+i+'" aria-label="Delete product">✕</button></td></tr>';}).join("")
    +"</tbody></table></div>";
  var today=localDateStr(new Date()),day=dayTotals(S.history,today);
  var dayEl=root.querySelector("#posDay");
  if(dayEl)dayEl.innerHTML="<h3 style='margin:4px 0'>Day totals — "+today+"</h3>"
    +"<p class='pos-msg'><strong>"+day.bills+" bill(s) · Sales "+inr(day.sales)+" · Tax "+inr(day.tax)
    +" (CGST "+inr(day.cgst)+", SGST "+inr(day.sgst)+")</strong><br>"
    +"Cash "+inr(day.payments.cash)+" · UPI "+inr(day.payments.upi)+" · Card "+inr(day.payments.card)
    +(day.voided?" · Voided bills "+day.voided:"")+"<br>"
    +day.byRate.map(function(r){return "GST "+r.rate+"%: taxable "+inr(r.taxable)+", tax "+inr(r.tax);}).join(" · ")
    +"</p>";
  var hist=root.querySelector("#posHistory");
  if(hist)hist.innerHTML=S.history.length
    ?"<table><thead><tr><th>Bill</th><th>Time</th><th>Customer</th><th>Total</th><th>Payment</th><th></th></tr></thead><tbody>"
      +S.history.slice().reverse().map(function(b){
        var i=S.history.indexOf(b);
        return "<tr><td>"+esc(b.number)+(b.voided?" <strong>(VOID)</strong>":"")+"</td>"
        +"<td>"+new Date(b.at).toLocaleString("en-IN")+"</td><td>"+esc(b.customer||"—")+"</td>"
        +"<td>"+inr(b.total)+"</td><td>"
        +["cash","upi","card"].filter(function(k){return +b.payments[k]>0;}).map(function(k){return k.toUpperCase()+" "+inr(b.payments[k]);}).join(", ")
        +'</td><td><button type="button" class="act2" data-reprint="'+i+'">Reprint</button> '
        +(b.voided?"":'<button type="button" class="act2" data-void="'+i+'">Void</button>')+"</td></tr>";}).join("")
      +"</tbody></table>"
    :'<p class="pos-msg">No completed bills yet. Completed bills appear here for reprint, void and day totals.</p>';
  var clear=root.querySelector("#posClearSaved");
  if(clear){clear.disabled=!S.remember;clear.title=!S.remember?"Saving is off, so there is no saved POS data to clear.":"";}
}
function msg(root,text,cls){var m=root.querySelector("#posMsg");if(m){m.textContent=text;m.className="pos-msg "+(cls||"");}}
function addToCart(i){
  var p=S.catalogue[i];if(!p)return;
  var line=S.cart.filter(function(l){return l.sku&&l.sku===p.sku&&l.name===p.name;})[0]
    ||S.cart.filter(function(l){return l.name===p.name&&l.price===p.price;})[0];
  if(line)line.qty++;
  else S.cart.push({name:p.name,sku:p.sku||"",barcode:p.barcode||"",qty:1,price:+p.price||0,discount:0,rate:+p.rate||0});
}
function printReceipt(bill){
  var w=window.open("","_blank");
  if(!w)return false;
  var size=S.settings.width==="58"?"58mm auto":S.settings.width==="80"?"80mm auto":"A4";
  var font=S.settings.width==="a4"?"13px":"12px";
  w.document.write("<!doctype html><html><head><meta charset='utf-8'><title>"+esc(bill.number)+"</title>"
    +"<style>@page{size:"+size+";margin:4mm}body{margin:0;font-family:'Courier New',monospace;font-size:"+font+";white-space:pre-wrap}</style></head><body>"
    +esc(receiptText(bill))+"<script>window.onload=function(){window.print();}<\/script></body></html>");
  w.document.close();
  return true;
}
async function receiptPdf(bill){
  if(typeof PDFLib==="undefined")throw new Error("The PDF engine did not load - reload the page, or use Print receipt.");
  var text=receiptText(bill),lines=text.split("\n");
  var W=S.settings.width==="58"?164.4:S.settings.width==="80"?226.8:595.28;
  var H=S.settings.width==="a4"?841.89:Math.max(280,lines.length*13+40);
  var doc=await PDFLib.PDFDocument.create();
  var font=await doc.embedFont(PDFLib.StandardFonts.Courier);
  var page=doc.addPage([W,H]),y=H-24;
  lines.forEach(function(l){
    if(y<20){page=doc.addPage([W,H]);y=H-24;}
    page.drawText(l.replace(/[^\x20-\x7E]/g,"?"),{x:12,y:y,size:S.settings.width==="a4"?10:8.5,font:font});
    y-=S.settings.width==="a4"?13:11;
  });
  doc.setTitle("Receipt "+bill.number);
  return await doc.save();
}

var scanStream=null,scanTimer=null,lastScan={code:"",at:0};
function scanMsg(root,text,cls){var m=root.querySelector("#posScanMsg");if(m){m.textContent=text;m.className="pos-msg "+(cls||"");}}
function addByCode(root,code){
  var i=findByCode(S.catalogue,code);
  if(i<0){scanMsg(root,"No product with barcode or SKU "+normalizeCode(code)+" - add it in the Catalogue tab, or check the code.","pos-err");return false;}
  var prod=S.catalogue[i];
  if(prod.stock!==""&&prod.stock!=null&&+prod.stock<=0){scanMsg(root,prod.name+" is out of stock - restock it in the Catalogue tab.","pos-err");return false;}
  addToCart(i);save();renderAll(root);
  scanMsg(root,"Added "+prod.name+" ("+normalizeCode(code)+") to the bill.","pos-ok");
  return true;
}
function stopScan(root){
  if(scanTimer){clearInterval(scanTimer);scanTimer=null;}
  if(scanStream){scanStream.getTracks().forEach(function(t){t.stop();});scanStream=null;}
  var v=root.querySelector("#posScanVideo");if(v){v.hidden=true;v.srcObject=null;}
  var st=root.querySelector("#posScanStart"),sp=root.querySelector("#posScanStop");
  if(st)st.hidden=false;if(sp)sp.hidden=true;
}
async function startScan(root){
  var support=barcodeSupport({BarcodeDetector:typeof BarcodeDetector!=="undefined"?BarcodeDetector:null,
    mediaDevices:navigator.mediaDevices,createImageBitmap:typeof createImageBitmap!=="undefined"?createImageBitmap:null});
  if(support.mode!=="camera"){
    scanMsg(root,"Camera barcode scanning is not available in this browser (no BarcodeDetector or no camera access). Fallbacks: Scan from image where supported, type the code above, or use a hardware scanner.","pos-warn");
    return;
  }
  try{
    scanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false});
  }catch(e){
    scanMsg(root,"Camera permission was refused or no camera was found. Type the code above, scan from an image, or use a hardware scanner.","pos-err");
    return;
  }
  var v=root.querySelector("#posScanVideo");
  v.srcObject=scanStream;v.hidden=false;
  try{await v.play();}catch(e){}
  root.querySelector("#posScanStart").hidden=true;
  root.querySelector("#posScanStop").hidden=false;
  scanMsg(root,"Point the camera at a barcode. Each code adds its product once per scan.","");
  var detector;
  try{detector=new BarcodeDetector({formats:["ean_13","ean_8","upc_a","upc_e","code_128","code_39","qr_code"]});}
  catch(e){detector=new BarcodeDetector();}
  scanTimer=setInterval(async function(){
    if(!scanStream)return;
    try{
      var codes=await detector.detect(v);
      if(codes&&codes.length&&codes[0].rawValue){
        var code=String(codes[0].rawValue),now=Date.now();
        if(code===lastScan.code&&now-lastScan.at<2000)return;
        lastScan={code:code,at:now};
        addByCode(root,code);
      }
    }catch(e){/* frame not ready; keep scanning */}
  },350);
}
async function sendEscpos(root,bill){
  var bytes=escposBytes(receiptText(bill),{cut:S.settings.printerCut!==false,drawerKick:!!S.settings.drawerKick});
  var method=S.settings.printerMethod||"browser";
  if(method==="browser"){
    if(!printReceipt(bill))throw new Error("The print window was blocked - allow pop-ups, or pick an ESC/POS printer method in Settings.");
    return "Receipt sent to browser print. Pick an ESC/POS method in Settings for direct thermal printing.";
  }
  if(method==="escpos-file"){
    dlBlob(new Blob([bytes],{type:"application/octet-stream"}),"receipt-"+bill.number+".bin");
    return "ESC/POS file receipt-"+bill.number+".bin ready ("+bytes.length+" bytes) - send it to the printer with your printer utility.";
  }
  if(method==="webusb"){
    if(!navigator.usb)throw new Error("WebUSB is not available in this browser - use Chrome or Edge, or the ESC/POS .bin file.");
    var device=await navigator.usb.requestDevice({filters:[]});
    await device.open();
    if(device.configuration===null)await device.selectConfiguration(1);
    var iface=null,endpoint=null;
    device.configuration.interfaces.forEach(function(it){
      it.alternates.forEach(function(alt){
        alt.endpoints.forEach(function(ep){
          if(ep.direction==="out"&&ep.type==="bulk"&&!endpoint){iface=it;endpoint=ep;}
        });
      });
    });
    if(!endpoint)throw new Error("That USB device has no bulk OUT endpoint, so it does not look like an ESC/POS printer.");
    await device.claimInterface(iface.interfaceNumber);
    try{await device.transferOut(endpoint.endpointNumber,bytes);}
    finally{try{await device.releaseInterface(iface.interfaceNumber);}catch(e){}try{await device.close();}catch(e){}}
    return "ESC/POS receipt sent over WebUSB ("+bytes.length+" bytes).";
  }
  if(method==="webserial"){
    if(!navigator.serial)throw new Error("Web Serial is not available in this browser - use Chrome or Edge, or the ESC/POS .bin file.");
    var port=await navigator.serial.requestPort();
    await port.open({baudRate:+S.settings.printerBaud||9600});
    var writer=port.writable.getWriter();
    try{await writer.write(bytes);}
    finally{writer.releaseLock();await port.close();}
    return "ESC/POS receipt sent over Web Serial at "+(+S.settings.printerBaud||9600)+" baud ("+bytes.length+" bytes).";
  }
  throw new Error("Unknown printer method - pick one in Settings.");
}
function wire(root){
  root.addEventListener("click",function(e){
    var tab=e.target.closest("[data-tab]");
    if(tab){S.tab=tab.getAttribute("data-tab");
      root.querySelectorAll("[data-tab]").forEach(function(x){x.setAttribute("aria-selected",String(x===tab));});
      root.querySelectorAll("[data-panel]").forEach(function(p){p.hidden=p.getAttribute("data-panel")!==S.tab;});
      return;}
    var m;
    if((m=e.target.closest("[data-add]"))){addToCart(+m.getAttribute("data-add"));}
    else if((m=e.target.closest("[data-inc]"))){S.cart[+m.getAttribute("data-inc")].qty++;}
    else if((m=e.target.closest("[data-dec]"))){var l=S.cart[+m.getAttribute("data-dec")];l.qty--;if(l.qty<=0)S.cart.splice(+m.getAttribute("data-dec"),1);}
    else if((m=e.target.closest("[data-remove]"))){S.cart.splice(+m.getAttribute("data-remove"),1);}
    else if((m=e.target.closest("[data-quickpay]"))){
      var k=m.getAttribute("data-quickpay");S.payments={cash:0,upi:0,card:0};S.payments[k]=totals().total;
      ["cash","upi","card"].forEach(function(x){
        var el=root.querySelector("#posPay"+x.charAt(0).toUpperCase()+x.slice(1));if(el)el.value=S.payments[x];});
    }
    else if((m=e.target.closest("[data-resume]"))){
      var h=S.held.splice(+m.getAttribute("data-resume"),1)[0];
      S.cart=h.cart;S.billDiscount=h.billDiscount;S.customer=h.customer;S.phone=h.phone;S.payments=h.payments;
      buildUI(root);msg(root,"Held bill resumed: "+h.label,"pos-ok");return;
    }
    else if((m=e.target.closest("[data-drophold]"))){S.held.splice(+m.getAttribute("data-drophold"),1);}
    else if((m=e.target.closest("[data-pdel]"))){S.catalogue.splice(+m.getAttribute("data-pdel"),1);save();}
    else if((m=e.target.closest("[data-reprint]"))){
      if(!printReceipt(S.history[+m.getAttribute("data-reprint")]))
        msg(root,"The print window was blocked - allow pop-ups for this site, or use Receipt PDF.","pos-err");
      return;
    }
    else if((m=e.target.closest("[data-void]"))){
      var b=S.history[+m.getAttribute("data-void")];b.voided=true;
      b.lines.forEach(function(l){
        var p=S.catalogue.filter(function(x){return x.name===l.name;})[0];
        if(p&&p.stock!==""&&p.stock!=null)p.stock=+p.stock+l.qty;});
      save();msg(root,"Bill "+b.number+" voided. It stays in history marked VOID and leaves the day totals.","pos-warn");
    }
    else return;
    save();renderAll(root);
  });
  root.addEventListener("input",function(e){
    var el=e.target;
    if(el.id==="posSearch"){S.search=el.value;renderAll(root);
      var again=root.querySelector("#posSearch");again.focus();var v=again.value;again.value="";again.value=v;return;}
    if(el.id==="posCategory"){S.category=el.value;renderAll(root);return;}
    if(el.id==="posCustomer"){S.customer=el.value;renderAll(root);return;}
    if(el.id==="posPhone"){S.phone=el.value;renderAll(root);return;}
    if(el.id==="posBillDiscount"){S.billDiscount=parseFloat(el.value)||0;renderAll(root);return;}
    if(el.id==="posPayCash"||el.id==="posPayUpi"||el.id==="posPayCard"){
      S.payments[el.id.replace("posPay","").toLowerCase()]=parseFloat(el.value)||0;renderAll(root);return;}
    if(el.id==="posWidth"){S.settings.width=el.value;save();renderAll(root);return;}
    if(el.hasAttribute&&el.hasAttribute("data-disc")){
      S.cart[+el.getAttribute("data-disc")].discount=parseFloat(el.value)||0;renderAll(root);return;}
    if(el.hasAttribute&&el.hasAttribute("data-p")){
      var p=S.catalogue[+el.getAttribute("data-p")],f=el.getAttribute("data-f");
      p[f]=["price","rate"].indexOf(f)>=0?(parseFloat(el.value)||0):el.value;
      save();renderAll(root);
      var again2=root.querySelector('[data-p="'+el.getAttribute("data-p")+'"][data-f="'+f+'"]');
      if(again2&&document.activeElement!==again2){again2.focus();var v2=again2.value;again2.value="";again2.value=v2;}
      return;
    }
    var set={posShop:"shop",posGstin:"gstin",posFooter:"footer",posAddress:"address"};
    if(set[el.id]){S.settings[set[el.id]]=el.value;save();renderAll(root);}
  });
  root.addEventListener("keydown",function(e){
    if(e.target.id==="posCode"&&e.key==="Enter"){
      e.preventDefault();
      if(addByCode(root,e.target.value))e.target.value="";
    }
    if(e.target.id==="posSearch"&&e.key==="Enter"){
      var i=findByCode(S.catalogue,S.search);
      if(i>=0){addToCart(i);S.search="";buildUI(root);}
      else msg(root,"No product with SKU or barcode "+S.search+" - tap a product card instead.","pos-err");
    }
  });
  root.addEventListener("change",function(e){
    var el=e.target;
    if(el.id==="posTaxInclusive"){S.settings.taxInclusive=el.checked;save();renderAll(root);}
    if(el.id==="posPrinterMethod"){S.settings.printerMethod=el.value;save();
      msg(root,"Printer method set to "+el.options[el.selectedIndex].text+". Use Send to printer (ESC/POS) on the Bill tab.","pos-ok");}
    if(el.id==="posPrinterBaud"){S.settings.printerBaud=parseInt(el.value,10)||9600;save();}
    if(el.id==="posPrinterCut"){S.settings.printerCut=el.checked;save();}
    if(el.id==="posDrawerKick"){S.settings.drawerKick=el.checked;save();}
    if(el.id==="posScanFile"&&el.files&&el.files[0]){
      var file=el.files[0];
      if(typeof BarcodeDetector==="undefined"||typeof createImageBitmap==="undefined"){
        scanMsg(root,"This browser cannot decode barcodes from images either. Type the code above or use a hardware scanner.","pos-warn");
      }else{
        createImageBitmap(file).then(function(bmp){
          return new BarcodeDetector().detect(bmp);
        }).then(function(codes){
          if(codes&&codes.length&&codes[0].rawValue)addByCode(root,String(codes[0].rawValue));
          else scanMsg(root,"No barcode found in that image - try a sharper, closer photo, or type the code.","pos-err");
        }).catch(function(){scanMsg(root,"That image could not be decoded - try another photo, or type the code.","pos-err");});
      }
    }
    if(el.id==="posRemember"){
      S.remember=el.checked;
      if(S.remember){save();msg(root,"Saving is on: catalogue, settings, held bills and history will be kept in this browser only.","pos-ok");}
      else{try{localStorage.removeItem(LS_KEY);}catch(err){}
        msg(root,"Saving is off and saved POS data was deleted from this browser.","pos-ok");}
      renderAll(root);
    }
    if(el.id==="posRestore"&&el.files&&el.files[0]){
      el.files[0].text().then(function(txt){
        try{var d=JSON.parse(txt);
          if(!d||!Array.isArray(d.catalogue))throw new Error("shape");
          S.settings=Object.assign(S.settings,d.settings||{});
          S.catalogue=d.catalogue;S.held=d.held||[];S.history=d.history||[];S.counter=d.counter||1;
          buildUI(root);save();msg(root,"Backup restored: "+S.catalogue.length+" products, "+S.history.length+" bills.","pos-ok");
        }catch(err){msg(root,"That file is not a POS backup JSON from this tool - nothing was changed.","pos-err");}
      });
    }
  });
  function on(id,fn){var b=root.querySelector("#"+id);if(b)b.addEventListener("click",fn);}
  on("posScanStart",function(){startScan(root);});
  on("posScanStop",function(){stopScan(root);scanMsg(root,"Camera stopped.","");});
  on("posCodeAdd",function(){var el=root.querySelector("#posCode");
    if(!el.value.trim()){scanMsg(root,"Type or scan a barcode or SKU first.","pos-err");return;}
    if(addByCode(root,el.value))el.value="";});
  on("posEscpos",async function(){
    var bill=S.cart.length?currentBillDraft():(S.history.length?S.history[S.history.length-1]:null);
    if(!bill){msg(root,"Nothing to print yet - add a product or complete a bill first.","pos-err");return;}
    try{msg(root,await sendEscpos(root,bill),"pos-ok");}
    catch(err){msg(root,err.message||"The printer did not accept the receipt - check the method in Settings, or use the ESC/POS .bin file.","pos-err");}
  });
  on("posAddProduct",function(){S.catalogue.push({name:"New product",category:"General",sku:"",barcode:"",price:0,rate:5,stock:""});save();renderAll(root);});
  on("posClearCart",function(){S.cart=[];S.billDiscount=0;S.payments={cash:0,upi:0,card:0};buildUI(root);});
  on("posHold",function(){
    S.held.push({label:"Held "+new Date().toLocaleTimeString("en-IN")+(S.customer?" - "+S.customer:""),
      cart:S.cart,billDiscount:S.billDiscount,customer:S.customer,phone:S.phone,payments:S.payments});
    S.cart=[];S.billDiscount=0;S.customer="";S.phone="";S.payments={cash:0,upi:0,card:0};
    save();buildUI(root);msg(root,"Bill held. Resume it from the Held bills list when the customer returns.","pos-ok");
  });
  on("posComplete",function(){
    var bill=currentBillDraft();
    bill.lines.forEach(function(l){
      var p=S.catalogue.filter(function(x){return x.name===l.name;})[0];
      if(p&&p.stock!==""&&p.stock!=null)p.stock=Math.max(0,+p.stock-l.qty);});
    S.history.push(bill);S.counter++;
    S.cart=[];S.billDiscount=0;S.customer="";S.phone="";S.payments={cash:0,upi:0,card:0};
    save();buildUI(root);
    msg(root,"Bill "+bill.number+" completed: "+inr(bill.total)+(bill.change>0?", change "+inr(bill.change):"")+". Reprint it any time from History.","pos-ok");
  });
  on("posPrint",function(){
    if(!S.cart.length){msg(root,"The bill is empty - add a product before printing, or reprint a completed bill from History.","pos-err");return;}
    if(!printReceipt(currentBillDraft()))
      msg(root,"The print window was blocked - allow pop-ups for this site, or use Receipt PDF.","pos-err");
  });
  on("posPdf",async function(){
    if(!S.cart.length&&!S.history.length){msg(root,"Nothing to print yet - add a product or complete a bill first.","pos-err");return;}
    try{var bill=S.cart.length?currentBillDraft():S.history[S.history.length-1];
      var bytes=await receiptPdf(bill);
      dlBlob(new Blob([bytes],{type:"application/pdf"}),"receipt-"+bill.number+".pdf");
      msg(root,"Receipt PDF ready in the download bar.","pos-ok");
    }catch(err){msg(root,err.message,"pos-err");}
  });
  on("posReportCsv",function(){
    var today=localDateStr(new Date()),day=dayTotals(S.history,today);
    var rows=[["POS day report",today],["Bills",day.bills],["Sales",day.sales],["Tax",day.tax],
      ["CGST",day.cgst],["SGST",day.sgst],["Cash",day.payments.cash],["UPI",day.payments.upi],
      ["Card",day.payments.card],["Voided bills",day.voided],[],
      ["GST rate %","Taxable","Tax"]]
      .concat(day.byRate.map(function(r){return [r.rate,r.taxable,r.tax];}))
      .concat([[],["Bill","Time","Customer","Total","Voided"]])
      .concat(S.history.filter(function(b){return billLocalDay(b)===today;})
        .map(function(b){return [b.number,b.at,b.customer,b.total,b.voided?"yes":"no"];}));
    var csv=rows.map(function(r){return r.map(function(v){v=v==null?"":String(v);
      return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}).join(",");}).join("\n");
    dlBlob(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),"pos-day-report-"+today+".csv");
    msg(root,"Day report CSV ready in the download bar.","pos-ok");
  });
  on("posBackup",function(){
    dlBlob(new Blob([JSON.stringify({tool:"pos-bill",version:1,settings:S.settings,
      catalogue:S.catalogue,held:S.held,history:S.history,counter:S.counter},null,2)],
      {type:"application/json"}),"pos-backup.json");
    msg(root,"Backup JSON ready - restore it in Settings on any device.","pos-ok");
  });
  on("posClearSaved",function(){
    try{localStorage.removeItem(LS_KEY);}catch(e){}
    if(S.remember)save();
    msg(root,"Saved POS data cleared from this browser.","pos-ok");
  });
}
function init(){
  var root=document.getElementById("posRoot");if(!root)return;
  var saved=loadSaved();
  if(saved){S.remember=true;S.settings=Object.assign(S.settings,saved.settings||{});
    S.catalogue=saved.catalogue||S.catalogue;S.held=saved.held||[];
    S.history=saved.history||[];S.counter=saved.counter||1;}
  buildUI(root);
}
if(typeof window!=="undefined"){window.__widgetInit=window.__widgetInit||{};window.__widgetInit.posbill=init;}
__lazyFill("pos-bill",{id:"pos-bill",cat:"Business & Finance",name:"POS Bill Generator",
 desc:"Run a point-of-sale billing counter in your browser: product catalogue with categories, search, SKU and barcode lookup, camera barcode scanning with manual, image and hardware-scanner fallbacks, optional stock counts, a cart with quantity steppers and line and bill discounts, customer details, Cash, UPI, Card and split payments with change, hold and resume bills, thermal 58mm and 80mm plus A4 receipts by print, PDF or ESC/POS (file, WebUSB or Web Serial printer), bill history with reprint and void, day totals with payment and tax reports, and JSON backup. Starter products and barcodes are fictional; saving is off unless you turn it on, and nothing is uploaded.",
 sample:"",noInput:true,widget:"posbill",
 extras:'<div id="posRoot"><p class="msg">Loading the billing counter…</p></div>',
 run:function(){
   var today=localDateStr(new Date()),day=dayTotals(S.history,today),t=totals();
   return ["POS DAY SUMMARY — "+today,
     "Bills completed: "+day.bills+"  Sales: "+inr(day.sales)+"  Tax: "+inr(day.tax),
     "Cash "+inr(day.payments.cash)+" · UPI "+inr(day.payments.upi)+" · Card "+inr(day.payments.card),
     S.cart.length?("Current bill: "+S.cart.length+" line(s), total "+inr(t.total)+"."):"Current bill is empty."].join("\n");
 }});
})();
