/* Stackpile tool: print-size (Images). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("print-size",{id:"print-size",cat:"Images",name:"Image DPI & Paper Size Calculator",desc:"Enter pixel width and height to see print sizes at 300 / 150 / 72 DPI, whether the image fits A4, Letter and photo sheets inside your margins, the effective DPI when fitted, and the pixels a target sheet needs at your chosen DPI.",
 sample:"3000 | 2000",
 run:function(inp){
  var SHEETS={"A3":[297,420],"A4":[210,297],"A5":[148,210],"Letter":[215.9,279.4],"Legal":[215.9,355.6],"Tabloid":[279.4,431.8],"Photo 4\u00d76 in":[101.6,152.4],"Photo 5\u00d77 in":[127,177.8],"Photo 8\u00d710 in":[203.2,254]};
  var p=String(inp||"").split("|").map(function(x){return x.trim();});
  function wholePx(raw,label){
    if(raw===undefined||raw==="")throw new Error("Enter the pixel "+label+" as a whole number — e.g. 3000 | 2000.");
    if(!/^\d+$/.test(raw))throw new Error("Pixel "+label+" must be a whole number above zero — you entered \u201c"+raw+"\u201d. Pixels cannot be negative or fractional.");
    var v=parseInt(raw,10);
    if(v<1||v>100000)throw new Error("Pixel "+label+" must be between 1 and 100,000 — you entered "+v+".");
    return v;
  }
  var w=wholePx(p[0],"width"),h=wholePx(p[1],"height");
  var sheetName=p[2]||"A4";
  if(!SHEETS[sheetName])throw new Error("Unknown sheet \u201c"+sheetName+"\u201d — choose one of: "+Object.keys(SHEETS).join(", ")+".");
  var margin=10;
  if(p[3]!==undefined&&p[3]!==""){
    if(!/^\d+(\.\d+)?$/.test(p[3]))throw new Error("Margin must be a number of millimetres, 0 or more — you entered \u201c"+p[3]+"\u201d.");
    margin=parseFloat(p[3]);
    if(margin>50)throw new Error("Margin must be 50 mm or less — you entered "+margin+" mm.");
  }
  var dpi=300;
  if(p[4]!==undefined&&p[4]!==""){
    if(!/^\d+$/.test(p[4]))throw new Error("Target DPI must be a whole number — you entered \u201c"+p[4]+"\u201d.");
    dpi=parseInt(p[4],10);
    if(dpi<36||dpi>1200)throw new Error("Target DPI must be between 36 and 1,200 — you entered "+dpi+".");
  }
  var sheet=SHEETS[sheetName];
  if(margin*2>=Math.min(sheet[0],sheet[1]))throw new Error("A "+margin+" mm margin each side leaves no printable area on "+sheetName+" ("+sheet[0]+" \u00d7 "+sheet[1]+" mm). Reduce the margin.");
  function cm(px,d){return (px/d*2.54).toFixed(1);}
  function inch(px,d){return (px/d).toFixed(1);}
  /* Fit the whole image inside the printable area; turn the sheet
     whichever way gives the larger printed image. */
  function fit(sw,sh){
    var pw=sw-margin*2,ph=sh-margin*2;
    var scale=Math.min(pw/w,ph/h); /* mm per pixel */
    return {pw:pw,ph:ph,printedW:w*scale,printedH:h*scale,scale:scale};
  }
  var fitA=fit(sheet[0],sheet[1]),fitB=fit(sheet[1],sheet[0]);
  var best=fitB.scale>fitA.scale?fitB:fitA;
  var turned=best===fitB;
  var effDpi=Math.round(w/(best.printedW/25.4));
  var verdict=effDpi>=300?"photo quality":effDpi>=200?"good for most prints":effDpi>=150?"acceptable, especially at a distance":"soft — expect visible pixelation up close";
  var needW=Math.round(best.pw/25.4*dpi),needH=Math.round(best.ph/25.4*dpi);
  var lines=[
    "Image: "+w+" \u00d7 "+h+" px",
    "",
    "Print size at 300 DPI (photo quality): "+cm(w,300)+" \u00d7 "+cm(h,300)+" cm ("+inch(w,300)+" \u00d7 "+inch(h,300)+" in)",
    "Print size at 150 DPI (poster / large): "+cm(w,150)+" \u00d7 "+cm(h,150)+" cm ("+inch(w,150)+" \u00d7 "+inch(h,150)+" in)",
    "Print size at 72 DPI (screen): "+cm(w,72)+" \u00d7 "+cm(h,72)+" cm ("+inch(w,72)+" \u00d7 "+inch(h,72)+" in)",
    "",
    "Target sheet: "+sheetName+" ("+sheet[0]+" \u00d7 "+sheet[1]+" mm), "+margin+" mm margins"+(turned?", sheet turned sideways for the better fit":""),
    "Printable area: "+best.pw.toFixed(0)+" \u00d7 "+best.ph.toFixed(0)+" mm",
    "Fitted inside it, this image prints at "+best.printedW.toFixed(0)+" \u00d7 "+best.printedH.toFixed(0)+" mm — effective "+effDpi+" DPI ("+verdict+").",
    "To fill the printable area at "+dpi+" DPI you need "+needW+" \u00d7 "+needH+" px; this image has "+w+" \u00d7 "+h+" px ("+(w>=needW&&h>=needH?"enough pixels":"not quite enough pixels for a full-bleed fill at that DPI")+")."
  ];
  return lines.join("\n");
 }});
