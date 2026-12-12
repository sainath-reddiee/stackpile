"use strict";
var TOOL_DOCS=window.TOOL_DOCS||{};

TOOL_DOCS["lorem"]={
 lead:"Generate classic Lorem ipsum placeholder paragraphs for mockups, templates and layout tests, with no input text needed and nothing sent to a server.",
 steps:["Set Paragraphs, from 1 to 10. The box starts at 3.","Press Run to generate the paragraphs.","Copy the paragraphs into your design, document or test page."],
 tips:["Worked example: Paragraphs set to 2 gives two paragraphs separated by a blank line. The first begins 'Lorem ipsum dolor sit amet, consectetur adipiscing elit' and ends with 'eu fugiat nulla pariatur.' The second begins 'Ut enim ad minim veniam' and ends with 'anim id est laborum.'",
  "Choose the count by the space you are testing: 1 or 2 paragraphs for a card or sidebar, 3 for a short article body, and 8 to 10 when you want to check scrolling, page breaks or a long footer.",
  "Swap the filler for real words before anything is shared. Placeholder Latin hides real line lengths, so recheck headings and buttons once the true copy lands."],
 traps:["Symptom: Paragraphs set to 99 still returns 10 paragraphs. Cause: the count is clamped to a maximum of 10. Fix: run it again and paste the second batch below the first if a page needs more filler.",
  "Symptom: Paragraphs set to 0, or left blank, returns 3 paragraphs instead of none. Cause: a missing or zero value falls back to the default of 3. Fix: set 1 for the shortest output this tool makes.",
  "Symptom: later paragraphs repeat earlier sentences word for word. Cause: only five fixed sentences exist and they cycle, two per paragraph. Fix: treat repeats as expected in a layout test, or edit the pasted text by hand.",
  "Symptom: typing words into a text box changes nothing. Cause: this tool has no input text; the Paragraphs number is its only setting. Fix: change the number, then press Run again.",
  "Limits: there is no choice of words, sentences, characters, language or random seed, and every run with the same count returns identical text. Use Text Repeater when you need your own sentence repeated instead."],
 cheat:[{t:"Paragraph count behaviour",c:["Setting","Result"],r:[["1","One paragraph, two sentences"],["2","Two paragraphs, blank line between"],["3 (default)","Three paragraphs"],["Above 10","Capped at 10"],["0 or blank","Falls back to 3"]]},
  {t:"Which filler tool",c:["Need","Use"],r:[["Latin paragraphs for a layout","This tool"],["Your own line repeated many times","Text Repeater"],["Count the words you pasted","Word and Text Counter"],["Random order for a list","Shuffle Lines"]]}],
 faq:[["Does it need any input text?","No. The Paragraphs number is the only setting, and it starts at 3. Type a count from 1 to 10, press Run, and copy the Latin paragraphs into your mockup, template or layout test."],
  ["Why do the paragraphs repeat themselves?","The generator holds five fixed sentences and prints two per paragraph, cycling back to the start. Paragraph 6 therefore matches paragraph 1 exactly, which is fine for testing space but obvious if the filler is ever published."],
  ["Can I get words or sentences instead of paragraphs?","Not here. This tool only counts whole paragraphs, each made of two long sentences. For a shorter block, copy part of a paragraph, or use Text Repeater to repeat a short line of your own."],
  ["Is the output the same every time?","Yes. There is no randomness, so Paragraphs set to 2 always returns the same two paragraphs in the same order. That makes screenshots and layout comparisons stable from one run to the next."],
  ["Lorem generator or Text Repeater, which one?","Pick this tool when you want realistic looking body text to fill a design. Pick Text Repeater when the exact words matter, such as testing a heading, a label or a message shown many times."]],
 related:["text-counters","text-repeater","md-html","shuffle-lines"]
};

TOOL_DOCS["md-html"]={
 lead:"Convert a small, predictable subset of Markdown into HTML in your browser: headings up to level 3, bold, bullet lists, links and inline code.",
 steps:["Paste Markdown into Input, one block per line.","Press Run to convert it to HTML.","Copy the HTML into your page, CMS or email template and preview it once."],
 tips:["Worked example: '# Launch notes' plus 'All **checks** passed. See [the report](https://example.com/r) and run `make test`.' plus bullets '- Alpha' and '- Beta' returns exactly <h1>Launch notes</h1>, a paragraph holding <strong>checks</strong>, the link and <code>make test</code>, then a <ul> with two <li> items.",
  "Keep each paragraph on one long line. Blank lines are skipped, and every non-empty line becomes its own paragraph, so hard-wrapped text turns into many short paragraphs.",
  "Use it for quick notes and simple pages. When a document needs tables, images or nested lists, write it in the Markdown Editor or a full Markdown converter instead."],
 traps:["Symptom: '1. First' comes out as <p>1. First</p>. Cause: numbered lists are not converted; only lines starting with '- ' or '* ' become list items. Fix: rewrite the items as bullets, or number them by hand in HTML.",
  "Symptom: '#### Too deep' stays as plain text inside a paragraph. Cause: headings stop at ###, so four hashes match no rule. Fix: promote the heading to ### or add the <h4> tag yourself after converting.",
  "Symptom: '*italics*' and an image stay literal, and '![img](x.png)' becomes '!' plus a link. Cause: single asterisks and image syntax have no rule, while the link part still matches. Fix: use **bold** here and insert images in your CMS.",
  "Symptom: 'A & B <tag>' prints as 'A &amp; B &lt;tag&gt;' with the closing bracket untouched. Cause: only & and < are escaped, before bold, link and code rules run. Fix: check any raw HTML you pasted, because it will not survive as markup.",
  "Limits: link addresses are copied exactly as typed, with no safety check, and there is no support for tables, blockquotes, fenced code, horizontal rules or nested lists. Review the output before publishing it anywhere public."],
 cheat:[{t:"Supported syntax",c:["Markdown","HTML"],r:[["# Title","<h1>Title</h1>"],["## Title","<h2>Title</h2>"],["### Title","<h3>Title</h3>"],["- item or * item","<li>item</li> inside <ul>"],["**bold**","<strong>bold</strong>"],["[text](url)","<a href=\"url\">text</a>"],["`code`","<code>code</code>"]]},
  {t:"Not converted",c:["Markdown","What happens"],r:[["1. numbered item","Plain paragraph"],["#### level four","Plain paragraph"],["*italics*","Asterisks kept"],["![alt](img.png)","Bang kept, link made"],["| table | rows |","Plain paragraphs"]]}],
 faq:[["Why did my numbered list stay as text?","Only bullet lists are converted, meaning lines that start with a dash or asterisk and a space. A line such as '1. First' matches no list rule, so it is wrapped in paragraph tags with the number still visible."],
  ["Why is every line its own paragraph?","The converter works line by line and wraps each non-empty line in its own paragraph tags. It never joins wrapped lines, so keep one whole paragraph on a single line and use blank lines only as spacing."],
  ["Does it handle tables, images or code blocks?","No. Headings to level 3, bold, bullets, links and inline code are the whole set. Tables, images, italics, blockquotes and fenced code blocks pass through as text, so a longer document needs a fuller Markdown tool."],
  ["Is the HTML safe to publish as it comes out?","Mostly, but check it first. Ampersands and opening brackets are escaped, yet link addresses are copied exactly as typed with no checking. Preview the result and confirm every link points where you expect before publishing."],
  ["Markdown to HTML or the Markdown Editor?","Use this converter for a one-way paste of simple notes into HTML. Use the Markdown Editor when you want to write and preview a document side by side, and the TOC Generator when you need a contents list."]],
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
 steps:["Paste text to encode, or hex pairs to decode.","Tick Decode hex instead when going from hex to text.","Press Run, then copy the converted text or pairs."],
 tips:["Worked example: encoding 'Hi!' returns '48 69 21', one pair per byte. Ticking Decode hex instead and pasting '48 69 21' returns 'Hi!' again, because plain ASCII survives the round trip in both directions.",
  "Use encode when inspecting what bytes a string really contains, and decode when a log, packet capture or config hands you hex. Spaces and line breaks in hex input are ignored, so wrapped dumps paste in cleanly.",
  "Keep the pairs grouped when sharing output with another tool. Some decoders want continuous hex with no spaces, so remove spaces elsewhere if a downstream system rejects the spaced form."],
 traps:["Symptom: 'café' encodes to '63 61 66 c3 a9' but decoding that returns 'cafÃ©'. Cause: encoding writes UTF-8 bytes, while decoding turns each byte into one character. Fix: decode multi-byte text with a UTF-8 aware tool instead.",
  "Symptom: decoding 'zz 48' gives an invisible character before H, with no error. Cause: invalid pairs parse as zero and become a NUL character. Fix: check the input for non-hex letters, especially the letter O typed for zero.",
  "Symptom: decoding '486' returns H plus a control character. Cause: input is read in pairs, so a lone final digit forms its own byte. Fix: pad odd-length hex to an even number of digits before decoding.",
  "Symptom: '0x48' decodes to a NUL then H. Cause: the 0x prefix is not recognised, so '0x' is read as a byte pair. Fix: strip 0x prefixes and commas from C-style arrays before pasting the hex here.",
  "Limits: there is no checksum, no error reporting and no choice of spacing or case in the output, which is always lower-case pairs. Empty input simply returns empty output in both directions."],
 cheat:[{t:"Common ASCII in hex",c:["Char","Hex","Char","Hex"],r:[["A","41","a","61"],["H","48","i","69"],["0","30","space","20"],["newline","0a","tab","09"],["~","7e","!","21"]]},
  {t:"Direction check",c:["You have","Setting"],r:[["Readable text","Decode unticked, get hex pairs"],["Hex pairs, ASCII expected","Tick Decode hex instead"],["Hex of accented text","Decode elsewhere, UTF-8 aware"],["Decimal byte list","Use Bytes to Text instead"]]}],
 faq:[["Why does text come out with spaces between bytes?","Each byte is printed as two hex digits joined by a single space, which keeps pairs readable and pastes straight back in for decoding. If another system wants continuous hex, remove the spaces with Find and Replace."],
  ["Why does accented text not round-trip?","Encoding follows UTF-8, so é becomes the two bytes c3 a9, but decoding maps each byte to its own character and produces Ã©. Plain ASCII is unaffected; anything beyond it needs a decoder that reassembles UTF-8."],
  ["What happens with invalid hex?","Nothing dramatic: a pair that is not valid hex becomes a NUL character, and an odd final digit becomes a small byte, with no warning either way. Scan the output for missing or invisible characters when the input was hand-typed."],
  ["Does it accept 0x prefixes or commas?","No. Only whitespace is stripped, so '0x48' is read as the pairs 0x and 48, giving a NUL before the H. Clean C-style arrays down to bare pairs before decoding, or the output will be quietly wrong."],
  ["Hex or Base64 for sharing data?","Hex doubles the size but stays readable byte by byte, which suits debugging and short payloads. Base64 is about a third larger than the original and better for moving files or long strings through text-only channels."]],
 related:["text-binary","bytes-text","base64","ascii-codes","number-base"]
};

TOOL_DOCS["morse"]={
 lead:"Translate plain text into Morse code, or decode dotted and dashed groups back into letters, digits and three punctuation marks, entirely in your browser.",
 steps:["Type words to encode, or Morse groups to decode.", "Tick Decode Morse instead only when the input is already Morse.", "Press Run, then copy the single line it returns."],
 tips:[
  "Worked example: encoding 'HI THERE' returns '.... ..  /  - .... . .-. .' with a slash marking the word gap. Ticking Decode Morse instead and pasting that same line returns 'HI THERE' in capitals.",
  "Leave Decode unticked for ordinary words and tick it for dots and dashes; there is no auto-detection. When decoding, keep one space between letter groups and a slash between words, because spacing is the only structure the decoder reads.",
  "Send short, high-value strings this way: call signs, room numbers, a name on a badge. Long paragraphs become hard to proofread, so split them into words and decode your own output once as a check."],
 traps:[
  "Symptom: decoding '.... ..-- / ' returns 'H? ?'. Cause: '..--' matches no letter, and the empty group after the trailing slash also becomes a question mark. Fix: remove stray groups and check each cluster against the cheat table.",
  "Symptom: decoding '.... ../-....' returns 'HI 6' instead of 'HI T'. Cause: without spaces around the slash, '../-....' is read as letter groups split by that slash, not as two words. Fix: write '.... .. / -' with spaces hugging the slash.",
  "Symptom: encoding 'A! B? 2.' keeps the exclamation mark as '!' while '?' and '.' become '..--..' and '.-.-.-'. Cause: only full stop, comma and question mark are mapped punctuation. Fix: spell out other symbols in words before encoding.",
  "Symptom: a line break in the input survives into the Morse output, splitting it across lines. Cause: encoding maps characters one by one and passes unknown characters, including newlines, through unchanged. Fix: join the text into one line first.",
  "Limits: decoded text is always upper case, accented letters are not mapped, and empty input decodes to a single '?'. There is no audio playback, timing practice or prosign support, so use it for translation, not sending practice."],
 cheat:[
  {t:"Letters",c:["Letter", "Morse", "Letter", "Morse"],r:[["A", ".-", "N", "-."],["B", "-...", "O", "---"],["C", "-.-.", "P", ".--."],["D", "-..", "Q", "--.-"],["E", ".", "R", ".-."],["F", "..-.", "S", "..."],["G", "--.", "T", "-"],["H", "....", "U", "..-"],["I", "..", "V", "...-"],["J", ".---", "W", ".--"],["K", "-.-", "X", "-..-"],["L", ".-..", "Y", "-.--"],["M", "--", "Z", "--.."]]},
  {t:"Digits and punctuation",c:["Character", "Morse"],r:[["1 to 5", ".---- ..--- ...-- ....- ....."],["6 to 0", "-.... --... ---.. ----. -----"],[". (full stop)", ".-.-.-"],[", (comma)", "--..--"],["? (question mark)", "..--.."],["Word gap", "/ with spaces around it"]]}],
 faq:[
  ["How do I mark the gap between words?","Encoding puts a slash between words automatically, as in '.... ..  /  - .... . .-. .' for HI THERE. When decoding by hand, keep spaces around that slash so each side is read as its own word."],
  ["Why did a question mark appear in my decoded text?","Any group that matches no letter, digit or mapped punctuation decodes to '?', and so does an empty group left by a trailing slash. Compare the suspect group with the table, then fix the dots and dashes."],
  ["Which characters can it encode?","Letters A to Z, digits 0 to 9, full stop, comma and question mark. Anything else, such as an exclamation mark, apostrophe or accented letter, passes through unchanged, which usually means you should reword it first."],
  ["Does case matter in either direction?","No. Encoding upper-cases your text before mapping it, and decoding always returns capital letters. If the original capitalisation matters, note it separately, because Morse itself carries no upper or lower case distinction at all."],
  ["Morse or the NATO alphabet for a code?","Choose Morse when the message must travel as dots, dashes, flashes or taps. Choose the NATO alphabet when a person will read the code aloud, because spoken words like Kilo and Dash survive a noisy phone line better."]],
 related:["nato", "braille", "caesar", "leet"]
};

TOOL_DOCS["lang-detect"]={
 lead:"Name the language of pasted text on your own device: script detection for non-Latin alphabets, plus stopword scoring across 12 Latin-script languages.",
 steps:["Paste at least a full sentence. Longer text scores better.","Press Run to identify the language.","Read the detected language, confidence and runner-up scores."],
 tips:["Worked example: a Spanish sentence about a fox, 'El zorro marrón rápido salta sobre el perro perezoso, y luego corre hacia el bosque con el viento de la mañana.', returns Detected language: Spanish with Confidence: high, 9 of 21 words matching Spanish stopwords for a 47% match, ahead of French, Italian and Romanian at 10% each.",
  "Give it ordinary prose, not a list of names. The Latin-script score rests on small common words such as the, el, der and le, so headlines, addresses and product names give it little to grip.",
  "Check the runner-up scores whenever confidence reads medium or low. A close second place usually means the text is short, mixed, or a language outside the twelve scored."],
 traps:["Symptom: the error 'Paste at least a few words of text first.' Cause: the trimmed input is under three characters. Fix: paste a full sentence or more, since two letters carry no language signal at all.",
  "Symptom: the error 'No letters found in that text', followed by advice to paste words. Cause: digits and symbols contain no letters to classify. Fix: remove the numbers-only content and paste actual words from the document.",
  "Symptom: 'Bonjour merci beaucoup' returns 'No stopword match in any of the 12 Latin-script languages scored'. Cause: none of those three words is a French stopword in the built-in list. Fix: paste a longer, ordinary sentence with small connecting words.",
  "Symptom: Devanagari text is named 'Devanagari (Hindi / Marathi)' rather than one language. Cause: script detection cannot separate languages sharing an alphabet, and Cyrillic is only judged between Russian and Ukrainian. Fix: use the script answer as a shortlist, then confirm by reading.",
  "Limits: only 12 Latin-script languages are scored, a script under 30% of letters is ignored, and Han text is called Chinese unless kana appears. Short or mixed text can be wrong, so low confidence means verify elsewhere."],
 cheat:[{t:"Latin-script languages scored",c:["Language","Signature letters giving a bonus"],r:[["English, Dutch, Swedish, Italian, Indonesian","None"],["Spanish","ñ, inverted ? and !"],["Portuguese","ã, õ, ç"],["Turkish","ğ, ı, ş"],["Romanian","ă, â, î, ș, ț"],["Polish","ł, ą, ę, ż, ź, ć, ń, ś"],["German","ß"],["French","œ"]]},
  {t:"Confidence from stopword share",c:["Share of words matching","Label"],r:[["25% or more","high"],["12% to under 25%","medium"],["Under 12%","low"],["Script at 30%+ of letters","high, by script"]]}],
 faq:[["Does my text leave this browser?","No. Script ranges and stopword lists are built into the page, so detection runs entirely in your browser. Nothing you paste is uploaded, which makes it safe for drafts, messages and documents you would not share."],
  ["How much text does it need?","A full sentence is the practical minimum, and a paragraph is better. Latin-script scoring counts small common words, so a three-word greeting can return no match at all, while twenty ordinary words usually settle the answer clearly."],
  ["Which languages can it name?","Twelve Latin-script languages are scored by stopwords, from English and Spanish to Polish and Romanian. Non-Latin text is named by script, covering Telugu, Tamil, Bengali, Devanagari, Arabic, Hebrew, Greek, Cyrillic, Chinese, Japanese, Korean and Thai."],
  ["Why did it name a script instead of a language?","Several languages share one alphabet, so the honest answer is the script plus the likely pair, such as Devanagari for Hindi or Marathi. Cyrillic goes one step further and picks Russian or Ukrainian by stopwords."],
  ["What does low confidence actually mean?","Under 12% of words matched the winning language, so the text is short, full of names, mixed, or outside the twelve scored languages. Paste more ordinary prose, and check how close the runner-up scores are before trusting it."]],
 related:["text-counters","text-analyzer","unicode-inspector"]
};

TOOL_DOCS["text-cleaner"]={
 lead:"Strip HTML tags, collapse repeated spaces and tabs, trim every line and squeeze runs of blank lines down to a single blank line.",
 steps:["Paste messy text or HTML copied from a page, email or document.","Press Run to clean it in one pass.","Copy the cleaned text, leaving behind the character count footer."],
 tips:["Worked example: '<p>  Mira   packed 12  boxes </p>' then two blank lines then '<p>Next &amp; last</p>' returns 'Mira packed 12 boxes', one blank line, 'Next &amp; last', and the footer '-- 58 → 37 characters'.",
  "There are no settings to tune, so choose by job: this tool when spacing and stray tags both need fixing, Remove Empty Lines when only blank lines should go, and Strip HTML when entities must become real characters.",
  "Clean a copy, not your only original. The pass is destructive, so keep the source text until you have checked that paragraph breaks and symbols survived the way you wanted."],
 traps:["Symptom: '<p>One</p><p>Two</p>' comes out as 'OneTwo' with no gap. Cause: tags are deleted, not replaced with spaces or line breaks. Fix: put a real line break between blocks first, or use Strip HTML, which turns closing block tags into breaks.",
  "Symptom: '&amp;' stays as '&amp;' instead of becoming '&'. Cause: this cleaner removes tags only and never decodes HTML entities. Fix: run the same source through Strip HTML when readable symbols matter more than spacing.",
  "Symptom: 'a < b > c' loses the middle and returns 'a c'. Cause: anything between '<' and the next '>' looks like a tag to the simple pattern. Fix: reword comparisons in words, or restore that fragment by hand afterwards.",
  "Symptom: script or style code appears in the cleaned text. Cause: only the surrounding tags are removed, so their inner text is kept like any other words. Fix: delete those blocks from the source before pasting it here.",
  "Limits: indentation is trimmed from every line, so code, tables and verse lose their shape, and the footer count line is part of the output. Copy only the text above the footer when pasting into a document."],
 cheat:[{t:"What changes",c:["Input","Output"],r:[["<p>Hi</p>","Hi"],["a    b (four spaces)","a b"],["   padded   ","padded"],["Three blank lines in a row","One blank line"],["Next &amp; last","Next &amp; last (unchanged)"]]},
  {t:"Which cleaner",c:["Job","Use"],r:[["Tags plus messy spacing","This tool"],["Entities decoded, bullets kept","Strip HTML"],["Every blank line deleted","Remove Empty Lines"],["Straight quotes fixed","Smart Quotes"]]}],
 faq:[["Does it change line breaks?","Single line breaks stay where they are, and a run of blank lines becomes exactly one blank line. Leading and trailing blank lines disappear entirely, so paragraph spacing survives while the ragged gaps from copying are tidied away."],
  ["Why did two paragraphs join into one word?","Tags are deleted without leaving a space or break behind, so '<p>One</p><p>Two</p>' becomes 'OneTwo'. Add a line break between the blocks in your source, or use Strip HTML, which converts closing paragraph tags into breaks."],
  ["Does it decode things like &amp; or &nbsp;?","No. Entities pass through untouched, which is why the worked example still shows '&amp;' after cleaning. Strip HTML is the sibling tool that decodes entities into ordinary characters while removing the tags around them."],
  ["What does the footer count mean?","The footer reports the character length before and after cleaning, for example '-- 58 → 37 characters'. It is a quick sanity check on how much markup and spacing was removed, and you should not paste it into your document."],
  ["Text Cleaner or Remove Empty Lines?","Pick Text Cleaner when copied text has tags, tabs, padded lines and extra blank lines all at once. Pick Remove Empty Lines when the wording and spacing are already right and blank lines are the only thing to delete."]],
 related:["strip-html","remove-empty","smart-quotes","find-replace"]
};

TOOL_DOCS["extract-contacts"]={
 lead:"Pull emails, URLs, phone numbers, hashtags and @mentions out of messy text into five separate lists, each de-duplicated and counted.",
 steps:["Paste the email thread, page text or notes.","Press Run to split out the five lists.","Copy the list you need. Each heading shows how many were found."],
 tips:["Worked example: 'Mail mira@example.com or MIRA@example.com, see https://example.com/jobs) and www.example.com, call +91 98111 22222 or order 123456789012, #DataEngineering @mira_dev' returns Emails (2) with both case variants kept, URLs (1) holding https://example.com/jobs, Phone numbers (2), Hashtags (1) and Mentions (2).",
  "Run it over a long thread or scraped page to build a contact list in one pass, then eyeball the phone list before using it, because that pattern is deliberately loose.",
  "Exact repeats are removed within each list, in the order first seen, so a signature repeated ten times contributes each address once."],
 traps:["Symptom: an order number such as 123456789012 appears under Phone numbers. Cause: any run of ten or more digits, spaces and hyphens matches the phone pattern. Fix: delete long IDs, dates and account numbers from the list by hand.",
  "Symptom: www.example.com is missing from URLs. Cause: only addresses starting with http:// or https:// match. Fix: add the scheme in your source text, or collect bare domains with Regex Extract instead.",
  "Symptom: @example shows under Mentions even though nobody was mentioned. Cause: the domain part of mira@example.com matches the mention pattern too. Fix: expect one such overlap per email domain and drop the ones that came from addresses.",
  "Symptom: mira@example.com and MIRA@example.com both appear, so the list looks duplicated. Cause: de-duplication is case-sensitive and treats them as different strings. Fix: lower-case the copied list elsewhere if your mailing tool needs unique addresses.",
  "Limits: there is no validation that an email or number is real, no handling of obfuscated addresses such as name at example dot com, and empty sections print '(none)'. Treat the output as candidates to verify, not a cleaned database."],
 cheat:[{t:"Patterns used",c:["Type","Matches"],r:[["Email","name@domain.tld, TLD of 2+ letters"],["URL","http:// or https:// up to space or )"],["Phone","Optional +, then 10+ digits, spaces, hyphens"],["Hashtag","# followed by word characters"],["Mention","@ followed by word characters"]]},
  {t:"Finishing the job",c:["Next step","Use"],r:[["Remove repeated lines","Dedupe Lines"],["Pull every number out","Extract Numbers"],["Links from Markdown","Markdown Link Extractor"],["A pattern of your own","Regex Extract"]]}],
 faq:[["Are duplicates removed?","Yes, within each list, keeping the order in which values first appeared. The check is case-sensitive though, so mira@example.com and MIRA@example.com both survive and need merging by hand if your list must be strictly unique."],
  ["Why is a long ID listed as a phone number?","The phone pattern accepts any run of ten or more digits with spaces or hyphens, which catches order numbers, account numbers and dates. That looseness finds real numbers in many formats, at the cost of false positives to delete."],
  ["Why was a www address not extracted?","URLs must begin with http:// or https:// to match. A bare www.example.com has no scheme, so it is skipped, while https://example.com/jobs is captured and a trailing closing bracket is left off the end."],
  ["Does it check that contacts are real?","No. It matches shapes, not existence, so a well-formed but invented email or number is listed like a genuine one. Verify addresses before mailing, and never treat an extracted list as proof someone agreed to be contacted."],
  ["Extract Contacts or Regex Extract?","Use this tool when you want the five common contact types in one pass with counts. Use Regex Extract when you need a pattern of your own, such as invoice numbers, pincodes or a specific domain only."]],
 related:["regex-extract","extract-numbers","md-links","dedupe-lines"]
};

TOOL_DOCS["reverse-text"]={
 lead:"Reverse pasted text three ways in one run: every character, the order of the lines, and the characters inside each line, under three labelled headings.",
 steps:["Paste the text, keeping one item per line if line order matters.", "Press Run to get all three reversals together.", "Copy only the section you need, leaving its heading behind."],
 tips:[
  "Worked example: the two lines 'abc' and 'xyz' return CHARACTERS REVERSED as 'zyx' over 'cba', LINE ORDER REVERSED as 'xyz' over 'abc', and EACH LINE REVERSED as 'cba' over 'zyx', in that order.",
  "There are no settings, so choose by section: line order for reading a newest-first log backwards, each-line reversal for mirrored labels, and whole-character reversal when you want the exact mirror of a short string.",
  "Keep the original beside the output while you work. Reversal is its own undo for plain ASCII, so running a section through the tool again restores it, which makes quick sanity checks easy."],
 traps:[
  "Symptom: an emoji comes back as a broken replacement glyph, and 'café' loses its accent shape. Cause: reversal works on UTF-16 code units, splitting emoji and combined characters apart. Fix: reverse emoji-free text here, or fix those characters by hand afterwards.",
  "Symptom: the first section also flips which line is on top. Cause: line breaks are characters too, so reversing everything reverses line order as a side effect. Fix: use EACH LINE REVERSED when lines must stay in place.",
  "Symptom: text ending in a newline gains a blank line at the top of LINE ORDER REVERSED. Cause: the trailing break creates a final empty line, which reversal moves first. Fix: trim the final newline before pasting.",
  "Symptom: empty input still returns all three headings with nothing under them. Cause: there is no empty-input check, so each section is simply blank. Fix: read bare headings as 'nothing was pasted', not as a failed run.",
  "Limits: words inside a line are never reordered as whole words, punctuation travels with the characters around it, and there is no option to reverse only selected lines. Use Sort Lines or Shuffle Lines for ordering jobs instead."],
 cheat:[
  {t:"The three sections, lines abc and xyz",c:["Section", "Result"],r:[["CHARACTERS REVERSED", "zyx, then cba"],["LINE ORDER REVERSED", "xyz, then abc"],["EACH LINE REVERSED", "cba, then zyx"]]},
  {t:"Which reversal",c:["Job", "Section"],r:[["Read a log oldest first", "LINE ORDER REVERSED"],["Mirror a label or code", "EACH LINE REVERSED"],["Exact mirror of a string", "CHARACTERS REVERSED"],["Test a palindrome properly", "Palindrome Checker"]]}],
 faq:[
  ["Why are there three different results?","Because reversing characters, reversing line order and reversing each line are three different jobs that are easy to confuse. One run shows all three under headings, so you copy the section that matches what you actually meant."],
  ["Why did my emoji break when reversed?","The tool reverses UTF-16 code units, and most emoji are stored as a pair of units. Reversal swaps that pair into an invalid order, so the glyph breaks; accented letters built from combining marks can split too."],
  ["Does it reverse word order inside a sentence?","No. Whole words are never moved as units; characters simply run backwards, so 'cat nap' becomes 'pan tac'. If you need words reordered, a word sorter or a manual edit is the right approach instead."],
  ["How are blank lines treated in reversal?","They are lines like any other, so they move with the line-order reversal and stay blank in the other sections. A trailing newline counts as an extra empty line, which is why it can appear at the top."],
  ["Reverse Text or Palindrome Checker?","Use this tool when you want reversed text to copy somewhere, such as a flipped log. Use Palindrome Checker when the question is only whether a phrase reads the same backwards, ignoring case and punctuation."]],
 related:["palindrome", "vertical-text", "sort-lines", "shuffle-lines"]
};

TOOL_DOCS["shuffle-lines"]={
 lead:"Put lines in random order using the browser cryptographic random generator, for sampling, raffles, draws and test ordering.",
 steps:["Paste one item per line, names, entries or questions.","Press Run to shuffle the list.","Copy the result at once, footer excluded, or press Run for a fresh order."],
 tips:["Worked example: the five names Mira, Arjun, Leena, Kabir and Zoya, one per line, came back in one run as Leena, Arjun, Kabir, Mira, Zoya, followed by '-- 5 lines shuffled'. Your run will differ; that is the point.",
  "There are no settings, so prepare the list first: remove duplicates with Dedupe Lines when each entry should appear once, and keep a copy of the original order if the draw might be questioned later.",
  "For a fair sample, shuffle the whole list and take the top few lines. Picking from the middle after seeing the order quietly undoes the randomness you came for."],
 traps:["Symptom: blank lines from the pasted list are missing in the result. Cause: empty and whitespace-only lines are dropped before shuffling. Fix: replace a meaningful blank with a placeholder word if it truly must stay in the draw.",
  "Symptom: the same name appears twice in the shuffled output. Cause: duplicates are shuffled as separate entries, which weights that name double. Fix: run Dedupe Lines first when every entrant should hold exactly one ticket.",
  "Symptom: a line keeps its leading and trailing spaces. Cause: lines are judged blank by trimming, but kept lines are returned untouched. Fix: clean padding with Text Cleaner before shuffling if neat output matters.",
  "Symptom: you cannot reproduce yesterday's order to settle a dispute. Cause: there is no seed, and each run draws fresh randomness. Fix: copy or screenshot the result immediately, since pressing Run again replaces it for good.",
  "Limits: empty input returns only '-- 0 lines shuffled', the footer must be deleted before pasting, and a tiny modulo bias exists in theory. For prizes of real value, record the list and result where others can audit them."],
 cheat:[{t:"Method",c:["Step","Detail"],r:[["Randomness","crypto.getRandomValues"],["Algorithm","Fisher-Yates, last line backwards"],["Blank lines","Removed before shuffling"],["Duplicates","Kept as separate entries"],["Output footer","Count of lines shuffled"]]},
  {t:"Fair draw checklist",c:["Step","Why"],r:[["Dedupe the entries","One ticket per person"],["Keep the original list","Proof of who entered"],["Shuffle once, in view","No quiet re-rolls"],["Copy result plus footer","Count matches entrants"]]}],
 faq:[["Is the shuffle fair?","It uses a standard Fisher-Yates shuffle driven by crypto-grade random numbers, so every ordering is effectively equally likely for normal list sizes. A tiny modulo bias exists in theory but is far too small to matter for draws."],
  ["Why is my result different every time?","Each press of Run draws fresh randomness with no seed to repeat, so the same five names return a new order almost every time. Copy the result you intend to use before running it again, because the old order is gone."],
  ["What happens to blank lines and duplicates?","Blank and whitespace-only lines are removed before shuffling, while duplicate lines stay and are shuffled as separate entries. That distinction matters in raffles, where a duplicated name quietly doubles that person's chance of winning."],
  ["Can I draw just a few winners?","Yes. Shuffle the full list once and take the top lines as your winners, in order, which also gives you runners-up for free. Resist reshuffling because you dislike the outcome, or the draw stops being random."],
  ["Shuffle Lines or Shuffle Letters?","Use Shuffle Lines when whole entries such as names, questions or tasks need a random order. Use Shuffle Letters when the letters inside each word should be scrambled, for puzzles and word games rather than draws."]],
 related:["sort-lines","dedupe-lines","shuffle-letters","lines-filter"]
};

TOOL_DOCS["fancy-text"]={
 lead:"Turn plain text into ten Unicode styles, including bold, italic, script, monospace, small caps, bubble, strikethrough and upside down, ready to paste anywhere.",
 steps:["Type or paste a short line of text.","Press Run to see all ten styles.","Copy the one style line you like, without its label, into your post or bio."],
 tips:["Worked example: 'Go Team 7!' returns ten labelled lines, including Bold: 𝐆𝐨 𝐓𝐞𝐚𝐦 𝟕!, Monospace: 𝙶𝚘 𝚃𝚎𝚊𝚖 𝟽!, Upside Down: ¡7 ɯɐǝ⊥ o⅁, Small Caps: ɢᴏ ᴛᴇᴀᴍ 7! and Bubble: Ⓖⓞ Ⓣⓔⓐⓜ ⑦!, followed by a note that these are Unicode characters, not fonts.",
  "Keep styled text to names, headings and short hooks. A whole paragraph in script or bubble letters is slow to read and tiring on a phone screen.",
  "Pick Bold or Sans Bold when the words must stay clear at small sizes, and save Script, Bubble and Upside Down for playful posts where decoration is the point."],
 traps:["Symptom: the 7 stays plain in Italic, Script and Small Caps but changes in Bold. Cause: only Bold, Monospace, Sans Bold and Bubble map digits. Fix: choose one of those four styles when numbers must match the letters.",
  "Symptom: 'café' comes out as 𝐜𝐚𝐟é with the accent untouched. Cause: only plain A to Z, a to z and some digits are mapped. Fix: drop accents before converting, or accept the mixed look.",
  "Symptom: a platform shows boxes or a plainer letter than expected. Cause: these are rare Unicode symbols and some fonts or older devices lack them. Fix: test the pasted line on the target app, and fall back to Bold if it breaks.",
  "Symptom: search does not find the styled words, and a screen reader spells them out. Cause: the characters are mathematical symbols, not the letters they resemble. Fix: keep key information, names and hashtags in ordinary text nearby.",
  "Limits: there is no font file, colour, size or alignment control, and the label text is part of the output you copy from. Use Fancy to Plain Text to turn styled text back into normal letters."],
 cheat:[{t:"Styles produced for Go Team 7!",c:["Style","Example"],r:[["Bold","𝐆𝐨 𝐓𝐞𝐚𝐦 𝟕!"],["Italic","𝐺𝑜 𝑇𝑒𝑎𝑚 7!"],["Script","𝒢ℴ 𝒯ℯ𝒶𝓂 7!"],["Monospace","𝙶𝚘 𝚃𝚎𝚊𝚖 𝟽!"],["Sans Bold","𝗚𝗼 𝗧𝗲𝗮𝗺 𝟳!"],["Small Caps","ɢᴏ ᴛᴇᴀᴍ 7!"],["Bubble","Ⓖⓞ Ⓣⓔⓐⓜ ⑦!"]]},
  {t:"Choosing a style",c:["Goal","Pick"],r:[["Readable emphasis","Bold or Sans Bold"],["Code-like look","Monospace"],["Playful heading","Bubble or Script"],["Joke or flip effect","Upside Down"],["Undo the styling","Fancy to Plain Text"]]}],
 faq:[["Are these fonts I need to install?","No. Each style swaps ordinary letters for look-alike Unicode characters, so the result pastes into LinkedIn, X or Instagram with nothing installed. The trade-off is that the text is symbols, not real letters, underneath the appearance."],
  ["Why do digits change in some styles only?","Bold, Monospace, Sans Bold and Bubble have matching digit characters, so 7 becomes a styled seven. Italic, Bold Italic, Script and Small Caps have no digit set in this tool, so numbers pass through unchanged."],
  ["Will screen readers and search cope with it?","Poorly. Screen readers may read the symbols letter by letter or skip them, and search engines may not index them as the words they resemble. Keep names, links and key facts in plain text as well."],
  ["Why did my accented letters stay plain?","Only unaccented A to Z and a to z are mapped, plus digits in four styles. A letter such as é has no entry, so it is copied through unchanged and sits oddly beside the styled letters around it."],
  ["How do I turn fancy text back to normal?","Paste it into Fancy to Plain Text, which maps the styled characters back to ordinary letters. That is handy when copying a styled bio or heading into a document, a form or a search box."]],
 related:["fancy-plain","glitch-text","bionic-reading","unicode-inspector"]
};

TOOL_DOCS["md-toc"]={
 lead:"Build a nested Markdown table of contents with anchor links from the headings of a document, ready to paste near the top of a README.",
 steps:["Paste the full Markdown document.","Press Run to collect its headings.","Paste the list near the top, then test a link or two on your host."],
 tips:["Worked example: headings '# Packing Guide', '## Tape & Labels' twice and '### Q&A (FAQ)' return '- [Packing Guide](#packing-guide)', two identical '  - [Tape & Labels](#tape-labels)' lines and '    - [Q&A (FAQ)](#qa-faq)'.",
  "There are no settings, so shape the output through the document: start headings at one consistent level, keep titles short and unique, and rerun the tool after any rename so anchors stay in step.",
  "Generate the contents last, once headings have settled. Every later rename silently breaks the matching anchor, and nothing warns you until a reader clicks a dead link."],
 traps:["Symptom: the error 'No headings found' appears for a document full of titles. Cause: headings must start a line with hashes followed by a space, so '#NoSpace' and underlined setext titles are invisible. Fix: rewrite titles in hash style with a space.",
  "Symptom: a line inside a code block, such as '# not a heading', appears in the contents. Cause: fenced code is not recognised, so every hash line counts. Fix: delete that entry by hand, or indent the code sample.",
  "Symptom: two identical headings produce two identical anchors. Cause: no numbering is added for duplicates, unlike GitHub, which appends -1 to the second. Fix: rename one heading, or adjust the second anchor manually after generating.",
  "Symptom: '## Café Menu' links to '#caf-menu', dropping the accented letter. Cause: anchors keep only a to z, digits, spaces and hyphens. Fix: check the real anchor on your host, which may keep the accent, and correct it.",
  "Limits: seven or more hashes are ignored, closing hashes stay in the label as in '[Install ##](#install)', and other platforms slugify differently. Always click-test the pasted contents where it will actually live."],
 cheat:[{t:"Heading to TOC line",c:["Heading","TOC line"],r:[["# Guide","- [Guide](#guide)"],["## Install","  - [Install](#install)"],["### Advanced options","    - [Advanced options](#advanced-options)"],["## Q&A (FAQ)","  - [Q&A (FAQ)](#qa-faq)"],["## Café Menu","  - [Café Menu](#caf-menu)"]]},
  {t:"Anchor rules",c:["Step","Effect"],r:[["Lowercase everything","Guide becomes guide"],["Drop symbols","Q&A becomes qa"],["Spaces to hyphens","Advanced options, one hyphen"],["Indent per level","Two spaces beyond level one"],["Duplicates","Same anchor, no numbering"]]}],
 faq:[["How is nesting shown?","Each heading level beyond the first adds two spaces of indent before the dash, so a level three heading sits four spaces in. The link text keeps the heading wording, while the anchor is the slugified version in brackets."],
  ["Why was a heading missed completely?","A heading must begin the line with one to six hashes and then a space. '#NoSpace', indented hashes, underlined setext titles and seven hashes all fail that test, and a document with no matches returns 'No headings found'."],
  ["Why does a code comment appear in the contents?","Fenced code blocks are not tracked, so a shell comment starting with '# ' looks exactly like a level one heading. Remove that line from the generated list by hand, or reword the comment inside the sample."],
  ["Do duplicate headings get distinct anchors?","No. Identical titles produce identical anchors, so both links jump to the first matching heading. GitHub would number the second anchor with a -1 suffix, which you can add manually, or simply rename one of the headings."],
  ["Will the anchors work on every platform?","Simple English titles match GitHub style, but accents are stripped here and other hosts slugify punctuation their own way. Paste the contents, click a few links where readers will use them, and fix any anchor that misses."]],
 related:["md-html","md-links","md-table-template","readme-gen"]
};

TOOL_DOCS["remove-empty"]={
 lead:"Delete blank and whitespace-only lines while keeping every content line exactly as it is, with a footer counting how many lines were removed.",
 steps:["Paste the list, config or log with gaps in it.","Press Run to drop the empty lines.","Copy the tightened text, without the removed-count footer."],
 tips:["Worked example: the six lines 'alpha', blank, three spaces, 'beta', blank, 'gamma' return just 'alpha', 'beta' and 'gamma' on consecutive lines, followed by the footer '-- removed 3 empty line(s)'.",
  "There is nothing to configure, so pick by intent: this tool when every gap must go, Text Cleaner when one blank line between paragraphs should remain, and Dedupe Lines when repeated content is the real problem.",
  "Check the removed count against what you expect before pasting the result into a config or script. A surprisingly large number usually means paragraph breaks went too, not just stray gaps."],
 traps:["Symptom: paragraphs that were separated by blank lines now sit directly on top of each other. Cause: every empty line is deleted, including the ones doing useful spacing work. Fix: use Text Cleaner, which keeps one blank line per gap.",
  "Symptom: a kept line still starts and ends with spaces. Cause: content lines are never trimmed; only wholly blank lines are judged. Fix: run Text Cleaner afterwards if padding should also be removed from real lines.",
  "Symptom: empty input reports '-- removed 1 empty line(s)'. Cause: splitting empty text still yields one empty line to remove. Fix: read that footer as 'nothing was there', not as proof a real line was deleted.",
  "Symptom: text ending in a newline counts one extra removed line. Cause: the final line break creates a trailing empty line in the split. Fix: ignore that one when reconciling the count with the gaps you saw.",
  "Limits: indentation, trailing spaces and duplicate lines are all preserved, and the footer is part of the output. It tidies vertical gaps only, so pair it with other line tools for anything else."],
 cheat:[{t:"Line by line",c:["Input line","Kept?"],r:[["alpha","Yes, unchanged"],["(empty)","No"],["   (spaces only)","No"],["  beta  (padded)","Yes, padding kept"],["(trailing newline)","Counts as one removed"]]},
  {t:"Which line tool",c:["Job","Use"],r:[["Delete all blank lines","This tool"],["Keep one blank line per gap","Text Cleaner"],["Drop repeated lines","Dedupe Lines"],["Keep lines matching a word","Lines Filter"]]}],
 faq:[["Does it show how many lines it removed?","Yes. A footer such as '-- removed 3 empty line(s)' follows the cleaned text, counting blank and whitespace-only lines together. Remember that a trailing newline adds one to that count even though no visible gap was there."],
  ["Will paragraph breaks survive?","No. Every blank line is removed, including the deliberate ones between paragraphs, headings and list groups. If that spacing carries meaning, use Text Cleaner instead, because it squeezes each run of gaps down to a single blank line."],
  ["Are spaces on real lines trimmed?","No. A line with any visible character is kept byte for byte, padding and all, while a line of only spaces or tabs is treated as empty and deleted. Trimming content lines is Text Cleaner's job, not this one."],
  ["Why does empty input say one line removed?","Splitting an empty string produces a single empty line, and that line is then removed and counted. The same effect makes text ending in a newline report one extra removal, so treat the footer as approximate at the edges."],
  ["Remove Empty Lines or Text Cleaner?","Use this tool for lists, logs and configs where gaps are pure noise and content lines must stay untouched. Use Text Cleaner for prose copied from pages, where tags, tabs and padded lines need attention as well."]],
 related:["text-cleaner","dedupe-lines","lines-filter","line-numbers"]
};

TOOL_DOCS["text-analyzer"]={
 lead:"Get deeper text statistics in one pass: word count, unique words, paragraphs, average word length and the ten most frequent words.",
 steps:["Paste the draft, essay or article text.","Press Run to compute the statistics.","Read the top-words list for repetition you did not notice."],
 tips:["Worked example: 'Boxes need tape. Tape seals boxes, and labels mark boxes for the depot.' returns Words: 13, Unique words: 10, Paragraphs: 1, Average word length: 4.3 characters, with boxes first at 3 and tape second at 2.",
  "There are no settings, so choose the sibling by question: this tool for vocabulary and repetition, Readability for grade level, and Word and Text Counter when characters, sentences and reading time matter more.",
  "Compare drafts by unique words rather than total words. A revision that keeps length but raises unique count is usually saying the same thing with less echo, which is what most editing aims for."],
 traps:["Symptom: 'the' and 'and' top the frequent list and bury your real terms. Cause: common words are never filtered out. Fix: read past the small connecting words, or use Word Frequency when you need a fuller ranked list.",
  "Symptom: numbers vanish and 'café' splits into pieces. Cause: a word is only a run of A to Z letters and apostrophes, so digits and accented letters break or disappear. Fix: treat counts for mixed-language or figure-heavy text as rough.",
  "Symptom: 'well-known' counts as two words while \"don't\" counts as one. Cause: hyphens separate words but apostrophes join them, and the apostrophe adds to word length. Fix: keep that rule in mind when comparing with a word processor.",
  "Symptom: two blocks separated by a single line break count as one paragraph. Cause: paragraphs are split only on a blank line. Fix: add an empty line between blocks in the pasted text if paragraph count matters.",
  "Limits: only the top ten words are shown, ties keep first-seen order, and empty input returns zeroes with an empty frequent list. It measures surface patterns, not quality, clarity or whether the argument holds together."],
 cheat:[{t:"Measures",c:["Measure","How it is computed"],r:[["Words","Runs of letters and apostrophes"],["Unique words","Distinct lower-cased words"],["Paragraphs","Blocks split by a blank line"],["Average word length","Total letters / words, one decimal"],["Most frequent","Top 10, ties in first-seen order"]]},
  {t:"Which text tool",c:["Question","Use"],r:[["Am I repeating myself?","This tool"],["How hard is it to read?","Readability"],["Characters and sentences?","Word and Text Counter"],["Repeated phrases?","Repeated Phrase Finder"]]}],
 faq:[["Is it case sensitive?","No. Every word is lower-cased before counting, so Boxes, boxes and BOXES are the same word in both the unique count and the frequent list. Capitalisation at sentence starts therefore never inflates your vocabulary figures."],
  ["Why do small words dominate the top ten?","There is no stopword filter, so the, and, of and to rank by raw frequency alongside your subject terms. In the worked example the content words still won, but longer prose usually needs you to read past the connectors."],
  ["How are numbers and accented words counted?","They mostly are not. Digits are ignored entirely, and letters outside A to Z split words, so café contributes fragments rather than one word. For technical or multilingual text, treat the statistics as an approximation, not a census."],
  ["What counts as a paragraph here?","Blocks separated by at least one blank line. A single line break, however deliberate, keeps the text in one paragraph, which matters when pasting from editors that wrap lines without empty lines between sections."],
  ["Text Analyzer or Readability?","Use the analyzer to see vocabulary, repetition and average word length in a draft you are editing. Use Readability when the question is how demanding the sentences are for a reader, expressed as ease and grade scores."]],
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
 lead:"Work out how many units you must sell to cover fixed costs, from your price per unit and variable cost per unit, with the revenue at that point.",
 steps:["Enter fixed costs, price per unit and variable cost per unit.","Press Run to find the break-even point.","Read the contribution margin, break-even units and break-even revenue."],
 tips:["Worked example: fixed costs 120000, price 450 and variable cost 270 return Contribution margin per unit: ₹180, Break-even units: 667 and Break-even revenue: ₹3,00,150. Units are rounded up, since 666.7 units cannot be sold and 666 would fall short.",
  "Include every recurring fixed cost for the period, such as rent, salaries and subscriptions, and put only per-unit costs like materials, packaging and delivery into the variable figure.",
  "Test sensitivity before deciding: raise the price a little, or trim variable cost, and watch how far the break-even units fall. Small margin changes move the target a lot."],
 traps:["Symptom: the error 'Price must exceed variable cost per unit.' Cause: price equals or undercuts variable cost, so every sale loses money and no volume breaks even. Fix: raise the price or cut per-unit cost until the margin is positive.",
  "Symptom: blank fixed costs return Break-even units: 0 with no warning. Cause: an empty or non-numeric field is read as 0. Fix: fill all three boxes with plain numbers, without commas or currency symbols.",
  "Symptom: revenue looks slightly more than fixed costs plus variable costs. Cause: units are rounded up to a whole unit, adding a small surplus. Fix: treat the extra as the first sliver of profit, not an error.",
  "Symptom: the target feels too easy compared with real months. Cause: the model assumes every unit sells at one price with one variable cost, and ignores tax, refunds, discounts and seasonality. Fix: run a cautious case with a lower effective price.",
  "Limits: this is a simple single-product estimate, not financial advice. Mixed product lines, stepped costs and changing prices need a fuller model, and the figures are only as honest as the costs you enter."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Contribution margin","Price minus variable cost"],["Break-even units","Fixed costs divided by margin, rounded up"],["Break-even revenue","Units multiplied by price"]]},
  {t:"Reading the result",c:["Situation","Meaning"],r:[["Sales below units","Fixed costs not yet covered"],["Sales at units","Costs covered, profit near zero"],["Each extra unit","Adds one margin of profit"],["Margin near zero","Units explode, model fragile"]]}],
 faq:[["What is contribution margin, in plain words?","It is what each sale leaves after its own per-unit costs, before fixed costs. At price 450 and variable cost 270, each unit contributes 180 toward rent and salaries, so 120000 of fixed costs needs 667 units."],
  ["Why are units rounded up?","You cannot sell a fraction of a unit, and rounding down would leave fixed costs partly uncovered. The tool therefore rounds 666.7 up to 667, which is also why break-even revenue sits slightly above total costs."],
  ["What counts as a fixed cost here?","Costs that stay put for the period whether you sell one unit or a thousand: rent, salaries, insurance, software and loan payments. Anything that grows with each sale, like materials or shipping, belongs in variable cost instead."],
  ["Can I use it for services or subscriptions?","Yes, if you can name a price per client or per month and the direct cost of serving one. Fixed costs are your monthly overheads, and the answer is how many clients you need before the month pays for itself."],
  ["Break-even or ROI calculator, which one?","Use break-even to find the sales volume that covers costs at a given price. Use the ROI calculator when you already have a gain and a cost and want the percentage return on money put in."]],
 related:["roi-calc","revenue-calc","freelance-rate","commission-calc"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["thumbmark"]={
 lead:"Generate a printable SVG sheet with a name, today's date and bordered boxes for thumb impressions, for paper forms and agreements that need them.",
 steps:["Type the person's name for the sheet heading.", "Set Impression boxes, from 1 to 6.", "Press Run, save the output as thumbmark.svg and print at 100% scale."],
 tips:["Ink colours include black, blue, red, violet and custom, with an ink-pad sensitivity guide; download a transparent-background PNG to drop onto a form scan, or the printable SVG sheet.","Names containing characters such as an ampersand are escaped properly, so the saved SVG stays valid XML.",
  "Worked example: name 'Tara Menon' with 3 boxes returns SVG code 600 units wide and 300 tall, headed 'Thumb Impression' with her name, today's date, and three bordered boxes labelled Thumb impression 1 to 3, plus a footer telling you to save and print it.",
  "Choose the box count by the document: 1 for a single form, 3 when spare attempts are wise, up to 6 for a set of copies. More boxes widen the sheet rather than shrinking each box, so check your paper size.",
  "Print one test sheet and press an inked thumb straight down without rolling. A clear, full print inside the border is the goal; smudged or partial prints are the usual reason forms get sent back."],
 traps:[
  "Symptom: Impression boxes set to 9 still draws 6 boxes, on a sheet 1140 units wide. Cause: the count is capped at 6. Fix: print two sheets if a process genuinely needs more impressions than that.",
  "Symptom: Impression boxes set to 0 or left blank draws 3 boxes, not none or one. Cause: an empty or zero value falls back to the default of 3. Fix: type 1 explicitly for a single-box sheet.",
  "Symptom: a name typed as 'A <B>' appears on the sheet as 'A B>'. Cause: less-than signs are stripped from the name before it enters the SVG, though other characters pass through. Fix: avoid angle brackets in names here.",
  "Symptom: the printed date is wrong for a form being prepared ahead of time. Cause: the sheet always carries today's date in Indian numeric format, with no date setting. Fix: generate the sheet on the day of signing, or correct the date by hand.",
  "Limits: this only draws the sheet; it does not capture, store or verify any fingerprint. Whether a thumb impression is accepted depends on the document and jurisdiction, which is a legal question, not something this template decides."],
 cheat:[
  {t:"Sheet geometry",c:["Item", "Value"],r:[["Boxes", "1 to 6, default 3"],["Each box", "150 by 170 units, rounded border"],["Sheet height", "300 units"],["Sheet width", "60 plus 180 per box"],["3 boxes", "600 by 300 units"],["6 boxes", "1140 by 300 units"]]},
  {t:"Count behaviour",c:["Impression boxes", "Drawn"],r:[["1", "One box, width 240"],["3 (default)", "Three boxes, width 600"],["Above 6", "Capped at 6"],["0 or blank", "Falls back to 3"]]}],
 faq:[
  ["What do I do with the SVG code it returns?","Save the output as a file named thumbmark.svg, open it in a browser, and print at 100% scale so the boxes keep their intended size. The footer line under the code repeats those instructions; delete it from the file."],
  ["Can I change the date on the sheet?","No. The date is always today, printed in Indian numeric format such as 11/12/2026, with no setting to override it. Generate the sheet on the signing day, or amend the printed date by hand."],
  ["How many impression boxes can I have?","Between 1 and 6, starting at 3. Asking for more is capped at 6, while 0 or a blank box falls back to 3, so type 1 explicitly when a form needs a single impression."],
  ["Is a thumb impression legally valid?","That depends on the document, the parties and the law that applies, and this sheet cannot decide it. It only provides labelled boxes; have the underlying agreement reviewed before anyone signs or prints a thumb."],
  ["Thumbmark sheet or the NDA generator?","Use this sheet when a paper process needs a physical thumb impression beside a name and date. Use the NDA Template Generator when you need the agreement text itself, then attach an impression sheet if required."]],
 related:["invoice-gen", "barcode-gen", "nda-gen"]
};

TOOL_DOCS["ascii-art"]={
 lead:"Turn a short word into a six-line block-letter banner for README files, command-line tools and release notes, using a compact built-in letter set.",
 steps:["Type a word or short phrase of at most 12 characters.", "Press Run to draw the banner.", "Paste it inside a code block so spacing survives."],
 tips:[
  "Worked example: 'DATA' returns six lines of block letters spelling DATA, followed by a blank line and a footer beginning '-- Letters covered:' that lists the supported letters. Delete that footer before pasting the banner anywhere.",
  "There are no font or size settings, so pick words from the covered letters A B C D E G H I K L M N O P R S T U plus space. Lower case is fine, since input is upper-cased for you.",
  "Preview the banner at the width readers will see. Each letter takes roughly eight columns, so a 12-character phrase needs a wide code block and will wrap badly on a narrow phone screen."],
 traps:[
  "Symptom: 'go fj2' renders GO followed by three blank letter slots. Cause: F, J and digits have no glyphs and fall back to the space glyph. Fix: choose a word from covered letters, or accept the gaps as spacing.",
  "Symptom: a 13-character phrase loses its last letter with no warning. Cause: input is trimmed and cut to 12 characters before drawing. Fix: shorten the phrase, or run two banners and stack them yourself.",
  "Symptom: the error 'Enter a word' appears for blank or spaces-only input. Cause: trimming leaves nothing to draw. Fix: type at least one character; a supported letter gives a visible banner rather than blank slots.",
  "Symptom: the banner looks ragged in a document or chat message. Cause: proportional fonts squeeze the spaces that hold the letters apart. Fix: paste it into a fenced code block or another monospace area, never ordinary paragraph text.",
  "Limits: one fixed style and height, no digits, no punctuation, and unsupported letters become spaces rather than errors. For decorated single-line text instead, Fancy Text Generator offers ten Unicode styles without the alignment worries."],
 cheat:[
  {t:"Coverage and limits",c:["Item", "Value"],r:[["Letters with glyphs", "A B C D E G H I K L M N O P R S T U"],["Also supported", "Space"],["Rendered as space", "F J Q V W X Y Z, digits, symbols"],["Maximum length", "12 characters, extra cut off"],["Height", "6 lines plus a footer line"]]},
  {t:"Before pasting",c:["Check", "Why"],r:[["Delete the footer line", "It is a note, not part of the banner"],["Use a code block", "Monospace keeps letters aligned"],["Count the characters", "Anything past 12 is silently cut"],["Scan for blank slots", "Unsupported letters hide as spaces"]]}],
 faq:[
  ["Why does my word have gaps in it?","Only eighteen letters plus space have glyphs in this compact font. Letters such as F, J, Q, V, W, X, Y and Z, and every digit, are drawn as blank space, so the word keeps its width but loses those letters."],
  ["How long can the banner text be?","Twelve characters at most, counting spaces. Anything longer is cut off silently after trimming, so a 13-letter phrase simply loses its final letter; split long titles into two shorter banners if both halves matter."],
  ["Does lower case work?","Yes. Input is trimmed and upper-cased before drawing, so 'data' and 'DATA' produce the identical banner. Mixed case carries no extra meaning here, because the font only contains capital letter shapes."],
  ["Where does the banner keep its shape?","Anywhere monospace text is preserved: a fenced code block in Markdown, a plain-text file header, or terminal output. In proportional fonts the spaces collapse unevenly and the letters lean into each other."],
  ["ASCII Banner or Fancy Text?","Pick the banner when you want a big multi-line heading for a README or tool startup screen. Pick Fancy Text when a single decorated line for a bio, heading or social post is all you need."]],
 related:["fancy-text", "vertical-text", "glitch-text", "text-repeater"]
};

TOOL_DOCS["caesar"]={
 lead:"Shift every letter of a text forward or back by a chosen amount, ROT13 included, for puzzles, classroom ciphers and light obfuscation demos.",
 steps:["Type or paste the message.", "Set Shift, which starts at 13, and tick Decode only to shift back.", "Press Run and copy the shifted text."],
 tips:[
  "Worked example: 'Hello, World! 123' at the default Shift 13 returns 'Uryyb, Jbeyq! 123'. Punctuation, spaces and digits stay put, capital letters stay capital, and running ROT13 a second time restores the original wording.",
  "Use Shift 13 when both sides need the same setting for encoding and decoding, and any other shift from 1 to 25 when the puzzle expects a key. Tick Decode, rather than doing 26-minus-shift arithmetic yourself, to reverse a known shift.",
  "To crack an unknown Caesar message, decode it at each shift from 1 to 25 and watch for readable words. Twenty-five short runs beat guessing, and the correct shift usually announces itself within the first few words."],
 traps:[
  "Symptom: Shift -1 turns 'Abc' into '@ab' instead of 'Zab'. Cause: negative shifts are not wrapped, so letters fall off the start of the alphabet. Fix: tick Decode with Shift 1 to move letters backwards safely.",
  "Symptom: clearing the Shift box still shifts by 13. Cause: an empty value falls back to the default 13 rather than zero. Fix: type an explicit number; Shift 26 is the way to get unchanged text.",
  "Symptom: Shift 27 behaves exactly like Shift 1, turning 'Abc' into 'Bcd'. Cause: the shift is taken modulo 26 before applying. Fix: keep shifts within 1 to 25 so the number you share matches what happened.",
  "Symptom: 'Zebra-9 café' at Shift 3 becomes 'Cheud-9 fdié', accent untouched. Cause: only plain A to Z and a to z move; digits, hyphens and accented letters pass through. Fix: strip accents first if every letter must change.",
  "Limits: this is a puzzle cipher, not encryption. With only 25 possible shifts, anyone can brute-force it in seconds, and letter patterns survive shifting. Never use it for passwords, private messages or anything genuinely secret."],
 cheat:[
  {t:"Shift behaviour",c:["Setting", "Effect on Abc"],r:[["Shift 3", "Def"],["Shift 13 (ROT13)", "Nop"],["Shift 26", "Abc, unchanged"],["Shift 27", "Bcd, same as Shift 1"],["Shift blank", "Nop, defaults to 13"],["Decode ticked, Shift 3", "Xyz, shifted back"]]},
  {t:"Choosing a shift",c:["Goal", "Setting"],r:[["Same setting both ways", "Shift 13, no Decode needed"],["Puzzle with a key", "Any shift from 1 to 25"],["Undo a known shift", "Same shift, Decode ticked"],["Real secrecy", "Not this tool, use real encryption"]]}],
 faq:[
  ["What is ROT13 and why is it special?","ROT13 shifts letters by 13, exactly half the alphabet, so applying it twice returns the original text. That makes it handy for spoilers and answer keys, where the same setting both hides and reveals."],
  ["How do I decode a message when I know the shift?","Enter the same Shift number the sender used and tick Decode, which shifts letters back by that amount. For example, 'Khoor' with Shift 3 and Decode ticked returns 'Hello' in one run."],
  ["Which characters actually change?","Only unaccented letters A to Z and a to z, each staying within its own case. Digits, spaces, punctuation and accented letters such as é are copied through unchanged, so word shapes and numbers remain visible."],
  ["Can this protect anything sensitive?","No. There are only 25 possible shifts, letter frequency patterns survive, and word lengths stay obvious, so a Caesar cipher falls to a few seconds of trying. Treat it as a puzzle or teaching aid only."],
  ["Caesar cipher or Base64 for hiding text?","Neither is encryption, but they suit different jobs: Caesar keeps text letter-shaped for puzzles, while Base64 packs arbitrary bytes into safe characters for transport. For actual secrecy, use a proper encryption tool instead."]],
 related:["morse", "leet", "hex-text", "base64"]
};

TOOL_DOCS["nato"]={
 lead:"Spell a code, name or licence key in the NATO phonetic alphabet, so each character survives being read aloud over a phone or radio.",
 steps:["Type the code, name or short string.", "Press Run to expand every character.", "Read the words aloud in order, pausing at each separator dot."],
 tips:[
  "Worked example: 'K-42 x' returns 'Kilo · Dash · Four · Two · (space) · X-ray'. Every character becomes one spoken word, the hyphen is named Dash, and the gap between groups is announced rather than skipped.",
  "There are no settings, so prepare the string first: remove characters you do not need read aloud, and group long codes with spaces or hyphens so the listener can write them down in chunks.",
  "Read digits one at a time exactly as listed, Four Two rather than forty-two. The listener writes characters, not numbers, and grouping digits into amounts is how confirmation codes get mangled."],
 traps:[
  "Symptom: 'a.b@c#' returns 'Alfa · . · Bravo · @ · Charlie · #'. Cause: only letters, digits, hyphen and space have words; other symbols pass through as themselves. Fix: name stray symbols in plain words when you read the list aloud.",
  "Symptom: the spellings Alfa and Juliett look like typos. Cause: those are the official NATO spellings, chosen so they read correctly across languages. Fix: keep them as printed; Alpha and Juliet are the common misspellings.",
  "Symptom: a long code returns one very long line with no grouping. Cause: characters are expanded in order with no chunking or line breaks. Fix: insert spaces or hyphens in the input where you want the reader to pause.",
  "Symptom: empty input returns empty output with no message. Cause: there is no validation, so zero characters expand to zero words. Fix: check the box actually holds your code before pressing Run again.",
  "Limits: this spells characters, it does not pronounce whole words, translate, or check that a code is valid. Accented letters pass through unexpanded, so transliterate names with accents before spelling them to a listener."],
 cheat:[
  {t:"Alphabet",c:["Letter", "Word", "Letter", "Word"],r:[["A", "Alfa", "N", "November"],["B", "Bravo", "O", "Oscar"],["C", "Charlie", "P", "Papa"],["D", "Delta", "Q", "Quebec"],["E", "Echo", "R", "Romeo"],["F", "Foxtrot", "S", "Sierra"],["G", "Golf", "T", "Tango"],["H", "Hotel", "U", "Uniform"],["I", "India", "V", "Victor"],["J", "Juliett", "W", "Whiskey"],["K", "Kilo", "X", "X-ray"],["L", "Lima", "Y", "Yankee"],["M", "Mike", "Z", "Zulu"]]},
  {t:"Non-letters",c:["Character", "Read as"],r:[["0 to 9", "Zero to Nine, one digit at a time"],["- (hyphen)", "Dash"],["Space", "(space)"],[". @ # and others", "Passed through, name them yourself"]]}],
 faq:[
  ["How are hyphens and spaces handled?","A hyphen becomes the word Dash and a space becomes (space), so gaps in a code are spoken rather than guessed. In 'K-42 x' that gives Kilo, Dash, Four, Two, (space), X-ray, preserving the exact grouping."],
  ["Why Alfa and Juliett instead of Alpha and Juliet?","Those spellings are the official NATO forms, picked so speakers of many languages pronounce them the same way. The tool follows the standard, so leave Alfa and Juliett as printed when you share the list."],
  ["Does it handle lower-case input?","Yes. Input is upper-cased before lookup, so 'k-42' and 'K-42' expand identically. Case information is lost, which rarely matters for codes, but note it separately if a password mixes upper and lower case."],
  ["What happens to symbols like @ or #?","They are copied into the output unchanged, sitting between the spoken words. Only letters, digits, hyphen and space have assigned words, so plan to say 'at sign' or 'hash' yourself when reading aloud."],
  ["NATO alphabet or Morse for a code?","Use NATO words when a person will speak and another will write, such as support calls. Use Morse when the channel is beeps, flashes or taps and nobody can hear spoken words at all."]],
 related:["morse", "braille", "acronym", "ascii-codes"]
};

TOOL_DOCS["palindrome"]={
 lead:"Check whether a word or phrase reads the same backwards, ignoring case, spaces and punctuation, and see its letter statistics and anagram signature.",
 steps:["Type a word, phrase or number string.", "Press Run for the verdict and statistics.", "Compare signatures across runs to test anagrams."],
 tips:[
  "Worked example: 'Never odd or even' returns 'Palindrome (letters/digits only): YES ✓', Cleaned: neveroddoreven, Length: 14, Unique characters: 6, and an anagram signature of 'ddeeeennoorrvv'. The cleaned line shows exactly what was judged.",
  "There are no settings, so shape the input yourself: punctuation and spaces are stripped automatically, which suits classic phrases. For a strict character-by-character test including punctuation, reverse the text and compare it by eye instead.",
  "Run two phrases separately and compare their anagram signatures. 'listen' and 'silent' both produce 'eilnst', proving they use identical letters even though neither is a palindrome."],
 traps:[
  "Symptom: 'été' is declared a palindrome with Cleaned: t. Cause: accented letters are deleted, not folded to plain e, leaving a single letter that trivially matches itself. Fix: transliterate accented text before trusting the verdict.",
  "Symptom: empty input, or '!!!' alone, returns YES with Length: 0. Cause: an empty cleaned string equals its own reversal. Fix: check the Length line; a verdict on zero characters means nothing was actually tested.",
  "Symptom: '12 321' passes as a palindrome. Cause: digits count alongside letters and spaces are stripped, giving 12321. Fix: that is correct behaviour for number strings, but remove digits first if only letters should count.",
  "Symptom: a phrase you expected to pass returns No, and the Cleaned line shows why. Cause: every letter and digit is kept, including a stray trailing word. Fix: compare Cleaned against its reverse to find the mismatching character.",
  "Limits: word-level palindromes, where whole words mirror rather than letters, are not detected, and neither are near-palindromes with one letter wrong. The signature proves anagrams only for the cleaned letters, accents excluded."],
 cheat:[
  {t:"Examples",c:["Phrase", "Cleaned", "Verdict"],r:[["Never odd or even", "neveroddoreven", "YES"],["A man, a plan, a canal: Panama", "amanaplanacanalpanama", "YES"],["12 321", "12321", "YES"],["listen", "listen", "No, signature eilnst"],["été", "t", "YES, accents deleted"]]},
  {t:"Reading the output",c:["Line", "Meaning"],r:[["Cleaned", "The exact letters and digits judged"],["Length", "Characters after cleaning"],["Unique characters", "Distinct characters in Cleaned"],["Anagram signature", "Cleaned characters sorted; equal means anagram"]]}],
 faq:[
  ["What exactly is ignored when checking?","Case, spaces and punctuation are all stripped, and only letters a to z and digits 0 to 9 are compared. That is why 'A man, a plan, a canal: Panama' passes once it is cleaned to amanaplanacanalpanama."],
  ["What is the anagram signature for?","It is the cleaned characters sorted into alphabetical order. Two phrases with the same signature use exactly the same letters, so listen and silent, both eilnst, are anagrams even though neither reads backwards the same."],
  ["Why did accented text give a strange verdict?","Accented letters are removed rather than converted, so été cleans down to a single t and passes trivially. Rewrite accents as plain letters yourself first if the accented characters are meant to take part."],
  ["Do numbers count as characters?","Yes. Digits survive cleaning alongside letters, so 12321 is judged a palindrome and mixed strings are tested as written. Delete digits from the input first if your puzzle only concerns letters."],
  ["Palindrome Checker or Reverse Text?","Use the checker for a verdict plus length, unique count and anagram signature in one run. Use Reverse Text when you want the reversed wording itself to copy, compare visually or paste somewhere else."]],
 related:["reverse-text", "pangram-check", "scrabble", "text-analyzer"]
};

TOOL_DOCS["summarizer"]={
 lead:"Shorten a document by picking its most central sentences, scored by word frequency on your device. It selects original sentences; it does not rewrite them.",
 steps:["Paste several full sentences ending in . ! or ?","Set Sentences to keep, from 1 to 10. It starts at 3.","Press Run and read the chosen sentences in their original order."],
 tips:["Worked example: a five-sentence note about rain flooding a depot, with Sentences to keep set to 2, returns 'Rain flooded the depot on Monday. By Friday the rain stopped and the depot reopened.' plus the footer '-- Extractive summary: 2 of 5 sentences, chosen by word-frequency centrality, in original order. No AI model was used.'",
  "Set the count by the job: 2 or 3 sentences for a quick brief, 5 or more for meeting notes, and never more than about a third of the source if you want real shortening.",
  "Feed it clean prose. Headings, bullet fragments and tables have no sentence endings to score, so strip them out first or the selection gets lopsided."],
 traps:["Symptom: the error 'Paste at least a few full sentences (ending in . ! or ?).' Cause: fewer than two sentences with ending punctuation were found. Fix: add full stops, since one long unpunctuated paragraph counts as no sentences at all.",
  "Symptom: Sentences to keep set to 99 returns the whole four-sentence text. Cause: the count is capped at 10 and cannot exceed the sentences available. Fix: lower the number until the footer shows fewer kept than total.",
  "Symptom: an important sentence with unique words is dropped. Cause: scoring rewards words repeated across the document, so a lone key fact scores low. Fix: read the summary against the source and add back anything critical by hand.",
  "Symptom: abbreviations split sentences oddly, so fragments get picked. Cause: every full stop ends a sentence, including ones in 'e.g.' or 'Dr.'. Fix: expand abbreviations in the pasted text before running it.",
  "Limits: this is extractive, not AI. It cannot paraphrase, merge points, answer questions or judge truth, and short words of three letters or fewer are ignored when scoring. The footer states plainly that no AI model was used."],
 cheat:[{t:"How sentences are chosen",c:["Step","Detail"],r:[["Split","On . ! ? sentence endings"],["Score","Repeated words over 3 letters count most"],["Average","Score divided by scored words in the sentence"],["Keep","Top N sentences, 1 to 10"],["Order","Restored to original reading order"]]},
  {t:"Setting the length",c:["Source","Keep"],r:[["Short note, 5 sentences","2"],["Article, 20 sentences","3 to 5"],["Long report, 60 sentences","8 to 10"],["Anything under 2 sentences","Error, add full stops"]]}],
 faq:[["Is this an AI summarizer?","No, and the output says so. It scores each sentence by how often its longer words appear across the document, keeps the highest scoring ones, and prints them unchanged in original order. Nothing is paraphrased or understood."],
  ["Why was a sentence I cared about left out?","Scoring favours sentences built from the document's repeated words. A sentence carrying a unique name, date or decision shares few words with the rest, so it can rank below more central but less important sentences. Always skim the source."],
  ["How many sentences should I keep?","Two or three suits a quick brief, while five to ten fits a long report. Keeping more than about a third of the source stops being a summary, and the footer always shows how many of the total were kept."],
  ["Does it work on bullet points or tables?","Poorly. It needs sentences ending in a full stop, exclamation mark or question mark, and fewer than two such sentences raises an error. Turn bullets into plain sentences first, or use a different tool for lists."],
  ["Summarizer or Text Analyzer, which one?","Use the Summarizer to shorten a document into its central sentences. Use Text Analyzer when you want counts and the most frequent words, and Readability when the question is how hard the text is to read."]],
 related:["text-analyzer","word-frequency","text-truncator","readability"]
};

TOOL_DOCS["json-escape"]={
 lead:"Escape raw text into a JSON string literal with its quotes included, or unescape a JSON string back into plain text with real line breaks.",
 steps:["Paste raw text, or a JSON string literal to undo.", "Tick Unescape instead only when going from JSON to raw text.", "Press Run and copy the result into your payload or document."],
 tips:[
  "Worked example: escaping the two lines 'He said \"ship it\"' and a tabbed path line returns one quoted string where the inner quotes appear as \\\" , the line break as \\n and the tab as \\t, ready to paste as a JSON value.",
  "Leave Unescape unticked to build a JSON value from raw text. Tick it, and include the surrounding double quotes, when you want exact JSON parsing back, including \\u escapes such as \\u00e9 becoming é.",
  "Escape once, at the boundary where text enters JSON. Escaping an already escaped string doubles every backslash, and the receiving system will faithfully show those extra characters to your users."],
 traps:[
  "Symptom: unescaping unquoted text leaves \\u00e9 exactly as typed. Cause: without surrounding quotes only \\n, \\t, \\r, \\\" and \\\\ are replaced, in that fixed order. Fix: add the surrounding quotes so the full JSON parser handles unicode escapes.",
  "Symptom: unescaping 'C:\\\\new' without quotes produces a line break in the middle of the word. Cause: the \\n replacement runs before the \\\\ replacement, so the second backslash pairs with the n. Fix: wrap the value in quotes for correct parsing.",
  "Symptom: the error 'Not a valid JSON string literal' appears, with a position note after it. Cause: quoted input is parsed strictly and an invalid escape such as \\x stops it. Fix: correct the escape, or remove the quotes for the lenient mode.",
  "Symptom: escaping 'café' keeps the é as é rather than \\u00e9. Cause: escaping follows JSON.stringify, which leaves ordinary unicode readable and only escapes quotes, backslashes and control characters. Fix: that output is valid JSON; encode further only if a system demands ASCII.",
  "Limits: this handles one string value, not whole JSON documents, keys or nested structures, and it never validates the surrounding payload. Use JSON Formatter to check a complete document before sending it anywhere."],
 cheat:[
  {t:"Escapes produced",c:["Character", "Written as"],r:[["Double quote", "\\\""],["Backslash", "\\\\"],["Newline", "\\n"],["Tab", "\\t"],["Carriage return", "\\r"],["Other control characters", "\\u00XX form"],["Accented letters", "Left readable, e.g. é"]]},
  {t:"Which direction",c:["You have", "Setting"],r:[["Raw text for a JSON value", "Unescape unticked"],["Quoted JSON string", "Tick Unescape, keep the quotes"],["Loose escapes, no quotes", "Tick Unescape, expect partial handling"],["A whole JSON document", "JSON Formatter instead"]]}],
 faq:[
  ["Does the escaped output include the outer quotes?","Yes. Escaping returns a complete JSON string literal, quotes included, so it pastes straight in as a value. Empty input returns two double quotes, which is the valid JSON spelling of an empty string."],
  ["Why keep the quotes when unescaping?","Quoted input goes through the real JSON parser, so every escape including \\u00e9 is decoded exactly and invalid escapes are reported. Without quotes, only five replacements run, and unicode escapes survive untouched."],
  ["Why did a Windows path gain a line break?","In unquoted mode the \\n replacement runs before backslashes are collapsed, so the tail of 'C:\\\\new' reads as an escaped n. Wrapping the string in double quotes switches to strict parsing and avoids that trap."],
  ["Is accented text escaped to unicode codes?","No. Escaping uses JSON.stringify, which keeps é and similar letters readable while escaping quotes, backslashes, tabs, newlines and control characters. The result is valid JSON that humans can still proofread."],
  ["JSON Escape or JSON Formatter?","Use this tool for a single string value going into or out of a payload, config or code snippet. Use JSON Formatter when the whole document needs validating, pretty-printing, minifying or key sorting."]],
 related:["json-format", "string-escape-multi", "regex-escape", "latex-escape"],
 compare:[["Stackpile vs JSONLint", "vs-jsonlint"],["Stackpile vs IT-Tools", "vs-it-tools"]]
};

TOOL_DOCS["readability"]={
 lead:"Score how hard a draft is to read with Flesch Reading Ease and Flesch-Kincaid grade level, plus the sentence and syllable stats behind the score.",
 steps:["Paste at least a few full sentences, ten words or more.","Press Run to score the draft.","Read the ease score, grade level and average sentence length together."],
 tips:["Worked example: 'The cat sat on the mat. The dog ran in the yard. Birds sang in the tree. We had fun all day long.' returns Flesch Reading Ease: 116 / 100, labelled Very easy, Flesch-Kincaid grade: US grade 0.0, with Words: 23, Sentences: 4, Avg words/sentence: 5.8 and Avg syllables/word: 1.00.",
  "Aim for ease 60 or above and sentences under 20 words for public docs and blog posts. Shortening the longest sentences usually lifts the score faster than swapping vocabulary.",
  "Compare drafts, not absolutes. Run the same text before and after an edit and watch the average sentence length move; that trend is more useful than any single score."],
 traps:["Symptom: the error 'Paste at least a few full sentences.' Cause: fewer than ten words matching letters and apostrophes were found. Fix: paste a real paragraph, since numbers and symbols do not count toward the ten.",
  "Symptom: one dense sentence scores ease -131 with grade 36.0. Cause: the formulas are not clamped, so very long words in a single sentence push ease below zero. Fix: split the sentence and prefer plain words, then re-run.",
  "Symptom: a simple draft scores above 100, such as 116. Cause: short sentences of one-syllable words overshoot the scale. Fix: treat anything over 80 as very easy rather than chasing a higher number.",
  "Symptom: technical writing scores harder than it feels to its audience. Cause: terms like configuration and orchestration carry many syllables, and the syllable counter is a rough vowel-group estimate. Fix: judge specialist text against similar documents, not a general band.",
  "Limits: the score sees sentence length and syllables only. It cannot judge clarity, structure, jargon, layout or whether the content is correct, and text without sentence punctuation is treated as one sentence."],
 cheat:[{t:"Ease score bands",c:["Flesch Reading Ease","Label"],r:[["80 or more","Very easy, general audience"],["60 to 79","Easy, most blog readers"],["50 to 59","Fairly difficult, educated readers"],["30 to 49","Difficult, graduate level"],["Under 30","Very confusing, academic density"]]},
  {t:"What moves the score",c:["Change","Effect"],r:[["Shorter sentences","Raises ease, lowers grade"],["Shorter words","Raises ease, lowers grade"],["One giant sentence","Ease can go below zero"],["No full stops","Counted as one sentence"]]}],
 faq:[["What do the two scores mean?","Flesch Reading Ease runs roughly 0 to 100, higher meaning easier, with 60 plus a good target for public writing. Flesch-Kincaid grade converts the same ingredients into a US school grade, so grade 8 suits a general audience."],
  ["Why can the score pass 100 or go negative?","The formulas are applied without clamping. Very short sentences of one-syllable words produced 116 in testing, while one dense sentence produced -131. Read both extremes as off the scale rather than precise measurements."],
  ["How are syllables counted?","By a rough estimate: short words count as one syllable, common endings are trimmed, and groups of vowels are counted. It is close for ordinary English but can miscount names, abbreviations and technical terms with unusual spelling."],
  ["Does a good score mean the writing is good?","No. The score only reflects sentence length and word length. A text can score 90 and still be muddled, wrong or badly organised, so use it as a smoke alarm for heaviness, then read the draft yourself."],
  ["Readability or Text Analyzer, which do I need?","Use Readability when the question is difficulty and sentence length. Use Text Analyzer for unique and frequent words, and the Word Counter for plain length, paragraph and reading-time figures without a grade level."]],
 related:["text-analyzer","text-counters","summarizer","word-frequency"]
};

TOOL_DOCS["fd-calc"]={
 lead:"Project a fixed deposit maturity value and interest earned from a principal, a yearly rate you enter and a term in years, at four compounding frequencies, with the effective annual yield shown beside the nominal rate.",
 steps:["Enter Principal (₹), Rate (% p.a.) and Years. Decimals are accepted, so 2.5 means two and a half years.","Choose Compounding: Quarterly (the prefilled choice), Monthly, Half-yearly or Yearly.","Press Run and read Maturity value, Interest earned and Effective annual yield."],
 tips:["Worked example (fictional): Principal ₹1,00,000, Rate 7, Years 5, Quarterly returns Maturity value: ₹1,41,478, Interest earned: ₹41,478 and Effective annual yield: 7.19% (nominal 7.00%). The same fictional inputs give ₹1,41,763 monthly, ₹1,41,060 half-yearly and ₹1,40,255 yearly.",
  "Compare two deposit offers by effective annual yield when their compounding frequencies differ, because the nominal rate alone hides how often interest itself starts earning interest. Take the rate, term and frequency from the deposit document you were given, not from memory.",
  "A part-year term works: fictional Principal ₹50,000 at Rate 6.5 for 2.5 years, Half-yearly, returns Maturity value: ₹58,671 and Interest earned: ₹8,671. Check how your own deposit counts odd days, since this tool treats the term as a smooth fraction of a year."],
 traps:["Symptom: the error 'Enter a principal and a term.' Cause: Principal or Years is blank or zero. Fix: fill both boxes with plain numbers, without commas or a currency symbol.",
  "Symptom: maturity equals the principal and the yield reads 0.00%. Cause: a blank Rate box is silently read as zero rather than rejected. Fix: type the rate from your deposit document before trusting the result.",
  "Symptom: maturity lands below the principal with negative interest, such as ₹-29,318. Cause: negative Years or a negative Rate are accepted and run backwards through the formula. Fix: remove any stray minus sign and run it again.",
  "Symptom: the figure is higher than the amount a bank quoted you. Cause: tax deduction, senior-citizen additions and premature-withdrawal adjustments are not applied, exactly as the output footnote warns. Fix: treat the result as a before-tax estimate and ask the bank for its own maturity figure.",
  "Limits: the rate is held fixed for the whole term and interest is assumed to stay invested until maturity. Monthly payout options, charges, tax and day-count conventions sit outside the model, and the result is an estimate, not financial advice."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Maturity A","P x (1 + r/n)^(n x t)"],["Interest earned","A - P"],["Effective annual yield","(1 + r/n)^n - 1"],["Symbols","P principal, r yearly rate as a decimal, t years"]]},
  {t:"Compounding choices",c:["Option","Times a year (n)","Fictional yield at nominal 7%"],r:[["Quarterly (prefilled)","4","7.19%"],["Monthly","12","7.23%"],["Half-yearly","2","7.12%"],["Yearly","1","7.00%"]]}],
 faq:[["What is the effective annual yield, in plain words?","It is the single yearly rate that would produce the same growth if interest were added only once a year. In the fictional example, quarterly compounding at a nominal 7% gives an effective yield of 7.19%, which is the fairer number for comparing offers."],
  ["Which compounding option should I pick?","Pick the frequency written in your deposit document, since the tool cannot know it. Quarterly is merely the prefilled choice. If the document is silent, run Quarterly and Yearly side by side to see the range before you decide anything."],
  ["Does the result include tax deduction at source?","No. The maturity and interest lines are before any tax deduction, and the output footnote says so. How much is deducted, and whether it applies to you at all, depends on current rules and your own situation, so verify that separately."],
  ["Can the term be part of a year?","Yes. Years accepts decimals, and 2.5 runs as two and a half years of compounding. Real deposits may count exact days instead, so a part-year result here is a close estimate rather than a promise of the credited amount."],
  ["Why might a bank figure differ from this one?","Banks may round interest at each credit, count days differently, deduct tax, or apply special rates and penalties that this tool leaves out. Small gaps usually come from rounding and day count; large gaps mean an input here does not match the deposit document."]],
 related:["compound-interest","ppf-calc","simple-interest","emi"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["ppf-calc"]={
 lead:"Project a Public Provident Fund balance from a yearly deposit, a number of years and a rate you can edit. The rate box is prefilled with 7.1, stamped Q1 FY2026-27 in the tool, so check the current notified rate before relying on any figure.",
 steps:["Enter Yearly deposit (₹). The box starts at 150000 and deposits above that are rejected.","Set Years (prefilled 15) and Rate (% p.a.), prefilled 7.1 with a Q1 FY2026-27 stamp. Replace it with the current notified rate if that has changed.","Press Run to read Invested, Interest and Maturity value."],
 tips:["Worked example (fictional): Yearly deposit ₹1,50,000 for 15 years at the prefilled 7.1 rate returns Invested: ₹22,50,000, Interest: ₹18,18,209 and Maturity value: ₹40,68,209. The deposit pattern is invented for illustration, and the rate is only the tool's stamped prefill, so verify the current notified rate first.",
  "The model assumes each yearly deposit lands at the start of the year. The output footnote explains that real interest is worked out monthly on a minimum balance, so deposits spread through the year earn slightly less than this projection shows.",
  "Sensitivity check (fictional): ₹1,00,000 a year for 15 years returns Maturity value: ₹27,12,139 at the prefilled 7.1, and ₹29,32,428 if you type a hypothetical 8 instead. Typing a different rate changes only the maths; it does not make that rate the notified one."],
 traps:["Symptom: an error beginning 'PPF caps deposits at ₹1,50,000 per financial year'. Cause: the yearly deposit is above the cap coded into the tool, and amounts beyond it are treated as earning nothing. Fix: enter 150000 or less.",
  "Symptom: the error 'Enter a yearly deposit.', or negative invested and maturity lines. Cause: a blank deposit is rejected, but a negative deposit is accepted and projected as negative money. Fix: enter a positive yearly amount.",
  "Symptom: Interest and Maturity value both read ₹NaN. Cause: a rate of zero, including a blank rate box, divides by the rate inside the formula. Fix: type a positive rate, using the current notified rate you have verified.",
  "Symptom: invested jumps by a whole extra deposit when you type 15.6 years. Cause: Years is rounded to a whole number, and 0 or blank falls back to 15. Fix: enter whole years and check the Invested line matches deposit times years.",
  "Limits: the output footnote is fixed text and still mentions 7.1 even after you type a different rate, so never read it as confirmation of today's rate. Extensions, withdrawals, loans against the balance and tax treatment are not modelled. This is an estimate, not financial or tax advice."],
 cheat:[{t:"Formula",c:["Term","Formula"],r:[["Maturity","D x ((1 + i)^n - 1) / i x (1 + i)"],["Invested","D x n"],["Interest","Maturity - Invested"],["Symbols","D yearly deposit, i yearly rate as a decimal, n years"]]},
  {t:"Fields and prefills",c:["Field","Prefilled","Notes"],r:[["Yearly deposit (₹)","150000","Above 150000 is rejected"],["Years","15","Rounded to whole years"],["Rate (% p.a.)","7.1","Q1 FY2026-27 stamp; verify current rate"],["Deposit timing","Start of year","Assumed, not a field"]]}],
 faq:[["Is the prefilled 7.1 rate the current rate?","Not necessarily. It is the value stamped Q1 FY2026-27 in the tool, and later quarters are unverified here. Check the current official notification for the rate in force, type that into the Rate box, and only then read the projection."],
  ["Why does Years start at 15?","Fifteen is the standard term the tool is built around, so it is prefilled for convenience. You can type a longer or shorter whole number of years to model an extension or a part-way balance, and the deposit is still assumed to land yearly."],
  ["When is each deposit assumed to be made?","At the start of each year, which gives every deposit a full year of interest. The footnote notes that real interest follows monthly minimum balances, so depositing late in a year earns less in reality than this start-of-year projection suggests."],
  ["What happens above ₹1,50,000 a year?","The tool refuses to run and shows its cap error instead of projecting the excess. That mirrors the coded rule that amounts above the yearly cap earn no interest. Enter the capped amount to see the projection for the interest-earning part."],
  ["Does it model extensions, withdrawals or tax?","No. It projects one yearly deposit at one fixed rate for the years you enter, nothing more. Extension blocks, partial withdrawals, loans and tax rules all sit outside it, and those rules can change, so confirm them from current official sources."]],
 related:["fd-calc","sip-calc","compound-interest","retirement-plan"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["line-numbers"]={
 lead:"Prefix every line of pasted text with a running number, starting where you choose and using a separator you choose, for reviews and transcripts.",
 steps:["Paste the code, transcript or list.", "Set Start at and the Separator text.", "Press Run, then copy the numbered lines."],
 tips:[
  "Worked example: 'alpha', a blank line and 'beta' with the defaults return '1. alpha', '2. ' and '3. beta'. The blank line is numbered too, so the numbers match the original line positions exactly.",
  "Use Start at when numbering a fragment from the middle of a file, so references match the real lines. Pick Separator ': ' for code review comments, ' | ' for tables, or '. ' for a plain numbered list.",
  "Number a copy, never your only original. The prefixes become part of the text, and stripping them later takes a regex pass that can nick real content if lines begin with digits."],
 traps:[
  "Symptom: numbers near a boundary gain a leading space, as in ' 98: a' before '100: c'. Cause: numbers are right-aligned to the width of the largest one. Fix: that alignment is deliberate; trim it elsewhere if flush-left numbers matter.",
  "Symptom: Start at 0, or left blank, still begins at 1. Cause: a zero or unreadable start falls back to 1. Fix: start at 1, or use a negative start such as -2 if numbering truly must cross zero.",
  "Symptom: Start at 2.9 begins at 2, not 3. Cause: the value is read as an integer and the fraction is discarded. Fix: type whole numbers only; there is no rounding and no step size setting.",
  "Symptom: a trailing newline adds a final numbered empty line, such as '3| ' after two real lines. Cause: the final break creates one more line to number. Fix: delete the trailing newline before pasting, or drop that last line after.",
  "Limits: every line is numbered, including blanks, with no skipping, restarting or padding choice beyond right alignment. Windows line endings are handled, but the output always uses plain line breaks."],
 cheat:[
  {t:"Separator examples",c:["Start", "Separator", "First lines"],r:[["1", ". ", "1. alpha"],["1", ": ", "1: alpha"],["10", " | ", "10 | alpha"],["98", ": ", " 98: a, then 100: c"],["5", "(empty)", "5a, number touches text"]]},
  {t:"Start value behaviour",c:["Start at", "First number"],r:[["1 (default)", "1"],["0 or blank", "1, falls back"],["2.9", "2, fraction dropped"],["-2", "-2, then -1, 0, 1"]]}],
 faq:[
  ["Are blank lines numbered as well?","Yes. Every line gets a number, blank ones included, so the numbering matches positions in the original text. That is what you want for code references, though a list with gaps will show numbers on the gaps."],
  ["Why do some numbers have a leading space?","Numbers are right-aligned to the width of the largest number in the run. Starting at 98 across four lines gives ' 98' and ' 99' beside '100' and '101', keeping the separators in a straight column."],
  ["Can numbering start partway through a file?","Yes. Set Start at to the real line number of your first pasted line, and the rest follow from there. A start of 0 or a blank box falls back to 1, so type the number explicitly."],
  ["How do I remove the numbers later?","Run the text through Find and Replace with a pattern that strips leading digits and your separator, or simply renumber from a clean copy. Keeping the unnumbered original is still the safest habit."],
  ["Line Numbers or Remove Empty Lines first?","Remove empty lines first when gaps are noise and you want tight numbering. Number first when the numbers must match the original document, blank lines and all, such as quoting a config in a bug report."]],
 related:["remove-empty", "find-replace", "whitespace-viz", "sort-lines"]
};

TOOL_DOCS["whitespace-viz"]={
 lead:"Make hidden characters visible before they break a config: spaces become middle dots, tabs become arrows and every line ends with a pilcrow, plus counts.",
 steps:["Paste the text or code whose spacing you suspect.","Press Run to reveal each space, tab and line end.","Scan for dots after the last visible character, then fix the source file."],
 tips:["Worked example: a three-line snippet 'def pack():' then a tab, 'return', two spaces, '42' and two trailing spaces, then 'last' returns 'def·pack():¶', '→return··42··¶' and 'last¶', with the footer 'Lines: 3 · lines with trailing whitespace: 1 · tabs: 1 · spaces: 5'.",
  "Use it when indentation looks right but a parser disagrees: YAML, Makefiles and Python are the usual suspects. A lone arrow among dots, or dots before the pilcrow, names the offending line at once.",
  "Paste a whole file when hunting one bad line, because the footer counts every tab and space. Paste a single line when you only need to confirm whether its indent is tabs or spaces."],
 traps:["Symptom: a non-breaking space or zero-width character stays invisible in the output. Cause: only the ordinary space and tab are replaced, so other Unicode spacing passes through untouched. Fix: check suspect text with Unicode Inspector when this view looks clean.",
  "Symptom: pasting the result back into code breaks it. Cause: dots, arrows and pilcrows are display markers added to the output, not your original characters. Fix: edit the original text, then run this again to confirm the markers moved.",
  "Symptom: empty input still shows one pilcrow and 'Lines: 1'. Cause: splitting empty text yields one empty line, which still gets its line-end marker. Fix: read that as no content, not as a hidden blank line in your file.",
  "Symptom: a trailing newline adds a bare '¶' line and raises the line count. Cause: text ending in a newline splits into a final empty line. Fix: expect one extra line whenever the pasted text ends with Enter.",
  "Limits: carriage returns from old Mac-style files are not split or marked, so 'a', tab, carriage return, 'b' stays one line with the return invisible. Windows line endings are handled, and nothing here repairs the spacing for you."],
 cheat:[{t:"Symbols and footer",c:["Mark","Meaning"],r:[["·","One ordinary space"],["→","One tab character"],["¶","End of a line"],["Lines","Lines after splitting"],["Trailing count","Lines ending in space or tab"]]},
  {t:"Which spacing tool",c:["Problem","Use"],r:[["See tabs and trailing spaces","This visualizer"],["Remove trailing spaces in bulk","Text Cleaner"],["Suspect invisible Unicode","Unicode Inspector"],["Delete blank lines entirely","Remove Empty Lines"]]}],
 faq:[["Does it fix whitespace or only show it?","It only shows it. Spaces, tabs and line ends become visible markers and the footer counts them, but your original text is unchanged. Fix the source yourself, or run it through Text Cleaner for bulk trailing-space removal."],
  ["Why does empty input report one line?","Splitting empty text produces a single empty line, so the output is one pilcrow with a footer reading 'Lines: 1' and zero tabs and spaces. That is the empty case, not evidence of a hidden blank line."],
  ["Which invisible characters does it miss?","Non-breaking spaces, zero-width characters and lone carriage returns pass through unmarked, because only ordinary spaces, tabs and newline line ends are replaced. If this view looks clean but a parser still complains, inspect the text with Unicode Inspector."],
  ["Can I copy the marked output back into code?","No. The dots, arrows and pilcrows are display symbols that replace your real spaces and tabs, so pasted-back code would contain those characters literally. Always edit the original text and use this output only as a map."],
  ["Visualizer or Text Cleaner, which comes first?","Visualize first when you need to know which lines are wrong and why, especially mixed tabs and spaces. Clean afterwards when the fix is mechanical, such as stripping trailing spaces from every line before a commit."]],
 related:["text-cleaner","unicode-inspector","remove-empty","find-replace"],
 compare:[["Stackpile vs IT-Tools","vs-it-tools"]]
};

TOOL_DOCS["strip-html"]={
 lead:"Remove all HTML tags and decode entities, leaving readable plain text where closing block tags turn into line breaks and list items get bullets.",
 steps:["Paste HTML from a page, email or CMS editor.","Press Run to strip the markup.","Copy the plain text and check lists and tables by eye."],
 tips:["Worked example: '<h2>Packing list</h2><p>Tape &amp; labels</p><ul><li>Boxes</li><li>Marker</li></ul>' returns four lines: 'Packing list', 'Tape & labels', '• Boxes' and '• Marker', with the entity decoded and bullets added.",
  "There are no options, so the choice is which sibling to use: this tool for readable text with entities decoded, Text Cleaner when repeated spaces also need collapsing, and Markdown tools when structure must be kept.",
  "Save the source HTML until you have read the result. Link addresses, image descriptions and table columns are discarded, and there is no way to recover them from the plain text alone."],
 traps:["Symptom: a table row comes out as 'NameQty' and the next as 'Tape4'. Cause: only the closing row tag becomes a line break, while cell tags vanish without a separator. Fix: add spaces or pipes between cells in the source first.",
  "Symptom: 'the guide' appears but its web address is gone, and an image leaves nothing at all. Cause: link text is kept while href and alt attributes are thrown away with their tags. Fix: collect addresses separately with a link extractor before stripping.",
  "Symptom: '&amp;amp;' becomes '&amp;' rather than '&'. Cause: entities are decoded once, exactly as a browser reads them, so double-encoded text stays half-encoded. Fix: run the output through again only if you are sure it was encoded twice.",
  "Symptom: script code is glued to the first real sentence. Cause: script and style tags are removed but their inner text is kept. Fix: cut those blocks out of the pasted HTML before pressing Run.",
  "Limits: repeated spaces inside a line are kept, headings get no marker, and bold or italic emphasis disappears silently. Treat the result as reading text, not as a faithful record of the page layout."],
 cheat:[{t:"Conversions",c:["HTML","Text"],r:[["<br>, </p>, </div>, </li>","Line break"],["<li>Boxes","• Boxes"],["<b>world</b>","world"],["&amp;","&"],["&lt;","<"],["<a href='...'>guide</a>","guide (address dropped)"]]},
  {t:"Before you strip",c:["You need","Do this first"],r:[["Link addresses","Extract links from the source"],["Table columns","Insert separators between cells"],["Image descriptions","Copy alt text by hand"],["Spacing collapsed too","Use Text Cleaner instead"]]}],
 faq:[["Is it safe for untrusted HTML?","The markup is never rendered as a page; tags are removed by pattern and entities are decoded in a text area. Still, read the output before sharing it, because pasted content can contain misleading words even without any tags."],
  ["Why did my table cells run together?","Only the end of each row becomes a line break, while cell tags are deleted with nothing in their place. A row of Name and Qty therefore reads 'NameQty', so insert spaces or pipes between cells before stripping."],
  ["What happens to links and images?","Link wording stays but the address behind it is discarded, and images disappear completely, including their alt text. If either matters, pull them out of the source HTML first and keep them beside the stripped text."],
  ["Why are there still wide gaps inside lines?","Each line is trimmed at the edges, but spaces in the middle are left exactly as written. Run the result through Text Cleaner afterwards when you also want repeated spaces and tabs collapsed to one."],
  ["Strip HTML or Text Cleaner?","Choose Strip HTML when entities such as '&amp;' must become real characters and list bullets should survive. Choose Text Cleaner when the priority is collapsing messy spacing and blank lines, and entities can stay as they are."]],
 related:["text-cleaner","html-entities","text-to-html","md-html"]
};

TOOL_DOCS["smart-quotes"]={
 lead:"Replace curly quotes, apostrophes, typographic dashes and ellipses copied from Word or Docs with plain ASCII characters that code, SQL and CSV parsers accept.",
 steps:["Paste the document text that contains curly punctuation.","Press Run to swap each listed character for its ASCII form.","Copy the result into your code, query or data file."],
 tips:["Worked example: the sentence with curly double quotes around It's a 'test', an em dash and an ellipsis returns exactly \"It's a 'test' -- don't break...\" with straight quotes, two hyphens and three full stops.",
  "Run it on anything pasted from a word processor before it enters a string literal, SQL statement or CSV cell. Those parsers treat curly quotes as ordinary characters, which is why the failure looks mysterious.",
  "There are no settings, so decide afterwards whether two hyphens suit your style. Prose that will be typeset again may prefer keeping the typographic dash, while code and data almost always want the ASCII form."],
 traps:["Symptom: an em dash becomes '--' and an en dash becomes '-'. Cause: ASCII has only the hyphen, so the two dash lengths map to two hyphens and one hyphen. Fix: accept the loss in code, or restore dashes by hand in prose.",
  "Symptom: accented words such as café still contain non-ASCII letters afterwards. Cause: only the listed quotes, dashes, ellipsis, guillemets and non-breaking space change. Fix: use a transliteration or encoding tool when every character must become ASCII.",
  "Symptom: measurement marks like 5′ and 6″ survive unchanged. Cause: prime and double-prime characters are not in the replacement list, unlike curly apostrophes. Fix: replace primes manually if a downstream system rejects them.",
  "Symptom: straight quotes already in the text stay straight, even inside quoted speech. Cause: conversion runs one way only, from typographic to ASCII, with no smartening pass. Fix: let your word processor re-curl quotes later if presentation needs them.",
  "Limits: exactly seven mappings run, covering single and double curly quotes, guillemets, en dash, em dash, ellipsis and the non-breaking space. Other Unicode punctuation, symbols and letters are left exactly as pasted."],
 cheat:[{t:"Mappings applied",c:["Original","Becomes"],r:[["Curly single quotes","'"],["Curly double quotes","\""],["Guillemets « »","\""],["En dash (U+2013)","-"],["Em dash (U+2014)","--"],["Ellipsis …","..."],["Non-breaking space","Normal space"]]},
  {t:"Where each form belongs",c:["Destination","Quotes to use"],r:[["Code and SQL strings","Straight ASCII"],["CSV and plain data","Straight ASCII"],["Typeset prose and print","Curly, kept as is"],["Mixed paste from Docs","Convert, then review"]]}],
 faq:[["Why do curly quotes break SQL and code?","Parsers recognise only the straight ASCII quote as a string delimiter. A curly quote inside a statement is treated as an unexpected character, so the query fails even though it looks correct on screen. Converting first removes that mismatch."],
  ["What happens to dashes and ellipses?","An en dash becomes one hyphen, an em dash becomes two hyphens, and the single ellipsis character becomes three full stops. The visual distinction between dash lengths is lost, which rarely matters in code or data files."],
  ["Does it remove accents or other Unicode?","No. Letters such as é and ï, prime marks, and every character outside the seven listed mappings pass through unchanged. This tool fixes punctuation copied from documents; it is not a general ASCII transliterator for whole texts."],
  ["Are guillemets and non-breaking spaces handled?","Yes. The « and » characters both become a straight double quote, and a non-breaking space becomes an ordinary space. That second change matters when pasted values must match plain text in a database or spreadsheet lookup."],
  ["Smart quotes converter or Text Cleaner?","Use this converter when the problem is specifically curly punctuation from Word or Docs. Use Text Cleaner for broader tidying such as extra spaces, blank lines or stray markup, then convert quotes if any remain afterwards."]],
 related:["text-cleaner","text-scrub","unicode-escape","find-replace"]
};

TOOL_DOCS["extract-numbers"]={
 lead:"Pull every number out of a block of text, one per line, with a count of how many were found and their total sum.",
 steps:["Paste the invoice, message or notes containing figures.","Press Run to list the numbers in order.","Copy the list or the sum, after checking for stray dates and IDs."],
 tips:["Worked example: 'Crate 7: 4 rolls at 250.50 and tape 1,200 less refund -75.25' returns 'Found 5 number(s), sum = 1,386.25:' followed by 7, 4, 250.50, 1,200 and -75.25, each on its own line.",
  "There are no settings, so control the result by editing the source: delete dates, order numbers and quantities first when only money should be summed, because everything numeric is collected without judgement.",
  "Read the list before trusting the sum. The order matches the source text, which makes it easy to spot a year, a phone fragment or a percentage that should not be in the total."],
 traps:["Symptom: 'Price 1,200, tax 216' lists '1,200,' with a trailing comma. Cause: commas inside a number are accepted greedily, including the sentence comma after it. Fix: nothing is needed for the sum, which still reads it as 1200, but delete the comma if the printed list will be copied elsewhere.",
  "Symptom: a range such as 5-10 becomes 5 and -10, and a date becomes three signed pieces. Cause: a hyphen directly before a digit is read as a minus sign. Fix: replace range hyphens with the word 'to' before extracting.",
  "Symptom: '1.588,41' is read as 1.588 and 41. Cause: the pattern expects a dot for decimals and commas for thousands, the opposite of that format. Fix: rewrite European figures with a decimal dot before pasting them in.",
  "Symptom: '.5' comes out as 5 and '3.5.2' as 3.5 plus 2. Cause: a number must start with a digit, and only one decimal part is allowed. Fix: write 0.5 in full and keep version numbers out of money text.",
  "Limits: currency symbols and percent signs are ignored, so 50% counts as 50, and the sum is rounded to two decimals with grouping that follows your browser locale. It finds shapes, not meaning, so verify the list."],
 cheat:[{t:"Pattern behaviour",c:["Text","Extracted"],r:[["Total 250.50","250.50"],["Refund -75.25","-75.25"],["Tape 1,200","1,200 (read as 1200)"],["Range 5-10","5 and -10"],["Half .5","5"],["Version 3.5.2","3.5 and 2"]]},
  {t:"Finishing the job",c:["Next step","Use"],r:[["Emails and phones too","Extract Contacts"],["A pattern of your own","Regex Extract"],["Percentage of a total","Percentage Calculator"],["Count words instead","Word and Text Counter"]]}],
 faq:[["How is the sum rounded?","The total is rounded to two decimal places, then printed with digit grouping from your browser locale. Individual numbers are listed exactly as written, so 250.50 keeps its trailing zero even though the sum may show fewer decimals."],
  ["Why is a date or invoice number in my total?","Every run of digits counts, with no idea of what the number means. Years, crate numbers, quantities and IDs are summed alongside prices, so delete or reword them in the source when only amounts should be added up."],
  ["Why did a range turn into a negative number?","A hyphen touching the next digit is treated as a minus sign, so 5-10 yields 5 and -10, and 2026-12-11 yields three pieces. Write ranges with spaces or the word 'to' when you want both ends positive."],
  ["Does it understand Indian or European formats?","Commas are stripped before adding, so 1,20,000 reads correctly as 120000. European style fails though: 1.588,41 becomes 1.588 and 41, because the dot is taken as the decimal point and the comma starts nothing."],
  ["What if the text has no numbers at all?","You get the header 'Found 0 number(s), sum = 0:' with an empty list under it, rather than an error. That makes it safe to run over mixed notes, as long as you check the count before quoting the sum."]],
 related:["text-counters","extract-contacts","regex-extract","percentage"]
};

TOOL_DOCS["text-counters"]={
 lead:"Count words, characters with and without spaces, sentences, paragraphs, lines, average sentence length, the longest word and reading time, all in one pass.",
 steps:["Paste or type your text.","Press Run to get the nine counts.","Read the nine count lines and copy whichever figures you need."],
 tips:["Worked example: 'The quick brown fox jumps. It lands softly!' followed by a blank line and 'Second paragraph here?' returns Sentences: 3, Paragraphs: 2, Lines: 3, Words: 11, Characters: 67, Characters (no spaces): 56, Average words per sentence: 3.7, Longest word: paragraph (9 chars), Reading time: about 1 min.",
  "Match the count to the limit you face: Characters for a form field or post limit, Characters (no spaces) when a brief excludes spaces, and Words for an essay or article target.",
  "Reading time assumes 200 words per minute and never drops below 1 minute, so treat it as a rough guide for a talk or video script rather than a promise."],
 traps:["Symptom: 'Dr. Rao paid 3.5 lakh... Wait, really?! Yes' reports 3 sentences and Longest word: really?! (8 chars). Cause: sentence ends are counted from punctuation marks, and words are split on spaces with punctuation still attached. Fix: read the sentence count loosely around abbreviations and decimals.",
  "Symptom: an empty box still says Reading time: about 1 min, with every other count at 0. Cause: the reading time has a floor of one minute. Fix: ignore that line when Words reads 0.",
  "Symptom: 'one two three' with no full stop reports Sentences: 1. Cause: text with no ending punctuation is counted as one sentence. Fix: add the full stop if you want the average sentence length to mean anything.",
  "Symptom: the character count looks higher than a word processor shows. Cause: Characters counts the raw input including line breaks, while the trimmed text drives the other counts. Fix: compare against Characters (no spaces), which strips all whitespace.",
  "Limits: there is no keyword density, grade level or unique-word count here, and hyphenated or slashed terms count as one word. Use Text Analyzer for word frequency and Readability for a Flesch score."],
 cheat:[{t:"How each line is counted",c:["Line","Rule"],r:[["Words","Chunks split on whitespace"],["Characters","Raw input length, breaks included"],["Characters (no spaces)","All whitespace removed"],["Sentences","Runs of . ! ? before a space or the end"],["Paragraphs","Blocks split by a blank line"],["Longest word","Longest chunk, punctuation included"],["Reading time","Words divided by 200, minimum 1 min"]]},
  {t:"Which counter",c:["Question","Use"],r:[["How long is this draft?","This tool"],["Which words do I overuse?","Text Analyzer"],["How hard is it to read?","Readability Score"],["Trim it to a length limit","Text Truncator"]]}],
 faq:[["How are words counted here?","Words are chunks separated by whitespace, so punctuation stays attached to its word. That is why 'really?!' can be reported as the longest word at 8 characters, and why a hyphenated term counts as one word, not two."],
  ["Why does the sentence count look wrong?","Sentence ends are spotted from full stops, exclamation marks and question marks, so abbreviations such as Dr. and decimals such as 3.5 can add phantom sentences. For ordinary prose the count is close; for technical text, sanity-check it."],
  ["What is the difference between the character counts?","Characters is the raw length of what you pasted, line breaks included. Characters (no spaces) removes every space, tab and line break first. Use whichever matches the limit in your brief, form or publishing platform."],
  ["How is reading time worked out?","Words are divided by 200 per minute and rounded, with a minimum of one minute. A 450 word draft therefore reads as about 2 minutes. Speaking aloud is usually slower, so allow extra time for presentations."],
  ["Word counter or Text Analyzer, which do I need?","Use this counter for length, sentence and paragraph totals at a glance. Use Text Analyzer when you want unique words and the ten most frequent words, and Readability when the question is difficulty rather than length."]],
 related:["text-analyzer","text-truncator","readability","word-frequency"]
};

TOOL_DOCS["md-links"]={
 lead:"List every Markdown link as its text and URL, plus any bare http or https addresses in the document, so a link audit takes seconds.",
 steps:["Paste the Markdown document you want to audit.","Press Run to collect linked and bare addresses.","Copy the numbered list into your release checks."],
 tips:["Worked example: 'See [packing guide](https://example.com/pack) and https://example.com/file.' returns '2 link(s):' then 'packing guide → https://example.com/pack' and '(bare) → https://example.com/file.' Note the final full stop stays attached to the bare address.",
  "Use it before a documentation release to eyeball every destination in one list. Duplicates are kept in document order, so a link repeated five times appears five times, which itself is useful audit information.",
  "Markdown links are listed first in the order found, then bare addresses. When the order matters for a report, sort the copied list elsewhere; when completeness matters, this grouping helps spot unlinked raw URLs."],
 traps:["Symptom: a relative link like [local](/docs) never appears. Cause: only destinations starting with http: or https: match the link pattern. Fix: audit relative paths with your site builder or a link checker instead.",
  "Symptom: an image ![img](https://example.com/i.png) is listed as 'img → https://example.com/i.png'. Cause: the pattern matches the bracket part and ignores the leading bang. Fix: treat entries that were images as assets, not page links.",
  "Symptom: a link with a title, [t](https://example.com \"Title\"), shows up as a bare address. Cause: the space before the title breaks the Markdown pattern, leaving the URL to be found bare. Fix: remove titles before auditing, or accept the bare listing.",
  "Symptom: a URL containing parentheses is cut at the first closing bracket, so a_(b) becomes a_(b. Cause: the pattern stops at the first ')' character. Fix: percent-encode parentheses in destinations, or verify those links by hand.",
  "Limits: reference-style links, empty link text and non-http schemes such as ftp are not matched as Markdown links, and trailing punctuation sticks to bare addresses. Nothing here checks whether a destination actually loads."],
 cheat:[{t:"What gets listed",c:["Source form","Output"],r:[["[guide](https://example.com)","guide → https://example.com"],["Bare https address","(bare) → that address"],["![alt](https://example.com/i.png)","alt → image address"],["[local](/docs)","Not listed"],["[ref][1] reference style","Not listed"]]},
  {t:"Audit workflow",c:["Stage","Action"],r:[["Collect","Run this on the document"],["Review","Scan for stale domains"],["Verify","Open or check each URL"],["Fix","Edit source, run again"]]}],
 faq:[["Are duplicate links removed from the list?","No. Every match is listed in the order it appears, duplicates included, and the header counts them all. That makes repeated links visible during an audit; deduplicate the copied list elsewhere if you need unique destinations only."],
  ["Why is my relative link missing?","Only Markdown links whose destination starts with http: or https: are matched, so paths like /docs or ../guide are skipped entirely. Bare addresses must also start with http or https. Check internal paths with your site tooling instead."],
  ["Why does a bare URL end with a full stop?","Bare addresses are matched up to the next space or closing bracket, so sentence punctuation touching the address is included. In the worked example the final full stop stays attached, so trim trailing punctuation before testing such links."],
  ["What happens when no links are found?","The output is the single line 'No links found.' rather than an empty list. That also happens when every link present is relative, reference-style or uses another scheme, so check the source forms before concluding none exist."],
  ["Link extractor or Extract Contacts?","Use this extractor for Markdown documents, where link text matters alongside the address. Use Extract Contacts when the text is prose or logs and you want email addresses, phone numbers and mentions pulled out together."]],
 related:["extract-contacts","md-toc","md-html","url-parse"]
};

TOOL_DOCS["simple-interest"]={
 lead:"Calculate simple interest, the total amount, and interest per year and per month from a principal, a yearly rate and a time in years, with interest always worked on the original principal alone.",
 steps:["Enter Principal (₹), Rate (% / year) and Time (years). Use a decimal such as 0.5 for six months.","Press Run.","Read Interest, Total amount, Interest per year and Interest per month."],
 tips:["Worked example (fictional): Principal ₹50,000, Rate 10 and Time 3 returns Interest: ₹15,000, Total amount: ₹65,000, Interest per year: ₹5,000 and Interest per month: ₹417. The monthly line is the yearly interest divided by twelve, rounded to the nearest rupee.",
  "Part years work through decimals: fictional Principal ₹20,000 at Rate 9 for 0.5 years returns Interest: ₹900 and Total amount: ₹20,900. Notice Interest per year still reads ₹1,800, because that line annualises the rate rather than reporting the half-year amount.",
  "Reach for this tool when interest is charged or paid on the original sum only, as in many textbook problems and informal arrangements. If unpaid interest itself starts earning interest, the Compound Interest calculator is the honest comparison."],
 traps:["Symptom: every line reads ₹0 with no error. Cause: blank boxes are read as zero and nothing is validated. Fix: fill Principal, Rate and Time with plain numbers before reading anything into the output.",
  "Symptom: Interest per year and Interest per month both read ₹0 while a total is shown. Cause: Time is zero, and the tool prints zero for the two divided lines instead of an error. Fix: enter the time in years, as a decimal if needed.",
  "Symptom: interest comes out negative, such as ₹-15,000. Cause: a negative rate, principal or time is accepted and multiplied straight through. Fix: check for a stray minus sign in each box.",
  "Symptom: interest looks about twelve times too large. Cause: months were typed into a box that expects years, so 36 months became 36 years. Fix: divide months by twelve first, entering 3 for three years or 0.5 for six months.",
  "Limits: each line is rounded separately, so ₹417 a month times 36 months is ₹15,012, not the ₹15,000 headline. Fees, tax, part payments and compounding are not modelled, and the result is an estimate, not financial advice."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Interest I","P x R x T / 100"],["Total amount","P + I"],["Interest per year","I / T"],["Interest per month","I / (T x 12)"]]},
  {t:"Entering time",c:["Period","Type this"],r:[["Six months","0.5"],["Three months","0.25"],["One year","1"],["Two and a half years","2.5"],["Blank or zero","Per-year and per-month lines read ₹0"]]}],
 faq:[["What makes interest simple rather than compound?","Simple interest is always calculated on the original principal, so each year adds the same amount. Compound interest adds interest to the balance, and later interest is worked on that larger balance, which is why compound totals pull ahead over longer periods."],
  ["How do I enter a period shorter than a year?","Convert it to a fraction of a year and type the decimal: 0.5 for six months, 0.25 for three months, or months divided by twelve for anything else. The formula then scales the yearly rate down to that fraction automatically."],
  ["What does Interest per month actually mean?","It is the total interest spread evenly across the months in the period, rounded to the nearest rupee. It is a handy average for comparing arrangements, but it is not a payment schedule, and multiplying it back may miss the headline by a few rupees."],
  ["Why is there no error when boxes are left blank?","This tool performs no validation: an empty box counts as zero and the multiplication still runs. That makes blank-field zeros easy to mistake for a real answer, so glance at all three boxes before quoting any figure from the output."],
  ["When should I use a different calculator instead?","Use Compound Interest when interest is added to the balance, the FD calculator for a deposit with a compounding frequency, and the EMI calculator for a loan repaid in monthly instalments. Each of those models a balance that changes over time."]],
 related:["compound-interest","emi","fd-calc","rule72"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["inflation-calc"]={
 lead:"See what an amount must grow to in order to keep its buying power, and what a future amount will feel like in today's money, at one steady inflation rate that you choose.",
 steps:["Enter Amount today (₹), Inflation (% / year) and Years. Decimals are accepted for part years.","Press Run.","Read the future amount needed, the today's-money value of a future sum, and Purchasing power lost."],
 tips:["Worked example (fictional): Amount today ₹1,00,000, Inflation 6 and Years 10 returns 'In 10 years you will need ₹1,79,085 to buy what ₹1,00,000 buys today', a future ₹1,00,000 feeling like ₹55,839 today, and Purchasing power lost: 44.2%. The 6% is an assumption typed for illustration, not a forecast.",
  "Longer horizons bite harder: fictional ₹50,000 at an assumed 5% for 20 years needs ₹1,32,665 to stand still, while ₹50,000 received then feels like ₹18,844 today, a 62.3% loss of buying power. Run two or three assumed rates to see the spread.",
  "Pair this with a return calculator to judge real growth: if money grows at an assumed 8% while prices rise at an assumed 6%, buying power improves only by roughly the gap. Both rates are your assumptions, so test a cautious pair as well."],
 traps:["Symptom: both money lines read ₹0 and the loss reads 0.0%. Cause: empty fields count as zero here, with no validation to catch them. Fix: fill Amount today, Inflation and Years before interpreting the output.",
  "Symptom: a future amount feels like ₹∞ today and the loss reads -Infinity%. Cause: inflation of -100% makes the growth factor zero, and the tool divides by it. Fix: enter a rate above -100; small negative rates for deflation work fine.",
  "Symptom: the two lines swap places and the loss goes negative. Cause: negative Years runs the formula backwards, turning the future figure into a past one. Fix: enter years as a positive number.",
  "Symptom: the answer feels far too certain for a 30-year horizon. Cause: one constant rate is compounded every year, while real inflation jumps around. Fix: treat the output as a scenario and rerun it at rates a point or two either side.",
  "Limits: the tool models one basket of spending rising at one rate, with no tax, fees or personal spending pattern. It is an illustration of compounding, not a prediction and not financial advice."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Factor f","(1 + rate)^years"],["Needed in future","Amount x f"],["Future sum in today's money","Amount / f"],["Purchasing power lost","(1 - 1/f) x 100%"]]},
  {t:"Reading the two lines",c:["Line","Question it answers"],r:[["You will need ...","What today's amount must grow to"],["Will feel like ... today","What a future amount is worth now"],["Purchasing power lost","Share of buying power gone"],["Negative rate","Deflation: money gains buying power"]]}],
 faq:[["What is the difference between the two money lines?","The first inflates today's amount forward: what it must become to buy the same things later. The second deflates a future amount back: what that sum would feel like in today's money. They are mirror images using the same growth factor."],
  ["How should I read Purchasing power lost?","It is the percentage of today's buying power that a fixed pile of cash surrenders over the period at your assumed rate. In the fictional example it reads 44.2% over ten years, meaning uninvested cash keeps a little over half its reach."],
  ["Can I model deflation with a negative rate?","Yes, within limits. A fictional ₹1,00,000 at -2% for 10 years needs only ₹81,707 to match today's buying power, and a future ₹1,00,000 feels like ₹1,22,388 today. Avoid -100% itself, which breaks the division and prints infinity."],
  ["What inflation rate should I type?","That choice is yours, because the tool makes no forecast. Use a rate you want to plan against, then rerun a point higher and a point lower. If a decision only works at the gentlest rate, it is fragile and worth rethinking."],
  ["Do part years work in the Years box?","Yes. A fictional ₹1,00,000 at an assumed 6% for 2.5 years needs ₹1,15,682, and a future ₹1,00,000 feels like ₹86,444 today, with 13.6% of buying power lost. The factor simply raises the yearly rate to a fractional power."]],
 related:["cagr","compound-interest","retirement-plan","rule72"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["savings-goal"]={
 lead:"Find how many months a fixed monthly deposit takes to reach a savings goal when the balance also earns an assumed yearly return, compounded monthly, and how much of the final balance is interest.",
 steps:["Enter Goal (₹), Monthly deposit (₹) and Return (% / year), the return being your own assumption.","Press Run.","Read Time to goal, You deposit, Interest adds and Final balance."],
 tips:["Worked example (fictional): Goal ₹5,00,000, Monthly deposit ₹15,000 and an assumed Return of 8 returns Time to goal: 31 months (2.6 years), You deposit: ₹4,65,000, Interest adds: ₹49,642 and Final balance: ₹5,14,642. The return is an assumption for illustration, not a promised rate.",
  "Raising the deposit shortens the wait more than hoping for return does: the same fictional goal at ₹20,000 a month and the same assumed 8% finishes in 24 months, with ₹4,80,000 deposited and ₹38,664 of interest. Try your own two deposit levels side by side.",
  "A zero return still works and shows the deposit-only path: fictional Goal ₹1,00,000 at ₹10,000 a month with Return 0 takes exactly 10 months and Interest adds: ₹0. A blank Return box is read as zero too, so type your assumption explicitly."],
 traps:["Symptom: the error 'Goal and monthly deposit must be positive.' Cause: the goal or the deposit is blank, zero or negative. Fix: enter positive amounts in both boxes.",
  "Symptom: the message that the goal takes over 100 years, even when it should land exactly at 100. Cause: the loop stops at 1200 months and the check treats reaching the goal in month 1200 as out of reach. Fix: raise the deposit slightly or shorten the horizon you are testing.",
  "Symptom: Final balance overshoots the goal, sometimes by nearly a whole deposit. Cause: deposits are whole monthly amounts added at month-end, and the loop stops only once the balance reaches or passes the goal. Fix: read the overshoot as the start of the next goal.",
  "Symptom: Interest adds is negative. Cause: a negative return is accepted and shrinks the balance each month, so more deposits are needed. Fix: check the sign, unless you deliberately want a falling-balance scenario.",
  "Limits: there is no starting-balance field, the return is assumed smooth every month, and tax, fees and missed deposits are ignored. If you already hold savings, subtract them from the goal first. The result is an estimate, not financial advice."],
 cheat:[{t:"Monthly loop",c:["Step","Formula"],r:[["Monthly rate","r = annual rate / 100 / 12"],["Each month","balance = balance x (1 + r) + deposit"],["Stop","balance >= goal, or 1200 months"],["You deposit","deposit x months"]]},
  {t:"Reading the output",c:["Line","Meaning"],r:[["Time to goal","Whole months, plus years to one decimal"],["You deposit","Cash paid in, before any interest"],["Interest adds","Final balance minus deposits"],["Final balance","At or just past the goal"]]}],
 faq:[["When is each deposit assumed to land?","At the end of each month, after that month's interest has been added to the earlier balance. A deposit therefore earns its first interest in the following month, which is why the very first month adds the deposit and nothing else."],
  ["How do I include savings I already have?","There is no starting-balance box, so subtract what you already hold from the goal and enter the remainder. The interest line then understates growth on the existing savings, so treat the time shown as slightly cautious rather than exact."],
  ["What return should I assume?","Pick a rate you can defend for wherever the money will sit, then rerun with a lower one. The tool compounds whatever you type smoothly every month, so an optimistic return flatters the date. Planning on the cautious run is the safer habit."],
  ["Why is the final balance above my goal?","Because deposits arrive as whole monthly amounts and the calculation stops at the first month-end where the balance reaches or passes the target. In the fictional example the balance lands at ₹5,14,642 against a ₹5,00,000 goal, an overshoot of one partial month."],
  ["What does the over-100-years message mean?","It means the goal was not reached within 1200 monthly deposits at the deposit and return entered. Raise the monthly deposit, lower the goal, or revisit the return assumption. Even landing exactly in month 1200 triggers this message, so nudge an input and rerun."]],
 related:["sip-calc","retirement-plan","compound-interest","dca-calc"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["rule72"]={
 lead:"Estimate how many years money takes to double at a given annual return, or the annual return needed to double in a set number of years, with the exact compound-interest figure printed beside the rule-of-72 shortcut.",
 steps:["Enter Annual return (%), or Years to double, or both. Both boxes come prefilled, at 12 and 6.","Press Run.","Compare the rule-of-72 estimate, marked with a tilde, against the exact figure in brackets."],
 tips:["Worked example (fictional): the prefilled Annual return 12 and Years to double 6 return 'At 12% a year, money doubles in ~6.0 years (exact: 6.1)' and 'To double in 6 years you need ~12.0% a year (exact: 12.2% )'. Clear whichever box you do not need so only one line prints.",
  "Round numbers behave kindly: an assumed 8% return gives ~9.0 years with an exact 9.0, and doubling in 10 years needs ~7.2% with an exact 7.2%. Both figures are rounded to one decimal, so small gaps can hide behind identical-looking lines.",
  "Trust the exact line at extremes: at an assumed 2% the rule says ~36.0 years against an exact 35.0, and at an assumed 50% it says ~1.4 against an exact 1.7. The shortcut is at its best in the middle range of rates."],
 traps:["Symptom: two answer lines appear when you asked one question. Cause: both boxes are prefilled and each positive value prints its own line. Fix: clear the box you are not using, then run again.",
  "Symptom: only the quick table prints, with no answer line. Cause: blank, zero and negative values are silently skipped rather than rejected. Fix: enter a positive return, a positive number of years, or both.",
  "Symptom: the estimate and exact figures look identical yet a hand check disagrees slightly. Cause: both are rounded to one decimal place before printing. Fix: treat the last decimal as approximate, especially for large decisions.",
  "Symptom: a stray space sits before the closing bracket on the years line, as in '(exact: 12.2% )'. Cause: a cosmetic quirk in how that line is assembled. Fix: ignore it; the number itself is the exact rate to one decimal.",
  "Limits: doubling assumes one constant return compounded yearly, with no tax, fees, withdrawals or inflation. For buying power, run the inflation rate through the same maths to see how fast cash halves in real terms. Not financial advice."],
 cheat:[{t:"Quick table",c:["Rate","Years to double (72/rate)"],r:[["4%","18"],["6%","12"],["8%","9"],["10%","7.2"],["12%","6"],["15%","4.8"]]},
  {t:"Formulas",c:["Term","Formula"],r:[["Estimate years","72 / rate"],["Exact years","ln 2 / ln(1 + rate)"],["Estimate rate","72 / years"],["Exact rate","(2^(1/years) - 1) x 100"]]}],
 faq:[["Why 72, rather than some other number?","The exact doubling time is the natural log of 2 divided by the log of one plus the rate, and 72 is a close, friendly stand-in for the numerator. It also divides neatly by many common rates, which makes mental arithmetic quick."],
  ["Which line should I quote, estimate or exact?","Quote the exact figure when accuracy matters, and use the tilde estimate for quick mental checks. In the fictional prefilled example they differ by a tenth of a year and two tenths of a percent, small but real over long horizons."],
  ["Can I work backwards from a target date?","Yes. Clear the return box, enter the years you have, and the tool prints the yearly return needed to double in that time, estimate and exact. That required return is a useful reality check before chasing it with riskier choices."],
  ["Does the rule work for inflation too?","It does, in reverse. At an assumed 6% inflation, prices roughly double in about 12 years, so idle cash loses about half its buying power over that span. The Inflation Calculator shows the same effect in rupees rather than years."],
  ["What happens with a negative return?","Nothing prints for that box: negative and zero values are skipped, leaving only the quick table. The rule describes growth, so for a shrinking balance use a calculator that models the actual monthly or yearly decline instead."]],
 related:["cagr","compound-interest","inflation-calc","fd-calc"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["salary-convert"]={
 lead:"Convert pay between hourly, weekly, monthly and annual figures, for comparing offers, contracts and rate negotiations on one basis.",
 steps:["Enter the Amount and choose whether it is per Hour, Week, Month or Year.","Set Hours per week to match the role, 40 by default.","Press Run and read all four equivalent rates."],
 tips:["Worked example: Amount 1800 per Hour at 40 hours per week returns Hourly: ₹1,800, Weekly: ₹72,000, Monthly: ₹3,12,000 and Annual: ₹37,44,000, using 52 weeks and dividing the annual figure by 12 for monthly.",
  "Set Hours per week to real working time, not the contract headline, when comparing part-time or compressed roles. The hourly figure moves with that setting, while weekly, monthly and annual stay anchored to the amount entered.",
  "Convert both sides of a negotiation to annual before comparing. A monthly offer and an hourly contract look incomparable until the same 52-week basis is applied to each of them."],
 traps:["Symptom: an annual salary gives a surprisingly low hourly rate. Cause: the year is spread over 52 full weeks with no leave removed, so paid holidays dilute the rate. Fix: lower Hours per week, or accept it as a comparison basis only.",
  "Symptom: Hours per week set to 0 still assumes 40. Cause: a zero or blank hours value falls back to 40 rather than erroring. Fix: enter a small real number for part-time work instead of clearing the field.",
  "Symptom: monthly pay is not four times the weekly figure. Cause: monthly is annual divided by 12, while weekly is annual divided by 52, and months hold more than four weeks. Fix: budget from the monthly line, not weekly times four.",
  "Symptom: every rate shows ₹0 with no warning. Cause: a blank or non-numeric Amount is treated as zero. Fix: check the Amount field first whenever the whole output collapses to zeroes.",
  "Limits: bonus, benefits, tax, provident fund and unpaid leave are all excluded, and each line is rounded to whole rupees independently. It compares gross pay shapes, not take-home pay, and is not financial advice."],
 cheat:[{t:"To annual",c:["From","Formula"],r:[["Hourly","Rate x hours per week x 52"],["Weekly","Amount x 52"],["Monthly","Amount x 12"],["Annual","Amount as entered"]]},
  {t:"From annual",c:["To","Formula"],r:[["Hourly","Annual / (hours x 52)"],["Weekly","Annual / 52"],["Monthly","Annual / 12"],["Assumption","52 weeks, no leave removed"]]}],
 faq:[["Why does my hourly rate look low?","Annual pay is divided across 52 full weeks, including paid leave, so the hourly figure spreads salary over hours you do not actually work. It is honest for comparing offers, but lower than a contractor rate for the same income."],
  ["How many weeks and months does it assume?","Fifty-two weeks and twelve months, always. Weekly is annual divided by 52 and monthly is annual divided by 12, which is why monthly never equals four weekly payments and why February looks identical to January here."],
  ["What should part-time workers enter?","Put the real scheduled hours in Hours per week, such as 20 or 35, and the amount on whichever basis you were quoted. Entering 0 or leaving it blank silently restores 40, which would understate your hourly rate."],
  ["Does it include bonus, tax or benefits?","No. The conversion is gross pay only, with no tax, provident fund, insurance, bonus or unpaid leave anywhere in the maths. Compare total compensation separately once the four headline rates are on a common basis."],
  ["Salary Converter or Freelance Rate Calculator?","Use this converter to restate an existing salary or contract rate on another basis. Use the Freelance Rate Calculator when starting from a take-home target and needing a billable rate that also covers overheads and tax."]],
 related:["freelance-rate","percentage","timesheet-invoice","commission-calc"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["freelance-rate"]={
 lead:"Work out the hourly and day rate a freelancer needs from a take-home target, billable hours, working weeks and an overhead and tax percentage.",
 steps:["Enter Target take-home per year in rupees.","Enter Billable hours per week and Working weeks per year.","Enter Overheads + tax as a percentage, then press Run."],
 tips:["Worked example: target ₹15,00,000, 20 billable hours a week, 44 working weeks and 25% overheads returns 880 billable hours, 'You must bill: ₹20,00,000', a required hourly rate of ₹2,273 and a day rate of ₹18,182.",
  "Set billable hours to time clients actually pay for, not time at the desk. Twenty honest hours produces a defensible rate, while entering 40 quietly halves it and leaves sales and admin unpaid.",
  "Raise Working weeks only for weeks you truly work. Holidays, illness and dry spells belong outside the count, because every phantom week lowers the rate you quote."],
 traps:["Symptom: the error 'Fill target, hours and weeks.' Cause: one of those three fields is zero, blank or negative. Fix: give all three positive values; only the overhead percentage may be left at zero.",
  "Symptom: overheads of 100% produce rates of ₹∞. Cause: gross is target divided by one minus the percentage, and that divisor hits zero. Fix: keep overheads well under 100, since they are a share of gross, not a markup.",
  "Symptom: the gross figure is higher than target plus the percentage. Cause: 25% overheads means keeping 75% of gross, so ₹15,00,000 needs ₹20,00,000 billed, not ₹18,75,000. Fix: trust the gross-up, it is the correct direction.",
  "Symptom: the reality check says a 40-hour week leaves -5 hours. Cause: billable hours above 40 are accepted without complaint. Fix: treat negative spare time as a warning that the plan assumes unpaid overtime every week.",
  "Limits: one blended rate covers every client and task, tax is a single guessed percentage, and late payment, bench time and rate rises are ignored. It is a planning estimate, not tax or financial advice."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Gross to bill","Target / (1 - overhead%)"],["Billable hours/year","Hours per week x Weeks"],["Hourly rate","Gross / Billable hours"],["Day rate","Hourly rate x 8 billable hrs"]]},
  {t:"Sensitivity checks",c:["Change","Effect on rate"],r:[["Fewer billable hours","Rate rises sharply"],["More working weeks","Rate falls"],["Higher overheads %","Gross and rate both rise"],["Target raised 10%","Rate rises about 10%"]]}],
 faq:[["Why is gross more than target plus overheads?","Overheads are treated as a share of everything billed, so at 25% you keep 75% of gross. Reaching ₹15,00,000 take-home therefore needs ₹20,00,000 billed, whereas simply adding 25% would leave you short after costs."],
  ["What counts as a billable hour?","Only hours a client pays for, excluding sales calls, proposals, invoicing, learning and idle gaps between projects. Most solo freelancers bill well under 40 hours a week, and pretending otherwise is the fastest route to an unsustainable rate."],
  ["What should the overhead percentage include?","Software, hardware, insurance, accounting, unpaid admin time and the tax you expect on the income, expressed as a share of gross billing. Start from last year's real costs where you can, rather than copying a round number."],
  ["Why did I get an infinity symbol?","Overheads of 100% make the divisor zero, because keeping nothing of your gross can never reach a take-home target. Values above 100 turn the rate negative, so keep the percentage realistic and comfortably below 100."],
  ["Freelance Rate or Salary Converter?","Use this calculator when you must invent a rate from a take-home goal, realistic billable hours and costs. Use the Salary Converter when a salary or contract figure already exists and only needs restating per hour or year."]],
 related:["salary-convert","timesheet-invoice","breakeven","quote-gen"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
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
 lead:"Summarise expense lines into totals per category and a grand total, with a clean detail list ready to paste into a claim.",
 steps:["Enter one expense per line as Date | Category | Description | Amount.","Press Run to group and total the lines.","Copy the report, checking the entry count against your receipts."],
 tips:["Worked example: cab ₹640 under Travel, team lunch ₹1850 under Food and metro card ₹500 under Travel, plus one malformed line, returns '3 entries', Food: ₹1,850, Travel: ₹1,140 and Grand total: ₹2,990, with the bad line silently skipped.",
  "Use one exact spelling per category and ISO dates such as 2026-12-01. Categories are grouped by their literal text and sorted alphabetically, while the detail list keeps your original entry order.",
  "Reconcile the entry count with your receipts before submitting. A line that fails the format vanishes without a warning, and the count is the only clue that something was dropped."],
 traps:["Symptom: the error 'Add lines like: 2026-12-01 | Travel | Cab | 640.' Cause: no line had four pipe-separated fields with a numeric amount. Fix: follow that exact shape, one expense per line, amount last.",
  "Symptom: Travel and travel appear as separate category totals. Cause: grouping is case-sensitive and spelling-exact, so near-matches never merge. Fix: standardise category names in the source, ideally by copying one spelling throughout.",
  "Symptom: a train fare of 1,200 is totalled as ₹1. Cause: the amount is read only up to the comma. Fix: write amounts as plain numbers without digit grouping, such as 1200 or 1200.50.",
  "Symptom: an expense disappears because its description contains a pipe. Cause: the extra field shifts the amount out of fourth place, so the line fails validation. Fix: replace pipes inside descriptions with a dash or the word 'for'.",
  "Limits: dates are never validated or sorted, amounts are always shown in rupees with Indian grouping, and there is no tax, receipt or approver field. Negative amounts work as refunds, which also means a stray minus sign quietly reduces a claim."],
 cheat:[{t:"Input format",c:["Field","Example"],r:[["Date","2026-12-01"],["Category","Travel (exact spelling)"],["Description","Cab to depot, no pipes"],["Amount","640, plain number, no commas"]]},
  {t:"Output order",c:["Section","Order"],r:[["Header","Entry count after skipping bad lines"],["By category","Alphabetical by category"],["Grand total","Sum of accepted lines"],["Detail","Your original entry order"]]}],
 faq:[["Does it handle currency?","Amounts are always displayed with the rupee sign and Indian digit grouping, whatever currency you actually spent. Convert foreign expenses to rupees before entering them, and note the original currency in the description if your policy requires it."],
  ["Why did one of my lines vanish?","Lines with fewer than four pipe-separated fields, or a non-numeric fourth field, are skipped without any message. Compare the entry count in the header with your receipts, then hunt for missing pipes or commas inside amounts."],
  ["Are categories merged if spelled differently?","No. Grouping uses the exact text, so Travel, travel and Travelling are three separate totals. Pick one spelling per category and reuse it on every line, because the report will not tidy up near-matches for you."],
  ["Can I enter a refund or correction?","Yes. A negative amount is accepted and reduces both its category total and the grand total, which suits refunds and reversals. The same behaviour means an accidental minus sign understates a claim, so scan the detail list."],
  ["Expense Report or Timesheet to Invoice?","Use this report to claim money already spent, grouped by category for approval. Use Timesheet to Invoice when the document bills a client for hours worked, which needs rates and an invoice total instead."]],
 related:["timesheet-invoice","packing-slip","percentage","invoice-gen"]
};

TOOL_DOCS["packing-slip"]={
 lead:"Build a packing slip from item and quantity lines, with order number, ship-to details, a checkbox per line and a total unit count, prices deliberately absent.",
 steps:["Fill in Order number and Ship to.", "Type one item per line as Item | Qty.", "Press Run, then print the slip or copy it into the parcel paperwork."],
 tips:[
  "Worked example: order ORD-2048 to Harbor Lane Studio, Pune, with lines 'Tape rolls | 4', 'Labels | 2', a line with no quantity, and 'Boxes | 1.5' returns three numbered lines with packed checkboxes and 'Items: 3 lines · 7.5 units total'.",
  "There are no format settings, so the two header boxes carry the context: put the real order number in Order number and the recipient plus city in Ship to, because both print exactly as typed, even when left blank.",
  "Tick each checkbox as the item goes into the box, then sign the Checked by line. The slip doubles as a picking checklist, and the unit total is a quick recount target before sealing."],
 traps:[
  "Symptom: the error 'Add lines like: Item | Qty.' appears. Cause: no line contained a vertical bar, so no item rows were recognised. Fix: write every item as name, bar, quantity, one per line.",
  "Symptom: an item line quietly disappears from the slip. Cause: lines without a bar are skipped without warning, as the no-quantity line was in the worked example. Fix: count the printed lines against your list before packing.",
  "Symptom: 'Tape | four' prints Qty four but adds nothing to the unit total. Cause: quantities that are not numbers count as zero in the sum while still printing as typed. Fix: use digits for quantities you want totalled.",
  "Symptom: 'Glue | 2 | fragile' prints only Glue with Qty 2. Cause: only the first two bar-separated fields are kept, so extra fields are dropped. Fix: put handling notes in the item name itself, before the bar.",
  "Limits: no prices, weights, addresses beyond the Ship to line, or barcode, and the date is always today. Fractional quantities are totalled as decimals, which suits cable lengths but not countable goods."],
 cheat:[
  {t:"Line format",c:["You type", "Slip shows"],r:[["Tape rolls | 4", "Numbered line, Qty 4, checkbox"],["Boxes | 1.5", "Qty 1.5, adds 1.5 to total"],["Tape | four", "Qty four, adds 0 to total"],["Glue | 2 | fragile", "Glue, Qty 2, note dropped"],["Just an item name", "Skipped entirely"]]},
  {t:"Slip parts",c:["Part", "Content"],r:[["Header", "Order, Ship to, today's date"],["Each line", "Item, quantity, packed checkbox"],["Footer", "Line count, unit total, Checked by"],["Prices", "Never shown, by design"]]}],
 faq:[
  ["Why are there no prices on the slip?","A packing slip lists contents for the person opening the box, who may not be the person who paid, such as a gift recipient. Prices belong on the invoice or quote, which are separate tools here."],
  ["What happens to lines without a quantity?","They are skipped silently, because a row needs the bar separating item from quantity. If the printed line count looks short, look for a missing bar in your input rather than retyping the whole list."],
  ["Can quantities be fractional or words?","Fractional quantities such as 1.5 print and total as decimals, which helps for measured goods. Word quantities print as typed but add zero to the unit total, so use digits whenever the total matters."],
  ["Can I set the date or add a barcode?","The date is always today with no override. For a barcode, generate one from the order number with Barcode Generator and place it beside the slip when printing your parcel paperwork."],
  ["Packing slip or purchase order?","Use a packing slip inside the parcel to prove what was packed, with checkboxes for the packer. Use a purchase order before buying, to tell a vendor what you want, at what price, and on what terms."]],
 related:["invoice-gen", "barcode-gen", "purchase-order", "credit-note"]
};

TOOL_DOCS["commission-calc"]={
 lead:"Work out the commission on a sale at a flat percentage, what the house or seller keeps, and the effective split between them.",
 steps:["Enter the Sale amount in rupees.","Enter Commission (%) for the deal.","Press Run to see commission, remainder and split."],
 tips:["Worked example: a sale of ₹3,75,000 at 6.5% returns Commission (6.5%): ₹24,375, House / seller keeps: ₹3,50,625 and Split: 6.5% / 93.5%, with both money lines rounded to whole rupees.",
  "Run the same sale at two or three rates when comparing commission plans. The keeps line, not the headline percentage, shows which plan leaves the seller better off on a typical deal size.",
  "Confirm whether your agreement applies the rate to the gross sale or to a net figure after discounts and tax. Entering the wrong base is the commonest reason a payout looks short."],
 traps:["Symptom: a blank sale returns ₹0 commission with no error. Cause: missing or non-numeric amounts are treated as zero. Fix: check both fields when the output is all zeroes, since nothing will warn you.",
  "Symptom: a rate above 100% gives the seller a negative remainder. Cause: the split maths is applied literally, so 120% of ₹1,00,000 pays ₹1,20,000 and keeps ₹-20,000. Fix: treat impossible splits as a typing error, usually a misplaced decimal.",
  "Symptom: commission on a tiered plan does not match payroll. Cause: only one flat rate is applied to the whole sale, with no bands, caps or accelerators. Fix: run each tier band as its own sale amount and add the results.",
  "Symptom: the payout differs by a rupee from your spreadsheet. Cause: money lines are rounded to whole rupees after multiplying. Fix: keep paise-level records in your accounts and use this for quick checks and negotiations.",
  "Limits: tax, GST, clawbacks, split commissions between two agents and payment timing are all outside the model. It answers one flat-rate question cleanly and is not financial or legal advice on any agreement."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Commission","Sale x Rate / 100"],["House / seller keeps","Sale x (1 - Rate / 100)"],["Split","Rate% / (100 - Rate)%"],["Rounding","Whole rupees on money lines"]]},
  {t:"Comparing plans",c:["Plan shape","How to model"],r:[["Flat rate","One run, as designed"],["Tiered bands","One run per band, then add"],["Rate plus fixed fee","Add the fee after running"],["Two agents sharing","Run each share rate separately"]]}],
 faq:[["Does it handle tiered commission?","Not directly. One flat percentage is applied to the whole sale amount, so a plan paying 5% up to a threshold and 8% beyond it needs two runs, one per band, with the commission lines added together."],
  ["What does House / seller keeps mean?","It is the remainder of the sale after commission, labelled for the house or seller who receives the rest. At 6.5% on ₹3,75,000 that remainder is ₹3,50,625, and the split line restates the same division as percentages."],
  ["Why is there no error for blank fields?","Blank or non-numeric entries are read as zero, so an empty sale calmly returns ₹0 commission and ₹0 kept. Glance at both fields before quoting a result, especially after editing one value and forgetting the other."],
  ["Should the rate apply before or after tax?","That depends entirely on your agreement, and the tool cannot know it. Enter the base your contract specifies, gross or net of tax and discounts, because the same percentage on different bases pays noticeably different money."],
  ["Commission Calculator or Revenue Calculator?","Use this tool for the split on a single sale at a known rate. Use the Revenue Calculator when the question is total income from price and volume, before anyone's commission share is carved out of it."]],
 related:["percentage","breakeven","freelance-rate","revenue-calc"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["ad-metrics"]={
 lead:"Turn impressions, clicks, spend, conversions and revenue into CTR, CPC, CPM, conversion rate, cost per conversion, ROAS and profit after ad spend.",
 steps:["Enter impressions, clicks, spend, conversions and revenue for the same period.","Press Run to calculate the seven metrics.","Read all seven metrics together rather than judging by one alone."],
 tips:["Worked example: 120000 impressions, 3600 clicks, spend 18000, 144 conversions and revenue 86400 return CTR: 3.00%, CPC: ₹5, CPM: ₹150, Conversion rate: 4.00%, Cost per conversion (CPA): ₹125, ROAS: 4.80 times, and Profit after ad spend: ₹68,400 before product and fulfilment costs.",
  "Use figures from one campaign and one date range. Mixing a month of impressions with a week of revenue makes every ratio meaningless, however precise the decimals look.",
  "Judge ROAS against your margin, not against a universal benchmark. A 4.80 ROAS is strong for a high-margin product and can still lose money on thin margins once costs land."],
 traps:["Symptom: several lines show a dash placeholder instead of a number. Cause: the denominator is zero, such as no clicks for CPC or no conversions for CPA. Fix: enter the missing figure, or accept that the metric is undefined for that period.",
  "Symptom: ROAS reads 0.00 while profit shows a negative figure. Cause: revenue is zero but spend is not, as in 1000 impressions, 50 clicks and spend 2000 with no sales. Fix: check tracking and landing pages before spending more.",
  "Symptom: profit looks healthier than the bank account. Cause: the line is revenue minus ad spend only, before product, shipping, fees, returns and tax. Fix: subtract those costs yourself before calling a campaign profitable.",
  "Symptom: CTR is above 100% or conversion rate looks impossible. Cause: clicks exceed impressions, or conversions exceed clicks, usually from mismatched date ranges or double counting. Fix: pull all five numbers from the same report view.",
  "Limits: this is arithmetic on five totals, not attribution. It cannot tell which ad caused a sale, handle view-through conversions, or warn that revenue was counted twice across platforms."],
 cheat:[{t:"Formulas",c:["Metric","Formula"],r:[["CTR","Clicks divided by impressions"],["CPC","Spend divided by clicks"],["CPM","Spend divided by impressions, times 1000"],["Conversion rate","Conversions divided by clicks"],["CPA","Spend divided by conversions"],["ROAS","Revenue divided by spend"]]},
  {t:"Reading the set",c:["Pattern","Likely story"],r:[["High CTR, low conversion rate","Ad promises more than the page delivers"],["Low CTR, good CPA","Narrow audience that buys well"],["High ROAS, thin margin","Check profit after product costs"],["Dash placeholders","A zero denominator somewhere"]]}],
 faq:[["What is the difference between CPA and CPC?","CPC is what one click costs, spend divided by clicks, which was ₹5 in the worked example. CPA is what one conversion costs, spend divided by conversions, which was ₹125. CPA is the figure to compare against order value."],
  ["What ROAS do I need to break even?","It depends on margin. If half of revenue survives product and fulfilment costs, ROAS must pass 2.00 just to cover ad spend. Work out your margin first, then set the ROAS target from it, not from benchmarks."],
  ["Why do some lines show a dash?","A metric with a zero denominator cannot be calculated, so CTR needs impressions, CPC and conversion rate need clicks, CPA needs conversions and ROAS needs spend. The dash flags missing or zero input rather than a real zero result."],
  ["Is profit after ad spend my real profit?","No. It is revenue minus ad spend only, and the output says so. Product cost, shipping, payment fees, returns, discounts and tax still come out of it, so subtract those before deciding a campaign truly makes money."],
  ["Ad Metrics or Conversion Rate calculator?","Use Ad Metrics when you have the full funnel of impressions through revenue and want every ratio at once. Use the Conversion Rate calculator for a single rate question, such as visitors to sign-ups on one page."]],
 related:["conversion-rate","roi-calc","revenue-calc","percentage"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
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
 lead:"Make real, scannable EAN-13, UPC-A or Code 128 barcodes as SVG in your browser, with the check digit worked out for you on the numeric formats.",
 steps:["Pick a format: EAN-13, UPC-A or Code 128.","Type the value: 12 digits for EAN-13, 11 for UPC-A, any text for Code 128.","Press Run, then save the SVG markup as barcode.svg and print it at a sensible size."],
 tips:["Worked example: EAN-13 with the fictional digits 590123412345 returns an SVG plus 'Encoded value: 5901234123457', because the tool appends the computed check digit 7. UPC-A with 03600029145 likewise returns Encoded value: 036000291452, and Code 128 encodes text such as HELLO-42 unchanged.",
  "Choose EAN-13 for retail products outside North America, UPC-A for North American retail, and Code 128 for internal labels, asset tags and anything containing letters or hyphens.",
  "Print a test label and scan it with the actual scanner or phone app before printing a batch. Keep the white margin around the bars, since scanners need that quiet zone."],
 traps:["Symptom: the error 'EAN-13 needs exactly 12 digits (the 13th check digit is computed).' Cause: you typed the full 13 digits, or too few. Fix: drop the final check digit and let the tool recompute it.",
  "Symptom: the error 'UPC-A needs exactly 11 digits (the 12th check digit is computed).' Cause: the value is the wrong length for the chosen format. Fix: count the digits, or switch to Code 128 for free-form values.",
  "Symptom: the message 'The barcode library didn't load', asking you to reload. Cause: the JsBarcode script failed to load, usually a dropped connection. Fix: reload the page and run it again; your typed value is not sent anywhere.",
  "Symptom: a printed barcode will not scan. Cause: it was scaled too small, stretched unevenly, or cropped so the white margin vanished. Fix: print larger, keep the aspect ratio, and leave clear space on both sides of the bars.",
  "Limits: a valid barcode only encodes the number you give it. It does not register a product, assign a company prefix or guarantee a retailer accepts it, and there are no size, colour or label-sheet options here."],
 cheat:[{t:"Formats",c:["Format","You type","Tool adds"],r:[["EAN-13","12 digits","13th check digit"],["UPC-A","11 digits","12th check digit"],["Code 128","Any text","Nothing, encoded as typed"]]},
  {t:"Before printing a batch",c:["Check","Why"],r:[["Encoded value line","Confirms the check digit"],["Test scan","Catches size and contrast problems"],["White margin kept","Scanners need a quiet zone"],["Right format","Retailers reject wrong symbologies"]]}],
 faq:[["Why does it ask for 12 digits, not 13?","The thirteenth digit of an EAN-13 is a check digit calculated from the first twelve, so the tool computes and appends it. Typing all thirteen digits is rejected, which also protects you from a mistyped final digit."],
  ["EAN-13, UPC-A or Code 128, which should I pick?","EAN-13 suits retail products in most of the world and UPC-A suits North American retail, both numbers only. Code 128 accepts letters, hyphens and mixed codes, so it fits warehouse, asset and internal labels."],
  ["Is the barcode really scannable?","Yes, it is drawn by the JsBarcode library as a standard SVG with the value printed beneath the bars. Scannability still depends on print size, contrast and keeping the white margin, so test one label before a full run."],
  ["Does this register my product or give me a number?","No. It only encodes digits you supply, adding the check digit. Getting an official company prefix and product numbers is a separate registration with the barcode authority for your country, which retailers may require."],
  ["How do I use the output in a document?","Save the markup as barcode.svg, as the output suggests, then insert that file into your label, sheet or document. SVG scales cleanly, so enlarge it for print rather than stretching it sideways."]],
 related:["luhn-check","iban-check","packing-slip","uuid"]
};

TOOL_DOCS["leet"]={
 lead:"Convert text to simple leetspeak by swapping ten letters for look-alike digits, for gamer tags, CTF warm-ups and playful usernames.",
 steps:["Type or paste the words you want converted.","Press Run to swap the ten mapped letters for digits.","Copy the result wherever the tag or joke belongs."],
 tips:["Worked example: 'Hello Leet World!' returns 'H3110 1337 W0r1d!' because e becomes 3, l becomes 1, o becomes 0, t becomes 7 and s would become 5, while H, W, r and d stay untouched.",
  "Use it for display names and puzzles where readability should survive. Words built from unmapped letters, such as 'run' or 'wolf' apart from its o and l, change little, so pick source words rich in a, e, i, o, s and t.",
  "There are no intensity settings: the same ten letters always convert. For a subtler tag, convert only part of the phrase by running one word at a time and recombining the pieces yourself."],
 traps:["Symptom: 'elite' and other words cannot be decoded back reliably. Cause: i and l both become 1, so 'H3110' could hide several original spellings. Fix: treat the output as decoration, never as a reversible encoding.",
  "Symptom: capital letters vanish into digits while other capitals remain. Cause: matching ignores case, so A and a both become 4, but an unmapped capital such as H stays capital. Fix: expect mixed case in the result, not uniform styling.",
  "Symptom: accented letters such as é stay unchanged inside converted words, giving 'c4fé'. Cause: only the ten plain ASCII letters in the map are replaced. Fix: strip accents first if a uniform look matters.",
  "Symptom: digits already in the input blend with converted letters, so 'leet123' is ambiguous. Cause: existing digits pass through while new digits are added around them. Fix: avoid source text where real numbers must stay distinguishable.",
  "Limits: this is a fixed ten-letter substitution, not encryption and not a password strengthener. Attackers' dictionaries include leetspeak variants, so never rely on it to protect an account or hide sensitive text."],
 cheat:[{t:"Letter map",c:["Letter","Becomes","Letter","Becomes"],r:[["a","4","o","0"],["b","8","s","5"],["e","3","t","7"],["g","6","z","2"],["i","1","l","1"]]},
  {t:"Good source words",c:["Word","Result","Why"],r:[["leet","1337","Every letter maps"],["elite","31173","Dense in mapped letters"],["hello","h3110","Only h survives"],["run","run","No mapped letters"]]}],
 faq:[["Which letters actually change?","Ten letters convert: a to 4, b to 8, e to 3, g to 6, i and l both to 1, o to 0, s to 5, t to 7 and z to 2. Every other character, including digits and punctuation, passes through unchanged."],
  ["Is letter case preserved in the output?","Partly. Converted letters become digits, so their case disappears, while unmapped letters keep the case you typed. That is why 'Hello' becomes 'H3110' with a capital H but no trace of the original lower-case vowels."],
  ["Can leetspeak be converted back to text?","Not reliably. Because i and l share the digit 1, and real digits in the input look identical to converted letters, several originals fit any result. A human can guess from context, but no exact reversal exists."],
  ["Is this safe to use for passwords?","No. Leetspeak substitutions are among the first variations password crackers try, so swapping e for 3 adds almost no strength. Use a long random passphrase from a password manager instead, and keep leet for display names."],
  ["Leetspeak or Caesar cipher for a puzzle?","Choose leetspeak when solvers should read the text at a glance with a playful look. Choose the Caesar tool when the puzzle needs a shift key and an exact decode step, since its mapping reverses cleanly."]],
 related:["caesar","fancy-text","glitch-text","pig-latin"]
};

TOOL_DOCS["pig-latin"]={
 lead:"Convert English text to Pig Latin by moving each leading consonant cluster to the end with ay, or adding way to words that start with a vowel.",
 steps:["Type or paste the English sentence to convert.","Press Run to translate every word in place.","Copy the result with its punctuation and spacing intact."],
 tips:["Worked example: 'Hello string apple.' returns 'Ellohay ingstray appleway.' The single h moves in Hello, the whole str cluster moves in string, and apple simply gains way because it starts with a vowel.",
  "Capitalisation follows the word: 'Hello' becomes 'Ellohay' and 'HELLO' becomes 'ELLOHAY'. Use title case for names in a story and all caps only when the original shouting is part of the joke.",
  "There is no dialect setting, so agree the rules before a classroom game. This tool uses way for vowel starts and treats y as a consonant, which settles words like yellow and rhythm in one consistent way."],
 traps:["Symptom: \"don't\" becomes \"onday'tay\" with two conversions. Cause: the apostrophe splits the text into separate letter runs, don and t, each translated alone. Fix: remove apostrophes first if contractions should move as one word.",
  "Symptom: 'rhythm' becomes 'rhythmay' and 'my' becomes 'myay'. Cause: y counts as a consonant, so a word with no aeiou vowel moves its whole cluster and gains ay. Fix: expect this dialect choice rather than a vowel sound rule.",
  "Symptom: 'hELLO' comes out fully lower-case as 'ellohay'. Cause: only a capital first letter, or capitals in both first letters, trigger capital handling. Fix: normalise mixed-case words before converting if their styling matters.",
  "Symptom: hyphenated words convert in two parts, so 'well-known' becomes 'ellway-ownknay'. Cause: each run of letters is translated separately and the hyphen stays put. Fix: join the parts first if you want one Pig Latin word.",
  "Limits: conversion runs one way only, from English to Pig Latin, and only letters A to Z are touched. Numbers, accents and punctuation stay in place, and no attempt is made to handle names or other languages."],
 cheat:[{t:"Rules with examples",c:["Word","Result","Rule"],r:[["hello","ellohay","Move h, add ay"],["string","ingstray","Move str, add ay"],["apple","appleway","Vowel start, add way"],["Hello","Ellohay","Capital kept"],["HELLO","ELLOHAY","All caps kept"]]},
  {t:"Edge cases",c:["Input","Result","Note"],r:[["yellow","ellowyay","y is a consonant"],["rhythm","rhythmay","No aeiou vowel"],["don't","onday'tay","Apostrophe splits"],["abc123","abcway123","Digits stay put"]]}],
 faq:[["Which Pig Latin variant does this use?","Words starting with a vowel gain way, so apple becomes appleway, while consonant clusters move whole to the end with ay. The letter y is treated as a consonant everywhere, which fixes yellow as ellowyay and rhythm as rhythmay."],
  ["Can it decode Pig Latin back to English?","No, it converts in one direction only. Decoding is ambiguous anyway, because the moved cluster could have come from several originals. For a classroom answer key, keep the English source beside the converted text."],
  ["How are capitals and punctuation handled?","A capitalised word stays capitalised and an all-caps word stays all caps, while punctuation and spacing remain exactly where they were. Mixed case such as hELLO is not preserved and comes out in lower case."],
  ["Why did a contraction split into two words?","Only runs of letters A to Z are converted, so an apostrophe or hyphen ends one word and starts another. That is why don't becomes onday'tay. Remove the apostrophe first if the contraction should travel as one unit."],
  ["Pig Latin or Leetspeak for a fun code?","Pick Pig Latin when the message should stay speakable and playful for children or a party game. Pick Leetspeak when the result is a username or tag that needs digits and a screen-native look."]],
 related:["leet","caesar","fancy-text","shuffle-letters"]
};

TOOL_DOCS["text-repeater"]={
 lead:"Repeat a word, phrase or line a set number of times with the separator you choose, for test data, filler rows and quick fixtures.",
 steps:["Type the text that should be repeated.","Set Repeat count, which starts at 5, and Separator, which starts as a space.","Press Run and copy the joined result."],
 tips:["Worked example: input ' pack ' with Repeat count 3 and Separator ', ' returns 'pack, pack, pack'. The surrounding spaces are trimmed from the input, and the separator appears only between copies, never at the ends.",
  "Type \\n as the whole separator for one repeat per line, or \\t for tab-separated copies. Any other text, such as ', ' or ' | ', is used literally, which suits CSV rows and pipe-delimited fixtures.",
  "Choose the count by the fixture you need: a handful for eyeballing layout, hundreds for scroll testing, and up to 10,000 for load-shaped text. Large counts with long phrases make very large clipboard payloads, so scale thoughtfully."],
 traps:["Symptom: a blank separator still puts spaces between copies. Cause: an empty separator falls back to a single space, so copies cannot be joined with nothing. Fix: use a visible separator, or strip spaces afterwards with Find and Replace.",
  "Symptom: Repeat count 0, blank or negative returns the text once. Cause: the count is clamped to at least 1, and an unreadable value also falls back to 1. Fix: set an explicit count of 2 or more for repeats.",
  "Symptom: Repeat count 99999 stops at 10,000 copies. Cause: the count is capped at 10,000 whatever you type. Fix: run it again and concatenate batches if a fixture truly needs more than that.",
  "Symptom: separator '\\n ' with a trailing space prints literally instead of line breaks. Cause: only the exact two-character values \\n and \\t are translated. Fix: clear the field and type backslash-n with nothing before or after it.",
  "Limits: the input is trimmed once, then copied verbatim, so internal line breaks repeat inside every copy. There is no numbering, random variation or per-copy editing; use Line Numbers afterwards when each copy needs an index."],
 cheat:[{t:"Separator choices",c:["Type","Result"],r:[["Space (default)","Copies in one line"],["\\n","One copy per line"],["\\t","Tab between copies"],[", ","Comma-separated copies"],["Blank","Falls back to a space"]]},
  {t:"Count behaviour",c:["Repeat count","Copies made"],r:[["5 (default)","5"],["2.9","2, fraction dropped"],["0, blank or negative","1"],["Above 10000","Capped at 10000"]]}],
 faq:[["Why did I get spaces instead of no separator?","A blank separator field falls back to a single space, so copies are never joined directly together. If you need one continuous string, choose a separator you can remove afterwards, or delete the spaces with Find and Replace."],
  ["How do I get one repeat per line?","Set Separator to the two characters backslash and n, typed exactly as \\n with nothing else in the field. Each copy then lands on its own line. The same trick with \\t puts a tab between copies instead."],
  ["What are the count limits and defaults?","Repeat count starts at 5, accepts values from 1 to 10,000, and drops any fraction, so 2.9 makes two copies. Zero, negative or blank counts fall back to a single copy rather than producing empty output."],
  ["Are spaces around my input kept?","No. The input is trimmed once before repeating, so ' pack ' repeats as 'pack'. Line breaks and spaces inside the text are preserved in every copy, which lets a two-line block repeat as a block."],
  ["Text Repeater or Lorem Ipsum?","Use the repeater when the exact words matter, such as a label, row or message shown many times in a fixture. Use Lorem Ipsum when you want realistic-looking paragraphs to judge layout, line length and page flow."]],
 related:["lorem","line-numbers","vertical-text","dedupe-lines"],
 compare:[["Stackpile vs IT-Tools","vs-it-tools"]]
};

TOOL_DOCS["acronym"]={
 lead:"Make an acronym from the initials of a phrase, skipping common small words by default, and see exactly which words contributed each letter.",
 steps:["Type the phrase whose initials you want.","Leave Skip stopwords ticked, or untick it to keep every word.","Press Run to read the acronym and its source words."],
 tips:["Worked example: 'light amplification by stimulated emission of radiation' with Skip stopwords ticked returns 'LASER' followed by 'From: light amplification stimulated emission radiation', because by and of are skipped as stopwords.",
  "Keep the box ticked for the classic result, the way LASER and NASA dropped their small words. Untick it when the small words must appear, knowing the same phrase then returns the unwieldy 'LABSEOR'.",
  "Hyphens split words just like spaces, so 'state-of-the-art design' contributes state, art and design once stopwords are removed, giving 'SAD'. Check the From line whenever a letter surprises you; it lists every word actually used."],
 traps:["Symptom: a phrase of only stopwords, such as 'of the and', returns a blank acronym and 'From: '. Cause: every word is skipped, leaving nothing to take initials from. Fix: untick Skip stopwords for such phrases.",
  "Symptom: '3rd party logistics 2026 plan' gives '3PL2P' with digits inside. Cause: the first character of each word is used whatever it is, number included. Fix: spell numbers out or drop them before running.",
  "Symptom: '(hello) world!' starts the acronym with a bracket, giving '(W'. Cause: punctuation attached to a word counts as its first character. Fix: strip brackets and quotes from the phrase first.",
  "Symptom: a word like 'with' or 'from' keeps its letter despite feeling small. Cause: only ten stopwords are skipped: of, the, and, by, for, to, in, on, a and an. Fix: remove other filler words by hand.",
  "Limits: initials are always upper-cased and joined with no dots or spaces, and there is no pronounceability check or alternative suggestions. Judging whether the result is memorable, or already taken, remains your job."],
 cheat:[{t:"Examples",c:["Phrase","Acronym"],r:[["light amplification by stimulated emission of radiation","LASER"],["portable document format","PDF"],["as soon as possible","ASAP"],["bring your own device","BYOD"],["state-of-the-art design","SAD"]]},
  {t:"Stopword setting",c:["Setting","Effect"],r:[["Ticked (default)","of, the, and, by, for, to, in, on, a, an skipped"],["Unticked","Every word contributes"],["Hyphenated phrase","Parts counted separately"]]}],
 faq:[["Why are of and by missing from LASER?","Because Skip stopwords is ticked by default, and of and by are on its list of ten small words. The From line confirms which words were used. Untick the box and the same phrase produces LABSEOR instead."],
  ["Which words count as stopwords here?","Exactly ten: of, the, and, by, for, to, in, on, a and an, matched regardless of capitalisation. Other small words such as with, from or at are not skipped, so remove them manually if they should not contribute."],
  ["How are hyphenated words treated?","Hyphens split a phrase the same way spaces do, so each part can contribute an initial or be skipped as a stopword. State-of-the-art design therefore yields SAD from state, art and design once of and the drop out."],
  ["What if my phrase is empty or all stopwords?","An empty phrase stops with the error 'Enter a phrase.' A phrase made only of stopwords, with the box ticked, returns a blank acronym and an empty From line, so untick the box to use those words."],
  ["Acronym generator or NATO alphabet?","Use this generator to coin a short name from a phrase and check which words fed it. Use the NATO tool to spell an existing code letter by letter over the phone, which is a different job entirely."]],
 related:["nato","pangram-check","text-analyzer","batch-slug"],
 compare:[["Stackpile vs IT-Tools","vs-it-tools"]]
};

TOOL_DOCS["pangram-check"]={
 lead:"Check whether text is a pangram using every letter A to Z, and whether it is an isogram with no repeated letter, with both letter lists shown.",
 steps:["Type or paste the sentence you are testing.","Press Run to get the pangram and isogram verdicts.","Use the missing or repeated list to revise the sentence."],
 tips:["Worked example: 'The quick brown fox jumps over the lazy dog' returns 'Pangram: YES' with all 26 letters, 'Isogram: NO' listing repeats such as o×4 and e×3, and 'Letters used: 26 of 26 · total letters: 35'.",
  "Draft against the missing list: paste your sentence, note which letters are absent, then work those letters into new words. Short pangrams are the goal for font specimens, so watch total letters fall as you revise.",
  "For an isogram, start from a word like lumberjack, which passes with 10 distinct letters, then extend carefully. One repeated letter anywhere flips the verdict, and the repeated list names each offender with its count."],
 traps:["Symptom: 'café' counts only 3 letters and reports e as missing. Cause: only plain a to z letters are counted, so accented letters are ignored entirely. Fix: write accents as plain letters when testing such words.",
  "Symptom: input '123 !' stops with 'Enter some text with letters.' Cause: digits and punctuation are stripped first, leaving nothing to count. Fix: include at least one letter A to Z in the text.",
  "Symptom: a perfect pangram still fails the isogram check. Cause: the two tests pull opposite ways, since covering 26 letters usually repeats common ones. Fix: aim for a 26-letter sentence like the quiz example to pass both.",
  "Symptom: capital and lower-case versions of a letter count together. Cause: text is lower-cased before counting, so 'Aa' is a repeat. Fix: treat case as decoration here, not as distinct letters for either verdict.",
  "Limits: only the 26 English letters are considered, with no dictionary check that words are real. A string of random letters can pass both tests while meaning nothing, so readability remains a human judgement."],
 cheat:[{t:"Definitions",c:["Term","Meaning","Example"],r:[["Pangram","All 26 letters at least once","The quick brown fox jumps over the lazy dog"],["Isogram","No letter repeated","lumberjack"],["Both","26 letters, each once","Cwm fjord bank glyphs vext quiz"]]},
  {t:"Reading the output",c:["Line","Tells you"],r:[["Pangram","YES, or NO with missing letters"],["Isogram","YES, or NO with repeat counts"],["Letters used","Distinct of 26, plus total letters"]]}],
 faq:[["What does the Letters used line show?","It reports how many distinct letters appear out of 26, followed by the total letter count after spaces, digits and punctuation are stripped. The fox sentence reads 26 of 26 with 35 total letters, so nine letters are repeats."],
  ["Can a text be both a pangram and an isogram?","Yes, but only with exactly 26 letters, each used once. The sentence 'Cwm fjord bank glyphs vext quiz' passes both checks. Any longer pangram must repeat a letter and therefore fails the isogram test automatically."],
  ["Are accented letters counted toward the alphabet?","No. Only the plain letters a to z are counted, so the é in café is ignored and e is reported missing. Rewrite accented letters in plain form before testing if they are meant to cover a letter."],
  ["Why did my numbers-only input error?","Digits, spaces and punctuation are removed before counting, so '123 !' leaves no letters at all and the tool stops with 'Enter some text with letters.' Add at least one letter and the verdicts will appear."],
  ["Pangram checker or Palindrome checker?","Use this checker when letter coverage or repetition is the puzzle, as in font specimens and word games. Use the Palindrome checker when the question is whether text reads the same forwards and backwards."]],
 related:["palindrome","scrabble","word-frequency","text-analyzer"]
};

TOOL_DOCS["scrabble"]={
 lead:"Score a word using English Scrabble letter values, tile by tile, with no premium squares, board bonuses or dictionary check involved.",
 steps:["Type a single word using letters only.","Press Run to total its tile values.","Read the per-letter breakdown under the score."],
 tips:["Worked example: 'quiz' returns 'QUIZ scores 22' with the breakdown 'Q 10 · U 1 · I 1 · Z 10'. Two ten-point tiles do almost all the work, which is why short Q and Z words punch above their length.",
  "Compare candidate words by running each one and noting the totals. Then add board effects by hand: double or triple letter and word squares, plus the 50-point bonus for using all seven rack tiles.",
  "Case and surrounding spaces do not matter, so '  Quiz  ' scores the same 22. Use that freedom when pasting a word from a chat, but remember a second word will be rejected rather than scored separately."],
 traps:["Symptom: 'hello world' stops with 'Enter one word, letters only.' Cause: the space fails the letters-only check, since one word at a time is accepted. Fix: score each word separately and add the totals yourself.",
  "Symptom: 'café' is rejected with the same error. Cause: only plain a to z letters pass, so accented letters count as invalid characters. Fix: type the plain-letter spelling used on the tile rack.",
  "Symptom: a nonsense string like 'zzqqx' scores a confident 48. Cause: there is no dictionary lookup, only tile arithmetic. Fix: confirm the word is legal in your game's word list before celebrating the score.",
  "Symptom: the total ignores the double-word square you played on. Cause: premium squares and the 50-point bingo bonus are deliberately excluded. Fix: apply board multipliers to the tile total by hand, in board order.",
  "Limits: values are English Scrabble values, and blank tiles cannot be entered at all. Words With Friends uses slightly different values for some letters, so cross-check close arguments against that game's own table."],
 cheat:[{t:"Letter values",c:["Points","Letters"],r:[["1","A E I L N O R S T U"],["2","D G"],["3","B C M P"],["4","F H V W Y"],["5","K"],["8","J X"],["10","Q Z"]]},
  {t:"Add these by hand",c:["Board effect","How"],r:[["Double/triple letter","Multiply that tile first"],["Double/triple word","Multiply the word total"],["All seven tiles used","Add 50 after multipliers"],["Blank tile","Counts as 0 points"]]}],
 faq:[["Does the word need to be a real word?","No. Any string of letters A to Z is scored, real or invented, because there is no dictionary check. Legality in Scrabble or Words With Friends is a separate question that this tile arithmetic cannot answer for you."],
  ["Are premium squares and bonuses included?","No. The result is the plain sum of tile values, as quiz shows with 22 from its four letters. Apply double and triple squares yourself, then add the 50-point bonus if all seven rack tiles were played."],
  ["Why was my two-word entry rejected?","Only one word of letters is accepted, so a space, digit or accent triggers 'Enter one word, letters only.' Score each word on its own run and add the totals, applying any board multipliers as you go."],
  ["How are blank tiles handled?","They are not handled at all: there is no character you can type for a blank, and it would score zero anyway. Score the visible letters here and remember the blank contributed nothing to the total."],
  ["Scrabble scorer or Pangram checker?","Use the scorer when tile points decide between candidate plays. Use the Pangram and Isogram checker when the puzzle is letter coverage or repetition, since it reports missing and repeated letters instead of points."]],
 related:["pangram-check","palindrome","word-frequency","nato"]
};

TOOL_DOCS["citation-gen"]={
 lead:"Format a simplified book reference in APA 7, MLA 9 or Chicago 17 style from author, year, title and publisher fields, ready to paste and polish.",
 steps:["Choose a Style: APA 7, MLA 9 or Chicago 17.","Fill surname, first name, year, title and publisher or source.","Press Run, copy the entry, and italicise the title in your document."],
 tips:["Worked example: surname Menon, first name Tara, year 2024, title Packing Data Well, publisher Northwind Press gives APA 'Menon, T. (2024). Packing Data Well. Northwind Press.' MLA moves the year to the end, and Chicago puts it after the author.",
  "Pick the style your institution actually requires before filling fields, because the same five values are rearranged three ways. The fields start prefilled with a sample book, so overwrite every one of them with your source.",
  "Only surname and title are required, but fill year and publisher anyway. Blank optional fields are not omitted gracefully; they leave gaps and stray punctuation that you would have to repair by hand afterwards."],
 traps:["Symptom: blank first name, year and publisher in APA gives 'Menon,  (). Packing Data Well. .' Cause: empty fields are printed as empty slots inside fixed punctuation. Fix: fill every field, or delete the leftover punctuation manually.",
  "Symptom: a title ending with a full stop produces doubled stops, as in 'Data: A Guide.. P..' Cause: the template adds its own full stop after title and publisher. Fix: strip trailing punctuation from fields before running.",
  "Symptom: two authors typed as 'Menon and Shah' come out as one surname with one initial. Cause: only a single author is supported, and APA keeps just the first initial. Fix: format multi-author entries by hand from this skeleton.",
  "Symptom: the book title is not italic and its capitalisation is unchanged. Cause: output is plain text with fields copied exactly as typed. Fix: apply italics and sentence or title case in your document editor.",
  "Limits: these are simplified patterns for a single-author book, with no edition, editor, DOI, URL or article handling. Always check the result against your institution's current guide before submitting graded work."],
 cheat:[{t:"Patterns produced",c:["Style","Pattern"],r:[["APA 7","Surname, F. (Year). Title. Publisher."],["MLA 9","Surname, First. Title. Publisher, Year."],["Chicago 17","Surname, First. Year. Title. Publisher."]]},
  {t:"Field guidance",c:["Field","Note"],r:[["Surname and title","Required, error if blank"],["First name","APA reduces to an initial"],["Year and publisher","Fill to avoid stray punctuation"],["Title","Italicise after pasting"]]}],
 faq:[["Why is the title not italicised in the output?","The result is plain text, which carries no formatting, so italics cannot travel with it. Paste the entry into your document and italicise the book title there, following whichever of the three styles you selected."],
  ["Which fields are required and which are optional?","Surname and title are required; leaving either blank stops with 'Surname and title are required.' First name, year and publisher are technically optional, but blanks leave visible gaps and doubled punctuation, so fill them whenever known."],
  ["Can it cite articles, websites or many authors?","Not properly. The patterns cover a single-author book only, with no journal, volume, pages, DOI or URL slots, and extra authors collapse into one name. Use the output as a skeleton and finish such entries by hand."],
  ["How do the three styles differ here?","APA puts an initial and the year in brackets after the surname, MLA puts the full first name and moves the year to the end, and Chicago places the year right after the author. Title and publisher order stays similar."],
  ["Citation generator or Readability checker?","Use the citation generator when a reference list entry must follow APA, MLA or Chicago patterns. Use the Readability checker for the body text itself, when sentence length and grade level are the concern."]],
 related:["text-analyzer","readability","md-links","text-counters"]
};

TOOL_DOCS["email-signature"]={
 lead:"Create a table-based HTML email signature and a plain-text version from your name, title, company, email, phone and website.",
 steps:["Fill in Name, Title, Company, Email, Phone and Website.","Press Run to generate both versions.","Paste the HTML into your mail client's signature source editor, or use the plain-text block."],
 tips:["Worked example: Mira Shah, Operations Lead at Northwind Studio, mira@example.org, +91 98111 22222 and mira.example.org returns an HTML table with her name in bold 16px Arial, a grey title line, mailto and website links, then the same four lines as plain text.",
  "Enter the website without https://, because the link is built by adding that prefix for you. Leave fields you do not want shown truly empty, and check the plain-text version for stray separators before using it.",
  "Send yourself a test email before rolling the signature out. Mail clients clip, recolour and rewrap signatures in their own ways, and a test in your own inbox catches the worst of it."],
 traps:["Symptom: the error 'Enter at least a name.' Cause: Name is the one required field, and it was blank. Fix: fill in the name exactly as it should appear, since every other field may be left empty.",
  "Symptom: the website link points to https://https://mira.example.org. Cause: the prefix is always added, so a full URL gets it twice. Fix: enter the bare domain, such as mira.example.org, and let the tool build the link.",
  "Symptom: empty fields leave a dangling separator, like a line reading just '·'. Cause: the email and phone line always prints its middle dot, even when both are blank. Fix: fill both fields, or delete that row from the copied HTML.",
  "Symptom: the signature looks plain beside designed ones. Cause: it is a single Arial table with inline styles and no logo, photo, social icons or address. Fix: accept the reliability, or build a designed version in a dedicated editor.",
  "Limits: only ampersands and opening brackets are escaped, quotes inside an email address can break the mailto link, and some clients forbid raw HTML signatures entirely. The plain-text block is the fallback for those."],
 cheat:[{t:"Output parts",c:["Part","Use"],r:[["HTML table","Paste into a signature source editor"],["Plain text","Clients without HTML signatures"],["mailto link","Built from the Email field"],["Website link","https:// added to your entry"],["Title line","Title and company joined by a dot"]]},
  {t:"Field rules",c:["Field","Rule"],r:[["Name","Required, bold 16px"],["Title, Company","Grey 13px, dot between if both"],["Email, Phone","One line, dot always printed"],["Website","Bare domain, no prefix"]]}],
 faq:[["Why is the signature built as a table?","Email clients render tables far more consistently than modern CSS layouts, so a simple table with inline styles survives Gmail, Outlook and Apple Mail alike. The trade-off is a plain look with no logo or imagery."],
  ["Why does my website link have https twice?","The tool always prefixes the Website field with https:// when building the link. Entering a full address therefore doubles the prefix, so type only the bare domain and the finished link will be correct."],
  ["Which fields can I leave blank?","Everything except Name, though blank email and phone still leave a line containing just the separator dot. Fill both contact fields for a clean result, or trim the empty row out of the copied HTML."],
  ["How do I install it in Gmail or Outlook?","Copy the HTML block into the signature editor's source or HTML view where your client offers one, then send yourself a test message. Where raw HTML is not allowed, paste the plain-text version instead and accept the simpler look."],
  ["Can I add a logo or social links?","Not in this generator, which produces text, a mailto link and a website link only. That restraint keeps the signature light and unblocked, but a branded design with images needs a dedicated signature builder."]],
 related:["cover-letter","resume-builder","html-gen","text-to-html"]
};

TOOL_DOCS["tip-calc"]={
 lead:"Calculate a tip, the total and the share per person for a bill, with a rounded-up per-person figure for easy settling.",
 steps:["Enter the Bill amount in rupees.","Set Tip (%) and how many people are splitting.","Press Run and read the tip, total and per-person lines."],
 tips:["Worked example: a bill of ₹1,640, tip 10% and 3 people returns Tip (10%): ₹164, Total: ₹1,804, Per person (3): ₹601.33 split as tip ₹54.67 plus bill ₹546.67, and Rounded per person: ₹602.",
  "Enter the pre-tax or pre-service-charge amount as the Bill when local custom tips on that figure. There is no separate field for it, so the number you type is exactly what the percentage applies to.",
  "Use the rounded per-person line when collecting cash, and the exact line when splitting by UPI or card. Rounding up leaves a small extra for the server rather than a shortfall."],
 traps:["Symptom: the error 'Enter the bill amount.' Cause: the bill is zero, blank or negative. Fix: enter the amount to tip on; tip percentage and people may be zero-ish, but the bill may not.",
  "Symptom: splitting between 0 people still shows Per person (1). Cause: people are raised to a minimum of one instead of erroring. Fix: enter the real headcount, because a forgotten field quietly makes one person pay everything.",
  "Symptom: the tip looks too large on a taxed bill. Cause: the percentage applies to whatever amount was entered, tax and service charge included. Fix: type the pre-tax subtotal when that is the customary base in your city.",
  "Symptom: collecting the rounded figure overshoots the total. Cause: each share is rounded up to the next rupee, so three people pay ₹1,806 against a ₹1,804 total. Fix: treat the extra as part of the tip.",
  "Limits: shares are always equal, with no per-person items, discounts or currency choice, and amounts are shown in rupees. Tipping customs vary widely, so the percentage is your judgement, not a recommendation."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Tip","Bill x Tip% / 100"],["Total","Bill + Tip"],["Per person","Total / People"],["Rounded per person","Per person rounded up"]]},
  {t:"Field behaviour",c:["Field","Edge case"],r:[["Bill amount","Zero or blank is an error"],["Tip (%)","Blank counts as 0%"],["People","Below 1 becomes 1"],["Decimals","Tip % accepts halves like 12.5"]]}],
 faq:[["What is the minimum number of people?","One. Entering 0, a negative number or leaving the field blank is silently raised to a single payer, so the per-person line equals the whole total. Check that line whenever a split looks unexpectedly expensive."],
  ["Is the tip worked out before or after tax?","On exactly the amount you enter, because there is no separate pre-tax field. Type the subtotal before tax and service charge if that is the local custom, or the final bill amount if you tip on everything."],
  ["Why does the rounded figure collect too much?","Each share is rounded up to the next whole rupee, so the group together pays a little more than the total, never less. In the worked example three rounded shares collect ₹1,806 against a ₹1,804 bill."],
  ["Can it split uneven orders?","No. Every person pays the same share of bill and tip, which suits shared dishes but not one expensive order among salads. For uneven splits, run it per person on their own subtotal, or settle the difference separately."],
  ["What if the bill already includes a service charge?","Then a further tip is your choice, not an obligation the tool can judge. Enter 0% to use it purely as a splitter, which still gives the total, exact share and rounded share for the group."]],
 related:["percentage","vat-calc","pos-bill","commission-calc"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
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
 lead:"See the monthly payment, total interest and a year-by-year balance table for an amortising loan, so you can judge a loan by its whole cost.",
 steps:["Enter principal, annual interest rate in percent, and term in years.","Press Run to build the schedule.","Read the monthly payment and total interest, then scan the yearly rows."],
 tips:["Worked example: principal 500000 at 9% over 5 years returns Monthly payment: ₹10,379.18, Payments: 60, Total paid: ₹6,22,750.66 and Total interest: ₹1,22,750.66, which is 24.6% of principal. Year 1 interest is ₹41,635.12 with balance ₹4,17,084.99; by Year 5 interest falls to ₹5,865.14 and the balance reaches ₹0.",
  "Compare loans by total interest first and monthly payment second. A longer term lowers the payment while quietly raising the total, and the yearly table shows how slowly the balance falls early on.",
  "Use a half year such as 2.5 when a loan runs 30 months. The term is converted to whole monthly payments, so 2.5 years becomes 30 payments."],
 traps:["Symptom: the error 'Enter a principal and a term.' Cause: principal or years is zero, blank or non-numeric. Fix: enter both as plain numbers; the rate may be zero, but the amount and term may not.",
  "Symptom: a 0% rate still produces a schedule. Cause: with no interest the payment is simply principal divided by payments, such as ₹1,000 a month on 12000 over 1 year. Fix: none needed; use it to model an interest-free loan.",
  "Symptom: the balance falls slowly in Year 1 despite large payments. Cause: early payments are mostly interest, since interest is charged on the full outstanding balance. Fix: compare the interest and principal columns year by year to see the crossover.",
  "Symptom: your bank quote differs by a few rupees. Cause: lenders round each instalment, charge fees and insurance, and may use daily interest or a floating rate. Fix: treat this as a close estimate and ask the lender for its own schedule.",
  "Limits: the rate is fixed for the whole term, payments are monthly and on time, and there are no part-payments, holidays or charges. This is an estimate for comparison, not a lender offer or financial advice."],
 cheat:[{t:"How it is calculated",c:["Item","Rule"],r:[["Monthly rate","Annual rate divided by 100, divided by 12"],["Payments","Years times 12, rounded"],["Monthly payment","Standard amortising loan formula"],["Year rows","Interest, principal and balance per 12 payments"]]},
  {t:"Comparing two loans",c:["Look at","Tells you"],r:[["Monthly payment","Whether the month is affordable"],["Total interest","The true price of borrowing"],["Year 1 balance","How fast equity builds"],["Term in years","Longer means cheaper months, costlier loan"]]}],
 faq:[["Why is early interest so high?","Interest each month is charged on the balance still owed, which is largest at the start. In the worked example Year 1 interest is ₹41,635.12 of ₹1,24,550 paid, while Year 5 interest is only ₹5,865.14 as the balance shrinks."],
  ["Monthly payment or total interest, which matters more?","Both, in that order of checking. The payment must fit your month, but total interest is the real price of the loan: ₹1,22,750.66 on 500000 at 9% over 5 years. Stretching the term cuts the first and raises the second."],
  ["Does it handle part-payments or extra payments?","No. It assumes the same payment every month for the full term at a fixed rate. Use Loan Payoff with Extra Payments to see how paying more each month shortens the loan and cuts interest."],
  ["Why does my bank figure differ slightly?","Banks round instalments, add processing fees or insurance, and may calculate interest daily or change a floating rate mid-term. Small differences are normal; a large gap means a charge or rate assumption worth asking about."],
  ["Amortization schedule or EMI calculator?","Use this tool when you want the year-by-year story of interest, principal and balance. Use the EMI calculator for a quick monthly instalment from amount, rate and tenure in months, without the yearly breakdown."]],
 related:["emi","mortgage-calc","loan-payoff","compound-interest"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["batch-slug"]={
 lead:"Turn many titles into clean URL slugs at once, one per line, lower-cased and hyphenated, ready for a blog import or sitemap draft.",
 steps:["Paste one title per line, in the order you need them.","Press Run to slugify every line.","Copy the slugs and check for duplicates before publishing."],
 tips:["Worked example: three lines 'Packing List Guide', '10 dbt Tips & Tricks!' and 'Café Menu' return 'packing-list-guide', '10-dbt-tips-tricks' and 'cafe-menu'. Accents are stripped to plain letters and punctuation collapses into single hyphens.",
  "Use the batch form when migrating posts or planning a series, since line order is preserved for the lines that produce slugs. For a single headline you are still wording, the single Slug tool gives faster feedback.",
  "Keep titles short and descriptive before converting, because every word survives into the slug. Numbers are kept, so '2026 Report 2.0' becomes '2026-report-2-0', which may or may not suit your URL scheme."],
 traps:["Symptom: blank lines and a line of '!!!' vanish, shifting alignment with your input. Cause: lines that produce an empty slug are omitted from the output. Fix: remove blank titles first, or match slugs back by content, not row number.",
  "Symptom: Russian or Chinese titles disappear completely. Cause: non-Latin letters are dropped rather than transliterated, leaving an empty slug that is then omitted. Fix: write an English or transliterated title for such posts by hand.",
  "Symptom: 'Straße Æsop Œuvre' becomes 'stra-e-sop-uvre' with odd splits. Cause: ß, æ and œ do not decompose into plain letters, so they act as separators. Fix: spell those words with ss, ae and oe before converting.",
  "Symptom: 'Hello World' and 'Hello, World!' both return 'hello-world'. Cause: duplicates are not detected or numbered. Fix: scan the output for repeats and add a distinguishing word to one title before publishing.",
  "Limits: underscores and dots become hyphens too, so 'a_b.c--d  e' returns 'a-b-c-d-e'. There is no length cap, stopword removal or uniqueness check, and leading or trailing hyphens are trimmed from each slug."],
 cheat:[{t:"Rules with examples",c:["Title","Slug"],r:[["Packing List Guide","packing-list-guide"],["10 dbt Tips & Tricks!","10-dbt-tips-tricks"],["Café Menu","cafe-menu"],["2026 Report 2.0","2026-report-2-0"],["a_b.c--d  e","a-b-c-d-e"]]},
  {t:"Before publishing",c:["Check","Why"],r:[["Duplicate slugs","Two posts, one URL"],["Missing lines","Empty slugs were omitted"],["Very long slugs","Every word is kept"],["Non-Latin titles","Dropped, needs manual slug"]]}],
 faq:[["Is this the same as the single Slug tool?","It applies the same lower-case, hyphen-joining rules, but to many lines at once instead of one title. Choose the batch form for imports and series planning, and the single tool while wording one headline."],
  ["Why did some lines disappear from the output?","Lines that slugify to nothing, such as blank lines, pure punctuation or titles in non-Latin scripts, are omitted rather than printed empty. That shifts row alignment, so clean the input list before converting when order matters."],
  ["How are accents and special letters handled?","Accented Latin letters lose their marks, so Café becomes cafe. Letters that do not decompose, such as ß, æ and œ, act as separators instead, splitting the word. Spell those out as ss, ae and oe first."],
  ["Are duplicate slugs flagged or numbered?","No. Identical titles, or titles differing only in punctuation, produce identical slugs with no warning. Scan the output yourself and adjust a title before two posts compete for the same URL."],
  ["Batch Slug or Case Converter?","Use Batch Slug when the destination is a URL and hyphens with plain letters are required. Use Case Converter for code identifiers and headings, where camel, snake and title case are among the options."]],
 related:["slug","case","find-replace","dedupe-lines"],
 compare:[["Stackpile vs IT-Tools","vs-it-tools"]]
};

TOOL_DOCS["text-truncator"]={
 lead:"Preview your text cut to common limits in one run: 160 characters for meta descriptions, 280 for social posts, 100 characters and 25 words.",
 steps:["Paste the full text you need to shorten.","Press Run to see all four cuts plus the full length.","Copy the version that fits your field and read it once."],
 tips:["Worked example: a 203-character, 36-word packing paragraph keeps its full text in the 280 section, while the 160 section ends '...belongs or which…' at 157 characters and the 100 section ends '...on the team…' at 96 characters.",
  "Use the 160 version as a first draft of a meta description, then rewrite it as a deliberate summary. A mechanical cut keeps the opening words, which may not carry the page's main point or call to action.",
  "All four sections print every time, even when the text already fits. Short input such as 'Short note.' appears unchanged four times with the footer 'Full length: 11 chars · 2 words', confirming no cut was needed."],
 traps:["Symptom: line breaks and double spaces disappear from every version. Cause: whitespace is collapsed to single spaces before measuring. Fix: expect a single flowing line, and restore paragraph breaks yourself if the destination needs them.",
  "Symptom: cuts land below the limit, such as 157 of 160 characters. Cause: the cut backs up to the last word boundary and adds an ellipsis. Fix: treat the limit as a ceiling, and add words by hand if space remains.",
  "Symptom: one very long word is sliced mid-word with an ellipsis. Cause: when no space appears after the 20th character, the cut falls back to a hard slice. Fix: break long tokens such as URLs before truncating prose around them.",
  "Symptom: empty input reports 'Full length: 0 chars · 1 words'. Cause: splitting empty text still yields one empty word in the count. Fix: read that footer as no content, despite the word count of one.",
  "Limits: limits are fixed at 160, 280 and 100 characters plus 25 words, with no custom length and no keyword awareness. The 25-word cut appends its ellipsis directly to the last word, with no space before it."],
 cheat:[{t:"Sections printed",c:["Section","Limit"],r:[["Meta description","160 characters"],["Social post","280 characters"],["Short","100 characters"],["Words","25 words"],["Footer","Full chars and words"]]},
  {t:"Cut behaviour",c:["Situation","Result"],r:[["Text already fits","Printed unchanged"],["Cut needed","Backs up to a word boundary"],["No early space","Hard slice plus ellipsis"],["Extra whitespace","Collapsed before measuring"]]}],
 faq:[["Does it show the original length as well?","Yes. The footer reports the full length in characters and words after whitespace is collapsed, such as 203 chars and 36 words for the worked paragraph. Compare that with each section to see how much was removed."],
  ["Why is the cut shorter than the stated limit?","The cut backs up to the last whole word that fits and then adds an ellipsis, so a 160-character section may end at 157 characters. That keeps words intact at the cost of a few unused characters."],
  ["What happens to line breaks and extra spaces?","They are collapsed to single spaces before any measuring happens, so every section is one flowing line. That suits meta descriptions and social posts, but paragraph structure must be restored by hand for other uses."],
  ["Can I set my own character limit?","No. The four limits are fixed at 160, 280 and 100 characters plus 25 words, printed together on every run. For a different limit, take the nearest section and trim or extend it manually."],
  ["Truncator or Summarizer for shortening text?","Use the truncator when a hard field limit decides the length and the opening words can stand. Use the Summarizer when meaning must survive a big reduction, since it selects sentences from the whole text instead."]],
 related:["text-counters","summarizer","readability","text-cleaner"]
};

TOOL_DOCS["md-table-template"]={
 lead:"Generate a blank Markdown table skeleton, header row, separator and empty rows, from a size typed as columns by rows such as 3x4.",
 steps:["Type the size as columns x rows, for example 3x2.","Press Run to build the table skeleton.","Paste it into your Markdown file and replace the headings."],
 tips:["Worked example: input '3x2' returns four lines: '| Column 1 | Column 2 | Column 3 |', the separator '| --- | --- | --- |', then two empty rows '|   |   |   |' ready to fill.",
  "The first number is columns and the second is body rows, so 2x10 suits a long two-column list while 10x2 suits a wide comparison. Headings arrive as Column 1, Column 2 and so on, ready to rename.",
  "Separators are flexible: 3x4, 3,4 and 3×4 all work, and spaces around the separator are fine. Extra words around the size are ignored too, since the first number pair in the text is used."],
 traps:["Symptom: input 'three' stops with 'Use the form 3x4 (columns x rows).' Cause: no number pair was found in the text. Fix: type digits with an x, comma or multiplication sign between them.",
  "Symptom: 13x2 or 2x51 stops with 'Keep it sane:' followed by the allowed ranges. Cause: columns are limited to 1 to 12 and rows to 1 to 50. Fix: split a bigger table into sections that fit.",
  "Symptom: '3.5x2' quietly builds a 5-column table. Cause: the pattern finds the first number pair, which is 5x2 after the decimal point. Fix: type whole numbers only, with no decimal sizes.",
  "Symptom: '-3x2' builds a normal 3-column table instead of erroring. Cause: the minus sign is ignored and 3x2 is matched. Fix: do not rely on signs or surrounding text being validated; check the heading count.",
  "Limits: cells are single spaces with no alignment colons, column widths or prefilled content, and headings are always Column 1 onwards. Renderers do not need padded alignment, so fill values and rename headings after pasting."],
 cheat:[{t:"Size examples",c:["Input","Result"],r:[["3x2","3 columns, 2 empty rows"],["2,1","2 columns, 1 empty row"],["2×2","Multiplication sign works"],["12x50","Largest allowed table"],["3.5x2","Builds 5 columns, beware"]]},
  {t:"After pasting",c:["Step","Detail"],r:[["Rename headings","Replace Column 1 and friends"],["Fill cells","One value between pipes"],["Alignment","Add colons if wanted"],["Wide tables","Check mobile rendering"]]}],
 faq:[["Which number is columns and which is rows?","The first number is columns and the second is body rows, so 3x2 gives three columns with two empty rows under the header. The header and separator lines are extra, making four lines in total for that size."],
  ["What sizes are allowed?","Columns run from 1 to 12 and rows from 1 to 50. Outside that range the tool stops with a 'Keep it sane' message naming the limits. Split larger tables into sections, or build them in a spreadsheet instead."],
  ["Does it align columns or set widths?","No. Every cell is a single space and the separator uses plain dashes with no alignment colons. Markdown renderers handle layout themselves, so add colons manually only if a column needs left, centre or right alignment."],
  ["Why did 3.5x2 give five columns?","The size is found by scanning for the first pair of whole numbers, and in 3.5x2 that pair is 5x2, since the dot breaks the first number. Type plain whole numbers to get the table you intended."],
  ["Table template or Markdown Editor?","Use the template when you need a correctly piped skeleton of a known size to paste into an existing document. Use the Markdown Editor when writing and previewing a whole document, tables included, side by side."]],
 related:["md-formatter","md-html","md-toc","markdown-editor"]
};

TOOL_DOCS["mortgage-calc"]={
 lead:"Estimate a home loan from price, down payment percent, annual rate and years: loan amount, monthly payment, total paid and total interest.",
 steps:["Type four numbers separated by commas: home price, down payment %, annual rate %, years.","Press Run to estimate the loan.","Read the loan amount, monthly payment and total interest together."],
 tips:["Worked example: '5000000, 20, 8.5, 20' returns Home price: ₹50,00,000, Down payment: ₹10,00,000 (20%), Loan amount: ₹40,00,000, Monthly payment: ₹34,713, Total paid: ₹93,31,103 and Total interest: ₹43,31,103, followed by a note that this is principal and interest only.",
  "Try the same home at two down payments. Moving from 10% to 20% shrinks the loan itself, which cuts both the monthly payment and the interest charged over the full term.",
  "Numbers may also be separated by line breaks, one per line, which suits copying from a note. Keep the order fixed: price, down payment percent, rate, years."],
 traps:["Symptom: the error 'Enter: home price, down payment %, annual rate %, years', with an example. Cause: fewer than four numbers were found. Fix: supply all four values in that order, separated by commas.",
  "Symptom: typing the price with Indian comma grouping, such as 50,00,000, gives a home price of ₹0 or nonsense. Cause: commas are the separators, so each group becomes its own number and the fields shift. Fix: type 5000000 with no grouping commas.",
  "Symptom: the monthly payment looks lower than a lender quote. Cause: property tax, insurance, maintenance and society charges are excluded, as the output note states. Fix: add those monthly costs before judging affordability.",
  "Symptom: a 0% rate still returns a payment. Cause: with no interest the loan is simply divided by the months, such as ₹30,000 a month on a 3600000 loan over 10 years. Fix: none; it is a useful interest-free comparison.",
  "Limits: the rate is fixed for the whole term, there are no fees, part-payments or rate resets, and amounts are rounded to whole rupees. Treat the result as a planning estimate, not a lender sanction or financial advice."],
 cheat:[{t:"Input order",c:["Position","Meaning","Example"],r:[["1","Home price","5000000"],["2","Down payment %","20"],["3","Annual rate %","8.5"],["4","Years","20"]]},
  {t:"Output lines",c:["Line","Meaning"],r:[["Loan amount","Price minus down payment"],["Monthly payment","Principal and interest only"],["Total paid","Down payment plus all payments"],["Total interest","Payments minus loan amount"]]}],
 faq:[["What does the monthly payment include?","Principal and interest only, as the note under the result states. Property tax, home insurance, maintenance and society charges are not included, so add them yourself for the true monthly cost of owning the home."],
  ["Why did comma grouping break my price?","Commas separate the four inputs, so 50,00,000 is read as three numbers and every field shifts. Type the price as plain digits, 5000000, and keep commas only between price, down payment percent, rate and years."],
  ["How much difference does a bigger down payment make?","It reduces the loan itself, so both the monthly payment and total interest fall. On a 5000000 home at 8.5% over 20 years, 20% down leaves a 4000000 loan and ₹43,31,103 of interest; try 10% to compare."],
  ["Is total paid the full cost of the home?","It is the down payment plus every monthly payment, so it covers price and loan interest. Registration, stamp duty, fees, tax, insurance and maintenance over the years sit outside it and can add a substantial amount."],
  ["Mortgage calculator or amortization schedule?","Use this tool to start from a home price and down payment. Use the Amortization Schedule when you already know the loan amount and want year-by-year interest, principal and balance rows for any loan."]],
 related:["emi","amortization","loan-payoff","compound-interest"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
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
 lead:"Build a text purchase order from buyer, vendor and item lines, with a date-based PO number, line amounts and an order total.",
 steps:["Type the buyer on line 1 and the vendor on line 2.","Add one item per line as Description | Qty | Rate.","Press Run, then copy the order and add your own terms."],
 tips:["Worked example: buyer Northwind Studio, vendor Paper Depot, then 'Cardboard boxes | 40 | 85' and 'Tape rolls | 12 | 60' returns line amounts ₹3,400.00 and ₹720.00, an Order total: ₹4,120.00, and a PO number built from the run date.",
  "Keep descriptions free of the pipe character, since pipes separate the fields. Write quantities and rates as plain numbers with a decimal point, no commas, no currency symbol and no unit words.",
  "Add delivery date, address, tax treatment and payment terms by hand before sending. The generated closing line only says terms are as per agreement, which protects nobody if no agreement exists."],
 traps:["Symptom: the error 'Need buyer, vendor, then at least one item line.' Cause: fewer than three non-blank lines were entered. Fix: put buyer first, vendor second and at least one item after them, in that order.",
  "Symptom: 'Boxes | 40 | 1,200' prices each box at ₹1.00. Cause: the rate is read only up to the comma, so 1,200 becomes 1. Fix: write 1200 without digit grouping, however unnatural that looks.",
  "Symptom: an item with no quantity or rate still appears, at ₹0.00. Cause: a missing quantity defaults to 1 and a missing rate to 0, silently. Fix: scan every line amount before sending, especially lines copied from elsewhere.",
  "Symptom: two orders raised on the same day share one PO number. Cause: the number is only the date, PO- plus YYYYMMDD, with no sequence. Fix: append your own suffix, such as -A and -B, and record it in your register.",
  "Limits: no tax, discount, delivery charge, addresses or signature block is generated, and blank lines are ignored, which can promote an item into the vendor slot. It is a tidy draft, not a contract or legal advice."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Line amount","Qty x Rate"],["Order total","Sum of line amounts"],["PO number","PO- plus run date as YYYYMMDD"],["Missing qty / rate","Defaults to 1 / ₹0.00"]]},
  {t:"Input format",c:["Line","Content"],r:[["Line 1","Buyer name"],["Line 2","Vendor name"],["Line 3 onwards","Description | Qty | Rate"],["Numbers","Plain, no commas or symbols"]]}],
 faq:[["Is a purchase order a contract?","It can form part of one, depending on the terms exchanged and the law that applies, which is why the generated text defers to your agreement. For significant orders, have terms reviewed rather than relying on this draft."],
  ["How is the PO number made?","It is PO- followed by the run date as YYYYMMDD, so every order generated on the same day carries the identical number. Add your own suffix when raising more than one order a day, and log the final number."],
  ["Why did a rate of 1,200 become one rupee?","Numbers are read up to the first character that is not part of a plain decimal, and the comma ends the reading. Write rates and quantities without digit grouping, currency symbols or unit words to get the amount you meant."],
  ["Does the total include tax or delivery?","No. The order total is simply quantity times rate summed over the item lines, with no GST, discount or shipping anywhere. State the tax treatment in the terms you add, or the vendor will invoice on their own assumptions."],
  ["Purchase Order or Quote Generator?","Use a purchase order when you are the buyer committing to purchase at agreed rates. Use the Quote Generator when you are the seller proposing prices, which the customer then accepts, often by issuing a purchase order."]],
 related:["quote-gen","invoice-gen","packing-slip","proforma-invoice"]
};

TOOL_DOCS["latex-escape"]={
 lead:"Escape plain text so LaTeX prints it literally, handling percent, ampersand, dollar and friends, or look up a symbol command by typing its name.",
 steps:["Paste plain text, or type one symbol name such as alpha.","Press Run to escape the text or fetch the command.","Copy the first line into your LaTeX source."],
 tips:["Worked example: 'Costs rose 5% & profits hit $1M in Q3_2026' returns 'Costs rose 5\\% \\& profits hit \\$1M in Q3\\_2026', followed by a blank line and the list of symbol names available for lookup.",
  "Run copied prose, prices and identifiers through it before they enter a document, since an unescaped percent comments out the rest of a line and an underscore outside maths mode stops compilation.",
  "For a symbol, type only its name: 'alpha', even capitalised or padded with spaces, returns 'alpha → \\alpha'. The eleven names are alpha, beta, pi, sum, infty, leq, geq, neq, times, rightarrow and checkmark."],
 traps:["Symptom: a backslash in the input becomes '\\textbackslash\\{\\}' with escaped braces. Cause: backslash is replaced first, then its braces are escaped like typed braces. Fix: rewrite that one command by hand to \\textbackslash{} in your source.",
  "Symptom: typing 'the alpha value' does not look up alpha. Cause: symbol lookup needs the whole input to be exactly one listed name. Fix: run the name alone, then paste the command into your sentence.",
  "Symptom: an unlisted name such as gamma returns 'gamma' plus the symbol list, with no command. Cause: only eleven names exist in the lookup. Fix: check a LaTeX symbol reference for anything beyond the listed eleven.",
  "Symptom: curly quotes, dashes and accented letters pass through unchanged. Cause: only the ten special characters are escaped. Fix: rely on a modern engine and input encoding for Unicode, or convert those characters separately.",
  "Limits: escaping suits ordinary text, not maths mode, verbatim blocks or URLs, which follow different rules. The checkmark command also needs a package such as amssymb loaded in your preamble before it will compile."],
 cheat:[{t:"Escapes applied",c:["Character","LaTeX"],r:[["&","\\&"],["%","\\%"],["$","\\$"],["#","\\#"],["_","\\_"],["{ and }","\\{ and \\}"],["~","\\textasciitilde{}"],["^","\\textasciicircum{}"]]},
  {t:"Symbol names",c:["Name","Command"],r:[["alpha / beta / pi","\\alpha \\beta \\pi"],["sum / infty","\\sum \\infty"],["leq / geq / neq","\\leq \\geq \\neq"],["times / rightarrow","\\times \\rightarrow"],["checkmark","\\checkmark, needs amssymb"]]}],
 faq:[["Which characters get escaped?","Ten characters are handled: backslash, ampersand, percent, dollar, hash, underscore, both braces, tilde and caret. Each gains its LaTeX-safe form, such as \\% for percent, while ordinary letters, digits and punctuation pass through untouched."],
  ["How does symbol lookup work?","Type exactly one listed name, such as alpha, sum or rightarrow, and the output gives its command, ignoring capitalisation and surrounding spaces. A name inside a sentence is treated as plain text and escaped instead of looked up."],
  ["Why does the output list symbols every time?","After escaped text, a blank line and the eleven available symbol names are appended as a reminder, with a hint to type a name alone. Copy only the first line into your document and ignore the reminder."],
  ["Is checkmark built into LaTeX?","No. The \\checkmark command needs a package such as amssymb or dingbat loaded in the preamble, otherwise compilation fails with an undefined control sequence. The other ten listed symbols work in standard maths mode without extra packages."],
  ["LaTeX escaper or LaTeX editor?","Use the escaper to make copied plain text safe, or to fetch one symbol command quickly. Use the LaTeX Editor when drafting a document with sections and maths that you want to preview as you type."]],
 related:["latex-editor","latex-busytex","json-escape","string-escape-multi"],
 compare:[["Stackpile vs IT-Tools","vs-it-tools"]]
};

TOOL_DOCS["resume-keyword-check"]={
 lead:"Compare a job description with your resume and see which JD keywords appear, which are missing, and your coverage percentage. It runs locally.",
 steps:["Paste the job description.","Add a line containing only --- between the two texts.","Paste your resume below it and press Run."],
 tips:["Worked example: JD 'Data Engineer: Snowflake, dbt, SQL, Airflow, Python, Kafka, CI/CD' against a resume saying 'Built Snowflake and dbt pipelines with SQL. Airflow schedules ran daily.' returns Keyword coverage: 3 of 9 JD keywords (33%), Matched: snowflake, dbt, airflow, and Missing: data, engineer, sql, python, kafka, ci/cd.",
  "Paste the real JD, not a summary of it. Coverage is measured against the distinct words in what you paste, so a trimmed JD flatters the score and hides the gaps that matter.",
  "Treat the missing list as questions, not instructions. Add a keyword only when the skill is genuinely yours and you can discuss it in an interview, as the output itself warns."],
 traps:["Symptom: sql is listed as missing although the resume says 'with SQL.' Cause: the full stop stays attached, so the resume holds 'sql.' while the JD keyword is 'sql'. Fix: be aware punctuation can hide matches, and check near-misses by eye.",
  "Symptom: the error 'Paste: job description, then a line --- , then your résumé.' Cause: no line with exactly three dashes separates the texts. Fix: put --- on its own line between JD and resume.",
  "Symptom: ordinary words such as data and engineer count as keywords. Cause: only a short stopword list is removed, covering words like the, and, senior, experience, work and team. Fix: ignore generic missing words and focus on skills and tools.",
  "Symptom: a phrase such as data modelling never matches as a phrase. Cause: both texts are split into single words, so data and modelling are scored separately. Fix: read matched words in context rather than trusting coverage alone.",
  "Limits: this is word matching, not an ATS simulation. It cannot judge synonyms, depth, recency or honesty, words of two letters or fewer are dropped from the JD, and a high score with stuffed keywords can backfire in interview."],
 cheat:[{t:"How matching works",c:["Step","Rule"],r:[["Split","JD and resume separated by a --- line"],["JD keywords","Distinct words over 2 letters, stopwords removed"],["Kept characters","Letters, digits and + # . / inside words"],["Matched","Keyword appears as a whole resume word"],["Coverage","Matched divided by JD keywords, as a percent"]]},
  {t:"Using the result",c:["Missing word","Action"],r:[["A skill you truly have","Add it with evidence of use"],["A skill you lack","Leave it out, or learn it first"],["Generic word like data","Ignore it"],["Punctuation near-miss","Check by eye, such as sql. versus sql"]]}],
 faq:[["Is this how an ATS scores my resume?","Not exactly. Real systems vary and may weigh titles, dates and sections. This tool does transparent word matching: distinct JD words over two letters, minus common stopwords, checked against your resume, so you can see every match and gap."],
  ["Why is a word I used listed as missing?","Punctuation can hide it. In testing, 'with SQL.' in the resume did not match the JD keyword sql, because the full stop stayed attached. Scan the missing list for near-misses before rewriting anything."],
  ["Should I add every missing keyword?","No. Add only skills that are true for you, with a line showing where you used them. The output warns that keyword stuffing you cannot back up in an interview hurts more than an honest gap."],
  ["Why do generic words count as keywords?","Only a short stopword list is removed, so words like data and engineer remain and dilute the percentage. Focus on the missing tools, languages and methods, and treat the coverage figure as a rough gauge."],
  ["Is my resume uploaded anywhere?","No. The comparison runs in your browser and nothing is stored, so you can paste a full resume and JD safely. Closing the tab clears both texts, so copy the missing list if you want to keep it."]],
 related:["resume-builder","cover-letter","text-analyzer","word-frequency"]
};

TOOL_DOCS["latex-editor"]={
 lead:"Draft LaTeX with a live preview of sections, paragraphs, bold, italics and maths, then download the .tex source for a full TeX compile.",
 steps:["Type or paste LaTeX into the input box.","Watch the preview update, or press Run for counts and source.","Use Download .tex and compile with pdflatex or Overleaf."],
 tips:["Worked example: a section Quarterly Notes, a paragraph holding $E = mc^2$, a subsection Costs and a display equation with an itemize list returns 'LaTeX source' reporting 9 lines, 24 words and '2 section(s)', plus 'Environments: itemize ×1' and the source echoed below.",
  "Wrap inline maths in $...$ and put display maths in \\[ ... \\] at the start of its own block, separated by blank lines. Section and subsection commands preview as headings when they begin a block.",
  "Press Run when you want the summary: line, word and section counts plus every \\begin environment tallied, such as table ×2. The preview alone is for reading; the summary is for checking structure before download."],
 traps:["Symptom: an itemize list previews as raw '\\begin{itemize} \\item Tape' text in a paragraph. Cause: environments are counted in the summary but not rendered in the preview. Fix: judge lists and tables in the compiled PDF, not here.",
  "Symptom: display maths after words on the same block stays as literal \\[ ... \\]. Cause: display maths renders only when it starts its block. Fix: put a blank line before it so it begins a fresh block.",
  "Symptom: \\subsubsection and \\section* preview as plain text, and the starred form counts zero sections. Cause: only unstarred \\section and \\subsection are recognised. Fix: expect deeper or starred headings to appear only after compiling.",
  "Symptom: pressing Run on blank input stops with 'Write some LaTeX first.' Cause: the summary refuses empty source, though the preview shows a placeholder. Fix: type at least a line of text before asking for counts.",
  "Limits: packages, tables, figures, references and page layout are outside the preview, which covers structure and maths only. Download .tex saves document.tex exactly as typed, preamble included only if you wrote one."],
 cheat:[{t:"Preview basics",c:["Goal","LaTeX"],r:[["Section","\\section{Title}"],["Subsection","\\subsection{Title}"],["Inline maths","$E = mc^2$"],["Display maths","\\[ x = \\frac{a}{b} \\]"],["Bold and italics","\\textbf{word} \\emph{word}"]]},
  {t:"Which LaTeX tool",c:["Need","Use"],r:[["Draft with preview","This editor"],["Real PDF in browser","LaTeX to PDF (BusyTeX)"],["Escape copied text","LaTeX Escaper"],["One symbol command","Symbol lookup by name"]]}],
 faq:[["What does the Run summary show?","It reports the source line count, word count and number of section and subsection commands, then tallies every \\begin environment by name. Below that it repeats your source, so the summary doubles as a structural checklist before downloading."],
  ["How live is the preview, and what renders?","The preview updates as you type, rendering sections, subsections, paragraphs, bold, italics and maths. Environments such as lists and tables are counted but shown as raw text, and display maths must start its own block to render."],
  ["Can it produce a finished PDF?","No. The preview is a reading aid, not a TeX engine, so packages, layout and page breaks are absent. Download the .tex file and compile it with pdflatex or Overleaf, or use the BusyTeX tool for an in-browser PDF."],
  ["Why do starred or deeper headings not preview?","Only unstarred \\section and \\subsection at the start of a block become headings. Starred forms and \\subsubsection pass through as paragraph text, and starred sections are not included in the summary section count either."],
  ["LaTeX editor or Markdown editor?","Choose the LaTeX editor when the deliverable is a .tex file with maths that a TeX engine will compile. Choose the Markdown Editor for web documents, where headings, links and tables preview in their final form."]],
 related:["latex-busytex","latex-escape","markdown-editor","md-html"]
};

TOOL_DOCS["resume-builder"]={
 lead:"Build a resume in a layout studio: fifteen templates (ten ATS-labelled originals), Match & Pipelines (weighted JD match, reorder-only tailoring, cover letter, optional BYOK AI), sections you can add, remove, reorder and hide, design controls, a review panel with completeness score and bullet lint, a live A4 preview, PDF, TXT, DOCX and JSON import with a partial-parse report, and PDF, DOCX, LaTeX, JSON, HTML, text and print export.",
 steps:["Replace the fictional starter content with your own details in the Content tab, or use Import PDF, Import TXT / DOCX or Import JSON to start from an existing resume.","After a PDF, TXT or DOCX import, read the import report: sections detected, sections not detected and any unassigned lines. Structure is guessed from the extracted text, so review every field after import before exporting.","Edit sections: rename them, show or hide them, move them up or down, add entries and bullets, or add a new section type such as Projects or Certifications.","In the Design tab pick from fifteen templates — ten ATS-labelled originals (Ledger Plain, Northline, Atlas Rule, Meridian Serif, Signal Sans, Harbour Band, Column Notes, Fern Modern, Mono Grid, Executive Slate) plus classic, modern sidebar, compact, minimal and bold band — then accent colour, font, size, spacing, margins and dividers. ATS A is single-column parse-safe; ATS B visual headers/sidebars export linear.","Open Review for completeness, bullet lint and ATS basics. Open Match & Pipelines, paste a job description, and run the 1-click pipeline: ATS check, weighted JD match (must-have vs nice-to-have, evidenced vs skills-list-only), reorder-only tailoring (missing skills are never invented), cover letter, then export. Local by default; optional AI deeper analysis uses your own key from Settings, disclosed before sending. Profile/LinkedIn text can also be pasted to build a resume.","Export PDF or DOCX for applications, plain text for paste-in forms, or JSON to restore the resume here later."],
 tips:["Accent colours come as swatches plus a custom colour. Import works from PDF, JSON, plain text (.txt) or Word (.docx). PDF import reads the text layer on this device — nothing is uploaded — groups it into lines, reads a two-column layout left column first and then right, and detects the header plus Summary, Experience, Education, Skills, Projects, Certifications, Languages and custom sections such as Awards. Text structure is guessed, so review every field after importing.","PDF export keeps characters such as the em dash, middle dot, bullet and accented letters, and writes the rupee sign as Rs. instead of question marks. A malformed JSON import is rejected with the reason and leaves your current resume untouched, and Clear saved resume also turns autosave off so it stays cleared.","Worked example: the fictional starter scores in the nineties once the placeholder phone is replaced, with 6 bullets and 5 of them carrying numbers. The one unquantified bullet is named by the lint so you can add a measure.",
  "Put the title of the job you want in Target title, and order skills with the most relevant first. Hidden sections stay in the editor but leave every export, which suits tailoring one resume per application.",
  "The modern sidebar looks designed for humans, while PDF, DOCX and text exports keep a single-column reading order for applicant tracking systems."],
 traps:["Symptom: a bullet is flagged as having no number. Cause: the lint looks for a digit in every achievement bullet. Fix: add scale, time saved, percentage change or team size where honestly true; never invent a figure.",
  "Symptom: the completeness score stays low. Cause: a checked item is missing, such as a valid email, phone, skills or education section. Fix: work through the To fix list in the Review tab; each item names the exact gap.",
  "Symptom: a section is missing from the preview and exports. Cause: its Show this section box is unticked, or the section has no content yet. Fix: tick the box and add content; empty sections are left out on purpose.",
   "Symptom: the resume is gone after a refresh. Cause: autosave is off by default, so nothing was stored. Fix: turn on Autosave on this device, or export JSON before closing the tab.",
  "Symptom: PDF import says no readable text was found. Cause: the PDF is scanned or image-only, so it has no text layer to read; this importer does not OCR. Fix: run it through OCR — Text from Image / PDF or OCR → Searchable PDF first, then import the OCR result or its text.",
  "Symptom: PDF import says the file is password-protected. Cause: an encrypted PDF cannot be read here, even to list its text. Fix: unlock it with the Unlock PDF tool using its password, then import the unlocked copy; your current resume is left unchanged either way.",
  "Symptom: sections arrive in a surprising order, or a section is missing after PDF import. Cause: a two-column resume is read left column first, then right, and headings are recognised by wording — an unusual heading can land in a custom section or an unassigned line. Fix: check the import report (detected, not detected, unassigned), reorder sections in the editor, and copy any unassigned line you need into a section. Limits: the first 30 pages and files up to 25 MB are read; tables, text boxes, headers/footers and rotated text may not reconstruct in reading order."],
 cheat:[{t:"Templates",c:["Template","Character"],r:[["Classic","Single column, serif headings"],["Modern","Colour sidebar for contact and skills"],["Compact","Dense layout, fits more on one page"],["Minimal","Whitespace and thin rules"],["Bold","Colour band header"]]},
  {t:"Exports",c:["Format","Use it for"],r:[["PDF","Most applications"],["DOCX","Employers who ask for Word"],["Plain text","Paste-in application forms"],["LaTeX","Your own TeX workflow"],["JSON","Backup and restore in this tool"],["HTML","A styled file to share or print"]]},
  {t:"Imports",c:["Format","What happens"],r:[["PDF","Text layer read on this device; two columns left then right; import report shown"],["TXT / DOCX","Same guessed-structure parse and import report"],["JSON","Exact restore of a resume exported here"],["Scanned PDF","No text layer — OCR it first, then import"]]}],
 faq:[["Can I import my existing PDF resume?","Yes — Import PDF extracts the text layer in your browser, rebuilds lines (a two-column layout is read left column first, then right), and fills the editor with the header and the sections it recognises. The import report lists sections detected, sections not detected and unassigned lines, because the structure is guessed: review every field after import. A scanned, image-only PDF has no text layer, so OCR it first; a password-protected PDF must be unlocked first."],
  ["Which file should I actually submit?","PDF suits most applications and keeps the layout fixed. Send DOCX when the employer asks for Word, and keep the plain-text version for forms that ask you to paste your resume into boxes."],
  ["What does the review score mean?","It is a completeness guide: contact details, key sections, enough bullets and numbers in bullets. It cannot promise how a particular employer system will score you, and the keyword check only compares wording with a job description you paste."],
  ["Is my resume saved anywhere?","Only if you turn on Autosave on this device; then it is kept in this browser alone and can be removed with the clear button or Settings Clear data. Nothing is uploaded either way."],
  ["Can I tailor one resume for different jobs?","Yes. Hide sections that do not support an application, reorder what remains, and export a JSON backup per version so you can restore and adjust each one."],
  ["Resume Builder or Resume Keyword Checker?","Build and review the document here, including the built-in keyword coverage check. The separate Resume Keyword Checker remains for a focused pass over pasted text."]],
 related:["resume-keyword-check","cover-letter","email-signature","text-analyzer"]
};

TOOL_DOCS["column-extract"]={
 lead:"Pull chosen columns out of pasted delimited text, such as logs, TSV, CSV, semicolon or pipe-separated exports, keeping the order you ask for and reporting any rows that were skipped.",
 steps:["Paste the delimited text, one row per line.","Pick the Delimiter. It starts on Whitespace runs, and the Columns box starts at 3,4.","Type columns as numbers or a range, such as 1, 3 or 2-4, then press Run.","Copy the extracted rows, leaving the count footer behind."],
 tips:["Worked example: three log lines, '2026-12-09 02:14 INFO nightly loaded 184 rows', the same shape with WARN and retry, then 'short line', with Whitespace runs and columns 3,4, return 'INFO nightly' and 'WARN nightly'. The footer reports 2 rows extracted, columns 3, 4, and 1 row skipped.",
  "Choose Whitespace runs for aligned logs, because runs of spaces or tabs count as one separator and padding is trimmed. Choose Tab, Comma, Semicolon or Pipe when fields can be empty or contain spaces; the output is rejoined with that same delimiter.",
  "Column order is yours to set, and repeats are allowed: columns 4,3,3 on the worked log return 'nightly INFO INFO' and 'nightly WARN WARN'. Blank lines in the input are ignored completely, so they never inflate the skipped count."],
 traps:["Symptom: a quoted CSV row such as '\"x,y\",z,w' with Comma and columns 2,1 returns 'y\",\"x'. Cause: every comma splits, quoted or not, so the field boundaries move. Fix: use CSV Studio for quoted CSV, and keep this tool for plain delimited text.",
  "Symptom: columns '1,x,3' quietly extract columns 1 and 3, while '0', '3-1', a blank box or '2 - 4' fail with 'Give columns as numbers from 1 up'. Cause: unrecognised pieces are dropped, but a spec with no usable column, or a zero, is an error. Fix: write ranges tight, as 2-4, and check the footer column list.",
  "Symptom: some rows vanish and the footer counts them as skipped. Cause: a row missing any requested column is dropped whole. Fix: check that row against the delimiter, or ask for fewer columns. An empty field is different: 'd,,f' with columns 2,1 returns ',d', because the empty middle field still counts as present.",
  "Symptom: a comma field comes back with a leading space, so 'a, b, c' column 2 returns ' b'. Cause: only Whitespace mode trims; the other delimiters keep field text exactly as typed. Fix: clean the padding afterwards, or use Whitespace mode when spaces inside fields do not matter.",
  "Limits: one delimiter per run, no quoted-field handling, and no header awareness, so a header row is extracted like any other row. There is no sorting or de-duplication either; chain Sort Lines or Dedupe Lines afterwards if the extracted column needs tidying."],
 cheat:[{t:"Column specs",c:["Spec","Columns picked"],r:[["1","First column only"],["3,4","Third, then fourth"],["2-4","Second, third and fourth"],["4,3,3","Fourth, then third twice"],["1,x,3","First and third; x ignored"]]},
  {t:"Delimiter choice",c:["Your text","Pick"],r:[["Aligned log lines","Whitespace runs"],["Spreadsheet paste","Tab"],["Plain CSV, no quotes","Comma"],["Quoted CSV fields","CSV Studio instead"],["Rows to filter first","Lines Filter"]]}],
 faq:[["Why were some rows skipped in the output?","A row is dropped when it does not have every requested column for the chosen delimiter, and the footer counts those rows. In the worked log, 'short line' has only two whitespace fields, so columns 3 and 4 cannot be taken from it."],
  ["Can I reorder columns or repeat one twice?","Yes. Columns are taken in exactly the order typed, so 4,3,3 returns the fourth field followed by the third field twice. Ranges such as 2-4 expand in ascending order, and you can mix single numbers and ranges in one spec."],
  ["Which delimiter suits logs, and which suits CSV?","Whitespace runs suit aligned logs because padding collapses into one separator. Comma, Tab, Semicolon and Pipe suit structured exports where empty fields and spaces inside fields must survive, since those modes split on the exact character and keep field text untouched."],
  ["Why did my quoted CSV field break apart?","The splitter has no notion of quotes, so a comma inside '\"x,y\"' is treated as a field boundary and every later column shifts. CSV Studio understands quoted fields; this extractor is for logs and simple delimited text without quoting."],
  ["Column Extractor or CSV Studio for this job?","Use the Column Extractor for a quick pull from logs, TSV or pipe-separated text where you only need a few columns. Use CSV Studio when the file has quoted fields, headers you want to keep, or editing and export steps after extraction."]],
 related:["csv-studio","lines-filter","sort-lines","find-replace"],
 compare:[["Stackpile vs IT-Tools","vs-it-tools"]]
};

TOOL_DOCS["iban-check"]={
 lead:"Check an IBAN's country length and mod-97 checksum locally, and split out its country, check digits and bank-plus-account part before you pay.",
 steps:["Paste the IBAN. Spaces and lower case are fine.","Press Run.","Read the valid or invalid verdict, then the country and check digits."],
 tips:["Worked example: the standard test IBAN GB29 NWBK 6016 1331 9268 19 returns a tick with 'Valid IBAN', Country: GB, Check digits: 29 and Bank/branch + account (BBAN): NWBK60161331926819. Lower case without spaces, gb29nwbk60161331926819, gives the same verdict.",
  "Use a test IBAN to try the tool, and think before pasting a real one anywhere. The maths runs locally in your browser, but account numbers deserve caution on every website, including this one.",
  "Copy the IBAN from the invoice or bank letter rather than retyping it. Most failures are one transposed pair of digits, which the checksum is designed to catch."],
 traps:["Symptom: 'Invalid' with 'the mod-97 checksum fails (remainder 71, must be 1)'. Cause: changing the last digit of the test IBAN from 19 to 18 breaks the checksum. Fix: recheck each digit against the source; one wrong or swapped digit is enough.",
  "Symptom: 'Length: a GB IBAN is exactly 22 characters; this one is 12.' Cause: part of the number is missing, so the length check stops before the checksum. Fix: paste the complete IBAN, since each country has one fixed length.",
  "Symptom: an IN, US or AU number is refused with a note that it 'does not use IBAN'. Cause: India, the US and Australia route by domestic numbers such as IFSC or routing codes. Fix: validate those through your bank instead.",
  "Symptom: an unknown country code still gets a checksum verdict, marked 'checksum only'. Cause: the length table has no entry for it, so only mod-97 runs. Fix: confirm the country code letters first, since a typo there also breaks the checksum.",
  "Limits: a passing checksum proves the number is well-formed, not that the account exists or belongs to your payee, as the output itself warns. Confirm details with the payee through a trusted channel before sending money."],
 cheat:[{t:"What is checked",c:["Check","Rule"],r:[["Length","Fixed per country, such as GB 22, DE 22, FR 27"],["Checksum","Rearranged number mod 97 must equal 1"],["Check digits","Characters 3 and 4, shown separately"],["BBAN","Everything after the first four characters"]]},
  {t:"Verdicts",c:["Result","Next step"],r:[["Valid","Still confirm the payee name and bank"],["Checksum fails","Find the wrong or swapped digit"],["Wrong length","Paste the complete number"],["IN, US or AU","Use domestic routing details instead"]]}],
 faq:[["Does a valid result mean the account is real?","No. It means the length fits the country and the mod-97 checksum passes, so the number is well-formed. It cannot prove the account exists, is open, or belongs to the person you intend to pay."],
  ["What is the mod-97 checksum, simply?","The first four characters move to the end, letters become numbers, and the whole value divided by 97 must leave remainder 1. Any single wrong or transposed digit almost always breaks it, which is the point."],
  ["Are spaces and lower case a problem?","No. Everything except letters and digits is stripped and the rest is upper-cased before checking, so gb29nwbk60161331926819 and the spaced, capitalised form give the identical verdict and breakdown."],
  ["Why are Indian, US and Australian numbers refused?","Those countries do not use IBAN. India routes with IFSC and account number, the US with routing and account numbers, and Australia with BSB. The tool says so plainly instead of pretending to validate them."],
  ["Is it safe to paste a real IBAN here?","The check runs locally in your browser and nothing is uploaded. Even so, account numbers are sensitive, so prefer a test IBAN for trying the tool and only paste real details on pages you fully trust."]],
 related:["luhn-check","barcode-gen","vat-calc","crc32"]
};

TOOL_DOCS["braille"]={
 lead:"Convert text to Unicode Braille patterns in English grade-1, covering letters, numbers and common punctuation, or paste Braille patterns to convert them back. The direction is detected for you.",
 steps:["Type plain text, or paste Braille patterns to decode. There are no settings.","Press Run. Any Braille character in the input switches the whole run to decoding.","Copy the result. When encoding, copy only the first line and leave the explanation below it."],
 tips:["Worked example: 'Hello 123' encodes to '⠠⠓⠑⠇⠇⠕ ⠼⠁⠃⠉', followed by a note explaining the capital and number signs. Pasting that Braille line back returns '⠠hello 123', because the decoder leaves the capital sign in place and lower-cases the h.",
  "Numbers take one number sign per run of digits, with digits written as the letters a to j and 0 as ⠚. That makes 'Room 42a, ok?' encode with 42 and the a in one unbroken run, which then decodes as 'room 421, ok?' instead.",
  "Each capital letter gets its own capital sign, so 'AB cd' starts '⠠⠁⠠⠃'. Supported punctuation is full stop, comma, question mark, exclamation mark, apostrophe, hyphen, colon and semicolon; plan signage wording around that small set before you convert it."],
 traps:["Symptom: decoded text starts with a stray ⠠ and the capital is gone, as in '⠠hello 123'. Cause: the encoder writes a capital sign, but the decoder has no rule for reading it back. Fix: delete the sign and capitalise the following letter by hand.",
  "Symptom: '123abc' round-trips to '123123', and 'Room 42a' comes back as 'room 421'. Cause: after a number sign, every following a-to-j cell is read as a digit until a space or punctuation breaks the run. Fix: put a space or punctuation between a number and a following a-to-j letter.",
  "Symptom: mixed input such as '⠁⠃ plain' returns 'ab plain' instead of encoding the words. Cause: a single Braille character anywhere flips the entire input to decode mode, and plain letters pass through. Fix: convert Braille and plain text in separate runs.",
  "Symptom: 'Café @home' encodes to '⠠⠉⠁⠋é @⠓⠕⠍⠑' with the accent and @ untouched. Cause: only a to z, digits and eight punctuation marks are mapped. Fix: spell out symbols and drop accents before encoding, or accept the mixed output for a demo.",
  "Limits: grade-1 uncontracted Braille only, so it is not a certified transcription and real books and signs use grade-2 contractions. Input is trimmed at both ends, empty input errors with 'Type some text, or paste Braille patterns to decode.', and the output is screen text, not embossing."],
 cheat:[{t:"Signs and punctuation",c:["Sign","Braille","Meaning"],r:[["Capital","⠠","Next letter is a capital"],["Number","⠼","Digits follow as a to j"],["1","⠼⠁","Number one"],["0","⠼⠚","Number zero"],[". , ? !","⠲ ⠂ ⠦ ⠖","Full stop, comma, question, exclamation"],["' - : ;","⠄ ⠤ ⠒ ⠆","Apostrophe, hyphen, colon, semicolon"]]},
  {t:"Which code tool",c:["Job","Use"],r:[["Braille cell patterns","This tool"],["Dots and dashes","Morse Code Translator"],["Spelling a code aloud","NATO Phonetic Alphabet"],["Inspect an odd character","Unicode Character Inspector"]]}],
 faq:[["Is the output suitable for embossed Braille printing?","No. It produces Unicode Braille characters for display, learning and accessibility demos, in grade-1 uncontracted form. Embossing and certified transcription need proper Braille translation software, because real signage and books use grade-2 contractions this tool does not produce."],
  ["Why does a capital sign survive decoding?","Encoding writes ⠠ before each capital, but the decoder only maps letters, digits and punctuation, so the sign passes through and the letter returns lower-case. Delete the stray sign and restore the capital by hand after decoding."],
  ["How are numbers written and read back?","A number sign ⠼ starts a digit run, and digits use the cells for a to j, with 0 as ⠚. The run continues until a space or punctuation, which is why a letter from a to j right after digits decodes as another digit."],
  ["What is the difference between grade-1 and grade-2?","Grade-1 spells every letter out, which is what this tool produces and what beginners learn first. Grade-2 adds contractions for common letter groups and whole words, saving space in books and signage, but those contracted cells are outside this converter."],
  ["How does it know whether to encode or decode?","It scans the input for any character in the Braille pattern block. If one is present, the whole input is decoded; otherwise it is encoded. That is why a mostly plain sentence containing one Braille cell will not encode as expected."]],
 related:["morse","nato","unicode-inspector","fancy-text"]
};

TOOL_DOCS["bionic-reading"]={
 lead:"Bold the first part of every word using Markdown ** markers, so each word has a visual anchor for skimming. Paste the result anywhere Markdown is rendered, or read it with the markers showing.",
 steps:["Paste plain text. There are no settings to choose.","Press Run to add the bold markers.","Paste the result into a Markdown renderer, keeping your unmarked original for editing."],
 tips:["Worked example: 'Reading documentation helps a team skim reports.' returns '**Read**ing **documen**tation **hel**ps **a** **te**am **sk**im **repo**rts.' Notice that one-letter and short words still get an anchor, and the final full stop stays outside the markers.",
  "The bold share is fixed: one letter for words up to three letters, then half the word rounded up, so 'data' bolds two letters and 'platforms' bolds five. Try it on a long document you only need to skim, and judge the effect on your own reading.",
  "Punctuation hugging a word stays outside the bold part, so '(Hello),' becomes '(**Hel**lo),' and an apostrophe counts inside the word, making 'don't' into '**don**'t'. Feed it plain prose rather than text that already carries Markdown formatting."],
 traps:["Symptom: asterisks show everywhere in the pasted result. Cause: the output is Markdown source, and the app you pasted into does not render Markdown. Fix: paste into a Markdown preview or editor, convert with Markdown to HTML, or accept the light markers while reading raw.",
  "Symptom: text that was already bold comes out mangled, with '**already**' turning into '****alre**ady**'. Cause: existing asterisks are treated as punctuation around the word and fresh markers are added inside them. Fix: strip formatting first and convert plain text only.",
  "Symptom: 'well-known' is unchanged, 'naïve' and 'façade' are unchanged, yet 'café' becomes '**c**afé' and 'élan' becomes 'é**l**an'. Cause: a word must be one run of A to Z letters and apostrophes, with anything else only allowed at the edges. Fix: split hyphenated words by hand if they need anchors.",
  "Symptom: 'abc123' bolds only the a, and '42.' is untouched. Cause: digits count as trailing punctuation, so the letter run is just 'abc', and a pure number has no letters to bold. Fix: treat codes and figures as anchors already, since their shape stands out on its own.",
  "Limits: there is no strength setting, no HTML output and no way to skip short words; empty input simply returns empty output. Whether the anchors speed you up is personal, so test on your own material before converting a whole library of documents."],
 cheat:[{t:"Bold portion by word length",c:["Word","Result"],r:[["a (1 letter)","**a**"],["the (3 letters)","**t**he"],["data (4 letters)","**da**ta"],["helps (5 letters)","**hel**ps"],["engineer (8 letters)","**engi**neer"],["platforms (9 letters)","**platf**orms"]]},
  {t:"Reading helpers",c:["Goal","Use"],r:[["Anchors for skimming","This tool"],["Render the Markdown","Markdown to HTML"],["Grade level of the text","Readability Score"],["Tidy copied text first","Text Cleaner"]]}],
 faq:[["Why do I see asterisks around parts of words?","They are Markdown bold markers, added around the first part of each word. In an app that renders Markdown they display as bold anchors; in a plain text box they stay visible, which is why the result belongs in a Markdown preview."],
  ["How much of each word gets bolded?","Words of one to three letters bold a single letter, and longer words bold half their letters rounded up. So 'the' becomes '**t**he', 'data' becomes '**da**ta' and 'documentation' bolds its first seven letters, with no setting to change the share."],
  ["Why are hyphenated and accented words skipped?","A word must be a single run of plain A to Z letters and apostrophes. A hyphen or a mid-word accent breaks that run, so 'well-known' and 'naïve' pass through, while an accent at the very edge, as in 'café', still lets the plain part bold."],
  ["Does this actually make reading faster?","That is personal and unsettled, so treat it as an experiment on your own reading rather than a promise. Many readers with attention difficulties like the anchors for skimming long documents, while others find the bold fragments distracting over a full article."],
  ["Bionic Reading or the Readability Score tool?","Use Bionic Reading when you want the text itself reformatted with anchors for skimming. Use Readability Score when the question is how hard the writing is, since it reports grade level and sentence statistics without changing a single word."]],
 related:["md-html","text-cleaner","readability","fancy-text"]
};

TOOL_DOCS["cover-letter"]={
 lead:"Draft a short, specific cover letter from your name, target role, company and strongest achievement lines, built around evidence rather than generic filler.",
 steps:["Enter your name, the role, the company, years of experience and a headline skill.", "Add the hiring manager's name if you know it.", "Type your strongest achievements, one per line, then press Run and edit before sending."],
 tips:[
  "Worked example: Tara Menon applying for Data Analyst at Harbor Lane Studio, 4 years centred on SQL and dashboards, with two achievement lines returns a dated letter opening 'Dear Hiring Manager,' stating the role and experience, then both achievements as bullets before a fixed closing.",
  "Fill Role and Company exactly as the posting names them, because both are woven into the opening sentence. Leave Hiring manager blank only when you truly cannot find a name; a real name beats the generic greeting.",
  "Choose three achievements that mirror the job description, each with a number or outcome. Rewrite the fixed closing sentence in your own voice so the letter does not read like every other generated draft."],
 traps:[
  "Symptom: the error 'Enter the role and the company above.' Cause: one of those two boxes is empty, and both are required for the opening sentence. Fix: fill Role and Company exactly as the posting spells them.",
  "Symptom: the error 'Add at least one achievement line' appears. Cause: the main box holds no non-blank lines, and achievements are the body of the letter. Fix: add concrete results, one per line, before running it again.",
  "Symptom: the letter is signed 'Your Name' and claims 'several years of experience, centred on my field'. Cause: blank name, years and skill boxes fall back to those placeholders. Fix: fill every box, then search the draft for placeholder wording.",
  "Symptom: the date is not the day you plan to send the letter. Cause: the letter is dated today in Indian long format, with no date setting. Fix: generate it on the sending day, or correct the date while editing.",
  "Limits: the structure and closing are a fixed template, with no mention of salary, notice period, referrals or why this company. It is a draft to tailor, and sending it unedited is the fastest way to sound generic."],
 cheat:[
  {t:"Letter structure",c:["Part", "Comes from"],r:[["Heading", "Your name, then today's date"],["Greeting", "Hiring manager, or Hiring Manager"],["Opening", "Role, company, years, headline skill"],["Body", "Your achievements as bullets"],["Closing", "Fixed sentence, then your name"]]},
  {t:"Blank-box fallbacks",c:["Box left blank", "Letter says"],r:[["Your name", "Your Name"],["Hiring manager", "Hiring Manager"],["Years of experience", "several"],["Headline skill", "my field"],["Role or company", "Error, both are required"]]}],
 faq:[
  ["How many achievement lines should I give it?","Three strong lines is a good default, each naming an outcome with a number where possible. Every non-blank line becomes a bullet, so a long list makes a long letter; pick the achievements closest to this job."],
  ["What if I do not know the hiring manager's name?","Leave that box blank and the greeting becomes 'Dear Hiring Manager,'. A quick search of the posting or company page is still worthwhile, because a real name signals you read beyond the job title."],
  ["Why does the letter say 'several years'?","The Years of experience box was left blank, so a placeholder phrase was substituted, just as a blank skill becomes 'my field' and a blank name becomes 'Your Name'. Fill every box and proofread for placeholders."],
  ["Can I change the closing paragraph?","Yes, and you should. The closing is a fixed polite sentence; editing it to mention the team's work, a referral or your availability is what turns this template into a letter worth sending."],
  ["Cover letter or resume first?","Write the resume first, because its achievement bullets are the raw material for this letter. Then pick the three achievements that best match the posting and let the letter point at them."]],
 related:["resume-builder", "resume-keyword-check", "email-signature", "text-counters"]
};

TOOL_DOCS["privacy-policy-gen"]={
 lead:"Draft a plain-language privacy policy from the data you actually collect and why, as a starting template to complete and have reviewed, not legal advice.",
 steps:["Enter the service name, operator, privacy contact email and effective date.", "List data collected one per line, as data - purpose.", "Press Run, complete the bracketed notes, and have the draft reviewed before publishing."],
 tips:[
  "Worked example: Packing List App by Harbor Lane Studio, effective 2027-01-15, with lines for email address, order history and a purpose-free device identifiers line returns five numbered sections, the third item reading 'Device identifiers' with the fallback purpose 'providing the service'.",
  "Set the effective date to the day the policy truly takes effect, and use a monitored privacy contact email. Blank boxes fall back to My Service, My Company and privacy@example.com, which must never reach a published page.",
  "Write purposes the way a user would describe them: account sign-in and receipts, not business operations. If a line needs two purposes, say both plainly rather than hiding one behind vague wording."],
 traps:[
  "Symptom: the error 'List the data you collect, one per line: data' appears. Cause: the main box is empty, and the policy is built from your list. Fix: add one data type per line, each with its purpose.",
  "Symptom: 'Email-address-sign-in' stays one item with the fallback purpose. Cause: the separator must be a spaced dash or a vertical bar, so unspaced hyphens never split. Fix: write 'Email address - account sign-in' with spaces around the dash.",
  "Symptom: bracketed notes about processors and retention periods sit inside the finished text. Cause: those sections are prompts, because only you know your analytics, payment and hosting providers. Fix: name them and state real retention periods, or remove the brackets.",
  "Symptom: the draft promises replies within 30 days and says data is never sold. Cause: those are template statements, not facts about your service. Fix: keep only promises you will actually honour, and adjust the rest before publishing.",
  "Limits: cookies, children's data, international transfers, security measures and jurisdiction-specific rights are not covered. This is a drafting starting point, not legal advice; have it reviewed against the law applying to your users, such as India's DPDP Act or the GDPR."],
 cheat:[
  {t:"Sections produced",c:["Section", "Covers"],r:[["1. What we collect, and why", "Your lines, numbered"],["2. How we use it", "Listed purposes, processors prompt"],["3. How long we keep it", "Retention prompt to complete"],["4. Your choices", "Access, correction, deletion, contact"],["5. Changes", "New effective date, announcement"]]},
  {t:"Line format",c:["You type", "Policy item"],r:[["Email address - sign-in", "Email address, purpose sign-in"],["Order history | support", "Bar also separates purpose"],["Device identifiers", "Purpose falls back to providing the service"],["Email-address-sign-in", "Not split, one item"]]}],
 faq:[
  ["Which separators split data from purpose?","A dash with spaces around it, or a vertical bar. 'Email address - sign-in' and 'Order history | support' both split correctly, while unspaced hyphens stay inside the item and the purpose falls back to a generic phrase."],
  ["What must I fill in before publishing?","The bracketed prompts: name processors such as analytics, payments and hosting, and state actual retention periods. Also replace any fallback service name, company or contact email, and check the 30-day reply promise is one you can keep."],
  ["Does it cover cookies and tracking?","Not as a dedicated section. If you use cookies or analytics identifiers, list them as data lines with honest purposes, and expect to add cookie-specific wording during review, especially for visitors in stricter jurisdictions."],
  ["Is the generated policy legally sufficient?","No. It is a plain-language starting draft, not legal advice, and it cannot know your processors, retention or user locations. Have it reviewed against the privacy law applying to your users before publishing it."],
  ["Privacy policy or terms of service first?","Draft the privacy policy when the question is what data you collect and why. Draft terms when the question is how people may use the service; most small services eventually need both documents."]],
 related:["terms-gen", "nda-gen", "license-gen", "readme-gen"]
};

TOOL_DOCS["terms-gen"]={
 lead:"Draft plain terms of service for a small service, covering acceptable use, user content, liability and changes, as a template to complete and have reviewed.",
 steps:["Enter the service name, operator, governing law place and contact email.", "Optionally list prohibited uses, one per line.", "Press Run, complete the bracketed notes, and have the draft reviewed."],
 tips:[
  "Worked example: Packing List App by Harbor Lane Studio, governed by the law of India, with prohibited uses 'Scraping the service' and 'Reselling access' returns five sections, those two rules as bullets under Acceptable use, and your contact email in the final section.",
  "Leave the prohibited-uses box empty only if the standard set truly fits; it substitutes three generic rules about breaking the law, interfering with the service and uploading malware. Naming your real abuse problems makes the clause enforceable in spirit.",
  "Set Governing law to the place whose courts you actually expect, and use a contact email someone reads. Blank boxes fall back to My Service, My Company, India and support@example.com, none of which should survive into publication."],
 traps:[
  "Symptom: your prohibited uses are replaced by three rules you did not write. Cause: an empty list triggers the standard set automatically. Fix: type at least one rule of your own, because any line you add replaces the whole default set.",
  "Symptom: bracketed prompts remain in sections 1, 3 and 4 of the output. Cause: service description, content sharing and liability wording depend on facts only you know. Fix: complete or delete every bracket before the terms go live.",
  "Symptom: nothing in the draft mentions prices, refunds or subscriptions. Cause: payments are outside this template entirely. Fix: add billing, renewal, cancellation and refund clauses yourself if you charge money, with advice for your jurisdiction.",
  "Symptom: the liability clause promises only the maximum limit the law allows. Cause: that is placeholder wording, and consumer rules cap such limits differently by country. Fix: have that clause reviewed where your users actually live.",
  "Limits: accounts, age limits, termination, dispute process and intellectual property beyond user content are prompts at best. This is a drafting starting point, not legal advice, and publishing it unreviewed is a risk you choose."],
 cheat:[
  {t:"Sections produced",c:["Section", "Topic"],r:[["1. The service", "Agreement, plus description prompt"],["2. Acceptable use", "Your prohibited uses as bullets"],["3. Your content", "Ownership and licence to operate"],["4. Availability and liability", "As-is wording, review prompt"],["5. Changes and contact", "Governing law and email"]]},
  {t:"Defaults when boxes are blank",c:["Box", "Fallback"],r:[["Service name", "My Service"],["Company / operator", "My Company"],["Governing law", "India"],["Contact email", "support@example.com"],["Prohibited uses", "Three standard rules"]]}],
 faq:[
  ["What happens if I list no prohibited uses?","A standard set of three rules is substituted, covering breaking the law, interfering with the service and uploading malware or unlicensed content. Adding even one rule of your own replaces that whole default set."],
  ["Does it cover payments or subscriptions?","No. There are no clauses for pricing, billing, renewals, cancellations or refunds. If you charge users, those terms must be added separately, ideally with advice, because consumer refund rules vary by place."],
  ["What do the bracketed notes mean?","They mark decisions the template cannot make: what the service does, who may use it, how user content is shared, and liability wording. Complete each prompt in your own words or delete it before publishing."],
  ["Is the liability clause safe to publish as-is?","Treat it as a placeholder. It says the service is provided as-is with liability limited to what the law allows, but consumer law sets those limits differently across jurisdictions, so local review matters."],
  ["Terms of service or privacy policy?","Terms govern how people may use your service and what happens when they misuse it. A privacy policy explains what data you collect and why. They answer different questions, so one never replaces the other."]],
 related:["privacy-policy-gen", "nda-gen", "license-gen", "readme-gen"]
};

TOOL_DOCS["nda-gen"]={
 lead:"Draft a mutual non-disclosure agreement from the two parties, the purpose, the confidentiality term and the categories of information covered, ready for review before signing.",
 steps:["Enter Party A, Party B, the purpose, term in years and governing law.", "List categories of confidential information, one per line.", "Press Run, then have both sides review the draft before anyone signs."],
 tips:[
  "Worked example: Harbor Lane Studio Pvt Ltd and Fernway Supplies LLP, purpose 'evaluating a supply partnership', term 3 years, with categories pricing terms and customer lists returns a five-clause mutual agreement ending in two signature and date lines, one per party.",
  "State the purpose narrowly, because obligations attach to disclosures made for that purpose. Set the term to the years you genuinely need; blank boxes fall back to Party A, Party B, their discussions, 3 years and India.",
  "List categories a court could recognise, such as unreleased product plans, source code and customer pricing, rather than writing 'everything'. Specific categories make the agreement easier to explain to the people handling the information."],
 traps:[
  "Symptom: the error 'List at least one category of confidential information.' Cause: the main box is empty, and clause 1 is built from your categories. Fix: add the kinds of information the talks will actually expose, one per line.",
  "Symptom: a term of 99 years prints without complaint. Cause: the years box is copied as typed, with no range check in the generator. Fix: choose a defensible term yourself; an extreme number invites the other side to refuse.",
  "Symptom: the draft binds both parties even though only one will share information. Cause: this template is mutual by design, with identical obligations each way. Fix: if a one-way agreement is intended, have the wording changed during review.",
  "Symptom: signature lines carry placeholder party names. Cause: blank Party A and Party B boxes fall back to those labels everywhere, including the signing block. Fix: enter full legal names, and check the printed draft before circulating it.",
  "Limits: no definitions of representatives beyond a sentence, no remedies, notice addresses, or carve-outs beyond the standard exclusions clause. This is a drafting starting point, not legal advice; enforceability depends on the governing law you name."],
 cheat:[
  {t:"Clauses produced",c:["Clause", "Content"],r:[["1", "Confidential Information, your categories"],["2", "Use, protection and need-to-know sharing"],["3", "Exclusions: public, prior, independent, legal"],["4", "Term in years, return or destruction"],["5", "Governing law, no obligation to proceed"]]},
  {t:"Blank-box fallbacks",c:["Box", "Fallback"],r:[["Party A / Party B", "Party A and Party B"],["Purpose", "their discussions"],["Term", "3 years"],["Governing law", "India"],["Categories", "Error, at least one required"]]}],
 faq:[
  ["Is this NDA one-way or mutual?","Mutual. Both parties owe the same duties: use the other's information only for the stated purpose, protect it with at least their usual care, and share it only with representatives who need to know."],
  ["How long does confidentiality last?","For the term you enter, counted from each disclosure, with 3 years as the fallback when the box is blank. On request, each party must also return or destroy the other's confidential information."],
  ["What information is excluded?","Clause 3 excludes information that becomes public without fault, was already known, arrives lawfully from a third party, is developed independently, or must be disclosed by law, with prompt notice where that is lawful."],
  ["Does signing commit us to the deal?","No. Clause 5 states the agreement creates no obligation to proceed with any transaction and transfers no intellectual-property rights. It only governs how shared information is handled during the discussions."],
  ["NDA generator or terms of service?","Use an NDA for private discussions between named parties about specific confidential categories. Use terms of service for the public rules every user of a service agrees to by using it."]],
 related:["terms-gen", "privacy-policy-gen", "license-gen", "thumbmark"]
};

TOOL_DOCS["retirement-plan"]={
 lead:"Project whether your savings will reach the corpus your spending needs at retirement, with inflation applied to spending and separate assumed returns before and after retiring, plus the extra monthly investment that would close any gap.",
 steps:["Enter Current age, Retirement age and Plan until age, then Monthly spending today (₹), Savings already invested (₹) and Monthly investment now (₹).","Set Inflation, Return before retirement and Return in retirement. All three are your assumptions, prefilled at 6, 12 and 8.","Press Run and read Monthly spending at retirement, Corpus needed, Projected corpus and the gap or on-track line."],
 tips:["Worked example (fictional): ages 30, 60 and 85, spending ₹50,000 a month today, savings ₹10,00,000, monthly investment ₹5,000, with assumed inflation 6%, return before retirement 12% and return in retirement 8%. It returns Monthly spending at retirement: ₹2,87,175, Corpus needed at retirement: ₹6,43,23,086, Projected corpus: ₹4,74,34,743 and a gap closed by an extra ₹4,832 a month.",
  "Small input changes swing the verdict: raising only the fictional monthly investment to ₹25,000 flips the same plan to on track, exceeding the needed corpus by ₹5,30,10,940 at those assumptions. Test a lower return and a higher inflation rate before believing either answer.",
  "Enter spending in today's money, exactly as you would budget it now. The tool inflates it to the retirement date itself, so inflating it by hand first would count inflation twice and inflate the corpus needed far beyond the model."],
 traps:["Symptom: the error 'Ages must run in order: current < retirement < plan-until.' Cause: an age equals or overtakes the next one. Fix: make each age strictly larger than the one before it.",
  "Symptom: the error 'Enter your monthly spending today.' Cause: spending is blank, zero or negative. Fix: enter a positive monthly figure in today's money.",
  "Symptom: the header reports a fractional span such as 29.5 years away. Cause: decimal ages are accepted and the year counts are used as typed, while the age boxes' suggested ranges are not enforced. Fix: enter whole, realistic ages.",
  "Symptom: the needed corpus jumps oddly when the retirement return sits near inflation. Cause: the formula switches to a special case when the two rates are within a hundredth of a point, avoiding a division by nearly zero. Fix: nudge one assumption and compare both runs.",
  "Limits: returns are smooth every year, contributions land at month-end, monthly growth uses the yearly return divided by twelve, and tax, pension income, health shocks and one-off goals are absent. It is a planning model with stated assumptions, not financial advice."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Spending at retirement","Monthly spending x (1 + inflation)^years to retire"],["Corpus needed","Annual spend x (1 - q^N) / (post - inflation), q = (1+inflation)/(1+post)"],["Savings grown","Savings x (1 + pre)^years to retire"],["Monthly investments","M x ((1+i)^m - 1) / i, where i = pre/12 and m = months"],["Gap","Corpus needed - projected corpus"]]},
  {t:"Assumptions you control",c:["Field","Prefilled","Meaning"],r:[["Inflation (% / yr)","6","Spending growth, before and after retiring"],["Return before retirement (% / yr)","12","Growth of savings and monthly investments"],["Return in retirement (% / yr)","8","Growth of the corpus while spending from it"],["Plan until age","85","Spending is funded up to this age"]]}],
 faq:[["What exactly is the corpus needed?","It is the lump sum required on the retirement date so that, growing at your assumed retirement return while spending rises with assumed inflation, it funds monthly spending until the plan-until age and ends near zero. Change any assumption and it moves."],
  ["How is the extra monthly investment worked out?","The gap between needed and projected corpus is spread over the months until retirement, growing at the assumed pre-retirement return divided by twelve, with each contribution landing at month-end. It is the level top-up that exactly closes the gap on those assumptions."],
  ["What if the retirement return equals inflation?","A special case takes over: the corpus becomes annual spending at retirement times years in retirement, divided by one plus the retirement return. That avoids dividing by the near-zero gap between the two rates in the main formula."],
  ["Are pension income and tax included?","No. The model has no pension, rental or part-time income, and no tax on growth or withdrawals. If you expect other income, lower the monthly spending you enter by that amount in today's money, and remember tax would widen any gap."],
  ["Does an on-track result mean I can relax?","It means the projection exceeds the needed corpus at the assumptions typed, nothing more. Real returns arrive unevenly and spending changes, so rerun the plan yearly with actual balances and at least one cautious set of assumptions."]],
 related:["sip-calc","inflation-calc","ppf-calc","savings-goal"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["dca-calc"]={
 lead:"Model a fixed monthly purchase while the price moves at one steady monthly rate you choose, and see units gathered, average cost, final value and how the same money would have done as a single lump sum on day one.",
 steps:["Enter Amount per purchase, Purchases (months), Starting price, Price change per month (%) and Fee per purchase (%).","Press Run.","Read Total invested, Units gathered, Average cost, Final price, Value at the end and the lump-sum comparison, with snapshot rows for month 1, every sixth month and the last month."],
 tips:["Worked example (fictional): ₹10,000 a month for 24 months, Starting price 100, price change +1% a month and no fee returns Total invested: ₹2,40,000, Units gathered: 2145.5821, Average cost: 111.86 per unit, Final price: 125.72 and Value at the end: ₹2,69,734.65 (+12.39%). The same money as a lump sum reaches ₹3,01,719.12 in this rising-price scenario.",
  "A falling price shows averaging at work: fictional ₹10,000 a month for 12 months from 100 at -2% a month gathers 1344.2915 units at an average cost of 89.27, ending at price 80.07 with value ₹1,07,641.64 (-10.30%). Averaging softened the fall against a lump sum of ₹96,087.76; it did not prevent a loss.",
  "Fees come straight out of each purchase: fictional ₹10,000 a month for 12 months at a flat price of 100 with a 1% fee gathers 1188.0000 units, average cost 101.01, and ends worth ₹1,18,800 (-1.00%). Enter your real per-purchase cost so the drag is visible."],
 traps:["Symptom: the error 'Amount, months and starting price must all be positive.' Cause: one of those three is blank, zero or negative. Fix: enter positive values; the price change and fee may be zero.",
  "Symptom: an error saying a monthly change of -100% or worse zeroes the price. Cause: the price would hit zero or go negative, making units meaningless. Fix: enter a change above -100, such as -2 for a steady slide.",
  "Symptom: 601 purchases run despite the field suggesting a 600 maximum, and 12.9 months becomes 12. Cause: months are floored to a whole number but the maximum is not enforced in the calculation. Fix: keep months within a horizon you actually mean to model.",
  "Symptom: average cost reads Infinity, or units go negative. Cause: a fee of 100% leaves nothing to invest, and a fee above 100% buys negative units, neither of which is rejected. Fix: enter the fee as a small percentage of each purchase.",
  "Limits: the verdict line can praise the lump sum even when both end equal, and the final value is priced at the last purchase month, with no growth after it. The price path is perfectly steady by design: a scenario model, not a prediction and not financial advice."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Price in month t","Start x (1 + change)^t, t from 0"],["Units bought","Amount x (1 - fee) / price"],["Average cost","Total invested / total units"],["Final value","Total units x last price"],["Lump sum units","Total invested x (1 - fee) / start price"]]},
  {t:"Snapshot rows",c:["Row","Shows"],r:[["Month 1","First purchase at the starting price"],["Every 6th month","Price, units bought that month, running total"],["Last month","Final purchase and total units"],["Header line","Amount, months, monthly change and fee restated"]]}],
 faq:[["Does the fee reduce the units I gather?","Yes. Each purchase first loses the fee percentage, and only the remainder buys units at that month's price. Average cost is total invested divided by units, so the fee pushes average cost above the prices you actually bought at."],
  ["What does the lump-sum comparison prove?","Only what timing would have done on this one steady price path. In a steadily rising scenario the day-one lump sum wins because every rupee bought the cheapest price; in a steadily falling one, spreading purchases wins. Real prices zig-zag between those extremes."],
  ["Can the price change be negative?","Yes, down to just above -100% a month. A negative change models a market sliding every month, which is where fixed purchases gather more units cheaply. The fictional -2% example still ends at a loss, because the final price sits below average cost."],
  ["Why is average cost above the starting price in a rising market?","Later purchases happen at higher prices, so the blended cost of all units sits between the first and last price, weighted by units bought. In the fictional example average cost is 111.86 against a start of 100 and a final price of 125.72."],
  ["Is this a forecast of what my investments will do?","No. The price moves by exactly the same percentage every month, which real markets never do, and there is no tax, dividend or slippage beyond the fee you enter. Use it to understand averaging mechanics, then judge real plans on broader evidence."]],
 related:["sip-calc","cagr","roi-calc","compound-interest"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["loan-payoff"]={
 lead:"See what an extra monthly payment does to a loan: the EMI, months and interest on the plain schedule against the extra-payment plan, interest saved, and the balance after each year, simulated month by month.",
 steps:["Enter Loan amount, Interest rate (% / yr), Term (years) and Extra payment per month.","Press Run.","Compare the plain schedule line with the extra-payment line, then read Interest saved and the yearly balance rows."],
 tips:["Worked example (fictional): Loan amount ₹5,00,000 at 9% for 5 years with an extra ₹2,000 a month returns EMI ₹10,379.18, a plain schedule of 60 months with interest ₹1,22,750.66, and with the extra payment 49 months, 11 months earlier, interest ₹97,871.42 and Interest saved: ₹24,879.24. The rate and amount are invented for illustration.",
  "Bigger extras bend the curve further: the same fictional loan with an extra ₹5,000 a month ends in 38 months, 22 months earlier, with interest ₹75,285.43 and Interest saved: ₹47,465.23. Try the extra you could genuinely sustain, not a heroic one-month figure.",
  "Before relying on the saving, confirm with the lender that extra payments reduce principal immediately and check for prepayment charges. The model assumes every extra rupee cuts principal in the month it is paid and charges nothing for the privilege."],
 traps:["Symptom: the error 'Enter a positive loan amount and a term of at least a year.' Cause: the loan amount is blank or not positive, or the term is under one year, so a six-month loan is refused. Fix: enter a positive amount and a term of 1 year or more.",
  "Symptom: a 50-year term runs happily despite the field suggesting 40 as the maximum. Cause: the maximum is only a field hint and the simulation accepts longer terms, printing a balance row for every year. Fix: stay within the term your loan document actually states.",
  "Symptom: the header says no extra payment, yet the balance rows run to month 80 and no saving is shown. Cause: a negative extra is applied to the simulation, stretching the loan, while the comparison lines only print for a positive extra. Fix: enter the extra as a positive amount, or zero.",
  "Symptom: a 5.5-year term reports 66 months while the header still says 5.5 years. Cause: the term is converted to whole months by rounding, and the header repeats what you typed. Fix: enter whole years unless your loan really runs to a half year.",
  "Limits: the rate never changes, the EMI is not rounded to whole rupees, and fees, insurance, payment holidays and prepayment charges are absent. The final payment is trimmed to the exact remaining balance. Results are estimates, not financial advice."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Monthly rate r","Rate / 1200"],["EMI","P x r / (1 - (1+r)^-n), n = term in months"],["Each month","Interest = balance x r; principal = EMI + extra - interest"],["Interest saved","Plain interest - interest with extra"]]},
  {t:"Reading the output",c:["Line","Meaning"],r:[["Plain schedule","Months and interest with no extra payment"],["With the extra payment","Months, months earlier and interest with the plan"],["Balance rows","After every 12th month, plus the final month"],["Balance plan","Rows follow the extra-payment plan, even at zero extra"]]}],
 faq:[["Is the last payment smaller than the EMI plus extra?","Yes. Each month the payment is capped at the remaining balance plus that month's interest, so the final payment is trimmed to clear the loan exactly. That is why the last balance row always lands on ₹0."],
  ["What happens if the extra payment is zero?","Only the plain schedule prints, with no comparison or saving lines, and the header notes there is no extra payment. The yearly balance rows still appear, following the plain schedule. Add any positive extra to see the comparison."],
  ["Does the model handle a changing interest rate?","No. One fixed rate is applied to the opening balance every month for the whole simulation. If your loan rate floats, rerun the tool at a higher rate to see how the payoff date and interest saved move under pressure."],
  ["Why does the EMI show paise instead of a round figure?","The EMI is the exact formula result, printed to two decimals, and the simulation uses that unrounded figure. A lender rounding the EMI up to whole rupees would clear the loan a touch sooner than this model shows."],
  ["Which plan do the yearly balance rows follow?","The extra-payment plan whenever an extra is entered, and the plain schedule when it is zero. Rows appear after every twelfth month and again in the final month, so the last row confirms the month the balance reaches zero."]],
 related:["amortization","emi","mortgage-calc","compound-interest"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["glitch-text"]={
 lead:"Make Zalgo-style glitch text by stacking combining marks above, through and below each character, at Light, Medium or Heavy intensity. The underlying letters stay in place under the decoration.",
 steps:["Type a short line of text.","Choose Intensity. It starts on Medium; Light stays readable, Heavy is fully cursed.","Press Run and copy the result at once, or press Run again for a different random pattern."],
 tips:["Worked example: 'Go 7!' at Light returned 'G̫ͭö̝́ 7͚̘!̙͌' in one run, with one mark above and one below each non-space character and the space left clean. Your run will pick different marks; the counts per character are what stay fixed.",
  "Match intensity to length: Light for a heading people must still read, Medium for a playful post, Heavy only for a word or two. Every step up multiplies the character count, so a long paragraph at Heavy becomes a wall of overlapping marks.",
  "Keep the plain original beside the glitched copy. If you lose it, Remove Punctuation and Accents with only the accents cleanup ticked strips the combining marks back off; a Heavy 'Data' returned to plain 'Data' with 64 marks dropped in testing."],
 traps:["Symptom: pressing Run again changes the pattern and yesterday's version cannot be recreated. Cause: marks are picked at random each run, with no seed. Fix: copy or screenshot the exact result you intend to use before running it again.",
  "Symptom: Heavy text overlaps the lines above and below, breaks a layout, or reads as gibberish to a screen reader. Cause: sixteen combining marks per character spill far beyond the normal line height. Fix: drop to Light, shorten the text, and keep the real message in plain words nearby.",
  "Symptom: spaces and line breaks stay clean while digits, punctuation and emoji collect marks. Cause: only whitespace is exempt; every other character, including a whole emoji as one unit, gets the full stack. Fix: expect symbols to glitch too, and remove any that must stay crisp.",
  "Symptom: the error 'Type some text first.' appears for a box that looks filled. Cause: input made only of spaces or line breaks counts as empty. Fix: include at least one visible character before running the generator.",
  "Limits: mark counts are fixed per intensity, with no separate control for above, through and below, and some sites strip combining marks on posting. Length grows fast: each character becomes 3 code points at Light, 8 at Medium and 17 at Heavy, which can hit posting limits."],
 cheat:[{t:"Marks added per character",c:["Intensity","Above","Through","Below"],r:[["Light","1","0","1"],["Medium (default)","3","1","3"],["Heavy","7","2","7"]]},
  {t:"Undo and alternatives",c:["Goal","Use"],r:[["Strip the marks back off","Remove Punctuation and Accents"],["Styled letters instead","Fancy Text Generator"],["Plain text from styled text","Fancy Text to Plain Text"],["One character per line","Vertical Text Generator"]]}],
 faq:[["Can I undo the glitch effect afterwards?","Yes. Paste the glitched text into Remove Punctuation and Accents with only the accents cleanup ticked, and the combining marks are stripped, leaving the original letters. Keeping the plain original is still safer, since some platforms mangle the marks when posting."],
  ["Why is the pattern different on every run?","Marks are chosen at random from pools above, through and below each character, with no seed to repeat a pattern. The counts per intensity never change, so Light always adds two marks per character, but which marks appear is fresh each time."],
  ["Which intensity stays readable for a heading?","Light, with one mark above and one below each character, keeps words recognisable at heading sizes. Medium is a playful middle ground for short posts, while Heavy stacks sixteen marks per character and suits a single joke word rather than a sentence."],
  ["Will search and screen readers cope with glitched text?","Poorly. The letters are still underneath, but the stacked marks can confuse search matching and make screen readers spell out or stumble over words. Keep names, links and the actual message in plain text, and use glitch purely as decoration."],
  ["Glitch text or fancy styled text for a post?","Choose glitch when you want a corrupted, bleeding effect over ordinary letters that can be stripped back off. Choose Fancy Text when you want clean styled letters such as bold or bubble shapes that paste neatly into bios and headings."]],
 related:["text-scrub","fancy-text","fancy-plain","vertical-text"]
};

TOOL_DOCS["text-scrub"]={
 lead:"Remove punctuation, strip accents and diacritics, and optionally straighten smart quotes, in one pass with a footer counting what was removed. Punctuation and accents start ticked; smart quotes start unticked.",
 steps:["Paste your text.","Tick the cleanups you want: Remove punctuation, Remove accents, Straighten smart quotes.","Press Run, then copy the cleaned text above the footer notes."],
 tips:["Worked example: 'Café, señor! It's 100% ready…' with the two default cleanups returns 'Cafe senor Its 100 ready'. The footer reports accents stripped with 0 combining marks dropped and 5 punctuation marks removed, even though two accents clearly disappeared from the words.",
  "Pick cleanups by what must survive: accents only keeps punctuation and sentence shape, punctuation only keeps accented letters, and smart quotes only straightens curly quotes and the ellipsis character. Ticking smart quotes together with punctuation straightens quotes and then deletes them anyway.",
  "For search-friendly or slug-like text, run accents and punctuation together, then check for letters that refuse to fold. Batch Slug Generator is the better tool when each line must become a hyphenated URL slug rather than cleaned prose."],
 traps:["Symptom: the footer claims 0 combining marks dropped while 'Café' plainly became 'Cafe'. Cause: the count compares text length before and after decomposition, so a precomposed accented letter swaps one character for one plain letter and registers zero. Fix: judge by the output words, not that count; a decomposed 'éclair' does report 1.",
  "Symptom: 'hello , world_42 @home #tag' becomes 'hello  world42 home tag', with a double space and words glued together. Cause: punctuation removal deletes symbols such as underscore, @, # and apostrophes without leaving a space behind. Fix: replace symbols with spaces yourself first when word separation matters.",
  "Symptom: 'straße øya æther đakovo' survives the accents cleanup unchanged. Cause: ß, ø, æ and đ have no decomposition into a base letter plus a mark, so there is nothing to strip. Fix: rewrite those letters by hand, such as ss for ß, when plain ASCII is required.",
  "Symptom: smart quotes straighten curly quotes and turn the ellipsis into three dots, but a dash between words stays exactly as it was. Cause: only the four curly quote characters and the ellipsis are mapped. Fix: handle dashes separately, or use Smart Quotes to Straight Quotes for a fuller conversion.",
  "Limits: unticking everything errors with 'Tick at least one cleanup first.', while empty input still returns footer notes. Whitespace and line breaks are preserved with no collapsing, letters and digits from every script are kept, and emoji count as punctuation when that cleanup is on."],
 cheat:[{t:"One input, three cleanups",c:["Input","Accents only","Punctuation only"],r:[["Café","Cafe","Café"],["señor!","senor!","señor"],["It's 100%","It's 100%","Its 100"],["straße","straße (unchanged)","straße"]]},
  {t:"Choosing the cleanup",c:["Goal","Setting or tool"],r:[["Plain searchable words","Accents plus punctuation"],["Keep sentence punctuation","Accents only"],["Straight quotes, rest intact","Smart quotes only"],["Hyphenated URL slugs","Batch Slug Generator"],["Tags and spacing tidied","Text Cleaner"]]}],
 faq:[["What happens if I untick every cleanup?","The run stops with the error 'Tick at least one cleanup first.' rather than returning your text unchanged. Tick at least one of punctuation, accents or smart quotes; the first two are ticked by default when the tool opens."],
  ["Why does the footer say zero marks dropped?","The count is a length difference, and a precomposed letter such as é becomes the single plain letter e, so the length never changes. The accents really were stripped, as 'Café' becoming 'Cafe' shows; only the reported number is misleading."],
  ["Why do some accented letters refuse to fold?","Accent stripping works by splitting a letter into a base letter plus a combining mark, then dropping the mark. Letters such as ß, ø, æ and đ have no such split, so they pass through unchanged and need manual replacement for plain ASCII."],
  ["What happens when smart quotes and punctuation are both on?","Smart quotes are straightened first, then punctuation removal deletes the resulting straight quotes and dots. The footer lists both steps, so the combination only makes sense if you want every quote gone; tick smart quotes alone to keep them as plain ASCII."],
  ["Text scrub or Smart Quotes to Straight Quotes?","Use this scrub when punctuation or accents must go, with quote straightening as a bonus in the same pass. Use the dedicated Smart Quotes tool when quotes are the only problem and the rest of the text must stay byte for byte intact."]],
 related:["smart-quotes","text-cleaner","batch-slug","glitch-text"]
};

TOOL_DOCS["lines-filter"]={
 lead:"Filter a list of lines by content: remove lines containing a word, or keep only those that do, with plain text or a regular expression and optional case sensitivity. The match box starts with ERROR.",
 steps:["Paste the lines, one entry per line.","Enter the text to match and choose an Action. It starts on Remove matching lines.","Tick regular expression or case-sensitive only if you need them, then press Run and copy above the footer."],
 tips:["Worked example: four log lines, 'INFO start', 'ERROR timeout', 'info loaded' and 'ERROR disk full', with the default ERROR text and Remove matching lines, return 'INFO start' and 'info loaded'. The footer reports 2 lines removed, 2 kept, of 4, and matching ignored case.",
  "Choose the action by how you think about the list: Remove matching lines to drop noise, Keep only matching lines to extract the interesting rows. Remove NON-matching lines produces exactly the same output as Keep, so pick whichever wording prevents a mistake.",
  "Stay with plain text for literal words, and tick regular expression for patterns such as ^ERROR, ERROR|WARN or a four-digit run. The difference matters: plain 'a.b' matches only 'a.b', while the regex 'a.b' also matches 'aXb' because the dot means any character."],
 traps:["Symptom: keeping lines containing 'error' with Case-sensitive ticked returns nothing from a log full of ERROR lines. Cause: case must match exactly once that box is ticked, while the default ignores case. Fix: untick Case-sensitive, or type the pattern in the case the lines actually use.",
  "Symptom: an empty match box errors with 'Enter the text or pattern to match lines against.', yet a single space works as a search. Cause: only a truly empty pattern is rejected; spaces are searched literally and are never trimmed. Fix: check for stray spaces if a search matches unexpectedly many lines.",
  "Symptom: the pattern '[' with regex ticked fails with 'That is not a valid regular expression:' followed by browser detail. Cause: an unclosed bracket is invalid regex syntax. Fix: escape the bracket for a literal search, complete the pattern, or untick regex for plain text matching.",
  "Symptom: filtering 'one', 'two' and a trailing newline by removing 'two' leaves 'one' plus a blank line, and the footer says 2 kept of 3. Cause: the final line break creates an extra empty line that counts and can be kept. Fix: trim the trailing newline first, and read the footer counts before trusting the output.",
  "Limits: matching is per line only, so a phrase split across two lines never matches, and duplicate lines are preserved rather than merged. A carriage return left at a line end can defeat a regex dollar anchor, and the footer line must be left behind when copying."],
 cheat:[{t:"Actions",c:["Action","Result"],r:[["Remove matching lines","Drops lines containing the text"],["Keep only matching lines","Keeps lines containing the text"],["Remove NON-matching lines","Same output as Keep"]]},
  {t:"Handy regex patterns",c:["Pattern","Matches"],r:[["^ERROR","Lines starting with ERROR"],["timeout$","Lines ending with timeout"],["\\d{4}","Four digits in a row"],["ERROR|WARN","Either word"],["a\\.b","Literal a.b only"]]}],
 faq:[["Can I filter on several words at once?","Yes, tick regular expression and separate the words with a vertical bar, such as ERROR|WARN, to match lines containing either one. Without the regex box ticked, that whole string is searched literally and will match nothing in practice in your list."],
  ["Is matching case-sensitive by default?","No. The default ignores case, so searching for ERROR also catches error and Error. Tick Case-sensitive when capitalisation carries meaning, such as separating a status code from the same word appearing in ordinary sentences within the same list."],
  ["What is the difference between Keep and Remove NON-matching?","There is none in the output; both keep exactly the lines that contain the text and drop the rest. The two wordings exist because people phrase the job both ways, so choose the one that makes your intention hardest to misread."],
  ["Why do the footer counts look one too high?","A trailing newline at the end of the pasted text creates one extra empty line, which is counted in the total and may be kept. Empty input similarly counts as one kept line, so trim the final line break for exact counts."],
  ["Lines Filter, Remove Empty Lines or Dedupe Lines?","Use Lines Filter when content decides which lines survive. Use Remove Empty Lines when only blank lines should go, and Dedupe Lines when repeated entries are the problem; the three chain well when a pasted list needs all of them."]],
 related:["remove-empty","dedupe-lines","sort-lines","regex"],
 compare:[["Stackpile vs IT-Tools","vs-it-tools"]]
};

TOOL_DOCS["word-sorter"]={
 lead:"Extract every word from a text and sort the words themselves alphabetically, one per line, with duplicates removed by default and a footer counting shown words against the total found.",
 steps:["Paste the text whose words you want listed.","Optionally tick Reverse for Z to A, or Keep duplicates to list every occurrence. Both start unticked.","Press Run and copy the word list above the footer."],
 tips:["Worked example: 'The quick brown fox, and the Quick fox runs!' returns and, brown, fox, quick, runs, the, one per line, with a footer of 6 words shown from 9 in the text. Ticking Keep duplicates lists all 9, with fox, quick and the each appearing twice.",
  "Use the default unique list for glossaries, keyword checks and tag candidates. Tick Keep duplicates when frequency shape matters, and Reverse when you want the tail of the alphabet first; Reverse also flips the order of repeated words within the list.",
  "Know what counts as a word before trusting the list: 'don't' and 'well-known' stay whole, 'snake_case' splits into snake and case, and '3.14' splits into 3 and 14. Underscores and decimal points are boundaries, while inner apostrophes and hyphens are not."],
 traps:["Symptom: 'The', 'the' and 'Quick' collapse into single lower-case entries. Cause: the whole text is lower-cased before words are extracted, so case variants merge. Fix: accept the folded list for vocabulary work, or sort whole lines with Sort Lines when case must be preserved.",
  "Symptom: 'dogs'' keeps its trailing apostrophe in the list while ''tis' becomes 'tis'. Cause: a word starts with a letter or digit and may continue with apostrophes and hyphens, so trailing marks stick and leading ones drop. Fix: tidy possessives by hand if the list will be published.",
  "Symptom: numbers sort as 10, 14, 2, 3 and 'éclair' lands after 'zebra'. Cause: sorting compares character codes, not numeric value or locale rules, so digits precede letters and accented letters follow z. Fix: pad numbers yourself, or fold accents first with the text scrub tool.",
  "Symptom: the error 'No words found in that text.' appears for punctuation-only input. Cause: words must contain at least one letter or digit, so symbols and spacing alone extract nothing. Fix: paste actual prose, or check that the text was not stripped too aggressively beforehand.",
  "Limits: there are no per-word counts and no stopword removal, so 'the' and 'and' sit in the list like any other word, and accented and unaccented spellings count as different words. Word Frequency Counter is the sibling when counts and rankings are the real question."],
 cheat:[{t:"Options",c:["Option","Effect"],r:[["Default","Unique words, A to Z"],["Reverse","Z to A order"],["Keep duplicates","Every occurrence listed"],["Both ticked","All occurrences, Z to A"]]},
  {t:"What counts as a word",c:["Input","Words extracted"],r:[["don't","don't"],["well-known","well-known"],["snake_case","snake, case"],["3.14","3, 14"],["café","café, accent kept"]]}],
 faq:[["How is this different from Sort Lines?","Sort Lines reorders whole lines exactly as they are, which suits lists that are already one entry per line. Word Sorter first pulls the individual words out of prose, lower-cases them and removes duplicates, then sorts those words one per line."],
  ["Why does the footer show two different counts?","The first number is how many words are listed after de-duplication, and the second is how many words the text contained in total. A big gap between them means heavy repetition, while equal numbers mean every word was already unique."],
  ["Why do numbers sort in a strange order?","Sorting is by character code, so 10 and 14 come before 2 because they start with the digit 1. Numbers are treated as words, not quantities, so pad them to the same width yourself if numeric order matters in the list."],
  ["Are accented words folded to plain letters?","No. Accents are kept, so café stays café, sorts after plain c words by character code, and counts as a different word from cafe. Run the text through the accents scrub first if you want folded, ASCII-only vocabulary."],
  ["Word Sorter or Word Frequency Counter?","Use Word Sorter for a clean alphabetical vocabulary list, such as a glossary draft or keyword check. Use Word Frequency Counter when the question is how often each word appears, since it ranks words by count instead of merely listing them."]],
 related:["sort-lines","word-frequency","dedupe-lines","text-analyzer"],
 compare:[["Stackpile vs IT-Tools","vs-it-tools"]]
};

TOOL_DOCS["bytes-text"]={
 lead:"Convert text to a list of decimal UTF-8 byte values, or decode such a list back into text, for packet dumps, firmware strings and byte arrays. Decoding starts unticked, so the default direction is encode.",
 steps:["Type text to encode, or paste byte values to decode.","Tick Decode only when going from byte values back to text.","Press Run. Encoding adds a byte-count footer; decoding returns just the text."],
 tips:["Worked example: encoding 'Hi café' returns '72 105 32 99 97 102 195 169' with a footer of 8 bytes. Ticking Decode and pasting those same numbers returns 'Hi café', because the two bytes 195 169 reassemble into the accented letter.",
  "Decoding accepts spaces, commas and line breaks between values, and 0x-prefixed hex such as '0x48, 0X69, 33' decodes to 'Hi!'. Encoding always produces spaced decimal values, so convert elsewhere if a downstream system insists on hex output.",
  "Byte count is not character count once text leaves plain ASCII: é takes two bytes, the euro sign takes three as '226 130 172', and most emoji take four. Check the footer byte count when a field or buffer has a strict size limit."],
 traps:["Symptom: decoding '72abc 3.9 08' returns H, a control character and a backspace instead of erroring. Cause: each token is parsed loosely from its leading digits, so trailing letters and decimal parts are silently dropped. Fix: clean the list to bare whole numbers before decoding anything important.",
  "Symptom: decoding '72;105' returns only 'H'. Cause: semicolons are not separators, so the whole token parses as the single value 72 and the rest is ignored. Fix: replace semicolons with spaces or commas, which are the separators the decoder actually splits on.",
  "Symptom: a value such as 256 or -1 stops the run with an error naming that token as not a byte value. Cause: every value must fall between 0 and 255 inclusive. Fix: check for decimal values that were really two bytes, or signed values that need converting first.",
  "Symptom: decoding '195' alone fails with 'Those bytes are not valid UTF-8 text:' plus decoder detail, while '239 187 191 72' returns just 'H'. Cause: a lone 195 is half of a two-byte character, and the opening three bytes are a byte order mark that gets swallowed. Fix: supply complete sequences and expect any BOM to disappear.",
  "Limits: encoding empty input returns a footer reporting 0 bytes with no error, while decoding empty input errors with 'Enter byte values like 72 101 108 108 111.'. There is no hex output, no checksum and no error position, so long lists need checking in chunks."],
 cheat:[{t:"Text to bytes",c:["Text","Bytes"],r:[["Hello","72 101 108 108 111"],["A","65"],["é","195 169"],["€","226 130 172"],["Space","32"]]},
  {t:"Direction and siblings",c:["You have","Use"],r:[["Readable text","Decode unticked, get decimals"],["Decimal byte list","Tick Decode"],["Hex pairs","Text to Hex instead"],["Binary or octal","Text to Binary / Octal"]]}],
 faq:[["Why does é produce two numbers instead of one?","The values are UTF-8 bytes, and UTF-8 spends one byte on plain ASCII but two to four bytes on other characters. The accented é is stored as 195 169, and decoding those two values together rebuilds the single letter."],
  ["Can I paste hex values for decoding?","Yes, as long as each carries a 0x prefix, so '0x48, 0X69, 33' decodes to 'Hi!'. Bare hex pairs without the prefix are read as decimal, which gives wrong bytes, so use the hex tool for unprefixed hex dumps."],
  ["Which separators work between byte values?","Spaces, commas, tabs and line breaks all separate values when decoding. Semicolons do not, and a token such as '72;105' quietly parses as just 72, so normalise separators before decoding a list copied from code or a log."],
  ["What happens with bytes that are not valid text?","Decoding stops with an error beginning 'Those bytes are not valid UTF-8 text:' rather than guessing replacement characters. That usually means a truncated multi-byte sequence, a wrong encoding such as Latin-1, or values that were never text at all."],
  ["Decimal bytes or hex for sharing data?","Decimal lists match how byte arrays appear in many codebases and packet tools, and they paste straight back into this decoder. Hex pairs are more compact to eyeball for protocol work, which is what the sibling hex converter is for."]],
 related:["hex-text","text-binary","ascii-codes","utf8-converter"],
 compare:[["Stackpile vs IT-Tools","vs-it-tools"]]
};

TOOL_DOCS["vertical-text"]={
 lead:"Stack text vertically with one character per line, for narrow banners, spine labels, social posts and acrostics. Spaces become a middle dot unless you tick the option to keep them as blank lines.",
 steps:["Type a short word or phrase. Each input line becomes its own stacked block.","Optionally tick Keep spaces as blank lines. It starts unticked, so spaces show as dots.","Press Run and copy the stacked text into your banner, label or post."],
 tips:["Worked example: 'GO TEAM' with the default setting returns G, O, a middle dot, T, E, A, M, each on its own line. Ticking Keep spaces as blank lines turns that dot line into an empty line, which reads better in most posts.",
  "Multiple input lines stack as separate blocks with a blank line between them, so 'AB' over 'CD' returns A, B, blank, C, D. That makes two short words read as two columns of a banner rather than one long column.",
  "Keep the text short and consider capitals for banner effect, because every character costs a line. A full sentence becomes a very tall column that many feeds truncate, so test the pasted result where it will actually be displayed."],
 traps:["Symptom: dots appear where spaces were, including at the very start and end of a line, so ' A ' stacks as dot, A, dot. Cause: the default marks every space visibly rather than dropping it. Fix: tick Keep spaces as blank lines, and trim the input first if edge spaces are accidental.",
  "Symptom: a blank input line creates a wide gap, with 'A', blank, 'B' returning A followed by three blank lines then B, and a trailing newline adds a blank block at the end. Cause: empty lines are stacked as empty blocks between the usual separators. Fix: remove blank lines and the final newline before running.",
  "Symptom: a tab inside the text becomes its own line containing an invisible tab character. Cause: only the plain space character gets dot or blank treatment; tabs pass through as characters. Fix: replace tabs with spaces first so they follow the space setting you chose.",
  "Symptom: a decomposed é splits into e and a floating accent on separate lines, and a joined emoji splits into its person, joiner and object parts. Cause: stacking works per code point, not per visible character. Fix: use precomposed accented letters, which stack as one line, and avoid joined emoji.",
  "Limits: empty or spaces-only input errors with 'Type some text first.', and there is no sideways rotation, spacing control or alignment choice. Some apps collapse consecutive blank lines when pasting, which can squash the space lines you deliberately kept."],
 cheat:[{t:"Space handling",c:["Input and setting","Output lines"],r:[["STACK, default","S, T, A, C, K"],["A B, default","A, dot, B"],["A B, keep spaces ticked","A, blank, B"],["AB then CD on two lines","A, B, blank, C, D"]]},
  {t:"Text shape tools",c:["Goal","Use"],r:[["Stacked column","This tool"],["Mirrored or flipped lines","Reverse Text and Lines"],["Big banner letters","ASCII Banner Generator"],["Styled letters","Fancy Text Generator"]]}],
 faq:[["What happens with several input lines?","Each line is stacked separately and the blocks are joined with a blank line, so two short words become two columns one after another. A blank line in the input adds extra empty lines, so remove gaps first for even spacing."],
  ["Why is there a dot where my space was?","By default a space becomes a middle dot line so the gap stays visible in the column. Tick Keep spaces as blank lines if you would rather have an empty line there, which usually looks cleaner in social posts and labels."],
  ["Why did an emoji or accent split across lines?","Stacking splits by code point, and joined emoji and decomposed accents are several code points wearing one visible shape. Precomposed accented letters stack correctly as a single line, while joined emoji will always come apart in this tool."],
  ["Why is there a blank block at the end?","A trailing newline in the input counts as an extra empty line, which stacks as an empty block after the separator. Delete the final line break before running, and the column will end exactly at your last character."],
  ["Vertical text or an ASCII banner for a heading?","Use vertical text for a slim column in a post, label or acrostic where each letter needs its own line. Use the ASCII Banner Generator when you want large multi-line letters that read as a heading across the page."]],
 related:["reverse-text","fancy-text","ascii-art","text-repeater"]
};

TOOL_DOCS["shuffle-letters"]={
 lead:"Shuffle the letters inside each word while word order, word length and punctuation stay in place. Keeping the first and last letters fixed starts ticked, giving the classic readable scrambled effect.",
 steps:["Paste a sentence or short paragraph.","Keep or untick Keep first and last letter of each word fixed, depending on how readable it should stay.","Press Run and copy the result at once, or press Run again for a fresh shuffle."],
 tips:["Worked example: 'Packing labels carefully, team!' with ends kept returned 'Pkancig lebals calerlufy, taem!' in one run. First and last letters, the comma and the exclamation mark stayed put while the middles scrambled; your run will scramble differently.",
  "Leave ends kept for the famous readable effect in puzzles and posts, and untick it when you want a harder anagram-style scramble. Either way the words stay in their original order and length, so sentence shape gives strong clues.",
  "Short words barely move: words under three letters never change, and a three-letter word with ends kept has only one middle letter, so it also stays identical. Longer words carry the effect, so choose text with plenty of them."],
 traps:["Symptom: 'don't', 'well-known', 'naïve' and 'abc123' come through completely unchanged. Cause: a word must be one run of plain A to Z letters, and an inner apostrophe, hyphen, accent or digit breaks the run. Fix: remove those characters first if every word must scramble.",
  "Symptom: 'café' looks untouched with ends kept, yet unticking produces 'acfé' with the accent still at the end. Cause: only the plain letters caf form the word, the accent counts as trailing punctuation, and the kept-ends middle is a single letter. Fix: expect accented endings to behave like punctuation.",
  "Symptom: a run returns a word, or the whole sentence, exactly as typed. Cause: shuffling is random and can land on the original order, especially for short middles, and there is no seed. Fix: press Run again, and copy the version you like before it is replaced.",
  "Symptom: capital letters wander into the middle of words when ends are unticked. Cause: case travels with each letter as it moves, rather than staying with its position. Fix: keep ends fixed to anchor the capital, or lower-case the text before shuffling.",
  "Limits: this is not encryption and not reversible, since the original order is never stored. Only A to Z letters shuffle, empty input returns empty output, and spaces, punctuation and line breaks stay exactly where they were in the original text."],
 cheat:[{t:"Behaviour by option",c:["Option","Effect"],r:[["Keep ends ticked (default)","First and last letters fixed"],["Keep ends unticked","All letters shuffle"],["Words under 3 letters","Never change"],["Punctuation and spaces","Stay in place"]]},
  {t:"Scramble siblings",c:["Goal","Use"],r:[["Letters inside words","This tool"],["Whole lines in random order","Shuffle Lines"],["Playful word endings","Pig Latin Translator"],["Shifted-letter code","Caesar / ROT Cipher"]]}],
 faq:[["Is the shuffle reversible afterwards?","No. The original letter order is not stored anywhere, and each run draws a fresh random arrangement. Keep your plain sentence if you might need it again, and treat the scrambled version as a one-way puzzle or post decoration."],
  ["Why do some words refuse to shuffle?","Words containing an inner apostrophe, hyphen, accent or digit, such as don't, well-known, naïve or abc123, are not recognised as a single run of plain letters, so they pass through untouched. Removing those characters lets the remaining letters scramble."],
  ["What does keeping first and last letters do?","It fixes the opening and closing letter of each word and shuffles only the middle, which keeps most words readable at a glance. Unticking it shuffles every letter, making the same sentence noticeably harder to decode by eye."],
  ["Why did my text come back unchanged?","Random shuffling can land on the original order, and short words have very few possible arrangements, so an unchanged result is normal now and then. Press Run again for a new arrangement, and copy any version you want to keep."],
  ["Shuffle Letters or Shuffle Lines for a draw?","Use Shuffle Lines for draws, raffles and sampling, because whole entries move as units. Shuffle Letters only scrambles inside words while order stays fixed, which suits puzzles and playful posts rather than picking winners fairly."]],
 related:["shuffle-lines","pig-latin","caesar","glitch-text"]
};

TOOL_DOCS["dup-words"]={
 lead:"Find over-used words and accidental repeats such as 'the the', with counts and percentages for the most repeated words and a separate list of back-to-back doubles. There are no settings.",
 steps:["Paste a draft, article or document section.","Press Run to count every word.","Fix the accidental doubles first, then look at the most repeated words for rewording."],
 tips:["Worked example: a twenty-word note about boxes, tape and a depot reports 20 words, 11 unique and 4 repeated, led by 'the' at 5 uses and 25.0%, then boxes and tape at 3 each. Its doubles list catches 'tape tape' where one sentence ends and the next begins.",
  "Read the two sections as different problems: doubles are plain mistakes to delete, while the most repeated list shows vocabulary you lean on. Percentages are shares of all words counted, so they steady out as the pasted text gets longer.",
  "Paste a whole section rather than a single sentence for a fair picture. In short text every repeat looms large in percentage terms, while a few hundred words reveal the terms a reader will actually notice echoing through the piece."],
 traps:["Symptom: 'the' and 'and' top the most repeated list and bury your real terms. Cause: common words are counted like any other, with no stopword filtering. Fix: read past the small connecting words to the first content word, which is where the editing signal starts.",
  "Symptom: 'café café' is counted as 'caf' twice, 'well-known' splits into well and known, and 42 counts as a word. Cause: only A to Z letters, digits and apostrophes form words, so accents act as boundaries. Fix: expect accented and hyphenated terms to report under their plain fragments.",
  "Symptom: a double is flagged across a sentence boundary, as in 'end. End', and 'the the the' is listed only once. Cause: punctuation is ignored when comparing neighbours, and the doubles list de-duplicates each pair without showing how often it occurred. Fix: search the draft for each flagged pair to find every instance.",
  "Symptom: tied words appear in an order that is not alphabetical, such as 42 before caf, well and known at two uses each. Cause: sorting is by count alone, so ties keep an internal order rather than A to Z. Fix: treat tied counts as equal and do not read meaning into their sequence.",
  "Limits: only the top 20 repeated words are shown, matching is case-insensitive, and there is no stemming, so box and boxes count separately. Text with no A to Z letters or digits errors with 'Paste some text first.', and repeated phrases need the sibling phrase finder."],
 cheat:[{t:"Output sections",c:["Section","Meaning"],r:[["Header","Total words, unique words, repeated count"],["Most repeated","Top 20 repeats with count and share"],["Accidental doubles","Same word twice in a row, each pair once"]]},
  {t:"Repetition siblings",c:["Question","Use"],r:[["Repeated words and doubles","This tool"],["Repeated phrases","Repeated Phrase Finder"],["Full ranked frequencies","Word Frequency Counter"],["Vocabulary statistics","Text Analyzer"]]}],
 faq:[["Is the counting case-sensitive?","No. The text is lower-cased before counting, so The, the and THE merge into one entry, which is also how a double across a sentence boundary gets caught. Capitalised names and ordinary words with the same spelling will merge too."],
  ["Why does 'the' always top the repeated list?","Common connecting words are counted with no stopword list, so in ordinary prose 'the' naturally leads. Skip past those small words to the first real term, because that is the repetition a reader notices and an editor can fix."],
  ["Why is a double flagged across two sentences?","Punctuation is stripped before neighbours are compared, so a sentence ending in 'tape' followed by one starting 'Tape' reads as the same word twice in a row. It is worth checking, since that seam often hides a genuine editing slip."],
  ["How many repeated words does it show?","The most repeated section lists at most 20 words, each with its count and percentage of all words, while the header still reports how many repeated words exist in total. The doubles section lists each distinct pair once, however often it occurs."],
  ["Duplicate Word Finder or Repeated Phrase Finder?","Use this tool for single over-used words and accidental doubles such as 'the the'. Use Repeated Phrase Finder when the echo is longer, such as a three-word boilerplate phrase copied through a proposal, since it reports phrases of two to four words."]],
 related:["repeat-phrases","word-frequency","text-analyzer","readability"]
};

TOOL_DOCS["repeat-phrases"]={
 lead:"Find phrases of two to four words that appear more than once in a pasted text, longest first with their counts, so boilerplate, verbal tics and copy-paste seams stand out before you publish.",
 steps:["Paste a longer text, such as a proposal, post or document draft.","Press Run.","Review the repeated phrases and their counts, then reword the ones that were not deliberate."],
 tips:["Worked example: the sample text about a data team returns 'Repeated phrases (7)', headed by \"time and again the\" at 2 times and \"and again the data\" at 2 times, then \"the data team\" and \"the data platform\" at 2 times each, with \"the data\" at 4 times and \"time and\" and \"data platform\" at 3 times each.",
  "Case and punctuation do not hide repeats: 'Well-known facts: WELL known facts! well-known facts again.' returns \"well known facts\" at 3 times, because hyphens split words and everything is lowercased before counting. Paste the raw draft; no tidying is needed first.",
  "Run it over proposals and long documents to catch copy-paste seams, where a paragraph pasted twice repeats whole four-word runs. Deliberate boilerplate, such as a product name or a legal phrase, will also appear, so judge each line before rewording."],
 traps:["Symptom: the error beginning 'Paste a longer text'. Cause: fewer than four words were found, so no phrase can repeat. Fix: paste at least a few sentences of real text.",
  "Symptom: accented words come back clipped, so a word ending in an accented letter returns as 'caf' with that letter dropped. Cause: only plain a to z letters, digits and apostrophes count as word characters, so other letters act as separators. Fix: expect shortened tokens in non-English text and read counts with that in mind.",
  "Symptom: a short phrase you know repeats is missing from the list. Cause: a shorter phrase is hidden when a longer kept phrase contains it with the same count, keeping the output readable. Fix: reword the longer phrase and rerun to surface what sits underneath.",
  "Symptom: the header counts more phrases than the lines shown, such as 77 in the header over 25 lines. Cause: only the first 25 phrases are printed, longest first. Fix: fix the top repeats and rerun; shorter ones surface as the list shrinks.",
  "Limits: counts overlap, so 'a a a a a' reports the four-word run 2 times, the three-word run 3 times and the pair 4 times. Single repeated words are not listed at all; use the duplicate-words tool for those."],
 cheat:[{t:"Rules",c:["Item","Value"],r:[["Phrase length","2 to 4 words"],["Minimum repeats","2"],["Order","Longest first, then highest count"],["Shown","First 25, header counts all found"]]},
  {t:"How words are read",c:["Input","Treated as"],r:[["Uppercase letters","Lowercased before counting"],["Hyphens and punctuation","Word separators"],["Apostrophes and digits","Part of the word, as in don't or 2024"],["Accented letters","Separators, which can clip words"]]}],
 faq:[["Why do I not see some short phrases I expected?","A shorter phrase is hidden when a longer phrase containing it has exactly the same count, because the longer line already tells the story. If the counts differ, both can appear, as the sample shows with \"the data\" listed beside longer phrases."],
  ["Does capitalisation affect the counts?","No. The whole text is lowercased before phrases are counted, so a phrase opening a sentence and the same phrase mid-sentence count together. The printed phrases are therefore always lowercase, whatever the original looked like."],
  ["How are numbers and apostrophes handled?","Digits and apostrophes stay inside words, so a repeated \"don't stop 2024\" is found as a phrase in its own right. Other punctuation, including hyphens and commas, simply separates words and never appears in the printed phrases."],
  ["What does the number in the header mean?","It is the total count of repeated phrases found after shorter duplicates are hidden, while at most 25 lines are printed below it. A header well above 25 means heavy repetition; fix the longest phrases first and run the tool again."],
  ["Will it flag single repeated words?","No. Only phrases of two, three and four words are counted, so a single overused word never appears. Pair this tool with a duplicate-words or word-frequency check when you suspect one word, rather than a phrase, is doing the repeating."]],
 related:["dup-words","word-frequency","text-analyzer","readability"],
 compare:[["Stackpile vs IT-Tools","vs-it-tools"]]
};

TOOL_DOCS["fancy-plain"]={
 lead:"Turn Unicode-styled text such as bold, script, bubble, small caps and monospace back into plain letters you can search, sort and paste into a spreadsheet, with nothing to configure.",
 steps:["Paste the styled text copied from a post, bio or heading.","Press Run to map styled characters back to plain letters.","Copy the plain text above the footer note."],
 tips:["Worked example: '𝐃𝐚𝐭𝐚 𝐄𝐧𝐠𝐢𝐧𝐞𝐞𝐫 𝒽𝒾𝓇𝒾𝓃ℊ 𝓃ℴ𝓌' returns 'Data Engineer hiring now', with the bold and script styles both folded to ordinary letters. A footer note follows, explaining that anything without a plain equivalent was left as it was.",
  "Bubble and small caps fold too: 'Ⓑⓤⓑⓑⓛⓔ ⑦⓪⑩ sᴍᴀʟʟ' returns 'Bubble 70⑩ small', where the circled seven and zero become digits but the circled ten stays styled. Strikethrough combining lines are also removed, so crossed-out words come back clean.",
  "Use it before filing styled text anywhere searchable: a spreadsheet, a document, a form or a search box. Keep the styled original if the decoration matters, because the conversion is one-way and the plain version carries no hint of the original style."],
 traps:["Symptom: upside-down text and fullwidth letters such as 'ＡＢＣ' come back unchanged. Cause: only mathematical alphanumeric styles, circled letters and digits, small caps and strikethrough marks are mapped. Fix: retype short upside-down lines by hand, since word order would need reversing as well.",
  "Symptom: circled numbers above nine, such as ⑩, stay styled while ⑦ and ⓪ become 7 and 0. Cause: single circled digits have a mapping and the two-digit circled forms do not. Fix: replace those few characters manually after converting the rest of the line.",
  "Symptom: a small-caps x stays as 'ˣ' while neighbouring small caps fold to plain letters. Cause: the small caps map has no entry for x, though w, y and z are covered. Fix: swap that one character by hand, or accept it in otherwise plain text.",
  "Symptom: glitch text keeps its stacked marks after conversion. Cause: only the strikethrough combining line is removed; other combining marks are left in place. Fix: run glitched text through the accents cleanup in Remove Punctuation and Accents, which strips combining marks generally.",
  "Limits: empty input returns only the footer note, and anything without a plain equivalent is left exactly as pasted, including emoji and most symbols. Script exception letters such as ℬ and ℯ do map, but the tool never reverses word order or guesses at unmapped styles."],
 cheat:[{t:"Styles handled",c:["Style","Example result"],r:[["Bold and italic maths letters","Plain A to Z and a to z"],["Script, including ℬ ℯ ℴ","B, e, o and friends"],["Bubble letters","Ⓑⓤⓑⓑⓛⓔ becomes Bubble"],["Small caps","sᴍᴀʟʟ becomes small"],["Strikethrough","Combining line removed"]]},
  {t:"Not handled, and siblings",c:["Input","Route"],r:[["Upside-down text","Retype by hand"],["Fullwidth letters","Left unchanged here"],["Glitch marks","Remove Punctuation and Accents"],["Make styled text","Fancy Text Generator"],["Identify a character","Unicode Character Inspector"]]}],
 faq:[["Why convert styled text back to plain letters?","Styled characters are mathematical symbols and look-alikes, not ordinary letters, so search, sorting and spreadsheet formulas miss them. Converting restores real letters that every tool can find, while the visual style is lost, so keep the original if decoration matters."],
  ["Why does upside-down text stay upside down?","Upside-down characters have no entry in the mapping, and converting them would also require reversing the whole string to restore reading order. Short lines are quickest to retype, while bold, script, bubble and small caps convert automatically here."],
  ["Why did a circled ten not become 10?","Single circled digits from ⓪ to ⑨ map to plain digits, but circled forms for ten and above are separate characters with no mapping in this tool. They pass through unchanged, so replace those few by hand after converting."],
  ["What is the note under the converted text?","It states that styled characters were mapped back to plain ASCII and anything without a plain equivalent was left as it was. Copy only the converted text above that note when pasting into a document, form or spreadsheet cell."],
  ["Fancy to Plain or the accents scrub for cleanup?","Use Fancy to Plain when the problem is styled letters such as bold, script or bubble shapes. Use the accents cleanup in Remove Punctuation and Accents when the problem is combining marks, including glitch stacks and accented letters that must fold."]],
 related:["fancy-text","glitch-text","text-scrub","unicode-inspector"],
 compare:[["Stackpile vs IT-Tools","vs-it-tools"]]
};

TOOL_DOCS["revenue-calc"]={
 lead:"Project monthly revenue at a steady growth rate and see each month with a cumulative total and the final month compared with today. The fields start at 500000 rupees, 5 percent monthly growth and 12 months.",
 steps:["Enter current monthly revenue, monthly growth percent and months to project.","Press Run to build the month-by-month projection.","Read Month 0 as today, then each projected month, the cumulative total and the final month."],
 tips:["Worked example: current revenue 200000 rupees at 10 percent monthly growth for 3 months returns Month 1 at ₹2,20,000, Month 2 at ₹2,42,000 and Month 3 at ₹2,66,200. The projected total over the 3 months is ₹7,28,200, with the final month 33.1 percent above today.",
  "Remember the rate is monthly, so it compounds hard: the default 500000 rupees at 5 percent for 12 months reaches ₹8,97,928 in Month 12, which is 79.6 percent above today, with ₹83,56,491 projected across the year. Run low, medium and high cases before quoting any of them.",
  "Month 0 is shown for reference but excluded from the total, which sums Months 1 to n only. Compare the cumulative total for cash planning against the final month figure for run-rate, since they answer different questions in a forecast."],
 traps:["Symptom: asking for 99 months returns 36, 3.9 months returns 3, and 0 or blank months returns 12 rather than 1. Cause: months are truncated to a whole number, capped at 36, and a zero or blank value falls back to the default 12. Fix: type a whole number from 1 to 36 and check the total line wording.",
  "Symptom: blank or zero current revenue errors with 'Enter the current monthly revenue.', yet a negative revenue projects happily into negative months. Cause: only a zero value is rejected, and the field minimum is not enforced by the calculation. Fix: sanity-check the sign yourself, especially after pasting figures.",
  "Symptom: shrinking revenue is described as '-19.0% above today' after two months at minus 10 percent. Cause: the final line always uses the words 'above today', even when the percentage is negative. Fix: read a negative percentage as below today, whatever the wording says.",
  "Symptom: adding the displayed months by hand can disagree with the total by a rupee, as with 1000 rupees at 0.7 percent for 6 months. Cause: each month and the total are rounded separately from unrounded values. Fix: quote the total line as printed rather than re-adding rounded months.",
  "Limits: a steady rate ignores churn, seasonality, pricing changes, costs and tax, so the output is a planning estimate, not financial advice or a promise. Blank growth counts as zero and the final line then reads 'no growth applied' instead of a percentage."],
 cheat:[{t:"Formulas used",c:["Term","Formula"],r:[["Month m revenue","Now x (1 + g)^m"],["Projected total","Sum of Months 1 to n"],["Final versus today","(Final / Now - 1) x 100 percent"],["Month 0","Today, excluded from total"]]},
  {t:"Reading the projection",c:["Question","Figure to use"],r:[["Cash over the period","Projected total"],["Run-rate at the end","Final month"],["Growth already achieved","CAGR Calculator"],["Covering fixed costs","Break-even Calculator"]]}],
 faq:[["Is Month 0 included in the projected total?","No. Month 0 is today's revenue shown as the starting point, and the total sums only the projected Months 1 to n. In the worked example that gives ₹7,28,200 across three months, without double-counting the current month."],
  ["Is the growth rate monthly or annual?","Monthly, and it compounds every month, so 5 percent monthly growth lifts revenue 79.6 percent over twelve months, not 60 percent. Divide an annual ambition down to a monthly rate before entering it, or the projection will overshoot badly."],
  ["What are the limits on months projected?","The horizon is capped at 36 months, fractional months are truncated, and entering 0 or leaving the field blank falls back to 12 months. The total line states the months actually used, so check that wording after every run."],
  ["Can I model shrinking revenue with negative growth?","Yes. A negative monthly rate compounds downwards month by month, and the final line reports a negative percentage, although its wording still says 'above today'. Read that figure as the drop below today's revenue over the chosen horizon."],
  ["Revenue Calculator or CAGR Calculator for growth?","Use this calculator to project future months from today's revenue at an assumed steady rate. Use CAGR when you have a start and end value from history and want the smoothed annual growth rate that connects them."]],
 related:["cagr","breakeven","conversion-rate","ad-metrics"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["conversion-rate"]={
 lead:"Calculate a conversion rate from visitors and conversions, see the non-converting share, and work out what a target rate needs. The fields start at 10000 visitors, 240 conversions and a 4 percent target.",
 steps:["Enter Visitors, Conversions and a Target rate. Set the target to 0 to hide the target lines.","Press Run to calculate the rate.","Read the rate, the non-converting visitors and the two target comparisons."],
 tips:["Worked example: 8000 visitors and 200 conversions give a conversion rate of 2.50 percent, with 7,800 non-converting visitors at 97.50 percent. Against a 3.5 percent target, the output asks for 280 conversions, shown as '(+80 more than now' with its closing bracket missing.",
  "Use visitors and conversions from the same period and source, or the rate mixes two different funnels. Compare the result against your own history for that page or campaign before chasing published benchmarks, which rarely share your traffic mix or offer.",
  "Read the second target line carefully: its 5,715 visitors is the traffic at which the same 200 conversions would equal 3.5 percent. It is not the traffic needed at your current 2.50 percent rate, which would simply reproduce today's rate at larger volume."],
 traps:["Symptom: blank or zero visitors errors with 'Enter the visitor count.', while blank conversions count as zero and a blank, zero or negative target hides both target lines. Cause: only visitors are validated. Fix: fill every field deliberately, and treat a missing target section as a zero target rather than a failure.",
  "Symptom: 1200 conversions from 1000 visitors reports 120.00 percent and minus 200 non-converting visitors. Cause: nothing checks that conversions cannot exceed visitors, which happens with repeat conversions or mismatched periods. Fix: align the counting window and decide whether repeat conversions belong in the numerator.",
  "Symptom: the target line ends mid-bracket, as in '(+80 more than now' or '(already there'. Cause: the printed line never closes that parenthesis. Fix: add the closing bracket yourself if you copy the line into a report or slide for other people.",
  "Symptom: fractional people are accepted, so 1000.5 visitors and 10.5 conversions report needing '+10.5 more than now'. Cause: the fields parse decimals and only the needed-conversions figure is rounded up. Fix: round people to whole numbers before entering, and round any fractional shortfall up yourself.",
  "Limits: this is a single rate with no confidence interval, significance test or traffic-quality adjustment, and target maths assumes the same traffic or the same conversions as labelled. For click and spend metrics such as CTR, CPC and ROAS, use the Ad Metrics Calculator instead."],
 cheat:[{t:"Formulas used",c:["Term","Formula"],r:[["Conversion rate","Conversions / Visitors x 100"],["Non-converting visitors","Visitors - Conversions"],["Conversions for target","Visitors x Target percent / 100, rounded up"],["Visitors for same conversions at target","Conversions / (Target percent / 100), rounded up"]]},
  {t:"Funnel siblings",c:["Question","Use"],r:[["Visitors to conversions","This tool"],["CTR, CPC, CPM, ROAS","Ad Metrics Calculator"],["Revenue projection","Revenue Calculator"],["Return on spend","ROI Calculator"]]}],
 faq:[["What does the worked example rate mean in practice?","Two hundred conversions from eight thousand visitors is 2.50 percent, meaning roughly one in forty visitors converted and 7,800 did not. Against a 3.5 percent target at the same traffic, eighty more conversions would close the gap."],
  ["How many conversions does my target rate need?","Multiply visitors by the target percentage and round up, which the first target line does for you. At 8000 visitors and a 3.5 percent target that is 280 conversions, compared against your current count to show the shortfall or surplus."],
  ["What does the visitors-needed line actually calculate?","It divides your current conversions by the target rate, giving the traffic at which those same conversions would hit the target percentage. Despite its wording, it does not hold your current rate fixed, so read it as a traffic-shrink comparison."],
  ["Why can the rate exceed one hundred percent?","Nothing stops conversions exceeding visitors, which occurs with repeat purchases, multiple sign-ups per session or mismatched date ranges. The non-converting figure then goes negative, signalling that the two inputs are not counting the same funnel."],
  ["Conversion Rate or Ad Metrics for campaign numbers?","Use Conversion Rate for the funnel step from visitors or sessions to conversions, including target planning. Use Ad Metrics when the inputs are impressions, clicks and spend, and the answers needed are CTR, CPC, CPM or ROAS."]],
 related:["ad-metrics","revenue-calc","percentage","roi-calc"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["latex-busytex"]={
 lead:"Compile LaTeX to a real PDF with a genuine TeX Live engine, BusyTeX in WebAssembly, running in your browser tab. The first compile downloads about 130 MB of engine and packages; your document itself is never uploaded.",
 steps:["Write or paste the document in the main.tex box, which starts with a sample, and add a main.bib bibliography if needed.","Choose a Pipeline, starting on XeTeX, and a Bibliography pass, starting on Auto.","Press Compile to PDF and watch the status line and engine log.","View the compiled PDF in the preview, which is also staged as a document.pdf download. Use Stop engine to abandon a long compile."],
 tips:["Worked example: leave the prefilled Warehouse Cost Notes sample untouched, keep XeTeX and Bibliography Auto with an empty .bib box, and press Compile. The status reads 'Starting BusyTeX… first use downloads ~130 MB (engine + TeX Live packages); later compiles reuse the browser cache.' and the log begins fetching the worker.",
  "Choose the XeTeX pipeline for Unicode text and modern font handling, and PdfTeX for classic pdfLaTeX documents. Bibliography Auto runs the bibliography pass only when a .bib is given, On forces the pass, and Off skips it even when bibliography text is present.",
  "Do the first compile on a desktop browser and a decent connection, because the engine download and compile are heavy for a phone. For quick structure and maths checks with no download at all, draft in the LaTeX Editor live preview and compile here only for the final PDF."],
 traps:["Symptom: an empty box errors with 'Write a LaTeX document first.', and a document without a class errors with 'The document has no \\documentclass'. Cause: both checks run before any download, and the class check is a plain text search. Fix: include a real documentclass line, since one mentioned only in a comment passes the check and fails later in TeX.",
  "Symptom: the first compile stalls or fails with 'Could not start BusyTeX:' plus detail. Cause: about 130 MB of engine and TeX Live packages are fetched from busytex.github.io on first use, and a blocked or unreachable host stops everything. Fix: retry on a network that allows that host, or compile the .tex locally instead.",
  "Symptom: a package, image or included chapter file is reported missing in the log. Cause: only two files exist in the compile, main.tex and optionally main.bib, with packages limited to the bundled basic, recommended, extra and science sets. Fix: inline included text, drop external images, and check the log for the exact missing package.",
  "Symptom: pressing Stop engine during the initial worker fetch still lets the engine initialise moments later. Cause: Stop terminates a running worker, but the fetch already in flight completes and creates one. Fix: press Stop again once the engine is running; a compile that stalls for four minutes times out and stops itself.",
  "Limits: Bibliography On with an empty .bib box still requests a bibliography pass with no bibliography file, and Auto triggers on any .bib text even without a bibliography command. Each success replaces the preview and downloads document.pdf again, and a cleared browser cache means the big download repeats."],
 cheat:[{t:"Pipelines and bibliography",c:["Option","Use"],r:[["XeTeX + bibtex8 + dvipdfmx (default)","Unicode and modern fonts"],["PdfTeX + bibtex8","Classic pdfLaTeX documents"],["Bibliography Auto (default)","Pass runs when a .bib is given"],["Bibliography On / Off","Force the pass, or skip it"]]},
  {t:"Which LaTeX tool",c:["Job","Use"],r:[["Real PDF from TeX Live","This compiler"],["Light preview, no download","LaTeX Editor (Live Preview)"],["Escape symbols for LaTeX","LaTeX Escaper and Symbol Lookup"],["PDF from web content","HTML to PDF"]]}],
 faq:[["How big is the first download, and is it cached?","About 130 MB covering the BusyTeX WebAssembly engine and the TeX Live package sets, fetched once from busytex.github.io when you first press Compile. The browser caches it for later compiles, although clearing site data or private browsing can force a fresh download."],
  ["Is my document uploaded to a server?","No. The .tex and .bib text stay on your device and compile inside the browser tab. What crosses the network is the engine download from the BusyTeX project hosting, which is why the tool states that cost up front before you compile."],
  ["Can I stop a long compile?","Yes, with the Stop engine button, which terminates the worker so the next compile restarts it using cached downloads. Pressing Stop during the very first worker fetch may not cancel that fetch, so press it again once the engine is running."],
  ["When does the bibliography pass run?","On Auto it runs whenever the main.bib box contains text, On forces it even with an empty box, and Off skips it entirely. Match the setting to your document, because a forced pass without a bibliography file can add confusing log errors."],
  ["BusyTeX compiler or the LaTeX Editor preview?","Use the editor preview for fast drafting, structure and maths checks with no download. Use this compiler when you need a genuine TeX Live PDF with real packages and bibliography handling, accepting the first-compile download as the price."]],
 related:["latex-editor","latex-escape","markdown-editor","html-to-pdf"]
};

TOOL_DOCS["workflow-builder"]={
 lead:"Chain tools into one repeatable recipe and run it over a batch. Twenty-four step types cover PDF page work, stamps, finishing, final outputs and image steps; each step carries its own options, presets give you a starting chain, and workflows save in this browser or export as JSON.",
 steps:["Pick a preset or add steps one by one.","Set each step's options and order with the move buttons.","Add one file or a batch of PDFs or images.","Run, read the per-step log, and download results individually or as one ZIP.","Save the workflow in this browser, or export JSON to reuse or share it."],
 tips:["Page numbers can start at 0. Watermark and header text keeps characters such as accented letters and dashes, writes the rupee sign as Rs., and names any text the standard PDF fonts cannot draw instead of failing with a raw library error.","Merge is a batch step: put it first and every input PDF becomes one file for the later steps.","Split, PDF-to-images and extract-text produce final files, so they must be the last step.","One bad file never stops the batch — the log names the file, step and reason."],
 traps:["Compress here is a lossless re-save; scanned PDFs may barely shrink. Use Compress PDF for image recompression.","AI translate and summarise are not steps: those engines live in the AI tools with their own download and key consent."],
 cheat:[{t:"Step groups",c:["Group","Steps"],r:[["PDF pages","Merge, rotate, flip, keep/delete pages, reverse, resize"],["PDF stamps","Watermark, page numbers, header/footer"],["PDF finish","Metadata, flatten, compress"],["PDF output","Split, pages to images, extract text"],["Image","Resize, convert, greyscale, rotate, flip, watermark, border, strip metadata"]]}],
 faq:[["Can I share a workflow?","Yes — export it as JSON and send the file; importing it rebuilds the exact chain and options."],
 ["Where do saved workflows live?","Only in this browser's local storage, and only after you press Save. Export JSON to move one between devices."]],
 related:["pdf-merge","pdf-compress","batch-image","recipe-chainer"]};
TOOL_DOCS["text-handwriting"]={
 "lead": "Type, paste or dictate text and watch it written out by hand on paper, page by page, on this device. Seven styles — Caveat, Kalam and Patrick Hand are bundled open-licence fonts that download once when picked, the other four use device fonts — plus ink colours, five paper types, slant and messiness sliders, speak-to-type, and your own captured letters.",
 "steps": [
  "Type or paste your text, upload a .txt file, or press Speak and dictate it (your browser asks for microphone permission; read the privacy note under the button first). Line breaks and blank lines shape the pages.",
  "Pick one of the seven styles, an ink colour and a paper type. Bundled-font styles download their font once (40-132 KB) the first time you pick them.",
  "Tune slant, messiness, size and spacing while watching the live paginated preview.",
  "Optionally draw your own letters on the capture pad, starting with the most common ones.",
  "Tick Save my letters only if you want captured glyphs kept on this device between visits.",
  "Download the PDF for printing, or PNG pages for slides and messages."
 ],
 "tips": ["Speak uses your browser's speech recognition, not Stackpile's: in Chrome your voice is sent to Google's service to become text, and Stackpile never receives the audio. Pick the speak language first (English India/US/UK, Hindi, Telugu, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Urdu, Spanish, French, German); support varies by browser, and Firefox offers no recognition at all, which the tool says plainly. Interim words show as \u201cHearing:\u2026\u201d and only final words land in the box.","Caveat suits flowing pen letters, Kalam relaxed print (and Hindi, since its bundled subset carries Devanagari), Patrick Hand tidy notes. Bundled styles look identical on every device; the four device-font styles vary. Picking a style also sets its slant and messiness preset, which you can then tune.","Export your captured letters as JSON to back up or move devices, import them back (validated first, so a bad file never wipes your letters), or upload a .txt file instead of typing.","The handwriting styles and own-letter capture are Latin. Hindi, Tamil, Telugu, Arabic and other shaping scripts are drawn as whole words in your device font so letterforms stay joined, without per-letter jitter.",
  "Worked example: a fictional six-line birthday note on margin-ruled paper, ink dark blue, messiness near the middle of the slider. At zero messiness every repeated letter is identical and the page reads as a font. A moderate setting varies the letters enough to pass as a quick handwritten card, while the preview still lets you check every word is legible.",
  "Captured letters only replace characters you drew; the style covers the rest, so draw common letters, digits and punctuation first.",
  "Ruled and margin-ruled paper suit letters and homework. Grid and dotted suit notes. Plain suits cards.",
  "Short lines paginate more predictably than one long paragraph when you want a specific page break."
 ],
 "traps": [
  "Symptom: the same text looks different on a phone and a computer. Cause: the four device-font styles use handwriting fonts already on each device. Fix: pick Caveat, Kalam or Patrick Hand for an identical look everywhere, or export from the device whose preview you like; the preview is exactly what exports.","Symptom: a bundled style briefly renders in a different hand, or says it could not load. Cause: its font downloads once when first picked, and offline it cannot. Fix: wait a moment on first pick; if offline, a device font stands in and the note under the style picker says so — pick the style again when back online.","Symptom: Speak is disabled or stops with a permission/network message. Cause: the browser has no speech recognition, microphone permission was refused, or (Chrome) the recognition service needs a network connection. Fix: allow the microphone for this site, check the connection, try Chrome/Edge/Safari, or type — the status line names which of these happened.","Trap: dictation is not private in the way typing here is. Cause: recognition is the browser vendor's service (Chrome sends voice to Google). Fix: do not dictate anything you would not send to that vendor; type sensitive text instead. Stackpile itself never receives, sends or stores the audio.",
  "Symptom: a captured letter looks out of place. Cause: only that character changed, so its size and slant differ from neighbours. Fix: redraw it closer to the style size, or capture the whole alphabet for consistency.",
  "Symptom: text runs to more pages than expected. Cause: size and spacing multiply line height. Fix: reduce size first, then spacing, and watch the page count in the preview.",
  "Symptom: saved letters reappear on a shared device. Cause: Save my letters stores glyphs in this browser. Fix: untick it, and clear site data in Settings on shared machines.",
  "Limits: exported PDF pages are images of handwriting, so the text is not selectable. Keep your typed source if you may need to edit it."
 ],
 "cheat": [
  {
   "t": "Styles",
   "c": ["Style","Font source"],
   "r": [["Caveat / Kalam / Patrick Hand","Bundled OFL font, downloads once when picked; same everywhere (Kalam also Hindi)"],["Casual print / Flowing cursive / Neat school hand / Bold marker","Handwriting font already on your device; varies by device"]]
  },
  {
   "t": "Paper",
   "c": [
    "Paper",
    "Best for"
   ],
   "r": [
    [
     "Ruled / margin ruled",
     "Letters, homework, journal pages"
    ],
    [
     "Grid / dotted",
     "Notes, bullet-journal style"
    ],
    [
     "Plain",
     "Cards and free-form pages"
    ]
   ]
  },
  {
   "t": "Sliders",
   "c": [
    "Control",
    "Effect"
   ],
   "r": [
    [
     "Slant",
     "Leans letters left or right"
    ],
    [
     "Messiness",
     "Varies letter shapes and baseline"
    ],
    [
     "Size and spacing",
     "Page count and readability"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is my text uploaded?",
   "Typed or pasted text: no. Rendering happens on this device and nothing leaves the browser. Dictated text is the exception: speech recognition is your browser's service, and in Chrome your voice is sent to Google to become text. Stackpile never receives, sends or stores the audio — only the transcript your browser returns."
  ],
  [
   "Which styles look the same on every device?",
   "Caveat, Kalam and Patrick Hand. They are bundled open-licence fonts (SIL Open Font License 1.1) that download once, only when you pick the style. The other four styles use fonts already on your device and can vary."
  ],
  [
   "Can I dictate in Hindi, Telugu or Tamil?",
   "Pick the language in the Speak language list first. Whether it works depends on your browser's recognition service — Chrome supports the listed Indian languages, some browsers support fewer, and Firefox offers no recognition. The tool reports a rejected language instead of guessing."
  ],
  [
   "Do I have to draw every letter?",
   "No. Drawn glyphs replace only those characters and the chosen style covers everything else, including fallback for punctuation you skipped."
  ],
  [
   "Are saved letters private?",
   "They are stored in this browser only when you tick Save my letters, and Clear data in Settings removes them. Nothing is uploaded."
  ],
  [
   "Can I print the result?",
   "Yes. Download the PDF and print it; ruled and margin-ruled paper line up like a notebook page."
  ],
  [
   "Why is exported text not selectable?",
   "Pages are rendered as handwriting images. That is what makes the preview and the export identical."
  ]
 ],
 "related": [
  "pdf-handwriting",
  "handwriting-pdf",
  "pdf-stamp",
  "pdf-text"
 ]
};
TOOL_DOCS["pdf-handwriting"]={
 "lead": "Rewrite a PDF text layer by hand on your device. Reflow makes fresh handwritten pages from editable text; keep-design handwrites words where they sat and can keep the original embedded images and table lines in place. Seven styles (three bundled open-licence fonts), ink, paper, slant and messiness controls included.",
 "steps": [
  "Add a PDF. Its text layer is read on this device, nothing is uploaded.",
  "Choose Reflow for fresh pages, or Keep design to handwrite words where they sat. In Keep design, leave Keep original images and Keep table lines on to draw embedded pictures and table borders back in place, or untick them for text only.",
  "Read the extracted text and fix slips in the editable box before rendering.",
  "Pick one of the seven styles, ink and paper, then tune slant, messiness, size and spacing while watching the live preview. Caveat, Kalam and Patrick Hand download their bundled font once when first picked.",
  "Optionally draw your own letters on the capture pad so common characters use your hand.",
  "Download the PDF, or PNG pages for slides and messages."
 ],
 "tips": ["When a PDF loads, the status line counts the embedded images and table lines it found, so you know before exporting whether there is anything to keep. Keep-design draws them under the handwriting at their original position and size.","Export your captured letters as JSON to back up or move devices, import them back (validated first), or upload a .txt file to handwrite instead of a PDF.","PDFs longer than 30 pages are read up to page 30 and the tool says so. Shaping scripts are drawn as whole words so letterforms stay joined.",
  "Worked example: a two-page fictional worksheet with a title, three questions and blank answer lines. Keep-design keeps each question beside its answer space, so the handwritten copy still works as a worksheet. The same file in Reflow becomes continuous handwritten notes and the answer gaps disappear, which is better for revision notes and worse for printing to fill in.",
  "Keep-design suits forms, worksheets and labelled diagrams where position carries meaning.",
  "Reflow suits essays, letters and notes, and it is the mode where editing the extracted text first pays off most.",
  "A little messiness reads more human than none. Start near the middle of the slider and back off if words stop being legible.",
  "Draw the most common letters first on the capture pad. Characters you did not draw fall back to the chosen style."
 ],
 "traps": [
  "Symptom: the tool says there is no text to rewrite. Cause: the PDF is a scan, so pages are pictures with no text layer. Fix: run Handwriting to PDF or OCR first, then rewrite the recognised text.",
  "Symptom: keep-design output is missing some artwork. Cause: embedded raster images and table lines/rules are kept (toggles on), but vector artwork, shading, gradients and image masks are not carried over. Fix: check the found-count in the status line after loading; for vector-heavy pages keep the original beside the handwritten copy, or use Reflow for a clean text-only version.","Symptom: a kept image covers handwritten words, or sits slightly off. Cause: images are drawn at their original position and size, and handwriting can be larger than the typed text it replaced. Fix: reduce letter size, or untick Keep original images for that document.",
  "Symptom: words overlap in keep-design. Cause: the handwriting size is larger than the space the typed text occupied. Fix: reduce size, or switch that document to Reflow.",
  "Symptom: the style looks different on another device. Cause: four styles use handwriting fonts already on the device. Fix: pick Caveat, Kalam or Patrick Hand (bundled open-licence fonts) for an identical look, or judge by the preview on the device you export from; the preview is what exports.",
  "Limits: exported pages are images of handwriting, so the copy text is not selectable or searchable. Keep the original PDF when you need to search or copy text."
 ],
 "cheat": [
  {
   "t": "Layout choice",
   "c": [
    "Mode",
    "Result",
    "Best for"
   ],
   "r": [
    [
     "Reflow",
     "Fresh handwritten pages from editable text",
     "Essays, letters, notes"
    ],
    [
     "Keep design",
     "Words handwritten where they sat",
     "Worksheets, forms, labels"
    ]
   ]
  },
  {
   "t": "Before you export",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Extracted text read through",
     "Extraction slips get handwritten faithfully"
    ],
    [
     "Preview at full size",
     "Messiness can hide letter shapes"
    ],
    [
     "Page count",
     "Reflow repaginates, keep-design does not"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Does the PDF leave my device?",
   "No. The text layer is read locally and the handwriting is drawn locally in this tab."
  ],
  [
   "Why is there no text in my PDF?",
   "Scanned PDFs hold pictures of pages, not characters. Run OCR or Handwriting to PDF first, check the recognised text, then rewrite that."
  ],
  [
   "Can I fix words before they are handwritten?",
   "Yes in Reflow: the extracted text is editable, and the pages are laid out from exactly what the box says."
  ],
  [
   "Will images and tables survive keep-design?",
   "Embedded pictures and table lines can: leave Keep original images and Keep table lines & rules ticked and they are drawn back where they sat, under the handwriting. The status line counts what was found when the PDF loads. Vector artwork, shading and image masks are not reproduced, and Reflow layout is text-only by design."
  ],
  [
   "Is the exported text selectable?",
   "No. Handwritten pages export as images inside the PDF, or as PNG pages. Keep the original for searching and copying."
  ]
 ],
 "related": [
  "text-handwriting",
  "handwriting-pdf",
  "ocr",
  "pdf-text"
 ]
};
TOOL_DOCS["whiteboard"]={
 lead:"A 1280x800 whiteboard with pen, highlighter, eraser, shapes, arrows, text, sticky notes, image insert and a laser pointer, plus undo and redo when solo. Annotate a PDF page by page, export PNG or PDF, or open a collaboration room — presence, live cursors and chat over an encrypted peer-to-peer connection, with host approval for every joiner. Board contents never pass through our server.",
 steps:["Pick a tool, a Colour and a Stroke from 1 to 16.","Draw freely, drag out shapes, or type wording first and click the board to place text or a sticky note.","Optionally insert an image, or open a PDF background and move between pages, keeping marks per page.","Export Download PNG (this page) or Download PDF (all pages), and tick the keep box if the board should survive a revisit.","To draw together: press Create room, share the link, code or QR, and approve joiners by name. Guests use Ask to join. Presence, cursors, chat and the laser pointer then work live; rooms hold 8 people and expire after 15 minutes idle."],
 tips:["Worked example: at the default Stroke 4, the pen draws 4 px wide, the highlighter 20 px at 35 percent opacity, the eraser 28 px, placed text is 30 px, and an arrowhead is 22 px long.","Open a PDF to mark it up: up to 50 pages render as backgrounds, each page keeps its own marks, and Download PDF returns every page with background and annotations baked in as images.","Inserted images are centred and scaled to fit within 60 percent of the board, at most 768x480, and never enlarged. A fictional 2000x1000 image lands at 768x384, ready to draw over."],
 traps:["Symptom: clicking with Text or Sticky note places nothing. Cause: the wording box is empty, and the status line says to type the text in the box first. Fix: type, then click where it should sit.","Symptom: Undo stops working after changing page. Cause: switching pages clears the undo and redo stacks, and history is capped at 40 steps anyway. Fix: finish corrections on a page before moving on.","Symptom: a kept board returns without its PDF. Cause: the keep box stores annotations only, as its label warns. Fix: re-open the same PDF and the saved marks line up page by page again.","Symptom: a placed shape or note cannot be moved. Cause: everything is painted onto a raster layer, so there are no selectable objects. Fix: undo and redraw, or erase the area and place it again.","Limits: shapes are outlines rather than filled areas, and sticky notes always use the same pale yellow. In a room, undo is disabled so nobody can erase another person's marks — use the eraser on your own work. There is no relay, so some networks cannot connect directly; manual code exchange on the same Wi-Fi is the fallback."],
 cheat:[{"t":"Tools","c":["Tool","Behaviour"],"r":[["Pen / Highlighter","Freehand line; highlighter is 5x stroke at 35 percent opacity"],["Eraser","Removes marks at 7x stroke width"],["Rectangle / Ellipse / Line / Arrow","Drag to size an outline; arrow adds a filled head"],["Text / Sticky note","Type first, then click to place; wraps near 260 px"],["Laser pointer","Glowing dot for everyone in the room; leaves no mark"]]},{"t":"Collaboration","c":["Control","Behaviour"],"r":[["Create room","6-character code, link and QR; you approve every joiner"],["Ask to join","Code alone can ask; a # link is stronger"],["Room chat","Peer-to-peer, never stored"],["Manual connection","Offer/answer codes, no server at all"]]},{"t":"Saving and export","c":["Option","Result"],"r":[["Download PNG (this page)","1280x800 whiteboard-page-N.png"],["Download PDF (all pages)","whiteboard.pdf, every board or PDF page"],["Keep this board","Annotations stored in this browser only"],["Delete kept board","Removes the stored copy"]]}],
 faq:[["Can other people draw with me live?","Yes. Press Create room and share the link, 6-character code or QR; approve each joiner by name and you get presence, live cursors, chat and a laser pointer, up to 8 people. The board travels directly browser-to-browser, encrypted — our server only introduces you and never sees the board. Rooms expire after 15 minutes idle, and there is no relay, so a network that blocks peer-to-peer connections will fail honestly; manual code exchange needs no server at all."],["Is my drawing saved automatically?","Only if you tick 'Keep this board in this browser'. Then annotations are stored locally on this device and restored on your next visit. Unticked, leaving the page loses the board, so export anything you want to keep."],["Can I annotate a PDF or an image?","Yes. PDF background renders up to 50 pages behind the board with separate marks per page, and Insert image places a picture in the centre scaled to fit. Both stay on your device; nothing is uploaded."],["How far back does undo go?","Solo: up to 40 steps on the current page, with redo alongside; changing page clears both stacks. In a collaboration room undo is disabled on purpose, so nobody can wipe another person's marks — erase your own instead."],["What size is the exported PNG?","Always 1280x800 pixels, whatever your screen size, named whiteboard-page-1.png and so on. The PDF export uses the same 8:5 shape per page, with each page rendered as a baked-in image."]],
 related:["p2p-share","photo-editor","screenshot-studio","img-caption"],
 compare:[["Stackpile vs IT-Tools","vs-it-tools"]]
};
TOOL_DOCS["thumbnail-outline"]={
 "lead": "Cut out a subject with on-device background removal, wrap it in a bold outline and frame it as a thumbnail, with background choices, a styled label and framed exports. Not the thumb-impression sheet tool.",
 "steps": [
  "Add an image. Remove its background with the on-device model, or use existing transparency from a PNG with no download.",
  "Set outline thickness and colour and watch the live preview on the checkerboard or your background.",
  "Pick a transparent, solid or gradient background.",
  "Add a text label, then tune its size, colour and position.",
  "Set subject size in the frame so the label has room.",
  "Export at original size, or a framed size such as 1280x720."
 ],
 "tips": [
  "Worked example: a fictional product photo on a cluttered desk. Background removal cuts the product out, a thick white outline separates it from a gradient backdrop, the label sits at the bottom, and subject size near 88 percent leaves breathing room. Exported at 1280x720 it drops straight into a video thumbnail slot without another resize.",
  "Gradient backgrounds make pale subjects pop without a photo backdrop.",
  "Subject size around 85 to 92 percent leaves room for the label without shrinking the subject into a corner.",
  "A transparent export suits compositing over your own backdrop later; framed solid exports suit direct upload."
 ],
 "traps": [
  "Symptom: hair and fur edges fringe. Cause: edges are only as clean as a 4.6 MB on-device model can make them. Fix: a thicker outline hides much of the fringe, and a plain original background cuts cleaner than a busy one.",
  "Symptom: the framed export has no backdrop. Cause: transparent was chosen, and transparent stays transparent. Fix: pick solid or gradient if the platform needs a backdrop.",
  "Symptom: the label covers the subject. Cause: subject size is too large for the frame, or label position overlaps. Fix: reduce subject size or move the label.",
  "Symptom: this is not the thumb-impression tool. Cause: two tools have similar names. Fix: Thumbmark Maker makes printable impression sheets for forms; this tool makes outlined thumbnail cut-outs.",
  "Limits: the model downloads once when you press the button, never just by opening the tool, and the cut-out itself runs on this device."
 ],
 "cheat": [
  {
   "t": "Framed sizes",
   "c": [
    "Size",
    "Use"
   ],
   "r": [
    [
     "1280x720",
     "Video thumbnail"
    ],
    [
     "1920x1080",
     "Full HD frame"
    ],
    [
     "1080x1080",
     "Square post"
    ],
    [
     "1080x1920",
     "Vertical story"
    ]
   ]
  },
  {
   "t": "Background",
   "c": [
    "Choice",
    "Result"
   ],
   "r": [
    [
     "Transparent",
     "Composite later"
    ],
    [
     "Solid",
     "Direct upload"
    ],
    [
     "Gradient",
     "Pale subjects pop"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is my photo uploaded?",
   "No. The model downloads once when you press the button and the cut-out runs on this device."
  ],
  [
   "Can I skip the model download?",
   "Yes, if your image already has transparency, such as a cut-out PNG. Its alpha is used directly."
  ],
  [
   "What sizes can I export?",
   "Original size, plus framed sizes including 1280x720, 1920x1080, square and vertical. The export list in the tool is the exact set."
  ],
  [
   "Can I style the text label?",
   "Yes. Label text, size, colour and position are controls in the tool, previewed live."
  ],
  [
   "Is this the Thumbmark tool?",
   "No. Thumbmark Maker generates printable thumb-impression sheets. This tool outlines a cut-out subject for thumbnails. Both names stay as they are."
  ]
 ],
 "related": [
  "ai-bgremove",
  "image-resize",
  "meme-generator",
  "thumbmark"
 ]
};
