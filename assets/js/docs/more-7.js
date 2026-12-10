"use strict";
var TOOL_DOCS=window.TOOL_DOCS||{};

TOOL_DOCS["lorem"]={
 lead:"Generate placeholder paragraphs of classic Lorem ipsum text for mockups, templates and layout tests.",
 steps:["Set Paragraphs (1 to 10, default 3).","Press Run.","Copy the text into your design or template."],
 tips:["Use a larger count to test how a layout handles long content and scrolling.","Replace placeholder text before publishing, so it never reaches a live page."],
 traps:["The tool cycles through a fixed set of five sentences, so paragraphs repeat and are not unique.","The count is clamped between 1 and 10, so larger values give 10 paragraphs."],
 cheat:[{t:"Output",c:["Setting","Result"],r:[["Paragraphs = 1","One paragraph of two sentences"],["Paragraphs = 3","Three paragraphs separated by a blank line"],["Paragraphs > 10","Capped at 10"],["Paragraphs < 1","Raised to 1"]]}],
 faq:[["Does it need any input text?","No. Only the Paragraphs number matters and the input box is not used."]],
 related:["text-counters","text-repeater","md-html"]
};

TOOL_DOCS["md-html"]={
 lead:"Convert a small subset of Markdown (headings, bold, bullet lists, links, inline code) into HTML, entirely in your browser.",
 steps:["Paste Markdown into Input.","Press Run.","Copy the HTML into your page or CMS."],
 tips:["Keep one idea per line, since each non-empty line becomes its own paragraph.","Review the output once in a browser before publishing."],
 traps:["Only # to ### headings, lines starting with - or *, **bold**, [text](url) and `code` are handled. Numbered lists, italics, images, tables and fenced code blocks are not converted.","Lines are HTML-escaped for & and <, but link URLs are copied as typed, so check them before use.","Soft-wrapped paragraphs are not joined: every line becomes a separate <p>."],
 cheat:[{t:"Supported syntax",c:["Markdown","HTML"],r:[["# Title","<h1>Title</h1>"],["## Title","<h2>Title</h2>"],["### Title","<h3>Title</h3>"],["- item","<li>item</li> inside <ul>"],["**bold**","<strong>bold</strong>"],["[text](url)","<a href=\"url\">text</a>"],["`code`","<code>code</code>"]]}],
 faq:[["Why did my numbered list stay as text?","Only bullet lists (- or *) are supported. Each numbered line becomes a plain paragraph."]],
 related:["html-md","md-toc","markdown-editor","md-formatter"]
};

TOOL_DOCS["gst-invoice"]={
 lead:"Build a plain-text Indian GST tax invoice from item lines, with the tax split into CGST and SGST and a total. Generated in your browser.",
 steps:["Enter seller name, buyer name and seller GSTIN.","Pick the GST rate: 5%, 12%, 18% or 28%.","Type one item per line as Description | Qty | Unit price.","Press Run and copy the invoice."],
 tips:["Quantity defaults to 1 and price to 0 if a field is missing or not a number.","For inter-state sales use the IGST figure printed at the foot of the output."],
 traps:["One rate applies to all lines, so mixed-rate invoices need to be split into separate invoices.","The date is today's date and there is no invoice number, HSN code or place of supply field. Results are an estimate aid, not tax or legal advice: verify against GST rules before issuing."],
 cheat:[{t:"Formulas used",c:["Item","Formula"],r:[["Line amount","Qty x Unit price"],["Subtotal","Sum of line amounts"],["CGST","Subtotal x Rate / 200"],["SGST","Same as CGST"],["Total","Subtotal + CGST + SGST"],["IGST (inter-state)","Subtotal x Rate / 100"]]}],
 faq:[["Does it handle IGST?","It shows the intra-state CGST plus SGST split and prints the IGST amount as a note for inter-state sales."]],
 related:["gst-calc","gst-filing","invoice-gen","proforma-invoice"]
};

TOOL_DOCS["hex-text"]={
 lead:"Convert text to space-separated hex bytes, or decode hex back into text, for payloads, hashes and protocol debugging.",
 steps:["Paste text, or hex when decoding.","Tick Decode hex instead to go from hex to text.","Press Run and copy the result."],
 tips:["Encoding uses UTF-8 bytes, so non-ASCII characters produce several byte pairs.","Spaces and line breaks in hex input are ignored when decoding."],
 traps:["Decoding converts each byte pair to one character code, so multi-byte UTF-8 text does not round-trip correctly.","Invalid hex pairs decode to a NUL character rather than raising an error."],
 cheat:[{t:"Common ASCII in hex",c:["Char","Hex","Char","Hex"],r:[["A","41","a","61"],["0","30","space","20"],["newline","0a","tab","09"],["~","7e","DEL","7f"]]}],
 faq:[["Why does text come out with spaces between bytes?","Each byte is printed as two hex digits joined by a single space, which is easy to read and to paste back for decoding."]],
 related:["text-binary","bytes-text","base64","ascii-codes","number-base"]
};

TOOL_DOCS["morse"]={
 lead:"Translate text to Morse code, or decode Morse back to text. Letters are separated by spaces and words by a slash.",
 steps:["Type text, or Morse using dots and dashes.","Tick Decode Morse instead when decoding.","Press Run and copy the result."],
 tips:["Separate letters with a single space and words with / when writing Morse to decode.","Input is upper-cased automatically when encoding."],
 traps:["Only A to Z, 0 to 9 and the characters . , ? are mapped. Other punctuation is passed through unchanged when encoding.","Unknown Morse groups decode to a question mark."],
 cheat:[{t:"Letters",c:["Letter","Morse","Letter","Morse"],r:[["A",".-","N","-."],["B","-...","O","---"],["C","-.-.","P",".--."],["D","-..","Q","--.-"],["E",".","R",".-."],["F","..-.","S","..."],["G","--.","T","-"],["H","....","U","..-"],["I","..","V","...-"],["J",".---","W",".--"],["K","-.-","X","-..-"],["L",".-..","Y","-.--"],["M","--","Z","--.."]]},
  {t:"Digits",c:["Digit","Morse","Digit","Morse"],r:[["1",".----","6","-...."],["2","..---","7","--..."],["3","...--","8","---.."],["4","....-","9","----."],["5",".....","0","-----"]]}],
 faq:[["How do I write a word break?","Use a slash with spaces around it, for example .... .. / - .... . .-. ."]],
 related:["nato","braille","caesar","leet"]
};

TOOL_DOCS["lang-detect"]={
 lead:"Name the language of a pasted text. Non-Latin scripts are detected by Unicode range, and 12 Latin-script languages are scored by common stopwords. It runs on-device.",
 steps:["Paste a sentence or more of text.","Press Run.","Read the detected language, the confidence level and the runner-up scores."],
 tips:["Give it at least a full sentence. Longer text gives a more reliable answer.","Check the runner-up scores when confidence is medium or low."],
 traps:["A script that covers under 30% of the letters is not used for the answer, so mixed-script text falls back to Latin scoring or an error.","Han text is reported as Chinese unless kana is present, and Devanagari, Arabic and Cyrillic cover several languages. Cyrillic is only judged between Russian and Ukrainian.","Languages outside the 12 Latin-script lists may be guessed wrongly or reported as no match."],
 cheat:[{t:"Latin-script languages scored",c:["Language","Signature letters used as a bonus"],r:[["English, Dutch, Swedish, Italian, Indonesian","none"],["Spanish","n with tilde, inverted ? and !"],["Portuguese","a tilde, o tilde, c cedilla"],["Turkish","g breve, dotless i, s cedilla"],["Romanian","a breve, a circumflex, i circumflex, s and t comma"],["Polish","l stroke, a and e ogonek, acute z c n s"],["German","sharp s"],["French","oe ligature"]]},
  {t:"Confidence from stopword share",c:["Share of words","Label"],r:[["25% or more","high"],["12% to under 25%","medium"],["Under 12%","low"]]}],
 faq:[["Is my text sent anywhere?","No. The detection runs entirely in your browser."]],
 related:["text-counters","text-analyzer","unicode-inspector"]
};

TOOL_DOCS["text-cleaner"]={
 lead:"Strip HTML tags, collapse repeated spaces and tabs, trim every line and squeeze runs of blank lines into one.",
 steps:["Paste messy text or HTML.","Press Run.","Copy the cleaned text and check the before and after character counts."],
 tips:["Use it on text copied from web pages or emails before pasting into a document.","Use Remove Empty Lines if you want all blank lines gone, not just the extras."],
 traps:["Tags are removed with a simple pattern and HTML entities such as &amp; are not decoded. Use Strip HTML for entity decoding.","Text inside script or style tags is kept, because only the tags themselves are removed."],
 cheat:[{t:"What it changes",c:["Input","Output"],r:[["<p>Hi</p>","Hi"],["a    b","a b"],["   padded   ","padded"],["Three blank lines in a row","One blank line"]]}],
 faq:[["Does it change line breaks?","Line breaks stay, except that several blank lines in a row become one."]],
 related:["strip-html","remove-empty","smart-quotes","find-replace"]
};

TOOL_DOCS["extract-contacts"]={
 lead:"Pull emails, URLs, phone numbers, hashtags and @mentions out of messy text into separate de-duplicated lists.",
 steps:["Paste the text.","Press Run.","Copy the list you need. Each section shows its count."],
 tips:["Run it on an email thread or scraped page to build a contact list quickly.","Review phone numbers, since the pattern is loose."],
 traps:["Phone detection matches any run of 10 or more digits with spaces or hyphens, so long IDs and dates can appear as phones.","URLs must start with http:// or https://. Links such as www.example.com are not matched.","The email pattern also matches the domain-like part of some @mentions, so check overlaps."],
 cheat:[{t:"Patterns used",c:["Type","Matches"],r:[["Email","name@domain.tld, with a TLD of 2+ letters"],["URL","http:// or https:// up to whitespace or )"],["Phone","Optional +, then 10+ digits, spaces or hyphens"],["Hashtag","# followed by word characters"],["Mention","@ followed by word characters"]]}],
 faq:[["Are duplicates removed?","Yes. Each list shows every distinct value once."]],
 related:["regex-extract","extract-numbers","md-links","dedupe-lines"]
};

TOOL_DOCS["reverse-text"]={
 lead:"Reverse text three ways at once: all characters, the order of lines, and the characters within each line.",
 steps:["Paste text, one item per line if you want line-based results.","Press Run.","Copy the section you need."],
 tips:["Use the reversed line order to read a log from newest to oldest.","Compare the first and third sections to spot palindromes."],
 traps:["Characters are reversed by UTF-16 code unit, so emoji and some combined characters can break.","Reversing characters also reverses the line order, since line breaks are characters too."],
 cheat:[{t:"Example with the lines abc and xyz",c:["Output section","Result"],r:[["CHARACTERS REVERSED","zyx then cba on the next line"],["LINE ORDER REVERSED","xyz then abc"],["EACH LINE REVERSED","cba then zyx"]]}],
 faq:[["Is there a palindrome checker?","Yes, see Palindrome Checker, which ignores case and punctuation."]],
 related:["palindrome","vertical-text","sort-lines","shuffle-lines"]
};

TOOL_DOCS["shuffle-lines"]={
 lead:"Put lines in random order using the browser's cryptographic random generator, for sampling, raffles and test ordering.",
 steps:["Paste one item per line.","Press Run.","Copy the shuffled list, and press Run again for a new order."],
 tips:["Take the top N lines of the result for a fair random sample.","Press Run again for a fresh shuffle each time."],
 traps:["Blank lines are dropped before shuffling.","The result is not repeatable, so copy it if you need to keep the order."],
 cheat:[{t:"Method",c:["Step","Detail"],r:[["Randomness","crypto.getRandomValues"],["Algorithm","Fisher-Yates, from the last line backwards"],["Blank lines","Removed"],["Output footer","Count of lines shuffled"]]}],
 faq:[["Is it fair?","It uses a standard Fisher-Yates shuffle with crypto-grade random numbers. A tiny modulo bias is possible but negligible for normal list sizes."]],
 related:["sort-lines","dedupe-lines","shuffle-letters","lines-filter"]
};

TOOL_DOCS["fancy-text"]={
 lead:"Convert plain text into Unicode styles such as bold, italic, script, monospace, bubble, small caps and upside down, for social posts and bios.",
 steps:["Type or paste your text.","Press Run.","Copy the line in the style you like and paste it into your post."],
 tips:["Keep fancy text short, such as names and headings, so it stays readable.","Use Fancy to Plain Text to reverse it."],
 traps:["These are Unicode symbols, not fonts. Screen readers may read them letter by letter, and search engines may not index them as normal words.","Some platforms or older devices show missing-glyph boxes. Only A to Z and some digits are converted, and accents are left unchanged."],
 cheat:[{t:"Styles produced",c:["Style","Example for Ab1"],r:[["Bold","𝐀𝐛𝟏"],["Italic","𝐴𝑏1"],["Script","𝒜𝒷1"],["Monospace","𝙰𝚋𝟷"],["Sans Bold","𝗔𝗯𝟭"],["Small Caps","ᴀʙ1"],["Bubble","Ⓐⓑ①"]]}],
 faq:[["Why is there strikethrough and upside down too?","The output also includes strikethrough (a combining line) and an upside-down flip, along with bold italic."]],
 related:["fancy-plain","glitch-text","bionic-reading","unicode-inspector"]
};

TOOL_DOCS["md-toc"]={
 lead:"Build a nested Markdown table of contents with anchor links from the headings of a document.",
 steps:["Paste your Markdown.","Press Run.","Paste the generated list near the top of your README."],
 tips:["Run it again whenever you rename or add headings.","Check one or two links after pasting on your host."],
 traps:["Anchors are built as lowercase text with symbols removed and spaces turned into hyphens, which matches GitHub for simple titles. Duplicate headings and non-English letters can produce different anchors on other platforms.","Lines starting with # inside fenced code blocks are treated as headings."],
 cheat:[{t:"Heading to TOC line",c:["Heading","TOC line"],r:[["# Guide","- [Guide](#guide)"],["## Install","  - [Install](#install)"],["### Advanced options","    - [Advanced options](#advanced-options)"],["## Q&A (FAQ)","  - [Q&A (FAQ)](#qa-faq)"]]}],
 faq:[["How is nesting shown?","Each heading level beyond # adds two spaces of indent."]],
 related:["md-html","md-links","md-table-template","readme-gen"]
};

TOOL_DOCS["remove-empty"]={
 lead:"Delete blank and whitespace-only lines while keeping all the content lines exactly as they are.",
 steps:["Paste the text.","Press Run.","Copy the result and read the count of removed lines."],
 tips:["Use it to tidy lists, config files and pasted logs.","Use Text Cleaner instead if you also want runs of spaces collapsed."],
 traps:["Every blank line goes, so paragraph breaks disappear too.","Lines with content are not trimmed, so trailing spaces stay."],
 cheat:[{t:"Example",c:["Input line","Kept?"],r:[["first","yes"],["(empty)","no"],["   (spaces only)","no"],["third","yes"]]}],
 faq:[["Does it show how many lines it removed?","Yes, a footer line reports the number removed."]],
 related:["text-cleaner","dedupe-lines","lines-filter","line-numbers"]
};

TOOL_DOCS["text-analyzer"]={
 lead:"Get deeper text statistics: word count, unique words, paragraphs, average word length and the 10 most frequent words.",
 steps:["Paste your text.","Press Run.","Read the stats and the top-words list."],
 tips:["Use it to spot over-used words in a draft.","Use Readability for grade-level scores."],
 traps:["Words are runs of A to Z letters and apostrophes, so digits and non-English letters are ignored.","Common words like the and of are not filtered, so they often top the list."],
 cheat:[{t:"Measures",c:["Measure","How it is computed"],r:[["Words","Count of letter and apostrophe runs"],["Unique words","Distinct lower-cased words"],["Paragraphs","Blocks separated by a blank line"],["Average word length","Total letters / words"]]}],
 faq:[["Is it case sensitive?","No. Words are lower-cased before counting."]],
 related:["text-counters","readability","word-frequency","dup-words"]
};

TOOL_DOCS["invoice-gen"]={
 lead:"A live document studio for invoices, receipts, quotes and purchase orders. The paper preview updates as you type, and you export a PDF or print.",
 steps:["Pick the document type and a template, then fill From, Bill to, number, date, due date and currency.","Add line items with quantity, price and an optional per-line discount percentage.","Choose Single tax or Split tax (CGST + SGST), then set the tax rate, overall discount and shipping.","Optionally add a logo, signature, status stamp, payment link for the QR code and notes.","Export the PDF or print."],
 tips:["Use the saved clients list to reload a client's details.","Use the Restore JSON option to bring back a backup you saved earlier."],
 traps:["Totals are calculated for you but are only arithmetic. Results are estimates, not tax or legal advice, so check tax rules and numbering before sending.","Line discount is capped at 90% per line.","Your work is kept in this browser, so clearing site data removes it."],
 cheat:[{t:"Formulas used",c:["Item","Formula"],r:[["Line amount","Qty x Price x (1 - line discount / 100)"],["Subtotal","Sum of line amounts"],["Discount","Subtotal x overall discount / 100"],["Taxable","Subtotal - Discount"],["Tax","Taxable x Tax % / 100"],["Total","Taxable + Tax + Shipping"]]}],
 faq:[["What does split tax do?","It shows the tax as two equal halves, such as CGST and SGST, with the same total tax."]],
 related:["receipt-gen","quote-gen","purchase-order","proforma-invoice","gst-invoice"]
};

TOOL_DOCS["receipt-gen"]={
 lead:"The same document studio as the Invoice Generator, opening in Receipt mode with a thermal-paper look. You can switch it to an invoice, quote or purchase order.",
 steps:["Enter the store details, number, date and currency.","Add line items with quantity, price and an optional line discount.","Set tax, overall discount and shipping, and add a stamp or notes if needed.","Export the PDF or print."],
 tips:["Use the status stamp such as PAID for proof of payment.","Switch the document type to reuse the same items as an invoice."],
 traps:["Totals are plain arithmetic and only an estimate, not tax or legal advice. Confirm your local receipt requirements.","Data is stored in this browser only, so clearing site data removes it."],
 cheat:[{t:"Totals",c:["Item","Formula"],r:[["Line amount","Qty x Price x (1 - line discount / 100)"],["Taxable","Subtotal - overall discount"],["Tax","Taxable x Tax % / 100"],["Total","Taxable + Tax + Shipping"]]}],
 faq:[["Is there a separate text receipt?","Use POS Bill Generator for a quick monospace till receipt in text form."]],
 related:["invoice-gen","pos-bill","quote-gen","tip-calc"]
};

TOOL_DOCS["breakeven"]={
 lead:"Calculate the units and revenue needed to cover fixed costs, from price per unit and variable cost per unit.",
 steps:["Enter fixed costs, price per unit and variable cost per unit.","Press Run.","Read the contribution margin, break-even units and break-even revenue."],
 tips:["Test a higher price or lower variable cost to see how the break-even point moves.","Include every recurring fixed cost such as rent and salaries."],
 traps:["Price must be higher than variable cost, or the tool shows an error.","Break-even units are rounded up to a whole unit. This is a simple model and an estimate, not financial advice."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Contribution margin","Price - Variable cost"],["Break-even units","Fixed costs / Margin, rounded up"],["Break-even revenue","Units x Price"]]}],
 faq:[["Example?","Fixed 100000, price 500, variable 300: margin 200, so 500 units and 250000 revenue."]],
 related:["roi-calc","revenue-calc","freelance-rate","commission-calc"]
};

TOOL_DOCS["pos-bill"]={
 lead:"Make a monospace point-of-sale till bill from item lines, with the GST added and split into CGST and SGST.",
 steps:["Enter the shop name and the GST rate.","Type one item per line as Name | Qty | Price.","Press Run and copy or print the bill."],
 tips:["Use a rate such as 5 for food items.","Paste the output into a thermal-printer app or a message."],
 traps:["One GST rate applies to the whole bill.","Totals are an estimate and not tax advice, and the bill has no GSTIN or invoice number fields. Use GST Invoice Generator for a formal invoice."],
 cheat:[{t:"Formulas",c:["Item","Formula"],r:[["Line amount","Qty x Price"],["Subtotal","Sum of lines"],["GST","Subtotal x Rate / 100"],["Total","Subtotal + GST"]]}],
 faq:[["How is GST shown?","As one line labelled CGST+SGST with the combined amount."]],
 related:["receipt-gen","gst-invoice","gst-calc","invoice-gen"]
};

TOOL_DOCS["gst-filing"]={
 lead:"Summarise invoice lines into a GSTR-1 style prep report: totals by GST rate and a B2B versus B2C split.",
 steps:["Type one invoice per line as Invoice | Buyer GSTIN | Taxable | Rate.","Use URD or leave GSTIN blank for unregistered buyers.","Press Run and review totals."],
 tips:["Compare the rate-wise totals with your books before filing.","Keep one invoice per line."],
 traps:["A buyer counts as B2B only if the GSTIN field is 15 or more characters and not URD. The GSTIN is not validated.","This is prep only. Results are estimates and not tax or legal advice, so verify on the GST portal."],
 cheat:[{t:"Formulas",c:["Item","Formula"],r:[["Tax per line","Taxable x Rate / 100"],["Invoice value","Taxable + Tax"],["B2B total","Taxable where GSTIN is present"],["B2C total","Taxable where GSTIN is blank or URD"]]}],
 faq:[["Does it split CGST, SGST and IGST?","No. It reports total tax by rate only."]],
 related:["gst-invoice","gst-calc","vat-calc","invoice-gen"]
};

TOOL_DOCS["thumbmark"]={
 lead:"Generate a printable SVG sheet with a name, date and bordered boxes for thumb impressions, for forms and agreements.",
 steps:["Enter the person's name.","Set the number of impression boxes (1 to 6).","Press Run, save the output as thumbmark.svg and print at 100% scale."],
 tips:["Print on plain paper and use a stamp pad.","Press the thumb straight down and do not roll."],
 traps:["The date is today's date and cannot be edited.","Whether a thumb impression is legally valid depends on your jurisdiction and document, which is not legal advice."],
 cheat:[{t:"Layout",c:["Item","Value"],r:[["Box size","150 x 170 units"],["Boxes","1 to 6, default 3"],["Sheet width","60 + boxes x 180 units"],["Format","SVG"]]}],
 faq:[["Is a '<' in the name safe?","The '<' character is removed from the name before it goes in the SVG."]],
 related:["invoice-gen","barcode-gen","nda-gen"]
};

TOOL_DOCS["ascii-art"]={
 lead:"Turn a word into a six-line block-letter banner for READMEs, CLI tools and release notes.",
 steps:["Type a short word or phrase, up to 12 characters.","Press Run.","Paste the result into a code block or file header."],
 tips:["Wrap the banner in a fenced code block so a monospace font keeps the alignment.","Use capital-friendly words made of the supported letters."],
 traps:["Only A B C D E G H I K L M N O P R S T U and space have glyphs. Other letters and all digits render as blank space.","Input beyond 12 characters is cut off."],
 cheat:[{t:"Limits",c:["Item","Value"],r:[["Maximum length","12 characters"],["Height","6 lines"],["Case","Upper-cased automatically"],["Unsupported characters","Shown as space"]]}],
 faq:[["Why does my word have gaps?","Letters outside the supported set, for example F, J, Q, V, W, X, Y, Z and digits, become blanks in this compact font."]],
 related:["fancy-text","vertical-text","glitch-text","text-repeater"]
};

TOOL_DOCS["caesar"]={
 lead:"Shift the letters of a text by a fixed amount, including ROT13, or shift them back to decode.",
 steps:["Enter the text.","Set Shift (1 to 25, default 13).","Tick Decode to reverse a shift, then press Run."],
 tips:["ROT13 is its own inverse, so running it twice returns the original.","To decode an unknown message, try each shift from 1 to 25."],
 traps:["A Caesar cipher is trivial to break and gives no real security.","Only the letters A to Z and a to z move. Digits, spaces, accents and punctuation stay unchanged."],
 cheat:[{t:"Formula and examples",c:["Item","Value"],r:[["Encode","new = (letter + shift) mod 26"],["Decode","shift back by 26 - shift"],["Shift 3","A to D, Z to C"],["Shift 13 (ROT13)","Hello to Uryyb"]]}],
 faq:[["Does it keep capital letters?","Yes. Upper and lower case are shifted within their own alphabet."]],
 related:["morse","leet","hex-text","base64"]
};

TOOL_DOCS["nato"]={
 lead:"Spell out text using the NATO phonetic alphabet, so IDs, codes and names are read clearly over the phone.",
 steps:["Type or paste the text or code.","Press Run.","Read the words aloud, separated by a dot."],
 tips:["Use it to dictate order numbers, licence keys and confirmation codes.","Digits are spelled in plain English, so 9 is read as Nine."],
 traps:["Only A to Z, digits 0 to 9, the hyphen and spaces are converted. Other symbols are passed through as typed.","Output uses Alfa and Juliett, which are the official spellings."],
 cheat:[{t:"Alphabet",c:["Letter","Word","Letter","Word"],r:[["A","Alfa","N","November"],["B","Bravo","O","Oscar"],["C","Charlie","P","Papa"],["D","Delta","Q","Quebec"],["E","Echo","R","Romeo"],["F","Foxtrot","S","Sierra"],["G","Golf","T","Tango"],["H","Hotel","U","Uniform"],["I","India","V","Victor"],["J","Juliett","W","Whiskey"],["K","Kilo","X","X-ray"],["L","Lima","Y","Yankee"],["M","Mike","Z","Zulu"]]}],
 faq:[["How is a hyphen read?","It is shown as Dash, and a space is shown as (space)."]],
 related:["morse","braille","acronym","ascii-codes"]
};

TOOL_DOCS["palindrome"]={
 lead:"Check whether a phrase is a palindrome, and see its cleaned form, length, unique characters and an anagram signature.",
 steps:["Type or paste a word or phrase.","Press Run.","Read the YES or No verdict and the letter stats."],
 tips:["Compare anagram signatures of two phrases: identical signatures mean they are anagrams.","Use Reverse Text to see the reversed form."],
 traps:["Case, spaces and punctuation are ignored, so only a to z and 0 to 9 are compared. Accented letters are dropped, not matched.","An empty cleaned string counts as a palindrome."],
 cheat:[{t:"Examples",c:["Phrase","Palindrome?"],r:[["Never odd or even","Yes"],["A man, a plan, a canal: Panama","Yes"],["Level","Yes"],["Stackpile","No"]]}],
 faq:[["What is the anagram signature?","The cleaned characters sorted alphabetically."]],
 related:["reverse-text","pangram-check","scrabble","text-analyzer"]
};

TOOL_DOCS["summarizer"]={
 lead:"Summarise text by picking its most representative sentences. This is an extractive method running locally, not an AI model, so it cannot rewrite or reason.",
 steps:["Paste at least a few full sentences.","Set Sentences to keep (1 to 10, default 3).","Press Run and read the summary, which keeps the original order."],
 tips:["Longer, well-punctuated text works best.","Always read the source if a decision depends on it."],
 traps:["Sentences are split on . ! and ?, so abbreviations such as Dr. or 2 a.m. can create odd splits.","Scoring only counts words longer than 3 letters and does not understand meaning or negation. Output reuses your sentences word for word."],
 cheat:[{t:"How a sentence is scored",c:["Step","Detail"],r:[["Count words","Words over 3 letters, whole text"],["Sentence score","Sum of word counts / words in sentence"],["Pick","Top N scores"],["Output","Chosen sentences in original order"]]}],
 faq:[["Why does it say no AI model was used?","It uses plain word-frequency scoring, which is stated in the output footer."]],
 related:["text-analyzer","word-frequency","text-truncator","readability"]
};

TOOL_DOCS["json-escape"]={
 lead:"Escape text into a JSON string literal, covering quotes, newlines and tabs, or unescape a JSON string back to plain text.",
 steps:["Paste the text or the JSON string.","Tick Unescape instead to go from JSON string to raw text.","Press Run and copy the result."],
 tips:["Paste the output straight into a JSON value, because it already includes surrounding quotes.","When unescaping, include the surrounding double quotes for exact JSON parsing."],
 traps:["Without surrounding quotes, unescape only handles \\n, \\t, \\r, \\\" and \\\\, not \\u sequences.","An invalid quoted string shows a parse error."],
 cheat:[{t:"Escapes",c:["Character","Written as"],r:[["Double quote","\\\""],["Backslash","\\\\"],["Newline","\\n"],["Tab","\\t"],["Carriage return","\\r"]]}],
 faq:[["Is it the same as JSON.stringify?","Yes. Escaping uses JSON.stringify on the text."]],
 related:["json-format","string-escape-multi","regex-escape","latex-escape"]
};

TOOL_DOCS["readability"]={
 lead:"Score text with Flesch Reading Ease and Flesch-Kincaid grade level, with sentence and syllable stats and an estimated reading time.",
 steps:["Paste at least 10 words in complete sentences.","Press Run.","Read the ease score, grade level, averages and reading time."],
 tips:["For public docs and blog posts, aim for ease 60 or more and sentences under 20 words.","Edit the longest sentences first, since they move the score most."],
 traps:["Syllables are estimated with a simple vowel rule, and technical terms inflate them, so treat the score as a guide.","Sentences are counted by . ! and ?. Text without these counts as one sentence. Scores suit English only."],
 cheat:[{t:"Formulas",c:["Measure","Formula"],r:[["Reading Ease","206.835 - 1.015 x (words/sentences) - 84.6 x (syllables/words)"],["Grade level","0.39 x (words/sentences) + 11.8 x (syllables/words) - 15.59"],["Reading time","words / 200 minutes"]]},
  {t:"Ease bands used",c:["Score","Meaning"],r:[["80 or more","Very easy"],["60 to 79","Easy"],["50 to 59","Fairly difficult"],["30 to 49","Difficult"],["Under 30","Very confusing"]]}],
 faq:[["What is a good score?","Around 60 or above for general audiences."]],
 related:["text-analyzer","text-counters","summarizer","word-frequency"]
};

TOOL_DOCS["fd-calc"]={
 lead:"Calculate fixed-deposit maturity value and interest earned for a chosen compounding frequency, plus the effective annual yield.",
 steps:["Enter Principal, Rate (% per year) and Years.","Choose Compounding: Quarterly (default), Monthly, Half-yearly or Yearly.","Press Run."],
 tips:["Quarterly compounding is the default many Indian banks use. Confirm with your bank.","Compare Yearly and Monthly to see how compounding changes the result."],
 traps:["Results are estimates, not financial or tax advice. TDS, senior-citizen rates and premature-withdrawal penalties are not applied.","Rate is nominal and the term can be fractional, so check bank rounding rules."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Maturity A","P x (1 + r/n)^(n x t)"],["Interest","A - P"],["Effective annual yield","(1 + r/n)^n - 1"],["n","4 quarterly, 12 monthly, 2 half-yearly, 1 yearly"]]}],
 faq:[["What is the effective yield?","The yearly rate that would give the same result with annual compounding."]],
 related:["compound-interest","ppf-calc","simple-interest","emi"]
};

TOOL_DOCS["ppf-calc"]={
 lead:"Project a Public Provident Fund balance from a yearly deposit, number of years and rate, assuming deposits at the start of each year.",
 steps:["Enter Yearly deposit (maximum 150000).","Set Years (default 15) and Rate (default 7.1).","Press Run to see invested, interest and maturity value."],
 tips:["Edit the rate when the government changes it each quarter.","Deposits made before the 5th of the month earn that month's interest in the real scheme."],
 traps:["Deposits above 150000 per year show an error because they earn no interest.","This is an estimate, not financial or tax advice. Real PPF interest is calculated monthly on the minimum balance, so mid-year deposits earn slightly less than shown."],
 cheat:[{t:"Formula",c:["Term","Formula"],r:[["Maturity","D x ((1 + i)^n - 1) / i x (1 + i)"],["Invested","D x n"],["Interest","Maturity - Invested"],["D, i, n","Yearly deposit, annual rate, years"]]}],
 faq:[["Why is the term 15 years by default?","The scheme's standard lock-in is 15 years, though you can enter other values."]],
 related:["fd-calc","sip-calc","compound-interest","retirement-plan"]
};

TOOL_DOCS["line-numbers"]={
 lead:"Prefix every line of text with its line number, with a start value and separator you choose.",
 steps:["Paste your text.","Set Start at and Separator (default \". \").","Press Run and copy the numbered lines."],
 tips:["Use a separator such as \": \" for code review comments.","Numbers are right-aligned to the widest number."],
 traps:["Blank lines are numbered too.","A non-numeric start value falls back to 1, and a start of 0 is also treated as 1."],
 cheat:[{t:"Examples",c:["Start","Separator","First line looks like"],r:[["1",". ","1. select *"],["1",": ","1: select *"],["10"," | ","10 | select *"]]}],
 faq:[["Can I remove numbers later?","Use Find and Replace with a regular expression such as ^\\s*\\d+\\. to strip them."]],
 related:["remove-empty","find-replace","whitespace-viz","sort-lines"]
};

TOOL_DOCS["whitespace-viz"]={
 lead:"Make hidden characters visible: spaces become a middle dot, tabs an arrow and line ends a pilcrow, with counts of trailing whitespace.",
 steps:["Paste text or code.","Press Run.","Look for dots at line ends and arrows mixed with dots in indentation."],
 tips:["Check YAML, Makefiles and Python for mixed tabs and spaces.","Use the count of lines with trailing whitespace before commits."],
 traps:["Non-breaking spaces and zero-width characters are not marked, so they stay invisible.","The visual markers are in the output only, so do not copy them back into code."],
 cheat:[{t:"Symbols",c:["Symbol","Meaning"],r:[["·","Space"],["→","Tab"],["¶","End of line"]]}],
 faq:[["Does it fix whitespace?","No, it only displays it. Use Text Cleaner or Find and Replace to fix it."]],
 related:["text-cleaner","unicode-inspector","remove-empty","find-replace"]
};

TOOL_DOCS["strip-html"]={
 lead:"Remove all HTML tags and decode entities, leaving readable plain text where block tags turn into line breaks.",
 steps:["Paste HTML.","Press Run.","Copy the plain text."],
 tips:["List items get a bullet, so lists survive as text.","Use it to turn email or CMS markup into notes."],
 traps:["Content inside script and style tags is kept as text because only the tags are removed.","Entities are decoded by the browser, so a doubly encoded entity may still show an ampersand."],
 cheat:[{t:"Conversions",c:["HTML","Text"],r:[["<br>, </p>, </div>","Line break"],["<li>","Bullet then the item"],["<b>x</b>","x"],["&amp;","&"],["&lt;","<"]]}],
 faq:[["Is it safe for untrusted HTML?","It never renders the HTML, but treat the text with care as with any pasted content."]],
 related:["text-cleaner","html-entities","text-to-html","md-html"]
};

TOOL_DOCS["smart-quotes"]={
 lead:"Replace curly quotes, apostrophes, en and em dashes and ellipses from Word or Docs with plain ASCII, for code, SQL and CSV.",
 steps:["Paste the text.","Press Run.","Copy the plain-ASCII result."],
 tips:["Run it on any text pasted from a document before it goes into code or a database.","Check the output for quotes that broke your strings earlier."],
 traps:["Em dashes become two hyphens and en dashes one hyphen, which loses the original distinction.","Only the listed characters change. Other non-ASCII characters, such as accents, remain."],
 cheat:[{t:"Mappings",c:["Original","Becomes"],r:[["‘ and ’","'"],["“ and ”","\""],["en dash (U+2013)","-"],["em dash (U+2014)","--"],["… (ellipsis)","..."],["« and »","\""],["Non-breaking space","Normal space"]]}],
 faq:[["Why do my quotes break SQL?","Curly quotes are not string delimiters, so they cause syntax errors. Converting to straight quotes fixes that."]],
 related:["text-cleaner","text-scrub","unicode-escape","find-replace"]
};

TOOL_DOCS["extract-numbers"]={
 lead:"Pull every number out of a text, one per line, with a count and the total sum.",
 steps:["Paste text containing numbers.","Press Run.","Copy the list or the sum."],
 tips:["Use it to add up amounts in an invoice or message.","Check the list for numbers you do not want to include, such as dates."],
 traps:["Commas are treated as thousands separators, so 1,588.41 reads as 1588.41, but a European 1.588,41 is misread.","Every digit run counts, including invoice numbers and years, so they are added into the sum.","A hyphen directly before a digit makes it negative, so ranges such as 5-10 give 5 and -10."],
 cheat:[{t:"Pattern behaviour",c:["Text","Extracted"],r:[["Total 1588.41","1588.41"],["Discount -50","-50"],["1,200 units","1,200 (read as 1200)"],["Invoice 1042","1042"]]}],
 faq:[["How is the sum rounded?","To two decimal places."]],
 related:["text-counters","extract-contacts","regex-extract","percentage"]
};

TOOL_DOCS["text-counters"]={
 lead:"Count words, characters with and without spaces, sentences, paragraphs and lines, with average sentence length, longest word and reading time.",
 steps:["Paste or type your text.","Press Run.","Read all counts in one list."],
 tips:["Use characters count for limits such as meta descriptions and posts.","Reading time assumes 200 words per minute."],
 traps:["Sentences are counted from . ! and ? followed by a space or the end, so abbreviations and decimals can inflate the count.","Characters include spaces and line breaks. Reading time is at least 1 minute."],
 cheat:[{t:"Common limits",c:["Where","Limit"],r:[["Meta description","about 160 characters"],["Post on X","280 characters"],["SMS (single segment)","160 characters"]]}],
 faq:[["How are words counted?","Any run of non-space characters counts as one word."]],
 related:["text-analyzer","text-truncator","readability","word-frequency"]
};

TOOL_DOCS["md-links"]={
 lead:"List every Markdown link as text and URL, plus any bare http or https URLs found in the text.",
 steps:["Paste Markdown.","Press Run.","Copy the list of links."],
 tips:["Use it to audit documentation links before a release.","Pass the URLs to a link checker afterwards."],
 traps:["Only [text](http...) links are matched. Relative links, reference-style links and images are skipped or treated oddly.","URLs containing a closing parenthesis can be cut short."],
 cheat:[{t:"Output format",c:["Source","Output"],r:[["[dbt](https://docs.getdbt.com)","dbt → https://docs.getdbt.com"],["https://example.com/file","(bare) → https://example.com/file"]]}],
 faq:[["Are duplicates removed?","No. Each link is listed as it appears."]],
 related:["extract-contacts","md-toc","md-html","url-parse"]
};

TOOL_DOCS["simple-interest"]={
 lead:"Calculate simple interest, total amount, and interest per year and per month from principal, rate and time.",
 steps:["Enter Principal, Rate (% per year) and Time (years).","Press Run.","Read the interest and total."],
 tips:["Use decimals for part years, such as 0.5 for six months.","Use Compound Interest if interest earns interest."],
 traps:["Simple interest does not compound, so it understates loans or deposits that do. Results are estimates, not financial advice.","Time must be in years, so convert months first."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Interest I","P x R x T / 100"],["Total amount","P + I"],["Per year","I / T"],["Per month","I / (T x 12)"]]}],
 faq:[["Example?","50000 at 10% for 3 years gives 15000 interest and 65000 total."]],
 related:["compound-interest","emi","fd-calc","rule72"]
};

TOOL_DOCS["inflation-calc"]={
 lead:"See what an amount needs to grow to keep its buying power, and what a future amount is worth in today's money, at a steady inflation rate.",
 steps:["Enter Amount today, Inflation (% per year) and Years.","Press Run.","Read the future cost and the purchasing power lost."],
 tips:["Try several rates, since actual inflation varies year to year.","Use it alongside a return calculator to check real returns."],
 traps:["A constant rate is an assumption, so results are estimates and not financial advice.","The rate and years are not limited, but very long horizons are unreliable."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Factor f","(1 + rate)^years"],["Cost in future","Amount x f"],["Worth today","Amount / f"],["Purchasing power lost","(1 - 1/f) x 100%"]]}],
 faq:[["Example?","At 6% for 10 years f is about 1.79, so 100000 needs about 179085."]],
 related:["cagr","compound-interest","retirement-plan","rule72"]
};

TOOL_DOCS["savings-goal"]={
 lead:"Find how many months a fixed monthly deposit takes to reach a savings goal, with interest compounding monthly.",
 steps:["Enter Goal, Monthly deposit and Return (% per year).","Press Run.","Read the time to goal, total deposited and interest earned."],
 tips:["Try a higher deposit to see how much time it saves.","Use a cautious return rate for savings accounts."],
 traps:["The return is assumed steady, so results are estimates and not financial advice. Tax and fees are ignored.","The calculation stops after 1200 months (100 years) and reports that the goal is out of reach."],
 cheat:[{t:"Monthly loop",c:["Step","Formula"],r:[["Monthly rate","r = annual rate / 100 / 12"],["Each month","balance = balance x (1 + r) + deposit"],["Stop","balance >= goal"],["Deposits","deposit x months"]]}],
 faq:[["When is the deposit made?","At the end of each month, after interest is added to the previous balance."]],
 related:["sip-calc","retirement-plan","compound-interest","dca-calc"]
};

TOOL_DOCS["rule72"]={
 lead:"Estimate how many years money takes to double at a given annual return, or the return needed to double in a set number of years.",
 steps:["Enter Annual return, or Years to double, or both.","Press Run.","Compare the rule-of-72 estimate with the exact figure."],
 tips:["Use the rule for quick mental checks.","The estimate is closest for rates around 6 to 10 percent."],
 traps:["It is an approximation, and the gap grows at very high or low rates. Not financial advice.","Return is assumed to compound annually and stay constant."],
 cheat:[{t:"Quick table",c:["Rate","Years to double (72/rate)"],r:[["4%","18"],["6%","12"],["8%","9"],["10%","7.2"],["12%","6"],["15%","4.8"]]},
  {t:"Formulas",c:["Term","Formula"],r:[["Estimate years","72 / rate"],["Exact years","ln 2 / ln(1 + rate)"],["Exact rate","(2^(1/years) - 1) x 100"]]}],
 faq:[["Why 72?","It is close to ln 2 times 100 and divides neatly by many common rates."]],
 related:["cagr","compound-interest","inflation-calc","fd-calc"]
};

TOOL_DOCS["salary-convert"]={
 lead:"Convert pay between hourly, weekly, monthly and annual figures, for offers, contracts and rate talks.",
 steps:["Enter the Amount and choose whether it is per Hour, Week, Month or Year.","Set Hours per week (default 40).","Press Run to see all four rates."],
 tips:["Reduce hours per week for part-time or realistic billable time.","Compare an offer with a contract rate on the same annual basis."],
 traps:["The tool uses 52 weeks per year with no leave, holidays, bonuses or benefits, so it is an estimate and not financial advice.","Monthly is annual divided by 12, which can differ from payroll rules."],
 cheat:[{t:"Conversions",c:["From","To annual"],r:[["Hourly","rate x hours per week x 52"],["Weekly","amount x 52"],["Monthly","amount x 12"],["Annual","amount"]]},
  {t:"From annual",c:["To","Formula"],r:[["Hourly","annual / (hours x 52)"],["Weekly","annual / 52"],["Monthly","annual / 12"]]}],
 faq:[["Why does my hourly rate look low?","Annual pay includes paid leave, which this tool does not remove from the 52 weeks."]],
 related:["freelance-rate","percentage","timesheet-invoice","commission-calc"]
};

TOOL_DOCS["freelance-rate"]={
 lead:"Work out the hourly and day rate a freelancer needs from a take-home target, billable hours, working weeks and an overhead and tax percentage.",
 steps:["Enter Target take-home per year, Billable hours per week and Working weeks per year.","Enter Overheads + tax as a percentage.","Press Run."],
 tips:["Billable hours are usually well below 40 a week.","Adjust the overhead percentage to your own costs."],
 traps:["Results are estimates, not financial or tax advice, and tax rules vary.","Overheads are applied as a share of gross, not on top of take-home."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Gross to bill","Target / (1 - overhead%)"],["Billable hours/year","Hours per week x Weeks"],["Hourly rate","Gross / Billable hours"],["Day rate","Hourly rate x 8"]]}],
 faq:[["Example?","1800000 target, 25 hours, 46 weeks, 30% overhead gives about 2571429 gross and about 2236 per hour."]],
 related:["salary-convert","timesheet-invoice","breakeven","quote-gen"]
};

TOOL_DOCS["quote-gen"]={
 lead:"Create a clean text quotation from item lines, ready to paste into email or chat.",
 steps:["Fill From, Prepared for and Valid for (days).","Enter one item per line as Item | Qty | Rate.","Press Run and copy the quote."],
 tips:["Edit the text before sending, since it is plain text.","Use Invoice Generator for a printable PDF version."],
 traps:["Lines without a numeric quantity and rate are skipped silently.","The tool adds no tax. It prints a note saying taxes are extra as applicable, and totals are not tax or legal advice."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Line amount","Qty x Rate"],["Total","Sum of line amounts"],["Valid until","today + validity days"]]}],
 faq:[["Is it a binding offer?","The tool only formats text. What the quote means legally is up to you."]],
 related:["invoice-gen","proforma-invoice","purchase-order","email-signature"]
};

TOOL_DOCS["expense-report"]={
 lead:"Summarise expense lines into totals per category and a grand total, with a detail list.",
 steps:["Enter one expense per line as Date | Category | Description | Amount.","Press Run.","Copy the report."],
 tips:["Keep category names consistent, since they are grouped by exact text.","Use ISO dates such as 2026-12-01."],
 traps:["Lines with fewer than four fields or a non-numeric amount are skipped.","Categories are case sensitive, so Travel and travel are two groups."],
 cheat:[{t:"Format",c:["Field","Example"],r:[["Date","2026-12-01"],["Category","Travel"],["Description","Cab to client office"],["Amount","640"]]}],
 faq:[["Does it handle currency?","Amounts are shown with the rupee sign and Indian digit grouping."]],
 related:["timesheet-invoice","packing-slip","percentage","invoice-gen"]
};

TOOL_DOCS["packing-slip"]={
 lead:"Produce a packing slip listing what goes in the box, with order number, ship-to details and a checkbox per line.",
 steps:["Enter Order number and Ship to.","Enter one item per line as Item | Qty.","Press Run and print or copy."],
 tips:["Check each line against the box while packing.","Use a quote or invoice if you need prices."],
 traps:["The slip has no prices on purpose.","Lines without a quantity are skipped, and quantities that are not numbers count as zero in the unit total."],
 cheat:[{t:"Output",c:["Part","Content"],r:[["Header","Order, ship to, date"],["Each line","Item, Qty and a packed checkbox"],["Footer","Line count, total units and checked-by line"]]}],
 faq:[["Can I add a barcode?","Use Barcode Generator for the order number and place it beside the slip."]],
 related:["invoice-gen","barcode-gen","purchase-order","credit-note"]
};

TOOL_DOCS["commission-calc"]={
 lead:"Work out the commission on a sale at a flat percentage, and what the seller or house keeps.",
 steps:["Enter Sale amount and Commission (%).","Press Run.","Read the commission, the remainder and the split."],
 tips:["Run it at several rates to compare commission plans.","Check whether your agreement applies the rate to gross or net sales."],
 traps:["It handles one flat rate only, with no tiers, caps or taxes. Results are estimates and not financial or legal advice.","The output labels the remainder as House / seller keeps."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Commission","Sale x Rate / 100"],["Remainder","Sale x (1 - Rate / 100)"],["Split","Rate / (100 - Rate)"]]}],
 faq:[["Example?","250000 at 8% gives 20000 commission and 230000 remaining."]],
 related:["percentage","breakeven","freelance-rate","revenue-calc"]
};

TOOL_DOCS["ad-metrics"]={
 lead:"Turn impressions, clicks, spend, conversions and revenue into the standard paid-media metrics: CTR, CPC, CPM, conversion rate, CPA and ROAS.",
 steps:["Enter Impressions, Clicks, Spend, Conversions and Revenue.","Press Run.","Read each metric and the profit after ad spend."],
 tips:["Compare metrics over the same date range and campaign.","Use ROAS together with margin, because revenue is not profit."],
 traps:["A metric shows a dash when its denominator is zero.","Profit after ad spend ignores product and fulfilment costs, and results are estimates only."],
 cheat:[{t:"Formulas",c:["Metric","Formula"],r:[["CTR","Clicks / Impressions"],["CPC","Spend / Clicks"],["CPM","Spend / Impressions x 1000"],["Conversion rate","Conversions / Clicks"],["CPA","Spend / Conversions"],["ROAS","Revenue / Spend"],["Profit after ads","Revenue - Spend"]]}],
 faq:[["Is conversion rate based on clicks?","Yes, here it is conversions divided by clicks, not by impressions or visitors."]],
 related:["conversion-rate","roi-calc","revenue-calc","percentage"]
};

TOOL_DOCS["timesheet-invoice"]={
 lead:"Turn timesheet lines into a text invoice with per-line amounts, total hours and total due.",
 steps:["Set the Default rate per hour and your From details.","Enter one line per day as Date | Hours | Rate, leaving Rate blank to use the default.","Press Run and copy the invoice."],
 tips:["Use decimal hours such as 6.5.","Mix rates by filling the Rate field on only some lines."],
 traps:["Lines with non-numeric hours are skipped.","The invoice adds no tax and prints only a note that taxes are extra, and totals are not tax advice."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Line amount","Hours x Rate"],["Total hours","Sum of hours"],["Total due","Sum of line amounts"]]}],
 faq:[["What if the rate is empty?","The Default rate field is used."]],
 related:["invoice-gen","freelance-rate","salary-convert","expense-report"]
};

TOOL_DOCS["credit-note"]={
 lead:"Issue a text credit note against an invoice for returned or over-billed items, with the total credited.",
 steps:["Enter the invoice reference and a Reason.","Enter one credited item per line as Item | Qty | Rate.","Press Run and copy the note."],
 tips:["Use the original invoice's rate so the credit matches what was billed.","Keep the credit note number sequence in your own books."],
 traps:["The tool adds no tax, number or approval, and does not check the invoice. Whether a credit note must include tax lines depends on your rules, so confirm before issuing. This is not tax or legal advice.","Lines with a non-numeric quantity or rate are skipped."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Line credit","Qty x Rate"],["Total credited","Sum of line credits"]]}],
 faq:[["Does it reduce the invoice automatically?","No. It produces a document. Apply the credit in your own accounts."]],
 related:["invoice-gen","gst-invoice","packing-slip","quote-gen"]
};

TOOL_DOCS["barcode-gen"]={
 lead:"Create scannable barcodes as SVG in EAN-13, UPC-A or Code 128, with the check digit calculated for EAN-13 and UPC-A.",
 steps:["Choose a Format.","Enter 12 digits for EAN-13, 11 digits for UPC-A, or any text for Code 128.","Press Run and save the SVG markup as barcode.svg."],
 tips:["Test the printed barcode with a scanner before printing in bulk.","Use Code 128 for internal labels and order numbers."],
 traps:["The tool does not register codes. Product codes sold in shops are issued through GS1, so made-up numbers may clash with real ones.","If the barcode library fails to load, the tool shows a message and no image.","Code 128 here is limited to what the library can encode, and invalid values show an error."],
 cheat:[{t:"Check digit",c:["Format","Weights (left to right)","Formula"],r:[["EAN-13","1, 3, 1, 3 ...","(10 - sum mod 10) mod 10"],["UPC-A","3, 1, 3, 1 ...","(10 - sum mod 10) mod 10"]]},
  {t:"Input length",c:["Format","You type","Encoded"],r:[["EAN-13","12 digits","13 digits"],["UPC-A","11 digits","12 digits"],["Code 128","any text","as typed"]]}],
 faq:[["Why does it ask for one digit fewer?","The final digit is a check digit, which the tool computes."]],
 related:["luhn-check","iban-check","packing-slip","uuid"]
};

TOOL_DOCS["leet"]={
 lead:"Convert text to simple leetspeak by swapping letters for look-alike digits.",
 steps:["Type or paste text.","Press Run.","Copy the result."],
 tips:["It is handy for CTF warm-ups, gamer tags and fun usernames.","Do not rely on it for passwords."],
 traps:["Leetspeak is not encryption, and the mapping is not reversible because a and l both map to common digits.","Only these letters change: a, b, e, g, i, l, o, s, t, z."],
 cheat:[{t:"Mapping",c:["Letter","Becomes","Letter","Becomes"],r:[["a","4","o","0"],["b","8","s","5"],["e","3","t","7"],["g","6","z","2"],["i","1","l","1"]]}],
 faq:[["Is case kept?","No. Converted letters turn into digits and other letters stay as typed."]],
 related:["caesar","fancy-text","glitch-text","pig-latin"]
};

TOOL_DOCS["pig-latin"]={
 lead:"Convert English text to Pig Latin by moving the leading consonants to the end and adding ay, or adding way to words that start with a vowel.",
 steps:["Type or paste English text.","Press Run.","Copy the result."],
 tips:["Capitalised words stay capitalised and ALL CAPS words stay in capitals.","Punctuation and spacing are kept."],
 traps:["There are several Pig Latin variants. This one uses -way for vowel starts.","Only letters A to Z are converted, and y counts as a consonant."],
 cheat:[{t:"Rules and examples",c:["Word","Result","Rule"],r:[["hello","ellohay","Move h, add ay"],["string","ingstray","Move str, add ay"],["apple","appleway","Vowel start, add way"],["Hello","Ellohay","Capital kept"]]}],
 faq:[["Can it decode Pig Latin?","No, this tool only converts English into Pig Latin."]],
 related:["leet","caesar","fancy-text","shuffle-letters"]
};

TOOL_DOCS["text-repeater"]={
 lead:"Repeat a word, phrase or line a set number of times with the separator you choose.",
 steps:["Type the text to repeat.","Set Repeat count (1 to 10000) and Separator.","Press Run and copy the result."],
 tips:["Type \\n as the separator for one repeat per line, or \\t for a tab.","Use it to create test data of a given size."],
 traps:["Count is limited to 10000, and surrounding spaces and line breaks in the input are trimmed.","An empty separator is replaced with a space."],
 cheat:[{t:"Separators",c:["Type","Result"],r:[[" (space)","words in one line"],["\\n","one repeat per line"],["\\t","tab separated"],[", ","comma separated"]]}],
 faq:[["Why did I get a space instead of nothing?","A blank separator falls back to a single space."]],
 related:["lorem","line-numbers","vertical-text","dedupe-lines"]
};

TOOL_DOCS["acronym"]={
 lead:"Make an acronym from the initials of a phrase, skipping common small words by default.",
 steps:["Type a phrase.","Keep or untick Skip stopwords.","Press Run to see the acronym and the words used."],
 tips:["Untick the stopword option to include words such as of and the.","Hyphenated words count as separate words."],
 traps:["Only these words are skipped: of, the, and, by, for, to, in, on, a, an.","Numbers and symbols at the start of a word are used as the first character."],
 cheat:[{t:"Examples",c:["Phrase","Acronym"],r:[["light amplification by stimulated emission of radiation","LASER"],["portable document format","PDF"],["as soon as possible","ASAP"],["bring your own device","BYOD"]]}],
 faq:[["Why is of missing from LASER?","Of, by and other listed small words are skipped when the box is ticked, which gives LASER."]],
 related:["nato","pangram-check","text-analyzer","batch-slug"]
};

TOOL_DOCS["pangram-check"]={
 lead:"Check whether text is a pangram (uses every letter A to Z) and whether it is an isogram (no letter repeats), with the missing or repeated letters listed.",
 steps:["Type or paste text.","Press Run.","Read the two verdicts and the letter counts."],
 tips:["Use the missing-letter list to improve a pangram sentence.","Spaces, digits and punctuation are ignored."],
 traps:["Only a to z are counted, so accented letters are ignored.","A long sentence is rarely an isogram, since an isogram allows each letter once."],
 cheat:[{t:"Definitions",c:["Term","Meaning","Example"],r:[["Pangram","All 26 letters at least once","The quick brown fox jumps over the lazy dog"],["Isogram","No letter repeated","lumberjack"]]}],
 faq:[["What does Letters used show?","The number of distinct letters out of 26 and the total letter count."]],
 related:["palindrome","scrabble","word-frequency","text-analyzer"]
};

TOOL_DOCS["scrabble"]={
 lead:"Score a word using English Scrabble letter values, with no premium squares.",
 steps:["Type a single word.","Press Run.","Read the total and the value of each letter."],
 tips:["Use it to compare candidate words quickly.","Add bonus squares and the 50-point bonus by hand."],
 traps:["Letters only, with no spaces or digits, or the tool shows an error.","Blank tiles are not handled, and Words With Friends uses slightly different values."],
 cheat:[{t:"Letter values",c:["Points","Letters"],r:[["1","A E I L N O R S T U"],["2","D G"],["3","B C M P"],["4","F H V W Y"],["5","K"],["8","J X"],["10","Q Z"]]}],
 faq:[["Does the word need to be real?","No. The tool scores any letters and does not check a dictionary."]],
 related:["pangram-check","palindrome","word-frequency","nato"]
};

TOOL_DOCS["citation-gen"]={
 lead:"Format a reference-list entry for a book in simplified APA 7, MLA 9 or Chicago 17 style from five fields.",
 steps:["Choose a Style.","Enter author surname, first name, year, title and publisher or source.","Press Run and copy the entry."],
 tips:["Surname and title are required.","Check the entry against your institution's guide before submitting graded work."],
 traps:["Only one author is supported, and titles are not italicised or case-adjusted.","These are simplified formats for books. Articles, websites and extra details need manual editing."],
 cheat:[{t:"Patterns produced",c:["Style","Pattern"],r:[["APA 7","Surname, F. (Year). Title. Publisher."],["MLA 9","Surname, First. Title. Publisher, Year."],["Chicago 17","Surname, First. Year. Title. Publisher."]]}],
 faq:[["Why no italics?","The output is plain text, so apply italics to the title in your document."]],
 related:["text-analyzer","readability","md-links","text-counters"]
};

TOOL_DOCS["email-signature"]={
 lead:"Create a table-based HTML email signature and a plain-text version from your name, title, company, email, phone and website.",
 steps:["Fill in the fields. Name is required.","Press Run.","Copy the HTML into your mail client's signature source editor, or use the plain-text block."],
 tips:["Preview it by sending a test email to yourself.","Keep the signature short, since many clients clip long ones."],
 traps:["The website is linked as https://, so enter it without the protocol.","The layout uses inline styles with no images, so there is no logo. Some clients restrict raw HTML signatures."],
 cheat:[{t:"Output parts",c:["Part","Use"],r:[["HTML table","Paste into the HTML source of a signature editor"],["Plain text","Use where HTML is not allowed"],["mailto link","Built from the Email field"]]}],
 faq:[["Why a table?","Email clients render tables far more consistently than modern CSS layouts."]],
 related:["cover-letter","resume-builder","html-gen","text-to-html"]
};

TOOL_DOCS["tip-calc"]={
 lead:"Calculate a tip, the total and the share per person for a bill, with a rounded-up per-person figure.",
 steps:["Enter Bill amount, Tip (%) and the number of people.","Press Run.","Read the tip, total and per-person amounts."],
 tips:["Enter the pre-tax amount if tips are customarily based on it.","Local customs on tipping vary."],
 traps:["The tip is a percentage of the amount you enter, so a pre-tax figure is on you.","The rounded per-person value always rounds up."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Tip","Bill x Tip% / 100"],["Total","Bill + Tip"],["Per person","Total / People"],["Rounded per person","Ceiling of Per person"]]}],
 faq:[["What is the minimum people?","1. Smaller values are raised to 1."]],
 related:["percentage","vat-calc","pos-bill","commission-calc"]
};

TOOL_DOCS["vat-calc"]={
 lead:"Add tax to a net amount, or remove tax from a gross amount, for GST, VAT or sales tax.",
 steps:["Enter the Amount and Tax rate (%).","Choose Net (add tax) or Gross (remove tax).","Press Run."],
 tips:["Check on your invoice which type of figure you hold.","Do not use the net formula on a gross figure."],
 traps:["Removing tax from gross divides by (1 + rate), not subtracts the rate. Subtracting 18% from 11800 gives the wrong answer.","One rate applies to the whole amount, and rounding rules vary by country. Not tax advice."],
 cheat:[{t:"Formulas",c:["Mode","Formula"],r:[["Add tax (net given)","Gross = Net x (1 + rate/100)"],["Tax on net","Net x rate / 100"],["Remove tax (gross given)","Net = Gross / (1 + rate/100)"],["Tax inside gross","Gross - Net"]]}],
 faq:[["Example?","11800 gross at 18% has net 10000 and tax 1800."]],
 related:["gst-calc","gst-invoice","percentage","invoice-gen"]
};

TOOL_DOCS["amortization"]={
 lead:"Calculate the monthly payment, total interest and a year-by-year breakdown of interest, principal and balance for an amortising loan.",
 steps:["Enter Principal, Annual interest (%) and Term (years).","Press Run.","Read the monthly payment, totals and yearly table."],
 tips:["Use shorter terms to see the interest saved.","The yearly table shows how early payments are mostly interest."],
 traps:["Rates are assumed fixed with monthly payments. Fees, taxes and rate changes are ignored, so results are estimates and not financial advice.","The term is rounded to whole months."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Monthly rate r","Annual rate / 100 / 12"],["Payments n","Years x 12"],["Payment M","P x r / (1 - (1 + r)^-n)"],["Interest in month","Balance x r"],["Principal in month","M - Interest"]]}],
 faq:[["What if the rate is zero?","The payment is the principal divided by the number of months."]],
 related:["emi","mortgage-calc","loan-payoff","compound-interest"]
};

TOOL_DOCS["batch-slug"]={
 lead:"Turn many titles into URL slugs at once, one per line.",
 steps:["Paste one title per line.","Press Run.","Copy the slugs."],
 tips:["Keep slugs short and descriptive.","Check for duplicates before publishing."],
 traps:["Accents are removed, and other non-Latin letters are dropped entirely, so non-English titles may come out empty.","Blank results are omitted, which shifts the line alignment with your input."],
 cheat:[{t:"Rules and examples",c:["Title","Slug"],r:[["Snowflake Cost Guide","snowflake-cost-guide"],["10 dbt Tips & Tricks!","10-dbt-tips-tricks"],["Café Menu","cafe-menu"]]}],
 faq:[["Is it the same as the single Slug tool?","It applies the same lowercase, hyphen rules to many lines."]],
 related:["slug","case","find-replace","dedupe-lines"]
};

TOOL_DOCS["text-truncator"]={
 lead:"See your text cut to common limits: 160 characters, 280 characters, 100 characters and 25 words, cut cleanly at word boundaries.",
 steps:["Paste your text.","Press Run.","Copy the version that fits your field."],
 tips:["Use the 160 version as a first draft of a meta description.","Check the cut still reads well."],
 traps:["Whitespace is collapsed to single spaces first.","The cut adds an ellipsis, which counts as one of the characters, and it may fall back to a hard cut when no space is found after the 20th character."],
 cheat:[{t:"Outputs",c:["Section","Limit"],r:[["Meta description","160 characters"],["Social post","280 characters"],["Short","100 characters"],["Words","25 words"]]}],
 faq:[["Does it show the original length?","Yes, in a footer with characters and words."]],
 related:["text-counters","summarizer","readability","text-cleaner"]
};

TOOL_DOCS["md-table-template"]={
 lead:"Generate a blank Markdown table with a header row, separator and empty rows, from a size like 3x4.",
 steps:["Type columns x rows, such as 3x4.","Press Run.","Paste the table into your Markdown file and fill the cells."],
 tips:["Headings are named Column 1, Column 2 and so on, so rename them.","You can also type 3,4 or 3×4."],
 traps:["Limits are 1 to 12 columns and 1 to 50 rows.","The first number is columns and the second is rows."],
 cheat:[{t:"Size examples",c:["Input","Result"],r:[["3x4","3 columns, 4 empty rows"],["2x1","2 columns, 1 empty row"],["12x50","Maximum"]]}],
 faq:[["Does it align columns?","No. Cells are single spaces, and Markdown renderers do not need alignment."]],
 related:["md-formatter","md-html","md-toc","markdown-editor"]
};

TOOL_DOCS["mortgage-calc"]={
 lead:"Enter home price, down payment %, annual rate and years as comma-separated values to get the loan amount, monthly payment and total interest.",
 steps:["Type four values: price, down payment %, rate %, years, for example 5000000, 20, 8.5, 20.","Press Run.","Read the loan, payment, total paid and interest."],
 tips:["Try different down payments to see how the payment moves.","Values may also be on separate lines."],
 traps:["Principal and interest only, so tax, insurance and fees are excluded. Results are estimates, not financial advice.","Needs at least four numbers, or the tool shows an error."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Down payment","Price x Down% / 100"],["Loan","Price - Down payment"],["Monthly rate r","Rate / 1200"],["Payment","Loan x r x (1+r)^n / ((1+r)^n - 1)"],["Total interest","Payment x n - Loan"]]}],
 faq:[["Does it work in other currencies?","The maths does, but the output shows the rupee sign."]],
 related:["emi","amortization","loan-payoff","compound-interest"]
};

TOOL_DOCS["proforma-invoice"]={
 lead:"Build a text proforma invoice from seller, buyer and item lines, with 18% GST shown separately.",
 steps:["Type the seller on line 1 and the buyer on line 2.","Add items as Description | Qty | Rate on the next lines.","Press Run and copy the result."],
 tips:["Use a proforma to request payment or advance before delivery.","Send a real tax invoice when the sale is made."],
 traps:["GST is fixed at 18% with no other rate option, so edit the output for other rates.","A proforma is not a tax invoice. Results are an estimate and not tax or legal advice."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Line amount","Qty x Rate"],["Subtotal","Sum of lines"],["GST","Subtotal x 18%"],["Total","Subtotal + GST"]]}],
 faq:[["What does the first two lines mean?","The first non-empty line is the seller and the second is the buyer."]],
 related:["gst-invoice","invoice-gen","quote-gen","purchase-order"]
};

TOOL_DOCS["purchase-order"]={
 lead:"Build a text purchase order from buyer, vendor and item lines, with a date-based PO number and an order total.",
 steps:["Type the buyer on line 1 and the vendor on line 2.","Add items as Description | Qty | Rate.","Press Run and copy the order."],
 tips:["Add delivery date and payment terms by hand.","Keep the PO number in your records."],
 traps:["No tax is added, and the PO number is built from today's date, so two orders on one day share a number.","Quantity defaults to 1 and rate to 0 when missing."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Line amount","Qty x Rate"],["Order total","Sum of lines"],["PO number","PO- plus today's date as YYYYMMDD"]]}],
 faq:[["Is a purchase order a contract?","It can be, depending on terms and law, so seek advice where it matters."]],
 related:["quote-gen","invoice-gen","packing-slip","proforma-invoice"]
};

TOOL_DOCS["latex-escape"]={
 lead:"Escape plain text for LaTeX, or type a symbol name such as alpha or sum to get its command.",
 steps:["Paste text, or type one symbol name.","Press Run.","Copy the escaped text."],
 tips:["Run text through it before placing it in a LaTeX document.","Use symbol names for quick lookups."],
 traps:["Only the listed characters are escaped, and quotes, dashes and Unicode letters are unchanged.","Symbol lookup works only for the listed names and needs the whole input to be that name."],
 cheat:[{t:"Escapes",c:["Character","LaTeX"],r:[["&","\\&"],["%","\\%"],["$","\\$"],["#","\\#"],["_","\\_"],["{","\\{"],["}","\\}"],["~","\\textasciitilde{}"],["^","\\textasciicircum{}"],["\\","\\textbackslash{}"]]},
  {t:"Symbol names",c:["Name","Command"],r:[["alpha","\\alpha"],["beta","\\beta"],["pi","\\pi"],["sum","\\sum"],["infty","\\infty"],["leq","\\leq"],["geq","\\geq"],["neq","\\neq"],["times","\\times"],["rightarrow","\\rightarrow"],["checkmark","\\checkmark"]]}],
 faq:[["Is checkmark built in?","It needs a package such as amssymb or dingbat in your document."]],
 related:["latex-editor","latex-busytex","json-escape","string-escape-multi"]
};

TOOL_DOCS["resume-keyword-check"]={
 lead:"Compare a job description with your resume and see which keywords from the description appear in your resume.",
 steps:["Paste the job description.","Add a line containing only --- below it.","Paste your resume after the line and press Run."],
 tips:["Add missing keywords only when they truly describe your experience.","Use exact terms from the job post, such as tool names."],
 traps:["Matching is by single words, so phrases are split and plural or variant forms count as different.","Coverage is a rough guide, not how any employer's applicant system scores you.","The separator must be a line of exactly three hyphens."],
 cheat:[{t:"Input layout",c:["Part","Content"],r:[["Top","Job description"],["Separator","--- on its own line"],["Bottom","Your resume text"]]}],
 faq:[["Are common words ignored?","Yes, a short list of stopwords and words under 3 letters are skipped."]],
 related:["resume-builder","cover-letter","text-analyzer","word-frequency"]
};

TOOL_DOCS["latex-editor"]={
 lead:"Write LaTeX and see a live preview of sections, paragraphs and maths via KaTeX, with a download of the .tex source.",
 steps:["Type or paste LaTeX.","Press Run to refresh the preview and the summary.","Use Download .tex to compile with a full TeX engine."],
 tips:["Wrap inline maths in $...$ and display maths in \\[ ... \\].","Compile the downloaded file in Overleaf or pdflatex for final output."],
 traps:["The preview covers structure and maths, not packages, tables or page layout, so it is not a print-accurate PDF.","For a real PDF in the browser use LaTeX to PDF (BusyTeX)."],
 cheat:[{t:"Basics",c:["Goal","LaTeX"],r:[["Section","\\section{Title}"],["Subsection","\\subsection{Title}"],["Inline maths","$E = mc^2$"],["Display maths","\\[ x = \\frac{a}{b} \\]"],["Sum","\\sum_{i=1}^{n} x_i"]]}],
 faq:[["What does the summary show?","Line, word and section counts and the \\begin environments used."]],
 related:["latex-busytex","latex-escape","markdown-editor","md-html"]
};

TOOL_DOCS["resume-builder"]={
 lead:"Build a one-page resume from a form, watch a styled preview update, then download a styled HTML file and a plain-text version for ATS paste-ins.",
 steps:["Fill in name, target title, contact details, location and a one or two line summary.","Enter skills comma-separated, one experience per line as Title | Company | Dates | achievement; achievement, and education as Qualification | Institution | Year.","Press Run to refresh the preview.","Use Download HTML resume, or copy the plain-text version shown below."],
 tips:["Lead each role with measurable achievements.","Print the HTML file to PDF from your browser if you need a PDF."],
 traps:["Everything stays in the page, so download your file before closing the tab.","Separate achievements with a semicolon. Using | inside an achievement breaks the fields."],
 cheat:[{t:"Input formats",c:["Field","Format"],r:[["Skills","Snowflake, dbt, SQL"],["Experience","Title | Company | Dates | achievement; achievement"],["Education","Qualification | Institution | Year"]]}],
 faq:[["Which file do I submit?","Many employers prefer PDF or plain text, so print the HTML to PDF or paste the text into their form."]],
 related:["resume-keyword-check","cover-letter","email-signature","text-analyzer"]
};

TOOL_DOCS["column-extract"]={
 lead:"Pull chosen columns out of pasted delimited text such as logs, TSV, CSV, semicolon or pipe-separated data, without opening a spreadsheet.",
 steps:["Paste the text.","Pick the Delimiter: whitespace runs, tab, comma, semicolon or pipe.","Type columns as numbers or a range, such as 1, 3 or 2-4, and press Run."],
 tips:["Column numbers start at 1 and keep the order you type.","Use whitespace mode for aligned logs, since runs of spaces count as one separator."],
 traps:["Quoted CSV fields containing the delimiter are not understood. Use CSV Studio for those.","Rows missing a requested column are skipped and counted in the footer."],
 cheat:[{t:"Column specs",c:["Spec","Columns picked"],r:[["1","First column"],["3,4","Third and fourth"],["2-4","Second to fourth"],["1,3-5","First, then third to fifth"]]}],
 faq:[["Why were some rows skipped?","They did not have all the requested columns for the selected delimiter."]],
 related:["csv-json","sort-lines","find-replace","lines-filter"]
};

TOOL_DOCS["iban-check"]={
 lead:"Check an IBAN's length and mod-97 checksum, and see its country, check digits and account part. The calculation runs in your browser.",
 steps:["Paste an IBAN. Spaces are fine.","Press Run.","Read the verdict and the parts."],
 tips:["Use test IBANs rather than live account numbers.","A failing checksum usually means a mistyped or swapped digit."],
 traps:["A passing result shows only that the number is well-formed, not that the account exists or is the right one.","Country lengths are known for a built-in list only. Other countries get the checksum only.","US, India and Australia do not use IBAN, and the tool says so."],
 cheat:[{t:"Checksum method",c:["Step","Detail"],r:[["1","Remove spaces and upper-case"],["2","Move the first 4 characters to the end"],["3","Replace letters with numbers, A=10 to Z=35"],["4","Take the number mod 97"],["5","Valid if the remainder is 1"]]},
  {t:"Example lengths",c:["Country","Length"],r:[["GB","22"],["DE","22"],["FR","27"],["NL","18"],["ES","24"],["IT","27"],["AE","23"]]}],
 faq:[["Is my IBAN sent anywhere?","No, the check runs locally, but avoid pasting live numbers into any site you do not trust."]],
 related:["luhn-check","barcode-gen","vat-calc","crc32"]
};

TOOL_DOCS["braille"]={
 lead:"Convert text to Unicode Braille patterns in English grade-1 (letters, numbers and common punctuation), or paste Braille patterns to convert them back.",
 steps:["Type text, or paste Braille patterns to decode.","Press Run.","Copy the result."],
 tips:["Capitals use a capital sign before the letter and numbers use a number sign.","Use it to learn cell patterns or build accessibility demos."],
 traps:["Only uncontracted grade-1 is supported. Real books and signs use grade-2 contractions.","Unsupported characters pass through unchanged, and the output is not a certified transcription."],
 cheat:[{t:"Signs",c:["Sign","Braille","Meaning"],r:[["Capital","⠠","Next letter is a capital"],["Number","⠼","Digits follow as a to j"],["a","⠁","Letter a"],["b","⠃","Letter b"],["1","⠼⠁","Number one"],[".","⠲","Full stop"],[",","⠂","Comma"],["?","⠦","Question mark"]]}],
 faq:[["Is it for printing embossed Braille?","No. It produces Unicode Braille characters for display."]],
 related:["morse","nato","unicode-inspector","fancy-text"]
};

TOOL_DOCS["bionic-reading"]={
 lead:"Bold the first part of every word using Markdown ** markers, to give your eye anchors for faster skimming.",
 steps:["Paste your text.","Press Run.","Paste the result where Markdown is rendered, or read it with the markers."],
 tips:["It suits long documentation or articles you only need to skim.","Whether it helps is personal, so test it on your own reading."],
 traps:["Only letters A to Z and apostrophes are bolded, so accented and non-Latin words are not changed.","The bold amount is half of each word, rounded up, and one letter for short words."],
 cheat:[{t:"Bold portion",c:["Word length","Letters bolded"],r:[["1","1"],["2 to 3","1"],["4 to 5","half rounded up, 2 or 3"],["8","4"]]}],
 faq:[["Why do I see asterisks?","They are Markdown bold markers and show as bold in apps that render Markdown."]],
 related:["md-html","text-cleaner","readability","fancy-text"]
};

TOOL_DOCS["cover-letter"]={
 lead:"Create a short cover letter from your details and a list of specific achievements, one per line.",
 steps:["Enter your name, the role, company, years of experience and a headline skill, and optionally the hiring manager's name.","Type your strongest achievements, one per line, in the main box.","Press Run and edit the letter before sending."],
 tips:["Use numbers and outcomes in your achievement lines.","Rewrite the closing in your own voice."],
 traps:["The wording is a fixed template, so tailor it to the job.","Role, company and at least one achievement are required.","It is a draft for you to review before sending, not a finished letter."],
 cheat:[{t:"Letter structure",c:["Part","Source"],r:[["Greeting","Hiring manager, or Hiring Manager"],["Opening","Role, company, years and headline skill"],["Body","Your achievements as bullets"],["Close","Fixed sentence and your name"]]}],
 faq:[["How long should the achievements be?","A few lines. Concrete results are more persuasive than general claims."]],
 related:["resume-builder","resume-keyword-check","email-signature","text-counters"]
};

TOOL_DOCS["privacy-policy-gen"]={
 lead:"Draft a plain-language privacy policy from the data you collect and why. It is a template to review and complete, not legal advice.",
 steps:["Enter the service name, company, privacy contact email and effective date.","List data collected one per line, as data - purpose.","Press Run, fill the bracketed notes and have it reviewed."],
 tips:["Be specific about each purpose.","Update it whenever you add new data collection."],
 traps:["Not legal advice. Check it against the privacy laws that apply to your users, such as the GDPR or India's DPDP Act, before publishing.","Standard clauses, such as a 30-day reply and not selling data, are only suggestions and must match what you really do.","Bracketed notes for processors and retention periods must be completed or removed."],
 cheat:[{t:"Sections produced",c:["Section","What it covers"],r:[["1","What we collect and why"],["2","How we use it"],["3","How long we keep it"],["4","Your choices and contact"],["5","Changes"]]}],
 faq:[["Which separators work for data and purpose?","A spaced hyphen, a dash or a vertical bar."]],
 related:["terms-gen","nda-gen","license-gen","readme-gen"]
};

TOOL_DOCS["terms-gen"]={
 lead:"Draft plain terms of service for a small service, covering use, content, liability and changes. It is a template to review, not legal advice.",
 steps:["Enter service name, company, governing law place and contact email.","Optionally list prohibited uses, one per line. A standard set is used if you add none.","Press Run and complete the bracketed notes."],
 tips:["Describe what your service actually does in the first section.","Have a lawyer check the liability wording."],
 traps:["Not legal advice. Liability and consumer rules vary by country.","Bracketed notes are prompts you must complete or remove."],
 cheat:[{t:"Sections produced",c:["Section","Topic"],r:[["1","The service"],["2","Acceptable use"],["3","Your content"],["4","Availability and liability"],["5","Changes and contact"]]}],
 faq:[["Does it cover payments or subscriptions?","No. Add those clauses yourself."]],
 related:["privacy-policy-gen","nda-gen","license-gen","readme-gen"]
};

TOOL_DOCS["nda-gen"]={
 lead:"Draft a mutual non-disclosure agreement from the parties, purpose, term and the categories of information covered. It is a template to have reviewed before signing, not legal advice.",
 steps:["Enter Party A, Party B, the purpose, term in years and governing law.","List the categories of confidential information, one per line.","Press Run and review the draft."],
 tips:["State the purpose narrowly.","Have both parties' advisers read it before signing."],
 traps:["Not legal advice. Enforceability depends on the law that applies to you.","The draft is generic, with fixed clauses for use, exclusions and return of information, so check it fits your deal.","At least one category is required."],
 cheat:[{t:"Clauses produced",c:["Clause","Content"],r:[["1","Definition of Confidential Information"],["2","Obligations of each party"],["3","Exclusions"],["4","Term and return or destruction"],["5","Governing law, no obligation"]]}],
 faq:[["Is it one-way or mutual?","Mutual, so both parties are bound."]],
 related:["terms-gen","privacy-policy-gen","license-gen","thumbmark"]
};

TOOL_DOCS["retirement-plan"]={
 lead:"Project whether your savings will reach the corpus your spending needs at retirement, with inflation on both sides, and the extra monthly investment that closes any gap.",
 steps:["Enter current, retirement and plan-until ages, then monthly spending today, savings invested and monthly investment.","Set inflation, return before retirement and return in retirement.","Press Run and read the needed and projected corpus and the gap."],
 tips:["Re-run the plan every year with actual balances.","Test a lower return for a cautious view."],
 traps:["A planning model, not financial advice. Returns are smooth annual rates, contributions are at month-end, and tax, pension income and one-off goals are ignored.","Ages must run in order: current, then retirement, then plan-until."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Spending at retirement","Monthly x (1 + inflation)^years to retire"],["Corpus needed","Annual spend x (1 - q^N) / (post - inflation), q = (1+inflation)/(1+post)"],["Savings grown","Savings x (1 + pre)^years"],["Monthly investments","M x ((1+i)^m - 1) / i, i = pre/12"],["Gap","Corpus needed - projected"]]}],
 faq:[["What if post-retirement return equals inflation?","The corpus is annual spend times years divided by (1 + return)."]],
 related:["sip-calc","inflation-calc","ppf-calc","savings-goal"]
};

TOOL_DOCS["dca-calc"]={
 lead:"Model a fixed monthly purchase while the price moves at a steady monthly rate, and see units, average cost and the outcome against a lump sum.",
 steps:["Enter amount per purchase, number of months, starting price, monthly price change and fee per purchase.","Press Run.","Read units, average cost, final value and the lump-sum comparison."],
 tips:["Try a negative change to see averaging at work.","Add a realistic fee."],
 traps:["A scenario model with a perfectly steady price, not a prediction or financial advice.","Months are capped at 600, and a monthly change of -100% or worse is rejected."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Price in month t","Start x (1 + change)^t, t from 0"],["Units bought","Amount x (1 - fee) / price"],["Average cost","Invested / total units"],["Final value","Units x last price"],["Lump sum units","Total invested x (1 - fee) / start price"]]}],
 faq:[["Does the fee reduce units?","Yes, fees are taken from each purchase before units are bought."]],
 related:["sip-calc","cagr","roi-calc","compound-interest"]
};

TOOL_DOCS["loan-payoff"]={
 lead:"See what an extra monthly payment does to a loan: months saved, interest saved and the yearly balance, simulated month by month.",
 steps:["Enter loan amount, interest rate, term in years and extra payment per month.","Press Run.","Compare the plain schedule with the extra-payment plan."],
 tips:["Even small extras shorten the term.","Check that your lender applies extras to principal."],
 traps:["Rate is assumed fixed and the extra always goes to principal, with no prepayment charges. Results are estimates, not financial advice.","Term must be at least 1 year, up to 40."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Monthly rate r","Rate / 1200"],["EMI","P x r / (1 - (1+r)^-n)"],["Each month","Interest = balance x r, principal = EMI + extra - interest"],["Interest saved","Plain interest - interest with extra"]]}],
 faq:[["Is the last payment smaller?","Yes, it is trimmed to the remaining balance."]],
 related:["amortization","emi","mortgage-calc","compound-interest"]
};

TOOL_DOCS["glitch-text"]={
 lead:"Make Zalgo-style glitch text by stacking combining marks above, through and below each character.",
 steps:["Type your text.","Choose Light, Medium or Heavy.","Press Run and copy the result."],
 tips:["Press Run again for a different random pattern.","Use Light for readable results."],
 traps:["Heavy text can overflow lines, break layouts and be unreadable to screen readers.","The underlying letters stay intact, but some sites strip combining marks."],
 cheat:[{t:"Marks added per character",c:["Intensity","Above","Through","Below"],r:[["Light","1","0","1"],["Medium","3","1","3"],["Heavy","7","2","7"]]}],
 faq:[["Can I undo it?","Use Text Scrub with accents removal to strip the combining marks."]],
 related:["text-scrub","fancy-text","fancy-plain","vertical-text"]
};

TOOL_DOCS["text-scrub"]={
 lead:"Remove punctuation, strip accents and diacritics, and optionally straighten smart quotes, in one pass.",
 steps:["Paste your text.","Tick the cleanups you want: punctuation, accents, smart quotes.","Press Run and read what was removed."],
 tips:["Run accents and punctuation together for search-friendly text.","Straighten quotes first if you want to keep them as plain ASCII."],
 traps:["Removing punctuation also deletes symbols, such as %, + and @, and apostrophes.","Letters with no decomposition into a base letter, such as the German sharp s, stay as they are."],
 cheat:[{t:"Examples",c:["Input","Accents","Punctuation"],r:[["Café","Cafe","Café"],["señor!","senor!","señor"],["It's","It's","Its"]]}],
 faq:[["What if nothing is ticked?","The tool asks you to tick at least one cleanup."]],
 related:["smart-quotes","text-cleaner","batch-slug","glitch-text"]
};

TOOL_DOCS["lines-filter"]={
 lead:"Filter a list of lines by content: remove lines containing a word, or keep only those that do.",
 steps:["Paste the lines.","Enter the text to match and choose an Action.","Tick regular expression or case-sensitive if needed, then press Run."],
 tips:["Use regex such as ^ERROR or \\d{4} for flexible patterns.","Check the footer for the counts removed and kept."],
 traps:["Matching ignores case unless Case-sensitive is ticked.","An empty pattern gives an error, and an invalid regex shows the error message.","Remove NON-matching and Keep only matching give the same result."],
 cheat:[{t:"Actions",c:["Action","Result"],r:[["Remove matching lines","Drops lines that contain the text"],["Keep only matching lines","Keeps lines that contain the text"],["Remove NON-matching lines","Same as keep"]]},
  {t:"Handy regex",c:["Pattern","Matches"],r:[["^ERROR","Lines starting with ERROR"],["timeout$","Lines ending with timeout"],["\\d{4}","Four digits in a row"],["a|b","Either a or b"]]}],
 faq:[["Can I filter on several words?","Yes, use a regex such as ERROR|WARN."]],
 related:["remove-empty","dedupe-lines","sort-lines","regex"]
};

TOOL_DOCS["word-sorter"]={
 lead:"Extract every word from a text and sort the words alphabetically, one per line, with duplicates removed by default.",
 steps:["Paste your text.","Optionally tick Reverse or Keep duplicates.","Press Run to see the sorted words and counts."],
 tips:["Use it to build glossaries and keyword lists.","Tick Keep duplicates to see every occurrence."],
 traps:["All words are lower-cased, and punctuation is dropped, though inner apostrophes and hyphens stay.","Sorting is by character code, so digits come before letters and accented letters sort after z."],
 cheat:[{t:"Options",c:["Option","Effect"],r:[["Default","Unique, A to Z"],["Reverse","Z to A"],["Keep duplicates","Every occurrence listed"]]}],
 faq:[["How is it different from Sort Lines?","Sort Lines sorts whole lines. This sorts the words inside the text."]],
 related:["sort-lines","word-frequency","dedupe-lines","text-analyzer"]
};

TOOL_DOCS["bytes-text"]={
 lead:"Convert text to a list of decimal UTF-8 byte values, or decode such a list back to text.",
 steps:["Type text, or paste byte values.","Tick Decode to go from bytes to text.","Press Run."],
 tips:["Separate bytes with spaces or commas, and 0x hex values are also accepted when decoding.","The footer shows the byte count."],
 traps:["Each value must be from 0 to 255, or you see an error.","Decoded bytes must be valid UTF-8 text."],
 cheat:[{t:"Examples",c:["Text","Bytes"],r:[["Hello","72 101 108 108 111"],["A","65"],["é","195 169"],["€","226 130 172"]]}],
 faq:[["Why does é give two numbers?","UTF-8 uses more than one byte for non-ASCII characters."]],
 related:["hex-text","text-binary","ascii-codes","utf8-converter"]
};

TOOL_DOCS["vertical-text"]={
 lead:"Stack text vertically with one character per line, for narrow banners, labels and acrostics.",
 steps:["Type your text.","Optionally tick Keep spaces as blank lines.","Press Run and copy the stacked text."],
 tips:["Each input line becomes its own block separated by a blank line.","Use all capitals for banner effects."],
 traps:["By default, spaces appear as a middle dot, which you may need to remove.","Wide emoji and combined characters can look uneven."],
 cheat:[{t:"Example",c:["Input","Output lines"],r:[["STACK","S, T, A, C, K, one per line"],["A B","A, then a dot, then B, or a blank line when spaces are kept"]]}],
 faq:[["What happens with several input lines?","Each is stacked separately with a blank line between."]],
 related:["reverse-text","fancy-text","ascii-art","text-repeater"]
};

TOOL_DOCS["shuffle-letters"]={
 lead:"Shuffle the letters inside each word while word order and punctuation stay in place.",
 steps:["Paste your text.","Keep or untick the option to keep first and last letters fixed.","Press Run, and press again for a new shuffle."],
 tips:["Keeping first and last letters gives the well-known readable scrambled text effect.","Use it for puzzles and fun posts."],
 traps:["Words under three letters are unchanged.","Results are random each time. Shuffling is not encryption, and digits and accented letters are treated as word boundaries."],
 cheat:[{t:"Behaviour",c:["Option","Effect"],r:[["Keep ends ticked","First and last letters fixed"],["Keep ends unticked","All letters shuffled"],["Punctuation","Stays in place around words"]]}],
 faq:[["Is it reversible?","No, the original order is not stored."]],
 related:["shuffle-lines","pig-latin","caesar","glitch-text"]
};

TOOL_DOCS["dup-words"]={
 lead:"Find over-used words and accidental repeats such as the the, with counts and percentages.",
 steps:["Paste your text.","Press Run.","Review the most repeated words, then the back-to-back doubles."],
 tips:["Edit doubles first, since they are plain mistakes.","Replace over-used words with more specific ones."],
 traps:["Common words such as the and and are counted and will top the list.","Only A to Z, digits and apostrophes make up words, and only the top 20 repeats are shown."],
 cheat:[{t:"Output sections",c:["Section","Meaning"],r:[["Most repeated","Words used more than once with count and share"],["Accidental doubles","Same word twice in a row"]]}],
 faq:[["Is it case sensitive?","No. The text is lower-cased first."]],
 related:["repeat-phrases","word-frequency","text-analyzer","readability"]
};

TOOL_DOCS["repeat-phrases"]={
 lead:"Find phrases of two to four words that appear more than once, longest first, with counts.",
 steps:["Paste a longer text.","Press Run.","Review the repeated phrases and decide what to reword."],
 tips:["Use it on proposals and docs to catch copy-paste seams.","Repeated boilerplate may be intentional, so check it."],
 traps:["Needs at least four words.","Shorter phrases contained in a longer one with the same count are hidden, and only the first 25 are shown."],
 cheat:[{t:"Rules",c:["Item","Value"],r:[["Phrase length","2 to 4 words"],["Minimum repeats","2"],["Order","Longest first, then count"],["Case","Ignored"]]}],
 faq:[["Why do I not see short phrases?","They are hidden when a longer phrase with the same count already contains them."]],
 related:["dup-words","word-frequency","text-analyzer","readability"]
};

TOOL_DOCS["fancy-plain"]={
 lead:"Turn Unicode-styled text such as bold, script, bubble, small caps and monospace back into plain letters.",
 steps:["Paste the styled text.","Press Run.","Copy the plain text."],
 tips:["Use it to make styled social text searchable.","Combining strikethrough marks are removed too."],
 traps:["Upside-down text is not reversed back, and characters without a plain equivalent stay as they are.","Only styles in the Mathematical Alphanumeric block, circled letters, circled digits and small caps are mapped."],
 cheat:[{t:"Styles handled",c:["Style","Example"],r:[["Bold","𝐃𝐚𝐭𝐚"],["Script","𝒽𝒾𝓇𝒾𝓃ℊ"],["Bubble","Ⓑⓤⓑⓑⓛⓔ"],["Small caps","sᴍᴀʟʟ"],["Strikethrough","combining line removed"]]}],
 faq:[["Why use it?","Styled characters are not normal letters, so search and sorting miss them."]],
 related:["fancy-text","glitch-text","text-scrub","unicode-inspector"]
};

TOOL_DOCS["revenue-calc"]={
 lead:"Project monthly revenue at a steady growth rate and see each month with a cumulative total.",
 steps:["Enter current monthly revenue, monthly growth and months to project (1 to 36).","Press Run.","Read each month, the total and the final month."],
 tips:["Run a low, medium and high growth case.","Use a realistic rate, since compounding grows fast."],
 traps:["A steady rate ignores churn and seasonality, so results are estimates, not financial advice.","Months beyond 36 are limited to 36."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Month m revenue","Now x (1 + g)^m"],["Total over n months","Sum of months 1 to n"],["Growth vs today","(Final / Now - 1) x 100%"]]}],
 faq:[["Is month 0 in the total?","No, the total covers months 1 to n."]],
 related:["cagr","breakeven","conversion-rate","ad-metrics"]
};

TOOL_DOCS["conversion-rate"]={
 lead:"Calculate a conversion rate from visitors and conversions, and see what a target rate needs.",
 steps:["Enter Visitors, Conversions and optionally a Target rate.","Press Run.","Read the rate, non-converters and the target comparison."],
 tips:["Use the same period and source for both numbers.","Compare against your own history before chasing benchmarks."],
 traps:["Visitors must be above zero.","Estimates for targets assume the same traffic or rate. Use Ad Metrics for CTR, CPC and ROAS."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Conversion rate","Conversions / Visitors x 100"],["Needed conversions","Visitors x Target% / 100, rounded up"],["Visitors needed at current conversions","Conversions / (Target% / 100), rounded up"]]}],
 faq:[["Example?","240 conversions from 10000 visitors is 2.40%."]],
 related:["ad-metrics","revenue-calc","percentage","roi-calc"]
};

TOOL_DOCS["latex-busytex"]={
 lead:"Compile LaTeX to a PDF with a real TeX engine (BusyTeX, WebAssembly) in your browser, with an optional bibliography.",
 steps:["Write or paste the document in main.tex, and a .bib file if needed.","Choose a Pipeline and Bibliography pass, then press Compile to PDF.","Read the engine log and view or download the PDF."],
 tips:["Use a desktop browser. The engine is heavy for phones.","Use the LaTeX Editor for a light preview with no download."],
 traps:["The first compile downloads about 130 MB from the BusyTeX project's public hosting, once, and your browser caches it.","Your .tex is compiled on your device and is not uploaded, but the engine files are fetched from the network.","Packages that are not in the bundled TeX Live set will fail, so check the log."],
 cheat:[{t:"Pipelines",c:["Option","Use"],r:[["XeTeX + bibtex8 + dvipdfmx","Unicode and system-style fonts"],["PdfTeX + bibtex8","Classic pdfLaTeX"],["Bibliography Auto","Runs when a .bib is given"]]}],
 faq:[["Can I stop a long compile?","Yes, use Stop engine."]],
 related:["latex-editor","latex-escape","markdown-editor","html-to-pdf"]
};
