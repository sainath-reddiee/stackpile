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
 tips:["Check the thumbnails and page counts before merging so the order is right the first time.","Merged files are appended whole, so trim unwanted pages first with Delete PDF Pages."],
 traps:["Password-protected PDFs must be unlocked first (see Unlock PDF).","Bookmarks and form data from the source files may not carry over."],
 cheat:[{t:"Joining PDFs in other ways",c:["Goal","Tool"],r:[["Alternate pages of two files","pdf-altmerge"],["Front and back scans","pdf-interleave"],["Insert one file inside another","pdf-insert-pages"],["Combine images into a PDF","jpg-pdf"]]}],
 faq:[["Is there a file limit?","The tool does not state one. Very large files are limited by your browser's memory."]],
 related:["pdf-split","pdf-altmerge","pdf-insert-pages","pdf-reorder","pdf-studio"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs PDF2Go","vs-pdf2go"],["Stackpile vs Soda PDF","vs-sodapdf"]]};

TOOL_DOCS["pdf-split"]={
 lead:"Split a PDF six ways: extract a page range as one PDF, custom ranges as one file each, equal parts, every page on its own, fixed-size parts, or two halves. A live list shows the files you will get before you run it, and in Custom mode you can click Cut after on a page thumbnail to set cut points.",
 steps:["Choose a PDF.","Pick the split mode.","Range: pages such as 1-3,5. Custom: ranges such as 1-3,5,8-10, one file each, or click Cut after on thumbnails. Equal: how many parts. Parts: pages per part.","Check the live file list, then run and download each file or the ZIP."],
 tips:["Custom ranges may overlap or skip pages; each range is its own file exactly as typed.","Equal parts differ by at most one page; earlier parts get the extra page.","When a split makes several files, download each one on its own or all together as a ZIP."],
 traps:["A page number outside the document stops the split with a plain error naming the page.","The pages box is switched off for Every page and Two halves modes.","Repeating the same custom range is refused, because it would make the same file twice."],
 cheat:[{t:"Split modes",c:["Mode","Output"],r:[["Extract a page range","One PDF with those pages"],["Custom ranges","One PDF per range, plus a ZIP"],["Equal parts","N files, as equal as possible, plus a ZIP"],["Every page as its own PDF","One PDF per page, plus a ZIP"],["Fixed-size parts","One PDF per part, plus a ZIP"],["Two halves","Two PDFs, plus a ZIP of both"]]},M4_RNG],
 faq:[["Which tool splits by file size or bookmarks?","Use Split PDF by File Size or Split PDF by Bookmarks. Split by Text Search covers keyword matches."]],
 related:["pdf-chunks","pdf-split-half","pdf-split-size","pdf-split-bookmark","pdf-delete"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Soda PDF","vs-sodapdf"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["pdf-compress"]={
 lead:"Shrink a PDF either by a lossless re-save, or by re-rendering every page as a JPEG at Screen, Balanced or Press quality. The smallest honest result wins, and a bigger file is never pushed as the download.",
 steps:["Choose a PDF.","Pick a level: Lossless, Screen, Balanced or Press quality.","Press Compress PDF and compare the before and after sizes.","Download the compressed file, or keep your original if the tool says it is already optimised."],
 tips:["Try lossless first. It keeps text and images intact.","Use Screen for email and on-screen reading, Press when print quality matters."],
 traps:["Quality levels turn pages into images, so text is no longer selectable or searchable.","If nothing beats your original, the tool says so and leads with keep your original instead of a download.","Scanned PDFs barely shrink with the lossless option."],
 cheat:[{t:"Compression presets",c:["Preset","Resolution","JPEG quality"],r:[["Lossless re-save","unchanged","unchanged"],["Screen","100 DPI","55%"],["Balanced","150 DPI","72%"],["Press","220 DPI","85%"]]}],
 faq:[["Why did my file get bigger?","Re-encoding pages as images can outweigh the original, especially for text-heavy PDFs. The tool says so when it happens."]],
 related:["pdf-size-analyzer","pdf-grayscale","pdf-rasterize","pdf-split-size","pdf-info"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Smallpdf","vs-smallpdf"],["Stackpile vs PDF2Go","vs-pdf2go"]]};

TOOL_DOCS["pdf-rotate"]={
 lead:"Turn pages the right way up. See every page as a thumbnail, rotate single pages or all of them by 90, 180 or 270 degrees. The rotation is added to each page's existing rotation.",
 steps:["Choose a PDF and see its pages.","Tap Turn on single pages, or choose an angle to rotate every page.","Press Rotate and download the turned file."],
 tips:["Use 90 for pages that are sideways clockwise, 270 for the opposite direction.","For an odd angle such as 5 degrees, use Rotate PDF by Custom Degrees."],
 traps:["The button stays switched off until at least one page is turned, so an unchanged copy is never produced by accident."],
 cheat:[{t:"Rotation angles",c:["Angle","Result"],r:[["90","Quarter turn clockwise"],["180","Upside down"],["270","Quarter turn counterclockwise"]]}],
 faq:[["Can I rotate only some pages?","Yes. Tap Turn under just those pages; the angle badge shows how far each page will turn."]],
 related:["pdf-rotate-custom","pdf-studio","pdf-reorder","pdf-crop"]};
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
 steps:["Choose a PDF. For an image watermark, pick a PNG or JPG together with it.","Pick Text or Image, then set position or tiling, opacity, rotation and layer.","Optionally limit it to pages like 1,3-5.","Run and download the watermarked copy."],
 tips:["Tiling with low opacity is the hardest mark to crop out.","Behind-content marks sit under the page, so body text stays crisp. A page with a solid background can hide a behind mark, so check the copy.","For a bordered workflow label such as APPROVED, use Add a Stamp to a PDF."],
 traps:["Characters outside the standard Latin set may be dropped or substituted.","A watermark is a visual mark. The underlying page content is unchanged and can still be copied.","Behind-content copies are rebuilt page by page, so links, annotations and form fields do not carry over."],
 cheat:[{t:"Watermark choices",c:["Choice","Effect"],r:[["Text","Your words in Helvetica, Times or Courier"],["Image","A PNG or JPG logo or signature scan"],["Tile","The mark repeats across the whole page"],["Behind","Under the content; rebuilt pages, no links or fields"],["In front","Over the content; original pages untouched underneath"]]}],
 faq:[["Can I watermark only some pages?","Yes. Type pages like 1,3-5 in the Pages box, or leave it blank for every page."],["How big is an image watermark?","Its width is four times the Size value, so Size 44 gives about 176 pt wide."]],
 related:["pdf-stamp","pdf-add-image","pdf-header-footer","pdf-pagenum"]};

TOOL_DOCS["pdf-pagenum"]={
 lead:"Add page numbers in six positions with plain, Page X of Y, roman or your own template. Set the start number, leave the cover unnumbered, mirror left and right for double-sided printing, and pick the font, size and colour.",
 steps:["Choose a PDF.","Pick the position and number style. For your own template, use {n} and {total}.","Set the start number and styling, and tick Skip the first page for a cover.","Run and download the numbered copy."],
 tips:["Run it after deleting or merging pages so the totals are correct.","Roman numerals suit front matter. Run the tool twice on split parts for roman front matter plus arabic body.","For legal-style numbering with a prefix, use Bates Numbering."],
 traps:["Skip the first page still counts it, so with start 1 the second page shows 2.","The Y in X of Y is the last number shown, so starting at 5 on a 3 page file ends at 7.","Existing numbers printed in the document are not removed."],
 cheat:[{t:"Number styles",c:["Style","Page 3 of 12 shows"],r:[["Page X of Y","Page 3 of 12"],["Just the number","3"],["X of Y","3 of 12"],["Roman","iii or III"],["Your template","Whatever you type around {n}"]]}],
 faq:[["Can numbering start from another number?","Yes. Set Start numbering at, for example 5 to continue from an earlier part."]],
 related:["pdf-bates","pdf-header-footer","pdf-datestamp","pdf-toc"]};

TOOL_DOCS["pdf-sign"]={
 lead:"Add a typed signature to the last page of a PDF, with a signed-electronically date, for quick internal approvals. It is not a certificate-based digital signature.",
 steps:["Choose a PDF.","Type your name in the signature box.","Run and download signed.pdf."],
 tips:["Use it for informal approvals and sign-off copies.","Add a visible workflow label with Add a Stamp to a PDF if needed."],
 traps:["The signature is plain text drawn on the page. It has no cryptographic value.","Certificate-based signing is deliberately not offered here. Use a server or desktop signer for that."],
 cheat:[{t:"What the mark contains",c:["Item","Value"],r:[["Signature text","Your name, in italic serif"],["Position","Last page, bottom right"],["Second line","Signed electronically with today's date"]]}],
 faq:[["Is this legally binding?","The tool makes no such claim. It only draws text, so check your organisation's policy before relying on it."]],
 related:["pdf-stamp","pdf-sig-check","pdf-add-image","pdf-protect"]};

TOOL_DOCS["pdf-text"]={
 lead:"Extract all readable text from a PDF using PDF.js, locally in your browser. Useful for contracts, invoices and reports.",
 steps:["Choose a PDF.","Run the tool.","Copy or download the extracted text."],
 tips:["Run PDF Word Count to see words per page first.","Use PDF to Markdown or PDF to JSON when you want structure."],
 traps:["Scanned PDFs hold images, not text, so extraction returns little or nothing without OCR.","Reading order in multi-column layouts can be mixed up."],
 cheat:[{t:"Other text exports",c:["Format","Tool"],r:[["Markdown","pdf-markdown"],["HTML","pdf-html"],["JSON","pdf-json"],["XML","pdf-to-xml"],["Word","pdf-to-docx"],["RTF","pdf-rtf"]]}],
 faq:[["Why is the output empty?","The PDF is probably a scan. It has no text layer to read."]],
 related:["pdf-wordcount","pdf-markdown","pdf-json","pdf-tables","pdf-to-docx"]};

TOOL_DOCS["pdf-jpg"]={
 lead:"Render pages of a PDF as downloadable images in JPG, PNG or WebP. One tool covers the three formats.",
 steps:["Choose a PDF.","Pick JPG, PNG or WebP.","Run and download the images."],
 tips:["Choose PNG for crisp text and diagrams, JPG for the smallest photos, WebP for web use.","Use PDF Page Screenshot to capture just a region."],
 traps:["Only the first pages are rendered, so very long documents are not fully converted in one run.","Rendered text is part of the image and cannot be selected."],
 cheat:[{t:"Choosing a format",c:["Format","Best for","Compression"],r:[["JPG","Photos, smallest files","Lossy"],["PNG","Text, diagrams, screenshots","Lossless"],["WebP","Web pages","Lossy or lossless"]]}],
 faq:[["How do I get every page?","Use PDF to Long Image for one tall picture, or PDF to BMP, which exports all pages in a ZIP."]],
 related:["pdf-longimage","pdf-screenshot","pdf-to-bmp","pdf-extractimg","jpg-pdf"]};

TOOL_DOCS["jpg-pdf"]={
 lead:"Join JPG, PNG or WebP images into one PDF. Choose fit-to-image pages or A4 and US Letter pages with margin and orientation.",
 steps:["Choose one or more images.","Set Page (Fit image, A4 or US Letter), Orientation and Margin in millimetres.","Run and download the PDF."],
 tips:["Fit image keeps each photo's own shape, which suits mixed sizes.","On A4 or Letter the image is centred and never stretched."],
 traps:["Images are placed in the order you select them.","Formats other than JPG and PNG are drawn in as PNG pages, so the file can be larger."],
 cheat:[{t:"Page option effects",c:["Page","Behaviour"],r:[["Fit image","Page matches image size"],["A4","210 x 297 mm page, image centred"],["US Letter","216 x 279 mm page, image centred"]]},M4_SZ],
 faq:[["Which tool handles SVG, GIF or BMP?","Any Image to PDF decodes formats the browser can display."]],
 related:["pdf-anyimg","scan-pdf","pdf-add-image","pdf-merge","pdf-cbz"]};

TOOL_DOCS["pdf-info"]={
 lead:"Show a PDF's page count, title, author, creator, producer and file size without opening it elsewhere.",
 steps:["Choose a PDF.","Run the tool.","Read the details in the results panel."],
 tips:["Check the author and creator fields before sharing a file externally.","Pair it with PDF Metadata to clear or change what you find."],
 traps:["Fields shown as a dash are empty in the file, not read errors.","It does not show page sizes or the PDF version. PDF Inspector covers those."],
 cheat:[{t:"Fields reported",c:["Field","Meaning"],r:[["Pages","Number of pages"],["Title / Author","Document properties set by the creator"],["Creator","Application that made the original"],["Producer","Software that wrote the PDF"],["File size","Size in KB"]]}],
 faq:[["Where can I see page dimensions?","Use PDF Page Size and Orientation or PDF Inspector."]],
 related:["pdf-inspect","pdf-metadata","pdf-pagesizes","pdf-font-inspector"]};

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
 tips:["The count under the pages shows how many will remain before you run it.","Use Extract Odd/Even or Split PDF to keep pages rather than remove them."],
 traps:["The tool refuses to delete every page.","A page number outside the document is named in a plain error, never silently ignored."],
 cheat:[M4_RNG],
 faq:[["Is the original file changed?","No. A new file is produced for download."]],
 related:["pdf-split","pdf-reorder","pdf-remove-blank","pdf-odd-even","pdf-editor"]};

TOOL_DOCS["pdf-bates"]={
 lead:"Stamp sequential Bates numbers for legal and records work, with prefix and suffix, padding width, start number and six positions. Pick several PDFs and the sequence continues across files in picker order.",
 steps:["Choose one or more PDFs. With several, the order you pick them is the numbering order.","Set prefix, suffix, start number and number width.","Pick the position, font, size and colour.","Run and download each numbered PDF, or all of them in the ZIP."],
 tips:["Put a separator in the prefix, such as ACME-, so the number stays readable.","Set the start number to continue a set you numbered earlier.","Width 6 gives 000001. Width 4 gives 0001. Numbers wider than the width are never truncated."],
 traps:["Files are numbered in picker order, so check the result card, which lists the range each file received.","The original files are unchanged. You download numbered copies."],
 cheat:[{t:"Example output",c:["Settings","First label","Twenty-fifth label"],r:[["Prefix ACME-, width 6","ACME-000001","ACME-000025"],["Prefix ACME-, suffix -A, width 4","ACME-0001-A","ACME-0025-A"],["Start 500, width 6","000500","000524"]]}],
 faq:[["Can I continue numbering from a previous set?","Yes. Set Start number to the next number, or pick the whole set together and let the sequence run across files."]],
 related:["pdf-pagenum","pdf-header-footer","pdf-merge","pdf-datestamp"]};

TOOL_DOCS["pdf-header-footer"]={
 lead:"Add headers and footers in left, centre and right zones on every page. Any zone can hold the {page}, {pages}, {date} and {filename} tokens. Leave the cover bare, mirror zones on even pages, and pick the font, size and colour.",
 steps:["Choose a PDF.","Type into any of the six zones. Tokens like {page} are filled in per page.","Tick Leave the first page bare for a cover, or mirror zones for double-sided printing.","Run and download the stamped copy."],
 tips:["A common set is filename top left, date top right, and Page {page} of {pages} bottom centre.","Keep each zone short. Long left and right zones can meet in the middle."],
 traps:["Unsupported characters may be substituted.","The header and footer are drawn over the page. If the document already has tight margins, increase the distance from the edge or shrink the size."],
 cheat:[{t:"Tokens",c:["Token","Becomes"],r:[["{page}","This page number"],["{pages}","Total pages"],["{date}","Today, for example 11 Dec 2026"],["{filename}","The file name without .pdf"]]}],
 faq:[["Can the first page stay bare?","Yes. Tick Leave the first page bare and page numbers in tokens still count it."]],
 related:["pdf-pagenum","pdf-bates","pdf-datestamp","pdf-watermark"]};

TOOL_DOCS["pdf-metadata"]={
 lead:"Edit every metadata field a PDF carries: title, author, subject, keywords, creator, producer and the creation and modification dates. Or clear all of it, including the XMP stream, before sharing. Current values are shown first, so you edit from truth.",
 steps:["Choose a PDF and read its current metadata.","Pick Edit the fields or Clear ALL metadata.","Change any fields; emptying a field clears it. Dates use the date boxes.","Run, download, and verify with PDF Info."],
 tips:["Clear metadata before sending a file externally.","Keywords are typed comma separated, such as invoice, 2026, hyd.","The result card reads the saved file back and shows before and after per field."],
 traps:["Editing removes the XMP stream, so no stale copy of the old values rides along.","An empty date box leaves that stored date unchanged; it does not clear it.","Names or dates written inside the page content, attachments and form data are not metadata and stay untouched."],
 cheat:[{t:"Fields",c:["Field","Editable","Cleared by Clear ALL"],r:[["Title","Yes","Yes"],["Author","Yes","Yes"],["Subject / Keywords","Yes","Yes"],["Creator / Producer","Yes","Yes"],["Creation / modification dates","Yes","Reset to 1 Jan 1970"],["XMP metadata stream","Removed on save","Removed"],["Attachments, form data","No","Not touched"]]}],
 faq:[["Need a deeper clean?","Use Sanitize PDF, which also drops attachments, JavaScript and annotations."]],
 related:["pdf-info","pdf-sanitize","pdf-inspect","pdf-remove-annotations"]};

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
 lead:"Flatten a PDF in one of four named modes: Forms only bakes form values into the page, Full flatten rebuilds every page as a picture, Strip and flatten removes annotations and bakes forms, and Stealth clears identifying metadata with neutral producer and dates. Several PDFs can be flattened in one batch.",
 steps:["Choose one or more PDFs.","Pick the flatten mode; the note under the picker says what it keeps and gives up.","Run the tool.","Download each flattened file, or all of them as a ZIP."],
 tips:["Forms only is the everyday choice for a filled form you are sending out.","Full flatten is the strongest freeze; use it when nothing may be copied or edited.","The result card counts form fields and annotations before and after, read back from the copy."],
 traps:["Flattened form values can no longer be edited, in any mode.","Full flatten loses selectable and searchable text and usually makes the file bigger.","Stealth cannot remove names written inside the page content itself.","A form field with no stored appearance may show blank after flattening; check the copy."],
 cheat:[{t:"Flatten modes",c:["Mode","Forms","Annotations","Text","Metadata"],r:[["Forms only","Baked in","Kept","Selectable","Kept"],["Full flatten","Frozen as pictures","Frozen as pictures","Not selectable","Title kept"],["Strip and flatten","Baked in","Removed","Selectable","Kept"],["Stealth","Baked in","Kept","Selectable","Cleared, neutral dates"]]}],
 faq:[["Will text stay selectable?","Yes in Forms only, Strip and flatten, and Stealth. No in Full flatten, where pages are pictures."]],
 related:["pdf-formfill","pdf-remove-annotations","pdf-rasterize","pdf-sanitize"]};

TOOL_DOCS["pdf-odd-even"]={
 lead:"Keep only the odd pages or only the even pages of a PDF, useful for duplex scanning and booklet fixes.",
 steps:["Choose a PDF.","Pick Odd pages or Even pages.","Run and download odd-pages.pdf or even-pages.pdf."],
 tips:["Run it twice, once for each parity, if you need both.","Use Reverse PDF Pages to fix order after a reversed scan."],
 traps:["The tool reports an error if no pages of that parity exist."],
 cheat:[{t:"Parity",c:["Choice","Pages kept"],r:[["Odd","1, 3, 5 and so on"],["Even","2, 4, 6 and so on"]]}],
 faq:[["How do I rebuild a duplex scan?","Use Interleave Front/Back Scans with the fronts and backs files."]],
 related:["pdf-interleave","pdf-reverse","pdf-reorder","pdf-delete"]};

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
 steps:["Choose a PDF.","Run the tool.","Download the .docx."],
 tips:["Best for text-heavy files you want to re-edit.","Proofread the result against the PDF."],
 traps:["PDF stores positioned glyphs, not paragraphs, so layout is lost.","Scanned PDFs have no text layer: the tool flags them and points you to OCR instead of making an empty file."],
 cheat:[{t:"Machine-readable alternatives",c:["Format","Tool"],r:[["Plain text","pdf-text"],["JSON","pdf-json"],["XML","pdf-to-xml"],["CSV tables","pdf-tables"],["Another Word export","pdf-to-docx"]]}],
 faq:[["Is there a PDF to Excel option?","No. Use Extract Tables from PDF for CSV, which is reviewable before use."]],
 related:["pdf-to-docx","pdf-text","pdf-rtf","pdf-tables","pdf-markdown"]};

TOOL_DOCS["docx-pdf"]={
 lead:"Turn a .docx into a PDF on your device, built from the document paragraphs as text only. Fonts, tables, images and exact layout are not preserved.",
 steps:["Choose a .docx file.","Run the tool.","Download the PDF."],
 tips:["Good for quick, text-only copies of a document.","For exact fidelity, export a PDF from Word itself."],
 traps:["Fonts, tables, images and exact layout are not preserved.","Characters outside Latin-1 are dropped."],
 cheat:[{t:"Output profile",c:["Setting","Value"],r:[["Page","A4"],["Font","Helvetica"],["Content","Paragraph text only"]]}],
 faq:[["Does it keep headings?","Only as text. Styles are not applied."]],
 related:["docx-text","xlsx-pdf","pptx-pdf","odf-pdf","md-pdf"]};

TOOL_DOCS["xlsx-pdf"]={
 lead:"Turn the first worksheet of an .xlsx into a PDF table on your device. Values are read with JSZip and drawn with pdf-lib.",
 steps:["Choose an .xlsx file.","Run the tool.","Download the PDF."],
 tips:["Keep the worksheet narrow, since wide sheets are harder to fit.","Use XLSX to CSV if you need the data rather than a printout."],
 traps:["Values only: no formatting, charts or merged cells.","Formulas show their cached values, and long cell text is truncated to fit the page."],
 cheat:[{t:"What is kept",c:["Item","Kept"],r:[["Cell values","Yes"],["Formulas","Cached value shown"],["Formatting, charts, merged cells","No"],["Other sheets","No"]]}],
 faq:[["Why is some text cut off?","Long cell text is truncated so each row fits on the page."]],
 related:["xlsx-csv","docx-pdf","pptx-pdf","json-to-pdf"]};

TOOL_DOCS["pdf-split-text"]={
 lead:"Keep only the pages that contain a search term, such as invoices mentioning a vendor or contract clauses. Text is read via PDF.js and pages are cut via pdf-lib.",
 steps:["Choose a PDF.","Enter the text to look for in Keep pages containing.","Run and download the matching pages."],
 tips:["Letter case is ignored, so exact casing does not matter.","Use a distinctive phrase to avoid matching unrelated pages."],
 traps:["Scanned pages have no text layer, so they will not match.","Text split across lines can fail to match a long phrase."],
 cheat:[{t:"Choosing a splitter",c:["Goal","Tool"],r:[["Pages containing a word","pdf-split-text"],["By chapter bookmarks","pdf-split-bookmark"],["Fixed page count","pdf-chunks"],["Page ranges","pdf-split"]]}],
 faq:[["What if nothing matches?","The tool reports no matching pages and produces no file."]],
 related:["pdf-split","pdf-split-bookmark","pdf-chunks","pdf-text"]};

TOOL_DOCS["pdf-nup"]={
 lead:"Put 2, 4, 6, 8, 9 or 16 pages on each sheet, or use a custom columns by rows grid, on A4 or US Letter in portrait or landscape. Margins, spacing between pages, an optional border and the reading order are yours to set.",
 steps:["Choose a PDF.","Pick pages per sheet, or Custom grid and set columns and rows.","Pick paper, orientation, margin, spacing, reading order and border.","Optionally list the pages to include, then run and download."],
 tips:["4 or 6 per sheet suits slide handouts; 9 or 16 suits contact sheets.","Down-then-across order helps when sheets will be cut into columns.","For fold-and-staple booklets use PDF Booklet instead."],
 traps:["Pages are scaled down to fit their cells, so small text gets smaller still.","A grid with big margins on small paper is refused plainly rather than producing unreadable sheets.","Only the pages you list are included when the pages box is filled."],
 cheat:[{t:"Preset grids",c:["Per sheet","Grid","Auto orientation"],r:[["2","2 x 1","Landscape"],["4","2 x 2","Portrait"],["6","2 x 3","Portrait"],["8","2 x 4","Portrait"],["9","3 x 3","Portrait"],["16","4 x 4","Portrait"]]}],
 faq:[["What reading order do I get?","Across then down by default: 1 2 3 on the first row. Switch to down then across for column order."]],
 related:["pdf-booklet","pdf-resize","pdf-posterize","pdf-margins"]};

TOOL_DOCS["pdf-crop"]={
 lead:"Crop PDF pages three ways: drag a box on the first-page preview, type a margin for each side in points, or auto-crop the white space around the content. Apply it to all pages, odd or even pages, or a page range.",
 steps:["Choose a PDF.","Drag on the preview to draw the area to keep, or type left, right, top and bottom margins.","Or switch to Auto-crop white space and set the breathing room to keep.","Pick which pages it applies to, run, and download."],
 tips:["72 points equal one inch, so 36 is half an inch.","Auto-crop is made for scans with big white borders; blank pages are left alone and named in the result.","Odd and even scopes help when facing pages have different gutters."],
 traps:["Margins that would leave under 50 points of page are refused, naming the page.","Cropping sets the visible page box; the trimmed area can still exist inside the file."],
 cheat:[{t:"Margin conversion",c:["Points","Inches","Millimetres"],r:[["18","0.25","6.4"],["36","0.5","12.7"],["54","0.75","19.1"],["72","1","25.4"]]}],
 faq:[["Can I add margins instead?","Yes, use Add Margins to PDF."]],
 related:["pdf-margins","pdf-resize","pdf-divide","pdf-scanclean"]};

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
 steps:["Choose a PDF.","Optionally set a page list, a minimum size and the save format.","Run the tool and download images one by one or as the ZIP."],
 tips:["Use PDF to Image if you want the pages themselves as pictures.","Keep Remove duplicates on when a logo repeats on every page.","The minimum-size filter drops icons and spacers in one pass."],
 traps:["Vector art and some compressed formats cannot be returned as pixels. The tool tells you when it finds none.","Up to 200 images are kept per run; the result says how many more were found so a page range can reach them."],
 cheat:[{t:"Choosing an image tool",c:["Need","Tool"],r:[["Embedded pictures","pdf-extractimg"],["Whole pages as images","pdf-jpg"],["One page region","pdf-screenshot"],["One tall image","pdf-longimage"]]}],
 faq:[["Why did it find nothing?","The page graphics may be vectors or text rather than embedded images."]],
 related:["pdf-jpg","pdf-screenshot","pdf-size-analyzer","pdf-colorspace"]};

TOOL_DOCS["pdf-reorder"]={
 lead:"Put pages in a new order. Drag the page thumbnails, use the arrow buttons, or type the order; pages you leave out of a typed order keep their relative order at the end.",
 steps:["Choose a PDF and see its pages.","Drag pages into place, or type the new order, for example 3,1,2.","Press Reorder pages and download the reordered file."],
 tips:["List only the pages you want to move to the front.","Use Reverse PDF Pages to flip the whole order."],
 traps:["A duplicate or out-of-range page number stops the reorder with a plain error naming it.","It reorders but never deletes. Use Delete PDF Pages to remove."],
 cheat:[{t:"Examples for a 5-page file",c:["Order entered","Result"],r:[["3,1,2","3, 1, 2, 4, 5"],["5","5, 1, 2, 3, 4"],["2,1","2, 1, 3, 4, 5"]]}],
 faq:[["Can I duplicate a page?","Use Duplicate PDF Pages for repeats."]],
 related:["pdf-reverse","pdf-delete","pdf-duplicate","pdf-studio"]};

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
 lead:"Re-page a PDF onto A4, US Letter, A3, A5, US Legal or a custom size in points. Scale each page to fit the new sheet, or keep its real size and pad it with white space.",
 steps:["Choose a PDF.","Pick a paper size, or Custom size and type width and height in points.","Pick Scale to fit or Keep size and pad.","Run and download the resized file."],
 tips:["Use it to unify mixed page sizes before printing.","Pad mode suits adding print margins without shrinking the content.","Check small text after scaling a large page down."],
 traps:["Aspect ratio is kept in scale mode, so pages with a different shape get white bands.","Pad mode cannot shrink: a page bigger than the sheet stops the run, naming the page, instead of being cropped."],
 cheat:[M4_SZ],
 faq:[["Is content cropped?","No. Scale mode fits and centres; pad mode adds white space. Neither crops."]],
 related:["pdf-pagesizes","pdf-margins","pdf-crop","pdf-nup","pdf-posterize"]};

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
 lead:"Convert a PDF's text layer to Markdown, guessing headings from font sizes. It is the client-side take on AI PDF-to-Markdown tools.",
 steps:["Choose a PDF.","Run the tool.","Copy or download the Markdown."],
 tips:["Proofread headings, since they are inferred from font size.","Useful for preparing documents for notes or LLM prompts."],
 traps:["Tables and multi-column layouts will not survive.","Scanned PDFs have no text layer."],
 cheat:[{t:"Markdown basics",c:["Syntax","Result"],r:[["# Title","Heading level 1"],["## Section","Heading level 2"],["- item","Bullet"],["**bold**","Bold text"]]}],
 faq:[["Can I turn the Markdown back into a PDF?","Yes, with Markdown to PDF."]],
 related:["md-pdf","pdf-html","pdf-text","pdf-json"]};

TOOL_DOCS["pdf-interleave"]={
 lead:"Merge two PDFs page by page, fronts 1, backs 1, fronts 2, backs 2, for single-sided scanners. If the backs came off the stack in reverse, choose the reversed option.",
 steps:["Pick the fronts file and the backs file together.","Choose Backs order: As scanned or Reversed.","Run and download interleaved.pdf."],
 tips:["Select the fronts file first, then the backs file.","Check page 1 and 2 of the result to confirm the order."],
 traps:["The tool needs two PDFs and errors with one.","If one file is longer, its extra pages follow at the end."],
 cheat:[{t:"Backs order",c:["Option","Backs used as"],r:[["As scanned","1, 2, 3 and so on"],["Reversed","last page first"]]}],
 faq:[["How is this different from Alternate Merge?","Interleave can reverse the backs. Alternate Merge simply alternates two files."]],
 related:["pdf-altmerge","pdf-reverse","pdf-odd-even","pdf-merge"]};

TOOL_DOCS["pdf-booklet"]={
 lead:"Impose pages onto A4 landscape sheets, two per side, in booklet order. Print double-sided, fold the stack, and the pages read in sequence.",
 steps:["Choose a PDF.","Run the tool.","Print booklet.pdf double-sided, flip on the short edge, then fold."],
 tips:["Page count pads to a multiple of four with blanks.","Check your printer's flip setting with a test sheet."],
 traps:["Each page is scaled to a half sheet, so small text gets smaller.","Very long documents make thick, hard-to-fold booklets."],
 cheat:[{t:"Sheet layout",c:["Item","Value"],r:[["Sheet","A4 landscape, 842 x 595 pt"],["Pages per side","2"],["Padding","Blank pages up to a multiple of 4"],["Example, 8 pages: side 1","8 | 1"],["Example, 8 pages: side 2","2 | 7"]]}],
 faq:[["What about n-up handouts?","Use PDF N-up, which keeps reading order."]],
 related:["pdf-nup","pdf-resize","pdf-reorder","pdf-posterize"]};

TOOL_DOCS["pdf-formfill"]={
 lead:"List a PDF's fillable AcroForm fields, then fill text fields and checkboxes using name=value lines.",
 steps:["Choose a PDF and run with the box empty to list fields.","Type one field-name=value per line.","Run again and download filled-form.pdf."],
 tips:["Copy field names exactly as listed.","Flatten the result if you want to lock the values."],
 traps:["Flat or scanned PDFs have no fields, and the tool errors.","Only text fields and checkboxes are handled."],
 cheat:[{t:"Fill syntax",c:["Line","Effect"],r:[["name=Asha","Sets a text field"],["agree=yes","Checks a checkbox"],["agree=no","Unchecks it"]]},{t:"Checkbox true values",c:["Accepted","Meaning"],r:[["true, yes, on, 1","Checked"],["anything else","Unchecked"]]}],
 faq:[["How do I create a form?","Use Fillable PDF Form Creator."]],
 related:["pdf-form-creator","pdf-flatten","pdf-editor","pdf-studio"]};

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
 steps:["Choose a PDF.","Enter the text to black out.","Run and download the result."],
 tips:["Use Secure PDF Redaction for sensitive content.","Test that the text cannot be selected or searched before sharing."],
 traps:["The original text can still be recovered from the file. Never use this for legal or sensitive redaction.","Only exact text matches are covered."],
 cheat:[{t:"Choosing a redaction tool",c:["Tool","Is the text removed?"],r:[["pdf-redact","No, covered only"],["pdf-secure-redact","Yes, pages rebuilt as images"],["pdf-rasterize","Yes, everything becomes pixels"]]}],
 faq:[["How do I truly redact?","Use Secure PDF Redaction, which rebuilds pages as images."]],
 related:["pdf-secure-redact","pdf-rasterize","pdf-replace-text","aadhaar-pan"]};

TOOL_DOCS["pdf-repair"]={
 lead:"Recover a mildly damaged PDF by writing its pages into a fresh file, which fixes broken cross-reference tables and bad offsets.",
 steps:["Choose the damaged PDF.","Run the tool.","Download the rebuilt file."],
 tips:["Open the result and check every page.","Keep the original in case the repair loses content."],
 traps:["Severe corruption is beyond a browser, and the tool says so when it cannot open the file.","Form fields and bookmarks may not survive."],
 cheat:[{t:"Typical damage",c:["Symptom","Fixable here"],r:[["Broken cross-reference table","Often"],["Bad object offsets","Often"],["Truncated download","Rarely"],["Encrypted with unknown password","No"]]}],
 faq:[["A file will not open at all. What now?","Try re-downloading it, then try a desktop repair tool."]],
 related:["pdf-inspect","pdf-sanitize","pdf-unlock","pdf-info"]};

TOOL_DOCS["pdf-unlock"]={
 lead:"Enter a PDF's open password and get back an unencrypted copy. It uses qpdf compiled to WebAssembly and cannot crack or guess a password.",
 steps:["Choose the protected PDF.","Enter the open password.","Run and download the unlocked file."],
 tips:["The primary path is lossless, so text and layout are preserved.","Only unlock files you are entitled to open."],
 traps:["If qpdf cannot load, a fallback rebuilds pages as images, and text is no longer selectable.","A forgotten password cannot be recovered."],
 cheat:[{t:"Password tools",c:["Task","Tool"],r:[["Add an open password","pdf-protect"],["Change a password","pdf-changepw"],["Set permissions","pdf-restrict"],["Remove a known password","pdf-unlock"]]}],
 faq:[["Is the file uploaded?","No. The password and file stay on your device."]],
 related:["pdf-protect","pdf-changepw","pdf-restrict","pdf-repair"]};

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
 steps:["Choose a PDF.","Enter a user (open) password and an optional owner password.","Pick AES-256 or AES-128.","Run and download the protected PDF."],
 tips:["Use AES-256 unless an older reader needs AES-128.","Store the password separately from the file."],
 traps:["qpdf WASM, about 1.3 MB, is fetched once from a CDN.","A forgotten password cannot be recovered."],
 cheat:[{t:"Encryption options",c:["Option","Notes"],r:[["AES-256","Recommended"],["AES-128","For older readers"],["User password","Needed to open the file"],["Owner password","Optional, controls permissions"]]}],
 faq:[["Is the file uploaded?","The tool says the file and password never leave your device."]],
 related:["pdf-changepw","pdf-restrict","pdf-unlock","file-encrypt"]};

TOOL_DOCS["pdf-changepw"]={
 lead:"Replace a PDF's passwords: enter the current open password and get the same document re-encrypted with new passwords, with content and layout preserved exactly.",
 steps:["Choose the PDF.","Enter the current password.","Enter a new user password and optional owner password.","Run and download."],
 tips:["Use a new, strong password and store it safely.","Verify the new file opens before deleting the old one."],
 traps:["It cannot recover a forgotten password.","The current password is required."],
 cheat:[{t:"Password tools",c:["Task","Tool"],r:[["Add protection","pdf-protect"],["Change passwords","pdf-changepw"],["Remove protection","pdf-unlock"],["Limit printing or copying","pdf-restrict"]]}],
 faq:[["Is it local?","Yes, qpdf WebAssembly runs on your device."]],
 related:["pdf-protect","pdf-unlock","pdf-restrict","encrypt-text"]};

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
 steps:["Choose a PDF.","Enter overlay text, the pages (all, 1 or 1-3), the position and the font size.","Optionally list pages to delete.","Run and download edited.pdf."],
 tips:["Use Diagonal for a draft mark and Top or Bottom for notes.","Give it overlay text, pages to delete, or both."],
 traps:["Existing text is stored as positioned glyphs, so it cannot be edited in place.","The tool errors if you give it nothing to do, or ask to delete every page."],
 cheat:[{t:"Settings",c:["Setting","Choices"],r:[["Pages","all, 1, 1-3"],["Position","Top centre, Bottom centre, Diagonal"],["Font size","6 to 72 pt"],["Delete pages","for example 2,4-5"]]}],
 faq:[["Where can I change existing wording?","Replace Text in PDF covers simple find-and-replace."]],
 related:["pdf-replace-text","pdf-studio","pdf-annotator","pdf-delete","pdf-watermark"],compare:[["Stackpile vs Soda PDF","vs-sodapdf"],["Stackpile vs PDF24","vs-pdf24"]]};

TOOL_DOCS["pdf-studio"]={
 lead:"An all-in-one local PDF workspace: organise pages, edit and annotate, fill forms, add signatures and stamps, and securely redact, with session recovery.",
 steps:["Add PDFs or images, or try the demo.","Organise pages in step 1: reorder, rotate, duplicate or extract.","Edit and annotate in step 2.","Use Secure Redact in step 3, then download the finished PDF."],
 tips:["Resume session restores your last work if the tab closed.","Secure Redact rebuilds only redacted pages as images."],
 traps:["Secure Redact turns affected pages into images with no selectable text.","A discarded session cannot be restored."],
 cheat:[{t:"Studio stages",c:["Stage","What it does"],r:[["1. Organize Pages","Combine, reorder, rotate, duplicate, extract"],["2. Edit and Annotate","Text, highlights, form fill, signatures, stamps"],["3. Secure Redact","Burn redactions into selected pages"]]}],
 faq:[["Is anything uploaded?","The tool says it is 100% local."]],
 related:["pdf-editor","pdf-secure-redact","pdf-merge","pdf-annotator","pdf-reorder"],compare:[["Stackpile vs iLovePDF","vs-ilovepdf"],["Stackpile vs Smallpdf","vs-smallpdf"],["Stackpile vs Sejda","vs-sejda"]]};

TOOL_DOCS["pdf-annotator"]={
 lead:"Add a highlight band, an outline box or a margin note to one page at the position you give, in points from the bottom left. The result is saved as a new file.",
 steps:["Choose a PDF and the annotation type.","Enter page, X, Y, width and height.","For a note, enter the text.","Run and download annotated.pdf."],
 tips:["A4 is 595 x 842 points, with the origin at the bottom left.","Use PDF Studio for click-and-place annotation."],
 traps:["The marks are drawn on the page, not editable annotation objects.","The tool errors if the page number does not exist."],
 cheat:[{t:"Annotation types",c:["Type","Look"],r:[["Highlight band","Translucent yellow rectangle"],["Outline box","Red rectangle border"],["Margin note","Pale yellow label with your text"]]},M4_SZ],
 faq:[["What are the defaults?","X 48, Y 700, width 300 and height 16, on page 1."]],
 related:["pdf-studio","pdf-editor","pdf-stamp","pdf-remove-annotations"]};

TOOL_DOCS["pdf-secure-redact"]={
 lead:"Real redaction: pages are rasterised at 200 DPI, black boxes are burned into the pixels over the text you name, and the PDF is rebuilt as image-only so the text is gone.",
 steps:["Choose a PDF.","Enter the text to permanently redact.","Run and download the redacted PDF.","Open it and confirm the text is gone."],
 tips:["Test by trying to select or search the redacted words.","Keep the original in a safe place."],
 traps:["The whole text layer is lost, so nothing stays selectable or searchable.","Quality is 200 DPI and the file gets bigger."],
 cheat:[{t:"Redaction compared",c:["Tool","Result"],r:[["pdf-redact","Visual box, text remains"],["pdf-secure-redact","Text removed, pages become images"]]}],
 faq:[["Can I OCR it afterwards?","Do that on a non-sensitive copy only."]],
 related:["pdf-redact","pdf-rasterize","pdf-studio","aadhaar-pan"]};

TOOL_DOCS["pdf-pptx"]={
 lead:"Convert a PDF to a PowerPoint file with one text slide per page, built locally as a real .pptx. Slides carry text as title plus bullets only.",
 steps:["Choose a PDF.","Run the tool.","Download the .pptx."],
 tips:["Best for pulling the outline of a text-heavy PDF into slides.","Rework the design in PowerPoint."],
 traps:["Layout, images, tables and positioning are not faithful.","Scanned PDFs yield no text."],
 cheat:[{t:"Conversions out of PDF",c:["Target","Tool"],r:[["PowerPoint","pdf-pptx"],["Word","pdf-to-docx"],["RTF","pdf-rtf"],["Plain text","pdf-text"]]}],
 faq:[["Do images carry over?","No."]],
 related:["pptx-pdf","pdf-to-docx","pdf-text","pdf-markdown"]};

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
 lead:"Split a PDF at its top-level bookmarks, producing one PDF per chapter or section, named from the bookmark titles and delivered with a ZIP. Pages before the first bookmark are kept as a first part unless you choose to attach or leave them out.",
 steps:["Choose a PDF with bookmarks.","Choose what happens to pages before the first bookmark.","Run the tool.","Download each section, or all of them as the ZIP."],
 tips:["Use PDF Bookmarks to check or write the outline first.","Keep the pre-bookmark pages as a first part when the cover and contents matter."],
 traps:["If the PDF has no bookmarks, the tool says so and points you at split-by-text.","Only top-level bookmarks define the splits.","Leaving pre-bookmark pages out is warned about in the result; they are in none of the files."],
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
 lead:"Split a PDF into sequential parts that each stay under a target size in MB, for email limits and upload caps. Parts are packed page by page.",
 steps:["Choose a PDF.","Enter the target size per part in MB.","Run and download each part."],
 tips:["Leave some margin under the real limit.","The result shows pages and size for each part."],
 traps:["A single page larger than the target ships on its own and is flagged.","A target of zero or less is rejected."],
 cheat:[{t:"Typical limits",c:["Use","Common limit"],r:[["Email attachments","about 20 to 25 MB"],["Many upload forms","varies, check yours"]]}],
 faq:[["Can I shrink instead?","Try Compress PDF first."]],
 related:["pdf-compress","pdf-chunks","pdf-split","pdf-size-analyzer"]};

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
 steps:["Pick the main PDF, and optionally a second PDF, in the same picker.","Enter the page to insert after (0 = before page 1, blank = at the end).","Run and download inserted.pdf."],
 tips:["Pick only one file to insert a blank page.","The blank page matches the size of the neighbouring page."],
 traps:["The position must be between 0 and the page count.","With two files, the first is the main document."],
 cheat:[{t:"Position values",c:["Value","Insert where"],r:[["0","Before page 1"],["3","After page 3"],["blank","At the end"]]}],
 faq:[["Can I add a whole document in the middle?","Yes, pick it as the second file."]],
 related:["pdf-merge","pdf-altmerge","pdf-reorder","pdf-toc"]};

TOOL_DOCS["pdf-add-image"]={
 lead:"Place an image, such as a logo, stamp graphic or signature scan, at the bottom right of the first, last or every page of a PDF.",
 steps:["Pick the PDF and the image (PNG or JPG) together.","Choose First page, Last page or Every page.","Run and download the result."],
 tips:["Use a transparent PNG for a clean logo.","Use a small image so it does not cover content."],
 traps:["Only PNG and JPG images are supported.","The position is fixed at the bottom right."],
 cheat:[{t:"Image formats",c:["Format","Transparency"],r:[["PNG","Yes"],["JPG","No"]]}],
 faq:[["Can I add text instead?","Use Watermark PDF or Add a Stamp."]],
 related:["pdf-watermark","pdf-stamp","pdf-sign","jpg-pdf"]};

TOOL_DOCS["pdf-grayscale"]={
 lead:"Turn a colour PDF into a true grayscale one for cheaper printing and smaller files. Pages are rendered and rebuilt in grey via PDF.js.",
 steps:["Choose a PDF.","Run the tool.","Download the grayscale PDF."],
 tips:["Compare file sizes afterwards.","Pair with Compress PDF for extra savings."],
 traps:["Text becomes part of the page image and is no longer selectable.","Colour cannot be restored from the copy."],
 cheat:[{t:"Related image conversions",c:["Effect","Tool"],r:[["Grayscale","pdf-grayscale"],["Invert colours","pdf-invert"],["Tint background","pdf-bgcolor"],["Clean scan","pdf-scanclean"]]}],
 faq:[["Is the original changed?","No."]],
 related:["pdf-invert","pdf-compress","pdf-scanclean","pdf-rasterize"]};

TOOL_DOCS["pdf-remove-blank"]={
 lead:"Detect and remove blank pages that duplex scanners leave behind. Each page is rendered and non-white pixels are counted, and surviving pages are copied untouched.",
 steps:["Choose a PDF.","Run the tool.","Review the report and download the cleaned PDF."],
 tips:["Check which pages were removed in the result.","Surviving pages keep selectable text."],
 traps:["Pages with faint marks may count as not blank.","Pages containing only a tiny stamp or number may be treated as blank."],
 cheat:[{t:"Cleaning up scans",c:["Problem","Tool"],r:[["Blank pages","pdf-remove-blank"],["Specific pages","pdf-delete"],["Wrong order","pdf-reverse"],["Shadows","pdf-scanclean"]]}],
 faq:[["Can I choose pages myself?","Use Delete PDF Pages."]],
 related:["pdf-delete","pdf-scanclean","pdf-odd-even","pdf-reverse"]};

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
 lead:"Pull table-shaped text out of a PDF into CSV. Text items are grouped into rows by vertical position and ordered left to right, page by page.",
 steps:["Choose a PDF.","Run the tool.","Review and download the CSV."],
 tips:["Works best on invoices, statements and reports with clear rows.","Open the CSV in a spreadsheet and check it."],
 traps:["Borderless multi-column layouts and merged cells can scramble.","Scanned PDFs have no text layer."],
 cheat:[{t:"Where it works",c:["Layout","Result"],r:[["Clear rows of cells","Good"],["Borderless columns","Unreliable"],["Merged cells","May scramble"]]}],
 faq:[["Can it output Excel?","No, only CSV."]],
 related:["pdf-text","xlsx-csv","pdf-json","doc-data-extractor"]};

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
 steps:["Choose a PDF.","Run the tool.","Download the .docx."],
 tips:["Best for text you need to edit.","Proofread against the original."],
 traps:["Layout, tables and columns do not survive.","Scanned PDFs have no text."],
 cheat:[{t:"Other Word routes",c:["Route","Tool"],r:[["PDF to DOCX","pdf-to-docx"],["PDF to Word, text sections","pdf-word"],["PDF to RTF","pdf-rtf"]]}],
 faq:[["Why not keep layout?","PDF stores positioned glyphs, not paragraphs."]],
 related:["pdf-word","pdf-rtf","pdf-text","pdf-pptx"]};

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
 lead:"Convert a PowerPoint deck to a PDF with one slide per page and the slide's text laid out, titles large and bullets beneath.",
 steps:["Choose a .pptx file.","Run the tool.","Download the PDF."],
 tips:["Good for a quick text handout.","For design fidelity, export from PowerPoint."],
 traps:["Slide designs, images and animations do not carry over.","Only .pptx is supported."],
 cheat:[{t:"Related Office exports",c:["Source","Tool"],r:[["PowerPoint text","pptx-text"],["Word","docx-pdf"],["Excel","xlsx-pdf"],["OpenDocument","odf-pdf"]]}],
 faq:[["Why is it text-only?","A layout-perfect render needs the full Office engine."]],
 related:["pptx-text","docx-pdf","xlsx-pdf","odf-pdf","pdf-pptx"]};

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
 lead:"Turn a Markdown file into a clean A4 PDF with headings, lists, quotes, code blocks and simple tables, entirely on your device.",
 steps:["Choose a .md, .markdown or .txt file.","Run the tool.","Download the PDF."],
 tips:["Use the Markdown Editor for a live preview while you write.","Keep tables simple."],
 traps:["Only simple tables are handled.","Complex layout and embedded images are not part of the conversion."],
 cheat:[{t:"Markdown handled",c:["Syntax","Result"],r:[["# Heading","Heading"],["- item","List"],["> quote","Quote"],["```","Code block"],["| a | b |","Simple table"]]}],
 faq:[["Can I go the other way?","Use PDF to Markdown."]],
 related:["pdf-markdown","text-pdf","json-to-pdf","docx-pdf"]};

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
