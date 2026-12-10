/* Stackpile tool: pdf-form-creator (PDF). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pdf-form-creator",{id:"pdf-form-creator",cat:"PDF",name:"Fillable PDF Form Creator",desc:"Design a real fillable PDF form from a field list — text boxes, multiline areas, dropdowns and checkboxes laid out on A4 pages — and download it ready to send. The fields are true AcroForm fields, fillable in any PDF reader.",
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
 }});
