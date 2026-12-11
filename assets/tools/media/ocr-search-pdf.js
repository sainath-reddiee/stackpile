/* Stackpile tool: ocr-search-pdf (Media). Loaded on demand by assets/js/tool-lazy.js.
   Batch 4 parity: OCR language picker matching scan-pdf's 22 languages
   (same Tesseract codes), English by default as before.
   The shared core (assets/js/app-part-11.js runOcrSearchPdf) hardcodes
   Tesseract.recognize(canvas, "eng"), so this file wraps that one call:
   while this tool (or ocr) is active, the chosen language code replaces
   "eng"; every other tool and call passes through untouched. The wrapper
   is installed once for the session (shared guard with ocr.js, whichever
   loads first) and re-attempted on picker change and on the Run button
   (capture phase) in case the Tesseract CDN script arrived after this
   file. Language data downloads once per language on first use and is
   then cached by the browser.
   Honest limit, stated in the UI: the core writes the invisible text
   layer with a Latin (Helvetica/WinAnsi) font and strips other scripts,
   so for Hindi, Tamil, Arabic, Chinese and similar scripts recognition
   runs in the chosen language but the searchable layer may come out
   empty until the core embeds a Unicode font the way scan-pdf does.
   Latin-script languages (English, Spanish, French, German, Portuguese,
   Italian, Dutch, and transliterated text) search and copy as before. */
"use strict";
(function(){
 var LANGS=[
  ["eng","English"],["hin","Hindi (हिन्दी)"],["tam","Tamil (தமிழ்)"],["tel","Telugu (తెలుగు)"],
  ["kan","Kannada (ಕನ್ನಡ)"],["mal","Malayalam (മലയാളം)"],["ben","Bengali (বাংলা)"],["mar","Marathi (मराठी)"],
  ["guj","Gujarati (ગુજરાતી)"],["pan","Punjabi (ਪੰਜਾਬੀ)"],["urd","Urdu (اردو)"],["ara","Arabic (العربية)"],
  ["spa","Spanish"],["fra","French"],["deu","German"],["por","Portuguese"],["ita","Italian"],
  ["nld","Dutch"],["rus","Russian (Русский)"],["jpn","Japanese (日本語)"],["kor","Korean (한국어)"],
  ["chi_sim","Chinese, Simplified (简体中文)"]
 ];
 var LABEL={};
 LANGS.forEach(function(l){LABEL[l[0]]=l[1].replace(/\s*\(.*\)\s*$/,"");});
 var fileOptsHtml=
  '<div style="box-sizing:border-box;max-width:100%;margin:8px 0">'
 +'<label class="f" for="ocrSearchLang">OCR language</label>'
 +'<select id="ocrSearchLang" style="width:100%;max-width:340px;box-sizing:border-box">'
 +LANGS.map(function(l){return '<option value="'+l[0]+'"'+(l[0]==="eng"?" selected":"")+'>'+l[1]+"</option>";}).join("")
 +'</select>'
 +'<p class="msg" id="ocrSearchLangHint" role="status" aria-live="polite" style="margin:8px 0 0">Pick the language the page is written in — the engine cannot reliably auto-detect it. The OCR engine and the chosen language data download once on first use (English about 3 MB, other languages a few MB), then your browser caches them; covers the first 5 pages of a PDF and your file is never uploaded. One limit: the searchable text layer uses a Latin font, so for scripts like Hindi, Tamil, Arabic or Chinese the PDF keeps the page image but search and copy may find little or nothing.</p>'
 +'</div>';

 function installLangPatch(){
   try{
     if(typeof Tesseract==="undefined"||!Tesseract||typeof Tesseract.recognize!=="function")return;
     if(Tesseract.recognize.__spOcrLang)return;
     var orig=Tesseract.recognize;
     var wrapped=function(input,lang,options){
       try{
         if(typeof activeTool!=="undefined"&&activeTool
            &&(activeTool.id==="ocr"||activeTool.id==="ocr-search-pdf")){
           var sel=document.getElementById(activeTool.id==="ocr"?"ocrLang":"ocrSearchLang");
           if(sel&&LABEL[sel.value])lang=sel.value;
         }
       }catch(e){}
       return orig.call(this,input,lang,options);
     };
     wrapped.__spOcrLang=1;
     Tesseract.recognize=wrapped;
   }catch(e){}
 }
 if(!window.__spOcrLangB4){
   window.__spOcrLangB4=1;
   document.addEventListener("change",function(e){
     if(!e.target||(e.target.id!=="ocrLang"&&e.target.id!=="ocrSearchLang"))return;
     installLangPatch();
     var hint=document.getElementById(e.target.id==="ocrLang"?"ocrLangHint":"ocrSearchLangHint");
     if(hint&&LABEL[e.target.value])hint.textContent=LABEL[e.target.value]
       +" language data downloads once on first use (a few MB), then your browser caches it and recognition runs on your device. Your file is never uploaded."
       +(e.target.id==="ocrSearchLang"?" The searchable text layer uses a Latin font, so for non-Latin scripts search and copy may find little or nothing.":"");
   });
   /* Capture phase: runs before the core's Run handler, so the patch is in
      place even if Tesseract loaded after this tool file. */
   document.addEventListener("click",function(e){
     if(e.target&&e.target.closest&&e.target.closest("#fileRun"))installLangPatch();
   },true);
 }
 installLangPatch();

 __lazyFill("ocr-search-pdf",{id:"ocr-search-pdf",cat:"Media",name:"OCR → Searchable PDF",
  desc:"Make a scanned image or image-only PDF searchable: each page is read with OCR and rebuilt as a PDF with an invisible text layer over the page image, so find, selection and copy work. Pick the page language — 22 languages including Hindi, Tamil and Telugu; the OCR engine and language data download once on first use (needs a connection once) and it covers the first 5 pages of a PDF. The text layer uses a Latin font, so non-Latin scripts may not search or copy yet. OCR mistakes become searchable mistakes — proofread critical documents.",
  special:"ocr",ocrMode:"search",fileAccept:"image/*,application/pdf",fileOpts:fileOptsHtml,sample:""});
})();
