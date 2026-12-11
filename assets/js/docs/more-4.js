"use strict";
var TOOL_DOCS=window.TOOL_DOCS||{};

/* Shared reference tables for this file */
var M4_SZ={t:"Standard paper sizes",c:["Size","Points (W x H)","Millimetres"],r:[["A3","842 x 1191","297 x 420"],["A4","595 x 842","210 x 297"],["A5","420 x 595","148 x 210"],["US Letter","612 x 792","216 x 279"],["US Legal","612 x 1008","216 x 356"]]};
var M4_RNG={t:"Page list syntax",c:["Entry","Meaning"],r:[["3","Page 3 only"],["2-5","Pages 2 to 5"],["1-3,7","Pages 1 to 3, and page 7"],["2,4-5","Pages 2, 4 and 5"]]};

TOOL_DOCS["text-pdf"]={
 lead:"Turn pasted plain text into a downloadable PDF, one input line per PDF line. Good for quick notes, reports and exports without a word processor.",
 steps:["Paste or type your text into the input box.","Press Run to build the PDF in your browser.","Use the Download button to save document.pdf."],
 tips:["Blank lines in the input become blank lines in the PDF, so use them to separate paragraphs.","Use JSON to PDF or Markdown to PDF when your source is structured."],
 traps:["Only Latin-1 and common symbols are preserved. Scripts outside that range may be substituted.","Input is treated as plain text, so there is no bold, headings or images."],
 cheat:[{t:"Related text-to-PDF tools",c:["Source","Tool"],r:[["JSON document","json-to-pdf"],["Markdown (.md)","md-pdf"],["Word (.docx)","docx-pdf"],["Images","jpg-pdf"]]}],
 faq:[["Can I change the font or page size?","No. The tool uses a fixed layout. Use Markdown to PDF for headings and lists."]],
 related:["md-pdf","json-to-pdf","docx-pdf","jpg-pdf"]};

TOOL_DOCS["pdf-merge"]={
 lead:"Combine several PDFs into one file. You can reorder or remove files in a list first, with each file's page count and first-page thumbnail shown. Files never leave your device.",
 steps:["Choose two or more PDF files.","Use Earlier, Later and Remove in the list to set the order.","Press Merge PDFs and download the merged file, named after your first file."],
 tips:["Check the thumbnails and page counts before merging so the order is right the first time.","Merged files are appended whole, so trim unwanted pages first with Delete PDF Pages.","Worked example: a 3-page cover letter, a 5-page report and a 2-page appendix merge into one 10-page file, in that queue order, named after the cover letter with a merged suffix."],
 traps:["Password-protected PDFs must be unlocked first (see Unlock PDF).","Bookmarks and form data from the source files may not carry over.","Symptom: 'This PDF is password-protected' stops the merge. Cause: one queued file needs its open password. Fix: run that file through Unlock PDF, then queue the unlocked copy in its place.","Symptom: 'Couldn't read this file as a PDF' names a damaged input rather than a wrong order. Fix: try Repair PDF on that one file, or swap in a fresh copy, before merging again."],
 cheat:[{t:"Joining PDFs in other ways",c:["Goal","Tool"],r:[["Alternate pages of two files","pdf-altmerge"],["Front and back scans","pdf-interleave"],["Insert one file inside another","pdf-insert-pages"],["Combine images into a PDF","jpg-pdf"]]}],
 faq:[["Is there a file limit?","No fixed count or size cap is stated in the tool. Every queued file is loaded and copied in your browser tab, so the practical ceiling is that device's memory; very large sets are safer merged in two smaller batches."],
["Can I merge only some pages of a file?","Not inside Merge PDF, which appends each file whole. First extract the pages you want with Split PDF in Extract a page range mode, or trim the extras with Delete PDF Pages, then queue the trimmed copy."],
["What order do the pages end up in?","Pages follow the queue exactly: all pages of the first file, then all pages of the second, and so on. Use Earlier and Later beside a file to move it, and check its thumbnail and page count before pressing Merge PDFs."],
["Does merging shrink the file or change quality?","Neither is the goal here. Pages are copied into a new PDF without re-rendering, so text stays selectable and images keep their quality; the result is roughly the inputs combined. Run Compress PDF afterwards if the merged file is too big to send."],
["Are my PDFs uploaded to a server?","No. The queue, thumbnails and page copying all happen in this browser tab, and the merged file is offered as a local download. Closing the tab discards the working copies; only the file you download is kept."],
["Merge, alternate-merge or interleave: which one?","Use Merge PDF for whole files end to end. Alternate-Merge interleaves pages from two files one-for-one, Interleave PDFs is built for front-and-back scan batches, and Insert Pages drops one file inside another at a chosen page."]],
 related:["pdf-split","pdf-altmerge","pdf-insert-pages","pdf-reorder","pdf-studio"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs PDF2Go","vs-pdf2go"],["Stackpile vs Soda PDF","vs-sodapdf"]]};

TOOL_DOCS["pdf-split"]={
 lead:"Split a PDF in four ways: extract a page range as one PDF, save every page as its own PDF, cut it into fixed-size parts, or split it into two halves. A live list shows the files you will get before you run it.",
 steps:["Choose a PDF.","Pick a Split mode: Extract a page range, Every page as its own PDF, Fixed-size parts, or Two halves.","For range mode enter pages such as 1-3,5 (the box starts at 1-3). For Fixed-size parts, replace that with how many pages each part should hold.","Check the live list of files you will get, then run and download the PDF or ZIP."],
 tips:["Range mode merges all listed pages into a single output file in ascending order.","When a split makes several files, download each one on its own or all together as a ZIP.","Worked example: a 25-page report in Fixed-size parts at 10 pages per part gives three files holding pages 1-10, 11-20 and 21-25; the last part is short rather than padded."],
 traps:["A page number outside the document stops the split with a plain error naming the page.","The pages box is only used in range and parts modes; it is switched off for the other two.","Symptom: 'Page 30 isn't in this PDF - it has 25 pages.' Cause: a range entry runs past the end. Fix: correct that number; the tool refuses to guess or silently drop it.","Symptom: 'Type how many pages each part should hold, like 2.' Cause: Fixed-size parts still has a range such as 1-3 in the box. Fix: replace it with one whole number between 1 and the page count."],
 cheat:[{t:"Split modes",c:["Mode","Output"],r:[["Extract a page range","One PDF, named after your file and the pages"],["Every page as its own PDF","One PDF per page, plus a ZIP of them all"],["Fixed-size parts","One PDF per part, plus a ZIP of them all"],["Two halves","Two PDFs, plus a ZIP of both"]]},M4_RNG],
 faq:[["Which split mode should I choose?","Extract a page range when you want selected pages as one PDF. Every page as its own PDF suits page-by-page filing, Fixed-size parts suits email-sized chunks, and Two halves is the quick front-half, back-half cut."],
["Which tool splits by file size?","Use Split PDF by File Size when each part must stay under a megabyte limit. Split by Bookmarks cuts at chapter headings, and Split by Text Search keeps pages containing a word; this tool only counts pages."],
["What happens with an odd page count in Two halves?","The first half takes the extra page. A 25-page file becomes pages 1-13 and 14-25, because the split point rounds up. A one-page PDF cannot be halved at all and the tool says there is nothing to split."],
["How are the output files named and delivered?","Parts are named after your file plus their pages, such as report-pages-11-20.pdf. Up to 12 parts are offered as separate downloads plus a ZIP; beyond 12, everything arrives inside the ZIP so your browser is not flooded."],
["Does splitting reduce quality or break selectable text?","No. Pages are copied into new PDFs untouched, so text remains selectable and images are not re-encoded. That also means a part holding one huge scanned page can still be large; Compress PDF is the tool for shrinking."],
["Is the original PDF changed or uploaded?","Neither. Splitting reads the file in your browser and builds the parts locally for download. Your original stays exactly as it was, so you can re-run with different ranges until the parts look right."]],
 related:["pdf-chunks","pdf-split-half","pdf-split-size","pdf-split-bookmark","pdf-delete"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Soda PDF","vs-sodapdf"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["pdf-compress"]={
 lead:"Shrink a PDF either by a lossless re-save, or by re-rendering every page as a JPEG at Screen, Balanced or Press quality. The smallest honest result wins, and a bigger file is never pushed as the download.",
 steps:["Choose a PDF.","Pick a Compression level: Lossless, Screen - smallest, Balanced (selected by default) or Press quality.","Press Compress PDF and compare the before and after sizes.","Download the compressed file, or keep your original if the tool says it is already optimised."],
 tips:["Try lossless first. It keeps text and images intact.","Use Screen for email and on-screen reading, Press when print quality matters.","Worked example: an A4 page at Screen's 100 DPI renders about 827 x 1169 pixels, while Balanced at 150 DPI renders about 1240 x 1754. That pixel jump is why Balanced stays sharper and usually lands larger."],
 traps:["Quality levels turn pages into images, so text is no longer selectable or searchable.","If nothing beats your original, the tool says so and leads with keep your original instead of a download.","Scanned PDFs barely shrink with the lossless option.","Symptom: 'Already optimised - keep your original.' Cause: even the smallest result was no smaller than your file, common with text-only PDFs. Fix: keep the original, or drop to Screen if you have not tried it.","Symptom: the compressed copy will not let you select or search text. Cause: Screen, Balanced and Press rebuild pages as JPEG pictures. Fix: use Lossless, which only tidies the file structure and leaves the text layer alone."],
 cheat:[{t:"Compression presets",c:["Preset","Resolution","JPEG quality"],r:[["Lossless re-save","unchanged","unchanged"],["Screen","100 DPI","55%"],["Balanced","150 DPI","72%"],["Press","220 DPI","85%"]]}],
 faq:[["Which level should I pick for an upload limit?","Start with Balanced, the default at 150 DPI and 72% JPEG quality. If the result still misses your limit, re-run at Screen (100 DPI, 55%). There is no exact target-size box, so check the after size against your limit each run."],
["Why did my file get bigger?","Re-encoding pages as images can outweigh the original, especially for text-heavy PDFs whose words cost almost nothing to store. The tool compares honestly: if nothing beats your original, it says so and leads with keeping the original instead."],
["What does Lossless actually change?","Lossless re-saves the PDF with object streams, tidying how the file's internal pieces are packed. Text, images and layout are untouched and stay selectable. Savings are often small, and scanned PDFs barely shrink this way."],
["Why does a quality level sometimes keep my text selectable?","The lossless re-save is always tried alongside the re-encode, and the smallest result wins. When lossless beats Screen, Balanced or Press, you get the lossless copy with full quality, and the result card tells you that is what happened."],
["Can I compress a password-protected PDF?","Unlock it first. A locked file cannot be re-rendered or re-saved here, so run Unlock PDF with its open password, compress the unlocked copy, then protect it again afterwards if it still needs a password."],
["Does the PDF leave my device to be compressed?","No. Rendering, JPEG re-encoding and the size comparison all run in your browser, and the smaller file is handed back as a download. That matters for contracts and ID scans you would not send to a stranger's server."]],
 related:["pdf-size-analyzer","pdf-grayscale","pdf-rasterize","pdf-split-size","pdf-info"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Smallpdf","vs-smallpdf"],["Stackpile vs PDF2Go","vs-pdf2go"]]};

TOOL_DOCS["pdf-rotate"]={
 lead:"Turn pages the right way up. See every page as a thumbnail, rotate single pages or all of them by 90, 180 or 270 degrees. The rotation is added to each page's existing rotation.",
 steps:["Choose a PDF; its pages appear as thumbnails.","Tap Turn on single pages, or choose an angle to rotate every page.","Press Rotate and download the turned file."],
 tips:["Use 90 for pages that are sideways clockwise, 270 for the opposite direction.","For an odd angle such as 5 degrees, use Rotate PDF by Custom Degrees.","Worked example: a scan already stored at 90 degrees, turned another 90 here, ends at 180 because angles add to the existing rotation. Four quarter turns on one page bring it back upright."],
 traps:["The button stays switched off until at least one page is turned, so an unchanged copy is never produced by accident.","Symptom: 'Turn a page first - tap Turn on a page, or choose an angle for all pages.' Cause: no page has a pending turn. Fix: tap Turn under one thumbnail, or pick 90, 180 or 270 in Rotate every page by.","Symptom: the page turned the wrong way and now faces left instead of right. Cause: 90 and 270 are opposite quarter turns. Fix: re-run the original choosing the other angle, rather than turning the wrong copy further."],
 cheat:[{t:"Rotation angles",c:["Angle","Result"],r:[["90","Quarter turn clockwise"],["180","Upside down"],["270","Quarter turn counterclockwise"]]}],
 faq:[["Can I rotate only some pages?","Yes. Tap Turn under just those pages in the thumbnail strip; the badge on each page shows how far it will turn, and untouched pages are copied across exactly as they were. Mixed angles in one run are fine."],
["What is the difference between 90 right and 90 left?","The Rotate every page by menu offers 90 degrees right, 180 degrees, and 90 degrees left (stored as 270). Pick right when page tops point left, left when tops point right, and 180 for fully upside-down scans."],
["Does rotating blur the page or break the text?","No. Rotation here only changes each page's stored rotation value; nothing is re-rendered or re-encoded. Text stays selectable, images keep their resolution, and the file size barely moves, which the result card shows side by side."],
["My PDF is mirrored, not rotated. What fixes that?","Use Flip PDF Pages instead. Rotating turns a page while text still reads normally; mirroring reverses left and right like a reflection, which rotation can never undo. Flip offers Horizontal, Vertical or Both for that job."],
["Can I straighten a slightly crooked scan, like 3 degrees?","Not with these quarter turns. Rotate PDF by Custom Degrees turns pages by any angle for small deskew-style corrections, while this tool is deliberately limited to 90, 180 and 270 so uprighting sideways pages stays one tap."]],
 related:["pdf-rotate-custom","pdf-studio","pdf-reorder","pdf-crop"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Sejda","vs-sejda"]]};
TOOL_DOCS["pdf-flip"]={
 lead:"Mirror PDF pages horizontally, vertically or both, for transfer printing, iron-on designs and fixing mirrored scans. Flip all pages, odd or even pages, or a page range. Text stays selectable but reads backwards on flipped pages, exactly as it will print.",
 steps:["Choose a PDF.","Pick Horizontal, Vertical or Both, and which pages to flip.","Run and download the flipped copy."],
 tips:["Horizontal is the iron-on and T-shirt transfer setting.","Both is a half turn plus a mirror, which fixes scans that came out upside down and mirrored.","Flip only the design pages with a range like 2,4-6 and leave text pages readable."],
 traps:["Flipped text reads backwards on screen too. That is correct for transfer printing, not a fault.","Pages are rebuilt as embedded copies, so links and annotations do not carry over."],
 cheat:[{t:"Flip choices",c:["Choice","Result"],r:[["Horizontal","Left and right swap"],["Vertical","Top and bottom swap"],["Both","Left-right and top-bottom swap"]]}],
 faq:[["Is this the same as rotate?","No. Rotating turns the page and text still reads normally. Mirroring reverses it, like a reflection."]],
 related:["pdf-rotate","pdf-rotate-custom","pdf-crop","pdf-reorder"]};
TOOL_DOCS["pdf-flip"]={
 lead:"Mirror PDF pages horizontally, vertically or both, for transfer printing, iron-on designs and fixing mirrored scans. Flip all pages, odd or even pages, or a page range. Text stays selectable but reads backwards on flipped pages, exactly as it will print.",
 steps:["Choose a PDF.","Pick Horizontal, Vertical or Both, and which pages to flip.","Run and download the flipped copy."],
 tips:["Horizontal is the iron-on and T-shirt transfer setting.","Both is a half turn plus a mirror, which fixes scans that came out upside down and mirrored.","Flip only the design pages with a range like 2,4-6 and leave text pages readable."],
 traps:["Flipped text reads backwards on screen too. That is correct for transfer printing, not a fault.","Pages are rebuilt as embedded copies, so links and annotations do not carry over."],
 cheat:[{t:"Flip choices",c:["Choice","Result"],r:[["Horizontal","Left and right swap"],["Vertical","Top and bottom swap"],["Both","Left-right and top-bottom swap"]]}],
 faq:[["Is this the same as rotate?","No. Rotating turns the page and text still reads normally. Mirroring reverses it, like a reflection."]],
 related:["pdf-rotate","pdf-rotate-custom","pdf-crop","pdf-reorder"]};


TOOL_DOCS["pdf-watermark"]={
 lead:"Stamp a text or image watermark on chosen pages of a PDF. Set the font, size, colour, opacity and rotation, place it in a nine-position grid or tile it across the page, and put it behind or in front of the content.",
 steps:["Choose a PDF. For an image watermark, pick a PNG or JPG together with it in the same picker.","Pick Text or Image, then set position or tiling, size, opacity, rotation and layer. Defaults are CONFIDENTIAL, centred, 44 pt, 28 percent opacity, rotated 35 degrees, in front.","Optionally limit it to pages like 1,3-5, then press Add watermark and download the copy."],
 tips:["Tiling with low opacity is the hardest mark to crop out, because it repeats across the whole page.","Behind-content marks sit under the page, so body text stays crisp. A page with a solid background can hide a behind mark, so check the copy.","Worked example: an image watermark at Size 60 is drawn 240 points wide, about 85 mm, with its height scaled in proportion, so a wide logo stays wide rather than being squashed square."],
 traps:["Characters outside the standard Latin set may be dropped or substituted in a text mark.","A watermark is a visual mark. The underlying page content is unchanged and can still be copied, so pair it with Protect PDF if the file itself must be locked.","Symptom: 'Choose the watermark image too' asks for one PNG or JPG in the same picker. Cause: Image kind is selected but only the PDF was picked. Fix: select both files together, or switch back to Text.","Symptom: 'This tool watermarks one PDF at a time' names a second PDF. Cause: two documents were picked instead of a document plus an image. Fix: remove one, or merge the PDFs first and watermark the merged file."],
 cheat:[{t:"Watermark choices",c:["Choice","Effect"],r:[["Text","Your words in Helvetica, Times or Courier"],["Image","A PNG or JPG logo or signature scan"],["Tile","The mark repeats across the whole page"],["Behind","Under the content; rebuilt pages, no links or fields"],["In front","Over the content; original pages untouched underneath"]]}],
 faq:[["Can I watermark only some pages?","Yes. Type pages like 1,3-5 in the Pages box, or leave it blank for every page. The result card confirms how many of the total pages were stamped, so a typo in the range is easy to spot."],
["How big is an image watermark?","Its width is four times the Size value, so Size 44 gives about 176 points wide and Size 100 gives about 400. Height follows the image's own proportions, and rotation and opacity apply just as they do to text."],
["Behind or in front: which layer should I pick?","In front is the default and keeps the original pages untouched underneath, with links and fields intact. Behind looks subtler, but pages are rebuilt, so links, annotations and form fields do not carry into the copy."],
["What opacity and rotation read well without shouting?","The defaults, 28 percent opacity at 35 degrees, suit a centred DRAFT or CONFIDENTIAL. Drop toward 12 to 18 percent for a background logo feel, or set rotation 0 for a neat footer-style mark in a corner position."],
["Can someone remove the watermark afterwards?","A determined editor can, because the page content itself is unchanged and text stays selectable. Treat the mark as a deterrent and a label, not as security; passwords come from Protect PDF, removal of text from Secure PDF Redaction."]],
 related:["pdf-stamp","pdf-add-image","pdf-header-footer","pdf-pagenum","pdf-protect"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs PDF2Go","vs-pdf2go"]]};

TOOL_DOCS["pdf-pagenum"]={
 lead:"Add page numbers in six positions with plain, Page X of Y, roman or your own template. Set the start number, leave the cover unnumbered, mirror left and right for double-sided printing, and pick the font, size and colour.",
 steps:["Choose a PDF.","Pick the position and number style. Bottom centre and Page X of Y are the defaults; for your own template, use {n} and {total}.","Set Start numbering at, font, size and distance from the edge, and tick Skip the first page for a cover.","Press Add page numbers and download the numbered copy."],
 tips:["Run it after deleting or merging pages so the totals are correct.","Roman numerals suit front matter. Run the tool twice on split parts for roman front matter plus arabic body.","Worked example: a 12-page report with Skip the first page ticked and start 1 leaves the cover bare, shows Page 2 of 12 on the second page, and stamps 11 pages in all."],
 traps:["Skip the first page still counts it, so with start 1 the second page shows 2.","The Y in X of Y is the last number shown, so starting at 5 on a 3 page file ends at 7.","Existing numbers printed in the document are not removed, so check the footer area before stamping over it.","Symptom: 'Your template needs {n} in it - that is where each page number goes.' Cause: a custom template with no placeholder would print identical text everywhere. Fix: write something like - {n} - and run again.","Symptom: 'Nothing was stamped - this PDF has one page and Skip the first page is on.' Cause: the only page is the skipped cover. Fix: untick Skip the first page, or add the rest of the document first."],
 cheat:[{t:"Number styles",c:["Style","Page 3 of 12 shows"],r:[["Page X of Y","Page 3 of 12"],["Just the number","3"],["X of Y","3 of 12"],["Roman","iii or III"],["Your template","Whatever you type around {n}"]]}],
 faq:[["Can numbering start from another number?","Yes. Set Start numbering at, for example 5 to continue from an earlier part. Totals follow the last number shown, so a 10-page part starting at 5 ends at Page 14 of 14, not Page 10 of 10."],
["How do I number a report with an unnumbered cover?","Tick Skip the first page and keep the start at 1. The cover stays bare but still counts, so the first content page reads Page 2 of Y, matching how printed reports usually number their covers."],
["What is the mirror option for?","Mirror left and right on even pages swaps a left or right position on alternate pages, keeping numbers on the outer edge of a double-sided printout. It has no visible effect on a centred position."],
["Page numbers or Bates numbering: which do I need?","Use this tool for reader-friendly numbers, roman front matter and custom templates. Bates Numbering adds a fixed prefix with zero-padded sequence numbers, the legal and disclosure style, on every page of a production set."],
["Can I put the title and date beside the number?","Not here; this tool stamps one label per page. PDF Header and Footer fills left, centre and right zones at top and bottom, with {page}, {pages}, {date} and {filename} tokens in any zone."]],
 related:["pdf-bates","pdf-header-footer","pdf-datestamp","pdf-toc"],compare:[["Stackpile vs Sejda","vs-sejda"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["pdf-sign"]={
 lead:"Add a typed signature to a chosen page of a PDF, click where it should sit, and pick a size, with an optional signed-electronically date line. For quick internal approvals; it is not a certificate-based digital signature.",
 steps:["Choose a PDF.","Type your name in Your name (signature).","Set Sign on page (blank means the last page), pick Small, Medium or Large, and click the spot where the signature should sit.","Leave Add the Signed electronically date line ticked or untick it, then press Sign PDF and download the signed copy."],
 tips:["Use it for informal approvals and sign-off copies.","Add a visible workflow label with Add a Stamp to a PDF if needed.","Worked example: on a 6-page agreement, leave Sign on page blank to sign page 6, choose Medium (20 pt, the default), and click above the signature line; Small is 14 pt and Large is 28 pt."],
 traps:["The signature is plain text drawn on the page. It has no cryptographic value.","Certificate-based signing is deliberately not offered here. Use a server or desktop signer for that.","Symptom: 'Page 9 isn't in this PDF - it has 6 pages.' Cause: Sign on page points past the end. Fix: enter a page that exists, or clear the box so the last page is signed.","Symptom: the name landed at the bottom right instead of where you wanted. Cause: no click position was set on the preview. Fix: click the target spot first; without a click the tool falls back to that corner."],
 cheat:[{t:"Signature settings",c:["Setting","Choices","Pick it when"],r:[["Sign on page","Blank, or a page number","Blank signs the last page; a number signs an approval box mid-document"],["Signature size","Small 14 pt, Medium 20 pt, Large 28 pt","Medium suits most lines; Large for a cover sign-off"],["Date line","Ticked or unticked","Ticked adds Signed electronically with today's date under the name"]]}],
 faq:[["Is this legally binding?","The tool makes no such claim. It draws your typed name as text, with no certificate, private key or tamper evidence behind it. Check your organisation's policy, and use a certificate-based signer where a verifiable signature is required."],
["Can I sign a page other than the last one?","Yes. Type its number in Sign on page, or leave the box blank for the last page. Then click on the preview where the name should sit; the result card confirms which page of how many was signed."],
["Can I use a photo of my handwritten signature?","Not in this tool, which types your name in italic serif. To place a signature image instead, use Add Image to PDF with a PNG or JPG of the signature, positioned on the page you choose."],
["How do I check whether a PDF already has a real digital signature?","Use Check PDF Signature, which looks for certificate-based signature fields. A typed name from this tool will not register there, because it is ordinary page text rather than a signature field with a certificate chain."],
["Should I password-protect the signed copy?","Often, yes, if it travels by email. Protect PDF adds an open password to the signed copy so only the recipient can open it. Share that password by a different channel, not in the same message."]],
 related:["pdf-stamp","pdf-sig-check","pdf-add-image","pdf-protect"],compare:[["Stackpile vs Sejda","vs-sejda"],["Stackpile vs iLovePDF","vs-ilovepdf"]]};

TOOL_DOCS["pdf-text"]={
 lead:"Extract the readable text layer from a PDF using PDF.js, locally in your browser, for contracts, invoices and reports. Copy it, or download a .txt named after your file, with word and character counts.",
 steps:["Choose a PDF.","Leave Pages blank for the whole document, or type pages such as 2, 4-5.","Press Extract text, then copy the result or download the .txt file."],
 tips:["Run PDF Word Count to see words per page first.","Use PDF to Markdown or PDF to JSON when you want structure.","Worked example: Pages set to 2, 4-5 on a 12-page report extracts 3 pages only, and the result reports the word and character counts for those pages, not the whole file."],
 traps:["Scanned PDFs hold images, not text, so extraction returns little or nothing without OCR.","Reading order in multi-column layouts can be mixed up.","Symptom: 'This looks like a scanned PDF - no readable text inside.' Cause: fewer than 10 non-space characters were found, so no empty file was made. Fix: run OCR to add a text layer, then extract again.","Symptom: some pages come out blank while others read fine. Cause: those pages are scanned images inside an otherwise digital file. Fix: note the flagged page numbers and OCR just that document before re-extracting."],
 cheat:[{t:"Other text exports",c:["Format","Tool"],r:[["Markdown","pdf-markdown"],["HTML","pdf-html"],["JSON","pdf-json"],["XML","pdf-to-xml"],["Word","pdf-to-docx"],["RTF","pdf-rtf"]]}],
 faq:[["Why is the output empty?","The PDF is probably a scan: its pages are pictures of words, with no text layer underneath to read. The tool flags this instead of handing you an empty file, and points you to OCR, which reads the first 5 pages."],
["Can I extract only a few pages?","Yes. Type them in the Pages box, for example 2, 4-5, and only those pages are read. Leave it blank for every page. A page number past the end stops the run with an error naming that page."],
["Why do columns and tables come out jumbled?","A PDF stores positioned glyphs, not paragraphs, so extraction joins text in the order it is stored. Multi-column pages can interleave, and tables lose their grid; Extract Tables from PDF is the better route for tabular data."],
["PDF to Text, Word or Markdown: which output do I want?","Choose Text for plain words to paste or search, PDF to Word for an editable .docx in reading order, and PDF to Markdown when headings and lists should survive as markup for notes or a website."],
["Is the document uploaded for extraction?","No. PDF.js reads the text layer inside your browser tab, and the .txt is generated locally for download. Nothing about the contract or invoice you are extracting is sent anywhere by this tool."]],
 related:["pdf-wordcount","pdf-markdown","pdf-json","pdf-tables","pdf-to-docx","ocr-search-pdf"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Smallpdf","vs-smallpdf"]]};

TOOL_DOCS["pdf-jpg"]={
 lead:"Render pages of a PDF as downloadable JPG, PNG or WebP images, at Screen or Print quality, for all pages or chosen ones. A rough size estimate shows before you convert, and each image is named after your PDF.",
 steps:["Choose a PDF.","Pick an Image format (JPG, PNG or WebP) and a Quality: Screen for sharing, Print for sharper pages.","Leave Pages blank for every page, or type pages such as 2, 4-5. Choose One ZIP or Separate image files under Download as.","Check the rough size estimate, press Convert to images, and download the ZIP or files."],
 tips:["Choose PNG for crisp text and diagrams, JPG for the smallest photos, WebP for web use.","Use PDF Page Screenshot to capture just a region.","Worked example: an A4 page renders about 893 x 1263 pixels at Screen quality (1.5x) and about 1488 x 2105 at Print (2.5x). Print carries roughly 2.8 times the pixels, so expect a much larger ZIP."],
 traps:["Rendered text is part of the image and cannot be selected or searched.","The preview shows only the first 5 converted pages; the ZIP still contains every page you asked for.","Symptom: 'The ZIP library didn't load - needed to bundle multiple pages.' Cause: that helper script was blocked or you are offline. Fix: switch Download as to Separate image files, or reload the page and retry.","Symptom: images look soft when zoomed or printed. Cause: Screen quality renders at 1.5x, meant for sharing. Fix: re-run those pages at Print quality, or pick PNG for text-heavy pages."],
 cheat:[{t:"Format and quality choices",c:["Choice","Best for","Trade-off"],r:[["JPG","Photos, smallest files","Lossy; edges around text can smudge"],["PNG","Text, diagrams, screenshots","Lossless and crisp, but larger"],["WebP","Web pages","Small files; older software may not open it"],["Screen quality","Sharing and chat","1.5x render, smaller total"],["Print quality","Printing and zooming","2.5x render, larger total"]]}],
 faq:[["How do I get every page as an image?","Leave Pages blank and every page is converted, delivered as one ZIP by default. The on-screen preview stops at 5 pages to keep the tab light, but the result card confirms the full count inside the ZIP."],
["JPG, PNG or WebP for a scanned document?","Pick JPG when file size matters most, PNG when small print must stay crisp, and WebP when the images are headed for a web page. The estimate line updates as you switch, so compare totals before converting."],
["Can I extract the photos embedded in a PDF instead?","That is a different job. This tool renders whole pages, borders and all; Extract Images from PDF pulls out the original embedded pictures at their stored resolution, without the surrounding page."],
["What are the image files named?","Each one is named after your PDF plus its page number, such as report-page-4.jpg, and the ZIP follows the same base name. That keeps a 40-page conversion sortable long after it leaves your downloads folder."],
["Are the pages rendered on a server?","No. PDF.js draws each page onto a canvas in your browser and encodes the image there. The PDF itself never leaves the device, which suits ID cards and signed pages you only need as pictures."]],
 related:["pdf-longimage","pdf-screenshot","pdf-to-bmp","pdf-extractimg","jpg-pdf"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs PDF2Go","vs-pdf2go"]]};

TOOL_DOCS["jpg-pdf"]={
 lead:"Join JPG, PNG or WebP images into one PDF. Choose fit-to-image pages or A4 and US Letter pages with margin and orientation.",
 steps:["Choose one or more images.","Set Page (Fit image, A4 or US Letter), Orientation (Portrait or Landscape) and Margin in millimetres (10 by default, 0 to 40).","Press Create PDF and download the file, named after your first image."],
 tips:["Fit image keeps each photo's own shape, which suits mixed sizes.","On A4 or Letter the image is centred and never stretched.","Worked example: A4 portrait with the default 10 mm margin leaves a 190 x 277 mm area for the image. A wide photo fills the 190 mm width and centres vertically in the remaining space."],
 traps:["Images are placed in the order you select them.","Formats other than JPG and PNG are drawn in as PNG pages, so the file can be larger.","Symptom: a tall phone photo looks small on A4 with big side gaps. Cause: the whole image must fit inside the margin box without stretching. Fix: switch Page to Fit image, or use Landscape for wide shots.","Symptom: the PDF is far larger than the photos you picked. Cause: WebP and similar formats are re-drawn as PNG pages. Fix: convert those images to JPG first, or compress the finished PDF afterwards."],
 cheat:[{t:"Page option effects",c:["Page","Behaviour"],r:[["Fit image","Page matches image size"],["A4","210 x 297 mm page, image centred"],["US Letter","216 x 279 mm page, image centred"]]},M4_SZ],
 faq:[["Which images can I join into one PDF?","JPG, PNG and WebP are the intended inputs, one page per image in picker order. For SVG, GIF or BMP, use Any Image to PDF instead, which decodes the formats your browser can display with the same page options."],
["Fit image, A4 or US Letter: which page setting?","Fit image makes each page match its photo, best for mixed sizes and screenshots. A4 (210 x 297 mm) or US Letter (216 x 279 mm) gives uniform pages for printing or form uploads, with the image centred inside your margin."],
["Why is my photo smaller than the page on A4?","The image is scaled to fit inside the margin box and never stretched or cropped, so a photo whose shape differs from A4 leaves empty bands. Reduce the Margin toward 0 mm to use more of the page."],
["How do I reorder pages or fix one bad photo?","Page order follows the order you selected the images, so re-pick them in the right sequence, or fix the result afterwards with Reorder PDF Pages. Delete PDF Pages removes a page that should not be there."],
["Are my photos uploaded to build the PDF?","No. The images are embedded into the PDF inside your browser and the file downloads locally. Camera photos with location data stay on the device; only the PDF you save carries the pictures you chose."]],
 related:["pdf-anyimg","scan-pdf","pdf-add-image","pdf-merge","pdf-cbz"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Smallpdf","vs-smallpdf"]]};

TOOL_DOCS["pdf-info"]={
 lead:"Read what a PDF says about itself: page count, title, author, subject, keywords, creator, producer, whether encryption is present, and file size. Nothing is changed and no copy is made.",
 steps:["Choose a PDF.","Press Show PDF info.","Read the list in the results panel, then check the summary card for pages, size, title and password state."],
 tips:["Check author and creator before sharing a file outside your team, since both can name a person or an internal system.","Worked example: a fictional 14-page report.pdf can show a title, an empty author shown as a dash, a producer name, Password-protected: no, and its file size, all without opening a single page.","Use PDF Inspector when you also need the PDF version and every page size with its rotation."],
 traps:["A dash means that field is empty in the file. It is not a read error, and the tool does not invent a value to fill the gap.","Creator and producer are different fields: creator made the original document, producer wrote the PDF file itself.","Symptom: the summary says no title set even though the file name looks like a title. Cause: the title field inside the PDF is empty, and file names are not metadata. Fix: set a real title with PDF Metadata.","Symptom: Password-protected says yes (encryption present) on a file that opens freely. Cause: encryption can guard permissions without an open password. Fix: check PDF Permissions or Unlock PDF before assuming a password is needed."],
 cheat:[{t:"Fields reported",c:["Field","Meaning"],r:[["Pages","Number of pages"],["Title, Author, Subject, Keywords","Document properties stored in the file"],["Creator","Application that made the original"],["Producer","Software that wrote the PDF"],["Password-protected","Yes if encryption is present, no otherwise"],["File size","Size of the file you chose"]]}],
 faq:[["Does this show page sizes or the PDF version?","No. This page lists pages, the six property fields, encryption state and file size. PDF Inspector adds the version from the file header plus each page size in points and its rotation, which suits print checks."],
["Why is the author blank when I know who wrote it?","The author field is whatever the creating software stored, and many exports leave it empty. A dash confirms the field is empty rather than unread. PDF Metadata can clear fields or set the title before sharing."],
["Can I change or clear what I find here?","Not on this page, which only reads. Use PDF Metadata to set the title or clear title, author, subject, keywords, creator, producer and the XMP stream, then run this tool on the copy to verify."],
["What does encryption present actually tell me?","It tells you the file carries encryption, which may mean an open password, permission limits, or both. It does not reveal the password or list the permissions. Unlock PDF and PDF Permissions handle those two cases separately."],
["Is the file uploaded to be read?","No. The properties are read from the file inside your browser tab, and the result is shown locally. That makes it safe for checking a contract or invoice before you decide where it may be sent."]],
 related:["pdf-inspect","pdf-metadata","pdf-pagesizes","pdf-font-inspector"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Sejda","vs-sejda"]]};

TOOL_DOCS["aadhaar-pan"]={
 lead:"Scan pasted text for Aadhaar numbers, PAN, Indian mobile numbers and emails, rate the privacy risk and produce a redacted copy that is safer to share.",
 steps:["Paste the text into the input box.","Press Run to see what was found and the risk rating.","Copy the redacted copy for sharing."],
 tips:["Review the redacted output before sending it.","Use AI Prompt Shield when you want reversible masking for an AI chat."],
 traps:["Detection is pattern-based. Any 12-digit number looks like an Aadhaar, and names and addresses are not detected.","The redaction keeps some characters, as shown in the table below."],
 cheat:[{t:"Patterns and redaction",c:["Item","Pattern","Redacted as"],r:[["Aadhaar","12 digits, optional spaces","XXXX XXXX plus last 4 digits"],["PAN","5 letters, 4 digits, 1 letter","XXXXX0000X"],["Mobile (IN)","10 digits starting 6 to 9","First 6 digits kept, rest XXXX"],["Email","name@domain","First character, then ***@"]]}],
 faq:[["How is risk rated?","HIGH if an Aadhaar or PAN is found, MEDIUM if only contact details are found."]],
 related:["ai-shield","pdf-redact","pdf-secure-redact","pdf-sanitize"]};

TOOL_DOCS["archive-browser"]={
 lead:"Open a ZIP and browse it like a folder, with a filterable file tree, compressed and uncompressed sizes, inline previews and one-click extraction. It is read locally with JSZip and nothing is uploaded.",
 steps:["Open or drop a ZIP file.","Filter or expand the tree to find an entry.","Click a file to preview text, JSON, CSV, code or images.","Extract a single file or the whole archive."],
 tips:["Compare compressed and uncompressed sizes to spot what dominates the archive.","Preview before extracting to avoid unpacking the wrong file."],
 traps:["Only ZIP archives are supported. RAR and 7z are not.","Very large archives depend on your browser's memory."],
 cheat:[{t:"Related archive tools",c:["Task","Tool"],r:[["Create a ZIP","zip-creator"],["Extract a ZIP","zip-extract"],["Detect real file type","file-type"],["Split a big file","file-splitter"]]}],
 faq:[["Can it open password-protected ZIPs?","The tool does not describe password support, so assume it cannot."]],
 related:["zip-extract","zip-creator","file-type","folder-analyzer"]};

TOOL_DOCS["file-info"]={
 lead:"A tabbed file inspector with an overview, a hex and ASCII viewer, and a text or JSON preview. It detects the real type from magic bytes and computes a SHA-256 checksum, all locally.",
 steps:["Choose any file.","Read the overview for detected type, size and SHA-256.","Open the hex viewer to navigate offsets or search.","Use the preview tab for text or JSON files."],
 tips:["Compare the SHA-256 with a published checksum to verify a download.","Detection uses the file's header bytes, not its extension."],
 traps:["Types not in the tool's signature list may be reported as unknown.","A matching hash proves integrity, not that the file is safe."],
 cheat:[{t:"Common file signatures",c:["Type","Starts with (hex)"],r:[["PDF","25 50 44 46"],["PNG","89 50 4E 47"],["JPEG","FF D8 FF"],["ZIP / DOCX / XLSX","50 4B 03 04"],["GIF","47 49 46 38"]]}],
 faq:[["Is my file uploaded?","No. The file is read locally in your browser."]],
 related:["file-type","hex-view","file-compare","dup-finder","exif-viewer"]};

TOOL_DOCS["pdf-delete"]={
 lead:"Remove pages from a PDF. Tap the page thumbnails you want gone, or type numbers and ranges, then re-save the rest locally.",
 steps:["Choose a PDF and see its pages.","Tap the pages to delete, or type them, for example 2,4-5.","Press Delete pages and download the shorter file."],
 tips:["The count under the pages shows how many will remain before you run it.","Use Extract Odd/Even or Split PDF to keep pages rather than remove them.","Worked example: deleting 2,4-5 from a 12-page file removes 3 pages and leaves 9, renumbered by position. The result card states the before and after counts and which pages went."],
 traps:["The tool refuses to delete every page.","A page number outside the document is named in a plain error, never silently ignored.","Symptom: 'That would delete every page - keep at least one.' Cause: the tapped pages cover the whole document. Fix: untap one page; a zero-page PDF is not a valid output.","Symptom: '5-2 runs backwards - write the smaller page first, like 2-5.' Cause: a range was typed high to low. Fix: flip it; ranges must run from the smaller page number to the larger."],
 cheat:[M4_RNG],
 faq:[["Is the original file changed?","No. The remaining pages are copied into a new file for download, named after yours with a pages-removed suffix. Your original keeps every page, so a mistaken deletion is fixed by simply running the tool again."],
["Tap pages or type numbers: which is safer?","Tapping thumbnails suits visual checks, like spotting blank scans. Typing suits known ranges, such as 2,4-5. Either way the count of pages that will remain updates before you commit, so glance at it before pressing Delete pages."],
["How do I remove only blank pages from a scan?","Use Remove Blank Pages, which detects empty pages for you. Delete PDF Pages is manual: it removes exactly the pages you tap or type, blank or not, and never guesses which pages you meant."],
["Does deleting pages shrink the file much?","Usually by roughly the share of pages removed, since surviving pages are copied untouched rather than re-encoded. Deleting 3 of 12 pages might save about a quarter, less if the removed pages were light text pages."],
["Can I delete pages from a password-protected PDF?","Unlock it first with its open password, delete pages from the unlocked copy, then protect the shorter file again if needed. A locked file cannot have its pages copied out here."]],
 related:["pdf-split","pdf-reorder","pdf-remove-blank","pdf-odd-even","pdf-editor"],compare:[["Stackpile vs Sejda","vs-sejda"],["Stackpile vs iLovePDF","vs-ilovepdf"]]};

TOOL_DOCS["pdf-bates"]={
 lead:"Stamp sequential Bates numbers for legal and records work, with prefix, suffix, zero padding, start number and six positions. Several PDFs keep one sequence in picker order, each returned plus a ZIP.",
 steps:["Choose one or more PDFs. With several, picker order is the numbering order.","Set Prefix (DOC- by default), Suffix, Start number (1) and Number width (6, from 1 to 12).","Pick Position (bottom right by default), Font, Size (10 pt, 6 to 36) and Colour.","Press Add Bates numbers and download each numbered PDF, or all of them in bates-numbered.zip."],
 tips:["End the prefix with a separator such as ACME- so the digits stay readable against the matter code.","Worked example: prefix ACME-, width 6 and start 1 across a 10-page file then a 4-page file gives ACME-000001 to ACME-000010, then ACME-000011 to ACME-000014, with no restart at the second file.","Set Start number to the next unused value when a later bundle must continue an earlier production set."],
 traps:["Numbers wider than the chosen width are never truncated, so width 4 still prints 10000 in full once the sequence reaches it.","The stamp is drawn over each page at a fixed margin, so check it does not sit on existing footer text.","Symptom: 'notes.txt is not a PDF - Bates numbering takes PDF files only. Remove it and try again.' Cause: a non-PDF slipped into the picker. Fix: remove that file and pick PDFs only.","Symptom: the second file starts again at 1. Cause: the files were run in separate batches, each starting from Start number. Fix: pick the whole set together, or set the start to the next number."],
 cheat:[{t:"Example output",c:["Settings","First label","Twenty-fifth label"],r:[["Prefix ACME-, width 6","ACME-000001","ACME-000025"],["Prefix ACME-, suffix -A, width 4","ACME-0001-A","ACME-0025-A"],["Start 500, width 6","000500","000524"],["Defaults","DOC-000001","DOC-000025"]]}],
 faq:[["Which width and start number should I choose?","Width 6 with start 1 suits most sets, giving DOC-000001 style labels. Choose a wider width when the set may pass 999999 pages, and a higher start only to continue numbering that already exists elsewhere."],
["Bates numbering or Add Page Numbers: which one?","Use Bates for a fixed prefix with zero-padded sequence numbers across a production set. Add Page Numbers suits reader-facing labels, Page X of Y, roman numerals, custom templates and leaving a cover unnumbered."],
["Can I skip the cover page?","No. Every page of every chosen file is stamped, in order, with no skip option. If a cover must stay bare, number the body separately with the right start number, then merge the cover back in front."],
["What order are several files numbered in?","Strictly the order you pick them, and the result card lists the label range each file received. Check that card before sending, because re-picking in a different order silently renumbers the whole set."],
["Are the originals changed or uploaded?","Neither. Numbered copies are built in your browser, named after each source with a bates suffix, and the originals keep no stamp. Several files also arrive together in bates-numbered.zip for one download."]],
 related:["pdf-pagenum","pdf-header-footer","pdf-merge","pdf-datestamp"],compare:[["Stackpile vs Sejda","vs-sejda"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["pdf-header-footer"]={
 lead:"Add headers and footers in left, centre and right zones on every page. Any zone can hold the {page}, {pages}, {date} and {filename} tokens. Leave the cover bare, mirror zones on even pages, and pick the font, size and colour.",
 steps:["Choose a PDF.","Type into any of the six zones, for example the title top left, {date} top right and Page {page} of {pages} bottom centre.","Set font, size and distance from the edge, and tick Leave the first page bare or mirroring if needed.","Press Add header and footer and download the stamped copy."],
 tips:["A common set is filename top left, date top right, and Page {page} of {pages} bottom centre.","Keep each zone short. Long left and right zones can meet in the middle, especially at larger sizes.","Worked example: on a 9-page file named quarterly-report, footer centre Page {page} of {pages} prints Page 1 of 9 through Page 9 of 9, while {filename} prints quarterly-report without the extension."],
 traps:["Unsupported characters may be substituted, because the stamp uses standard PDF fonts.","The header and footer are drawn over the page. If the document already has tight margins, increase the distance from the edge or shrink the size.","Symptom: 'Type a header, a footer, or both first - any of the six zones will do.' Cause: all six zones were left empty. Fix: fill at least one zone; tokens alone, such as {page}, count as content.","Symptom: 'Nothing was stamped - this PDF has one page and Leave the first page bare is on.' Cause: the only page is the excluded cover. Fix: untick that option, or stamp the full document instead."],
 cheat:[{t:"Tokens",c:["Token","Becomes"],r:[["{page}","This page number"],["{pages}","Total pages"],["{date}","Today, for example 11 Dec 2026"],["{filename}","The file name without .pdf"]]}],
 faq:[["Can the first page stay bare?","Yes. Tick Leave the first page bare and page numbers in tokens still count it, so the second page shows Page 2. That suits covers and title pages while keeping the numbering honest."],
["Header and footer, or Add Page Numbers: which one?","Use this tool when zones need titles, dates or file names beside the number, with mirroring for double-sided printing. Add Page Numbers is simpler for a single label, and offers roman numerals and custom templates."],
["What does mirroring do to my zones?","On even pages the left and right zones swap, so a title stays on the outer edge of a double-sided printout. Centre zones are unaffected, and single-sided reading copies usually leave mirroring off."],
["Can I stamp only some pages, not the whole file?","Only the first page can be excluded here; every other page is stamped. For a section-only header, split the PDF, stamp that part, and merge the pieces back together."],
["Will the stamp cover existing text?","It is drawn over the page at your chosen distance from the edge, 28 points by default at 10 pt. If the document's own margins are tight, raise the distance or drop the size and check page one."]],
 related:["pdf-pagenum","pdf-bates","pdf-datestamp","pdf-watermark"],compare:[["Stackpile vs Sejda","vs-sejda"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["pdf-metadata"]={
 lead:"See a PDF's current metadata first, then set its title or clear all of it before sharing. Clearing removes title, author, subject, keywords, creator, producer and the XMP stream.",
 steps:["Choose a PDF and read the current metadata shown above the controls.","Pick Set the title or Clear ALL metadata.","For Set mode, type the new title; the box starts from the file's current title.","Press Update metadata, download, and verify the copy with PDF Info."],
 tips:["Clear metadata before sending a file externally, especially one drafted under a working title with your name as author.","Check the result with PDF Info or PDF Inspector rather than trusting the file name.","Worked example: to share a report with a clean title but no author, run Clear ALL metadata first, then run Set the title on the cleared copy; the author stays empty because Set touches the title only."],
 traps:["Save dates are re-stamped by the save itself, so a cleared file still shows when this copy was written.","Attachments and form data are not metadata, so they stay. Sanitize PDF is the deeper clean.","Symptom: 'Type the new title first.' Cause: Set the title is selected but the title box was emptied. Fix: type the title, or switch the Action to Clear ALL metadata if blank is what you want.","Symptom: the author is still there after setting a title. Cause: Set mode leaves author, subject, keywords, creator and producer exactly as they were. Fix: clear all metadata first, then set the title on that copy."],
 cheat:[{t:"Fields affected by Clear",c:["Field","Cleared"],r:[["Title","Yes"],["Author","Yes"],["Subject / Keywords","Yes"],["Creator / Producer","Yes"],["XMP metadata stream","Removed"],["Attachments, form data","Not touched"]]}],
 faq:[["Can I edit the author, subject or keywords?","Not individually here. The tool offers two honest actions: set the title, leaving every other field untouched, or clear all metadata including the XMP stream. That covers the common jobs of fixing a title and scrubbing a file."],
["What exactly does Clear ALL metadata remove?","Title, author, subject, keywords, creator and producer are emptied and the XMP metadata stream is deleted. The result card shows the old title, author and producer beside the cleared state, so you can confirm what went."],
["Does clearing metadata remove attachments or comments?","No. Embedded attachments, form data and annotations are document content, not metadata, and they survive a clear. Use Sanitize PDF to drop attachments, JavaScript and annotations as well, then verify with PDF Info."],
["Will the file name change when I set a title?","The download keeps a name based on your file, with a metadata suffix, whatever title you type. The title is what readers and search results display, so set it to the document's real name, not the file name."],
["Is the PDF uploaded for inspection?","No. The current metadata is read in your browser, the edit is made locally, and the updated file is a download. That matters when the metadata itself, such as an author name, is the sensitive part."]],
 related:["pdf-info","pdf-sanitize","pdf-inspect","pdf-remove-annotations"],compare:[["Stackpile vs Sejda","vs-sejda"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["pin-gen"]={
 lead:"Generate random numeric PINs using the browser's secure random generator. Pick the length and how many to produce.",
 steps:["Set Digits (4 to 10).","Set How many (1 to 20).","Press Run and copy the PINs."],
 tips:["Longer PINs are far harder to guess. Use at least 6 digits where allowed.","Avoid reusing a PIN across systems."],
 traps:["Values outside the allowed range are clamped to 4 to 10 digits and 1 to 20 PINs.","A generated PIN is shown on screen, so copy it somewhere safe and close the tab."],
 cheat:[{t:"Combinations by length",c:["Digits","Possible PINs"],r:[["4","10,000"],["6","1,000,000"],["8","100,000,000"],["10","10,000,000,000"]]}],
 faq:[["Is a PIN generator enough for passwords?","No. Use Random String Generator for tokens and long passwords."]],
 related:["random-string","api-key-gen","bip39","encrypt-text"]};

TOOL_DOCS["encrypt-text"]={
 lead:"Encrypt text with a password using AES-256-GCM and PBKDF2 key derivation, or decrypt it again. It uses the browser's Web Crypto API and runs entirely locally.",
 steps:["Type or paste the text in the input box.","Enter a password.","Press Run to get a Base64 ciphertext.","To decrypt, paste the Base64 text, enter the same password and tick Decrypt instead."],
 tips:["Use a long passphrase. Strength depends on it.","Share the password through a different channel than the ciphertext."],
 traps:["A forgotten password cannot be recovered.","Tick Decrypt instead only when the input is ciphertext from this tool, or it will fail."],
 cheat:[{t:"Scheme details",c:["Item","Value"],r:[["Cipher","AES-256-GCM"],["Key derivation","PBKDF2, SHA-256, 100,000 iterations"],["Salt","16 random bytes"],["IV","12 random bytes"],["Output","Base64 of salt, IV and ciphertext"]]}],
 faq:[["Can I decrypt with another tool?","Only if it follows this layout. For files use Encrypt File, which has its own format."]],
 related:["file-encrypt","file-decrypt","random-string","pdf-protect"]};

TOOL_DOCS["zip-creator"]={
 lead:"Bundle multiple files into one .zip, compressed locally with JSZip. Nothing is uploaded.",
 steps:["Choose several files.","Run the tool.","Download the resulting ZIP."],
 tips:["Use Archive Browser to confirm what went into the ZIP.","Use Batch Rename (Real Files to ZIP) if you also want to rename."],
 traps:["There is no password option, so the ZIP is not encrypted.","Only the files you pick are included, so select everything you need."],
 cheat:[{t:"ZIP related tools",c:["Task","Tool"],r:[["Browse a ZIP","archive-browser"],["Extract a ZIP","zip-extract"],["Rename and zip","batch-rename-zip"],["Split a large file","file-splitter"]]}],
 faq:[["Can I encrypt the ZIP?","Not here. Encrypt File can lock any file with a password."]],
 related:["zip-extract","archive-browser","batch-rename-zip","file-encrypt"]};

TOOL_DOCS["pdf-inspect"]={
 lead:"Inspect a PDF's version header, page count, page sizes and metadata, fully local.",
 steps:["Choose a PDF.","Run the tool.","Read the version, size and per-page dimensions."],
 tips:["Use it to confirm the page sizes of a PDF before printing.","Combine it with PDF Font Inspector or PDF Size Analyzer for deeper checks."],
 traps:["Version comes from the header line, which can differ from features actually used.","Page sizes are given in points."],
 cheat:[{t:"Reading page sizes",c:["Unit","Conversion"],r:[["1 inch","72 points"],["1 mm","2.835 points"],["A4","595 x 842 points"],["US Letter","612 x 792 points"]]}],
 faq:[["Where are inches and millimetres shown?","PDF Page Size and Orientation lists points, inches and millimetres."]],
 related:["pdf-info","pdf-pagesizes","pdf-font-inspector","pdf-size-analyzer","pdfa-check"]};

TOOL_DOCS["pdf-flatten"]={
 lead:"Re-save a PDF through a fresh document so form fields bake into the page, as far as pdf-lib allows. It runs locally.",
 steps:["Choose a PDF, ideally one whose form you have already filled.","Press Run; there are no settings to choose.","Download flattened.pdf and click where a field used to be to confirm it no longer edits."],
 tips:["Flatten before sharing a filled-in form so values cannot be changed by the next reader.","Fill first with Fill PDF Form or PDF Studio, check every value, and only then flatten the copy you send.","Worked example: a 2-page application with 14 filled fields, name, date, three checkboxes and the rest, comes back as a 2-page flattened.pdf showing the same values as ordinary page content."],
 traps:["Support depends on what pdf-lib can flatten. Annotations may not all be baked in, so comments can survive as comments.","Flattened form data can no longer be edited, so keep the unflattened original if corrections are likely.","Symptom: a field still accepts typing in your reader. Cause: that field type could not be flattened by the library, so it was copied across live. Fix: use PDF Rasterize to freeze every page as an image instead.","Symptom: 'Couldn't read this file as a PDF - it may be damaged.' Cause: the input could not be opened at all, before flattening even starts. Fix: try Repair PDF, or Unlock PDF first if the form is password-protected."],
 cheat:[{t:"Related fixes",c:["Goal","Tool"],r:[["Remove comments and highlights","pdf-remove-annotations"],["Freeze everything as images","pdf-rasterize"],["Fill form fields first","pdf-formfill"]]}],
 faq:[["Will text stay selectable after flattening?","Yes. Flattening bakes field appearances into the page content without rendering pages as pictures, so ordinary text remains selectable and searchable. Only the editable field layer goes away, which is the point of the tool."],
["What is the difference between flattening and rasterizing?","Flattening keeps crisp vector text and images, and only removes editability of form fields. Rasterize turns every page into a picture, freezing annotations and layout too, at the cost of selectable text and usually a larger file."],
["Does flattening remove comments and highlights?","Not reliably. It targets form fields; annotations may not all be baked in. Remove PDF Annotations deletes comments, highlights and link annotations outright, and Sanitize PDF goes further still."],
["Can I unflatten a PDF later?","No. Once values are baked into the page there is no field data to restore, which is why the original should be kept. If a value turns out wrong, correct it in the original form and flatten a fresh copy."],
["Should I flatten before signing or after?","Fill, flatten, then sign the flattened copy with Sign PDF, so the signature sits on the final values. Signing first and flattening afterwards risks disturbing the signed appearance, and the values could still have been edited."]],
 related:["pdf-formfill","pdf-remove-annotations","pdf-rasterize","pdf-sanitize"],compare:[["Stackpile vs Soda PDF","vs-sodapdf"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["pdf-odd-even"]={
 lead:"Keep only the odd pages or only the even pages of a PDF, for duplex scanning fixes and print runs that need one side at a time. Surviving pages are copied untouched.",
 steps:["Choose a PDF.","Set Keep to Odd pages (1,3,5...) or Even pages (2,4,6...). Odd is shown first.","Press the run button and download odd-pages.pdf or even-pages.pdf."],
 tips:["Run it twice, once for each choice, when you need fronts and backs as two separate files.","Worked example: a fictional 9-page scan kept as odd pages gives pages 1, 3, 5, 7 and 9, five pages in all. Even pages from the same file give 2, 4, 6 and 8, four pages.","Page numbers here are positions in the file, so a cover page counts as page 1 even if it carries no printed number."],
 traps:["Printed page numbers can disagree with file positions when front matter is numbered in roman numerals, so check a middle page before trusting the split.","This keeps one parity only. It does not recombine fronts and backs into reading order.","Symptom: 'No even pages in this PDF.' Cause: the file has a single page, so no page 2 exists to keep. Fix: choose Odd pages, or check you picked the full document rather than a one-page extract.","Symptom: the kept pages are the backs when you wanted the fronts. Cause: the scan started on a back side, shifting every position by one. Fix: run again with the other parity."],
 cheat:[{t:"Parity choices",c:["Keep","Pages kept","9-page file gives"],r:[["Odd pages","1, 3, 5 and so on","5 pages"],["Even pages","2, 4, 6 and so on","4 pages"]]}],
 faq:[["How do I rebuild a duplex scan from two files?","Use Interleave Front/Back Scans with the fronts file first and the backs file second. It alternates fronts 1, backs 1, fronts 2, backs 2, and can reverse the backs when the scanner fed them backwards."],
["Odd or even for a printer without duplex?","Print odd pages, flip the stack as your printer requires, then print even pages on the blank sides. Test with a short file first, because stack order and flip direction vary by printer model."],
["Does extracting halve the file size?","Roughly, when pages are similar, because about half the pages are copied into the new file untouched. One huge scanned page can still dominate, so Compress PDF is the tool when size is the real problem."],
["Can I keep a custom set such as pages 2, 5 and 9?","Not here, where the only choice is odd or even. Split PDF in Extract a page range mode takes a list like 2,5,9 and returns those pages as one PDF in ascending order."],
["Is text still selectable in the result?","Yes. Kept pages are copied across without re-rendering, so selectable text, images and layout survive exactly. Only the dropped parity is missing, and your original file is left unchanged."]],
 related:["pdf-interleave","pdf-reverse","pdf-reorder","pdf-delete"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["pdf-split-half"]={
 lead:"Split a PDF into two files, the first half and the second half, each with its own download button.",
 steps:["Choose a PDF with at least two pages.","Run the tool.","Download first-half.pdf and second-half.pdf from the Download bar."],
 tips:["For an odd page count, the first half gets the extra page.","Use Split PDF for custom ranges."],
 traps:["A one-page PDF cannot be split."],
 cheat:[{t:"Split point",c:["Total pages","First half","Second half"],r:[["10","1 to 5","6 to 10"],["11","1 to 6","7 to 11"],["2","1","2"]]}],
 faq:[["Is this the same as Divide PDF Pages?","No. Divide cuts each page in two. Split in Half splits the document."]],
 related:["pdf-split","pdf-chunks","pdf-divide","pdf-split-size"]};

TOOL_DOCS["api-key-gen"]={
 lead:"Generate prefixed API keys with crypto-grade randomness, in the Stripe-style prefix plus random body format.",
 steps:["Set a Prefix such as sk_live_ or sk_test_.","Set How many (1 to 20).","Press Run and copy the keys."],
 tips:["Use distinct prefixes for live and test keys so they are easy to spot.","Store only a hash of each key on the server and show the full key once."],
 traps:["The body is 32 alphanumeric characters after your prefix. The length is not configurable.","Prefix defaults to key_ if left blank."],
 cheat:[{t:"Key format",c:["Part","Detail"],r:[["Prefix","Your text, for example sk_live_"],["Body","32 random characters, A to Z, a to z, 0 to 9"],["Count","1 to 20 keys per run"]]}],
 faq:[["Is a prefix secret?","No. Prefixes only help identify the kind of key."]],
 related:["random-string","jwt-gen","pin-gen","sri-hash"]};

TOOL_DOCS["jwt-gen"]={
 lead:"Create a signed JWT from a JSON payload and a secret using HS256, HS384 or HS512. Signing runs locally via Web Crypto, so the secret stays in your tab.",
 steps:["Paste a JSON payload.","Pick the algorithm.","Enter the secret.","Press Run and copy the token."],
 tips:["Add exp, iat and sub claims as your API expects.","Use a long random secret and keep it out of source control."],
 traps:["The payload must be valid JSON or the tool reports an error.","These are test tokens signed with a shared secret. Production tokens belong on your server."],
 cheat:[{t:"Algorithms",c:["Algorithm","Hash"],r:[["HS256","HMAC with SHA-256"],["HS384","HMAC with SHA-384"],["HS512","HMAC with SHA-512"]]},{t:"Common claims",c:["Claim","Meaning"],r:[["sub","Subject"],["iat","Issued at (Unix seconds)"],["exp","Expiry (Unix seconds)"],["iss","Issuer"],["aud","Audience"]]}],
 faq:[["Does it support RS256?","No. Only the three HMAC algorithms are offered."]],
 related:["api-key-gen","random-string","rsa-gen","ecdsa-gen"]};

TOOL_DOCS["ai-shield"]={
 lead:"Mask emails, phones, cards and PAN with reversible tokens before pasting data into an AI chat. A restore map is produced for you to keep locally.",
 steps:["Paste your text.","Press Run.","Copy the masked text into your AI tool.","Keep the restore map and use it to put real values back."],
 tips:["Read the masked text for names and addresses, which are not detected.","Keep the restore map out of the AI chat."],
 traps:["Detection is pattern-based. Names, addresses and free-text secrets are not masked.","Any 12 to 19 digit number is treated as a card."],
 cheat:[{t:"Tokens produced",c:["Token","Replaces"],r:[["[EMAIL_n]","Email addresses"],["[CARD_n]","Digit runs of 12 to 19 digits"],["[PHONE_n]","10-digit mobile numbers starting 6 to 9"],["[PAN_n]","Indian PAN numbers"]]}],
 faq:[["Is the text uploaded?","The tool states it is local only."]],
 related:["aadhaar-pan","pdf-redact","pdf-secure-redact","encrypt-text"]};

TOOL_DOCS["docx-text"]={
 lead:"Extract the plain text from a .docx locally. It parses word/document.xml with JSZip, so words are kept but formatting, tables and images are not.",
 steps:["Choose a .docx file.","Run the tool.","Copy or download the text."],
 tips:["Use it to feed Word content into search, scripts or an AI prompt.","For a PDF of the same text, use Word (DOCX) to PDF."],
 traps:["Only .docx is supported, not the older .doc.","Tables, images and formatting do not survive."],
 cheat:[{t:"Office files are zips",c:["Format","Main content part"],r:[[".docx","word/document.xml"],[".xlsx","xl/worksheets/sheet1.xml"],[".pptx","ppt/slides/slideN.xml"]]}],
 faq:[["Why is it so simple?","A .docx is a zip of XML. The tool reads the text runs and ignores layout."]],
 related:["docx-pdf","pptx-text","xlsx-csv","archive-browser"]};

TOOL_DOCS["xlsx-csv"]={
 lead:"Extract the first worksheet of an .xlsx as CSV, locally via JSZip. Values only: shared strings are resolved, with no formulas or formatting.",
 steps:["Choose an .xlsx file.","Run the tool.","Copy or download the CSV."],
 tips:["Move the sheet you need to the first position before converting.","Good for landing spreadsheet data into a pipeline."],
 traps:["Only the first worksheet is read.","Formulas are not kept, and formatting such as dates may appear as raw values."],
 cheat:[{t:"What is kept",c:["Item","Kept"],r:[["Cell values","Yes"],["Shared strings","Resolved to text"],["Formulas","No"],["Formatting and charts","No"],["Other sheets","No"]]}],
 faq:[["Can I get a PDF instead?","Use Excel (XLSX) to PDF for a table of the first worksheet."]],
 related:["xlsx-pdf","docx-text","pptx-text","pdf-tables"]};

TOOL_DOCS["pdf-word"]={
 lead:"Convert a PDF to a Word .docx holding the extracted text in reading order, one section per page. Layout, tables and columns are not preserved.",
 steps:["Choose a PDF.","Convert everything, or limit it in the Pages box with entries like 2, 4-5.","Press Convert to Word and download the .docx."],
 tips:["Best for text-heavy files you want to re-edit.","Proofread the result against the PDF.","Worked example: converting pages 2, 4-5 of a 12-page contract gives a .docx built from those 3 pages only. The result card reports the paragraph count and which pages were used."],
 traps:["PDF stores positioned glyphs, not paragraphs, so layout is lost.","Scanned PDFs have no text layer: the tool flags them and points you to OCR instead of making an empty file.","Symptom: 'This looks like a scanned PDF - no readable text inside.' Cause: under 10 non-space characters were found, so no empty .docx was made. Fix: run OCR first, then convert the searchable copy.","Symptom: the Word file is one long stream with tables flattened. Cause: this export keeps reading-order text only. Fix: use PDF to DOCX for paragraphs and page breaks, or Extract Tables for CSV data."],
 cheat:[{t:"Machine-readable alternatives",c:["Format","Tool"],r:[["Plain text","pdf-text"],["JSON","pdf-json"],["XML","pdf-to-xml"],["CSV tables","pdf-tables"],["Another Word export","pdf-to-docx"]]}],
 faq:[["PDF to Word or PDF to DOCX: what is the difference?","This tool gives the plainest editable text in reading order, one section per page. PDF to DOCX keeps paragraphs and page breaks instead, which suits documents you will keep editing as documents rather than mine for words."],
["Will tables, columns and images survive conversion?","No. Layout, tables and columns are not preserved, and images are not carried over; you get the words in reading order. For table data use Extract Tables from PDF, which produces reviewable CSV instead."],
["Can I convert only part of a long PDF?","Yes. Type the pages in the Pages box, such as 2, 4-5, and only those are converted. Leave it blank for the whole document. This is handy when one chapter of a report needs re-editing."],
["Is there a PDF to Excel option?","No direct spreadsheet export is offered here. Use Extract Tables from PDF to get CSV, open that in Excel or Sheets, and review the columns before trusting any totals in your own workbook."],
["Is the PDF uploaded to convert it?","No. The text layer is read and the .docx is assembled inside your browser, then downloaded locally. Sensitive contracts never travel to a conversion server, and closing the tab discards the working copy."]],
 related:["pdf-to-docx","pdf-text","pdf-rtf","pdf-tables","pdf-markdown","ocr-search-pdf"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Smallpdf","vs-smallpdf"]]};

TOOL_DOCS["docx-pdf"]={
 lead:"Turn a .docx into a PDF on your device, built from the document paragraphs as text only. Fonts, tables, images and exact layout are not preserved.",
 steps:["Choose a real .docx file, the kind Word and Google Docs save.","Press Convert to PDF.","Download the PDF, named after your document, and check headings and lists read sensibly."],
 tips:["Good for quick, text-only copies of a document when the words matter and the design does not.","For exact fidelity, export a PDF from Word itself; no browser converter can promise pixel-identical layout.","Worked example: a 40-paragraph memo becomes an A4 PDF in Helvetica at 11 pt, wrapped at about 92 characters a line, with roughly 47 lines fitting each page before a new one starts."],
 traps:["Fonts, tables, images and exact layout are not preserved; table cell text arrives as plain paragraph text.","Characters outside Latin-1 are dropped, so scripts such as Devanagari or Tamil will not appear in the copy.","Symptom: 'isn't a readable Word (.docx) file - it may be renamed, damaged, or an older .doc.' Cause: the file is not a genuine .docx package. Fix: re-save it as .docx in Word or Google Docs, then retry.","Symptom: headings look like ordinary lines. Cause: paragraph text is kept but styles are not applied, by design. Fix: use Markdown to PDF for styled headings, or export from Word for the real design."],
 cheat:[{t:"Output profile",c:["Setting","Value"],r:[["Page","A4"],["Font","Helvetica"],["Content","Paragraph text only"]]}],
 faq:[["Does it keep headings, bold and lists?","Only as text. Heading words and list items appear as plain paragraphs in Helvetica, without sizes, bold or bullet styling. The result card counts the paragraphs converted, so missing sections are easy to notice."],
["What happens to tables and images in my document?","Images are left out entirely, and table contents flatten into paragraph text without rows, columns or borders. If the table is the point of the document, export the PDF from Word or rebuild it with a spreadsheet tool."],
["Can I convert an old .doc file?","No. The older binary .doc format cannot be read here, and the tool says so plainly instead of failing silently. Open it in Word or LibreOffice, save as .docx, and convert that file."],
["Is my document uploaded for conversion?","No. The .docx package is opened and the PDF is built in your browser, then offered as a download. That suits contracts and letters you would not send to a converter website."],
["Which tool gives a styled PDF from text?","Markdown to PDF renders headings, lists, quotes, code blocks and simple tables on A4. For a designed document, the honest route remains exporting from the word processor that created it."]],
 related:["docx-text","xlsx-pdf","pptx-pdf","odf-pdf","md-pdf"],compare:[["Stackpile vs CloudConvert","vs-cloudconvert"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["xlsx-pdf"]={
 lead:"Turn the first worksheet of an .xlsx into a PDF table on your device. Values are read from the workbook and drawn as a landscape table, first row bold and repeated on every page.",
 steps:["Choose an .xlsx file.","Press Convert to PDF.","Download the PDF, named after your workbook."],
 tips:["Put the sheet you want printed first in the workbook, because only the first worksheet is converted.","Worked example: a fictional price list with 80 rows and 5 columns becomes a landscape A4 table at 8.5 pt, about 39 rows per page including the repeated header, so roughly 3 pages.","Shorten wide text columns before converting. Column widths follow the longest entry, so one long notes column squeezes the rest."],
 traps:["Values only: formatting, colours, charts, images and merged cells do not carry over.","Formulas show their last calculated values as stored in the file, and date cells can appear as serial numbers because number formats are not read.","Symptom: 'No worksheet found inside this .xlsx.' Cause: the file is not a real workbook, perhaps renamed or damaged. Fix: open it in Excel or Sheets and save a fresh .xlsx copy.","Symptom: 'The first worksheet appears to be empty.' Cause: the first sheet holds no rows, even if later sheets do. Fix: move the data sheet to first position and convert again."],
 cheat:[{t:"What is kept",c:["Item","Kept"],r:[["Cell values, first sheet","Yes"],["Formulas","Cached value shown"],["Header row","Bold, repeated each page"],["Formatting, charts, merged cells","No"],["Other sheets","No"]]}],
 faq:[["Why is only the first worksheet converted?","The tool reads one sheet to keep the printout predictable. For every sheet as data, XLSX to CSV exports each worksheet, and you can also reorder sheets so the wanted one is first."],
["Why is some cell text cut off with a tilde?","Long text is truncated to fit its column on the page, ending with a tilde so the cut is visible. Widen that column share by shortening other columns, or split the sheet."],
["Excel to PDF here or print from Excel: which one?","Use this for a quick values-only table without opening Excel. Print from Excel or Sheets when formatting, charts, print areas or exact pagination must survive into the PDF."],
["What page layout does the PDF use?","Landscape A4, 842 x 595 pt, with 36 pt margins and 8.5 pt Helvetica. Column widths are shared out by longest content, with a minimum width so narrow columns stay readable."],
["Is the workbook uploaded?","No. The .xlsx is unzipped and drawn into a PDF inside your browser. Salary sheets and price lists stay on the device, and only the PDF you download is kept."]],
 related:["xlsx-csv","docx-pdf","pptx-pdf","json-to-pdf"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Smallpdf","vs-smallpdf"]]};

TOOL_DOCS["pdf-split-text"]={
 lead:"Keep only the pages that contain a search term, such as invoices mentioning a vendor or contract clauses. Text is read via PDF.js and pages are cut via pdf-lib.",
 steps:["Choose a PDF.","Enter the text to look for in Keep pages containing.","Run and download the matching pages."],
 tips:["Letter case is ignored, so exact casing does not matter.","Use a distinctive phrase to avoid matching unrelated pages."],
 traps:["Scanned pages have no text layer, so they will not match.","Text split across lines can fail to match a long phrase."],
 cheat:[{t:"Choosing a splitter",c:["Goal","Tool"],r:[["Pages containing a word","pdf-split-text"],["By chapter bookmarks","pdf-split-bookmark"],["Fixed page count","pdf-chunks"],["Page ranges","pdf-split"]]}],
 faq:[["What if nothing matches?","The tool reports no matching pages and produces no file."]],
 related:["pdf-split","pdf-split-bookmark","pdf-chunks","pdf-text"]};

TOOL_DOCS["pdf-nup"]={
 lead:"Impose a PDF 2-up or 4-up per A4 sheet for handouts, slide prints and paper saving. Pages stay in reading order, scaled to fit their slot with a small margin around each.",
 steps:["Choose a PDF.","Pick Pages per sheet: 2-up (landscape sheet) or 4-up (portrait sheet).","Press Make sheets and download n-up.pdf."],
 tips:["Use 4-up for slide handouts you will annotate, and 2-up when the text must stay comfortably readable.","Worked example: a fictional 10-page A4 document at 4-up makes 3 portrait sheets, holding pages 1-4, 5-8, then 9-10 with two empty slots. At 2-up it makes 5 landscape sheets.","Each page is scaled to 96 percent of its slot, leaving a narrow breathing margin instead of touching the edges."],
 traps:["Pages are scaled down to fit, so small text gets smaller still. A 12 pt page at 4-up reads at roughly 6 pt.","Sheets are fixed A4, not matched to the original page size, so Letter sources gain uneven margins.","Symptom: text is too small to read on the printout. Cause: 4-up shrinks an A4 page to about half size in each direction. Fix: use 2-up, or print the original pages full size.","Symptom: the last sheet has empty slots. Cause: the page count does not divide by 2 or 4, and no filler pages are invented. Fix: accept the gaps, or add pages before imposing."],
 cheat:[{t:"Layouts",c:["Option","Sheet","Grid","A4 page scale"],r:[["2-up","A4 landscape, 842 x 595 pt","2 columns, 1 row","About 0.68"],["4-up","A4 portrait, 595 x 842 pt","2 columns, 2 rows","About 0.48"]]}],
 faq:[["2-up or 4-up: which should I pick?","Pick 2-up for reading copies, where an A4 page lands at about 68 percent scale. Pick 4-up for overviews and slide handouts at about 48 percent, when small text is acceptable."],
["Are pages in reading order on each sheet?","Yes. Slots fill left to right, then top row before bottom row at 4-up, so page order is unchanged. For fold-and-staple order, PDF Booklet deliberately rearranges pages instead."],
["Can I get 6-up or 9-up sheets?","No, only 2-up and 4-up are offered. For denser contact-style sheets, convert pages to images with PDF to Image and lay those out, or print with your printer driver pages-per-sheet option."],
["What happens to mixed page sizes?","Each page is scaled to fit its own slot without cropping, so a small page and a large page end up similar on the sheet. Nothing is stretched, and aspect ratios are preserved."],
["Is the original changed?","No. Pages are embedded into a new n-up.pdf in your browser, and the source file keeps full-size pages. Keep the original for reading on screen, where imposed sheets are awkward."]],
 related:["pdf-booklet","pdf-resize","pdf-posterize","pdf-margins"],compare:[["Stackpile vs Sejda","vs-sejda"],["Stackpile vs iLovePDF","vs-ilovepdf"]]};

TOOL_DOCS["pdf-crop"]={
 lead:"Trim the same margin, in points, from every side of every page. It removes scanner borders and excess white space.",
 steps:["Choose a PDF.","Enter the margin to trim from each side in points; the box starts at 36, which is half an inch.","Press Crop PDF and download the cropped copy, then check a page with content near the edge."],
 tips:["72 points equal one inch, so 18 is a quarter inch and 36 is half an inch, about 12.7 mm.","Start smaller than you think you need. You can always crop the original again with a bigger number.","Worked example: trimming 36 points from an A4 page of 595 by 842 points leaves a visible page of 523 by 770 points, because 72 points come off the width and the height."],
 traps:["The crop box is changed, so the hidden area may still exist inside the file. Cropping is not redaction; use Secure PDF Redaction to remove sensitive content for real.","Symptom: 'That margin is too large for a page in this PDF' names the page size in points. Cause: the trim would leave under 50 points in one direction. Fix: lower the margin, especially for mixed-size files.","Symptom: 'Type the margin to trim from each side, in points (72 points = 1 inch).' Cause: the box is empty, negative or not a number. Fix: enter a plain number such as 24, with no unit letters."],
 cheat:[{t:"Margin conversion",c:["Points","Inches","Millimetres"],r:[["18","0.25","6.4"],["36","0.5","12.7"],["54","0.75","19.1"],["72","1","25.4"]]}],
 faq:[["Can I trim different amounts from each side?","No. One number is taken from all four sides of every page, which suits even scanner borders. For uneven edges, crop in two passes on the result, or use PDF Studio where pages can be handled individually."],
["Does cropping shrink the file or blur anything?","Neither, in the usual case. Only each page's crop box changes, so content is not re-rendered and text stays selectable. The file size barely moves; Compress PDF is the tool when size is the problem."],
["Can I add margins instead of removing them?","Yes, use Add Margins to PDF, which pads every page with white space. Resize PDF Pages is different again: it re-pages onto A4, Letter or another standard size, scaling content to fit without cutting it."],
["Will cropped-off text still be searchable?","It can be. The content outside the crop box may remain in the file even though readers do not show it, so never crop away an account number and call it removed. Secure redaction rebuilds pages without that text."],
["What margin suits a typical phone scan?","Try 24 to 36 points, roughly 8 to 13 mm per side, then inspect the darkest page edge. If page numbers or handwriting sit near the border, drop to 12 or 18 points so nothing real is clipped."]],
 related:["pdf-margins","pdf-resize","pdf-divide","pdf-scanclean","pdf-secure-redact"],compare:[["Stackpile vs Sejda","vs-sejda"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["pdf-chunks"]={
 lead:"Split a PDF into fixed-size chunks, for example 10 pages each. It is handy for email-attachment limits and batch processing.",
 steps:["Choose a PDF.","Enter pages per chunk.","Run, then use each Download button for part-1.pdf, part-2.pdf and so on."],
 tips:["Check for a long list of downloads when the count is small.","Use Split by Size when the limit is in megabytes."],
 traps:["The last chunk holds the remainder.","Each part downloads in turn, so allow multiple downloads in your browser."],
 cheat:[{t:"Example",c:["Pages","Per chunk","Result"],r:[["25","10","3 files: 10, 10, 5"],["12","4","3 files of 4"],["7","10","1 file of 7"]]}],
 faq:[["Can I get a ZIP instead?","Yes, Split PDF has a fixed-size parts mode that returns a ZIP."]],
 related:["pdf-split","pdf-split-size","pdf-to-zip","pdf-split-half"]};

TOOL_DOCS["pdf-extractimg"]={
 lead:"Pull the embedded raster images out of a PDF, such as charts, scans and photos, with page and pixel size for each, duplicate removal, a tiny-image filter and original JPEG bytes where possible.",
 steps:["Choose a PDF.","Optionally set a Pages list like 2, 4-6, a Skip tiny images threshold, and the Save as format.","Press Extract images, then download images one by one or together as extracted-images.zip."],
 tips:["Keep Remove duplicates ticked when a logo repeats on every page; untick it only if you truly want every copy.","Original JPEG where possible hands back untouched photo bytes; PNG always is lossless, JPEG always is smaller but re-encoded.","Worked example: a 30-page report with the same logo on each page plus 6 distinct photos keeps 7 images with duplicates removed, not 36, and the result card reports the 29 duplicates dropped."],
 traps:["Vector art is not an embedded image, so logos drawn as shapes and chart lines will not appear in the gallery.","Symptom: 'No embedded raster images found on the chosen pages.' Cause: the graphics are vectors, text, or JPEG2000 and JBIG2 encodings that cannot be handed back as pixels. Fix: render whole pages with PDF to Image instead.","Symptom: 'Only the first 200 kept images are shown' with more found. Cause: the per-run cap of 200 kept images. Fix: narrow the Pages list or raise the tiny-image threshold, then run again for the rest."],
 cheat:[{t:"Choosing an image tool",c:["Need","Tool"],r:[["Embedded pictures","pdf-extractimg"],["Whole pages as images","pdf-jpg"],["One page region","pdf-screenshot"],["One tall image","pdf-longimage"]]}],
 faq:[["Why did it find nothing in my PDF?","The page graphics may be vector shapes or live text rather than embedded raster images, or use JPEG2000 or JBIG2 encoding. Nothing is wrong with the file; use PDF to Image when you want the pages themselves as pictures."],
["Which Save as setting should I choose?","Original JPEG where possible is the default and returns untouched photo bytes when it can, with PNG for the rest. Pick PNG always for lossless screenshots and diagrams, JPEG always when small files matter more than exact pixels."],
["What does the tiny-image filter actually skip?","It drops images whose shorter side is under 50, 100, 200 or 400 pixels, depending on the option you pick. Keep every size is the default; 100 px clears most icons and spacers while keeping real figures."],
["How many images can one run return?","Up to 200 kept images per run, after duplicate removal and the size filter. If more were found, the result says how many, so a narrower page range or a higher minimum size can reach the remainder."],
["Do extracted images keep their original resolution?","Yes. Each image comes out at its stored pixel size, shown in the gallery as width by height with its page number, rather than being scaled to how large it appeared on the page."]],
 related:["pdf-jpg","pdf-screenshot","pdf-size-analyzer","pdf-colorspace"],compare:[["Stackpile vs PDF2Go","vs-pdf2go"],["Stackpile vs Sejda","vs-sejda"]]};

TOOL_DOCS["pdf-reorder"]={
 lead:"Put pages in a new order. Drag the page thumbnails, use the arrow buttons, or type the order; pages you leave out of a typed order keep their relative order at the end.",
 steps:["Choose a PDF and see its pages as thumbnails.","Drag pages into place, tap the arrow buttons, or type the new order in the box, for example 3,1,2.","Press Reorder pages and download the reordered copy."],
 tips:["List only the pages you want to move to the front; the rest follow in their old relative order.","Use Reverse PDF Pages to flip the whole order, and Duplicate PDF Pages when a page must appear twice.","Worked example: on an 8-page scan, typing 8,1 gives 8, 1, 2, 3, 4, 5, 6, 7, so the signed last page becomes the cover and nothing is dropped."],
 traps:["It reorders but never deletes. Use Delete PDF Pages to remove pages first, then reorder what remains.","Symptom: 'Page 4 is listed twice - each page can appear once.' Cause: a typed order repeats a number, often after dragging as well. Fix: remove the repeat, or clear the box and drag only.","Symptom: 'Page 9 isn't in this PDF - it has 8 pages.' Cause: the typed order was written for a longer version of the file. Fix: correct that number; the tool will not silently skip it."],
 cheat:[{t:"Examples for a 5-page file",c:["Order entered","Result"],r:[["3,1,2","3, 1, 2, 4, 5"],["5","5, 1, 2, 3, 4"],["2,1","2, 1, 3, 4, 5"]]}],
 faq:[["Drag, arrows or typing: which is fastest?","Dragging suits a few pages you can see. The arrow buttons move one page a step at a time, handy on touch screens. Typing wins on long files: list the pages that move to the front and let the rest follow."],
["Can I duplicate or delete a page here?","No. Each page appears exactly once in the result, and no page is removed. Duplicate PDF Pages repeats pages, Delete PDF Pages removes them, and PDF Studio does reorder, duplicate and delete in one workspace."],
["What happens if I leave the order box empty?","The pages keep their current order, so you simply get a re-saved copy. That is a safe way to check the download path, but type at least one page number, or drag a thumbnail, for a real change."],
["Does reordering change quality or selectable text?","No. Pages are copied into a fresh PDF in the new sequence without being rendered as pictures, so text stays selectable and images keep their resolution. The result card shows the new order and both file sizes."],
["Are my pages uploaded while I sort them?","No. Thumbnails, dragging and the page copying all happen in this browser tab, and the reordered file arrives as a local download. Closing the tab discards the working copy; your original file is untouched."]],
 related:["pdf-reverse","pdf-delete","pdf-duplicate","pdf-studio","pdf-merge"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Sejda","vs-sejda"]]};

TOOL_DOCS["pdf-reverse"]={
 lead:"Flip the page order so the last page comes first. Handy for stacks scanned in reverse.",
 steps:["Choose a PDF.","Run the tool.","Download reversed.pdf."],
 tips:["Use it before Interleave when the backs were scanned in reverse.","Check the first page after running."],
 traps:["There are no options, and every page is reversed."],
 cheat:[{t:"Example",c:["Original","Reversed"],r:[["1, 2, 3, 4","4, 3, 2, 1"]]}],
 faq:[["Is page rotation affected?","No. Only the order changes."]],
 related:["pdf-reorder","pdf-interleave","pdf-odd-even","pdf-altmerge"]};

TOOL_DOCS["pdf-duplicate"]={
 lead:"Repeat every page N times in place (page 1, page 1, page 2, page 2) for handouts and multi-copy print runs.",
 steps:["Choose a PDF.","Enter copies of each page, from 1 to 5.","Run and download duplicated.pdf."],
 tips:["Print double-sided pages as needed after duplicating.","Use Reorder PDF Pages for selective repeats."],
 traps:["The copy count is capped at 5, and values outside 1 to 5 are clamped.","It repeats all pages. Select pages first with Split PDF."],
 cheat:[{t:"Page order produced",c:["Copies","3-page input becomes"],r:[["2","1, 1, 2, 2, 3, 3"],["3","1, 1, 1, 2, 2, 2, 3, 3, 3"]]}],
 faq:[["Can I repeat the whole document instead?","Not here. Merge the file with itself."]],
 related:["pdf-reorder","pdf-merge","pdf-nup","pdf-split"]};

TOOL_DOCS["pdf-margins"]={
 lead:"Grow every page by a margin on all four sides, leaving room for binding, punching or notes, with the original content untouched in the middle.",
 steps:["Choose a PDF.","Enter a margin in points from 0 to 200.","Run and download with-margins.pdf."],
 tips:["72 points is one inch, so 36 adds half an inch on each side.","Use Crop PDF Margins to do the opposite."],
 traps:["The page grows rather than the content shrinking, so the page size changes.","Values over 200 are limited to 200."],
 cheat:[{t:"Margin conversion",c:["Points","Inches","Millimetres"],r:[["18","0.25","6.4"],["36","0.5","12.7"],["72","1","25.4"],["144","2","50.8"]]}],
 faq:[["Will it stay A4?","No. An A4 page with a 36 point margin becomes 667 x 914 points."]],
 related:["pdf-crop","pdf-resize","pdf-bgcolor","pdf-nup"]};

TOOL_DOCS["pdf-resize"]={
 lead:"Re-page a PDF onto a standard paper size. Each page is scaled to fit and centred, never cropped.",
 steps:["Choose a PDF.","Pick A4, US Letter, A3, A5 or US Legal; A4 at 595 by 842 points is the default.","Press Resize PDF and download the resized copy, checking small text if pages shrank."],
 tips:["Use it to unify mixed page sizes before printing, so the printer stops rescaling page by page.","Check small text after scaling a large page down, and check margins after scaling a small page up.","Worked example: an A3 page at 842 by 1191 points resized to A4 scales by about 0.71, so 12 pt text prints near 8.5 pt; the same page to A5 would halve it to about 6 pt."],
 traps:["Aspect ratio is kept, so pages with a different shape get white bands rather than being stretched.","Pages are not rotated to match orientation, so a landscape page stays landscape-shaped on a portrait sheet.","Symptom: wide white bands above and below the content. Cause: the source page shape differs from the target, and fitting without cropping leaves the gap. Fix: pick a closer size, or crop margins first with Crop PDF Margins.","Symptom: 'Couldn't read this file as a PDF - it may be damaged.' Cause: the input could not be opened before resizing. Fix: try Repair PDF, or Unlock PDF first if the file is password-protected."],
 cheat:[M4_SZ],
 faq:[["Is content cropped when pages shrink?","No. Each page is scaled to fit inside the new size and centred, so nothing is cut off. The cost is white bands when shapes differ, and smaller text when a big page is fitted onto a small one."],
["A4 or US Letter: how much difference does it make?","A4 is 595 by 842 points and Letter is 612 by 792, so Letter is wider and shorter. Resizing between them scales by roughly 0.94 to 0.97 and leaves modest bands; pick the size your printer and readers actually use."],
["Does resizing change text quality or selectability?","Pages are embedded as page content, not rendered as pictures, so text stays selectable and vector art stays crisp at the new size. Scanned pages scale as images, so enlarging a low-resolution scan will look soft."],
["Can I resize to a custom size?","Only the five standard sizes are offered: A4, US Letter, A3, A5 and US Legal. For trimming white space instead, Crop PDF Margins removes a set margin; Add Margins to PDF pads pages larger."],
["What about mixed sizes in one document?","Every page is fitted to the same target, which is exactly how a mixed bundle becomes a uniform print run. PDF Page Sizes lists each page's current dimensions first if you want to see the mix."]],
 related:["pdf-pagesizes","pdf-margins","pdf-crop","pdf-nup","pdf-posterize"],compare:[["Stackpile vs Sejda","vs-sejda"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["pdf-datestamp"]={
 lead:"Print today's date at the foot of every page, for received-on and filed-on stamps on paperwork.",
 steps:["Choose a PDF.","Pick the date format.","Run and download date-stamped.pdf."],
 tips:["The date is today's date on your device, so stamp on the day you want recorded.","Combine with Bates Numbering for records."],
 traps:["The stamp is at the bottom centre and might overlap existing footers.","It is a visible mark, not a tamper-proof timestamp."],
 cheat:[{t:"Formats",c:["Option","Looks like"],r:[["Day Mon Year","10 Dec 2026"],["ISO","2026-12-10"]]}],
 faq:[["Can I set another date?","No. It always uses today's date."]],
 related:["pdf-pagenum","pdf-bates","pdf-stamp","pdf-header-footer"]};

TOOL_DOCS["pdf-viewer"]={
 lead:"Read a PDF in the browser: page through it, zoom, and use Present for a fullscreen slide-style view. Nothing is uploaded.",
 steps:["Choose a PDF.","Page through and zoom to read.","Press Present for fullscreen."],
 tips:["Use Present for slide-style PDFs.","Use PDF to Text if you need to copy content."],
 traps:["It is a viewer only. It cannot edit or annotate.","Password-protected files need unlocking first."],
 cheat:[{t:"Next steps after viewing",c:["Goal","Tool"],r:[["Annotate","pdf-annotator"],["Fill a form","pdf-formfill"],["Extract text","pdf-text"],["Full workspace","pdf-studio"]]}],
 faq:[["Is the file sent anywhere?","No. The file stays in your tab."]],
 related:["pdf-studio","pdf-annotator","pdf-inspect","pdf-text"]};

TOOL_DOCS["pdf-html"]={
 lead:"Convert a PDF's text layer into a simple, semantic HTML page, with headings per page and paragraphs per line.",
 steps:["Choose a PDF.","Run the tool.","Download or copy the HTML."],
 tips:["Good for publishing or indexing text content.","Use PDF to Markdown if you want light structure."],
 traps:["Text only: images, columns and styling do not survive.","Scanned PDFs without a text layer give empty pages."],
 cheat:[{t:"Text export formats",c:["Format","Tool"],r:[["HTML","pdf-html"],["Markdown","pdf-markdown"],["JSON","pdf-json"],["XML","pdf-to-xml"],["Plain text","pdf-text"]]}],
 faq:[["Will the layout match the PDF?","No. A faithful layout conversion needs a server."]],
 related:["pdf-markdown","pdf-text","pdf-json","pdf-to-xml"]};

TOOL_DOCS["pdf-markdown"]={
 lead:"Convert a PDF text layer to Markdown, guessing headings from font sizes. Large lines become headings, body lines stay as text, and the result is shown on the page and downloaded as a .md file.",
 steps:["Choose a digital PDF, not a scan.","Press Convert to Markdown.","Read the Markdown in the box, fix any wrong headings, and download the .md file named after your PDF."],
 tips:["Proofread headings, since they are inferred from font size rather than read from document structure.","Worked example: in a fictional report with 11 pt body text, a line at about 19 pt or more becomes a level 1 heading, a line at about 15 pt becomes level 2, and 11 pt lines stay plain.","Useful for preparing documents for notes, a wiki, or an LLM prompt where plain structure beats layout."],
 traps:["Tables, columns, images, bold and links do not survive. Only heading guesses and text lines come through.","A big cover title and a section heading can both land at the same level if their sizes are close.","Symptom: 'This looks like a scanned PDF - no readable text inside' appears instead of Markdown. Cause: under 10 characters of text were found, so no empty file was made. Fix: run OCR first, then convert again.","Symptom: ordinary lines turned into headings. Cause: that document sets body text in mixed sizes, so larger lines crossed the heading thresholds. Fix: demote those lines by hand in the downloaded Markdown."],
 cheat:[{t:"How lines are classified",c:["Line size vs body","Markdown"],r:[["At least 1.7 times","# Heading level 1"],["At least 1.3 times","## Heading level 2"],["Anything smaller","Plain text line"]]}],
 faq:[["How are headings guessed exactly?","The median font size of all lines is treated as body size. Lines at 1.7 times that or more become level 1 headings, lines at 1.3 times become level 2, and the rest stay as text."],
["Why did my table fall apart?","A PDF stores positioned glyphs, not table structure, so cells arrive as loose lines. Extract Tables from PDF groups rows into CSV instead, which is the better starting point for tabular data."],
["PDF to Markdown, Text or Word: which output?","Choose Markdown when headings should survive as markup for notes or a site. PDF to Text is plain words only, and PDF to Word gives an editable .docx in reading order."],
["Can I turn the Markdown back into a PDF?","Yes, with Markdown to PDF, which lays headings, lists, quotes, code and simple tables onto A4. Expect a clean new layout, not the original design, fonts or images back."],
["What happens to scanned pages mixed into a digital file?","Pages with under 10 characters of text contribute nothing, and the result warns which pages those were. Run OCR on the document first if those pages carry words you need."]],
 related:["md-pdf","pdf-html","pdf-text","pdf-json"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs PDF2Go","vs-pdf2go"]]};

TOOL_DOCS["pdf-interleave"]={
 lead:"Merge two PDFs page by page, fronts 1, backs 1, fronts 2, backs 2, for single-sided scanners. If the backs came off the stack in reverse, choose the reversed option.",
 steps:["Pick the fronts file and the backs file together.","Choose Backs order: As scanned or Reversed.","Run and download interleaved.pdf."],
 tips:["Select the fronts file first, then the backs file.","Check page 1 and 2 of the result to confirm the order."],
 traps:["The tool needs two PDFs and errors with one.","If one file is longer, its extra pages follow at the end."],
 cheat:[{t:"Backs order",c:["Option","Backs used as"],r:[["As scanned","1, 2, 3 and so on"],["Reversed","last page first"]]}],
 faq:[["How is this different from Alternate Merge?","Interleave can reverse the backs. Alternate Merge simply alternates two files."]],
 related:["pdf-altmerge","pdf-reverse","pdf-odd-even","pdf-merge"]};

TOOL_DOCS["pdf-booklet"]={
 lead:"Impose pages onto A4 landscape sheets, two per side, in booklet order. Print double-sided, fold the stack in half, and the pages read in sequence like a small book.",
 steps:["Choose a PDF.","Press the run button and download booklet.pdf.","Print double-sided, test the flip direction on one sheet, then fold the whole stack together."],
 tips:["Check your printer flip setting with a single test sheet before printing a long booklet.","Worked example: a fictional 10-page document pads to 12 pages, making 3 sheets. Sheet 1 prints 12 beside 1 on the front and 2 beside 11 on the back, so folding puts page 1 on the cover.","Add pages to the source until its count is a multiple of four when trailing blanks would look odd."],
 traps:["Each page is scaled to a half sheet, so small text gets smaller. Body text under about 10 pt can become hard to read.","Very long documents make thick booklets that resist folding and creep at the edges.","Symptom: pages read out of order after folding. Cause: the printer flipped on the wrong edge, turning backs upside down or swapped. Fix: change the duplex flip setting and reprint one test sheet.","Symptom: blank pages appear at the end of the booklet. Cause: the page count was padded up to a multiple of four. Fix: add content pages, or accept blanks as back-cover space."],
 cheat:[{t:"Sheet layout",c:["Item","Value"],r:[["Sheet","A4 landscape, 842 x 595 pt"],["Pages per side","2, each in a 421 pt half"],["Padding","Blank pages up to a multiple of 4"],["8 pages, side 1","8 beside 1"],["8 pages, side 2","2 beside 7"]]}],
 faq:[["Booklet or N-up: which imposition do I need?","Booklet reorders pages so a folded stack reads in sequence. PDF N-up keeps reading order, 2 or 4 pages per sheet, which suits handouts and paper-saving prints that are never folded."],
["Why must the count be a multiple of four?","Each folded sheet carries four pages: two on the front, two on the back. A 10-page document therefore pads with 2 blanks to reach 12, giving exactly 3 whole sheets."],
["What paper size is the output?","Every sheet is A4 landscape, 842 x 595 pt, whatever the source size was. Each source page is scaled to fit its half sheet without cropping, centred in the space available."],
["Can I make a booklet from part of a long PDF?","Split out the pages you want first with Split PDF, then impose that part. Booklet order only makes sense for the exact set of pages that will be folded together."],
["Does imposing change the original file?","No. Pages are embedded into a new booklet.pdf in your browser, and the source keeps its normal order. Keep both, since the booklet version reads strangely on screen."]],
 related:["pdf-nup","pdf-resize","pdf-reorder","pdf-posterize"],compare:[["Stackpile vs Sejda","vs-sejda"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["pdf-formfill"]={
 lead:"List a PDF's fillable AcroForm fields with plain-words types, then fill text, checkbox, choice and radio fields using name=value lines.",
 steps:["Choose a PDF and press Fill form / list fields with the box empty to list its fields and current values.","Type one field-name=value per line, copying names exactly as listed.","Run again and download the filled copy, checking the result card for any lines that matched nothing."],
 tips:["Copy field names exactly as listed, including underscores; matching is literal, not fuzzy.","Choice and radio fields take one of their listed options, spelled exactly as shown.","Worked example: lines full_name=Asha Verma, agree=yes and plan=Annual fill three fields in one run, and the card reports filled 3 of however many fields the form holds."],
 traps:["Flat or scanned PDFs have no fields, and the tool errors instead of inventing boxes to type in.","Button and signature fields are listed but cannot be filled here.","Symptom: 'This PDF has no fillable form fields (AcroForm).' Cause: the form is flat print-and-write, or a scan. Fix: add text with PDF Studio, or create real fields with Fillable PDF Form Creator.","Symptom: 'Nothing was filled - no new file was made' lists fields not found. Cause: every typed name missed, usually a typo or a renamed field. Fix: copy names from the field list below the card and run again."],
 cheat:[{t:"Fill syntax",c:["Line","Effect"],r:[["name=Asha","Sets a text field"],["agree=yes","Checks a checkbox"],["agree=no","Unchecks it"],["plan=Annual","Picks a listed choice option"]]}],
 faq:[["How do I create a form instead of filling one?","Use Fillable PDF Form Creator to place text fields and checkboxes on a PDF, then share that file. This tool is the other half: it reads an existing AcroForm and writes values into it."],
["Which field types can I fill?","Text fields including multi-line ones, checkboxes with yes or no, and choice, choice-list and radio fields using one of their listed options. Buttons and signature fields are reported as not fillable here."],
["What happens if I mistype a field name?","That line is reported by name as not found, and the fill is labelled partial, so a typo never looks like success. If nothing at all matched, no new file is made and the field list is shown again."],
["How do I lock the filled values afterwards?","Run the filled copy through Flatten PDF, which bakes field values into the page so the next reader cannot edit them. Keep the unflattened filled copy if you might need corrections."],
["Can I see current values before changing them?","Yes. The empty-box run lists each field with its type, its options where relevant, and its current value, so you can fill only what needs changing and leave the rest untouched."]],
 related:["pdf-form-creator","pdf-flatten","pdf-editor","pdf-studio"],compare:[["Stackpile vs Soda PDF","vs-sodapdf"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["pdf-attachments"]={
 lead:"List and download the files embedded inside a PDF, such as spreadsheets, source files and signed copies, via PDF.js.",
 steps:["Choose a PDF.","Run the tool to list attachments.","Download the ones you need."],
 tips:["Check attachments before sharing a PDF.","Remove them with Sanitize PDF."],
 traps:["PDFs with no attachments simply report none.","These are file attachments, not annotations."],
 cheat:[{t:"Clean-up tools",c:["Need","Tool"],r:[["Strip attachments and metadata","pdf-sanitize"],["Remove only annotations","pdf-remove-annotations"],["Clear metadata","pdf-metadata"]]}],
 faq:[["Is anything uploaded?","No. The PDF is read locally."]],
 related:["pdf-sanitize","pdf-inspect","pdfa-check","pdf-metadata"]};

TOOL_DOCS["pdf-compare"]={
 lead:"Compare two PDFs page by page on their text layer, with a similarity score, word counts and the exact pages that differ.",
 steps:["Pick two PDFs in the same picker.","Run the tool.","Review the similarity score and differing pages."],
 tips:["Use it to confirm a revised document changed only where expected.","Pick the original first and the revision second."],
 traps:["Layout and image changes are not detected.","Scans without a text layer cannot be compared."],
 cheat:[{t:"What is compared",c:["Aspect","Compared"],r:[["Text on each page","Yes"],["Word counts","Yes"],["Images","No"],["Layout","No"]]}],
 faq:[["Why are two identical-looking files different?","Text may differ invisibly, for example hidden text or spacing."]],
 related:["pdf-text","pdf-wordcount","file-compare","pdf-inspect"]};

TOOL_DOCS["pdf-redact"]={
 lead:"Draw black boxes over every occurrence of a word or phrase. This is a visual blackout only, and the original text stays inside the file.",
 steps:["Choose a PDF.","Enter the exact word or phrase to black out, for example an account number or a name.","Press Black out text and read the warning on the result card before downloading."],
 tips:["Use Secure PDF Redaction for anything sensitive; this tool is for visual tidying, mock-ups and printouts.","Matching ignores case, so one run covers both the capitalised heading and the lowercase mention.","Worked example: blacking out a fictional reference like INV-2041 that appears in the header, the payment line and the footer draws 3 boxes in one run, and the result card counts them."],
 traps:["The original text can still be recovered from the file by copying under the boxes. Never use this for legal or sensitive redaction.","Only exact text matches in the text layer are covered. A scanned page has nothing to search.","Symptom: 'was not found in the text layer - check the spelling' and nothing was changed. Cause: the phrase differs from the stored text, or the PDF is a scan. Fix: copy the wording from Extract PDF Text, or OCR first.","Symptom: 'Enter the text to black out first.' Cause: the box was left empty. Fix: type one word or phrase per run, and repeat on the result for a second term."],
 cheat:[{t:"Choosing a redaction tool",c:["Tool","Is the text removed?"],r:[["pdf-redact","No, covered only"],["pdf-secure-redact","Yes, pages rebuilt as images"],["pdf-rasterize","Yes, everything becomes pixels"]]}],
 faq:[["How do I truly redact a PDF?","Use Secure PDF Redaction, which rebuilds every page as a 200 DPI picture with the boxes burned into the pixels, so the named text is gone from the file. The trade-off is that no text anywhere stays selectable."],
["Why does this visual version exist at all?","For harmless jobs: hiding a price in a screenshot, preparing a training example, or printing a copy where the underlying file never leaves your hands. It is fast and keeps the rest of the text selectable."],
["Does it cover every occurrence or just the first?","Every occurrence the text layer reports, on every page, in one run. The result card states how many black boxes were drawn, so compare that count with the mentions you expected before sharing the copy."],
["What if the words are split across lines?","A phrase broken by a line wrap may be stored as separate fragments and missed. Black out the distinctive single word instead, such as the surname or the number, and check the result page by page."],
["Can I black out a signature or a photo?","No, this tool searches text only. PDF Studio's Secure Redact tab lets you drag boxes over anything, including signatures and images, and burns them into the affected pages on export."]],
 related:["pdf-secure-redact","pdf-rasterize","pdf-replace-text","aadhaar-pan","pdf-studio"],compare:[["Stackpile vs Sejda","vs-sejda"],["Stackpile vs Smallpdf","vs-smallpdf"]]};

TOOL_DOCS["pdf-repair"]={
 lead:"Recover a mildly damaged PDF by writing its pages into a fresh file, which fixes broken cross-reference tables and bad offsets.",
 steps:["Choose the damaged PDF.","Press Repair PDF; the tool tries several readers, including a decrypting pass for owner-locked files.","Download repaired.pdf, open it, and check every page before relying on it."],
 tips:["Open the result and check every page, especially the last one, where truncation shows first.","Keep the original in case the repair loses content that a desktop tool could still recover.","Worked example: a 20-page file whose cross-reference table points at wrong offsets can come back as a clean 20-page repaired.pdf, because the pages themselves were intact and only the index was broken."],
 traps:["Severe corruption is beyond a browser, and the tool says so when it cannot open the file at all.","Form fields and bookmarks may not survive being copied into the fresh file.","Symptom: 'This PDF could not be opened cleanly in the browser.' Cause: damage beyond broken references and offsets, such as a truncated download. Fix: re-download the file, then try a desktop repair tool if it still fails.","Symptom: the repaired copy opens but asks for no password you expected. Cause: an owner-password file was rebuilt without its restrictions. Fix: re-apply protection with Protect PDF if the copy still needs locking."],
 cheat:[{t:"Typical damage",c:["Symptom","Fixable here"],r:[["Broken cross-reference table","Often"],["Bad object offsets","Often"],["Truncated download","Rarely"],["Encrypted with unknown password","No"]]}],
 faq:[["A file will not open at all. What now?","Try re-downloading it first, because an interrupted download is the commonest cause. If a fresh copy still fails here, the damage is beyond browser repair and a desktop or server-grade repair tool is the next step."],
["What kinds of damage does this actually fix?","Structural damage: broken cross-reference tables, bad object offsets, and similar index problems where the page content survives. Pages are copied into a fresh, cleanly written file, which is why readers stop complaining about it."],
["Can repair recover a password-protected PDF?","Not without the password. If you know the open password, Unlock PDF removes it properly. Repair may rebuild owner-locked files that open freely, but it is not a password-cracking tool and does not pretend to be."],
["What might be lost in the rebuilt copy?","Bookmarks, form fields and other document-level structures may not survive the page copy, even when every page looks right. Compare page count and spot-check links and fields before deleting the damaged original."],
["How do I check whether a PDF is damaged or just odd?","PDF Inspector and PDF Info report page count, version, encryption and producer from the file itself. If they read it happily, the problem may be one reader; if they cannot, repair or re-download."]],
 related:["pdf-inspect","pdf-sanitize","pdf-unlock","pdf-info"],compare:[["Stackpile vs PDF24","vs-pdf24"],["Stackpile vs Sejda","vs-sejda"]]};

TOOL_DOCS["pdf-unlock"]={
 lead:"Enter a PDF's open password and get back an unencrypted copy. It uses qpdf compiled to WebAssembly and cannot crack or guess a password.",
 steps:["Choose the protected PDF.","Enter the open password (the Show button reveals it while you check for typos).","Press Unlock PDF and download the unlocked copy."],
 tips:["The primary path is lossless, so text and layout are preserved.","Only unlock files you are entitled to open.","Worked example: a 20-page statement locked with a known password comes back as 20 pages with selectable text and metadata intact, checked to carry no encryption, ready for merging or archiving."],
 traps:["If qpdf cannot load, a fallback rebuilds pages as images, and text is no longer selectable.","A forgotten password cannot be recovered.","Symptom: 'That password didn't open this file - check caps lock and try again.' Cause: the password does not match this PDF. Fix: retype it carefully with Show on; nothing was changed by the failed attempt.","Symptom: 'This PDF has no password - nothing to remove.' Cause: the file was never encrypted, so no copy was made. Fix: use the file as it is, or Protect PDF if you meant to lock it."],
 cheat:[{t:"Password tools",c:["Task","Tool"],r:[["Add an open password","pdf-protect"],["Change a password","pdf-changepw"],["Set permissions","pdf-restrict"],["Remove a known password","pdf-unlock"]]}],
 faq:[["Is the file uploaded?","No. The password and file stay on your device; decryption runs locally with qpdf compiled to WebAssembly. The only download involved is that password engine itself, about 1.3 MB, fetched once from a CDN."],
["Can this crack or guess a password I forgot?","No. It removes a password you already know and can type. There is no guessing, brute force or recovery service behind it, so a forgotten open password means asking the sender for the password or a fresh copy."],
["Will the unlocked copy keep selectable text?","Yes on the normal path: qpdf decrypts losslessly, preserving text, layout and metadata, and the tool checks no encryption remains. Only if that engine cannot load does it rebuild pages as pictures, and it warns you clearly."],
["What is the difference between unlock, change password and restrict?","Unlock removes the open password entirely. Change PDF Password swaps it for a new one, and Restrict PDF Permissions keeps the file openable while flagging printing or copying limits for readers that honour them."],
["The file opens fine but printing is blocked. Is this the tool?","Probably not: that is a permissions restriction rather than an open password. If the file truly has no open password, this tool tells you there is nothing to remove instead of pretending it did something."]],
 related:["pdf-protect","pdf-changepw","pdf-restrict","pdf-repair"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Sejda","vs-sejda"]]};

TOOL_DOCS["zip-extract"]={
 lead:"Open a ZIP and browse it like a folder, with a filterable tree, compressed and uncompressed sizes, inline previews, and one-click extraction of any file or the whole archive.",
 steps:["Open a ZIP file.","Filter or expand the tree.","Preview a file, then extract it or the whole archive."],
 tips:["Previews work for text, JSON, CSV, code and images.","Compare sizes to see how well files compressed."],
 traps:["Only ZIP is supported.","Password-protected archives are not mentioned as supported, so expect them to fail."],
 cheat:[{t:"Related",c:["Task","Tool"],r:[["Create a ZIP","zip-creator"],["Same browser, other entry","archive-browser"],["Check a file's real type","file-type"]]}],
 faq:[["Does it upload the ZIP?","No, it reads locally with JSZip."]],
 related:["archive-browser","zip-creator","file-type","folder-analyzer"]};

TOOL_DOCS["text-splitter"]={
 lead:"Split long text into numbered chunks of at most N characters, breaking at spaces. Useful for tools with input limits and for chunking documents for an LLM.",
 steps:["Paste the text.","Set Max characters per chunk (default 2000).","Press Run and copy each chunk."],
 tips:["Each chunk is labelled CHUNK n of total with its character count.","Leave some headroom under your target tool's limit."],
 traps:["The minimum chunk size is 100 characters.","Breaks happen at spaces, so there is no sentence or paragraph awareness."],
 cheat:[{t:"Rough size guide",c:["Characters","About"],r:[["500","a short paragraph"],["2,000","a page of text"],["4,000","two pages"]]}],
 faq:[["Is it token-based?","No. It counts characters, not tokens."]],
 related:["file-splitter","pdf-wordcount","ai-shield","pdf-chunks"]};

TOOL_DOCS["random-string"]={
 lead:"Generate cryptographically random strings for tokens, salts and test data. Choose length, character set and count.",
 steps:["Set Length (1 to 512).","Pick the character set.","Set How many (1 to 100).","Press Run and copy the output."],
 tips:["The default letters and digits set drops look-alike characters.","Use at least 16 characters for secrets."],
 traps:["Values outside the limits are clamped.","The symbols set may not be accepted by every system."],
 cheat:[{t:"Character sets",c:["Set","Characters"],r:[["Letters + digits","A to Z, a to z, 2 to 9, minus look-alikes"],["Letters only","A to Z, a to z"],["Digits only","0 to 9"],["Hex","0 to 9, a to f"],["With symbols","Letters, digits and !@#$%^&*()-_=+"]]}],
 faq:[["Is it secure?","It uses the browser's crypto random generator."]],
 related:["api-key-gen","pin-gen","bip39","jwt-gen"]};

TOOL_DOCS["rsa-gen"]={
 lead:"Generate a real 2048-bit RSA key pair on your device using Web Crypto, and get both keys as PEM and JWK. The private key is shown only to you.",
 steps:["Press Run.","Copy the PEM or JWK keys you need.","Store the private key safely."],
 tips:["Use for development and testing.","Keep the private key out of chat and source control."],
 traps:["Production keys deserve an HSM or a vault.","The key is RSASSA-PKCS1-v1_5 with SHA-256, meant for signing."],
 cheat:[{t:"Key details",c:["Item","Value"],r:[["Modulus","2048 bits"],["Public exponent","65537"],["Algorithm","RSASSA-PKCS1-v1_5, SHA-256"],["Formats","PKCS#8 private PEM, SPKI public PEM, JWK"]]}],
 faq:[["What about elliptic curves?","Use ECDSA Key Pair Generator for P-256."]],
 related:["ecdsa-gen","ssh-inspector","jwt-gen","encrypt-text"]};

TOOL_DOCS["file-type"]={
 lead:"Identify a file by its actual header bytes, not its name or extension. It catches renamed files, such as a photo.jpg that is really a PDF.",
 steps:["Choose a file.","Read the detected type."],
 tips:["Check unknown downloads before opening.","Use Hex Viewer to see the bytes yourself."],
 traps:["Only types in the tool's signature list are recognised.","Plain text has no signature."],
 cheat:[{t:"Magic bytes",c:["Type","Starts with (hex)"],r:[["PDF","25 50 44 46"],["PNG","89 50 4E 47 0D 0A 1A 0A"],["JPEG","FF D8 FF"],["GIF","47 49 46 38"],["ZIP, DOCX, XLSX","50 4B 03 04"]]}],
 faq:[["Why is a .docx shown as ZIP?","A .docx is a zip container, so the first bytes match ZIP."]],
 related:["hex-view","file-info","exif-viewer","archive-browser"]};

TOOL_DOCS["file-compare"]={
 lead:"Check whether two files are truly identical by hashing both with SHA-256 and comparing, instead of trusting size or name.",
 steps:["Select two files.","Run the tool.","Compare the hashes and the verdict."],
 tips:["Use it to verify copies and downloads.","Same hash means the same bytes."],
 traps:["Different hashes only show the content differs, not where.","It compares files only. Use PDF Compare for page-level text differences."],
 cheat:[{t:"Hash lengths",c:["Algorithm","Hex characters"],r:[["SHA-256","64"],["SHA-384","96"],["SHA-512","128"]]}],
 faq:[["Is a matching hash proof of safety?","No. It proves the files are identical, not that they are safe."]],
 related:["dup-finder","file-info","pdf-compare","sri-hash"]};

TOOL_DOCS["dup-finder"]={
 lead:"Select a batch of files and find true duplicates by SHA-256 content hash. Same content under different names counts, and same name with different content does not.",
 steps:["Select the files.","Run the tool.","Review the duplicate groups."],
 tips:["Use it before archiving or cleaning up folders.","Keep one copy of each group."],
 traps:["Only the files you select are compared.","The tool reports duplicates. It does not delete anything."],
 cheat:[{t:"Duplicates by",c:["Rule","Counts as duplicate"],r:[["Same bytes, different name","Yes"],["Same name, different bytes","No"],["Same size, different bytes","No"]]}],
 faq:[["Can it scan a folder?","Pick all files inside the folder in the picker."]],
 related:["file-compare","folder-analyzer","file-info","batch-rename-zip"]};

TOOL_DOCS["hex-view"]={
 lead:"Show the first 4 KB of a file as a classic hex dump, with offset, hex bytes and printable characters. Good for inspecting headers and formats.",
 steps:["Choose a file.","Read the dump from offset 0."],
 tips:["Compare the first bytes with known signatures.","Use File Info for offset navigation and search across the file."],
 traps:["Only the first 4 KB are shown."],
 cheat:[{t:"Common signatures",c:["Type","Hex","ASCII"],r:[["PDF","25 50 44 46","%PDF"],["PNG","89 50 4E 47","PNG after a 0x89 byte"],["ZIP","50 4B 03 04","PK"],["GIF","47 49 46 38","GIF8"]]}],
 faq:[["What do the dots mean?","Non-printable bytes are drawn as dots."]],
 related:["file-info","file-type","exif-viewer","file-compare"]};

TOOL_DOCS["pdf-protect"]={
 lead:"Encrypt a PDF with a real open password using AES-256 (revision 6) or AES-128, applied locally by qpdf compiled to WebAssembly.",
 steps:["Choose a PDF.","Enter an Open password of at least 4 characters (12 or more is much safer), type it again to confirm, and add an Owner password only if you want one.","Pick AES-256 (recommended) or AES-128 for older readers.","Press Protect PDF, download the protected copy, and test that it asks for the password."],
 tips:["Use AES-256 unless an older reader needs AES-128.","Store the password separately from the file.","Worked example: locking a 6-page payslip with a 14-character passphrase gives an AES-256 copy that asks for that passphrase on open, while your original payslip stays unchanged and unprotected on disk."],
 traps:["qpdf WASM, about 1.3 MB, is fetched once from a CDN.","There is no recovery route for a forgotten password.","Symptom: 'This PDF is already password-protected.' Cause: the file already carries encryption, so a second password cannot be layered on. Fix: change its password instead, or unlock it first and protect the unlocked copy.","Symptom: the Protect button stays disabled with a password hint. Cause: the open password is under 4 characters, unconfirmed, or the two entries differ. Fix: follow the hint; the strength meter scores length and variety."],
 cheat:[{t:"Encryption options",c:["Option","Notes"],r:[["AES-256","Recommended"],["AES-128","For older readers"],["User password","Needed to open the file"],["Owner password","Optional, controls permissions"]]}],
 faq:[["Is the file uploaded?","No. Encryption is applied on this device by qpdf compiled to WebAssembly, and neither the file nor the password is sent anywhere. The engine itself, about 1.3 MB, downloads once from a CDN before first use."],
["Open password or owner password: which do I need?","The open password is needed to open the file at all, and is the one most people want. The optional owner password guards printing and copying permissions in readers that honour them; leave it blank to reuse the open password."],
["AES-256 or AES-128?","Choose AES-256, the recommended default, for anything you send today. AES-128 exists for older readers that cannot open AES-256 files; it is a compatibility fallback, not a speed or size choice worth making otherwise."],
["Does a password stop the recipient sharing the contents?","No. Anyone who knows the open password can read, copy and forward the contents. Protection controls who can open the copy, not what they do afterwards, so share the password by a separate channel from the file."],
["What if I forget the password later?","The protected copy cannot be opened and the password cannot be recovered by this tool or anyone else. Keep your unprotected original somewhere safe, or store the password in a password manager before you rely on the copy."]],
 related:["pdf-changepw","pdf-restrict","pdf-unlock","file-encrypt"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Smallpdf","vs-smallpdf"]]};

TOOL_DOCS["pdf-changepw"]={
 lead:"Replace a PDF password: enter the current open password, choose a new one, and get the same document back under AES-256 with the new password. Content, text and layout are preserved exactly.",
 steps:["Choose the encrypted PDF.","Type the Current password, using Show to check it.","Type the New open password (at least 4 characters, 12 or more is much safer), then type it again to confirm.","Optionally set a New owner password, or leave it blank to reuse the new open password.","Press Change password and download the copy, named with a new-password suffix."],
 tips:["Test the downloaded copy with the new password before deleting or overwriting anything.","Worked example: a fictional 8-page statement locked with an old password comes back as 8 pages under the new one, checked here by re-opening the copy, and the old password no longer opens it.","Leave the owner box blank unless printing and copying permissions need a separate guard password."],
 traps:["This cannot recover a forgotten password. Without the current open password there is nothing to change.","The original file keeps the old password. Only the downloaded copy uses the new one, so label them clearly.","Symptom: 'That current password didn't open this file - check caps lock and try again. Nothing was changed.' Cause: the current password is wrong. Fix: retype it slowly, watching caps lock and keyboard layout.","Symptom: the card says 'This PDF has no password to change'. Cause: the file already opens without a password. Fix: use Protect PDF to lock it with a fresh password instead."],
 cheat:[{t:"Password tools",c:["Task","Tool"],r:[["Add a password","pdf-protect"],["Change the password","pdf-changepw"],["Remove the password","pdf-unlock"],["Limit printing or copying","pdf-restrict"]]}],
 faq:[["What is the difference between open and owner passwords?","The open password is needed to open the file at all. The owner password guards printing and copying permissions. Leaving the owner box blank makes the new open password do both jobs."],
["How strong must the new password be?","At least 4 characters, and the strength meter under the box shows how it rates as you type. Twelve or more characters is much safer. The button stays off until both copies match exactly."],
["Why does the button stay switched off?","A hint beside it names the missing piece, such as 'Type the current password first' or 'The two passwords don't match yet'. Fill each box in order and watch the hint clear before running."],
["Is the new copy checked before I download it?","Yes. The copy is re-opened with the new password here and the page count is reported, so you know every page is inside. Still open the downloaded file yourself before sharing it."],
["Are the passwords sent anywhere?","No. The password engine downloads once, about 1.3 MB, then the re-encryption happens on this device. Neither password leaves the tab, and closing it discards the working copies."]],
 related:["pdf-protect","pdf-unlock","pdf-restrict","encrypt-text"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Sejda","vs-sejda"]]};

TOOL_DOCS["pdf-restrict"]={
 lead:"Set an owner password and permission flags for printing, copying, editing and annotating, without an open password. The file still opens for everyone.",
 steps:["Choose a PDF.","Set an owner password.","Choose printing, editing, copy and comment permissions.","Run and download."],
 tips:["Use Protect PDF if the content must be hidden.","Keep the owner password safe so you can change permissions later."],
 traps:["Permissions are advisory: other tools can ignore them. Only an open password locks content.","Printing can be allowed, low resolution only, or blocked."],
 cheat:[{t:"Permission options",c:["Setting","Choices"],r:[["Printing","Allow, low resolution only, Block"],["Editing","Allow, Block"],["Copy text / extract","Allow, Block"],["Comments / annotations","Allow, Block"]]}],
 faq:[["Can people still open the file?","Yes. There is no open password."]],
 related:["pdf-protect","pdf-changepw","pdf-unlock","pdf-sanitize"]};

TOOL_DOCS["file-encrypt"]={
 lead:"Lock any file with a password using AES-256-GCM and a PBKDF2-SHA-256 key of 210,000 rounds, on this device via Web Crypto. It downloads a .enc file.",
 steps:["Choose a file.","Enter a password.","Run and download the .enc file."],
 tips:["Use a long passphrase.","Keep the original until you confirm the .enc decrypts."],
 traps:["Forget the password and the file is gone.","Only Decrypt File with the same password can open the result."],
 cheat:[{t:"Format notes",c:["Item","Value"],r:[["Cipher","AES-256-GCM"],["KDF","PBKDF2, SHA-256, 210,000 rounds"],["Output","name.enc"]]}],
 faq:[["Is the password stored?","No. It is never stored or sent."]],
 related:["file-decrypt","encrypt-text","pdf-protect","zip-creator"]};

TOOL_DOCS["file-decrypt"]={
 lead:"Open a .enc file produced by Encrypt File with AES-256-GCM. The password is checked by the GCM authentication tag, so a wrong password fails cleanly.",
 steps:["Choose the .enc file.","Enter the password.","Run and download the decrypted file."],
 tips:["Use the exact password used to encrypt.","Check the restored file opens correctly."],
 traps:["Files not produced by Encrypt File will not decrypt.","A wrong password gives an error rather than garbage."],
 cheat:[{t:"Outcomes",c:["Case","Result"],r:[["Correct password","Original file restored"],["Wrong password","Authentication fails"],["Not a Stackpile .enc","Cannot decrypt"]]}],
 faq:[["Can it recover a lost password?","No."]],
 related:["file-encrypt","encrypt-text","pdf-unlock","pdf-changepw"]};

TOOL_DOCS["exif-viewer"]={
 lead:"Read a JPEG photo's embedded EXIF block locally, showing camera make and model, software, date taken, dimensions and GPS coordinates when present.",
 steps:["Choose a JPEG.","Read the EXIF fields.","Check for GPS data before sharing."],
 tips:["GPS coordinates can reveal where a photo was taken.","Re-save or export without metadata before sharing sensitive photos."],
 traps:["Only JPEG is supported.","Screenshots and most edited exports have no EXIF, and the tool says so."],
 cheat:[{t:"Common EXIF fields",c:["Field","Meaning"],r:[["Make / Model","Camera or phone"],["Software","Editing or firmware software"],["DateTimeOriginal","When the photo was taken"],["GPS","Latitude and longitude"]]}],
 faq:[["Does it edit EXIF?","No. It only reads."]],
 related:["file-type","file-info","hex-view","pdf-metadata"]};

TOOL_DOCS["classical-ciphers"]={
 lead:"Encode or decode text with Vigenere, Atbash or ROT47. These are puzzle and learning ciphers and do not resist real cryptanalysis.",
 steps:["Enter your text.","Pick the cipher.","For Vigenere enter a letters-only key and choose Encrypt or Decrypt.","Press Run."],
 tips:["Atbash and ROT47 are their own inverse, so running twice restores the text.","Use a longer Vigenere key for a less obvious pattern."],
 traps:["Not secure for real secrets. Use Encrypt Text (AES-GCM) instead.","Vigenere needs a key with letters, and other characters are stripped from it."],
 cheat:[{t:"Ciphers",c:["Cipher","How it works"],r:[["Vigenere","Letters shifted by a repeating keyword"],["Atbash","A swaps with Z, B with Y, and so on"],["ROT47","Printable ASCII ! to ~ rotated by 47"]]}],
 faq:[["Does Atbash change digits?","No. Atbash only maps letters, while ROT47 also rotates digits and symbols."]],
 related:["encrypt-text","random-string","sri-hash","bip39"]};

TOOL_DOCS["sri-hash"]={
 lead:"Generate Subresource Integrity hashes for script and style tags. Paste the file content and get the integrity value browsers check before running a CDN file.",
 steps:["Paste the exact file content.","Pick SHA-256, SHA-384 or SHA-512.","Press Run and copy the integrity attribute."],
 tips:["SHA-384 is the usual recommendation and the default.","Add crossorigin=\"anonymous\" to the tag when loading from a CDN."],
 traps:["Any byte difference, including line endings, changes the hash.","Hash the file as the CDN serves it, not an edited copy."],
 cheat:[{t:"Integrity value formats",c:["Algorithm","Prefix"],r:[["SHA-256","sha256-"],["SHA-384","sha384-"],["SHA-512","sha512-"]]},{t:"Tag example",c:["Attribute","Example"],r:[["integrity","sha384-BASE64HASH"],["crossorigin","anonymous"]]}],
 faq:[["Why SHA-384?","It is the common choice for SRI and is the tool's default."]],
 related:["file-compare","api-key-gen","htpasswd","file-info"]};

TOOL_DOCS["htpasswd"]={
 lead:"Create an Apache or nginx basic-auth entry using the {SHA} scheme, the Base64 of the raw SHA-1 digest of the password. The password is never sent anywhere.",
 steps:["Enter a username.","Enter a password.","Press Run and add the line to your .htpasswd file."],
 tips:["Reference the file with AuthUserFile on Apache or auth_basic_user_file on nginx.","Use bcrypt entries from your server's htpasswd tool for stronger protection."],
 traps:["{SHA} is unsalted SHA-1, fine for low-stakes internal pages but weak against offline cracking.","Both fields are required."],
 cheat:[{t:"Entry format",c:["Part","Example"],r:[["Line","user:{SHA}BASE64DIGEST"],["Apache","AuthUserFile /path/.htpasswd"],["nginx","auth_basic_user_file /path/.htpasswd;"]]}],
 faq:[["Is bcrypt supported?","No. Generate bcrypt entries with your server's own htpasswd tool."]],
 related:["wordpress-hash","random-string","sri-hash","encrypt-text"]};

TOOL_DOCS["ecdsa-gen"]={
 lead:"Generate a real ECDSA P-256 key pair in your browser with Web Crypto and export both keys as JWK, for learning and test systems.",
 steps:["Press Run.","Copy the public and private JWK.","Keep the private key secret."],
 tips:["Use for development and testing only.","Pair with JWT or signing experiments."],
 traps:["The private key is shown on screen. Do not paste it into shared places.","Only P-256 is offered."],
 cheat:[{t:"JWK fields",c:["Field","Meaning"],r:[["kty","Key type, EC"],["crv","Curve, P-256"],["x, y","Public coordinates"],["d","Private value, secret"]]}],
 faq:[["Need an RSA key instead?","Use RSA Key Pair Generator."]],
 related:["rsa-gen","jwt-gen","ssh-inspector","encrypt-text"]};

TOOL_DOCS["ssh-inspector"]={
 lead:"Inspect an OpenSSH public key line: type, decoded length, comment and format checks. The key never leaves this tab.",
 steps:["Paste the full public key line.","Press Run.","Read the type, comment and size."],
 tips:["Check the comment to know whose key it is.","Use only public keys. Never paste a private key."],
 traps:["Key size is approximate and derived from the decoded length.","The line needs at least a type and a Base64 key."],
 cheat:[{t:"Public key line format",c:["Field","Example"],r:[["Type","ssh-ed25519, ssh-rsa"],["Key","Base64 blob"],["Comment","user@host (optional)"]]}],
 faq:[["Which file holds the line?","Usually a file ending in .pub."]],
 related:["rsa-gen","ecdsa-gen","encrypt-text","random-string"]};

TOOL_DOCS["batch-renamer"]={
 lead:"Plan a batch rename before touching any file. The first line is the pattern, and each following line is a current filename. Nothing on disk is changed.",
 steps:["Type pattern: name-{n}.ext on the first line.","List one filename per line below it.","Press Run to see old and new names."],
 tips:["Apply the plan with your file manager or a mv script.","Use Batch Rename (Real Files to ZIP) to apply it automatically."],
 traps:["{n} is a three-digit counter starting at 001.","It is a plan only, so review it before using it."],
 cheat:[{t:"Example",c:["Pattern","Result"],r:[["img-{n}.jpg","img-001.jpg, img-002.jpg"],["trip-{n}.png","trip-001.png"]]}],
 faq:[["Can I rename real files here?","Use Batch Rename (Real Files to ZIP), which returns renamed copies."]],
 related:["batch-rename-zip","folder-analyzer","zip-creator","dup-finder"]};

TOOL_DOCS["pdf-editor"]={
 lead:"Page-level edits in one pass: stamp overlay text on chosen pages and optionally delete pages, then download the edited PDF. It does not retype existing text.",
 steps:["Choose a PDF.","Enter overlay text, the pages (all, 1 or 1-3), the position and the font size, which starts at 11 pt.","Optionally list pages to delete, such as 2,4-5.","Press Edit PDF and download the edited copy."],
 tips:["Use Diagonal for a draft mark and Top or Bottom for notes; diagonal text is drawn at least 28 pt so it stays readable.","Give it overlay text, pages to delete, or both; either half works on its own.","Worked example: overlaying DRAFT diagonally on all pages of a 9-page draft while deleting pages 2 and 9 returns a 7-page copy, and the overlay page numbers count after those deletions."],
 traps:["Existing text is stored as positioned glyphs, so it cannot be edited in place here.","Overlay page numbers are counted after deletions, which surprises people who planned both against the original numbering.","Symptom: 'Give the editor something to do: overlay text, pages to delete, or both.' Cause: both boxes were left empty. Fix: type an overlay, list pages to delete, or fill in both before running.","Symptom: 'That would delete every page - keep at least one.' Cause: the delete list covers the whole document. Fix: shorten the list; to discard a file entirely, just do not share it."],
 cheat:[{t:"Settings",c:["Setting","Choices"],r:[["Pages","all, 1, 1-3"],["Position","Top centre, Bottom centre, Diagonal"],["Font size","6 to 72 pt"],["Delete pages","for example 2,4-5"]]}],
 faq:[["Where can I change existing wording?","Replace Text in PDF covers simple find-and-replace of a word, name or number. For click-and-place edits, highlights, signatures and stamps in one workspace, PDF Studio is the fuller editor; this tool is the quick overlay pass."],
["Why is my diagonal text bigger than the size I set?","Diagonal marks are drawn at a minimum of 28 pt, rotated 35 degrees at 30 percent opacity, so a draft stamp stays legible. Set 28 pt or more if you want exact control; smaller values are raised to 28."],
["Can I add a header to only the first page?","Yes. Put the text in Overlay text, set Overlay on pages to 1, and choose Top centre. For running headers with page numbers, dates and file names on every page, PDF Header and Footer is built for that."],
["Does the overlay cover or replace the text under it?","It is drawn over the page, centred at the top, bottom or diagonally, and the original text remains selectable underneath. For a label with a border, such as APPROVED, use Add a Stamp to a PDF instead."],
["What order do deletion and overlay happen in?","Deletions first, then the overlay is placed using the new page numbering. The result card spells out both, for example the overlay pages, the deleted pages, and the page count before and after."]],
 related:["pdf-replace-text","pdf-studio","pdf-annotator","pdf-delete","pdf-watermark"],compare:[["Stackpile vs Soda PDF","vs-sodapdf"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["pdf-studio"]={
 lead:"An all-in-one local PDF workspace: organise pages, edit and annotate, fill forms, add signatures and stamps, and securely redact, with session recovery.",
 steps:["Add PDFs or images, add a blank page, or try the demo PDF with its sample form fields.","Organise in step 1: reorder, rotate, duplicate, delete or extract selected pages, and set an optional watermark.","Edit and annotate in step 2, fill any detected form fields, then use Secure Redact in step 3 if needed.","Press Download finished PDF, or Export Securely Redacted PDF from the redaction tab."],
 tips:["Resume session restores your last work from this device's browser storage if the tab closed unexpectedly.","Secure Redact rebuilds only redacted pages as images, so untouched pages stay crisp and selectable.","Worked example: combine a 4-page report with 2 scanned images, delete 1 page and duplicate the summary, and the workspace holds 6 pages ready to annotate before one download."],
 traps:["Secure Redact turns affected pages into images with no selectable text, by design.","A discarded session cannot be restored, and Remove all pages clears the saved draft too.","Symptom: 'No text matching' your search 'was found in the PDF text layer.' Cause: Find and Mark searches stored text, and scanned pages have none. Fix: drag redaction boxes over the words manually on that page.","Symptom: the Download finished PDF button is greyed out with 'Add at least one page first'. Cause: the workspace is empty, or every page was removed. Fix: add a PDF or image, a blank page, or the demo."],
 cheat:[{t:"Studio stages",c:["Stage","What it does"],r:[["1. Organize Pages","Combine, reorder, rotate, duplicate, extract"],["2. Edit and Annotate","Text, highlights, form fill, signatures, stamps"],["3. Secure Redact","Burn redactions into selected pages"]]}],
 faq:[["Is anything uploaded while I work in the studio?","No. Pages, annotations and redactions are processed on this device, and the autosaved draft lives in your browser's local storage for crash recovery. Discard the session or remove all pages to clear that saved draft."],
["Studio or the single-purpose tools: which should I use?","Use the studio when a job needs several steps, such as merging, reordering, signing and redacting one document. Single tools like Merge PDF or Watermark PDF are faster for one job and expose finer settings."],
["Can I combine PDFs and images together?","Yes. Add PDFs and images in any mix, insert blank A4 pages, then drag pages into order. Selected pages can also be extracted to a new PDF without disturbing the main workspace."],
["What happens to form fields in the studio?","Detected AcroForm fields are listed for filling in both the organise and edit stages. Values you change are written into the exported PDF, so check them before downloading the finished file."],
["How is studio redaction different from Secure PDF Redaction?","Here you drag boxes anywhere, or search and auto-mark a term across pages, and only pages with boxes are rasterised at double size on export. The standalone tool rebuilds every page, losing all selectable text."]],
 related:["pdf-editor","pdf-secure-redact","pdf-merge","pdf-annotator","pdf-reorder"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Smallpdf","vs-smallpdf"],["Stackpile vs Sejda","vs-sejda"]]};

TOOL_DOCS["pdf-annotator"]={
 lead:"Add a highlight band, an outline box or a margin note to one page. Click the page preview to place it, or give the position in points from the bottom left; the result is saved as a new file.",
 steps:["Choose a PDF and the annotation type: Highlight band, Outline box or Margin note.","Click the page preview where the mark should go, then fine-tune page, X, Y, width and height if needed. Defaults are page 1, X 48, Y 700, width 300, height 16.","For a note, enter the text, then press Add annotation and download the annotated copy."],
 tips:["A4 is 595 by 842 points with the origin at the bottom left, so a larger Y sits higher on the page.","Use PDF Studio for click-and-place annotation with many marks, colours and freehand drawing in one session.","Worked example: a highlight at X 48, Y 700, width 300 and height 16 covers a 300-point line near the top of an A4 page, starting 48 points, about 17 mm, from the left edge."],
 traps:["The marks are drawn on the page, not editable annotation objects, so Remove PDF Annotations cannot take them off.","One mark per run; run the tool again on the result to add another.","Symptom: 'That box falls off page 1' gives the page size and where the box would end. Cause: X plus width or Y plus height runs past the edge. Fix: click the preview to place it inside, or shrink the box.","Symptom: 'Position and size must be numbers, with width and height at least 4 pt.' Cause: a box was emptied or set too small. Fix: enter plain numbers, or click the page preview and let it fill them in."],
 cheat:[{t:"Annotation types",c:["Type","Look"],r:[["Highlight band","Translucent yellow rectangle"],["Outline box","Red rectangle border"],["Margin note","Pale yellow label with your text"]]},M4_SZ],
 faq:[["What are the default position and size?","Page 1, X 48 and Y 700 points from the bottom left, width 300 and height 16 points. That lands a highlight near the top of an A4 page; clicking the preview moves it and updates the numbers."],
["Can the recipient remove my highlight?","No. The band, box or note is drawn into the page content, so it shows in every reader and cannot be deleted like a reader comment. Keep the original if you need a clean copy later."],
["How do I annotate several places?","Run the tool once per mark, each time on the previous result, or switch to PDF Studio, where highlights, underlines, shapes, freehand marks and text can be placed across pages before one download."],
["Why did my note get wider than the width I set?","A margin note box grows to fit its text at 11 pt plus padding, so the words are never clipped. If it then runs off the page, the tool refuses and asks you to click further left or shorten the note."],
["Highlight here or in a PDF reader: what differs?","Reader highlights are annotation objects that can be listed, edited and removed. These marks are permanent page ink, better for sharing a marked copy that must look identical everywhere it is opened."]],
 related:["pdf-studio","pdf-editor","pdf-stamp","pdf-remove-annotations"],compare:[["Stackpile vs Soda PDF","vs-sodapdf"],["Stackpile vs Sejda","vs-sejda"]]};

TOOL_DOCS["pdf-secure-redact"]={
 lead:"Real redaction: pages are rasterised at 200 DPI, black boxes are burned into the pixels over the text you name, and the PDF is rebuilt as image-only so the text is gone.",
 steps:["Choose a PDF.","Enter the exact text to permanently redact, such as an account number or a name.","Press Redact permanently, then open the copy and try to select or search the redacted words."],
 tips:["Test the copy by searching for the term and by copying a paragraph; both should find nothing.","Keep the original in a safe place, because the redacted copy cannot be undone or edited as text.","Worked example: redacting a name that appears 4 times in a 6-page letter rebuilds all 6 pages as 200 DPI pictures, burns 4 boxes, and reports the size change from original to copy."],
 traps:["The whole text layer is lost, so nothing in the copy stays selectable or searchable, even on pages with no redactions.","Quality is 200 DPI and the file usually gets bigger, because every page becomes a JPEG picture.","Symptom: 'was not found in the text layer - nothing was redacted and the pages were NOT rebuilt.' Cause: spelling mismatch, or a scanned PDF with no text layer. Fix: check the exact wording, or drag boxes in PDF Studio instead.","Symptom: 'Checked the file bytes: the text still appears somewhere in the copy - do not share it.' Cause: the term survived somewhere, perhaps in metadata. Fix: do not send that copy; clear metadata and redact again."],
 cheat:[{t:"Redaction compared",c:["Tool","Result"],r:[["pdf-redact","Visual box, text remains"],["pdf-secure-redact","Text removed, pages become images"],["pdf-studio","Drag boxes; only redacted pages rebuilt"]]}],
 faq:[["How do I know the text is really gone?","The tool checks the finished file's bytes for your term and reports the verdict on the result card. You can confirm yourself: searching or selecting text in the copy finds nothing, because every page is now a picture."],
["Why does the whole document lose selectable text?","Rebuilding every page as an image is what guarantees the named words cannot be copied out from under a box. PDF Studio's redaction is gentler: only pages with boxes are rebuilt, and untouched pages stay crisp vector."],
["Can I redact several different terms?","One term per run here. Run the tool again on the result for a second name or number, accepting another rebuild, or use PDF Studio to search and auto-mark several terms before a single export."],
["Can I OCR the redacted copy to get text back?","Only on a non-sensitive copy, and never as a way to recover what was removed. OCR would also make any missed mention searchable again, so check every page visually before the copy leaves your hands."],
["What about metadata, attachments and hidden layers?","This tool rebuilds pages as pictures, so page text is gone, but document metadata is a separate concern. Run Clear ALL metadata or Sanitize PDF on the copy when author names or attachments also need to go."]],
 related:["pdf-redact","pdf-rasterize","pdf-studio","aadhaar-pan","pdf-metadata"],compare:[["Stackpile vs Sejda","vs-sejda"],["Stackpile vs Smallpdf","vs-smallpdf"]]};

TOOL_DOCS["pdf-pptx"]={
 lead:"Convert a PDF to a PowerPoint file with one text slide per page, built locally as a real .pptx. Slides carry text as title plus bullets only.",
 steps:["Choose a PDF with a real text layer.","Press Run; there are no settings, because each page becomes one slide.","Download the .pptx and rework the design, images and charts in PowerPoint."],
 tips:["Best for pulling the outline of a text-heavy PDF into slides you will redesign anyway.","The first line of each page becomes the slide title, so pages with clear headings convert cleanest.","Worked example: a 12-page briefing becomes 12 slides; a dense page with 18 lines keeps its title plus 12 bullets, and the result card warns that the extra lines were left off."],
 traps:["Layout, images, tables and positioning are not faithful; only text crosses over.","Scanned PDFs yield no text, so they are flagged for OCR instead of becoming empty slides.","Symptom: 'This looks like a scanned PDF - no readable text inside.' Cause: the pages are pictures of text, under 10 characters in total. Fix: run OCR first, then convert the searchable copy to slides.","Symptom: a slide ends mid-list with lines missing. Cause: bullets are capped at 12 per slide, each trimmed to 220 characters, and titles to 90. Fix: split dense pages in the PDF, or paste the overflow from Extract PDF Text."],
 cheat:[{t:"Conversions out of PDF",c:["Target","Tool"],r:[["PowerPoint","pdf-pptx"],["Word","pdf-to-docx"],["RTF","pdf-rtf"],["Plain text","pdf-text"]]}],
 faq:[["Do images and charts carry over to the slides?","No. Slides carry the page text as a title plus up to 12 bullets, and nothing else. Extract Images from PDF can pull the embedded pictures out separately so you can place them on the new slides yourself."],
["How is each slide built from a page?","Lines are rebuilt from the text layer in reading order. The first line, trimmed to 90 characters, becomes the title; the next 12 lines become bullets, each trimmed to 220 characters. A page with no further text says so."],
["What if some pages are scanned and others are text?","The conversion proceeds and the result card names the pages with under 10 characters of text, so you know which slides are hollow. OCR those pages first if their content matters to the deck."],
["Can I convert a slide deck PDF back to editable slides?","Only the words. A PDF exported from PowerPoint converts to one text slide per page without backgrounds, shapes or placement. It is an outline recovery tool, not a round-trip editor for the original design."],
["Which tool turns slides back into a PDF?","PowerPoint to PDF converts a .pptx into a text-based PDF, one page per slide, with the same honest limits. For exact appearance, export the PDF from PowerPoint itself."]],
 related:["pptx-pdf","pdf-to-docx","pdf-text","pdf-markdown","ocr-search-pdf"],compare:[["Stackpile vs PDF2Go","vs-pdf2go"],["Stackpile vs CloudConvert","vs-cloudconvert"]]};

TOOL_DOCS["pptx-text"]={
 lead:"Extract every slide's text from a .pptx locally, in slide order with speaker notes included. Download the text or a text-only PDF.",
 steps:["Choose a .pptx file.","Run the tool.","Copy or download the text, or the text-only PDF."],
 tips:["Good for proofreading or summarising decks.","Speaker notes are included."],
 traps:["Layout, images and charts are not preserved.","Only .pptx is supported, not .ppt."],
 cheat:[{t:"Related office tools",c:["File","Tool"],r:[[".pptx to PDF","pptx-pdf"],[".docx text","docx-text"],[".xlsx to CSV","xlsx-csv"]]}],
 faq:[["Why does it work without PowerPoint?","A .pptx is a zip of XML, so the text can be read directly."]],
 related:["pptx-pdf","docx-text","xlsx-csv","pdf-pptx"]};

TOOL_DOCS["scan-pdf"]={
 lead:"Scan paper pages into a PDF with your camera, your phone camera app, or photos you already have. Page edges are detected on this device, corners are draggable, and each page can be straightened and cleaned up before export. Photos never leave the device.",
 steps:["Open the camera, use the phone camera button, or add photos of the pages.","Check the detected corners on each page and drag any handle that misses the page edge.","Pick a look per page (Clean grey is the default) and fine-tune brightness and contrast if needed.","Reorder pages in the queue, choose A4, Letter or fit-to-scan, then build the PDF or download JPGs."],
 tips:["Lay the page on a darker surface in even light so the edges are easy to find.","Clean grey suits text; Colour suits stamps, photos and highlighted pages.","Choose Searchable before building if you will run OCR next, so the result card carries the file across."],
 traps:["The camera runs only while the tool is open and needs your permission; adding photos works without it.","White pages on white desks can fool edge detection. The tool flags low confidence, but always check corners.","Black and white can hurt OCR accuracy on faint print. Clean grey is safer before OCR.","The PDF is image-only until you run OCR on it."],
 cheat:[{t:"After scanning",c:["Need","Tool"],r:[["Selectable text","ocr-search-pdf"],["Smaller file","pdf-compress"],["Password","pdf-protect"],["Clean shadows more","pdf-scanclean"]]}],
 faq:[["Does it use a rear camera?","On phones it asks for the rear camera where the browser offers it. The phone-camera button always uses your normal camera app at full quality."],["Are my photos uploaded?","No. Detection, straightening, filters and PDF building all run in this tab, and nothing is stored after you leave."]],
 related:["ocr-search-pdf","pdf-scanclean","jpg-pdf","pdf-compress","pdf-protect"]};

TOOL_DOCS["pdf-sig-check"]={
 lead:"Check whether a PDF carries a real digital signature and whether anything was appended after it was signed, which catches a contract edited after signing.",
 steps:["Choose a PDF.","Run the tool.","Read whether a signature is present and if data follows it."],
 tips:["Use it as a quick screen before opening a signature validator.","Treat unexpected data after a signature as a warning."],
 traps:["It is a structural check, not cryptographic verification.","It cannot prove who signed or that the certificate is trusted."],
 cheat:[{t:"What the check can say",c:["Finding","Meaning"],r:[["Signature present","The file has a signature dictionary"],["Data after signature","Something changed or was appended later"],["No signature","The file is unsigned"]]}],
 faq:[["Can it validate the certificate?","No. Use a full PDF reader for that."]],
 related:["pdf-sign","pdfa-check","pdf-inspect","pdf-sanitize"]};

TOOL_DOCS["bip39"]={
 lead:"Generate a BIP39 seed phrase of 12 or 24 words from your browser's secure random source, or validate a phrase. It uses the official 2,048-word English list.",
 steps:["Pick 12 or 24 words and leave the input empty, then Run to generate.","To validate, paste a phrase and Run."],
 tips:["Use only on a device you trust and generate offline when possible.","For real money use a hardware wallet."],
 traps:["A generated phrase is a wallet seed: anyone who sees it controls the funds.","Never type a real wallet's phrase into any website."],
 cheat:[{t:"Phrase lengths",c:["Words","Entropy","Checksum bits"],r:[["12","128 bits","4"],["24","256 bits","8"]]}],
 faq:[["Why does a word fail?","The list uses US spellings, and only the 2,048 listed words are valid."]],
 related:["random-string","pin-gen","encrypt-text","rsa-gen"]};

TOOL_DOCS["pdf-split-bookmark"]={
 lead:"Split a PDF at its top-level bookmarks, producing one PDF per chapter or section, delivered as a ZIP. The document stays on your device.",
 steps:["Choose a PDF with bookmarks.","Run the tool.","Download the ZIP of sections."],
 tips:["Use PDF Bookmarks to check or write the outline first.","File names come from the bookmark titles."],
 traps:["If the PDF has no bookmarks, the tool says so and points you at split-by-text.","Only top-level bookmarks define the splits."],
 cheat:[{t:"Splitting by structure",c:["Source","Tool"],r:[["Bookmarks","pdf-split-bookmark"],["Search term","pdf-split-text"],["Page count","pdf-chunks"],["Target size","pdf-split-size"]]}],
 faq:[["How do I add bookmarks?","Use PDF Bookmarks (View and Edit)."]],
 related:["pdf-bookmarks","pdf-split-text","pdf-split","pdf-to-zip"]};

TOOL_DOCS["pdfa-check"]={
 lead:"A structural readiness check for PDF/A archiving: version, XMP metadata, encryption, JavaScript, embedded files and a font-embedding heuristic, plus a prep copy with XMP identification added.",
 steps:["Choose a PDF.","Run the tool.","Review each finding and download the prep copy if useful."],
 tips:["Fix flagged items such as encryption or JavaScript before archiving.","Use PDF Font Inspector to see fonts per page."],
 traps:["It is not a certified PDF/A conversion. That needs a Ghostscript-class engine.","The font check is a heuristic."],
 cheat:[{t:"Things PDF/A avoids",c:["Item","Why"],r:[["Encryption","Archives must stay readable"],["JavaScript","Not self-contained"],["Embedded files","Restricted in most levels"],["Non-embedded fonts","Display can vary"]]}],
 faq:[["Does it make a PDF/A file?","No. It only checks readiness and adds identification metadata."]],
 related:["pdf-font-inspector","pdf-sanitize","pdf-inspect","pdf-metadata"]};

TOOL_DOCS["pdf-json"]={
 lead:"Export a PDF as structured JSON with file info, metadata and the text of every page, for pipelines, search indexing and LLM prep. It is built from the text layer via PDF.js.",
 steps:["Choose a PDF.","Run the tool.","Download from-pdf.json."],
 tips:["Pair with PDF Word Count to size the content.","Run OCR first for scanned PDFs."],
 traps:["Scanned-image PDFs give empty page text.","Only text is exported, not images."],
 cheat:[{t:"Structured exports",c:["Format","Tool"],r:[["JSON","pdf-json"],["XML","pdf-to-xml"],["CSV tables","pdf-tables"],["Markdown","pdf-markdown"]]}],
 faq:[["Is it local?","Yes, PDF.js reads the file in your browser."]],
 related:["pdf-to-xml","pdf-text","pdf-tables","pdf-markdown","pdf-wordcount"]};

TOOL_DOCS["pdf-split-size"]={
 lead:"Split a PDF into sequential parts that each stay under a target size in MB, for email limits and upload caps. Pages are packed in order until the next page would break the target.",
 steps:["Choose a PDF.","Enter Target size per part (MB). The box starts at 5, and decimals are allowed.","Run, then download size-part-1.pdf, size-part-2.pdf and so on from the Download bar."],
 tips:["Aim a little under the real limit, since mail systems and portals sometimes count size differently.","Worked example: with a 5 MB target, a fictional 30-page file might pack pages 1-12 into part 1, pages 13-24 into part 2 and pages 25-30 into part 3, each part reported with its pages and size.","Try Compress PDF first when the file is only slightly over, because one smaller file beats several parts."],
 traps:["Parts follow page order and never reorder pages to pack tighter, so a run of heavy pages can make uneven part sizes.","Each part is a separate download here, not one ZIP, so save every part before closing the tab.","Symptom: 'Enter a target size in MB (e.g. 5).' Cause: the box is empty, zero, negative or not a number. Fix: type a positive number such as 5 or 2.5 and run again.","Symptom: a part is still over the target and the result flags its page. Cause: that single page alone exceeds the target, so it ships on its own. Fix: compress that page or raise the target."],
 cheat:[{t:"Choosing a target",c:["Situation","Sensible target"],r:[["Portal cap you know exactly","A little under that cap"],["Email to an unknown system","5 MB parts are a safe habit"],["One page alone is huge","Compress first, then split"],["Fixed pages per part instead","Use Split PDF fixed-size parts"]]}],
 faq:[["How is the target measured?","The number is read as megabytes of 1024 x 1024 bytes, and each trial part is actually built and measured before a page is accepted. The result lists every part with its page range and size in MB."],
["Why are the parts uneven in size?","Packing stops as soon as adding the next page would pass the target, and pages vary a lot in weight. A part ending at 3 MB beside one at 4.9 MB is normal, not a fault."],
["Split by size, by pages or by bookmarks: which one?","Use this tool when a megabyte cap decides. Split PDF counts pages per part, Split by Bookmarks cuts at chapter headings, and Split by Text Search keeps pages containing a word you choose."],
["What if the whole PDF already fits?","You get one part holding every page, still named size-part-1.pdf. Nothing is shrunk, because splitting only copies pages into new files. Compress PDF is the route when the single file itself must get smaller."],
["Does splitting change quality or text?","No. Pages are copied untouched into each part, so text stays selectable and images keep their resolution. That is also why a part holding one huge scanned page can stay large."]],
 related:["pdf-compress","pdf-chunks","pdf-split","pdf-size-analyzer"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Smallpdf","vs-smallpdf"]]};

TOOL_DOCS["pdf-form-creator"]={
 lead:"Design a real fillable PDF form from a field list. Text boxes, multiline areas, dropdowns and checkboxes are laid out on A4 pages as true AcroForm fields.",
 steps:["List fields, one per line, as Label | type.","For dropdowns add a comma-separated option list.","Press Run and download the PDF."],
 tips:["Open the result in any PDF reader to test filling it.","Use PDF Form Fill to list or pre-fill fields."],
 traps:["Each line needs a label and a valid type.","Layout is automatic."],
 cheat:[{t:"Field syntax",c:["Line","Creates"],r:[["Full name | text","Single-line text box"],["Notes | multiline","Multi-line area"],["Country | dropdown | India, Other","Dropdown with options"],["Subscribe | checkbox","Checkbox"]]}],
 faq:[["Can I fill it here?","Yes, with Fill PDF Form."]],
 related:["pdf-formfill","pdf-flatten","pdf-editor","pdf-studio"]};

TOOL_DOCS["file-splitter"]={
 lead:"Split one file into numbered parts of a chosen size, packed into a single ZIP with a manifest that carries the original size and SHA-256. Join them back with File Joiner.",
 steps:["Choose a file.","Set the part size in MB.","Run and download the ZIP of parts."],
 tips:["Keep the manifest with the parts.","Verify the joined file's hash against the manifest."],
 traps:["Parts are raw slices and do not open on their own.","You need every part to rebuild the file."],
 cheat:[{t:"Splitter family",c:["Task","Tool"],r:[["Split a file","file-splitter"],["Rejoin parts","file-joiner"],["Split text","text-splitter"],["Split a PDF","pdf-split-size"]]}],
 faq:[["How do I join?","Use File Joiner and select all the part files."]],
 related:["file-joiner","text-splitter","zip-creator","file-compare"]};

TOOL_DOCS["file-joiner"]={
 lead:"Reassemble the numbered parts made by File Splitter. Select all the part files in any order, since they are sorted by name, and get the original file back byte for byte.",
 steps:["Select all .part files.","Optionally set the output filename.","Run and download the joined file."],
 tips:["Leave the filename blank to use the original name.","Compare the hash with the manifest from File Splitter."],
 traps:["A missing part gives an incomplete file.","Parts must come from File Splitter."],
 cheat:[{t:"Checking the result",c:["Check","How"],r:[["Integrity","SHA-256 in File Info"],["Match two copies","File Compare"]]}],
 faq:[["Does order matter when selecting?","No. Parts are sorted by name."]],
 related:["file-splitter","file-info","file-compare","zip-extract"]};

TOOL_DOCS["pdf-sanitize"]={
 lead:"Rebuild a PDF clean before sharing: strip all metadata, the form-field catalogue, embedded attachments, document-level JavaScript and open actions, and every page annotation.",
 steps:["Choose a PDF.","Run the tool.","Download sanitized.pdf and verify with PDF Info."],
 tips:["Use it as the last step before sending externally.","Page content is copied untouched."],
 traps:["Annotations such as comments and links are deleted.","Form fields are no longer fillable."],
 cheat:[{t:"Removed by Sanitize",c:["Item","Removed"],r:[["Metadata","Yes"],["Form-field catalogue","Yes"],["Attachments","Yes"],["JavaScript and open actions","Yes"],["Annotations","Yes"],["Page content","No"]]}],
 faq:[["Is it the same as clearing metadata?","No. Sanitize does more."]],
 related:["pdf-metadata","pdf-remove-annotations","pdf-attachments","pdf-info","pdf-flatten"]};

TOOL_DOCS["pdf-remove-annotations"]={
 lead:"Delete every annotation from a PDF, including comments, sticky notes, highlights and link annotations, while the pages stay exactly as they were.",
 steps:["Choose a PDF.","Run the tool.","Download the cleaned PDF."],
 tips:["Run before sharing a reviewed draft.","The result tells you how many annotations were removed."],
 traps:["Links stop working because link annotations are removed.","Marks drawn directly on the page are not annotations and stay."],
 cheat:[{t:"Annotation types removed",c:["Type","Removed"],r:[["Comments / sticky notes","Yes"],["Highlights","Yes"],["Links","Yes"],["Text drawn onto the page","No"]]}],
 faq:[["Need more cleaning?","Use Sanitize PDF."]],
 related:["pdf-sanitize","pdf-flatten","pdf-annotator","pdf-metadata"]};

TOOL_DOCS["pdf-insert-pages"]={
 lead:"Insert a blank page, or every page of a second PDF, at any position in a PDF. Use it for cover sheets, annexes and separator pages.",
 steps:["Pick the main PDF first, and optionally a second PDF whose pages will be inserted, in the same picker.","Enter the page to insert after: 0 means before page 1, and blank means at the end.","Press Insert pages and download the combined copy, checking the join point."],
 tips:["Pick only one file to insert a blank page, sized to match the neighbouring page.","Order in the picker matters: the first file is the main document, the second is the insert.","Worked example: inserting a 3-page annex after page 4 of a 10-page report gives 13 pages, with the annex as new pages 5, 6 and 7 and the old page 5 following as page 8."],
 traps:["The position must be between 0 and the page count; there is no inserting into the middle of a page.","With two files, the first is the main document, so picking the annex first inverts the whole result.","Symptom: 'Enter a page number between 0 and 10 - the new page(s) go after it.' Cause: the position is beyond the end, negative or not a number. Fix: use 0 for the front, a page within the count, or blank for the end.","Symptom: the annex became the document and the report sits inside it. Cause: the files were picked in reverse order. Fix: pick the main PDF first and the pages to insert second, then run again."],
 cheat:[{t:"Position values",c:["Value","Insert where"],r:[["0","Before page 1"],["3","After page 3"],["blank","At the end"]]}],
 faq:[["Can I add a whole document in the middle?","Yes. Pick it as the second file and set the position to the page it should follow; all of its pages are inserted in order. The result card names both files and the new total page count."],
["How big is the blank page it inserts?","It matches the size of the neighbouring page, so a blank separator in an A4 report is A4 and in a Letter file is Letter. Pick one file only, and set the position where the blank should land."],
["Insert Pages or Merge PDF: which do I need?","Merge appends whole files end to end and suits combining several documents in a queue. Insert Pages is for one document going inside another at a chosen page, or for a single blank separator."],
["Can I insert selected pages of the second PDF?","Not directly; every page of the second file is inserted. Trim it first with Split PDF in Extract a page range mode or Delete PDF Pages, then insert the trimmed copy."],
["Does inserting change the original pages?","No. Original pages from both files are copied untouched into the new document, so text stays selectable and quality is unchanged. Only the page sequence and total count differ from the inputs."]],
 related:["pdf-merge","pdf-altmerge","pdf-reorder","pdf-toc","pdf-split"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Sejda","vs-sejda"]]};

TOOL_DOCS["pdf-add-image"]={
 lead:"Place a PNG or JPG image, such as a logo, stamp graphic or signature scan, onto a PDF. Click where it should sit, pick its width, and put it on the first, last, chosen or every page.",
 steps:["Pick the Main PDF and the Image to place together in the same picker.","Set Place on: Last page, First page, Chosen page (tap a page above) or Every page.","Set Image width: Small 90 pt, Medium 180 pt or Large 300 pt. Medium is the default.","Click the spot where the image should sit, then press Add image to PDF and download the with-image copy."],
 tips:["A transparent PNG logo sits cleanly over page backgrounds where a JPG would show a white box.","Worked example: Medium width places the image 180 pt wide, about 64 mm, with height scaled in proportion, so a wide logo stays wide. On Every page, that same size repeats on each page.","Without a click, the image falls back to the bottom right corner, 36 pt in from the edges."],
 traps:["Only PNG and JPG images are placed. WebP, GIF and SVG must be converted first.","The width is capped by the page, leaving at least 6 pt at each edge, so Large can come out smaller on narrow pages.","Symptom: 'Choose the Image to place too (PNG or JPG) - pick both files in the picker.' Cause: only the PDF was selected. Fix: select the PDF and the image together in one picker visit.","Symptom: 'Couldn't read logo.webp as a PNG or JPG image. Convert it to PNG or JPG first, then try again.' Cause: the image format is not PNG or JPG. Fix: convert it, keeping transparency by choosing PNG."],
 cheat:[{t:"Width choices",c:["Choice","Width","Suits"],r:[["Small","90 pt, about 32 mm","Small marks and initials"],["Medium","180 pt, about 64 mm","Logos and signature scans"],["Large","300 pt, about 106 mm","Big stamps and cover art"]]}],
 faq:[["Which page does the image land on?","Your Place on choice decides: first page, last page, every page, or a chosen page you tap in the preview. The result card names where it went, so a wrong choice is easy to spot."],
["Why did my image come out smaller than Large?","Width is limited twice: by the image's own pixel width doubled, and by the page width minus margins. A small source image or a narrow page therefore caps the placed size below 300 pt."],
["Can I add a signature image instead of typed text?","Yes, this is the route for a scanned handwritten signature. Place the PNG on the signing page at Medium width. Sign PDF is the typed-name option, with an optional date line."],
["Add image, watermark or stamp: which one?","Use this tool for one placed picture. Watermark PDF repeats text or an image faintly across pages, and Add a Stamp puts a bold label such as APPROVED or PAID on the page."],
["Does the rest of the PDF change?","No. The image is drawn over the chosen pages and everything else is untouched, so text stays selectable. The result shows the size before and after, and your original file is unchanged."]],
 related:["pdf-watermark","pdf-stamp","pdf-sign","jpg-pdf"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs PDF2Go","vs-pdf2go"]]};

TOOL_DOCS["pdf-grayscale"]={
 lead:"Turn a colour PDF into a true grayscale one for cheaper printing and no colour surprises. Each page is rendered at double size, converted to grey, and rebuilt as grayscale.pdf.",
 steps:["Choose a PDF.","Press the run button and wait while every page is rendered and rebuilt.","Download grayscale.pdf and compare it with the original before printing."],
 tips:["Check charts and highlighted text in the copy, because two bright colours can land on nearly the same grey.","Worked example: a fictional A4 colour page, 595 x 842 pt, is rendered at about 1190 x 1684 pixels, converted pixel by pixel to grey, then placed back at the original page size.","Keep the colour original as your master. Grey cannot be turned back into colour from the copy."],
 traps:["Text becomes part of the page image, so it is no longer selectable or searchable in the grayscale copy.","Links, form fields and annotations do not survive a rebuild from page pictures.","Symptom: you cannot select or search words in grayscale.pdf. Cause: pages were rebuilt as high-resolution images, as the result states. Fix: keep the original for searching, or run OCR on the grey copy.","Symptom: a colour chart is unreadable, with bars merging into one shade. Cause: different colours can share the same grey value. Fix: print that page from the colour original, or label the series in text first."],
 cheat:[{t:"Related page effects",c:["Effect","Tool"],r:[["Grayscale","pdf-grayscale"],["Invert colours","pdf-invert"],["Tint background","pdf-bgcolor"],["Clean a scan","pdf-scanclean"],["Rebuild as images only","pdf-rasterize"]]}],
 faq:[["Will the grayscale file always be smaller?","Often, because colour data is gone, but not always: every page becomes a JPEG picture, which can outweigh a light text-only original. Compare the two sizes, and use Compress PDF when size is the goal."],
["How is each grey value worked out?","Each pixel becomes a weighted mix of its red, green and blue, roughly 30 percent red, 59 percent green and 11 percent blue. That matches how bright colours look to the eye better than a plain average."],
["Grayscale or just print in black and white?","Printing in mono leaves the file in colour for the next reader. Converting suits sharing a file that must never print in colour, or meeting a submission rule that asks for grayscale pages."],
["Can I convert only some pages?","No, every page is converted in one run. For a mixed result, split the PDF, convert the colour part, then merge the pieces back in the right order."],
["Is the PDF uploaded for conversion?","No. Pages are rendered and rebuilt inside your browser, and grayscale.pdf downloads locally. Colour invoices, ID scans and marked-up drafts never leave the device during the conversion."]],
 related:["pdf-invert","pdf-compress","pdf-scanclean","pdf-rasterize"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Sejda","vs-sejda"]]};

TOOL_DOCS["pdf-remove-blank"]={
 lead:"Detect and remove the blank pages duplex scanners leave behind. Each page is rendered small and its non-white pixels are counted, and surviving pages are copied across untouched.",
 steps:["Choose a PDF.","Press Remove blank pages.","Read which pages were removed, then download the no-blank-pages copy."],
 tips:["Check the removed page list in the result against the scan before you file or send the copy.","Worked example: a fictional 12-page duplex scan with blanks at pages 4, 8 and 12 comes back as 9 pages, with the result naming pages 4, 8 and 12 as removed.","Surviving pages keep selectable text, because only the blank pages are dropped and nothing is re-rendered."],
 traps:["A page counts as blank only when under 0.1 percent of sampled pixels are non-white, so a faint stamp or page number can keep a page.","Dust specks and scanner edge shadows count as content, which is why some near-blank pages survive.","Symptom: the card says 'No blank pages found - no new file was made'. Cause: every page has visible content above the threshold. Fix: delete stubborn pages by hand with Delete PDF Pages.","Symptom: 'Every page in this PDF looks blank - removing them all would leave an empty file, so nothing was changed.' Cause: faint scans fell below detection. Fix: darken the scan, or check the file is the right one."],
 cheat:[{t:"Cleaning up scans",c:["Problem","Tool"],r:[["Blank pages throughout","pdf-remove-blank"],["Pages you can name","pdf-delete"],["Pages in wrong order","pdf-reverse"],["Shadows and specks","pdf-scanclean"],["Odd and even sides apart","pdf-odd-even"]]}],
 faq:[["How blank must a page be to be removed?","Very blank. Pages are rendered at half size and sampled; if fewer than 0.1 percent of sampled pixels are darker than near-white, the page goes. A single line of text is far above that line."],
["Why did a page with only a page number survive?","That number is real content above the threshold, so the page is kept. Delete PDF Pages removes it by number, and its thumbnails make such strays easy to spot before you commit."],
["Remove blank pages or delete pages: which one?","Use this tool when blanks are scattered through a long scan and you cannot name them. Use Delete PDF Pages when you know exactly which pages must go, blank or not."],
["What happens when no page is blank?","No new file is made, and the card says so plainly instead of handing back an identical copy. Your original is unchanged either way, so there is nothing to clean up afterwards."],
["Does removal change the pages that stay?","No. Kept pages are copied across untouched, so text stays selectable and images keep their quality. The result shows page counts and sizes before and after for a quick sanity check."]],
 related:["pdf-delete","pdf-scanclean","pdf-odd-even","pdf-reverse"],compare:[["Stackpile vs Sejda","vs-sejda"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["pdf-to-xml"]={
 lead:"Export a PDF as structured XML with file info, metadata, and every page's text as line elements in reading order, for pipelines and indexing.",
 steps:["Choose a PDF.","Run the tool.","Download from-pdf.xml."],
 tips:["Each text line becomes a line element.","Use JSON if your pipeline prefers it."],
 traps:["Scanned-image PDFs produce empty pages.","Only text is exported."],
 cheat:[{t:"Structured exports",c:["Format","Tool"],r:[["XML","pdf-to-xml"],["JSON","pdf-json"],["CSV","pdf-tables"]]}],
 faq:[["Is the layout kept?","No, only reading order."]],
 related:["pdf-json","pdf-text","pdf-html","pdf-tables"]};

TOOL_DOCS["wordpress-hash"]={
 lead:"Generate a WordPress portable password hash ($P$...) with the phpass scheme, MD5 stretched over 8192 iterations with a random salt, or verify a password against an existing hash.",
 steps:["Type the password in the input box. It is the password, never a hash.","Choose Hash the password or Verify against a hash.","For verify, paste the existing $P$ hash in the second field.","Press Run."],
 tips:["Use verify to test a migrated hash.","Output matches the published phpass reference hashes."],
 traps:["Newer WordPress versions prefer bcrypt or Argon2 via password_hash(), and phpass mainly appears in older installs.","Verify accepts hashes starting with $P$ or $H$ only."],
 cheat:[{t:"Hash anatomy",c:["Part","Meaning"],r:[["$P$","phpass portable marker"],["4th character","Iteration count code, B means 2^13 = 8192"],["Next 8 characters","Salt"],["Remaining 22 characters","Hash"]]}],
 faq:[["Is phpass strong?","It is iterated MD5, and modern guidance prefers bcrypt or Argon2."]],
 related:["htpasswd","random-string","encrypt-text","api-key-gen"]};

TOOL_DOCS["json-to-pdf"]={
 lead:"Render a JSON document as a tidy, readable PDF, pretty-printed with its structure intact and one key per line. Long documents flow over as many pages as they need.",
 steps:["Paste valid JSON.","Press Run.","Download document.pdf."],
 tips:["Good for attaching payloads to tickets and archiving API responses.","Validate your JSON first if you see an error."],
 traps:["Invalid JSON stops with an error message.","The output is plain text, with no colour or collapsing."],
 cheat:[{t:"Text-to-PDF tools",c:["Source","Tool"],r:[["Plain text","text-pdf"],["JSON","json-to-pdf"],["Markdown","md-pdf"],["Word","docx-pdf"]]}],
 faq:[["Is it indented?","Yes. It uses 2-space pretty printing."]],
 related:["text-pdf","md-pdf","pdf-json","docx-pdf"]};

TOOL_DOCS["pdf-exotic-deferred"]={
 lead:"A status page for PSD, XPS, MOBI and DjVu to PDF. These are deliberately not converted here, because no verifiable browser decoder exists for them.",
 steps:["Read the explanation for each format.","Convert the file once in a desktop tool.","Bring the resulting PDF back to Stackpile."],
 tips:["Use Photoshop for PSD, Calibre for MOBI and DjVuLibre for DjVu.","Everything else on the site works on the PDF afterwards."],
 traps:["Running the tool produces no file."],
 cheat:[{t:"Formats that do convert",c:["Source","Tool"],r:[["Images, WebP, SVG, BMP, GIF","pdf-anyimg"],["EPUB","pdf-epub"],["CBZ comics","pdf-cbz"],["Word, Excel","docx-pdf"],["Markdown","md-pdf"]]}],
 faq:[["Why not fake a converter?","A broken or empty PDF would be worse than none."]],
 related:["pdf-anyimg","pdf-epub","pdf-cbz","pdf-deskew-deferred"]};

TOOL_DOCS["pdf-deskew-deferred"]={
 lead:"A status page for Deskew PDF and layer (OCG) management. Both are deliberately not offered, because an unverified estimator or layer editor can damage files.",
 steps:["Read the explanation.","Use one of the listed working alternatives."],
 tips:["For small tilts use Rotate PDF by Custom Degrees.","Crop PDF Margins removes dark scan borders."],
 traps:["Running the tool produces no file."],
 cheat:[{t:"Working alternatives",c:["Need","Tool"],r:[["90 degree steps","pdf-rotate"],["Any angle","pdf-rotate-custom"],["Trim borders","pdf-crop"],["Page-level edits","pdf-editor"]]}],
 faq:[["Will it come later?","The page does not promise a date."]],
 related:["pdf-rotate-custom","pdf-rotate","pdf-crop","pdf-scanclean"]};

TOOL_DOCS["file-base64"]={
 lead:"Encode any file, such as audio, images, a zip or a binary blob, as a Base64 string and a ready-to-embed data: URL. Nothing is uploaded.",
 steps:["Choose a file.","Copy the Base64 string or data URL.","Use the plain Base64 option if you do not want the data: prefix."],
 tips:["Data URLs suit small images in CSS or HTML.","Base64 adds about a third to the size."],
 traps:["Large files make very long strings that may slow the page.","It only encodes. Decoding is not part of this tool."],
 cheat:[{t:"Data URL examples",c:["Type","Prefix"],r:[["PNG","data:image/png;base64,"],["JPEG","data:image/jpeg;base64,"],["MP3","data:audio/mpeg;base64,"],["PDF","data:application/pdf;base64,"]]}],
 faq:[["How much bigger is Base64?","Roughly 33 percent larger."]],
 related:["file-type","file-info","hex-view","zip-creator"]};

TOOL_DOCS["pdf-anyimg"]={
 lead:"Turn images your browser can display into a PDF, including formats the plain JPG and PNG tool cannot embed: WebP, SVG, BMP, GIF (first frame) and AVIF where supported.",
 steps:["Choose one or more images.","Run the tool.","Download the PDF."],
 tips:["Each image gets its own page.","The tool reports per file if one cannot be decoded."],
 traps:["TIFF and HEIC only work where the browser can decode them. Safari handles HEIC, and most browsers cannot open TIFF.","GIFs use their first frame only."],
 cheat:[{t:"Format support",c:["Format","Notes"],r:[["WebP, SVG, BMP","Supported"],["GIF","First frame"],["AVIF","If the browser supports it"],["HEIC","Safari only"],["TIFF","Mostly unsupported"]]}],
 faq:[["Where do page size options live?","Image to PDF offers fit, A4 and Letter."]],
 related:["jpg-pdf","scan-pdf","pdf-cbz","pdf-add-image"]};

TOOL_DOCS["pdf-cbz"]={
 lead:"Convert a CBZ comic archive, a ZIP of page images, into a single PDF with pages in filename order. Images are decoded by the browser and embedded as pages.",
 steps:["Choose a .cbz file.","Run the tool.","Download the PDF."],
 tips:["Name pages with zero-padded numbers so they sort correctly.","Open the archive in Archive Browser to check the order."],
 traps:["CBR (RAR) archives are not supported.","Pages follow filename order."],
 cheat:[{t:"Comic formats",c:["Format","Container"],r:[["CBZ","ZIP of images"],["CBR","RAR of images, unsupported"]]}],
 faq:[["Can I convert CBR?","Convert it to CBZ first."]],
 related:["archive-browser","pdf-anyimg","jpg-pdf","pdf-epub"]};

TOOL_DOCS["pdf-eml"]={
 lead:"Turn a saved email (.eml) from Outlook, Thunderbird, Apple Mail or Gmail into a readable PDF with a header block and the plain-text body.",
 steps:["Save the email as .eml.","Choose the file.","Run and download the PDF."],
 tips:["In Gmail use Show original, then Download.","The HTML body is converted to text when no plain part exists."],
 traps:["Attachments are listed on the last page, not embedded.","Formatting and inline images are not kept."],
 cheat:[{t:"Header block",c:["Field","Shown"],r:[["From","Yes"],["To","Yes"],["Subject","Yes"],["Date","Yes"]]}],
 faq:[["Does it support .msg?","The tool describes only .eml files."]],
 related:["text-pdf","docx-pdf","md-pdf","pdf-attachments"]};

TOOL_DOCS["pdf-epub"]={
 lead:"Convert an EPUB ebook into a PDF of its text in the book's own reading order. Chapters become sections and markup becomes plain paragraphs.",
 steps:["Choose a .epub file.","Run the tool.","Download the PDF."],
 tips:["Good for reading and archiving text.","Use PDF Booklet for printing."],
 traps:["Fonts, layout and images do not carry over.","DRM-protected books cannot be opened."],
 cheat:[{t:"Ebook handling",c:["Format","Supported"],r:[["EPUB without DRM","Yes, text only"],["EPUB with DRM","No"],["MOBI","Not converted"]]}],
 faq:[["Why is there no cover image?","Images are not carried over."]],
 related:["pdf-exotic-deferred","pdf-cbz","pdf-booklet","docx-pdf"]};

TOOL_DOCS["pdf-rotate-custom"]={
 lead:"Rotate every page by any angle, such as 5, 30 or 137 degrees, not just right angles. It fixes slightly skewed scans and creates angled layouts.",
 steps:["Choose a PDF.","Enter the angle in degrees (counterclockwise, for example 30 or -15).","Run and download the result."],
 tips:["Use a small negative value to straighten a page that leans right.","Text stays selectable because pages are embedded, not rendered."],
 traps:["Enter a value between -359 and 359 that is not 0.","The page grows to the rotated bounding box, so sizes change."],
 cheat:[{t:"Direction",c:["Input","Result"],r:[["15","15 degrees counterclockwise"],["-15","15 degrees clockwise"]]}],
 faq:[["Is it automatic deskew?","No. You choose the angle."]],
 related:["pdf-rotate","pdf-crop","pdf-deskew-deferred","pdf-scanclean"]};

TOOL_DOCS["pdf-divide"]={
 lead:"Split every page into two half-pages, left and right or top and bottom, doubling the page count. It suits two-up scans and wide slides.",
 steps:["Choose a PDF.","Pick vertical (left and right) or horizontal (top and bottom).","Run and download divided.pdf."],
 tips:["Order is left then right, or top then bottom.","Text stays selectable because halves are true crops."],
 traps:["The cut is always at the exact middle of each page.","The page count doubles."],
 cheat:[{t:"Directions",c:["Option","Output pages"],r:[["Vertically","Left half, then right half"],["Horizontally","Top half, then bottom half"]]}],
 faq:[["Is it the same as Split in Half?","No. Split in Half splits the document, not each page."]],
 related:["pdf-split-half","pdf-crop","pdf-nup","pdf-posterize"]};

TOOL_DOCS["pdf-combine-single"]={
 lead:"Stack every page of a PDF onto one tall continuous page, in order. It is the single-scroll view of a short document.",
 steps:["Choose a PDF.","Run the tool.","Download the single-page PDF."],
 tips:["Pages keep their own widths, centred on the widest.","Use PDF to Long Image for a picture version."],
 traps:["Very long documents make very tall pages. Viewers cope, printers will not.","Text stays selectable."],
 cheat:[{t:"Related",c:["Goal","Tool"],r:[["Tall picture","pdf-longimage"],["Several pages per sheet","pdf-nup"],["One file per page","pdf-to-zip"]]}],
 faq:[["Does content get re-rendered?","No, pages are embedded."]],
 related:["pdf-longimage","pdf-nup","pdf-to-zip","pdf-merge"]};

TOOL_DOCS["pdf-altmerge"]={
 lead:"Merge two PDFs by alternating their pages, A1, B1, A2, B2, for marrying two partial scans or interleaving a document with its annexes.",
 steps:["Pick two PDFs in the same picker.","Run the tool.","Download alternated.pdf."],
 tips:["If one file runs out, the other's remaining pages follow in order.","Use Interleave Front/Back Scans if you need to reverse the backs."],
 traps:["The tool needs two files and errors with one.","The first file supplies pages 1, 3, 5 and so on of the result."],
 cheat:[{t:"Example",c:["Inputs","Output order"],r:[["A: 3 pages, B: 3 pages","A1, B1, A2, B2, A3, B3"],["A: 2 pages, B: 4 pages","A1, B1, A2, B2, B3, B4"]]}],
 faq:[["How is it different from Merge?","Merge appends whole files. This alternates pages."]],
 related:["pdf-interleave","pdf-merge","pdf-insert-pages","pdf-reverse"]};

TOOL_DOCS["pdf-to-zip"]={
 lead:"Explode a PDF into a ZIP of single-page PDFs named page-001.pdf, page-002.pdf and so on, for per-page processing.",
 steps:["Choose a PDF.","Run the tool.","Download pages.zip."],
 tips:["Pages are copied, not re-rendered, so text and quality are untouched.","Good for uploads that accept one page at a time."],
 traps:["A long PDF makes a long list of files.","Large page counts depend on browser memory."],
 cheat:[{t:"Splitting to files",c:["Result","Tool"],r:[["ZIP, one PDF per page","pdf-to-zip"],["ZIP, fixed-size parts","pdf-split"],["Separate downloads","pdf-chunks"]]}],
 faq:[["Same as Split PDF every page?","Similar, and the output is named page-001.pdf in this tool."]],
 related:["pdf-split","pdf-chunks","pdf-split-bookmark","archive-browser"]};

TOOL_DOCS["pdf-posterize"]={
 lead:"Blow each page up into a grid of tiles, 2x2, 3x3 or 4x4 sheets at the original page size, so a big poster, chart or map can be printed and taped together.",
 steps:["Choose a PDF.","Pick the tile grid.","Run and download poster.pdf.","Print and join the tiles."],
 tips:["Tiles run row by row, top row first, left to right.","Each tile is labelled in the result to help assembly."],
 traps:["The page count is multiplied by 4, 9 or 16.","There is no overlap between tiles."],
 cheat:[{t:"Grid sizes",c:["Option","Sheets per page"],r:[["2 x 2","4"],["3 x 3","9"],["4 x 4","16"]]}],
 faq:[["Can I trim the margins first?","Yes, use Crop PDF Margins."]],
 related:["pdf-nup","pdf-resize","pdf-crop","pdf-divide"]};

TOOL_DOCS["pdf-invert"]={
 lead:"Invert every page's colours so white becomes black, for dark-mode reading of bright documents and negative-style previews.",
 steps:["Choose a PDF.","Run the tool.","Download the inverted PDF."],
 tips:["Good for reading at night.","The original is untouched."],
 traps:["Pages are rendered as images, so text is no longer selectable.","Photos also invert."],
 cheat:[{t:"Colour tools",c:["Effect","Tool"],r:[["Invert","pdf-invert"],["Grayscale","pdf-grayscale"],["Background tint","pdf-bgcolor"]]}],
 faq:[["Can I keep text selectable?","Background Colour keeps text selectable, but it only places a colour behind the page."]],
 related:["pdf-bgcolor","pdf-grayscale","pdf-rasterize","pdf-scanclean"]};

TOOL_DOCS["pdf-to-bmp"]={
 lead:"Render a PDF's pages as true 24-bit BMP images, encoded by Stackpile because canvas cannot produce BMP. Multi-page files come as one ZIP.",
 steps:["Choose a PDF.","Run the tool.","Download the BMP or the ZIP of BMPs."],
 tips:["Useful for legacy tools that ask for .bmp by name.","Pages render at 2x scale."],
 traps:["BMP files are large and uncompressed.","Text becomes pixels."],
 cheat:[{t:"Image formats from PDF",c:["Format","Tool"],r:[["BMP","pdf-to-bmp"],["JPG, PNG, WebP","pdf-jpg"],["One tall image","pdf-longimage"]]}],
 faq:[["Why so big?","BMP has no compression."]],
 related:["pdf-jpg","pdf-longimage","pdf-screenshot","pdf-extractimg"]};

TOOL_DOCS["pdf-tables"]={
 lead:"Pull table-shaped text out of a PDF into CSV, ready for Excel or Sheets. Text is grouped into rows by vertical position, ordered left to right, page by page, headings and prose included.",
 steps:["Choose a PDF with a real text layer.","Press the run button.","Check the preview, which shows the first 30 rows, then download the CSV named after your file with a tables suffix."],
 tips:["Works best on invoices, statements and reports where cells sit on clear shared rows.","Worked example: a fictional 3-page statement whose rows hold date, description and amount comes out as CSV lines like 2026-12-01,Office supplies,1250, one line per text row, ready to total in a spreadsheet.","Delete heading and prose rows in the spreadsheet afterwards. Keeping every row is deliberate, so nothing is silently dropped."],
 traps:["Borderless layouts and merged cells can scramble, because rows are guessed from text positions, not from table borders.","Numbers arrive as text exactly as printed, so currency symbols and commas may need cleaning before sums work.","Symptom: the card says 'This looks like a scanned PDF - no readable text inside'. Cause: the pages are pictures with no text layer. Fix: run OCR first, which reads the first 5 pages, then extract again.","Symptom: one table row splits across two CSV lines. Cause: its cells sit at slightly different heights, past the small grouping tolerance. Fix: join those lines in the spreadsheet, or try PDF to Text for that page."],
 cheat:[{t:"Where it works",c:["Layout","Result"],r:[["Clear rows of cells","Good, one CSV line per row"],["Borderless columns","Unreliable, check every row"],["Merged cells","May scramble"],["Scanned pages","Flagged for OCR, no CSV"]]}],
 faq:[["Why does the CSV contain headings and paragraphs?","Every text row is included, not only tables, because the tool cannot know which rows you want. The result card states the row count, and trimming spare rows in Excel or Sheets takes a minute."],
["Can it output Excel instead of CSV?","The download is CSV only, which Excel and Sheets both open directly. Save it as .xlsx from the spreadsheet if you need formatting, formulas or several sheets in one workbook."],
["Extract tables, PDF to Text or PDF to JSON: which one?","Choose tables for rows and columns you will calculate with. PDF to Text gives plain reading-order words, and PDF to JSON gives per-page text with metadata for feeding into a program."],
["What about pages with no text inside a digital file?","They contribute no rows, and the result warns how many pages had no readable text, naming them. Those pages may be scans; OCR on the document first if their figures matter."],
["Is the document uploaded to extract rows?","No. The text layer is read and the CSV is built inside your browser. Bank statements and invoices stay on the device, and only the CSV you download is kept."]],
 related:["pdf-text","xlsx-csv","pdf-json","doc-data-extractor"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Smallpdf","vs-smallpdf"]]};

TOOL_DOCS["pdf-rasterize"]={
 lead:"Rebuild a PDF with every page rendered to a high-resolution image, flattening layers, fonts and vector art into pixels. Use it to freeze the look or make content non-extractable.",
 steps:["Choose a PDF.","Run the tool.","Download the rasterised PDF."],
 tips:["Useful before sharing a document you do not want text-copied.","Check the file size afterwards."],
 traps:["Text is no longer selectable or searchable, and the file usually grows.","It does not run OCR."],
 cheat:[{t:"Effects of rasterising",c:["Item","After"],r:[["Text","Pixels, not selectable"],["Vector art","Pixels"],["File size","Usually larger"],["Layers and fonts","Flattened"]]}],
 faq:[["Is this real redaction?","Only if you redact first. Use Secure PDF Redaction."]],
 related:["pdf-secure-redact","pdf-compress","pdf-flatten","pdf-grayscale"]};

TOOL_DOCS["pdf-to-docx"]={
 lead:"Convert a PDF into a genuine Word .docx. The text layer becomes real Word paragraphs, one page-section after another, in a package Word and Google Docs open natively.",
 steps:["Choose a PDF.","Optionally set Pages, such as 2, 4-5, to convert part of the document; blank means every page.","Press Convert to Word and download the .docx, then proofread it against the original."],
 tips:["Best for text you need to edit, where paragraph breaks and page breaks matter more than appearance.","Lines are grouped by their vertical position, so a clean single-column document converts most faithfully.","Worked example: converting pages 2 and 4-5 of a 9-page report produces 3 page-sections in the .docx, with a page break after each, and the result card names the pages used."],
 traps:["Layout, tables and columns do not survive, because a PDF stores positioned glyphs, not paragraphs.","Scanned PDFs have no text layer, so there is nothing to convert until OCR has run.","Symptom: 'This looks like a scanned PDF - no readable text inside' and no empty file was made. Cause: under 10 characters of text were found. Fix: run OCR to add a searchable layer, then convert again.","Symptom: 'Page 12 isn't in this PDF - it has 9 pages.' Cause: the Pages box names a page beyond the end. Fix: correct the range; backwards ranges like 5-2 are also refused with an explanation."],
 cheat:[{t:"Other Word routes",c:["Route","Tool"],r:[["PDF to DOCX, paragraphs kept","pdf-to-docx"],["PDF to Word, reading-order text","pdf-word"],["PDF to RTF","pdf-rtf"],["Scanned PDF first","ocr-search-pdf"]]}],
 faq:[["PDF to DOCX or PDF to Word: what is the difference?","This tool groups lines into paragraphs and keeps a page break per PDF page, suiting documents you will restructure. PDF to Word gives plainer reading-order text in one flow, which some people prefer for quick copy-editing."],
["Why are tables and columns scrambled?","A PDF records where each glyph sits, not that cells belong to a table or text to a column. Reading order is reconstructed from positions, so multi-column pages interleave. Extract PDF Tables is the tool for tabular data."],
["Do images and fonts carry into the .docx?","No. The output is editable paragraphs in a standard Word package, without the original images, fonts or positioning. Keep the PDF beside it when appearance matters, and paste images back from Extract Images from PDF if needed."],
["Can I convert only the pages I need?","Yes. The Pages box accepts lists and ranges like 2, 4-5, and the result card confirms which pages of the total were converted. Leaving it blank converts the whole document, page break by page break."],
["What happens with a scanned contract?","It is flagged rather than converted into an empty document. Run OCR first, which reads the first 5 pages and adds a searchable text layer, then convert; split longer scans and OCR them in batches."]],
 related:["pdf-word","pdf-rtf","pdf-text","pdf-pptx","ocr-search-pdf"],compare:[["Stackpile vs PDF2Go","vs-pdf2go"],["Stackpile vs CloudConvert","vs-cloudconvert"]]};

TOOL_DOCS["pdf-bgcolor"]={
 lead:"Put a colour behind every page of a PDF: soft cream for reading, a tint for handouts, or near black for an inverted look. Page content stays on top untouched.",
 steps:["Choose a PDF.","Pick Warm cream, Pale blue, Pale green, Near black or Stackpile pink.","Run and download the result."],
 tips:["Text stays selectable.","A pale tint is easier on the eyes than pure white."],
 traps:["A white background painted by the source may cover the colour, and the tool says when that happens.","Near black does not change dark text colour."],
 cheat:[{t:"Options",c:["Choice","Use"],r:[["Warm cream","Comfortable reading"],["Pale blue","Handouts"],["Pale green","Handouts"],["Near black","Dark backdrop"],["Stackpile pink","Brand tint"]]}],
 faq:[["Does it recolour text?","No. For inverting use Invert PDF Colours."]],
 related:["pdf-invert","pdf-grayscale","pdf-watermark","pdf-margins"]};

TOOL_DOCS["pdf-stamp"]={
 lead:"Stamp a word or short phrase, such as APPROVED, PAID, DRAFT or RECEIVED, diagonally across every page in a bordered, semi-transparent red box, like a rubber stamp.",
 steps:["Choose a PDF.","Type the stamp text.","Run and download the stamped PDF."],
 tips:["Text is uppercased automatically.","Keep it short so the stamp stays readable."],
 traps:["It is a visible mark, not a digital signature.","The stamp is applied to every page."],
 cheat:[{t:"Common stamp words",c:["Word","Typical use"],r:[["APPROVED","Sign-off"],["PAID","Invoices"],["DRAFT","Work in progress"],["RECEIVED","Paperwork intake"],["CONFIDENTIAL","Restricted copies"]]}],
 faq:[["Is it a legal signature?","No. Use Sign PDF for a typed signature, or a proper signer for certificates."]],
 related:["pdf-sign","pdf-watermark","pdf-datestamp","pdf-add-image"]};

TOOL_DOCS["pdf-toc"]={
 lead:"Prepend a contents page to a PDF from your own list, one entry per line as Title and page number. Numbers refer to the original document.",
 steps:["Choose a PDF.","Type entries, one per line, such as Introduction - 1.","Run and download with-contents.pdf."],
 tips:["Enter page numbers as they are in the original file.","Use PDF Bookmarks for a clickable sidebar outline."],
 traps:["The contents page becomes page 1, so original pages shift by one or more pages.","Entries are text only and not clickable links."],
 cheat:[{t:"Entry format",c:["Line","Reads as"],r:[["Introduction - 1","Title Introduction, page 1"],["Methods - 4","Title Methods, page 4"],["Appendix","Title only, no number"]]}],
 faq:[["What about long lists?","They continue on extra contents pages."]],
 related:["pdf-bookmarks","pdf-pagenum","pdf-merge","pdf-insert-pages"]};

TOOL_DOCS["pdf-bookmarks"]={
 lead:"View a PDF's bookmark outline, the sidebar table of contents, or replace it with your own. Leave the box empty to list, or type entries to write a new outline.",
 steps:["Choose a PDF.","Leave the box empty and Run to list current bookmarks.","To write, enter Title - page, indenting two spaces per level.","Run and download."],
 tips:["Nested bookmarks use two spaces per level.","Split by Bookmarks uses the top-level entries."],
 traps:["Writing a new outline replaces the existing one.","pdf-lib has no outline API, so the tool writes outline objects directly."],
 cheat:[{t:"Outline syntax",c:["Line","Meaning"],r:[["Chapter 1 - 1","Top-level entry to page 1"],["  Section 1.1 - 3","Child entry, indented two spaces"],["(empty box)","List the current outline"]]}],
 faq:[["Why use it?","Bookmarks make long PDFs navigable and enable Split by Bookmarks."]],
 related:["pdf-split-bookmark","pdf-toc","pdf-inspect","pdf-info"]};

TOOL_DOCS["pdf-pagesizes"]={
 lead:"Show every page's exact size in points, inches and millimetres, plus orientation, rotation and the nearest standard paper name.",
 steps:["Choose a PDF.","Run the tool.","Read the table of page sizes."],
 tips:["Use it as a print preflight.","Look for mixed sizes before merging."],
 traps:["Sizes are the page box, which may differ from the printed area.","Rotated pages report their rotation separately."],
 cheat:[M4_SZ,{t:"Units",c:["Unit","In points"],r:[["1 inch","72"],["1 mm","2.835"],["1 cm","28.35"]]}],
 faq:[["How do I fix mixed sizes?","Use Resize PDF Pages."]],
 related:["pdf-resize","pdf-inspect","pdf-info","pdf-margins"]};

TOOL_DOCS["pdf-size-analyzer"]={
 lead:"See what makes a PDF large, with bytes split between embedded images, font programs, page content streams and everything else, read locally from the file's object streams.",
 steps:["Choose a PDF.","Run the tool.","Read the breakdown."],
 tips:["Mostly images means downscale or compress.","Mostly fonts means subsetting may help."],
 traps:["Figures describe stored data, not what a given reader shows.","Compressed object streams limit how precisely items can be attributed."],
 cheat:[{t:"Likely fixes",c:["Dominant item","Try"],r:[["Images","pdf-compress"],["Fonts","Re-export with subset fonts"],["Attachments","pdf-sanitize"]]}],
 faq:[["Does it change the file?","No."]],
 related:["pdf-compress","pdf-extractimg","pdf-font-inspector","pdf-split-size"]};

TOOL_DOCS["pdf-font-inspector"]={
 lead:"Show which fonts a PDF actually uses and on which pages, read from the renderer's own font table, including subset prefixes and substituted fallbacks.",
 steps:["Choose a PDF.","Run the tool.","Review the fonts and their pages."],
 tips:["A prefix like ABCDEF+ before the name marks a subset font.","Pair with PDF Inspector for structure."],
 traps:["Substituted fallbacks mean the original font was not embedded.","Rendering can differ between readers."],
 cheat:[{t:"Reading font names",c:["Pattern","Meaning"],r:[["ABCDEF+Arial","Subset embedded, six-letter tag"],["Helvetica","Standard font, often not embedded"],["Fallback","Not embedded, substituted"]]}],
 faq:[["Why does it matter?","Missing fonts change appearance and fail PDF/A checks."]],
 related:["pdfa-check","pdf-inspect","pdf-size-analyzer","pdf-colorspace"]};

TOOL_DOCS["pdf-colorspace"]={
 lead:"List the colour spaces of a PDF's embedded images, such as DeviceRGB, DeviceCMYK or ICC-based, and its annotation types. It is a print-intent check.",
 steps:["Choose a PDF.","Run the tool.","Review colour spaces and annotation types."],
 tips:["Presses often want CMYK, while screens use RGB.","Check annotations before final delivery."],
 traps:["Only embedded images are reported, not vector colours.","It reports and does not convert."],
 cheat:[{t:"Colour spaces",c:["Name","Meaning"],r:[["DeviceRGB","Screen colour"],["DeviceCMYK","Print colour"],["DeviceGray","Single channel grey"],["ICCBased","Profile-defined colour"]]}],
 faq:[["Can I convert to grey?","Use Convert PDF to Grayscale."]],
 related:["pdf-grayscale","pdf-font-inspector","pdf-inspect","pdf-extractimg"]};

TOOL_DOCS["pdf-screenshot"]={
 lead:"Capture a region of one PDF page as a crisp PNG. Pick the page and the region in percent of the page, rendered locally at 2x sharpness.",
 steps:["Choose a PDF.","Enter the page number.","Set the region left, top, width and height in percent.","Run and download the PNG."],
 tips:["Start with 0, 0, 100, 100 for the full page and then narrow it.","Use it for a chart from a report or a table from a statement."],
 traps:["Region values are percentages, not points.","Only one page is captured per run."],
 cheat:[{t:"Region examples",c:["Region","Left, Top, Width, Height"],r:[["Full page","0, 0, 100, 100"],["Top half","0, 0, 100, 50"],["Bottom right quarter","50, 50, 50, 50"]]}],
 faq:[["Need whole pages?","Use PDF to Image."]],
 related:["pdf-jpg","pdf-longimage","pdf-extractimg","pdf-to-bmp"]};

TOOL_DOCS["pptx-pdf"]={
 lead:"Convert a PowerPoint deck to a PDF with one slide per page and the slide text laid out, first text large and bold, the rest beneath. Designs, images and animations do not carry over.",
 steps:["Choose a .pptx file.","Press Convert to PDF.","Download slides.pdf, with a Slide N of M footer on every page."],
 tips:["Good for a quick text handout or a searchable record of what the deck said.","Worked example: a fictional 12-slide deck becomes a 12-page PDF, each page 960 x 540 pt. Slide titles set at 30 pt bold, body text at 17 pt, and every page is footed Slide 1 of 12, and so on.","For design fidelity, export the PDF from PowerPoint or Google Slides instead. This tool is text-faithful, not layout-faithful."],
 traps:["Slide designs, backgrounds, images, charts and animations are left behind. Only text runs are read.","Speaker notes are not included. PowerPoint Text extracts slide text with notes as a text file.","Symptom: 'No slides found - is this really a .pptx file?' Cause: the file is an older .ppt, renamed, or damaged. Fix: save it as .pptx from PowerPoint or Slides and try again.","Symptom: the last bullets of a dense slide are missing. Cause: text stops at the page bottom rather than shrinking or flowing on. Fix: trim that slide, or split it into two slides."],
 cheat:[{t:"Related Office exports",c:["Source","Tool"],r:[["PowerPoint text with notes","pptx-text"],["Word to PDF","docx-pdf"],["Excel to PDF","xlsx-pdf"],["OpenDocument to PDF","odf-pdf"],["PDF to PowerPoint","pdf-pptx"]]}],
 faq:[["Why is the conversion text-only?","A layout-perfect render needs the full Office engine, which a browser page does not have. This tool reads the text stored in each slide and lays it out cleanly, and says so plainly."],
["How is the title chosen on each slide?","The first text found on the slide is treated as the title, set at 30 pt bold and wrapped at about 44 characters. Remaining text sits beneath at 17 pt, wrapped wider."],
["PowerPoint to PDF or PowerPoint Text: which one?","Choose this tool for a paged handout, one slide per page. Choose PowerPoint Text for a plain text file of slide words plus speaker notes, ready to paste or search."],
["What size are the PDF pages?","Each page is 960 x 540 pt, a 16:9 slide shape, whatever the deck used. Text starts near the top with a footer naming the slide number and the deck total."],
["Is the deck uploaded to convert it?","No. The .pptx is unzipped and its slide text is drawn into a PDF inside your browser. Internal decks stay on the device, and only slides.pdf is downloaded."]],
 related:["pptx-text","docx-pdf","xlsx-pdf","odf-pdf","pdf-pptx"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Smallpdf","vs-smallpdf"]]};

TOOL_DOCS["folder-analyzer"]={
 lead:"Drop in a folder's worth of files and see its shape: counts and total size by type, the largest files, and what share of space each kind uses. Read locally.",
 steps:["Select the files in the folder.","Run the tool.","Review counts, sizes and the largest files."],
 tips:["Use it as a clean-up map before archiving or deleting.","Follow up with Duplicate File Finder."],
 traps:["Only the files you select are analysed.","It reports and never deletes."],
 cheat:[{t:"Follow-up tools",c:["Task","Tool"],r:[["Find duplicates","dup-finder"],["Check file type","file-type"],["Bundle files","zip-creator"]]}],
 faq:[["Is anything uploaded?","No."]],
 related:["dup-finder","zip-creator","file-type","batch-rename-zip"]};

TOOL_DOCS["batch-rename-zip"]={
 lead:"Apply a rename for real: choose files, give a pattern like photo-{n}.jpg, and download a ZIP of renamed copies. Originals are untouched.",
 steps:["Choose files.","Enter the name pattern, using {n} for a counter and {name} for the original name.","Set where the counter starts.","Run and download the ZIP."],
 tips:["Try the dry run in Batch File Renamer first.","Use {name} to preserve original names."],
 traps:["Copies are renamed, not the originals.","Include the file extension in the pattern."],
 cheat:[{t:"Placeholders",c:["Token","Becomes"],r:[["{n}","Padded counter"],["{name}","Original name"]]}],
 faq:[["What does the plan-only tool do?","Batch File Renamer lists old and new names without applying."]],
 related:["batch-renamer","zip-creator","folder-analyzer","dup-finder"]};

TOOL_DOCS["pdf-longimage"]={
 lead:"Stitch every page of a PDF into one tall image, PNG or JPG, for chat apps, tickets and social posts. Choose sharpness and the gap between pages.",
 steps:["Choose a PDF.","Pick sharpness (1x, 1.5x or 2x), gap and format.","Run and download the image."],
 tips:["JPG gives a smaller file, PNG keeps text crisp.","The tool lowers resolution itself if the result would be too large."],
 traps:["Long documents make very tall images that some apps resize.","Text is no longer selectable."],
 cheat:[{t:"Options",c:["Setting","Choices"],r:[["Sharpness","1x, 1.5x, 2x"],["Gap","None, Thin (12), Wide (32)"],["Format","PNG or JPG"]]}],
 faq:[["Need a PDF instead of an image?","Use Combine PDF into a Single Page."]],
 related:["pdf-jpg","pdf-combine-single","pdf-screenshot","pdf-to-bmp"]};

TOOL_DOCS["pdf-scanclean"]={
 lead:"Tidy a phone scan or photographed document: flatten uneven lighting and shadows, whiten paper and sharpen ink, then rebuild a new PDF on your device.",
 steps:["Choose a PDF of a scan.","Pick the clean-up style and resolution.","Run and download the cleaned PDF."],
 tips:["Clean grey is best for text, black and white is crispest.","Higher resolution is sharper but slower."],
 traps:["Pages become images, so text is not selectable.","Black and white can lose faint marks and photos."],
 cheat:[{t:"Styles",c:["Style","Use"],r:[["Clean grey","Best for text"],["Remove shadows, keep colour","Colour documents"],["Colour boost","Faded colour"],["Black and white","Crisp text"]]},{t:"Resolution",c:["Option","Speed"],r:[["1.5x","Fast"],["2x","Balanced"],["3x","Sharp, slower"]]}],
 faq:[["Where do I get a PDF from a camera?","Use Scan to PDF."]],
 related:["scan-pdf","pdf-grayscale","pdf-rotate-custom","pdf-crop"]};

TOOL_DOCS["pdf-rtf"]={
 lead:"Turn the text of a PDF into an RTF file that Word, WordPad, Pages and LibreOffice open. Lines are rebuilt from the page, and page breaks, accents and symbols are kept.",
 steps:["Choose a PDF.","Run the tool.","Download the .rtf file."],
 tips:["RTF opens almost everywhere.","Use PDF to DOCX if you prefer the .docx format."],
 traps:["Text only: no fonts, tables or images.","Scanned PDFs have no text."],
 cheat:[{t:"Word-processor exports",c:["Format","Tool"],r:[["RTF","pdf-rtf"],["DOCX","pdf-to-docx"],["Plain text","pdf-text"]]}],
 faq:[["Are page breaks kept?","Yes."]],
 related:["pdf-to-docx","pdf-word","pdf-text","pdf-markdown"]};

TOOL_DOCS["odf-pdf"]={
 lead:"Convert a LibreOffice or OpenOffice file (.odt, .ods or .odp) to PDF without uploading it. Text keeps headings and lists, sheets become table rows and slides get one page each.",
 steps:["Choose an .odt, .ods or .odp file.","Run the tool.","Download the PDF."],
 tips:["Good for quick text copies.","Export from LibreOffice for full fidelity."],
 traps:["Text only: images, charts and exact fonts are not carried over.","Other formats such as .docx use their own tools."],
 cheat:[{t:"OpenDocument types",c:["Extension","Content","Output"],r:[[".odt","Text document","Headings and lists"],[".ods","Spreadsheet","Aligned table rows"],[".odp","Presentation","One page per slide"]]}],
 faq:[["Which tool handles Word files?","Word (DOCX) to PDF."]],
 related:["docx-pdf","xlsx-pdf","pptx-pdf","md-pdf"]};

TOOL_DOCS["md-pdf"]={
 lead:"Turn a Markdown file into a clean A4 PDF with headings, lists, quotes, code blocks and simple tables, entirely on your device. Links print as text plus address, images as a short note.",
 steps:["Choose a .md, .markdown or .txt file.","Press the run button.","Download the PDF, named after your file, and check tables and code blocks on the first pages."],
 tips:["Use the Markdown Editor for a live preview while you write, then convert the saved file here.","Worked example: a fictional notes.md with one level 1 heading, two level 2 headings, a five-item list and a code block becomes an A4 PDF with the title at 20 pt, section headings at 15 pt and body text at 11 pt.","Keep tables narrow. Column widths cap at 22 characters, and longer cell text is cut with a tilde."],
 traps:["Heading levels past three all render at the level 3 size, so deep outlines flatten visually.","Bold, italic and inline code markers are stripped to plain text rather than styled.","Symptom: 'The file is empty.' Cause: the chosen file holds no text, or only spaces. Fix: save the Markdown with content and choose that file again.","Symptom: characters show as question marks in the PDF. Cause: they sit outside Latin-1, which the built-in fonts cannot draw. Fix: replace those characters with plain equivalents before converting."],
 cheat:[{t:"Markdown handled",c:["Syntax","Result"],r:[["# Heading","Level 1, 20 pt"],["## Heading","Level 2, 15 pt"],["- item or 1. item","Bulleted list item"],["> quote","Indented grey quote"],["Code fence","Courier block, hard-wrapped"],["Table rows","Courier rows joined with bars"]]}],
 faq:[["Which Markdown features survive conversion?","Headings, paragraphs, lists, quotes, code fences, horizontal rules and simple pipe tables. Links print as their text followed by the address in brackets, and images become an image note with the alt text."],
["Markdown to PDF or Text to PDF: which one?","Use this tool when headings and lists should look like a document. Text to PDF keeps plain lines exactly as typed, with no styling, which suits logs and raw exports."],
["What layout does the PDF use?","A4 portrait with 56 pt margins, Helvetica body text at 11 pt, headings in bold at 20, 15 and 12.5 pt, and Courier for code and table rows. There are no page numbers."],
["Can I go the other way, PDF to Markdown?","Yes, PDF to Markdown reads a PDF text layer and guesses headings from font sizes. A round trip gives clean structure, not the original file back word for word."],
["Is my Markdown uploaded?","No. The file is read and laid out inside your browser, and the PDF downloads locally. Drafts and private notes stay on the device throughout the conversion."]],
 related:["pdf-markdown","text-pdf","json-to-pdf","docx-pdf"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Sejda","vs-sejda"]]};

TOOL_DOCS["pdf-replace-text"]={
 lead:"Find a word, name, date or number in a PDF and put new text in its place. The old text is covered and the new text drawn on top, with an option to rebuild pages as images.",
 steps:["Choose a PDF.","Enter the text to find and the replacement.","Optionally tick Match case and the rebuild-as-images option.","Run and download."],
 tips:["Leave the replacement empty to white the text out.","Tick the image rebuild option so the old text is truly gone."],
 traps:["Without the image rebuild, the old text remains in the file under the cover.","It works on PDFs with a text layer, one line fragment at a time."],
 cheat:[{t:"Options",c:["Setting","Effect"],r:[["Match case","Exact capitalisation only"],["Rebuild pages as images","Old text removed, text unselectable"],["Empty replacement","Whites out the text"]]}],
 faq:[["Is this real editing?","It covers and overlays text. For redaction use Secure PDF Redaction."]],
 related:["pdf-secure-redact","pdf-redact","pdf-editor","pdf-studio"]};

TOOL_DOCS["doc-data-extractor"]={
 lead:"Pull key fields from an invoice, receipt or statement, as PDF or photo: number, dates, totals, tax, currency, emails, phones, GSTIN or IBAN and likely line items, as a table and CSV.",
 steps:["Choose a PDF or an image.","Run the tool. Scans use OCR.","Check every value in the table.","Download the CSV."],
 tips:["Use a clear, upright photo for the best OCR.","Verify totals against the original."],
 traps:["Extraction is pattern-based, so check every value.","Unusual layouts may miss fields or line items."],
 cheat:[{t:"Fields looked for",c:["Field","Examples"],r:[["Invoice number and dates","Invoice number, issue and due dates"],["Totals and tax","Subtotal, tax, grand total"],["Currency","Symbols and codes"],["Identifiers","GSTIN, IBAN"],["Contacts","Emails, phones"]]}],
 faq:[["Can it handle scans?","Yes, it uses OCR when there is no text layer."]],
 related:["pdf-tables","pdf-text","aadhaar-pan","pdf-json"]};

TOOL_DOCS["pdf-wordcount"]={
 lead:"Count words, characters and reading time for a whole PDF and per page, from its text layer. It is the PDF counterpart of a text counter.",
 steps:["Choose a PDF.","Run the tool.","Read the totals and the per-page list."],
 tips:["Reading time assumes 200 words per minute.","Use it to size a document before summarising or splitting text."],
 traps:["Scanned PDFs have no text layer, so counts will be zero or near zero.","Counts depend on how the PDF stores its text."],
 cheat:[{t:"Reading time at 200 words per minute",c:["Words","Minutes"],r:[["1,000","5"],["2,000","10"],["5,000","25"],["10,000","50"]]}],
 faq:[["Why is the count zero?","The PDF is probably a scan with no text layer."]],
 related:["pdf-text","pdf-json","text-splitter","pdf-info"]};

TOOL_DOCS["pdf-tiff"]={
 lead:"Convert PDF pages to TIFF images for print, archive and fax workflows, with colour, grey or black-and-white output at 150, 300 or 600 DPI and LZW, Deflate or CCITT Group 4 compression.",
 steps:["Choose a PDF.","Pick Colour, Grey or Black and white, then a sharpness in DPI.","Pick compression and one multipage TIFF or a ZIP of single pages.","Optionally type a page list like 2,4-6, then convert and download."],
 tips:["300 DPI is the usual print setting; 150 DPI keeps email attachments small.","CCITT Group 4 makes very small black-and-white files and suits scanned text.","Deflate is lossless and usually smaller than LZW for colour pages."],
 traps:["600 DPI pages are large and slow; the tool refuses pages that are too big for the tab.","CCITT Group 4 stores black and white only, so colour pages are thresholded when it is chosen.","TIFF pages are pictures, so text in them is not selectable."],
 cheat:[{t:"Choosing settings",c:["Need","Colour","Compression"],r:[["Print or archive","Colour or Grey","LZW or Deflate"],["Scanned text or fax","Black and white","CCITT Group 4"],["Smallest lossless colour","Colour","Deflate"],["Opens everywhere","Any","LZW"]]}],
 faq:[["One file or many?","One multipage TIFF keeps the pages together like the PDF. The ZIP option gives one TIFF per page for systems that want single pages."]],
 related:["pdf-jpg","pdf-to-bmp","pdf-extractimg","jpg-pdf"]};

TOOL_DOCS["csv-pdf"]={
 lead:"Turn CSV files into clean, styled table PDFs with the delimiter detected for you, a header row that repeats on every page, zebra stripes and a live preview before you convert.",
 steps:["Choose one CSV, or several at once for a ZIP of PDFs.","Check the preview: rows, columns and the detected delimiter.","Adjust font size, paper, orientation and column fit if needed.","Convert and download the PDF or ZIP."],
 tips:["Wide tables switch to landscape automatically; override it in Orientation.","Numbers are right-aligned when a column is mostly numeric.","Semicolon, tab and pipe files work too; force the delimiter if detection guesses wrong."],
 traps:["Characters outside Latin-1 become question marks in the PDF, because the built-in font cannot draw them.","Very wide tables still fit the page, but text wraps a lot; A3 paper or a smaller font helps."],
 cheat:[{t:"Delimiter detection",c:["File style","Detected as"],r:[["a,b,c","Comma"],["a;b;c","Semicolon"],["Tab separated","Tab"],["a|b|c","Pipe"]]}],
 faq:[["Can I convert several CSVs at once?","Yes. Choose several files and each becomes its own PDF inside one ZIP. A file that cannot be read is named in the result and the rest still convert."]],
 related:["pdf-tables","csv-studio","xlsx-pdf","csv-html"]};

TOOL_DOCS["pdf-to-epub"]={
 lead:"Turn a text PDF into a reflowable EPUB ebook with chapters, a contents page and an optional cover, ready for Kindle, Kobo and phone reading apps.",
 steps:["Choose a PDF with selectable text.","Keep Chapters on Automatic, or pick one chapter per page or a single chapter.","Check the title and author, and the cover option.","Convert and download the EPUB."],
 tips:["Automatic chapters use the PDF bookmarks when they exist, else large heading lines.","Send the EPUB to a Kindle with Send to Kindle, or open it in Apple Books or Google Play Books."],
 traps:["Scanned PDFs have no text to reflow; the tool flags them and points to OCR instead of making an empty book.","Page layout, tables and pictures inside the text do not carry over; the words reflow to the reader screen."],
 cheat:[{t:"Chapter choices",c:["Choice","Split at"],r:[["Automatic","Bookmarks, else large headings"],["One chapter per page","Every page"],["One single chapter","No split"]]}],
 faq:[["Is this the same as EPUB to PDF?","No. This tool makes an EPUB from a PDF. The EPUB to PDF tool goes the other way."]],
 related:["pdf-epub","pdf-text","ocr-search-pdf","pdf-word"]};

/* Parity Batch 4: privacy/security guides */
TOOL_DOCS["pdf-privacy-scan"]={
 lead:"Before you share a PDF, see what travels with it. The scanner checks metadata, embedded files, JavaScript and open actions, links, filled form fields, hidden layers, white or tiny hidden text, and GPS markers from embedded photos, then scores the risk 0-100 with findings worst-first and one-click fixes.",
 steps:["Choose the PDF you are about to share.","Press Scan for privacy risks and read the score and findings.","Use a fix button (Sanitize, Clear metadata, Flatten, Auto-Redact) - the same file is carried into that tool.","Re-scan the cleaned copy to confirm the score drops."],
 tips:["A score under 15 with only link findings is normal for a document you made yourself.","Filled form values and embedded files are the two findings people most often miss.","Worked example: metadata (10) plus a filled form field (18) scores 28, medium risk - flatten or sanitize, then re-scan."],
 traps:["A clean score means nothing was found by these checks, not a guarantee: markers inside compressed object streams can be missed.","GPS is reported only where markers are detectable; EXIF without GPS markers is flagged for a manual check of source photos.","Symptom: 'This PDF is password-protected.' Cause: a real open password is set. Fix: unlock it first with its password, then scan the unlocked copy."],
 cheat:[{t:"Score bands",c:["Score","Meaning"],r:[["0","Nothing found by these checks"],["1-14","Low risk"],["15-39","Medium risk"],["40-69","High risk"],["70-100","Critical risk"]]}],
 faq:[["Does the scan change my file?","No. It only reads. Cleaning happens in the fix tools, which produce a new copy; your original is untouched."],
["What is hidden text?","Words drawn in white, with an invisible rendering mode, under 3pt, or outside the page box. You cannot see them, but anyone can extract them."],
["Why did my own PDF score points for metadata?","Title, author, creator and producer fields identify you and your tools. Clear them before sharing outside your team."]],
 related:["pdf-sanitize","pdf-metadata","auto-redact-pii","pdf-redaction-check","pdf-flatten"]};
TOOL_DOCS["pdf-redaction-check"]={
 lead:"Prove a redaction worked before you send it. The checker detects black boxes and redaction annotations, tests whether text under them is still extractable, and flags leftover metadata, attachments, scripts and annotations, with a PASS, FAIL or INCONCLUSIVE verdict and per-page findings.",
 steps:["Choose the already-redacted PDF.","Press Check this redaction.","Read the verdict and the per-page table. FAIL names the pages where text is still copyable.","If it fails, re-redact with Secure PDF Redaction or Auto-Redact, then check the new copy."],
 tips:["Drawing a black box over text is the classic failed redaction - the words stay underneath. This checker catches exactly that.","A picture-rebuilt redaction (no text layer) passes the extractable-text test; still eyeball every page."],
 traps:["No checker can prove pixel-level removal: text burned into a page image is beyond it.","Boxes drawn as images or unusual paths may not be detected, which gives INCONCLUSIVE rather than a false PASS.","Metadata and attachments survive page-box redaction; the checker flags them separately."],
 cheat:[{t:"Verdicts",c:["Verdict","Meaning"],r:[["PASS","No extractable text under detected boxes, no leftovers found"],["FAIL","Text under a box, an attachment, or a script is still present - do not share"],["INCONCLUSIVE","No boxes detected but a text layer remains - nothing confirmed redacted"]]}],
 faq:[["My redaction passed. Is it safe to send?","It passed the extractable-text and leftover checks. Eyeball every page as well, because pixel-level proof is beyond any checker."],
["Why INCONCLUSIVE instead of PASS?","No redaction boxes were found but text is still extractable, so there is nothing the checker can call redacted."]],
 related:["pdf-secure-redact","auto-redact-pii","pdf-privacy-scan","pdf-sanitize"]};
TOOL_DOCS["pdf-remove-restrictions"]={
 lead:"Printing, copying and editing blocks are owner-password restrictions, not real protection: the file opens for anyone and only polite readers honour the blocks. This tool diagnoses which kind of password a PDF has and removes restrictions-only protection losslessly, with no password.",
 steps:["Choose the PDF and leave the password blank.","Press Remove restrictions. Restrictions-only files come back clean, text still selectable.","If the diagnosis says a real open password is set, type the open or owner password and run again."],
 tips:["Restrictions-only is the common case for bank statements and e-books that open freely but block copying.","Only remove restrictions from files you own or are authorised to change."],
 traps:["A real open (user) password cannot be removed without knowing it; this tool cannot guess or crack passwords.","Removing restrictions does not add protection. Use Protect PDF if the file itself must be locked."],
 cheat:[{t:"Diagnosis states",c:["State","What happens"],r:[["No encryption","Nothing to remove - no copy made"],["Restrictions only","Blocks removed with no password"],["Open password set","Password required - diagnosis says so plainly"]]}],
 faq:[["What is the difference from Unlock PDF?","Unlock removes a known open password. This tool first diagnoses: restrictions-only files need no password at all, and it tells you when a real password is the blocker."],
["Is the copy lossless?","Yes. The encryption dictionary is dropped without re-rendering pages, so text, layout and metadata are preserved."]],
 related:["pdf-unlock","pdf-protect","pdf-restrict","pdf-privacy-scan"]};
TOOL_DOCS["file-hash"]={
 lead:"Fingerprint any file three ways on this device: Generate MD5, SHA-1, SHA-256, SHA-384, SHA-512 and CRC-32 with copy buttons; Verify against a pasted expected hash with the algorithm auto-detected from its length; or Compare two files byte-for-byte.",
 steps:["Pick Generate, Verify or Compare.","Choose the file. For Verify, paste the expected hash; for Compare, choose the second file too.","Press Fingerprint file and read the hashes or the match / mismatch verdict."],
 tips:["Case, spaces, colons and a 0x prefix in a pasted hash are all tolerated.","Worked example: a 64-character hash is SHA-256; 32 is MD5; 8 is CRC-32.","A mismatch with a note that another algorithm matches usually means the publisher labelled the hash wrong, not that your file is corrupt."],
 traps:["MD5, SHA-1 and CRC-32 are fine for spotting accidental corruption, not for proving a file was not tampered with - prefer SHA-256 or stronger.","Verify needs the hash for this exact file; a hash for a different version will mismatch even if both files are genuine."],
 cheat:[{t:"Hash lengths",c:["Hex characters","Algorithm"],r:[["8","CRC-32"],["32","MD5"],["40","SHA-1"],["64","SHA-256"],["96","SHA-384"],["128","SHA-512"]]}],
 faq:[["How does Verify know the algorithm?","From the length of the pasted hash - each algorithm here has a distinct length, listed in the table."],
["Compare says different but sizes match. Why?","One differing byte anywhere changes the hash. Same size does not mean same contents."]],
 related:["file-compare","file-info","hash","sri-hash"]};
