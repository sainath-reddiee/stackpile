/* Stackpile tool: barcode-gen (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("barcode-gen",{id:"barcode-gen",cat:"Business & Finance",name:"Barcode Generator (EAN-13 / UPC / Code 128)",desc:"Real, scannable barcodes as SVG. EAN-13 and UPC-A check digits are computed for you — give the first 12 (or 11) digits.",sample:"590123412345",
 extras:'<div class="row"><div><label class="f" for="bcFmt">Format</label><select id="bcFmt"><option value="EAN13">EAN-13 (give 12 digits, check digit added)</option><option value="UPC">UPC-A (give 11 digits)</option><option value="CODE128">Code 128 (any text)</option></select></div></div>',
 run:function(inp){
   if(typeof JsBarcode==="undefined")return "The barcode library didn't load — check your connection and reload the page.";
   var fmt=$("bcFmt").value,val=inp.trim();
   function checkDigit(digits,weights){var sum=0;for(var i=0;i<digits.length;i++)sum+=(+digits[i])*weights[i%weights.length];return (10-(sum%10))%10;}
   if(fmt==="EAN13"){if(!/^\d{12}$/.test(val))throw new Error("EAN-13 needs exactly 12 digits (the 13th check digit is computed).");val=val+checkDigit(val,[1,3]);}
   if(fmt==="UPC"){if(!/^\d{11}$/.test(val))throw new Error("UPC-A needs exactly 11 digits (the 12th check digit is computed).");val=val+checkDigit(val,[3,1]);}
   var svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
   try{JsBarcode(svg,val,{format:fmt,displayValue:true,fontSize:16,margin:8});}catch(e){throw new Error("That value cannot be encoded as "+fmt+": "+(e.message||e));}
   return new XMLSerializer().serializeToString(svg)+"\n\nEncoded value: "+val+"\nSave the markup above as barcode.svg. Generated locally with JsBarcode (MIT).";
 }});
