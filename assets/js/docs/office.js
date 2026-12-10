"use strict";
/* Guide and cheatsheet entries for the Office tools. The four flagship tools are written by hand; the
   one-pair converters are generated from the pair table in office-convert.js so they stay in sync. */
var TOOL_DOCS=window.TOOL_DOCS||{};

TOOL_DOCS["sheet-studio"]={
 lead:"A spreadsheet editor that runs in your browser. Open an Excel, ODS or CSV file, edit values and formulas, then save it back as XLSX, XLS, ODS, CSV, TSV, HTML, JSON or Markdown.",
 steps:["Press Open or drop a file onto the grid. Start with Load sample if you just want to try it.","Click a cell and type, or press Enter or F2 to edit what is already there. Formulas start with an equals sign.","Use the toolbar to insert or delete rows and columns, sort by the active column, fill down or right, apply a number format (percent, currency, decimals, dates, scientific, text) and find or replace.","Choose Save as and pick the format. The download starts straight away."],
 tips:["Select a range to see Sum, Average, Count, Min and Max in the status line without writing a formula.","Copy from Excel or Google Sheets and paste into the grid: tab separated text lands in the right cells.","Use several sheets and refer to them with Sheet2!A1 or 'My Sheet'!A1:B9 in formulas.","Save as xlsx to keep formulas and number formats. CSV, HTML and Markdown save the values as displayed (for example 25.6%), JSON saves calculated values.","Excel number formats are read on open: percent, thousands separators, decimals, currency, dates and times, scientific and text. Editing changes the underlying value, the format only changes how it is shown."],
 traps:["Cell colours, fonts and borders are not kept. The free SheetJS build used here writes values, formulas and number formats only. Number formats are kept in XLSX and XLS but not in ODS, where the free writer drops them.","Sorting replaces formulas in the sorted rows with their values, because relative references would point at the wrong rows after the move.","Charts, pivot tables, macros and conditional formatting in an imported workbook are dropped.","Very large files (hundreds of thousands of rows) can be slow in a browser tab. Files over 60 MB are refused."],
 cheat:[
  {t:"Formulas supported",c:["Function","Example","Result"],r:[["SUM","=SUM(B2:B9)","Total of the range"],["AVERAGE","=AVERAGE(B2:B9)","Mean of the numbers"],["MIN / MAX","=MAX(C2:C9)","Smallest or largest"],["COUNT / COUNTA","=COUNTA(A2:A99)","Numbers / non-empty cells"],["IF","=IF(B2>100,\"high\",\"low\")","One of two results"],["IFERROR","=IFERROR(B2/C2,0)","Fallback on an error"],["AND / OR / NOT","=AND(B2>0,C2>0)","TRUE or FALSE"],["ROUND","=ROUND(B2*0.18,2)","Round to 2 decimals"],["SUMIF","=SUMIF(A2:A9,\"pen\",B2:B9)","Sum where criteria match"],["COUNTIF","=COUNTIF(B2:B9,\">50\")","Count where criteria match"],["AVERAGEIF","=AVERAGEIF(A2:A9,\"pen\",B2:B9)","Average where criteria match"],["VLOOKUP","=VLOOKUP(A2,F2:H9,3,FALSE)","Exact match lookup"],["INDEX / MATCH","=INDEX(B2:B9,MATCH(\"x\",A2:A9,0))","Position based lookup"],["CONCAT","=CONCAT(A2,\" \",B2)","Join text"],["LEFT / RIGHT / MID","=MID(A2,2,3)","Part of a text"],["UPPER / LOWER / TRIM","=TRIM(A2)","Clean text"],["TEXT","=TEXT(B2,\"0.0%\")","Format a number as text"],["MEDIAN / PRODUCT / MOD / INT / ABS / SQRT / POWER","=MOD(B2,7)","Maths helpers"],["TODAY / NOW","=TODAY()","Current date as a serial number"]]},
  {t:"Keyboard shortcuts",c:["Keys","Action"],r:[["Arrow keys","Move the active cell (Shift extends the selection)"],["Enter or F2","Edit the active cell"],["Tab / Shift+Tab","Commit and move right or left"],["Delete","Clear the selected cells"],["Ctrl+C / X / V","Copy, cut, paste (works with Excel)"],["Ctrl+Z / Ctrl+Y","Undo, redo"],["Ctrl+D / Ctrl+R","Fill down, fill right (formulas shift their references)"],["Ctrl+A","Select all data"],["Ctrl+F","Find and replace"],["Esc","Cancel an edit"]]},
  {t:"Errors you may see",c:["Shows","Meaning"],r:[["#DIV/0!","Division by zero"],["#VALUE!","Wrong type, such as adding text"],["#REF!","A cell, sheet or range that does not exist"],["#NAME?","Unknown function name"],["#N/A","Lookup found nothing"],["#NUM!","Impossible number, such as a negative square root"],["#CIRC!","A formula that depends on itself"]]}
 ],
 faq:[["Are my files uploaded?","No. The file is read and edited in this browser tab. Only the open source SheetJS library is fetched from this site the first time you use an editor."],["Why did my formatting disappear?","The free file writer stores values, formulas and number formats only. Keep the original in Excel if styling matters, and use this tool for data edits and conversions."],["Can it open .xlsb or old .xls files?","It opens .xls, .xlsx, .xlsm, .ods, .csv and .tsv. Binary .xlsb is not supported."],["Does it recalculate when I change a value?","Yes. Every formula recalculates after each edit, including formulas on other sheets."]],
 related:["office-converter","csv-studio","oc-csv-xlsx","oc-xlsx-json","doc-studio"]
};

TOOL_DOCS["doc-studio"]={
 lead:"A word processor in your browser. Open a Word, ODT, HTML, Markdown, RTF or text file, edit it on a page, then save it as DOCX, PDF, HTML, Markdown or plain text.",
 steps:["Press Open or drop a file, or just start typing on the blank page.","Format with the toolbar: paragraph style, font, size, bold, italic, colour, lists, links, images and tables.","Click inside a table to get row and column controls above the page.","Use Find to search and replace. The word count updates as you type.","Choose Save as. For PDF, pick Save as PDF in the print dialog."],
 tips:["Your work is autosaved in this browser. If the tab closes, reopen the tool and press Restore autosaved draft.","Paste from Word or a web page: scripts and Word-specific markup are stripped, headings, lists and tables are kept.","Opening a .docx keeps paragraph alignment, text colour, highlight, font size and font name set directly in the text, plus header and footer text.","Use Heading 1 to 3 for structure. They map to real Word heading styles in the DOCX, so Word's navigation pane works.","Save as Markdown to move text into a README or a notes app."],
 traps:["Comments, tracked changes, text boxes, columns and footnotes in an imported .docx are not preserved. Header and footer text is shown in read-only bands and written back on save as plain header and footer text with page number fields.","Old .doc files are not supported. Save them as .docx in Word or LibreOffice first.","The PDF route uses the browser print dialog, so choose Save as PDF as the destination and leave margins on default.","Autosave lives in this browser only. Clearing site data or using a private window removes it."],
 cheat:[
  {t:"Keyboard shortcuts",c:["Keys","Action"],r:[["Ctrl+B","Bold"],["Ctrl+I","Italic"],["Ctrl+U","Underline"],["Ctrl+Z / Ctrl+Y","Undo, redo"],["Ctrl+A","Select everything"],["Ctrl+F","Find and replace"],["Tab in a list","Not captured: use the indent buttons"]]},
  {t:"What converts to DOCX",c:["Element","Result in Word"],r:[["Heading 1 to 6","Heading styles"],["Bold, italic, underline, strike","Run formatting"],["Text colour, highlight, font, size","Run formatting"],["Paragraph alignment","Left, centre, right, justified"],["Header and footer bands","Real header and footer parts, with PAGE and NUMPAGES fields"],["Bulleted and numbered lists","Real Word lists, nested up to 9 levels"],["Tables","Bordered table with header shading"],["Images (PNG, JPEG, GIF)","Embedded pictures scaled to the page width"],["Links","Clickable hyperlinks"],["Code block","Shaded Consolas paragraphs"]]},
  {t:"Formats you can open",c:["Format","Notes"],r:[["DOCX","Headings, lists, tables, images, bold and italic"],["ODT","Headings, paragraphs, lists, simple tables"],["HTML","Scripts and event handlers are removed"],["Markdown","Headings, lists, tables, code, links, images"],["RTF","Text and paragraphs; formatting is simplified"],["TXT","Blank lines become paragraphs"]]}
 ],
 faq:[["Is this a full Word replacement?","No. It covers everyday writing and clean-up: structure, text formatting, lists, tables, images and links. Advanced layout such as columns, headers, footnotes and track changes needs a desktop editor."],["Why is the PDF made through print?","The print dialog gives a true PDF with selectable text and the exact formatting on screen, without shipping a heavy layout engine."],["Is my document uploaded?","No. Opening, editing and saving all happen in this tab."]],
 related:["office-converter","oc-md-docx","oc-docx-md","oc-html-docx","sheet-studio"]
};

TOOL_DOCS["slide-studio"]={
 lead:"A slide editor in your browser. Open a PowerPoint file, or build a deck from a Markdown outline, a Word document or a web page. Edit on the slide, add notes, present full screen and export PPTX or PDF.",
 steps:["Press Open and choose a .pptx, .md, .txt, .docx or .html file, or press Write as outline and type your slides.","Click a slide in the left rail. Click an object to select it, drag to move, use the corner handle to resize and double-click text to edit it.","Use the right panel for size, bold, colour, alignment, bullets and exact position.","Pick a theme, add speaker notes, then choose Present or Save as."],
 tips:["Outline syntax: # for the title slide, ## for each new slide, dashes for bullets, Note: for speaker notes, --- to force a new slide.","Press Fill from current deck in the outline box to see your slides as text and edit them in bulk.","Shift plus an arrow key nudges an object half an inch, an arrow alone nudges 0.05 inch.","Duplicate a good slide, then change the text, rather than rebuilding layouts."],
 traps:["Imported decks keep text, pictures, simple shapes, positions, colours and notes. Animations, transitions, charts, SmartArt and master slide designs are not kept, and tables become plain text rows.","Placeholders without their own position are placed using default title and body areas, so check imported slides.","Old .ppt files are not supported. Save as .pptx first.","The PDF route uses the browser print dialog. Choose Save as PDF and set margins to None."],
 cheat:[
  {t:"Markdown outline syntax",c:["You type","You get"],r:[["# Title","Title slide, centred"],["## Heading","A new slide with that title"],["- point","A bullet"],["Plain line","A bullet too, in a content slide"],["Note: text","Speaker notes for that slide"],["---","Start a new slide"],["![alt](data:image/png;base64,...)","A picture on the right of the slide"]]},
  {t:"Slide size and defaults",c:["Item","Value"],r:[["Slide size","13.333 x 7.5 inches (16:9)"],["Title size","36 pt bold"],["Body size","26 pt, reduced for long lists"],["Themes","Clean, Midnight, Cream, Ocean"],["Image types","PNG, JPEG, GIF"]]},
  {t:"Controls",c:["Action","How"],r:[["Move an object","Drag, or arrow keys"],["Resize","Drag the corner handle, or type Width and Height"],["Edit text","Double-click, Esc to finish"],["Delete","Delete key or the panel button"],["Duplicate","Ctrl+D"],["Undo, redo","Ctrl+Z, Ctrl+Y"],["Present","Arrows or Space to move, Esc to exit"]]}
 ],
 faq:[["Will the exported file open in PowerPoint?","Yes. The deck is written with the open source PptxGenJS library as a standard .pptx that opens in PowerPoint, Keynote, Google Slides and LibreOffice."],["Can it open any deck?","It opens modern .pptx files and reads text, pictures, shapes and notes. Complex designs may look simpler after import."],["Is anything uploaded?","No. Everything runs in this tab."]],
 related:["office-converter","oc-md-pptx","oc-docx-pptx","oc-pptx-md","doc-studio"]
};

TOOL_DOCS["office-converter"]={
 lead:"Convert between Excel, CSV, JSON, Word, ODT, HTML, Markdown, text and PowerPoint in your browser. Drop one or many files, choose the target format and download.",
 steps:["Drop files onto the box or choose them. Several files at once are fine.","Pick the target format. Only formats that make sense for your files are listed.","Press Convert. A single file downloads automatically; for several, download each or take them all as a ZIP."],
 tips:["Excel to CSV writes one CSV per sheet and names each after the sheet.","Markdown to PowerPoint turns each ## heading into a slide, which is the fastest way to draft a deck.","Word to Excel pulls out every table, one sheet per table."],
 traps:["Conversions keep content and structure, not exact styling. Fonts, colours, headers, footers and page layout are simplified.","Old binary .doc, .ppt and .xlsb files cannot be read. Re-save them in the modern format first.","A spreadsheet cannot be turned into slides directly. Convert it to Word or HTML first.","Formulas become calculated values in CSV, JSON, HTML and Markdown output."],
 cheat:[
  {t:"What converts to what",c:["From","To"],r:[["Excel, ODS, CSV, TSV, JSON","XLSX, XLS, ODS, CSV, TSV, JSON, DOCX, HTML, Markdown, text"],["Word, ODT, RTF","DOCX, HTML, Markdown, text, PPTX, and XLSX or CSV when tables exist"],["HTML, Markdown, text","DOCX, HTML, Markdown, text, PPTX, and XLSX when tables exist"],["PowerPoint (.pptx)","Markdown, DOCX, HTML, text, XLSX, CSV"]]}
 ],
 faq:[["Is there a size limit?","Files over 80 MB are skipped because a browser tab cannot hold them comfortably."],["Does it upload my files?","No. All conversion happens on your device."],["Can I edit before converting?","Yes. Open the file in Sheet Studio, Doc Studio or Slide Studio, edit and save in the format you need."]],
 related:["sheet-studio","doc-studio","slide-studio","oc-csv-xlsx","oc-docx-md"]
};

/* generated entries for the one-pair converters */
(function(){
  if(!window.OFFICE||!OFFICE.convertPairs)return;
  var NOTE={
    xlsx:"Formulas are converted to their calculated values in text formats. Colours and fonts are not carried over.",
    csv:"CSV has no types or sheets. Numbers and text are inferred from the content.",
    docx:"Styling is simplified to headings, lists, tables, bold, italic, links and images.",
    pptx:"Only text, pictures, simple shapes, positions and notes are kept. Animations and charts are dropped.",
    md:"Markdown keeps structure but not colours, fonts or page layout.",
    html:"Scripts and event handlers are removed for safety.",
    json:"JSON keys come from the first row, so make sure the header row is clean.",
    ods:"OpenDocument files open in LibreOffice and OpenOffice as well as Excel.",
    xls:"The old .xls format has a limit of 65,536 rows and 256 columns.",
    odt:"Tables, headings, lists and bold or italic text are kept.",
    txt:"Plain text has no formatting, so blank lines become paragraphs.",
    tsv:"TSV is tab separated, which survives commas inside values.",
    rtf:"RTF import reads the text and paragraphs. Formatting is simplified."
  };
  var LBL={xlsx:"Excel",xls:"Excel 97",ods:"ODS",csv:"CSV",tsv:"TSV",json:"JSON",docx:"Word",odt:"ODT",rtf:"RTF",html:"HTML",md:"Markdown",txt:"text",pptx:"PowerPoint"};
  OFFICE.convertPairs.forEach(function(p){
    var id="oc-"+p[0]+"-"+p[1],from=LBL[p[0]],to=LBL[p[1]];
    var same=OFFICE.convertPairs.filter(function(q){return q!==p&&(q[0]===p[0]||q[1]===p[1]);}).slice(0,3).map(function(q){return "oc-"+q[0]+"-"+q[1];});
    var studio=/^(xlsx|xls|ods|csv|tsv|json)$/.test(p[0])?"sheet-studio":/^(pptx)$/.test(p[0])?"slide-studio":"doc-studio";
    TOOL_DOCS[id]={
     lead:p[3]+" Everything runs in your browser.",
     steps:["Drop your "+from+" file onto the box, or press Choose files.","The "+to+" file is created and downloads automatically. If you add several files, press Convert and download each result or all as a ZIP.","Open the result in your usual app to check it."],
     tips:["Open the file in "+(studio==="sheet-studio"?"Sheet Studio":studio==="slide-studio"?"Slide Studio":"Doc Studio")+" first if you want to edit before converting.","Convert a small sample first when you have a long batch."],
     traps:[NOTE[p[1]]||"Check the result before sharing it.",NOTE[p[0]]||"Very large files can be slow in a browser tab."],
     cheat:[{t:from+" to "+to+" at a glance",c:["Item","What happens"],r:[["Text and values","Kept"],["Structure","Kept where "+to+" supports it"],["Fonts, colours, layout","Simplified or dropped"],["Images","Kept in Word, HTML and PowerPoint output where present"],["Privacy","Processed on your device, no upload"]]}],
     faq:[["Is my file uploaded?","No. The conversion runs in this tab using open source libraries served with the site."],["Why does the result look plainer?","The converter keeps content and structure. Exact styling is not carried between formats."]],
     related:[studio].concat(same,["office-converter"]).slice(0,5)
    };
  });
})();
