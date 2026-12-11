"use strict";
var TOOL_DOCS=window.TOOL_DOCS||{};

/* ---------- Social & Marketing, basics ---------- */
TOOL_DOCS["utm"]={
 lead:"Build a campaign URL by adding utm_source, utm_medium and utm_campaign parameters to a base link, so analytics can attribute traffic to a post, newsletter or ad.",
 steps:["Enter the Base URL.","Fill Source (where the link is posted), Medium (the channel type) and Campaign (the initiative name).","Press Run and copy the tagged URL."],
 tips:[
  "Worked example: base https://shop.example.test/spring?ref=poster with Source 'Spring Sale', Medium 'Email Newsletter' and Campaign left blank gives exactly https://shop.example.test/spring?ref=poster&utm_source=spring-sale&utm_medium=email-newsletter because the existing query string makes the tool join with & and the empty campaign is omitted.",
  "Pick one naming convention for source and medium and reuse it everywhere, so reports do not split one channel into linkedin, LinkedIn and li.",
  "Use Source for the exact placement, Medium for the broad channel family, and Campaign for the push or offer, then keep those meanings fixed across every link you tag."],
 traps:[
  "Symptom: Run fails with 'Enter a base URL.' Cause: the Base URL box is empty or only spaces. Fix: paste the full destination address first, then fill the three tag boxes.",
  "Symptom: the result carries utm_source twice, as in ?utm_source=old&utm_source=new-source. Cause: the base link already had tags and nothing removes them. Fix: strip old utm parameters from the base URL before tagging it again.",
  "Symptom: tags land after a # fragment, giving /a#sizes?utm_source=poster, which analytics may never see. Cause: the tool appends at the very end of the text. Fix: move the fragment after the query string yourself, or drop it from the base link.",
  "Symptom: 'Spring Sale' turns into spring-sale and a&b=c becomes a%26b%3Dc. Cause: values are lowercased, spaces become hyphens, then the rest is URL-encoded. Fix: expect that spelling in reports and search for the encoded form.",
  "Limit: only source, medium and campaign are built. There is no utm_term or utm_content box, and the base address itself is never checked, so a typo in the domain passes straight through."],
 cheat:[{t:"The three parameters this tool builds",c:["Parameter","Meaning","Example"],r:[["utm_source","Where the click comes from","linkedin"],["utm_medium","Type of channel","social"],["utm_campaign","Campaign or initiative name","spring-launch"]]},
  {t:"How each value is cleaned",c:["You type","You get"],r:[["Spring Sale","spring-sale"],["Email Newsletter","email-newsletter"],["a&b=c","a%26b%3Dc"],["blank box","parameter omitted"]]}],
 faq:[
  ["Which box should hold what?","Source names the exact place, such as a newsletter or a partner site. Medium names the channel family, like email or social. Campaign names the push itself. Keeping those three roles steady makes later comparisons in analytics trustworthy."],
  ["Can I leave a box empty?","Yes. Any box left blank is simply left out of the finished link, with no empty parameter behind. Tagging with source alone still works, although adding medium and campaign usually makes the traffic far easier to group later."],
  ["Why did my capital letters disappear?","The builder lowercases every value and swaps spaces for hyphens before encoding it. That is deliberate: spring-sale and Spring Sale would otherwise count as two different campaigns in most reports, splitting one push into two rows."],
  ["Should internal links carry these tags?","No. Tagging links inside your own site can overwrite the original source that brought the visitor in, so a returning reader looks like fresh campaign traffic. Reserve UTM tags for links you place outside your own pages."],
  ["Does the tool check that the link works?","No, it only assembles text and never visits the address. Open the finished URL once yourself before publishing, especially when the base link already had a query string or a fragment, to confirm the page loads as expected."]],
 related:["og-tags","hashtags","whatsapp-link","url-codec"]
};

TOOL_DOCS["post-counter"]={
 lead:"Count the characters in a draft and compare the total against the limits this tool uses for X, LinkedIn, Instagram and Threads.",
 steps:["Paste or type your draft in Input.","Press Run.","Read the used and remaining count for each platform, or how many characters you are over."],
 tips:[
  "Worked example: 'Mira sells handmade notebooks at the spring fair this weekend.' reports X / Twitter: 62 / 280 (218 left), LinkedIn post: 62 / 3000 (2938 left), Instagram caption: 62 / 2200 (2138 left) and Threads post: 62 / 500 (438 left).",
  "Trim against the tightest platform you actually plan to post on, which is usually X at 280, then reuse the same text elsewhere without recounting.",
  "Put the key message in the opening line, since feeds fold long posts behind a see-more link even when the full text fits the limit."],
 traps:[
  "Symptom: a line ends in '(1 OVER)' in capitals. Cause: the draft is one character past that platform limit, for example 281 characters against the X limit of 280. Fix: cut at least that many characters and run it again.",
  "Symptom: ten thumbs-up emoji plus a short link already count as 58. Cause: the tool measures raw string length, and each such emoji takes two units. Fix: leave spare room when a draft is heavy with emoji or symbols.",
  "Symptom: the platform accepts a post this tool flagged, or rejects one it passed. Cause: platforms apply their own counting for links and emoji. Fix: treat the result as a close estimate and confirm borderline drafts in the real composer.",
  "Symptom: an empty box still returns four lines of zeros. Cause: there is no empty-input check. Fix: if every line reads 0, your paste did not land, so paste the draft again.",
  "Limit: the four limits are fixed numbers baked into the tool (280, 3000, 2200, 500). Platforms change theirs, and premium or verified accounts may allow more, so verify before relying on a tight fit."],
 cheat:[{t:"Limits used by this tool",c:["Platform","Limit (characters)"],r:[["X / Twitter","280"],["LinkedIn post","3000"],["Instagram caption","2200"],["Threads post","500"]]},
  {t:"Reading the result",c:["Ending","Meaning"],r:[["(218 left)","Room to spare on that platform"],["(1 OVER)","One character past the limit"],["0 / 280","Nothing was counted, check the paste"]]}],
 faq:[
  ["Why does the platform count differ from the tool?","This checker measures plain string length, while platforms weigh links, emoji and some symbols by their own rules. A long URL may count as a fixed short length there. Leave a small margin instead of filling a post to the last character."],
  ["Are spaces and line breaks counted?","Yes, every character in the box counts, including spaces, punctuation and line breaks between paragraphs. If a draft is just over a limit, removing a blank line or a trailing space can be enough to bring it back under."],
  ["Which limit should I write to?","Write to the smallest limit among the places you will post the same text. A draft that fits X at 280 characters fits Threads, Instagram and LinkedIn too, so one pass here covers all four destinations at once."],
  ["Does it count hashtags or mentions specially?","No, a hashtag or mention counts as its ordinary characters, hash sign and all. Nothing is weighted or excluded, which keeps the maths simple but means platform totals can drift a little on tag-heavy posts."],
  ["Can I check several drafts at once?","Not in one run, because the whole box is counted as a single draft. Paste one version, note the four lines, then replace it with the next version. For splitting one long text into posts, use Thread Splitter instead."]],
 related:["thread-splitter","yt-title","caption-formatter","text-counters"]
};

TOOL_DOCS["bytes"]={
 lead:"Convert a size given in bytes into KB, MB, GB and TB, showing the decimal 1000-based values and the binary KiB, MiB, GiB and TiB values side by side.",
 steps:["Enter a size in bytes, for example 1073741824. Commas are ignored.","Press Run.","Compare the decimal units with the binary units on each line."],
 tips:["Worked example: entering 1500000000 returns 'GB: 1.5   GiB: 1.397' and 'MB: 1,500   MiB: 1,430.511', showing how the same byte count reads smaller in binary units as sizes grow.","Quote decimal units for disk marketing, network quotas and anything sold in round gigabytes. Quote binary units for memory and the file sizes many operating systems report, and say which one you mean.","The input is always bytes, so multiply first when starting from KB or MB. Scientific notation such as 1e9 is accepted, and commas in long numbers are stripped before converting."],
 traps:["Symptom: Run fails with 'Enter a size in bytes, e.g. 1073741824.' Cause: the input contained no number at all. Fix: type the byte count as digits, with commas if that helps you read it.","Symptom: typing '2.5 GB' reports 2.5 bytes. Cause: only the leading number is read and the unit letters are ignored. Fix: convert to bytes yourself first, entering 2500000000 for two and a half decimal gigabytes.","Symptom: a negative input such as -2048 converts happily, even showing '-0' for GB. Cause: no check rejects negative sizes. Fix: treat negative results as a sign the input was wrong, not as a real file size.","Symptom: TB and TiB both show 0.001 for a gigabyte-scale input. Cause: results are rounded to three decimal places. Fix: read the row closest to your size, where the meaningful digits live.","Limit: conversion runs one way only, from bytes upward, and stops at TB and TiB. There is no petabyte row and no way to type a value in MB and get bytes back."],
 cheat:[
  {t:"Decimal vs binary",c:["Unit","Bytes","Binary unit","Bytes"],r:[["1 KB","1,000","1 KiB","1,024"],["1 MB","1,000,000","1 MiB","1,048,576"],["1 GB","1,000,000,000","1 GiB","1,073,741,824"],["1 TB","1,000,000,000,000","1 TiB","1,099,511,627,776"]]},
  {t:"Which column to quote",c:["Situation","Column"],r:[["Drive or plan marketing","Decimal GB and TB"],["Memory and OS file sizes","Binary GiB and TiB"],["Comparing two specs","Same column for both"]]}],
 faq:[
  ["Why two sets of numbers?","SI prefixes such as kilo and mega mean powers of 1000, while computing traditionally used powers of 1024. The binary units KiB, MiB and GiB were named to separate the two, and this tool shows both readings together."],
  ["Why does my 1 TB drive show less?","A drive sold as 1 TB holds 1,000,000,000,000 bytes, which is about 0.909 TiB. If the operating system reports binary units under a TB label, the capacity looks smaller even though no space is missing."],
  ["Can I convert from MB back to bytes?","Not directly, because the input is always read as bytes. Multiply your MB figure by 1,000,000, or MiB by 1,048,576, to get bytes, then run the tool if you want the full table."],
  ["Are commas and exponents allowed?","Yes. Commas are removed before reading the number, so 1,073,741,824 works, and 1e9 is understood as a billion. Trailing unit letters are ignored though, which makes '2.5 GB' a trap rather than a shortcut."],
  ["How exact are the results?","Each value is rounded to three decimal places for display, so small units of a large input can show as 0.001 or 0. The underlying division is exact; only the printed figure is rounded."]],
 related:["temp-convert","resolution-calc","json-format"]};

TOOL_DOCS["random-num"]={
 lead:"Generate random whole numbers in a range using the browser's cryptographic random source, useful for test data, sampling, classroom picks and raffles.",
 steps:["Set Min and Max; both ends of the range can be drawn.","Set How many, from 1 to 100.","Press Run and copy the numbers, one per line."],
 tips:["Worked example: Min 1, Max 6 and How many 5 produced the draw 1, 6, 2, 2, 6 on one run, repeats included. Your run will differ, because each number is drawn fresh from the cryptographic source.","Use this for dice-like ranges, test data and sampling where repeats are acceptable. When winners must be distinct names rather than numbers, use Random Picker, which draws from a list without repetition.","For a raffle, agree the range and count before running, then screenshot the result. There is no seed or history, so a rerun cannot reproduce a draw anyone disputes afterwards."],
 traps:["Symptom: Run fails with 'Max must be greater than Min.' Cause: Max was equal to or below Min, including the single-value range Min 10, Max 10. Fix: widen the range so Max is at least one more than Min.","Symptom: the same number appears twice in one draw. Cause: every value is drawn independently, with no memory of earlier ones. Fix: generate extra numbers and de-duplicate, or use a picker tool built for unique results.","Symptom: asking for 500 numbers returns only 100 lines, and asking for 0 returns one. Cause: the count is clamped to between 1 and 100. Fix: run in batches of 100 when you need more.","Symptom: Min 1.9 and Max 6.9 behave as 1 and 6. Cause: the fields are read as whole numbers, dropping any fraction. Fix: enter integers, and remember negative ranges such as -5 to -1 work fine.","Limit: mapping a 32-bit random value onto a range uses a modulo, which carries a tiny bias for very large ranges. Despite the cryptographic source, this is not a password tool; use Password Generator for secrets."],
 cheat:[
  {t:"Fields",c:["Field","Behaviour"],r:[["Min / Max","Inclusive whole numbers, Max above Min"],["How many","Clamped to 1 to 100"],["Output","One number per line, repeats allowed"]]},
  {t:"Choosing the right random tool",c:["Need","Tool"],r:[["Numbers in a range","This generator"],["Unique winners from names","Random Picker"],["Dice and coin flips","Dice Roller & Coin Flip"],["Passwords and secrets","Password Generator"]]}],
 faq:[
  ["Can numbers repeat in one draw?","Yes. Each number is drawn independently from the full range, so repeats are normal, especially in small ranges like a dice roll. If repeats would spoil the purpose, generate extras and remove duplicates, or use a picker instead."],
  ["Are Min and Max themselves possible?","Yes, both ends are inclusive. A range of 1 to 6 can produce 1 and 6, exactly like a die. The only forbidden setup is Max equal to or below Min, which produces an error instead."],
  ["How many numbers can I get at once?","Between 1 and 100 per run. Asking for more is quietly clamped to 100, and asking for zero still returns one number. For larger samples, run several batches and combine the lists yourself."],
  ["Do negative ranges work?","Yes. Min -5 and Max -1 draws from those five values without complaint. Decimal entries are truncated to whole numbers first, so type integers to avoid surprises about which range is actually in force."],
  ["Is this suitable for passwords?","It uses crypto.getRandomValues, the browser's cryptographic source, but numbers alone make weak secrets and there is no character-set control. For passwords use Password Generator, which is built for that job."]],
 related:["dice","coin-flip","random-picker","random-values"]};

TOOL_DOCS["hashtags"]={
 lead:"Turn a list of keywords into CamelCase hashtags with spaces and punctuation removed, ready to paste under a post.",
 steps:["Enter keywords separated by commas or new lines.","Press Run.","Copy the hashtag line."],
 tips:[
  "Worked example: 'data engineering, SQL tips' plus lines for café culture, c++ basics and data engineering again gives '#DataEngineering #SQLTips #CafCulture #CBasics #DataEngineering' and the footer '-- 5 hashtag(s).' with a note that 3 to 5 targeted tags beat 20 generic ones.",
  "CamelCase such as #DataEngineering is easier to read and works better with screen readers than one long lowercase string.",
  "Feed it plain topic phrases rather than finished tags, one idea per comma, and let the formatter handle capitals and symbols."],
 traps:[
  "Symptom: Run fails with 'Enter keywords, comma-separated.' Cause: the box held only commas, spaces or blank lines. Fix: type at least one real keyword, separated from the next by a comma or a new line.",
  "Symptom: café culture becomes #CafCulture and c++ basics becomes #CBasics. Cause: only A to Z, a to z and digits survive, so accents and symbols are stripped. Fix: spell accented words without the accent yourself if the tag must read correctly.",
  "Symptom: the same tag appears twice in the output. Cause: duplicates are never removed. Fix: scan your keyword list for repeats before running, or delete the extra tag from the result by hand.",
  "Symptom: '#already tagged' turns into #alreadyTagged with a lowercase a. Cause: the hash sign is stripped and only word starts after spaces are capitalised. Fix: enter keywords without the leading hash so every word gets its capital.",
  "Limit: formatting only. The tool never checks whether a tag is popular, banned, misspelled or already used by another community, so verify important tags on the platform itself."],
 cheat:[{t:"Examples of conversion",c:["Keyword","Hashtag"],r:[["data engineering","#DataEngineering"],["SQL tips","#SQLTips"],["c++ basics","#CBasics"],["2026 goals","#2026Goals"]]},
  {t:"Input rules",c:["Rule","Detail"],r:[["Separators","Comma or new line between keywords"],["Capitals","First letter of each word, rest as typed"],["Kept characters","Letters A to Z and digits only"],["Duplicates","Kept, remove them yourself"]]}],
 faq:[
  ["How many hashtags should I use?","The footer suggests three to five targeted tags on LinkedIn rather than twenty generic ones, and that restraint suits most platforms. Pick tags your actual readers follow, and drop any that merely repeat words already in the post."],
  ["Why CamelCase instead of lowercase?","Capitalising each word makes long tags readable at a glance and lets screen readers pronounce them as separate words. #DataEngineering reads clearly where #dataengineering blurs together, and platforms treat both spellings as the same tag."],
  ["Can I paste keywords one per line?","Yes, new lines separate keywords just like commas do, so a list copied from notes works unchanged. Mixing both separators in one paste is fine too; empty entries between separators are ignored rather than becoming blank tags."],
  ["What happens to numbers and hyphens?","Digits are kept, so 2026 goals becomes #2026Goals, while hyphens vanish and join the words, turning e-mail marketing into #EmailMarketing. Check tags built from hyphenated or numbered phrases to be sure they still read as intended."],
  ["Does it suggest tags I have not thought of?","No, it formats only the keywords you supply and invents nothing. For video descriptions, the YouTube Tags tool extracts hashtags already present in your text; for fresh ideas, look at what similar posts in your niche actually use."]],
 related:["yt-tags","caption-formatter","linkedin-fmt","post-counter"]
};

TOOL_DOCS["temp-convert"]={
 lead:"Convert a temperature between Celsius, Fahrenheit and Kelvin by typing a value followed by its unit letter, and read all three scales at once.",
 steps:["Type a value and a unit, such as 100 F, 36.5 C or 300 K. The space is optional.","Press Run.","Read Celsius, Fahrenheit and Kelvin, each rounded to two decimals."],
 tips:["Worked example: entering 36.5 C returns 'Celsius: 36.5 °C', 'Fahrenheit: 97.7 °F' and 'Kelvin: 309.65 K', the three readings of the same body-temperature neighbourhood value.","Use Kelvin when the number feeds science or engineering work, Fahrenheit for weather and cooking from American sources, and Celsius for most other everyday contexts. The unit letter is not case sensitive.","Negative values work as expected, and -40 is the famous crossing point where Celsius and Fahrenheit agree, which makes it a quick sanity check that you typed the unit you intended."],
 traps:["Symptom: Run fails with 'Use a value plus unit, e.g. 100 F, 36.5 C, 300 K.' Cause: a bare number like 100 has no unit letter. Fix: append C, F or K so the tool knows which scale you mean.","Symptom: '100 degrees F' fails with the same message. Cause: only a number, optional space and one unit letter are accepted. Fix: shorten the input to '100 F' and leave words out.","Symptom: -5 K converts to -278.15 °C without complaint. Cause: nothing checks the physical floor of absolute zero. Fix: treat any Kelvin below zero, or Celsius below -273.15, as an input mistake.","Symptom: '36.5.2 C' quietly returns the conversion for 36.5. Cause: the number is read up to the second decimal point and the rest ignored. Fix: check for stray dots when a result looks slightly off.","Limit: only the three common scales are covered, with no Rankine or Réaumur, and results are rounded to two decimals. It converts single values, not ranges or temperature differences."],
 cheat:[
  {t:"Formulas",c:["Convert","Formula"],r:[["C to F","F = C x 9/5 + 32"],["F to C","C = (F - 32) x 5/9"],["C to K","K = C + 273.15"]]},
  {t:"Reference points",c:["Point","C","F","K"],r:[["Water freezes","0","32","273.15"],["Body temperature (typical)","37","98.6","310.15"],["Water boils at sea level","100","212","373.15"],["Same in C and F","-40","-40","233.15"]]}],
 faq:[
  ["Why does 98.6 F show 37 C?","Because 98.6 degrees Fahrenheit is exactly 37 degrees Celsius. Conversion happens at full precision and rounding to two decimals is applied only for display, so tidy pairs like this come out as whole numbers."],
  ["Is a space needed before the unit?","No. Inputs like 72F and 72 F both work, and the letter can be lower case. What matters is that the value comes first and exactly one of C, F or K ends the input."],
  ["Why does Kelvin have no degree sign?","Kelvin is an absolute scale measured from absolute zero, so its unit is written plainly as K rather than degrees. The tool follows that convention, showing °C and °F but a bare K."],
  ["Does it reject impossible temperatures?","No. Values below absolute zero, such as -5 K, are converted as pure arithmetic. Spotting physically impossible inputs is left to you, so sanity-check extreme results before quoting them."],
  ["How precise is the output?","Results are rounded to two decimal places, which is plenty for weather, cooking and body temperature. For laboratory work needing more digits, apply the formulas in the cheat table with a calculator instead."]],
 related:["heat-index","wind-chill","dew-point","bytes"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["discount-calc"]={
 lead:"Find the price after one percentage discount, then apply an optional second discount to the reduced amount and see the true combined saving.",
 steps:["Type the starting amount in Price (₹).","Type the first reduction in Discount (%).","Add Extra discount (%) only when a second offer applies after the first.","Press Run and read the reduced price plus the amount saved."],
 tips:[
  "Worked example with fictional figures: Price 2000, Discount 25 and Extra discount 10 returns 'After 25% off: ₹1,500.00  (you save ₹500.00)' and 'After extra 10% off: ₹1,350.00  (total effective discount: 32.5%, not 35%)'.",
  "Swapping the two percentages leaves the final amount unchanged, because multiplication commutes. The fictional example above still ends at ₹1,350.00 when 10% runs first, although the intermediate line then shows ₹1,800.00.",
  "To work backwards from a sale price, divide by the fraction you actually paid. A fictional ₹1,350.00 after 25% then 10% off gives 1350 / 0.75 / 0.90 = 2000, the original price."],
 traps:[
  "Symptom: 25% plus an extra 10% saves less than 35%. Cause: the second percentage acts on the already reduced price, so the multipliers 0.75 and 0.90 combine to 0.675. Fix: trust the reported effective discount of 32.5% for that fictional stack.",
  "Symptom: blank boxes still produce a result, 'After 0% off: ₹0.00  (you save ₹0.00)'. Cause: empty or unreadable fields are treated as zero and no error is raised. Fix: fill Price and Discount before reading anything into the output.",
  "Symptom: the effective discount reads NaN% when Price is 0 and an extra discount is set. Cause: the combined percentage divides by the starting price, which is zero. Fix: enter a positive starting price whenever you use the extra field.",
  "Symptom: a discount above 100 gives a negative price, such as a fictional 120% off 1000 returning ₹-200.00, while -10% raises 1000 to ₹1,100.00. Cause: percentages are never range-checked. Fix: keep ordinary discounts between 0 and 100.",
  "Limit: tax, delivery charges, payment fees and cashback sit outside the formula. The result is the discounted item price only, so add checkout charges yourself and treat any later cashback as a separate refund."],
 cheat:[
  {t:"Stacked discounts",c:["First","Second","Effective total"],r:[["10%","10%","19%"],["20%","10%","28%"],["25%","10%","32.5%"],["25%","25%","43.75%"],["50%","20%","60%"]]},
  {t:"Formulas",c:["Result","Formula"],r:[["After first discount","price x (1 - d1/100)"],["After extra discount","reduced price x (1 - d2/100)"],["Effective discount","(1 - final / price) x 100"],["You save","price - after first discount"]]}],
 faq:[
  ["How is the final price computed?","The price is multiplied by one minus the first discount over 100, then by one minus the extra discount over 100. With fictional inputs of 2000, 25% and 10%, that is 2000 x 0.75 x 0.90, giving ₹1,350.00."],
  ["Why is 25% plus 10% not 35% off?","Because the extra 10% is taken from the reduced price, not from the original amount. You keep 75% after the first cut and 90% of that after the second, so you pay 67.5% overall, which is 32.5% off."],
  ["What happens if the extra discount is left at zero?","Only the first line prints, showing the price after the main discount and the saving on that step. The second line, with the combined effective percentage, appears only when the extra discount value is non-zero."],
  ["Does the result include tax or delivery?","No. The calculator applies percentages to the single price you enter and nothing else. Tax added at checkout, delivery fees and payment charges must be added separately, and cashback should be counted only once it actually arrives."],
  ["How are amounts formatted in the output?","Money uses the rupee sign, Indian digit grouping and exactly two decimal places, so a fictional saving of 500 prints as ₹500.00. The effective discount is shown to one decimal place, for example 32.5% in the worked example."]],
 related:["unit-price","ratio-calc","percentage"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["bmi"]={
 lead:"Calculate Body Mass Index from weight in kilograms and height in centimetres and show which standard WHO band it falls in.",
 steps:["Enter Weight (kg).","Enter Height (cm).","Press Run to see the BMI and band."],
 tips:[
  "Worked example: weight 70 kg and height 172 cm returns 'BMI: 23.7' and 'Band: Normal (WHO: <18.5 under, 18.5-24.9 normal, 25-29.9 over, 30+ obese)', with a reminder that BMI is a rough screen, not a diagnosis.",
  "Measure height without shoes and use a recent weight; small height errors move the result more than small weight errors because height is squared.",
  "Track the number over months rather than reacting to one reading, and pair it with waist size and how you feel."],
 traps:[
  "Symptom: Run fails with 'Enter weight and height.' Cause: one of the boxes is empty or zero. Fix: fill both Weight (kg) and Height (cm) with real measurements before running.",
  "Symptom: an absurd BMI like 236614.4 appears. Cause: height was entered in metres, 1.72, instead of centimetres. Fix: multiply metres by 100 and enter 172, since the box expects centimetres.",
  "Symptom: a negative BMI such as -23.7 is labelled Underweight. Cause: negative weights are not rejected. Fix: ignore the result, remove the minus sign, and check both numbers for typos.",
  "Symptom: a muscular person lands in Overweight despite low body fat. Cause: BMI cannot tell muscle from fat. Fix: treat the band as a population screen and use body composition or a clinician's view for individuals.",
  "Limit: metric inputs only, one decimal place, and the standard adult WHO bands. It does not adjust for age, sex, pregnancy or childhood, where different charts apply."],
 cheat:[{t:"Bands used by this tool",c:["BMI","Band"],r:[["below 18.5","Underweight"],["18.5 to 24.9","Normal"],["25 to 29.9","Overweight"],["30 and above","Obese"]]},
  {t:"Formula and inputs",c:["Item","Value"],r:[["BMI","weight (kg) / height (m) squared"],["Height box","Centimetres, so 172 not 1.72"],["Rounding","One decimal place"]]}],
 faq:[
  ["Is this medical advice?","No. BMI is a rough screening number for populations, and the tool says so in its own output. Muscle mass, bone density, age and build all change what a value means, so discuss personal results with a health professional."],
  ["Why is height squared in the formula?","Squaring height keeps the index roughly comparable across tall and short adults, since body mass grows faster than height alone. It is an old statistical convenience, not a law of physiology, which is why its limits are well known."],
  ["Can I enter pounds and inches?","Not directly, because both boxes are metric. Convert pounds to kilograms by dividing by about 2.2, and inches to centimetres by multiplying by 2.54, then enter those figures for a correct reading."],
  ["What BMI counts as normal here?","The tool uses the standard WHO adult bands: below 18.5 underweight, 18.5 to 24.9 normal, 25 to 29.9 overweight, and 30 or above obese. Some guidelines use lower cut-offs for certain populations, which this calculator does not apply."],
  ["How often should I check it?","Occasionally is enough. Weight fluctuates daily with water and meals, so a monthly reading under similar conditions shows the trend better than daily checks, and the trend matters more than any single decimal point."]],
 related:["tdee","macros","hydration","pace-calc"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["dice"]={
 lead:"Roll up to twenty dice with a chosen number of sides and flip one coin in the same run, using the browser cryptographic random source.",
 steps:["Set Dice sides, for example 6 for ordinary dice or 20 for a d20.", "Set Dice to roll, anywhere from one die to twenty.", "Run the roller and read each face, the total, the average and the coin result."],
 tips:[
  "Worked example: Dice sides 6 and Dice to roll 2 produced 'Rolls: 6, 2', 'Total: 8', 'Average: 4.0' and 'Coin flip: Heads' on one executed run. Your faces will differ because every run draws fresh random values.",
  "Choose 100 sides for a percentile-style roll, 10 for a d10, or 2 when a game only needs a yes-or-no style result from each die.",
  "Agree the sides and count before rolling for a game or draw, then screenshot the outcome. There is no seed, history or replay button to settle a later dispute."],
 traps:[
  "Symptom: asking for 25 dice returns exactly 20 rolls. Cause: the count is clamped at twenty, however large the number typed. Fix: roll in batches and add the totals yourself when a game needs more dice.",
  "Symptom: Dice sides 1 still rolls ones and twos. Cause: sides have a floor of two, so the value is raised before rolling. Fix: use the coin result for a genuine two-way choice, or set sides to 2 deliberately.",
  "Symptom: blank fields quietly roll one six-sided die. Cause: empty sides fall back to 6 and an empty count falls back to 1, with no error shown. Fix: check both boxes hold your intended numbers before trusting a roll.",
  "Symptom: sides 6.9 rolls ordinary six-sided dice and a count of 2.9 rolls two dice. Cause: both fields are read as whole numbers, dropping fractions. Fix: type integers, remembering sides above the labelled 100, such as 1000, are also accepted.",
  "Limit: faces come from a 32-bit random value reduced modulo the side count, which leaves a tiny bias on unusual side counts. It suits games and sampling, not audited gambling or secret generation."],
 cheat:[
  {t:"Common dice settings",c:["Setting", "Sides", "One roll gives"],r:[["d4", "4", "1 to 4"], ["d6", "6", "1 to 6"], ["d10", "10", "1 to 10"], ["d20", "20", "1 to 20"], ["Percentile", "100", "1 to 100"]]},
  {t:"Field behaviour",c:["Field", "What happens"],r:[["Dice sides", "Whole number, minimum 2, no coded maximum"], ["Dice to roll", "Clamped to 1 to 20"], ["Blank sides", "Falls back to 6"], ["Blank count", "Falls back to 1"], ["Coin flip", "One fresh flip every run"]]}],
 faq:[
  ["Is the roll fair?","Each face is drawn from crypto.getRandomValues, the browser cryptographic source, so results are not predictable from earlier rolls. A negligible modulo bias remains for some side counts, far below anything a normal game could detect or exploit."],
  ["Can I roll different dice together?","No, every die in one run shares the same side count. Roll the d20 first and note it, then change Dice sides and roll the d6 separately. The coin also flips again on that second run, so ignore it then."],
  ["Why is there always a coin flip?","The tool bundles one coin result into every run as a quick tie-breaker. It uses its own extra random value, separate from the dice. For a long series of flips, the Coin Flip tool is the better fit."],
  ["What do total and average mean?","Total adds every face in the run, which suits games that sum dice. Average divides that total by the number of dice and shows one decimal place, handy for checking whether a long session is running hot or cold."],
  ["Can I reproduce a previous roll?","No. There is no seed to enter and no history list, so pressing Run again always produces a new result. Screenshot or write down an important roll straight away if anyone may question it afterwards."]],
 related:["coin-flip", "random-num", "random-picker", "team-generator"]
};

TOOL_DOCS["qr-code"]={
 lead:"Make a QR code from any text, URL or Wi-Fi string, with a live preview, and download it as a PNG or SVG. It is drawn in your browser.",
 steps:["Type or paste the content in Input.","Choose PNG size, Error correction and Quiet zone, and pick the code and background colours.","Check the live preview.","Download PNG or Download SVG."],
 tips:[
  "Worked example: https://shop.example.test/spring at the default level M renders a version 3 code of 29x29 modules, and Run reports 'QR code rendered above' with that version, module count and error correction M before pointing you at the download buttons.",
  "Pick level H when the code will be printed small, stuck on a rough surface or partly covered by a logo, since it survives the most damage.",
  "Choose SVG for print work because it scales to any size without blur, and PNG at 1024 or 2048 pixels when a fixed image size is required."],
 traps:[
  "Symptom: Run fails with 'Enter text or a URL first.' Cause: the input box is empty or only spaces. Fix: type the destination or text, then watch the preview redraw before downloading.",
  "Symptom: the preview says 'Too long for a QR code at this level' and Run reports the text is too long at this error-correction level. Cause: long text plus a high level exceeds capacity. Fix: shorten the content, use a short redirect link, or drop to level L.",
  "Symptom: phones refuse to scan a stylish inverted code. Cause: light modules on a dark background defeat some scanners, as the result text warns. Fix: keep dark on light, keep the standard quiet zone of 4, and test-scan before printing.",
  "Symptom: the downloaded PNG looks soft on a poster. Cause: a 256 pixel export was stretched over a large area. Fix: export SVG for print, or raise PNG size to 2048 for big placements.",
  "Limit: the code holds plain text only, so it cannot track scans, expire, or change destination later. If the link may move, encode a redirect address you control instead of the final page."],
 cheat:[{t:"Error correction levels",c:["Level","Recovers about","Use for"],r:[["L","7%","Short, clean screen use"],["M","15%","Default"],["Q","25%","Print"],["H","30%","Logos, rough surfaces"]]},
  {t:"Settings and when to change them",c:["Setting","Change it when"],r:[["PNG size","The image will print large: pick 1024 or 2048"],["Quiet zone","Almost never: 4 modules scans most reliably"],["Colours","Branding demands it, then test-scan the result"],["SVG download","Any print job, since it never blurs"]]}],
 faq:[
  ["Is my text uploaded anywhere?","No. The code is drawn on a canvas in your own browser tab, and the PNG and SVG downloads are built there too. That makes it safe for Wi-Fi passwords and other private strings, as long as you guard the printed code itself."],
  ["What do version and modules mean?","They describe how dense the pattern is. Longer content needs a higher version with more, smaller squares, which is harder to scan from a distance. Keeping the encoded text short gives a chunkier code that phones read faster."],
  ["Which error correction level should I pick?","Stay on M for ordinary screen and print use. Move to Q or H when the code may get scuffed, folded or partly covered, and accept that the pattern gets denser. Drop to L only when very long text will not fit otherwise."],
  ["Can I put a logo in the middle?","The tool does not add one, but level H tolerates roughly thirty percent damage, so a small centred logo placed in an editor often still scans. Keep it modest, preserve the quiet zone, and test with several phones before a print run."],
  ["Why did my long text fail at level H?","Higher correction spends more of the pattern on repair data, leaving less room for your text. The same paragraph may fit at level L. Better still, publish the text on a page and encode its short URL instead."]],
 related:["wifi-qr","barcode-scanner","vcard-gen","whatsapp-link"]
};

TOOL_DOCS["thread-splitter"]={
 lead:"Split a long text into numbered posts of a chosen maximum length, breaking at word boundaries, so you can write once and post as a thread.",
 steps:["Paste the full text in Input.","Set Characters per post (default 280).","Press Run.","Copy each numbered chunk (1/5, 2/5 and so on) into a separate post."],
 tips:[
  "Worked example: at 80 characters per post, Mira's two sentences about packing twelve blue notebooks split into '1/2  Mira packed twelve blue notebooks for the spring fair. She added a small' and '2/2  card to every parcel so buyers knew who made them and how to order more.'",
  "Set Characters per post to the limit of the platform you are posting to, checking that limit on the platform itself since they change.",
  "Read the first chunk on its own before posting; it has to work as the hook that earns the tap into the rest of the thread."],
 traps:[
  "Symptom: chunks come out shorter than the limit you set. Cause: 8 characters per chunk are reserved for the numbering prefix, so an 80 limit packs about 72 characters of text. Fix: raise the limit slightly if you need fuller posts.",
  "Symptom: paragraph breaks and double spaces vanish, and sentences split mid-thought. Cause: splitting is by words only and all whitespace collapses to single spaces. Fix: split at paragraphs manually, or paste one section at a time.",
  "Symptom: one chunk is a single 60-character word that busts a 50 limit. Cause: a word longer than the budget is kept whole rather than cut. Fix: shorten or hyphenate long links and compound words before splitting.",
  "Symptom: setting 10 characters still returns one long chunk. Cause: values under 50 are raised to 50, and the input box itself suggests 50 to 3000. Fix: use 50 or more, and treat anything above your platform limit as unchecked.",
  "Limit: numbering is plain text like 1/2 with two spaces after it, added to every chunk including a single-chunk result. Delete the prefix yourself if the post ends up standing alone."],
 cheat:[{t:"Fields",c:["Field","Behaviour"],r:[["Characters per post","50 minimum, default 280"],["Reserve","8 characters kept for the n/N prefix"],["Output","Chunks separated by blank lines"]]},
  {t:"Splitting rules",c:["Situation","Result"],r:[["Normal words","Packed until the next word would overflow"],["Word longer than limit","Kept whole in its own chunk"],["Blank lines in input","Collapsed to single spaces"],["Empty input","Blank output, no error"]]}],
 faq:[
  ["Can I split at paragraphs instead?","Not with this tool, which packs words greedily up to the character budget. If paragraph structure matters, paste one paragraph at a time, or add your own breaks afterwards; the numbering will need adjusting by hand in that case."],
  ["Why is there an 8-character reserve?","Each chunk is prefixed with its position, such as 3/12 plus two spaces, and that prefix counts toward the platform limit. Reserving space up front keeps the finished numbered post inside the limit instead of overflowing by a few characters."],
  ["What limit should I use for Threads or LinkedIn?","Threads posts allow far more than the 280 default, and LinkedIn more again, so raise Characters per post to match. Confirm the current limit on the platform first, then check the longest chunk with Post Length Checker if unsure."],
  ["Does it shorten links inside the text?","No, a URL counts at its full typed length and, being one long word, is never split across chunks. A very long link can dominate a chunk or overflow it, so swap in a short redirect before splitting link-heavy text."],
  ["Can I edit chunks after splitting?","Yes, the output is plain text you copy post by post, so rewording a clumsy break is expected. Just watch the length of any chunk you lengthen, since the tool will not recheck edits you make afterwards."]],
 related:["post-counter","caption-formatter","linkedin-fmt","tweet-mockup"]
};

TOOL_DOCS["social-sizer"]={
 lead:"Look up the image sizes this tool lists for twelve common social formats. Type a platform or format word to filter the list, or type all, or leave the box empty, to see every entry.",
 steps:["Type a platform such as linkedin, a format word such as story or cover, or all for the full list.","Press Run.","Read the size and any safe-zone note for each matching format."],
 tips:["Worked example: typing linkedin returns exactly two lines, 'linkedin post: 1200 × 627 (link) · 1080 × 1080 (image post)' and 'linkedin cover: 1584 × 396 (profile) · 1128 × 191 (company page)'.","Search by platform when designing for one network, and by format word such as post, cover or story when one artwork must be adapted across several networks at once.","Leave the box empty or type all before building a template set, so the twelve entries sit side by side and shared sizes, like the 1080 × 1920 vertical formats, are easy to spot."],
 traps:["Symptom: tiktok returns 'No match' followed by the six supported platform names. Cause: the list holds only Instagram, LinkedIn, X, YouTube, Facebook and WhatsApp entries. Fix: check that platform's own help pages for its current size.","Symptom: 'instagram post extra' also returns 'No match'. Cause: your whole text must appear inside an entry name, so extra words break the match. Fix: type one short word, such as instagram or post, instead of a sentence.","Symptom: a single letter such as e returns eight entries. Cause: matching is a plain substring search over entry names, not a smart search. Fix: use a longer, distinctive word like banner, reel or header to narrow the list.","Symptom: text near the edge of a reel or banner gets covered. Cause: only the reel and banner entries state a safe zone, 1080 × 1400 and 1235 × 338. Fix: keep faces and wording inside those areas and away from edges generally.","Limit: this is a fixed lookup table, not a checker. It never sees your image file, and platforms revise recommended sizes, so confirm on the platform before final artwork goes out."],
 cheat:[
  {t:"All twelve entries in the tool (verify on the platform)",c:["Format","Size"],r:[["Instagram post","1080 x 1080 (1:1), portrait 1080 x 1350 (4:5)"],["Instagram story","1080 x 1920 (9:16)"],["Instagram reel","1080 x 1920 (9:16), text in middle 1080 x 1400"],["LinkedIn post","1200 x 627 (link), 1080 x 1080 (image)"],["LinkedIn cover","1584 x 396 (profile), 1128 x 191 (company)"],["X post","1600 x 900 (16:9), single image max 5 MB"],["X header","1500 x 500"],["YouTube thumbnail","1280 x 720 (16:9), under 2 MB"],["YouTube banner","2560 x 1440, safe area 1235 x 338"],["Facebook post","1200 x 630 (link), 1080 x 1080 (image)"],["Facebook cover","1640 x 924 (page, desktop)"],["WhatsApp status","1080 x 1920 (9:16)"]]},
  {t:"How the search behaves",c:["You type","You get"],r:[["blank or all","All twelve entries"],["linkedin","Its post and cover lines"],["post","Post lines for four platforms"],["tiktok","No match message"]]}],
 faq:[
  ["What happens if I type nothing?","An empty box behaves exactly like typing all, so every one of the twelve entries is listed. That full view is handy when planning a set of templates, because matching sizes across platforms become obvious at a glance."],
  ["Why is my platform missing?","The table covers six platforms only: Instagram, LinkedIn, X, YouTube, Facebook and WhatsApp. Anything else, such as TikTok or Pinterest, returns the no-match message, and you will need that platform's own guidance for current dimensions."],
  ["Square or portrait for an Instagram post?","Both are listed: 1080 × 1080 square and 1080 × 1350 portrait. The tool notes that the portrait 4:5 shape performs best, which makes sense because it occupies more vertical space in a scrolling feed."],
  ["Can it check an image I already made?","No, this page only looks sizes up and never reads a file. Use Social Size Check to test your own dimensions against these entries, or Social Image Maker to build artwork at a listed size."],
  ["Are these sizes guaranteed current?","No. They are the values stored in the tool, and platforms change recommendations without notice. Treat the list as a starting point, then confirm the final size on the platform before producing or publishing finished artwork."]],
 related:["social-size-check","social-canvas","social-image-maker","resolution-calc"]};

TOOL_DOCS["tweet-mockup"]={
 lead:"Build a clean HTML post card with a display name, handle and message, clearly labelled as a mockup, for slides, articles and product demos.",
 steps:["Type the post text in the Input box.", "Replace Display name and Handle with the fictional identity for your illustration.", "Press Run and copy the HTML snippet it returns.", "Paste the snippet into a page or slide editor that accepts HTML, then check how it renders."],
 tips:[
  "Worked example: name Mira Shah, handle @mira-makes and text 'Mira shipped <b>notebooks</b> & pens today.' produce a card headed 'Mira Shah @mira-makes · now' with the body shown literally as 'Mira shipped &lt;b&gt;notebooks&lt;/b&gt; &amp; pens today.' in the source.",
  "Use an invented person and handle for illustrations, so nobody mistakes the card for a screenshot of a real account or a real announcement.",
  "Choose this tool when the destination accepts HTML and you want crisp selectable text. Pick the WhatsApp mockup instead when you need a downloadable chat image."],
 traps:[
  "Symptom: the card shows Name and @handle above an empty paragraph. Cause: blank name and handle boxes fall back to those placeholders, and empty post text is not rejected. Fix: fill all three fields before copying anything.",
  "Symptom: typed tags such as <b> appear as visible characters instead of bold text. Cause: ampersands and opening angle brackets are escaped on purpose. Fix: style the pasted card yourself if emphasis is needed, rather than typing markup.",
  "Symptom: a two-line post renders as one flowing paragraph. Cause: the snippet has no line-break styling, so browsers collapse the newline. Fix: shorten the text, or add your own break markup after pasting.",
  "Symptom: the handle reads mira with no at sign. Cause: the handle is copied exactly as typed and nothing adds the symbol. Fix: include @ yourself when the illustration should show one.",
  "Limit: counts are fixed at zero hearts and zero reposts, the time always says now, and there is no avatar, image, link preview or dark theme. The footer also labels the card as a mockup, which should stay visible."],
 cheat:[{"t": "Fields and where they land", "c": ["Field", "Appears as"], "r": [["Display name", "Bold name at the top"], ["Handle", "Grey handle followed by now"], ["Input", "Post paragraph"], ["Footer", "Zero counts plus mockup label"]]},
  {"t": "Choosing a mockup tool", "c": ["Need", "Use"], "r": [["HTML post card for a page", "Tweet / Post Mockup"], ["Chat image to download", "WhatsApp Chat Mockup"], ["Check a real draft length", "Post Counter"], ["Preview link metadata", "Open Graph Preview"]]}],
 faq:[
  ["Is the result an image or code?", "It is a small HTML snippet with inline styles, ready to paste into a page or an editor that accepts HTML. To get a picture file instead, render the pasted card in a browser and screenshot that rendered version."],
  ["Does it copy a platform logo or branding?", "No. The card is plain styled HTML with a name, handle, message and zero counts, and its footer calls it a mockup for illustration. That keeps the illustration generic rather than imitating any one service."],
  ["Can I change the like and repost counts?", "Not through the tool, because both counts are fixed at zero in the generated snippet. If a deck genuinely needs different numbers, edit the pasted HTML by hand and keep the mockup label visible."],
  ["Why did my formatting tags show as text?", "The generator escapes ampersands and opening angle brackets so typed markup cannot break the card or inject elements into your page. The words remain readable, but emphasis has to come from styling you add afterwards."],
  ["Should I use a real person's name and handle?", "Use fictional details for illustrations, training material and demos. A realistic card with a real identity could be mistaken for evidence of something that person said, even with the small mockup footer attached."]],
 related:["whatsapp-mockup", "post-counter", "social-image-maker", "og-preview"]};

TOOL_DOCS["linkedin-fmt"]={
 lead:"Turn the first line of a draft into Unicode bold characters and double every line break, so a heading and separate paragraphs survive pasting into the LinkedIn editor.",
 steps:["Write or paste the post with the heading alone on the first line.","Press Run.","Copy the result into LinkedIn, deleting the explanation line at the end first."],
 tips:["Worked example: a draft headed 'Mira shipped 3 fixes!' followed by two short paragraphs returns the heading as '𝗠𝗶𝗿𝗮 𝘀𝗵𝗶𝗽𝗽𝗲𝗱 𝟯 𝗳𝗶𝘅𝗲𝘀!', with a blank line after it and a wider gap where a blank line already existed.","Use this when a post is a heading plus plain paragraphs. For lists, tables or code, paste the original instead, because doubling every break stretches line-by-line material into a tall, sparse column.","Keep the heading short and plain. Only that first line is converted, so a long heading becomes a heavy block of symbol-like characters that is harder to scan and to search for later."],
 traps:["Symptom: the published post ends with a line beginning 'Formatted: first line bolded'. Cause: the tool appends that explanation to its output. Fix: delete the final line before posting; it is guidance for you, not post text.","Symptom: 'Café' in a heading comes out with a plain é among bold letters. Cause: only A to Z, a to z and 0 to 9 are converted. Fix: accept the mixed look, or reword the heading using plain letters.","Symptom: nothing is bold at all. Cause: the draft started with a blank line, so the empty first line was the one converted. Fix: remove leading blank lines so the heading really is line one.","Symptom: existing paragraph gaps look twice as tall as expected. Cause: every line break is doubled, including breaks around blank lines you already had. Fix: write single breaks between paragraphs and let the tool add the spacing.","Limit: this is not real formatting. The bold look comes from mathematical Unicode symbols, which screen readers may announce oddly and search may fail to match, so keep important keywords in plain body text too."],
 cheat:[
  {t:"What changes",c:["Part","Result"],r:[["First line","Mathematical sans-serif bold letters and digits"],["Other lines","Text unchanged"],["Each line break","Doubled, giving a blank line"],["End of output","Explanation line to delete before posting"]]},
  {t:"Character coverage in the heading",c:["Characters","Converted"],r:[["A to Z, a to z","Yes"],["0 to 9","Yes"],["Accents such as é","No, left plain"],["Punctuation and emoji","No, left as typed"]]}],
 faq:[
  ["Why bold only the first line?","Heavy use of Unicode bold hurts accessibility and readability, and it can also defeat search. Bolding just the heading gives the post a clear title while the body stays ordinary text that everyone and every tool can read."],
  ["Do accented letters become bold?","No. Only plain A to Z, a to z and digits are mapped to the bold symbol set, so a word like Café keeps its é in normal weight. The result still reads fine, but the heading will look slightly uneven."],
  ["What is the last line of the output?","It is an explanation the tool adds, beginning 'Formatted: first line bolded'. It describes what changed and is not part of your post, so delete that line, and the blank line above it, before publishing."],
  ["Can I edit the bold heading afterwards?","Yes, but you are editing symbol characters rather than styled text, so retyping a word gives plain letters that no longer match. For a changed heading, rerun the whole draft here and paste the fresh result instead."],
  ["Will screen readers handle the heading?","Not always well. Because the bold effect uses mathematical symbols, some screen readers spell them out or skip them. Keeping the heading short, and repeating its key point in plain body text, reduces the harm for those readers."]],
 related:["caption-formatter","post-counter","hashtags","thread-splitter"]};

TOOL_DOCS["yt-title"]={
 lead:"Count the characters in a video title, compare the total against the 100-character limit and the roughly 50 characters that tend to show on mobile, and preview the truncated version.",
 steps:["Paste your title in Input.","Press Run.","Read the count and the mobile preview, then edit and rerun until the opening carries the point."],
 tips:["Worked example: 'Mira Bakes Sourdough: 7 Fixes for a Flat Loaf Every Time' counts 56 of 100 characters, and the mobile line truncates it to 'Mira Bakes Sourdough: 7 Fixes for a Flat Loaf Ever' plus an ellipsis.","Aim for 50 characters or fewer when most viewers arrive on phones, since the preview then stays fully visible. Use the space up to 100 only when the extra words earn their place on larger screens.","Lead with the keyword and the payoff, and push extras such as the year or episode number toward the end, where truncation can remove them without hiding what the video offers."],
 traps:["Symptom: a 101-character title produces no error, just 'Title: 101 / 100 characters'. Cause: the tool reports the count and never blocks or trims anything. Fix: shorten the title yourself until the first number is 100 or less.","Symptom: an empty box reports 'Title: 0 / 100 characters' and 'fully visible'. Cause: nothing checks that a title exists. Fix: paste the actual title; a clean-looking result on empty input means nothing was measured.","Symptom: thirty party emojis count as 60 characters. Cause: length is the raw string length, and most emoji occupy two units. Fix: budget two characters per emoji when a title leans on symbols.","Symptom: the mobile preview cuts a word in half, ending 'Ever' with an ellipsis. Cause: the preview slices at exactly 50 characters with no regard for word boundaries. Fix: move key words earlier so a mid-word cut loses nothing important.","Limit: despite the tool name, only the title is measured; description length is not checked. The 50-character mobile figure is an approximation, and real truncation varies by device, app version and font size."],
 cheat:[
  {t:"Thresholds in this tool",c:["Check","Value"],r:[["Title limit","100 characters"],["Mobile truncation (approx.)","50 characters"],["Emoji cost","Usually 2 characters each"]]},
  {t:"Reading the two output lines",c:["Line","Meaning"],r:[["Title: n / 100","Total length against the limit"],["fully visible","50 characters or fewer"],["truncates to ...","First 50 characters plus ellipsis"]]}],
 faq:[
  ["Does it check my description too?","No. Despite the name mentioning descriptions, the tool measures only the text you paste as a title. Paste a description and it will simply be counted against the same 100 and 50 character figures, which is not a description check."],
  ["How are emoji counted?","By raw string length, so most emoji count as two characters each. Thirty party emojis therefore report 60 characters, and a title that looks short on screen can still pass the mobile truncation point surprisingly quickly."],
  ["What if my title is exactly 50 characters?","It counts as fully visible, because the mobile warning appears only above 50. Even so, real apps vary, so keeping the essential words comfortably inside the first 50 characters is safer than landing exactly on the boundary."],
  ["What happens over 100 characters?","Nothing dramatic: the count simply shows a number above 100, with no error and no automatic trimming. You still need to shorten the title yourself before uploading, since the limit itself is enforced by the platform."],
  ["Is the mobile preview exact?","No, it is a simple cut at 50 characters with an ellipsis added, even mid-word. Actual display depends on the phone, app and font, so use the preview to judge what survives roughly, not as a pixel-perfect promise."]],
 related:["yt-tags","post-counter","hashtags","og-tags"]};

TOOL_DOCS["business-days"]={
 lead:"Add or subtract a number of working days (Monday to Friday) from a start date, for notice periods, SLAs and delivery promises.",
 steps:["Enter the date and the number of days as: 2026-12-09 | 60.","Press Run.","Read the result date."],
 tips:[
  "Worked example: '2026-12-09 | 5' returns Start: Wed Dec 09 2026, Add: 5 business day(s) and Result: Wed Dec 16 2026, because the weekend of 12 and 13 December is skipped, followed by a warning that public holidays are not skipped.",
  "Use a negative count to work backwards from a deadline, for example -3 from Wednesday 9 December 2026 lands on Friday 4 December 2026.",
  "Reach for this when a promise is expressed in working days, and for Working Days Calculator when you need the count between two dates instead."],
 traps:[
  "Symptom: Run fails with 'Use: 2026-12-09 | 60'. Cause: the pipe separator or the day count is missing. Fix: type the date, a pipe, then the number, exactly in that shape.",
  "Symptom: Run fails with 'Enter the number of business days.' Cause: the count was written as a word like five. Fix: use digits, with a minus sign when counting backwards.",
  "Symptom: '09-12-2026 | 5' quietly starts from Sat Sep 12 2026. Cause: loose date text is reinterpreted instead of rejected. Fix: always write YYYY-MM-DD so day and month cannot swap places.",
  "Symptom: adding 1 to Friday 25 December 2026 lands on Monday 28 December. Cause: only Saturdays and Sundays are skipped; holidays count as working days here. Fix: adjust for your local holiday list by hand for contract dates.",
  "Limit: the start day itself is never counted, counting begins the next day, and a Saturday start with 1 added lands on Monday. A count of 0 returns the start date unchanged, even on a weekend."],
 cheat:[{t:"Input format",c:["Part","Example"],r:[["Date","2026-12-09 (YYYY-MM-DD)"],["Separator","| (pipe)"],["Days","60 or -10"]]},
  {t:"Counting rules",c:["Situation","Result"],r:[["Start Wednesday, add 5","Following Wednesday"],["Start Saturday, add 1","Monday"],["Add 0","Start date unchanged"],["Public holiday in span","Counted as a working day"]]}],
 faq:[
  ["Is 0 days allowed?","Yes. Adding zero returns the start date exactly as entered, even if it falls on a Saturday or Sunday. That makes it a handy sanity check that the date was read the way you intended before you add real counts."],
  ["How are negative counts handled?","The counter steps backwards one calendar day at a time, skipping Saturdays and Sundays, until it has passed the requested number of weekdays. It suits questions like the latest start date for a five-working-day job due on Friday."],
  ["Why are public holidays ignored?","Holidays differ by country, state and employer, so the tool skips weekends only and says so in its output. For notice periods and SLAs, list the holidays in the span and shift the result by that many working days."],
  ["Does the start date count as day one?","No. Counting begins on the following day, so adding 1 to a Wednesday gives Thursday, not Wednesday itself. If your contract counts the start day, subtract one from the number you enter to match its wording."],
  ["What about Friday-Saturday weekends?","Only Saturday and Sunday are treated as the weekend here, with no setting to change it. If your organisation rests on other days, the result will be off, and a manual calendar count is the safer route."]],
 related:["working-days","date-add","countdown","week-num"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["og-tags"]={
 lead:"Generate Open Graph and Twitter Card meta tags from a title, URL, description and image so a shared link previews properly.",
 steps:["Fill Title, Page URL, Description and Image URL.","Press Run.","Copy the tags into the page's head element."],
 tips:[
  "Worked example: title 'Spring \"Notebook\" Sale & More' with the shop.example.test/spring address produces og:title content 'Spring &quot;Notebook&quot; Sale &amp; More', because quotes and ampersands are escaped, followed by the matching Twitter Card lines and a paste-into-head note.",
  "Use an absolute https image URL, ideally 1200 x 630 as the field label suggests, since relative paths and small images are the usual reason previews lose their picture.",
  "Keep the title near 60 characters and the description near 160, the lengths the output note advises, so platforms do not cut them mid-sentence."],
 traps:[
  "Symptom: every content attribute comes out empty, like content=\"\". Cause: blank boxes are never checked. Fix: fill all four fields, because the generator happily emits a full tag set with nothing inside it.",
  "Symptom: a shared link still shows the old title after you fix the tags. Cause: platforms cache previews aggressively. Fix: refresh the cache with that platform's sharing debugger, then share the link again.",
  "Symptom: the preview has text but no image. Cause: the image address was relative, unreachable, or too small. Fix: use a full https URL to a 1200 x 630 image and open it directly to confirm it loads.",
  "Symptom: og:type always says article and the card is always summary_large_image. Cause: both values are fixed in the generator. Fix: edit those two lines by hand for product, video or profile pages.",
  "Limit: only title, description, URL and image are produced. There are no tags for site name, locale, author or image dimensions, and nothing checks that the page or image actually exists."],
 cheat:[{t:"Tags produced",c:["Tag","Source"],r:[["og:title / twitter:title","Title"],["og:description / twitter:description","Description"],["og:url","Page URL"],["og:image / twitter:image","Image URL"],["twitter:card","summary_large_image"],["og:type","article"]]},
  {t:"Field guidance",c:["Field","Aim for"],r:[["Title","Under about 60 characters"],["Description","Under about 160 characters"],["Page URL","The canonical absolute address"],["Image URL","Absolute https, 1200 x 630"]]}],
 faq:[
  ["Where do these tags go?","Paste the whole block inside the head element of the page, alongside the title tag. Every page that gets shared needs its own set with its own title and image, rather than one site-wide block copied everywhere unchanged."],
  ["Why is there no og:site_name or locale?","This generator covers the four fields that decide most previews and leaves the rest out. Add site name, locale or author tags by hand if your platform or theme expects them; they sit happily beside the generated lines."],
  ["How do I check tags already on a page?","Use the Open Graph Preview tool and paste the page HTML to see what is currently declared. That is quicker than sharing the link publicly just to discover the image is missing or the title is stale."],
  ["Do quotes in my title break the tags?","No. Double quotes become &quot; and ampersands become &amp; in every field, so a title like Spring \"Notebook\" Sale stays valid inside the content attribute and displays with its punctuation intact when the link unfurls."],
  ["Will WhatsApp and LinkedIn use these?","Yes, both read Open Graph tags for link previews, and X reads the Twitter Card set, falling back to Open Graph where a card tag is absent. One generated block therefore covers the main places a link gets shared."]],
 related:["og-preview","utm","social-sizer","social-size-check"]
};

TOOL_DOCS["percentile"]={
 lead:"Compute quartiles, the median, the interquartile range and any percentile you choose, shown by both interpolation and nearest rank for comparison.",
 steps:["Drop your list of numbers in, separated by commas, spaces or line breaks.", "Set Percentile to compute, for example 90 for a P90 latency figure.", "Press Run and compare the interpolated and nearest-rank lines."],
 tips:[
  "Worked example: 12, 45, 23, 67, 34, 89, 56, 78, 90, 21, 43, 65 at P90 returns Count 12, Q1 31.25, Median 50.50, Q3 69.75, IQR 38.50, P90 interpolated 87.90 and P90 nearest-rank 89.",
  "Use interpolated values when comparing with spreadsheet PERCENTILE.INC style results, and nearest-rank when you need an actual observed value from the list, such as a real response time.",
  "Read the IQR alongside the median for spread that outliers cannot distort. Values far beyond 1.5 times the IQR from either quartile deserve a second look before averaging."],
 traps:[
  "Symptom: Run fails with 'Paste at least two numbers.' Cause: fewer than two numeric values survived parsing, because words are ignored. Fix: paste at least two plain numbers separated by commas or spaces.",
  "Symptom: setting the percentile to 0 still reports P90. Cause: a zero or blank box falls back to the default 90. Fix: use a value from 1 to 100, and read the minimum line for the lowest observation.",
  "Symptom: P150 interpolated shows NaN while nearest-rank shows the maximum. Cause: interpolation runs off the end of the sorted list, while nearest-rank is clamped. Fix: keep the percentile at or below 100.",
  "Symptom: pasting 1,000 and 2,000 gives Count 4 with a median of 0.50. Cause: commas are separators, so each thousands value splits in two. Fix: remove thousands commas before pasting.",
  "Limit: one list at a time, no grouping, weighting or outlier removal, and quartile conventions differ between packages. Small lists make percentiles jumpy, so treat a P90 from a handful of values as rough."],
 cheat:[{"t": "Methods used", "c": ["Method", "Rule"], "r": [["Interpolated", "Rank p/100 x (n - 1), then interpolate"], ["Nearest rank", "Observed value at ceil(p/100 x n)"], ["IQR", "Q3 minus Q1"], ["Median", "Interpolated 50th percentile"]]},
  {"t": "Which line to quote", "c": ["Situation", "Quote"], "r": [["Matching a spreadsheet", "Interpolated value"], ["Naming a real observation", "Nearest-rank value"], ["Describing spread", "Median with IQR"], ["Latency reporting", "P90 or P95, method stated"]]}],
 faq:[
  ["Why do the two P90 values differ?", "Interpolation estimates a point between sorted observations, while nearest-rank returns an observation that actually occurred. On short lists the gap is visible; on long lists the two usually sit close together."],
  ["Which method matches Excel PERCENTILE.INC?", "The interpolated line uses the same rank idea, p divided by 100 times n minus 1, then linear interpolation between neighbours. That makes it the line to compare against PERCENTILE.INC output."],
  ["Can I paste numbers with labels or units?", "Words and stray text are ignored, and only numbers separated by commas, spaces or new lines are kept. Units attached to numbers can still confuse parsing, so strip them first for safety."],
  ["What does the IQR tell me?", "It is the width of the middle half of your data, from Q1 to Q3. A large IQR beside a modest median means wide spread, and it resists distortion from a few extreme values."],
  ["How many numbers do I need for a P95?", "At least two will run, but the estimate only becomes meaningful with a decent sample. With twenty values the P95 is effectively near the maximum, so collect more observations before quoting it."]],
 related:["stats-calc", "weighted-avg", "ratio-calc", "number-sorter"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["ratio-calc"]={
 lead:"Simplify a ratio of two numbers to lowest terms and see it as a decimal, a percentage split and scaled-up versions for resizing and mixing.",
 steps:["Enter two numbers, such as 1920 x 1080, 4:6 or 1.5 to 2.5 in words.", "Press Run to read the simplified ratio and its other forms.", "Use the scaled lines when you need the same proportion at a bigger size."],
 tips:[
  "Worked example: 1920 x 1080 returns 'Simplified: 16 : 9', 'Decimal (a ÷ b): 1.7778', 'Split: 64.0% / 36.0%' and scaled versions 32 : 18, 80 : 45 and 160 : 90.",
  "For screen and image work, the simplified pair is the aspect ratio to design against, while the decimal is handy when a layout tool asks for a single width-over-height number.",
  "For mixtures, read the split line as parts of the whole. A 2 : 3 mix is 40 percent of the first ingredient and 60 percent of the second, whatever the batch size."],
 traps:[
  "Symptom: Run fails with 'Enter two numbers, e.g. 1920 x 1080 or 4:6.' Cause: fewer than two numbers were found in the text. Fix: type both sides of the ratio, with any separator you like.",
  "Symptom: 1.5 : 2.5 stays unsimplified instead of becoming 3 : 5. Cause: only whole-number pairs are reduced by their greatest common divisor. Fix: multiply decimals up to whole numbers first, here 15 : 25.",
  "Symptom: 1,920 x 1,080 simplifies to 1 : 920. Cause: the comma splits the first number, so 1 and 920 are taken as the pair. Fix: remove thousands commas before running.",
  "Symptom: a third number in 16:9:4 changes nothing. Cause: only the first two numbers are read. Fix: run pairwise ratios separately, or use the proportion tool for a missing fourth value.",
  "Limit: exactly two values, no three-part ratios, and odd inputs such as 5 : 0 or negative numbers produce formal answers like a dash decimal or a negative split rather than an error. Check the split line for sanity."],
 cheat:[{"t": "Common aspect ratios", "c": ["Size", "Ratio", "Decimal"], "r": [["1920 x 1080", "16 : 9", "1.7778"], ["1280 x 1024", "5 : 4", "1.2500"], ["1024 x 768", "4 : 3", "1.3333"], ["1080 x 1350", "4 : 5", "0.8000"], ["1080 x 1920", "9 : 16", "0.5625"]]},
  {"t": "Reading the output", "c": ["Line", "Meaning"], "r": [["Simplified", "Lowest whole-number terms"], ["Decimal", "First number divided by second"], ["Split", "Each side as a share of the total"], ["Scaled", "Same ratio at 2, 5 and 10 times"]]}],
 faq:[
  ["What does the decimal line mean?", "It is simply the first number divided by the second, shown to four decimal places. For 16 : 9 that is 1.7778, the width you get for every unit of height."],
  ["Why did my decimal ratio not simplify?", "Reduction by the greatest common divisor only runs when both numbers are whole. Scale decimals up first, so 1.5 : 2.5 becomes 15 : 25, which then reduces to 3 : 5."],
  ["How do I resize while keeping the ratio?", "Take the simplified pair and multiply both sides by the same factor, or use the scaled lines provided. For a target width, divide it by the first term and multiply the second term by that factor."],
  ["Can it handle three-part ratios like cement mixes?", "No, only the first two numbers are used and the rest are ignored. Run the pairs you care about separately, or normalise the parts to percentages yourself before comparing batches."],
  ["What separators can I type between numbers?", "Almost anything, because the tool extracts numbers from the text. Colons, x, slashes and words all work, but commas are risky since they split a thousands number into two separate values."]],
 related:["proportion", "resolution-calc", "gcd-lcm", "fractions"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["unit-price"]={
 lead:"Compare two packs by their cost for the same quantity, so a larger pack with a higher shelf price can still be judged fairly.",
 steps:["Enter Product 1 price (₹) and Product 1 quantity in your chosen unit.","Enter Product 2 price (₹) and Product 2 quantity in that same unit.","Press Run to see each cost per 100 units and which pack wins."],
 tips:[
  "Worked example with fictional prices: 249 for 500 units against 449 for 1000 units returns 'Product 1: ₹49.80 per 100 units', 'Product 2: ₹44.90 per 100 units' and 'Product 2 is cheaper per unit' by 9.8%.",
  "Convert both quantities into one unit before typing. If one label says 1 kg and the other says 500 g, enter 1000 and 500 so the per-100 figures describe the same amount of product.",
  "For multipacks, enter the total contents rather than one item. A fictional pack of 6 costing 300 against 10 costing 450 compares as 5000 against 4500 per 100 units, so the second wins by 10.0%."],
 traps:[
  "Symptom: Run fails with 'Fill all four fields with positive numbers.' Cause: at least one price or quantity is blank, zero or negative. Fix: give both products a positive price and a positive quantity, even for a free sample.",
  "Symptom: one pack looks absurdly dear, such as ₹49800.00 per 100 units beside ₹44.90. Cause: quantities were mixed, for example 0.5 for half a kilo against 1000 grams. Fix: express both quantities in grams, millilitres or pieces consistently.",
  "Symptom: both packs display ₹27.03 per 100 units yet one is declared cheaper by 0.0%. Cause: the winner uses unrounded values while the display rounds to two decimals. Fix: treat that fictional pairing, 90.00 for 333 against 90.28 for 334, as a practical tie.",
  "Symptom: the saving percentage differs from your own division. Cause: the gap is divided by the dearer unit price, so 49.80 down to 44.90 is 4.90 / 49.80 = 9.8%. Fix: use the dearer figure as the base when checking.",
  "Limit: only price and quantity enter the comparison. Quality, waste, expiry dates, storage space and whether you will finish a bulk pack before it spoils are judgement calls the numbers cannot make for you."],
 cheat:[
  {t:"Fictional quick check",c:["Pack","Example price","Quantity","Per 100 units"],r:[["Product 1","249","500","49.80"],["Product 2","449","1000","44.90"],["Winner","Product 2","-","9.8% cheaper"]]},
  {t:"Same-unit conversions",c:["Label says","Enter as grams or ml"],r:[["1 kg","1000"],["500 g","500"],["1 litre","1000"],["750 ml","750"],["1 dozen pieces","12"]]}],
 faq:[
  ["Is the bigger pack always cheaper?","No. Shelf price alone says nothing until quantity is taken into account, which is the whole point of this comparison. In the fictional example the 1000-unit pack wins, but a promoted smaller pack can easily beat a bulk size."],
  ["What does per 100 units mean?","It is the price scaled to a standard quantity of 100, whatever unit you used for both packs. Grams give a cost per 100 g, millilitres give a cost per 100 ml, and pieces give a cost per 100 pieces."],
  ["Can I compare kilograms against grams directly?","Not safely, because the tool never converts units for you. Turn kilograms into grams and litres into millilitres first, or the pack entered in the larger unit will look roughly a thousand times more expensive than it is."],
  ["When does it say the unit prices are identical?","Only when the two unrounded costs per unit match exactly, which prints 'Identical unit price.' A fictional 100 for 500 against 200 for 1000 qualifies, since both work out at ₹20.00 per 100 units."],
  ["How should I use the result for multipacks?","Enter the full contents of each multipack as its quantity and the full pack price as its price. The per-100 figure then looks large for countable items, but the cheaper verdict and percentage gap remain directly comparable."]],
 related:["discount-calc","ratio-calc","bytes","percentage"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["weighted-avg"]={
 lead:"Compute a weighted average from value-and-weight lines, such as marks with credits or ratings with counts, beside the plain average for contrast.",
 steps:["Enter one pair per line in the form value, weight, for example 85, 4.", "Press Run to compare the weighted and plain averages.", "Check the entries count matches the lines you intended to include."],
 tips:[
  "Worked example: lines 85, 4 and 72, 3 and 90, 2 return 'Weighted average: 81.778', 'Plain average (ignoring weights): 82.333', 'Total weight: 9' and 'Entries: 3', because 736 weighted points divide by 9.",
  "Weights only need the right proportions, so credits, hours, counts or percentages all work. Doubling every weight leaves the weighted average unchanged, which is a quick sanity check.",
  "When the weighted and plain averages differ a lot, the heavy lines are pulling the result. Look at which entries carry the biggest weights before quoting either figure."],
 traps:[
  "Symptom: Run fails with 'Paste lines like: 85, 4 (value, weight).' Cause: no line contained two numbers. Fix: put value first and weight second on each line, separated by a comma or space.",
  "Symptom: a line with a single number vanished from the entries count. Cause: lines with fewer than two numbers are skipped silently. Fix: add the missing weight, or delete the stray line so counts are clear.",
  "Symptom: 1,200, 3 produces a weighted average of 1.000 with total weight 200. Cause: the comma makes 1 the value and 200 the weight, and the 3 is ignored. Fix: write 1200, 3 with no thousands comma.",
  "Symptom: the weighted average shows a dash while the plain average looks normal. Cause: the weights sum to zero, so division is impossible. Fix: give at least one entry a positive weight.",
  "Limit: negative weights are accepted and can push the result outside the value range, as 80 at weight -1 with 90 at weight 2 gives 100.000. There is no grouping, median or per-line contribution breakdown."],
 cheat:[{"t": "Formula and parts", "c": ["Item", "Meaning"], "r": [["Weighted average", "Sum of value x weight, divided by sum of weights"], ["Plain average", "Each line counted equally"], ["Total weight", "Denominator of the weighted result"], ["Entries", "Lines that contained two numbers"]]},
  {"t": "Weight choices that work", "c": ["Situation", "Weight to use"], "r": [["Course marks", "Credits per course"], ["Survey ratings", "Responses per rating"], ["Portfolio returns", "Amount invested per holding"], ["Price per unit", "Quantity bought at each price"]]}],
 faq:[
  ["How is this different from a plain average?", "The plain average treats every line equally, while the weighted version lets lines with bigger weights pull the result toward their values. The tool prints both so the pull is easy to see."],
  ["Do weights have to add up to 100?", "No. Only their relative sizes matter, because the weighted total is divided by the sum of the weights. Percentages, credits and raw counts all give the same answer when proportions match."],
  ["Which number goes first on each line?", "The value first and its weight second, so 85, 4 means a mark of 85 carrying weight 4. Swapping them changes the answer, and extra numbers after the pair are ignored."],
  ["Can I include a zero-weight line?", "Yes, it counts as an entry and affects the plain average, but contributes nothing to the weighted result. If every weight is zero, the weighted line shows a dash instead of a number."],
  ["Why is my result outside the range of values?", "That happens with negative weights, which the tool accepts without warning. With all weights positive, a weighted average always lies between the smallest and largest values you entered."]],
 related:["gpa-calc", "final-grade", "percentile", "stats-calc"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["prime-check"]={
 lead:"Test whole numbers for primality, see the smallest factor of any composite, and get the next prime above each number you enter.",
 steps:["Enter one or more whole numbers, separated by spaces or commas.", "Press Run to get one verdict line per number.", "Read the factor pair for composites and the next prime on every line."],
 tips:[
  "Worked example: entering 97 returns '97 is PRIME. Next prime: 101.' while 91 returns '91 is composite' with smallest factor 7, shown as 7 × 13, and next prime 97.",
  "Paste a whole list when checking candidate sizes, hash table capacities or puzzle numbers. Each number gets its own line, in the order typed, including repeats.",
  "Use the smallest factor line to start a factorisation by hand. Divide it out, then run the quotient again to peel off the next factor until a prime remains."],
 traps:[
  "Symptom: Run fails with 'Enter a whole number (up to 100,000,000).' Cause: no usable number was found, or the only number exceeded the cap and was discarded. Fix: enter whole numbers at or below 100,000,000.",
  "Symptom: typing -7 reports that 7 is prime. Cause: the minus sign is not read as part of the number, so the absolute digits are tested. Fix: remember negatives are never prime, whatever the verdict line says.",
  "Symptom: 3.5 produces two verdicts, for 3 and for 5. Cause: the decimal point splits the input into two whole numbers. Fix: round or truncate decimals yourself before checking.",
  "Symptom: 1 and 0 are called neither prime nor composite. Cause: primality starts at 2, so both fall below the definition. Fix: treat that wording as correct, and note the next prime is still given as 2.",
  "Limit: trial division up to the square root, capped input at 100 million, and no full factorisation or prime list generation. The next prime can pass the cap, as 99,999,989 leads to 100,000,007."],
 cheat:[{"t": "First primes", "c": ["Range", "Primes"], "r": [["1 to 20", "2 3 5 7 11 13 17 19"], ["21 to 50", "23 29 31 37 41 43 47"], ["51 to 100", "53 59 61 67 71 73 79 83 89 97"]]},
  {"t": "Reading a verdict", "c": ["Wording", "Meaning"], "r": [["is PRIME", "No divisor up to its square root"], ["is composite", "Smallest factor and pair shown"], ["neither prime nor composite", "Number is 0 or 1"], ["Next prime", "First prime strictly above yours"]]}],
 faq:[
  ["Is 2 really prime, being even?", "Yes. Two has exactly two divisors, 1 and itself, which meets the definition, and it is the only even prime. Every larger even number is composite with smallest factor 2."],
  ["Why only the smallest factor, not all factors?", "The check stops at the first divisor it finds, which is the smallest. Divide that factor out and run the quotient again if you want to continue factorising by hand."],
  ["What is the largest number I can test?", "Inputs up to 100,000,000 are accepted, and anything larger is ignored rather than tested. The next-prime line can still exceed the cap slightly when your number sits just below it."],
  ["Can I check several numbers at once?", "Yes, separate them with spaces or commas and each gets its own verdict line in order. Numbers above the cap in a mixed list are silently dropped, so count the lines returned."],
  ["How does the test work under the hood?", "It tries divisors from 2 up to the square root of the number. Finding one proves compositeness, and finding none proves primality, which is exact but only practical at this size."]],
 related:["gcd-lcm", "factorial-calc", "modulo-calc", "fractions"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["gcd-lcm"]={
 lead:"Find the greatest common divisor and least common multiple of two or more whole numbers, for simplifying fractions and lining up repeating cycles.",
 steps:["Enter whole numbers separated by commas or spaces.", "Press Run to see the numbers read back, then the GCD and LCM.", "Check the read-back line matches the numbers you meant to enter."],
 tips:[
  "Worked example: 48, 180, 24 returns 'Numbers: 48, 180, 24', 'GCD: 12' and 'LCM: 720', so all three divide by 12 and their cycles first realign at 720.",
  "Divide a fraction's top and bottom by their GCD to reduce it in one step. Use the LCM as the common denominator when adding fractions with awkward denominators.",
  "For schedules, the LCM of two cycle lengths is when they coincide again. A 12-day and 18-day rota first align after 36 days, their LCM."],
 traps:[
  "Symptom: Run fails with 'Enter at least two whole numbers.' Cause: only one number, or none, was found in the text. Fix: enter at least two whole numbers separated by commas or spaces.",
  "Symptom: 12.5 and 18 come back as Numbers: 12, 5, 18 with GCD 1. Cause: the decimal point splits 12.5 into two whole numbers. Fix: scale decimals up to whole numbers before running.",
  "Symptom: -12 and 18 give the same answer as 12 and 18. Cause: minus signs are ignored when numbers are extracted. Fix: that matches the maths convention here, since GCD and LCM are reported as positive values.",
  "Symptom: 0 and 5 return GCD 5 but LCM 0, and 0 with 0 returns LCM NaN. Cause: zero has no multiples to align, and the formula divides by a zero GCD. Fix: drop zeros unless you are probing edge cases.",
  "Limit: whole numbers only, no fractions or decimals, and very large LCMs can outgrow exact integer precision in the browser. For two numbers, GCD times LCM equals their product, a handy cross-check."],
 cheat:[{"t": "Relationship and examples", "c": ["Rule", "Example"], "r": [["gcd(a,b) x lcm(a,b) = a x b", "gcd(12,18)=6, lcm=36, product 216"], ["Three numbers", "gcd(48,180,24) = 12, lcm = 720"], ["Coprime pair", "gcd(8,15) = 1, lcm = 120"]]},
  {"t": "Which one you need", "c": ["Job", "Use"], "r": [["Simplify a fraction", "GCD of top and bottom"], ["Common denominator", "LCM of the denominators"], ["Align repeating cycles", "LCM of the cycle lengths"], ["Split into equal groups", "GCD of the group sizes"]]}],
 faq:[
  ["What is the difference between GCD and LCM?", "The GCD is the largest number dividing all your inputs evenly, while the LCM is the smallest number that all your inputs divide into. One shrinks fractions, the other aligns cycles and denominators."],
  ["Can I enter more than two numbers?", "Yes, the calculation folds across the whole list, so 48, 180, 24 gives a single GCD and LCM for all three. The read-back line confirms exactly which numbers were used."],
  ["How is it computed?", "Euclid's algorithm finds each GCD by repeated remainders, and each LCM step divides by the GCD before multiplying to keep numbers smaller. That is fast even for large whole-number inputs."],
  ["Why did my decimal input change the list?", "Only digit runs are read, so a decimal point acts as a separator and 12.5 becomes 12 and 5. Multiply decimal quantities up to whole numbers first, then interpret the result at that scale."],
  ["What if the GCD comes out as 1?", "The numbers are coprime, sharing no common factor, and their LCM is simply their product. Fractions built from them are already in lowest terms and cannot be reduced further."]],
 related:["fractions", "prime-check", "ratio-calc", "modulo-calc"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["quadratic"]={
 lead:"Solve ax squared plus bx plus c equals zero, showing the discriminant, both roots whether real or complex, and the vertex of the parabola.",
 steps:["Enter coefficients a, b and c in their three boxes.", "Press Run to read the discriminant first.", "Then read the roots and the vertex, labelled minimum or maximum."],
 tips:[
  "Worked example: a 1, b -5, c 6 returns 'Discriminant: 1', roots x₁ = 3 and x₂ = 2, and 'Vertex: (2.5, -0.25)' labelled minimum, matching the factorisation with roots at 2 and 3.",
  "Glance at the discriminant before the roots. Positive means two distinct real roots, zero means one repeated root, and negative means a complex pair with no x-axis crossing.",
  "Use the vertex when the question is about a best or worst value, such as peak height or lowest cost, rather than where the curve crosses zero."],
 traps:[
  "Symptom: Run fails with 'a cannot be 0 (that is a linear equation).' Cause: a is zero or blank, so the squared term vanishes. Fix: enter a non-zero a, or solve the linear equation bx plus c equals zero directly.",
  "Symptom: roots and vertex all show NaN with a complex heading. Cause: b or c was left blank, making the discriminant NaN, which falls into the complex branch. Fix: fill all three coefficient boxes, using 0 where a term is absent.",
  "Symptom: with a negative, x₁ is smaller than x₂, as in -2 then 2. Cause: x₁ uses the plus square-root branch, and dividing by a negative a flips the order. Fix: treat the pair as a set, not a sorted list.",
  "Symptom: a root like 0.3333 does not satisfy the equation exactly when substituted. Cause: roots and vertex are rounded to four decimal places for display. Fix: keep more digits in your own working for follow-on calculations.",
  "Limit: one equation at a time, coefficients only rather than a typed expression, and no graph, factorisation steps or completing-the-square working. The discriminant itself is shown unrounded, unlike the roots."],
 cheat:[{"t": "Formulas used", "c": ["Item", "Formula"], "r": [["Discriminant", "b^2 - 4ac"], ["Roots", "(-b +/- sqrt(D)) / 2a"], ["Vertex x", "-b / 2a"], ["Vertex y", "Value of the quadratic at vertex x"]]},
  {"t": "Discriminant guide", "c": ["Discriminant", "Roots", "Graph"], "r": [["Positive", "Two distinct real roots", "Crosses x-axis twice"], ["Zero", "One repeated root", "Touches x-axis at vertex"], ["Negative", "Complex conjugate pair", "Never reaches x-axis"]]}],
 faq:[
  ["What does the vertex tell me?", "It is the turning point of the parabola, a minimum when a is positive and a maximum when a is negative. Its x value is also midway between the two roots."],
  ["What if there is no bx term or no constant?", "Enter 0 in that coefficient box rather than leaving it blank. Blank b or c produces NaN results, while an explicit zero solves cleanly, as x squared minus 4 shows."],
  ["Why are complex roots shown with i?", "A negative discriminant means the square root step leaves the real numbers, giving a conjugate pair with imaginary parts. The graph then sits entirely above or below the x-axis."],
  ["How accurate are the printed roots?", "They are rounded to four decimal places, with trailing zeros dropped, so 3 prints as 3 and a third prints as 0.3333. Use the discriminant and formula for higher precision work."],
  ["Can I type the whole equation instead?", "No, the three coefficient boxes are the only inputs. Rearrange your equation into ax squared plus bx plus c equals zero first, watching signs when moving terms across the equals sign."]],
 related:["scientific-calc", "projectile", "matrix-calc", "log-calc"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["fractions"]={
 lead:"Add, subtract, multiply or divide two fractions and get the simplified result with its decimal value and mixed-number form.",
 steps:["Type the sum in the form 1/2 + 3/4, with whole-number numerators and denominators.", "Press Run to read the simplified result, decimal and mixed number.", "Check the operator you typed matches the operation you wanted."],
 tips:[
  "Worked example: 1/2 + 3/4 returns 'Result: 5/4', 'Decimal: 1.25' and 'Mixed number: 1 1/4', while 2/3 * 3/5 returns 2/5 with decimal 0.4.",
  "Convert mixed numbers to improper fractions before typing, so one and a half becomes 3/2. The result comes back in mixed form whenever it exceeds one whole.",
  "For division, remember the second fraction flips. Entering 1/2 / 3/4 gives 2/3, because a half contains two thirds of a three-quarter measure."],
 traps:[
  "Symptom: Run fails with 'Write it like: 1/2 + 3/4  (operators + - * /)'. Cause: the input was a mixed number, a decimal, a negative denominator or had extra words. Fix: write exactly fraction, operator, fraction, with signs only on numerators.",
  "Symptom: Run fails with 'Denominator cannot be 0.' Cause: either fraction has zero underneath. Fix: correct the denominator, since division by zero has no value to simplify.",
  "Symptom: Run fails with 'Cannot divide by a zero fraction.' Cause: the second fraction has numerator 0 in a division. Fix: check whether you meant to multiply, or whether the zero belongs elsewhere.",
  "Symptom: the decimal for 2/3 shows 0.666667 rather than repeating forever. Cause: decimals are rounded to six places with trailing zeros trimmed. Fix: quote the fraction itself when exactness matters.",
  "Limit: exactly two fractions and one operator per run, no brackets, powers or chained sums. Very large numerators and denominators can also outgrow exact integer precision in the browser."],
 cheat:[{"t": "Operation rules", "c": ["Operation", "Method"], "r": [["a/b + c/d", "(ad + cb) / bd, then simplify"], ["a/b - c/d", "(ad - cb) / bd, then simplify"], ["a/b x c/d", "ac / bd, then simplify"], ["a/b / c/d", "ad / bc, then simplify"]]},
  {"t": "Input forms", "c": ["You type", "Accepted"], "r": [["1/2 + 3/4", "Yes"], ["1 1/2 + 1/4", "No, use 3/2 + 1/4"], ["0.5/1 + 1/4", "No, decimals rejected"], ["-1/2 + 1/4", "Yes, sign on numerator"]]}],
 faq:[
  ["Is the result always simplified?", "Yes, numerator and denominator are divided by their greatest common divisor, so 2/4 plus 0/1 returns 1/2. The sign is also normalised onto the numerator when needed."],
  ["Which operator symbols can I use?", "Plus, minus, star and slash work, and so do the multiplication and division signs and the letter x for multiply. Spaces around the operator are optional, but nothing else may follow the sum."],
  ["How do I enter a mixed number?", "Convert it first: multiply the whole part by the denominator, add the numerator, and keep the denominator. One and a half becomes 3/2, ready to combine with the other fraction."],
  ["Why does the mixed number sometimes repeat the result?", "When the answer is smaller than one whole, or negative with no whole part, there is no mixed form to show, so the plain fraction is repeated on that line."],
  ["Can I chain three fractions together?", "Not in one run. Solve the first pair, then use that simplified result as the first fraction of a second run with the third fraction and its operator."]],
 related:["gcd-lcm", "ratio-calc", "proportion", "percentage"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["proportion"]={
 lead:"Solve a : b = c : x for the missing fourth value, the rule of three behind scaling recipes, maps, screen sizes and mixtures.",
 steps:["Enter a and b, the known pair, then c, the new first value.", "Press Run to read x and the check line.", "Confirm the units on both sides match before using the answer."],
 tips:[
  "Worked example: a 2, b 3, c 7 returns '2 : 3 = 7 : x', 'x = 10.5' and 'Check: 2 × 10.5 = 3 × 7 = 21', so scaling 2 up to 7 scales 3 up to 10.5.",
  "Line the quantities up carefully: a and c must be the same kind of thing, and b and x the other kind. Swapping c into the wrong slot is the classic scaling mistake.",
  "For a recipe, let a be the original servings, b an ingredient amount, and c the servings you want. The answer x is that ingredient at the new scale."],
 traps:[
  "Symptom: Run fails with 'a cannot be 0.' Cause: a is zero or blank, and the formula divides by a. Fix: put the non-zero known quantity in a, rearranging the proportion if needed.",
  "Symptom: x and the check line show NaN. Cause: b or c was left blank, so the arithmetic has nothing to work with. Fix: fill all three boxes, entering 0 explicitly where a quantity is truly zero.",
  "Symptom: x shows 0.333 while the check line uses 0.3333 and claims equality with 1. Cause: the headline value is rounded harder than the check value. Fix: carry more digits yourself when precision matters.",
  "Symptom: the answer is negative for a recipe or map. Cause: a negative coefficient was entered, and the sign flows through the formula. Fix: check for a stray minus sign in a, b or c.",
  "Limit: direct proportion only, where both sides grow together. Inverse relationships, such as more workers taking less time, need the reciprocal arrangement, and there is no unit conversion built in."],
 cheat:[{"t": "Formula and example", "c": ["Given", "x"], "r": [["a : b = c : x", "x = b x c / a"], ["3 : 4 = 600 : x", "x = 800"], ["2 : 3 = 7 : x", "x = 10.5"]]},
  {"t": "Setting up the proportion", "c": ["Slot", "Holds"], "r": [["a", "Known first quantity"], ["b", "Known second quantity"], ["c", "New first quantity, same kind as a"], ["x", "Answer, same kind as b"]]}],
 faq:[
  ["Is this the same as the rule of three?", "Yes. Three known values in a proportion determine the fourth, here by multiplying b by c and dividing by a. The check line shows the cross-products matching."],
  ["How do I scale a recipe with it?", "Set a to the original servings, b to one ingredient amount, and c to the servings you want. Repeat per ingredient, keeping units consistent, to get the full scaled list."],
  ["What if the relationship is inverse?", "Then this direct form gives the wrong direction, as with workers and time. Swap one pair before solving, or compute the total work first and divide by the new crew size."],
  ["Why is x rounded in the headline?", "The headline passes through locale formatting, which shows at most three decimal places, while the check line keeps four. For money or measurements, recompute with full precision before rounding."],
  ["Can a, b or c be decimals?", "Yes, all three boxes accept decimal values, and x can come out fractional. Only a must be non-zero, since it is the divisor in the formula."]],
 related:["ratio-calc", "fractions", "unit-price", "resolution-calc"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["date-add"]={
 lead:"Add or subtract a number of calendar days from a date and see the resulting date with its weekday.",
 steps:["Enter the start date as YYYY-MM-DD.","Set Days, using a negative number to subtract.","Press Run."],
 tips:[
  "Worked example: start date 2026-12-09 with Days set to 60 returns '+60 days' pointing to 2027-02-07 (Sunday), counting every calendar day including weekends, month ends and the turn of the year.",
  "Use it for warranty ends, return windows and deadlines that are stated in plain calendar days rather than working days.",
  "Set Days negative to find when a period began, for example -9 from 9 December 2026 gives 2026-11-30 (Monday)."],
 traps:[
  "Symptom: Run fails with 'Enter a date as YYYY-MM-DD.' Cause: the date was typed as 09/12/2026 or similar. Fix: rewrite it year first with hyphens, such as 2026-12-09, then run again.",
  "Symptom: 2026-02-30 plus 1 day returns 2026-03-03 instead of an error. Cause: impossible dates roll forward into the next month. Fix: check the day exists in that month before trusting the result.",
  "Symptom: clearing the Days box gives '+0 days' and the same date back. Cause: a blank or non-numeric count is treated as zero. Fix: type the number of days explicitly, negative to subtract.",
  "Symptom: 2.9 days moves the date by only 2. Cause: the count is read as a whole number and the fraction is dropped. Fix: round the period yourself first if part-days matter to the deadline.",
  "Limit: calendar days only, with no holiday or weekend awareness. For working-day arithmetic use Business Days Adder, and for spans between two dates use Working Days Calculator."],
 cheat:[{t:"Examples",c:["Start","Days","Result"],r:[["2026-12-09","60","2027-02-07 (Sunday)"],["2026-12-09","-9","2026-11-30 (Monday)"],["2026-02-28","1","2026-03-01"]]},
  {t:"Input rules",c:["Field","Rule"],r:[["Start date","YYYY-MM-DD only"],["Days","Whole number, negative subtracts"],["Blank Days","Treated as 0"]]}],
 faq:[
  ["Does it handle month ends and leap years?","Yes. The arithmetic rides on the browser's Date handling, so adding days across February in a leap year, or across New Year, lands on the correct calendar date with the right weekday shown beside it."],
  ["Why does the result show the weekday?","Because deadlines often hinge on it: a date falling on a Sunday may roll to Monday under contract or court rules. Seeing the weekday immediately saves opening a calendar to check what kind of day you landed on."],
  ["Can I add months or years instead?","Not directly, since the box counts days only. Convert the period to days yourself, remembering months differ in length, or add a year as 365 or 366 days depending on whether a 29 February falls inside the span."],
  ["What time zone is used?","The start date is read as local midnight in your browser, and the result is a plain calendar date with no time attached. That keeps day counts stable wherever you are, unlike timestamp-based calculators that can shift by an hour."],
  ["How is this different from Business Days Adder?","This tool counts every day on the calendar, weekends included, which suits warranties and return windows. Business Days Adder skips Saturdays and Sundays, which suits notice periods and service-level promises written in working days."]],
 related:["business-days","working-days","countdown","week-num"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["countdown"]={
 lead:"Show the exact time from now until a date and time, or since it if it has passed, broken into days, hours, minutes and seconds with totals alongside.",
 steps:["Enter a date like 2027-02-01, or add a time such as 2027-02-01 09:30.","Press Run.","Rerun whenever you want a refreshed figure; the result is a snapshot."],
 tips:["Worked example: run on Friday 11 December 2026 at 22:00 IST, entering 2027-02-01 09:30 reported that Monday as '51 days, 11 hours, 29 minutes, 37 seconds' away, with totals of 51.48 days and 1,235 hours.","Always include a time for deadlines, launches and travel, because a bare date is read as midnight UTC rather than midnight where you are. The weekday in the first line helps confirm you picked the right day.","Read the totals line when planning in bulk: total days suits project timelines, while total hours suits shift rosters and equipment hire. The broken-down line is better for sharing a human-friendly figure."],
 traps:["Symptom: Run fails with 'Enter a date like 2027-02-01 (or 2027-02-01 09:30).' Cause: the text could not be read as a date at all. Fix: use the year-month-day order shown, with an optional 24-hour time after a space.","Symptom: a date-only entry lands at 5:30 AM in India instead of midnight. Cause: a bare date is parsed as midnight UTC, then shown in your time zone. Fix: add an explicit time, such as 2027-02-01 00:00, for local midnight.","Symptom: 2027-02-30 is accepted and quietly becomes 2 March. Cause: impossible dates roll over into the next month instead of erroring. Fix: check the weekday and date in the first output line against what you intended.","Symptom: 01/02/2027 is read as 2 January, not 1 February. Cause: slash dates follow month-first parsing. Fix: stick to the unambiguous 2027-02-01 form so day and month cannot swap.","Limit: this is a one-shot calculation, not a live ticker or alarm, and it counts calendar time including weekends. Use Countdown Timer for a running timer and Working Days for business-day spans."],
 cheat:[
  {t:"Accepted input",c:["Form","Example"],r:[["Date only (midnight UTC)","2027-02-01"],["Date and local time","2027-02-01 09:30"],["Avoid","01/02/2027, read month-first"]]},
  {t:"Output lines",c:["Line","Shows"],r:[["First","Date, weekday, past or from now"],["Second","Days, hours, minutes, seconds"],["Total","Decimal days and whole hours"]]}],
 faq:[
  ["Why does the result say in the past?","The moment you entered is earlier than your current clock, so the tool flips direction and reports how long ago it was. The same breakdown and totals are shown, just measured backwards from now."],
  ["Does it tick down live?","No. Each run calculates once from the current clock and then sits still, seconds included. Press Run again for a fresh figure, or use Countdown Timer when you need a continuously running display."],
  ["Which time zone is used?","A date with a time is read in your local time zone, while a bare date is read as midnight UTC and then converted for display. Adding an explicit time removes that ambiguity for anything time-critical."],
  ["What do the totals mean?","Alongside the days-hours-minutes-seconds breakdown, the tool gives the whole span as decimal days to two places and as whole hours. Those totals are handy for planning, where a single number beats a four-part breakdown."],
  ["What if I type an impossible date?","It may roll over instead of failing: 30 February becomes 2 March in a non-leap year. Always glance at the date and weekday echoed in the first line to confirm the tool understood the day you meant."]],
 related:["countdown-timer","date-add","relative-time","time-calc"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["relative-time"]={
 lead:"Turn a past or future date into a phrase such as 3 days ago or in 2 months, with the exact distance in days, hours and minutes.",
 steps:["Type a date such as 2026-12-08, adding a time like 14:00 when the hour matters.", "Run the converter and read the friendly phrase on the first line.", "Use the Exact line when you need whole days, hours and minutes instead."],
 tips:[
  "Worked example: run on Friday 11 December 2026 at 22:16 IST, entering 2026-12-08 returned '3 days ago' and 'Exact: 3 days, 88 hours, 5326 minutes'. The same input gives a larger distance every day after that.",
  "Add a time for same-day events, for example 2026-12-11 21:00, so the answer can say 1 hour ago rather than rounding a whole date to days.",
  "Use the friendly phrase in messages and changelogs, and the Exact line in support notes where someone may need to check the arithmetic."],
 traps:[
  "Symptom: Run fails with 'Enter a date like 2026-11-29.' Cause: the text could not be read as a date, as with 29-11-2026 or an empty box. Fix: write year first, then month, then day, with hyphens between them.",
  "Symptom: a date three calendar days back shows 88 hours, not about 94. Cause: a date with no time is read as midnight UTC, which is 05:30 in India. Fix: add your local time, such as 2026-12-08 22:16, for a true span.",
  "Symptom: 2026-02-30 is accepted instead of rejected. Cause: the browser date parser rolls impossible days into the next month. Fix: check February and month-end dates yourself before quoting the result to anyone.",
  "Symptom: a span of 30 days already reads '1 month ago', and 365 days reads '1 year ago'. Cause: months are fixed at 30 days and years at 365.25 days. Fix: treat long spans as approximations and quote the Exact line.",
  "Limit: everything is measured against your device clock at the moment you run it, so a wrong clock or time zone shifts the answer. There is no way to compare two chosen dates with each other."],
 cheat:[
  {t:"How the phrase is chosen",c:["Distance", "Shown as"],r:[["Under 60 seconds", "seconds"], ["Under 60 minutes", "minutes"], ["Under 24 hours", "hours"], ["Under 30 days", "days"], ["Under 365.25 days", "months of 30 days"], ["Longer", "years of 365.25 days"]]},
  {t:"Input forms",c:["You type", "How it is read"],r:[["2026-12-08", "Midnight UTC that day"], ["2026-12-08 14:00", "That local time"], ["2026/12/01", "Accepted, 1 December"], ["29-11-2026", "Rejected with an error"], ["Future date", "Phrase starts with in"]]}],
 faq:[
  ["Why does the answer change daily?","The distance is measured from the current moment on your device, not from a fixed reference date. A date that is 3 days ago today becomes 4 days ago tomorrow, and the Exact minutes keep growing between runs."],
  ["Is the phrase rounded or cut off?","It is cut off to whole units, never rounded up. A gap of 2 days and 23 hours still reads 2 days, and 59 minutes reads 59 minutes rather than 1 hour. The Exact line shows the fuller distance."],
  ["Can I enter a future date?","Yes. Future dates produce phrases beginning with in, such as in 2 days, using the same unit ladder. The Exact line still reports positive days, hours and minutes, so direction comes only from that first phrase."],
  ["Why is a month exactly 30 days?","The tool uses fixed lengths so the phrase stays simple: 30 days for a month and 365.25 days for a year. Calendar months vary, so treat month and year phrases as friendly approximations, not precise anniversaries."],
  ["Does my time zone matter?","Yes, twice over. Your device clock sets the present moment, and a date without a time is read as midnight UTC, which lands at different local times worldwide. Adding an explicit time removes most of that ambiguity."]],
 related:["countdown", "date-add", "timestamp", "week-num"]
};

TOOL_DOCS["week-num"]={
 lead:"Find the ISO 8601 week number of any date, the ISO week-year it belongs to, and the Monday and Sunday bounding that week.",
 steps:["Enter a date as YYYY-MM-DD, or leave the box empty for today.", "Press Run to read the date, ISO week and week span.", "Note the week-year, which can differ from the calendar year near January."],
 tips:[
  "Worked example: 2026-12-09 returns 'Date: 2026-12-09', 'ISO week: 50 of 2026' and 'Week runs: 2026-12-07 (Mon) → 2026-12-13 (Sun)', so that Wednesday sits in week 50.",
  "Quote the week-year with the week number in plans and filenames. Week 53 of 2026 runs into January 2027, and dropping the year invites off-by-one confusion.",
  "Use the Monday date as a stable label for weekly reports. It is unambiguous across year boundaries in a way a bare week number never is."],
 traps:[
  "Symptom: Run fails with 'Enter a date as YYYY-MM-DD.' Cause: the text could not be parsed as a date in that shape. Fix: write the year first with dashes, for example 2026-12-09.",
  "Symptom: 2027-01-01 reports ISO week 53 of 2026. Cause: ISO weeks belong to the year containing their Thursday, and that Friday's week is mostly in 2026. Fix: trust the week-year shown, not the calendar year.",
  "Symptom: entering 2026-02-30 returns a March date instead of an error. Cause: the overflowing day rolls into the next month when parsed. Fix: check the echoed Date line against what you typed.",
  "Symptom: an empty box gives a week you did not expect. Cause: empty input means today on your device, including its time zone. Fix: type the explicit date when checking a deadline in another region.",
  "Limit: ISO numbering only, with Monday starts, which differs from US-style Sunday-start weeks. There is no conversion the other way, from a week number back to its dates, and no week-of-month figure."],
 cheat:[{"t": "ISO week facts", "c": ["Rule", "Detail"], "r": [["First day", "Monday"], ["Week 1", "Contains the first Thursday of the year"], ["Weeks per year", "52 or 53"], ["Week-year", "Year of the week's Thursday"]]},
  {"t": "Boundary examples", "c": ["Date", "ISO week"], "r": [["2026-12-09", "Week 50 of 2026"], ["2027-01-01", "Week 53 of 2026"], ["2026-01-01", "Week 1 of 2026"], ["2023-01-01", "Week 52 of 2022"]]}],
 faq:[
  ["Why can 1 January belong to last year's week?", "ISO week 1 is the week containing the first Thursday of the new year. A 1 January falling on Friday, Saturday or Sunday can sit in week 52 or 53 of the previous week-year."],
  ["What does an empty input do?", "It uses today's date from your device, then reports that date, its ISO week and the Monday to Sunday span. Type a date explicitly when you need a different day."],
  ["How is ISO numbering different from US weeks?", "ISO weeks start on Monday and week 1 contains the first Thursday, giving 52 or 53 weeks. US-style numbering often starts on Sunday and counts the week containing 1 January as week 1."],
  ["Can I go from a week number to its dates?", "Not directly here. Enter a date inside the target week, such as its Monday if you know it, and the result prints the full Monday to Sunday span for that week."],
  ["Which date should I label a weekly report with?", "The Monday of the ISO week is a clear, sortable label, ideally paired with the week-year and number. That combination stays unambiguous across December and January boundaries."]],
 related:["date-add", "business-days", "countdown", "world-clock"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["world-clock"]={
 lead:"See the current time in eleven cities plus UTC, from Hyderabad to San Francisco, calculated from your own device clock with daylight saving handled for you.",
 steps:["Press Run.","Read the weekday and time for each city, noting where the date has already changed.","Press Run again to refresh the snapshot."],
 tips:["Worked example: run on Friday 11 December 2026 at 22:00:22 in Hyderabad, the list showed Dubai 20:30, London 16:30, New York 11:30 and San Francisco 08:30 that Friday, while Singapore, Tokyo and Sydney had already reached Saturday.","Check the weekday column before messaging anyone: when Hyderabad is late on Friday, Singapore and Sydney are into Saturday, and the American cities are still in their Friday morning.","Use this for a quick 'what time is it there now' glance. For choosing a future meeting slot across zones, Meeting Planner works from a fixed UTC time and lays the cities out for comparison."],
 traps:["Symptom: every city looks wrong by the same amount. Cause: the calculation starts from your device clock, so a wrong system time shifts all twelve rows. Fix: correct the device clock or enable automatic time, then rerun.","Symptom: the seconds never move. Cause: the output is a snapshot taken when you pressed Run, not a live clock. Fix: press Run again whenever you need the current second.","Symptom: a city you need is absent. Cause: the list is fixed at eleven cities plus UTC, with no way to add more. Fix: use the nearest listed city in the same zone, or Meeting Planner for other combinations.","Symptom: London matches UTC in winter but sits an hour ahead in summer. Cause: daylight saving shifts some zones, and the browser's time zone data applies it automatically. Fix: trust the displayed time over memorised offsets.","Limit: it converts only the present moment. You cannot ask what 15:00 in Berlin will be in Tokyo next Tuesday, and no numeric offsets are shown, so planning ahead needs a different tool."],
 cheat:[
  {t:"Standard offsets from UTC (daylight saving shifts some)",c:["City","Standard","Summer"],r:[["Hyderabad (IST)","+5:30","none"],["Dubai","+4","none"],["London","+0","+1"],["Berlin","+1","+2"],["New York","-5","-4"],["Chicago","-6","-5"],["Denver","-7","-6"],["San Francisco","-8","-7"],["Singapore","+8","none"],["Tokyo","+9","none"],["Sydney","+10","+11"],["UTC","+0","none"]]},
  {t:"Reading the snapshot",c:["Detail","Why it helps"],r:[["Weekday per city","Spots date-line differences"],["Seconds shown","Confirms how fresh the snapshot is"],["UTC row","Anchors logs and schedules"]]}],
 faq:[
  ["Can I add my own cities?","No, the list is fixed at eleven cities plus UTC. If your city shares a zone with a listed one, such as Mumbai with Hyderabad, that row gives your time too; otherwise a meeting planner tool suits better."],
  ["Is daylight saving handled?","Yes. Times come from the browser's time zone database, so London, Berlin, the American cities and Sydney shift automatically on the right dates. You do not need to remember which offset applies this month."],
  ["Why do some cities show a different day?","Because the same instant falls on different calendar dates around the world. Late evening in Hyderabad is already the next morning in Sydney, while San Francisco is still in the previous morning, hence the weekday column."],
  ["Does the clock update by itself?","No. Each press of Run takes a fresh snapshot, seconds and all, and the display then stays frozen. Rerun it whenever you need the current time rather than leaving the page open as a clock."],
  ["Where does the time come from?","From your own device clock, converted into each zone locally. Nothing is fetched from a time server, so the rows are only as accurate as the clock on the phone or computer you are using."]],
 related:["meeting-planner","time-calc","timestamp","week-num"]};

TOOL_DOCS["random-picker"]={
 lead:"Pick one or more winners from a pasted list, one entry per line, using cryptographic randomness so nobody is picked twice in one draw.",
 steps:["Paste the entries with exactly one name or item on each line.", "Set How many to pick, up to the number of entries in the list.", "Run the draw and read the picked entries under the count line."],
 tips:[
  "Worked example: the five lines Mira, Arun, Sara, Kabir and Lena with How many to pick set to 2 returned 'Picked 2 of 5:' followed by Mira and Sara on one executed run. Your winners will differ each time.",
  "For a public draw, agree the list and pick count first, share your screen, then run once. Screenshot the result, since there is no seed or history to reproduce it later.",
  "Shuffle a whole list by asking to pick every entry. The output then lists all names in random order, which works as a quick speaking or batting order."],
 traps:[
  "Symptom: Run fails with 'Paste a list first.' Cause: the box held only blank lines and spaces, which are stripped away. Fix: paste at least one real entry, one per line, before running the draw.",
  "Symptom: 'Mira, Arun, Sara' on one line is picked as a single entry. Cause: only line breaks separate entries, commas mean nothing here. Fix: put each name on its own line, however the list arrived.",
  "Symptom: asking for 10 winners from five names returns all five, and asking for 0 returns one. Cause: the count is clamped between 1 and the list length. Fix: read the 'Picked N of M' line to confirm what actually happened.",
  "Symptom: the same name can win twice when it appears on two lines. Cause: duplicate lines count as separate entries with separate chances. Fix: remove repeated lines first when each person should have exactly one chance.",
  "Limit: winners come out in shuffled order, not the order they had in your list, and there is no weighting, seed or audit log. For numbers in a range instead of names, use Random Number Generator."],
 cheat:[
  {t:"Draw behaviour",c:["Item", "Detail"],r:[["Input", "One entry per line"], ["Blank lines", "Ignored"], ["Method", "Random key per entry, lowest keys win"], ["Repeats", "None, unless a name is listed twice"], ["Count", "Clamped to 1 to list length"]]},
  {t:"Choosing a random tool",c:["Need", "Tool"],r:[["Unique winners from names", "This picker"], ["Numbers in a range", "Random Number Generator"], ["Balanced groups", "Random Team Generator"], ["Dice and coin", "Dice Roller & Coin Flip"]]}],
 faq:[
  ["Is the draw fair?","Each entry receives an independent cryptographic random key and the lowest keys win, so every entry has the same chance and none can repeat. Fairness still depends on the list itself being complete and free of duplicates."],
  ["Can I pick more winners than entries?","No. Asking for more than the list holds simply returns the whole list in shuffled order, and the heading tells you so, for example 'Picked 5 of 5:'. Add more entries if you genuinely need more winners."],
  ["Are blank lines and spaces a problem?","No. Blank lines are ignored and spaces around each entry are trimmed before the draw, so a pasted list with gaps still works. The heading count reflects only the real entries that remained after that cleanup."],
  ["Why is the order of winners scrambled?","Winners are listed in the order their random keys ranked, not their position in your list. That ordering is itself random, so the first name shown is not more of a winner than the second."],
  ["Can I rerun until I like the result?","Technically yes, but that destroys the fairness the tool is for. Decide the list and count in advance, run once in view of anyone affected, and keep a screenshot as the record of the draw."]],
 related:["team-generator", "random-num", "dice", "coin-flip"]
};

TOOL_DOCS["name-gen"]={
 lead:"Generate plausible first-and-last names for test data, mock users and demos from built-in Indian and Western lists, without using a real person's details.",
 steps:["Set How many; the default is 8 and the maximum is 100.","Choose Style: Indian, Western or Mixed.","Press Run and copy one generated name per line."],
 tips:[
  "Worked example: How many 8 with Style Indian produced Arjun Mehta, Manoj Nair, Rahul Kulkarni, Meena Khan, Divya Verma, Manoj Gupta, Meena Rao and Pooja Patel on one executed run. Your names will differ each time.",
  "Choose Indian or Western when a demo needs a consistent locale feel. Choose Mixed when a test dataset should draw each whole name from either list, with the style picked separately for every line.",
  "Generate a larger batch than you need and delete awkward or repeated combinations before pasting names into screenshots, seed data or classroom examples."],
 traps:[
  "Symptom: the same first name, or even the same full name, appears more than once. Cause: every line is drawn independently and nothing removes duplicates. Fix: generate extras and de-duplicate the list before using it as unique test users.",
  "Symptom: How many 0 or a blank box returns 8 names, while -3 returns 1 and 101 returns 100. Cause: blank or zero falls back to the default 8, then the count is clamped to 1 to 100. Fix: type a whole number inside that range.",
  "Symptom: 2.9 in How many produces only 2 names. Cause: the field is read as a whole number and the fraction is dropped. Fix: round the batch size yourself before running.",
  "Symptom: a generated name matches somebody real. Cause: the lists hold common names, 20 Indian first names with 15 surnames and 16 Western first names with 15 surnames, so combinations can coincide with real people. Fix: treat output as fictional test data only, never as an identity.",
  "Limit: names only, with no email addresses, usernames, ages, genders, addresses or seed for reproducing a batch. Mixed style also chooses its list with ordinary Math.random, although the name picks themselves use the cryptographic source."],
 cheat:[{t:"Styles and list sizes",c:["Style","First names","Surnames","Combinations"],r:[["Indian","20","15","300"],["Western","16","15","240"],["Mixed","Either list per name","Matching list","540 across both"]]},
  {t:"Count field behaviour",c:["You enter","Names returned"],r:[["8","8"],["0 or blank","8, the default"],["-3","1"],["101","100"],["2.9","2"]]}],
 faq:[
  ["Are these names safe for demos?","Yes, that is their purpose: mock users, screenshots, seed rows and classroom examples. They are assembled from short built-in lists rather than copied from real records, although a common combination can still coincide with an actual person by chance."],
  ["Why do names repeat in a big batch?","Each line is an independent draw, so repeats become likely as the batch approaches the few hundred combinations each style can form. Generate more names than needed, remove duplicates, and keep only the unique rows your test data requires."],
  ["What does Mixed style actually mix?","For every line it first chooses Indian or Western at random, then draws both the first name and surname from that one list. It does not pair an Indian first name with a Western surname, or the reverse."],
  ["Can I reproduce the same batch later?","No. There is no seed box and no history, so pressing Run always draws a fresh set. Copy or save a batch you like before running again, especially if screenshots or fixtures already depend on those exact names."],
  ["Does it create emails or usernames too?","No, the output is one full name per line and nothing else. If a fixture also needs contact details, invent clearly fake values yourself, such as addresses on an example domain, rather than attaching a generated name to real-looking data."]],
 related:["random-generator","random-values","team-generator","random-picker"]
};

TOOL_DOCS["tdee"]={
 lead:"Estimate resting calories (BMR) with the Mifflin-St Jeor equation, then daily maintenance and cut or bulk targets by activity level.",
 steps:["Choose Sex and enter Age, Weight (kg) and Height (cm).","Pick an Activity level.","Press Run."],
 tips:[
  "Worked example: female, age 34, 64 kg, 165 cm, Light activity gives BMR (resting): 1,340 kcal/day, TDEE (maintenance): 1,843 kcal/day, Mild cut: 1,593, Cut: 1,343 and Lean bulk: 2,093 kcal/day, with a note that real needs vary by 10 to 15 percent.",
  "Treat the maintenance figure as a starting estimate, then adjust from your real weight trend over two or three weeks of consistent eating.",
  "Pick the activity level for your whole week, not your best gym day; overestimating activity is the commonest reason targets come out too high."],
 traps:[
  "Symptom: Run fails with 'Fill age, weight and height.' Cause: one of those three boxes is empty or zero. Fix: complete all three, in years, kilograms and centimetres, before running.",
  "Symptom: maintenance calories look far too generous. Cause: Athlete or Active was chosen for a mostly desk-bound week. Fix: drop one activity level and compare; each step multiplies BMR by a noticeably larger factor.",
  "Symptom: the Cut line sits near or below BMR. Cause: it is simply maintenance minus 500, with no safety floor. Fix: prefer the Mild cut line, and get professional guidance before eating below resting needs.",
  "Symptom: results differ from another calculator. Cause: it may use a different equation or activity factors. Fix: check that it also uses Mifflin-St Jeor, whose male and female forms differ by a constant.",
  "Limit: estimates only, rounded to whole kilocalories, with fixed offsets of 250 and 500. The output itself warns that real needs vary by roughly 10 to 15 percent, and it is not medical advice."],
 cheat:[{t:"Activity multipliers",c:["Level","Multiplier"],r:[["Sedentary","1.2"],["Light (1 to 3 days)","1.375"],["Moderate (3 to 5 days)","1.55"],["Active (6 to 7 days)","1.725"],["Athlete","1.9"]]},
  {t:"BMR formula (Mifflin-St Jeor)",c:["Sex","Equation"],r:[["Male","10 x kg + 6.25 x cm - 5 x age + 5"],["Female","10 x kg + 6.25 x cm - 5 x age - 161"]]}],
 faq:[
  ["What is the difference between BMR and TDEE?","BMR is the energy your body uses at complete rest, while TDEE multiplies that by an activity factor to estimate a full day's burn. Eating near TDEE should hold weight roughly steady; the cut and bulk lines shift it deliberately."],
  ["Which activity level should I choose?","Match it to your typical week: desk work with little exercise is Sedentary, training one to three days is Light, three to five is Moderate. When torn between two levels, the lower one usually gives the more honest target."],
  ["Why do male and female results differ?","The Mifflin-St Jeor equation uses a different constant for each sex, plus 5 for males and minus 161 for females, reflecting average differences in body composition. Age, weight and height enter both forms in exactly the same way."],
  ["How fast should weight change on the cut lines?","The Mild cut removes 250 kilocalories a day and the Cut removes 500, which in theory is roughly a quarter to half a kilogram a week. Real loss is bumpier, so judge by the trend over several weeks, not single weigh-ins."],
  ["When should I recalculate?","Recalculate after a noticeable weight change, a new training routine, or a job that changes how much you move. The inputs are quick to update, and stale figures quietly turn a sensible target into the wrong one."]],
 related:["macros","bmi","hydration","sleep-calc"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["fuel-cost"]={
 lead:"Estimate how many litres a journey needs and what that fuel costs, from distance, vehicle mileage and a fuel price you supply.",
 steps:["Enter the one-way trip length in Distance (km).","Enter your vehicle figure in Mileage (km/l).","Enter Fuel price (₹/l) using a price you have checked yourself.","Press Run for litres, trip cost, cost per kilometre and the doubled round trip."],
 tips:[
  "Worked example with fictional figures: 450 km at 16 km/l with an example fuel price of ₹100 per litre returns 'Fuel needed: 28.13 litres', 'Trip cost: ₹2,812.5', 'Running cost: ₹6.25 per km' and a 900 km round trip at ₹5,625.",
  "Measure mileage from your own fill-ups rather than trusting a brochure. Note the odometer at a full tank, drive normally, then divide kilometres covered by litres needed to refill to full again.",
  "Test a pessimistic mileage before a long drive. At the same fictional 450 km and example ₹100 price, dropping from 16 to 12 km/l lifts fuel from 28.13 to 37.50 litres and cost from ₹2,812.5 to ₹3,750."],
 traps:[
  "Symptom: Run fails with 'Fill distance, mileage and price.' Cause: one of the three fields is blank, zero or negative. Fix: supply a positive distance, a positive mileage and a positive fuel price you have verified.",
  "Symptom: litres look far too high, such as 48.00 litres for a fictional 300 km. Cause: a consumption figure of 6.25 litres per 100 km was typed into Mileage (km/l), where 16 belongs. Fix: convert consumption first, since km/l equals 100 divided by litres per 100 km.",
  "Symptom: displayed litres times price misses the trip cost slightly, since 28.13 x 100 is 2813, not 2812.5. Cause: litres are rounded for display while cost uses the exact 28.125. Fix: check with unrounded division instead.",
  "Symptom: the round trip is exactly double, with no allowance for a different return route. Cause: that line simply doubles distance and cost at the same mileage and price. Fix: run the return leg separately when it differs.",
  "Limit: tolls, parking, tyre wear, servicing and depreciation are excluded, and real mileage shifts with load, traffic, speed and air conditioning. Treat the answer as a fuel-only estimate built on the price you entered."],
 cheat:[
  {t:"Formulas",c:["Result","Formula"],r:[["Litres needed","distance / mileage"],["Trip cost","litres x fuel price"],["Running cost","trip cost / distance"],["Round trip","2 x trip cost"]]},
  {t:"Fictional mileage sensitivity, 450 km at example ₹100/l",c:["Mileage (km/l)","Litres","Trip cost"],r:[["12","37.50","₹3,750"],["16","28.13 shown, 28.125 exact","₹2,812.5"],["20","22.50","₹2,250"]]}],
 faq:[
  ["How is the fuel cost worked out?","Distance is divided by mileage to get litres, then litres are multiplied by the fuel price you entered. The fictional 450 km at 16 km/l needs 28.125 litres, and at an example ₹100 per litre that costs ₹2,812.5."],
  ["Does it handle miles per gallon?","No, the fields expect kilometres, kilometres per litre and rupees per litre. Convert miles to kilometres and any mpg figure to km/l before typing, otherwise every line of the result will be scaled wrongly."],
  ["What price should I enter for fuel?","Use a current price you have checked at your own pump, because the calculator holds no price data of its own. Every rupee figure in these examples is fictional and only shows how the arithmetic responds."],
  ["Why does the round trip cost exactly double?","That line assumes the return journey covers the same distance at the same mileage and fuel price, so it multiplies the one-way cost by two. Run a separate calculation if the return route or driving conditions differ."],
  ["What costs are left out of the estimate?","Only fuel is counted. Tolls, parking, maintenance, tyres, insurance and depreciation all sit outside the formula, so the running cost per kilometre understates the full cost of owning and driving the vehicle."]],
 related:["electricity-cost","pace-calc","unit-price","discount-calc"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["electricity-cost"]={
 lead:"Estimate what one appliance costs to run from its wattage, the hours it runs each day and a per-unit tariff taken from your own bill.",
 steps:["Enter the appliance rating in Power (watts).","Enter typical daily use in Hours per day.","Enter Tariff (₹ per kWh / unit) from your electricity bill.","Press Run for daily energy plus daily, monthly and yearly cost."],
 tips:[
  "Worked example with fictional figures: 1500 watts for 6 hours a day at an example tariff of ₹7 per kWh returns 'Energy per day: 9.00 kWh (units)', 'Cost per day: ₹63', a 30-day month at ₹1,890 using 270.0 units, and ₹22,995 per year.",
  "Read the wattage from the appliance label or manual, and read the tariff from your latest bill rather than guessing. The example tariff here is invented for arithmetic only, so verify yours before budgeting.",
  "Run the calculator once per appliance and add the monthly units together. That shows which single device dominates the bill, instead of hiding everything inside one blended guess for the whole home."],
 traps:[
  "Symptom: blank fields quietly return zero energy and zero cost on every line. Cause: empty boxes are treated as zero and no error is raised. Fix: fill Power, Hours per day and Tariff, then sanity-check the units line.",
  "Symptom: cost collapses to almost nothing, such as ₹0.06 per day for a heater. Cause: 1.5 was typed for a 1.5 kW appliance instead of 1500 watts. Fix: multiply kilowatts by 1000, since the field expects watts.",
  "Symptom: impossible inputs still calculate, with 30 hours a day accepted and negative watts giving negative costs. Cause: no range checks guard any field. Fix: keep hours at or below 24 and use positive wattage and tariff values.",
  "Limit: one flat tariff rate is applied to every unit. Slab pricing, fixed charges, taxes and other bill line items are not modelled, so compare against your actual bill breakup and verify the rate that applies to extra units.",
  "Symptom: a fridge or air conditioner seems dearer than the meter suggests. Cause: such appliances cycle on and off, so average draw sits below the rated watts. Fix: enter an estimated average wattage, or fewer effective hours, for cycling loads."],
 cheat:[
  {t:"Formulas",c:["Result","Formula"],r:[["kWh per day","watts / 1000 x hours"],["Cost per day","kWh per day x tariff"],["Cost per month","daily cost x 30"],["Cost per year","daily cost x 365"]]},
  {t:"Energy anchors",c:["Load and time","Energy"],r:[["1000 W for 1 hour","1 kWh, one unit"],["100 W for 10 hours","1 kWh, one unit"],["1500 W for 6 hours","9 kWh, fictional example"],["9 W for 8 hours","0.072 kWh, shown as 0.07"]]}],
 faq:[
  ["What is one unit of electricity?","One unit is one kilowatt-hour, the energy used by a 1000 watt load running for one hour. The calculator divides watts by 1000 and multiplies by hours, so a fictional 1500 watt load for 6 hours uses 9 units daily."],
  ["Does it model slab tariffs?","No. A single tariff rate that you supply is multiplied by every unit, with no slabs, fixed charges or taxes. Check your bill to see which rate applies at your consumption level, and verify it before relying on the estimate."],
  ["Why is the year not twelve monthly costs?","The month is fixed at 30 days while the year uses 365 days, so the yearly figure equals about 12.17 monthly figures. In the fictional example, ₹1,890 a month becomes ₹22,995 a year, not ₹22,680."],
  ["Where do I find the right tariff?","Look at the per-unit energy charge on your own electricity bill, and check whether different slabs apply as usage rises. The ₹7 rate in the worked example is fictional, included only to make the arithmetic easy to follow."],
  ["Why might a fridge cost less than shown?","A fridge compressor cycles rather than drawing its rated watts continuously, so its average power is lower than the label figure. Entering an estimated average wattage gives a closer answer than using the maximum rating for all 24 hours."]],
 related:["amps-kw","ohms-law","fuel-cost","voltage-drop"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["pace-calc"]={
 lead:"Work out running pace per kilometre and per mile, plus speed, from a distance and finish time, with predicted times at four race distances.",
 steps:["Enter Distance in kilometres, such as 10 for a 10K run.", "Enter Time as mm:ss for shorter runs or hh:mm:ss for longer ones.", "Run it and read pace, speed and the four predicted race times."],
 tips:[
  "Worked example: Distance 10 km and Time 52:30 returns 'Pace: 5:15 per km (3:16 per mile)', 'Speed: 11.43 km/h' and a marathon prediction of 3h 41m 31s at exactly that pace.",
  "Feed in a recent race or hard training effort rather than an easy jog. Predictions scale that single pace, so an honest input gives the most useful targets.",
  "Use the per-mile figure when your watch or training plan is set to miles, and the km/h speed when comparing with treadmill settings."],
 traps:[
  "Symptom: Run fails with 'Enter a distance and a time like 52:30 or 1:45:20.' Cause: distance was zero or blank, or the time held letters. Fix: give a positive distance in kilometres and a colon-separated time.",
  "Symptom: Time 52 alone gives a pace of 0:05 per km and speed 692.31 km/h. Cause: a lone number is read as seconds, not minutes. Fix: always include the colon, writing 52:00 for fifty-two minutes.",
  "Symptom: Time 52:75 is accepted and treated as 53:15. Cause: each part is simply multiplied through, with no check that seconds stay under 60. Fix: normalise the time yourself so the result is easy to sanity-check.",
  "Symptom: a negative distance produces negative pace and garbled predictions. Cause: only zero and blank distances are rejected. Fix: treat any negative output as a typing error and re-enter the distance as a positive number.",
  "Limit: predictions hold your pace perfectly flat over 5K, 10K, half and full marathon distances, with no allowance for fatigue, hills, heat or fuelling. Real marathon times are almost always slower than this straight-line estimate."],
 cheat:[
  {t:"Race distances used",c:["Race", "Kilometres"],r:[["5K", "5"], ["10K", "10"], ["Half marathon", "21.0975"], ["Marathon", "42.195"]]},
  {t:"Reading the output",c:["Line", "Meaning"],r:[["Pace per km", "Minutes and seconds for each kilometre"], ["Pace per mile", "Same pace over 1.60934 km"], ["Speed", "Kilometres per hour, two decimals"], ["At this pace", "Flat-pace predictions, optimistic for long races"]]}],
 faq:[
  ["How is pace calculated?","Your total time in seconds is divided by the distance in kilometres, then shown as minutes and seconds per kilometre. The per-mile figure divides that pace by 1.60934, and speed is distance divided by hours."],
  ["Why is the marathon prediction optimistic?","It assumes you hold exactly the same pace for 42.195 km as for your input run, with no slowing for fatigue. Most runners fade late in a marathon, so treat the figure as a best-case ceiling."],
  ["Can I enter miles instead of kilometres?","Not directly, because the distance box is always read as kilometres. Multiply miles by 1.60934 first, enter that, and then read the per-mile pace from the result line if miles are your preferred unit."],
  ["What time formats work?","Use mm:ss such as 52:30, or hh:mm:ss such as 1:45:20 for longer efforts. A single number is read as seconds, and parts over 59 are carried through rather than rejected, so tidy input matters."],
  ["Does it plan split times?","No, it reports one average pace for the whole run and flat predictions at four distances. It does not build kilometre-by-kilometre splits or allow for a faster finish, hills, or walk breaks along the way."]],
 related:["time-calc", "bmi", "tdee", "stopwatch"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["wifi-qr"]={
 lead:"Create a QR code that lets guests join your Wi-Fi by scanning. The network name and password stay in this tab.",
 steps:["Enter the Network name (SSID) and Password.","Choose Security.","Press Run to render the code and read the payload.","Print or screenshot the code."],
 tips:[
  "Worked example: SSID MiraHome, password 'blue notebook 42' and WPA security produce the payload 'WIFI:T:WPA;S:MiraHome;P:blue notebook 42;;' printed under the code, with the note 'Print it, frame it, done. Generated locally.'",
  "Test the printed code with your own phone before framing it for guests, and again after any password change.",
  "Choose WPA for almost every modern router; pick WEP only for genuinely old equipment, and Open network only when there is truly no password."],
 traps:[
  "Symptom: the result says 'The QR library didn't load' and asks you to reload. Cause: the QR script failed to arrive, usually a dropped connection. Fix: check the connection and reload the page, then run it again.",
  "Symptom: guests scan the code but cannot join. Cause: the SSID or password was typed with a wrong character, since nothing validates them, and even empty boxes produce a payload like WIFI:T:WPA;S:;P:;;. Fix: copy both values exactly from the router label or settings.",
  "Symptom: a password containing ; or : looks altered in the payload, showing backslashes. Cause: special characters are escaped so scanners parse the fields correctly. Fix: leave the backslashes in place; phones remove them when joining.",
  "Symptom: anyone who photographs the code is on your network. Cause: the password sits inside the pattern in plain form. Fix: share the code only where guests belong, and change the password if it spreads further.",
  "Limit: the code carries network name, password and security type only. It cannot set a guest time limit, hide the network, or revoke one visitor; those controls live in your router settings."],
 cheat:[{t:"Payload format",c:["Field","Meaning"],r:[["T:WPA","Security type: WPA, WEP or nopass"],["S:name","Network name (SSID)"],["P:password","Password, omitted for open networks"]]},
  {t:"Security choice",c:["Option","Use when"],r:[["WPA/WPA2/WPA3","Nearly every current router"],["WEP","Legacy equipment only"],["Open network","No password at all, password box ignored"]]}],
 faq:[
  ["Does it work on iPhone and Android?","Modern camera apps on both recognise the WIFI payload format and offer to join the network after scanning. Older phones may need a QR scanner app. Confirm with your own devices before printing a batch for guests."],
  ["Is my password uploaded anywhere?","No. The payload is assembled and drawn in this browser tab, and the result text says so. The risk is physical, not digital: anyone who can see or photograph the printed code holds the password in readable form."],
  ["What if my password has spaces or symbols?","Spaces are kept as they are, while backslash, semicolon, comma, quote and colon are escaped with a backslash so the fields parse correctly. Type the password exactly as the router expects and let the tool handle the escaping."],
  ["Can I reuse the code after changing the password?","No, the old code still encodes the old password and will fail or, worse, join a stale network name. Generate a fresh code after every password or SSID change and replace printed copies wherever they are displayed."],
  ["Should guests join my main network?","For a home, a separate guest network with its own password is safer, because visitors stay away from your other devices. Make the QR code for that guest network, and rotate its password whenever you like."]],
 related:["qr-code","barcode-scanner","vcard-gen","whatsapp-link"]
};

TOOL_DOCS["isbn-check"]={
 lead:"Validate the check digit of an ISBN-10 or ISBN-13 and convert between the two forms, for book lists, catalogues and reading logs.",
 steps:["Type or paste the ISBN, with or without hyphens.", "Run the check and read whether the check digit is VALID or INVALID.", "Copy the equivalent ISBN in the other format from the last line when shown."],
 tips:[
  "Worked example: 978-0-306-40615-7 returns 'ISBN-13: 9780306406157', 'Check digit: expected 7, found 7' with VALID, and 'ISBN-10 equivalent: 030640615-2', so both forms describe the same book.",
  "Paste the number straight from a cover or listing, hyphens and all. Everything except digits and the letter X is stripped before checking, so a leading ISBN label is harmless.",
  "When a result is INVALID, compare the expected check digit with what you typed. A single mistyped or transposed digit is the usual cause."],
 traps:[
  "Symptom: Run fails with 'Enter an ISBN-10 (10 chars) or ISBN-13 (13 digits), hyphens optional.' Cause: after stripping punctuation the length was neither 10 nor 13. Fix: recount the digits and check nothing was cut off while copying.",
  "Symptom: Run fails with 'ISBN-13 must be 13 digits.' Cause: the cleaned value was 13 characters but contained an X, which only ISBN-10 allows. Fix: recheck whether you actually hold an ISBN-10 with an X check character.",
  "Symptom: an INVALID ISBN-10 still prints an ISBN-13 equivalent. Cause: conversion runs regardless of the verdict, using the first nine digits. Fix: fix the typo first, then convert, or the equivalent inherits the same error.",
  "Symptom: a 979-prefix ISBN-13 shows no ISBN-10 equivalent. Cause: only 978-prefix numbers map back to the old ten-digit form. Fix: keep the 13-digit form in your catalogue for those books.",
  "Limit: a valid check digit only proves the number is internally consistent, not that the book exists or that the title matches. Confirm bibliographic details against the publisher or a library catalogue."],
 cheat:[
  {t:"Check rules",c:["Type", "Rule"],r:[["ISBN-10", "Weights 10 down to 1, sum divisible by 11"], ["ISBN-10 check X", "Stands for the value 10"], ["ISBN-13", "Weights alternate 1 and 3, sum divisible by 10"], ["10 to 13", "Prefix 978, recompute the check digit"], ["13 to 10", "Only for 978-prefix numbers"]]},
  {t:"Reading the verdict",c:["Output", "Meaning"],r:[["VALID", "Check digit matches the rest"], ["INVALID", "A digit is wrong or transposed"], ["Expected vs found", "The digit that would make it valid"], ["Weighted sum", "ISBN-10 total, must divide by 11"]]}],
 faq:[
  ["Why can an ISBN-10 end in X?","The ISBN-10 check value runs from 0 to 10, and 10 cannot fit in one digit, so it is written as the letter X. It only ever appears as the final character of an ISBN-10."],
  ["Do hyphens matter?","No. Hyphens, spaces and even a leading ISBN label are stripped before checking, so 978-0-306-40615-7 and 9780306406157 give identical results. Hyphen placement, which marks publisher ranges, is not verified by this tool at all."],
  ["Why do some ISBN-13s have no ISBN-10?","The ISBN-10 equivalent only exists for numbers beginning 978, which were created by prefixing old ISBN-10s. Numbers beginning 979 belong to a newer range with no ten-digit counterpart, so the tool says so plainly."],
  ["What errors does the check digit catch?","It catches any single mistyped digit and most transpositions of neighbouring digits, which are the common copying mistakes. It cannot catch two compensating errors, or a valid number copied from entirely the wrong book."],
  ["Can I check a whole list at once?","No, one ISBN per run. Paste each number in turn and note the verdict, or clean a spreadsheet column first so each cell holds one number ready to paste without extra text around it."]],
 related:["barcode-scanner", "modulo-calc", "qr-code"]
};

TOOL_DOCS["whatsapp-fmt"]={
 lead:"Convert Markdown emphasis into WhatsApp's own markup, so bold, italic, strikethrough and code survive when a drafted message is pasted into a chat.",
 steps:["Paste Markdown text in Input.","Press Run.","Copy the converted message into WhatsApp, leaving off the markup legend at the end."],
 tips:["Worked example: '**Hello** team, the ~~old~~ new menu is `live` and *fresh* today. __Note__ this.' becomes '*Hello* team, the ~old~ new menu is ```live``` and _fresh_ today. *Note* this.', followed by the legend line.","Use it for announcements drafted in Markdown elsewhere, where headings and links are already handled separately. The conversion covers emphasis and inline code only, which is exactly the part WhatsApp renders differently.","Both **bold** and __bold__ become WhatsApp bold, so either Markdown habit works. Single asterisks become underscore italics, matching how WhatsApp expects emphasis to be written."],
 traps:["Symptom: '2 * 3 * 4' turns into '2 _ 3 _ 4'. Cause: any pair of single asterisks is read as italic markers, even in arithmetic. Fix: write multiplications with the letter x or spaces that break the pairing, then check the result.","Symptom: '**unclosed and *also unclosed' comes out mangled, starting '*_unclosed'. Cause: unbalanced markers still match across the text in unexpected ways. Fix: close every emphasis pair in the draft before converting.","Symptom: text already wrapped in triple backticks gains extra backticks, five on each side. Cause: each single backtick pair is expanded again. Fix: feed plain Markdown with single-backtick code, not text already converted for WhatsApp.","Symptom: a heading, list or Markdown link passes through unchanged, hash and brackets included. Cause: WhatsApp has no such formatting and the tool converts emphasis only. Fix: rewrite headings as bold lines and paste bare URLs.","Limit: nested emphasis and complicated Markdown are not parsed properly; this is a set of text replacements, not a Markdown engine. Empty input simply returns the legend line, with no error."],
 cheat:[
  {t:"Conversion",c:["Markdown","WhatsApp"],r:[["**bold** or __bold__","*bold*"],["*italic*","_italic_"],["~~strike~~","~strike~"],["`code`","```code```"]]},
  {t:"Left unchanged",c:["Markdown","Result"],r:[["# Heading","Hash stays, rewrite as bold"],["- list item","Dash stays as typed"],["[text](url)","Brackets stay, paste bare URL"]]}],
 faq:[
  ["Will WhatsApp render the result?","Yes. WhatsApp uses single asterisks for bold, underscores for italic, single tildes for strikethrough and triple backticks for monospace, which is exactly what the converter produces from the Markdown equivalents."],
  ["What is the legend at the end?","It is a reminder line listing WhatsApp markup symbols, added for your reference. It is not part of the message, so leave it off when copying, or your chat will receive the explanation as well."],
  ["Does it convert headings and links?","No. Headings, lists and Markdown link syntax pass through exactly as typed, because WhatsApp does not support them. Turn headings into bold lines yourself and paste plain URLs, which WhatsApp makes tappable automatically."],
  ["Why did my multiplication signs change?","A pair of single asterisks looks like italic markers to the converter, so '2 * 3 * 4' becomes underscores. Writing the sum with an x, or checking the converted text before sending, avoids the surprise."],
  ["Can I convert text twice safely?","Better not. Running already-converted WhatsApp text through again expands backticks further and can flip emphasis markers. Always start from the original Markdown draft when you need a fresh conversion."]],
 related:["whatsapp-link","whatsapp-mockup","caption-formatter","linkedin-fmt"]};

/* ---------- Tags, health, time and widgets ---------- */
TOOL_DOCS["yt-tags"]={
 lead:"Extract every hashtag from a video title and description, remove duplicates, and build the comma-separated tag list for the upload form, checked against a 500-character limit.",
 steps:["Paste the title on the first line and the description below it.","Press Run.","Copy the comma-separated list into the upload form's tags field."],
 tips:["Worked example: text containing #Sourdough, #BakingTips, a repeated #sourdough, #HomeBaking, #sourdough_tips and #café returns five unique hashtags and the list 'Sourdough, BakingTips, HomeBaking, sourdough_tips, café', counted as 55 of 500 characters.","Order follows first appearance, so put the hashtags that matter most early in your title or description. If the list runs over the limit, that ordering also shows which tail tags to drop first.","Write hashtags where viewers benefit from them, then reuse the extracted list as upload tags. Plain words without a hash sign are ignored, so this works as a harvester, not a tag inventor."],
 traps:["Symptom: the result says 'No #hashtags found in that text.' Cause: the pasted text contains no hash followed by letters, digits or underscores. Fix: add hashtags to the title or description first, then run it again.","Symptom: #Baking-Tips becomes just #Baking. Cause: a hyphen is not a hashtag character, so matching stops there. Fix: write compound tags without hyphens, like #BakingTips or #baking_tips, before extracting.","Symptom: #Sourdough and #sourdough appear only once, in the first spelling. Cause: duplicates are removed case-insensitively. Fix: choose the capitalisation you want on its first appearance, since later variants are discarded.","Symptom: the verdict reads 'OVER the 500-character limit by 10'. Cause: the joined list, commas and spaces included, passed 500 characters. Fix: trim the longest or least useful tags first, as the message suggests.","Limit: extraction is all it does. There are no tag suggestions, search volumes or relevance scores, and the 500-character figure is the limit this tool applies, so confirm current rules on YouTube itself."],
 cheat:[
  {t:"Output sections",c:["Section","Content"],r:[["Hashtags found","Unique tags with the hash sign"],["Tags for the upload form","Names joined by comma and space"],["Limit check","Characters used out of 500"]]},
  {t:"Matching rules",c:["Text","Extracted"],r:[["#café","café, accents kept"],["#sourdough_tips","Underscore kept"],["#Baking-Tips","Baking only, hyphen stops it"],["#123","123, digits allowed"]]}],
 faq:[
  ["Are non-English hashtags supported?","Yes. Letters and digits in any script are matched, so tags like #café and #naïve are extracted whole, accents included. Underscores are allowed too, which makes snake-case tags such as #sourdough_tips survive intact."],
  ["Why did a repeated tag vanish?","Duplicates are removed ignoring case, so #Sourdough, #sourdough and #SOURDOUGH count as one tag. The first spelling you used is the one kept, which is worth remembering when you care about capitalisation."],
  ["Does the character count include commas?","Yes. The 500-character check measures the finished comma-separated list exactly as you would paste it, so every comma and following space counts. Long lists therefore reach the limit a little sooner than the tag names alone suggest."],
  ["Can it suggest tags I have not written?","No. It only harvests hashtags already present in the pasted title and description, and says so plainly when none are found. Deciding which tags deserve to exist remains your judgement call, not the tool's."],
  ["In what order do tags come out?","In the order they first appear in your text, title first and then description. Nothing is sorted or ranked, so if ordering matters for the upload form, arrange the hashtags in your draft before extracting them."]],
 related:["yt-title","hashtags","caption-formatter","post-counter"]};

TOOL_DOCS["pet-age"]={
 lead:"Convert a dog or cat age in years into human-equivalent years on a standard veterinary chart, with a rough life-stage label.",
 steps:["Choose Species, Dog or Cat, since the yearly rate differs after year two.", "Enter Pet age in years, using halves such as 0.5 for young animals.", "Run it and read the human-equivalent age and life stage."],
 tips:[
  "Worked example: a 5-year-old dog returns '5-year-old dog, about 39 in human years' with life stage Adult, because the chart gives 24 at year two and then adds 5 for each later year.",
  "Switch Species to compare directly: the same 5 years as a cat gives about 36 human years, since cats add 4 per year after year two instead of 5.",
  "Use fractions for puppies and kittens. Half a year maps to about 8 human years, which captures how fast the first year of life really is."],
 traps:[
  "Symptom: Run fails with 'Enter the pet's age in years.' Cause: the age box was blank or negative. Fix: enter zero or a positive number of years, with a decimal point for part years.",
  "Symptom: a 1-year-old pet is already labelled Adult at 15 human years. Cause: life stage follows the human-equivalent number, and Adult starts at 15. Fix: read the stage as a chart label, not a claim about maturity or behaviour.",
  "Symptom: a 10-year-old dog shows 64 and Mature, not Senior. Cause: Senior begins at 70 human-equivalent years on this chart. Fix: do not delay senior vet checks just because the label has not flipped yet.",
  "Symptom: two same-age dogs of very different sizes get identical results. Cause: one chart serves all dogs, with no breed or weight input. Fix: ask your vet how size shifts ageing, since giant breeds age fastest.",
  "Limit: this is a rule of thumb for conversation, not a diagnosis or a care plan. Real ageing varies with breed, size, health and lifestyle, and the result is rounded to whole human years."],
 cheat:[
  {t:"Chart used",c:["Pet age", "Human years"],r:[["Half a year", "About 8"], ["Year 1", "15"], ["Year 2", "24"], ["Each later dog year", "+5"], ["Each later cat year", "+4"]]},
  {t:"Life stage labels",c:["Human-equivalent years", "Stage"],r:[["Under 15", "Junior"], ["15 to 44", "Adult"], ["45 to 69", "Mature"], ["70 and over", "Senior"]]}],
 faq:[
  ["Is seven dog years to one human year right?","No, that old shortcut misses how fast the first two years are. This chart counts year one as 15 human years and year two as 24, then adds 5 per dog year or 4 per cat year."],
  ["Why do dogs and cats differ?","Both share the same first two years on the chart, reaching 24 human years. After that dogs add 5 human years per year and cats add 4, so an older cat reads slightly younger than a same-age dog."],
  ["Can I enter months for a puppy?","Convert months to a fraction of a year first, so six months is 0.5 and three months is 0.25. The first year is scaled linearly to 15, so young animals still get sensible, if rough, figures."],
  ["Does breed or size change the answer?","Not in this tool, which uses one chart per species. In reality large and giant dogs age faster and live shorter lives than small dogs, so treat the number as a starting point for a vet conversation."],
  ["What does the life stage label mean?","It bands the human-equivalent age into Junior, Adult, Mature and Senior. It is a reading aid for the chart, not a medical stage, and your vet may class your individual pet differently based on health."]],
 related:["zodiac", "chinese-zodiac", "bmi", "hydration"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["zodiac"]={
 lead:"Find the Western tropical zodiac sign and its element for a birth date, using the fixed date ranges most newspapers and horoscopes use.",
 steps:["Enter the birth date as YYYY-MM-DD, for example 2026-11-29.", "Run the finder and read the sign on the first line.", "Note the element, Fire, Earth, Air or Water, on the second line."],
 tips:[
  "Worked example: 2026-11-29 returns 'Born 2026-11-29: Sagittarius' and 'Element: Fire', because Sagittarius runs from 22 November to 21 December in the table this tool uses.",
  "Only the month and day matter, so any year works for a birthday lookup. The year is accepted and echoed back, but it never changes the sign.",
  "For a birth date near a boundary, check the date-range table below before quoting the sign, since one day either way flips it."],
 traps:[
  "Symptom: Run fails with 'Enter a date as YYYY-MM-DD.' Cause: the format was wrong, such as 29-11-2026 or single-digit month and day. Fix: write a four-digit year, then two-digit month and day, separated by hyphens.",
  "Symptom: 2026-02-30 happily returns Pisces. Cause: the day is never checked against the real calendar, only against the sign table. Fix: confirm the birth date itself is real before relying on the sign it produces.",
  "Symptom: a month of 13 crashes with a raw browser error instead of a friendly message. Cause: there is no range check on the month number. Fix: keep the month between 01 and 12 and rerun.",
  "Symptom: another source gives a different sign for a cusp birthday. Cause: boundary dates shift slightly between publications and years. Fix: treat cusp results as approximate, and note this tool uses one fixed table for every year.",
  "Limit: this is the tropical Western system. The sidereal or Vedic sign can differ by about one sign, and no rising sign, moon sign or birth chart is calculated here."],
 cheat:[
  {t:"Date ranges used",c:["Sign", "Dates", "Element"],r:[["Aries", "Mar 21 to Apr 19", "Fire"], ["Taurus", "Apr 20 to May 20", "Earth"], ["Gemini", "May 21 to Jun 20", "Air"], ["Cancer", "Jun 21 to Jul 22", "Water"], ["Leo", "Jul 23 to Aug 22", "Fire"], ["Virgo", "Aug 23 to Sep 22", "Earth"], ["Libra", "Sep 23 to Oct 22", "Air"], ["Scorpio", "Oct 23 to Nov 21", "Water"], ["Sagittarius", "Nov 22 to Dec 21", "Fire"], ["Capricorn", "Dec 22 to Jan 19", "Earth"], ["Aquarius", "Jan 20 to Feb 18", "Air"], ["Pisces", "Feb 19 to Mar 20", "Water"]]},
  {t:"Elements",c:["Element", "Signs"],r:[["Fire", "Aries, Leo, Sagittarius"], ["Earth", "Taurus, Virgo, Capricorn"], ["Air", "Gemini, Libra, Aquarius"], ["Water", "Cancer, Scorpio, Pisces"]]}],
 faq:[
  ["Does the birth year matter?","No. The Western Sun sign depends only on the month and day, so the same date in any year gives the same sign here. The year is part of the required format but does not affect the lookup."],
  ["Does the birth time matter?","Not in this tool, which never asks for a time. In reality the Sun changes sign at a specific moment on cusp days, so someone born on a boundary date could fall either side depending on the hour."],
  ["Why might a Vedic chart disagree?","Vedic astrology uses the sidereal zodiac, anchored to the stars, while this tool uses the tropical zodiac anchored to the seasons. The two have drifted apart by roughly one sign, so results often differ."],
  ["What is a cusp date?","It is a birthday on or beside the day the Sun moves from one sign to the next, such as 19 or 20 January here. Small differences between published tables matter most on exactly those days."],
  ["Can it find a Chinese zodiac animal?","No, that system follows the lunar year rather than the month and day. Use the Chinese Zodiac Finder for the year animal, and this tool for the Western sign and element."]],
 related:["chinese-zodiac", "pet-age", "week-num", "date-add"]
};

TOOL_DOCS["sleep-calc"]={
 lead:"Suggest bedtimes or wake times that line up with 90-minute sleep cycles, allowing about 14 minutes to fall asleep, so waking lands near a cycle boundary.",
 steps:["Choose a mode: I must wake at, or I am going to bed at.","Enter the time as HH:MM in 24-hour form.","Press Run to see options for 6, 5 and 4 cycles."],
 tips:["Worked example: with I must wake at 06:30, the options are bed at 21:16 for 6 cycles, 22:46 for 5 cycles and 00:16 for 4 cycles, each including the 14-minute allowance for falling asleep.","Use wake mode when the alarm is fixed by work or travel, and bed mode on evenings when you are choosing lights-out and want to know which alarm times suit it.","Treat the 6-cycle option as the routine target, as the tool's own note advises. The 4-cycle line is described as survival mode, useful for one short night rather than a habit."],
 traps:["Symptom: Run fails with 'Enter a time like 07:00.' Cause: entries like 7pm are not accepted; only digits, a colon and two minute digits pass. Fix: convert to 24-hour form, so 7pm becomes 19:00.","Symptom: 25:70 is accepted and produces bedtimes in the afternoon. Cause: hours and minutes are not range-checked, just wrapped around the day. Fix: glance at the results and re-enter a real clock time if they look odd.","Symptom: 7:00 works even though the label asks for HH:MM. Cause: a one-digit hour is allowed. Fix: none needed, but keep minutes at two digits, since 7:5 would fail the format check.","Symptom: the suggested bedtime feels too early or late for you. Cause: every calculation assumes exactly 90-minute cycles and 14 minutes to fall asleep. Fix: shift the chosen option by your own usual settling time.","Limit: this is a planning aid built on averages, not medical advice. Real cycles vary by person and night, and the tool knows nothing about naps, caffeine, sleep quality or disorders."],
 cheat:[
  {t:"Cycles used",c:["Cycles","Sleep time","Plus settling"],r:[["6","9 h","14 minutes"],["5","7.5 h","14 minutes"],["4","6 h","14 minutes"]]},
  {t:"Choosing the mode",c:["Mode","You enter","You get"],r:[["I must wake at","Alarm time","Three bedtimes"],["I am going to bed at","Lights-out time","Three wake times"]]}],
 faq:[
  ["Why 14 minutes?","It is the tool's built-in allowance for the time between getting into bed and actually falling asleep. Every option adds or subtracts it, so the cycle maths starts from sleep onset rather than from lights-out."],
  ["Which option should I pick?","The 6-cycle option, giving nine hours asleep, is presented as the best default. Five cycles suits a shorter night, and four cycles is labelled survival mode, fine occasionally but not as a routine."],
  ["What if a bedtime falls after midnight?","That is normal for late wake times or fewer cycles, and the clock simply wraps: waking at 06:30 after 4 cycles means bed at 00:16. Read it as the small hours of the same morning."],
  ["Are sleep cycles really 90 minutes?","Roughly, on average, but real cycles vary between people and across a night. Treat the output as a sensible planning grid rather than a precise prediction of your sleep stages."],
  ["Can it plan a nap?","Not really. The options cover 4 to 6 full cycles, far longer than a nap, and there is no short-cycle mode. For naps, set a plain timer and keep them brief or a full cycle long."]],
 related:["time-calc","hydration","tdee","world-clock"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["due-date"]={
 lead:"Estimate a pregnancy due date as the first day of the last period plus 280 days, with gestational age today and standard milestone dates.",
 steps:["Enter the first day of the last menstrual period as YYYY-MM-DD.", "Run the calculator and read the estimated due date at 40 weeks.", "Note gestational age today and the trimester and scan milestone dates."],
 tips:[
  "Worked example: LMP 2026-09-04, run on 11 December 2026, returns due date 2027-06-11, gestational age today of 14 weeks 0 days, and a third trimester starting 2027-03-19. The gestational age line moves daily.",
  "Use the milestone dates to plan diary entries for the anatomy scan window at 18 to 20 weeks, then confirm real appointment dates with your clinician or hospital.",
  "Bring this estimate to the first appointment as a starting point. An early dating scan usually refines the due date more accurately than period dates alone."],
 traps:[
  "Symptom: Run fails with 'Enter the LMP date as YYYY-MM-DD.' Cause: the date was written day-first or with slashes. Fix: enter the first day of the last period in year, month, day order with hyphens.",
  "Symptom: 2026-02-30 is accepted and counted from 2 March. Cause: impossible days roll into the next month instead of erroring. Fix: double-check the LMP date against a calendar, especially around February and month ends.",
  "Symptom: gestational age today shows only a dash. Cause: the LMP date lies in the future, so the age would be negative. Fix: check the year was typed correctly, since a future LMP usually means a typo.",
  "Symptom: an old LMP shows gestational age beyond 40 weeks, such as 49 weeks 1 days. Cause: nothing caps the count at the due date. Fix: treat very large values as a sign the date or year is wrong.",
  "Limit: the 280-day rule assumes a regular 28-day cycle and ovulation on day 14. Irregular cycles, recent contraception or assisted conception all shift the real date, and a clinician dating scan is the authority."],
 cheat:[
  {t:"Milestones from LMP",c:["Milestone", "Days from LMP"],r:[["End of first trimester, 12 weeks", "84"], ["Anatomy scan window, 18 to 20 weeks", "126 to 140"], ["Third trimester starts, 28 weeks", "196"], ["Estimated due date, 40 weeks", "280"]]},
  {t:"Reading the output",c:["Line", "Meaning"],r:[["LMP", "The date you entered, echoed back"], ["Estimated due date", "LMP plus 280 days"], ["Gestational age today", "Whole weeks and days since LMP"], ["Milestones", "Planning dates, not appointments"]]}],
 faq:[
  ["How is the due date worked out?","It adds 280 days, exactly 40 weeks, to the first day of the last menstrual period. This is Naegele's rule, the standard estimate used before a dating scan gives a measurement-based date instead."],
  ["Why does gestational age count from the period?","Pregnancy dating conventionally starts at the last period, about two weeks before conception in a typical cycle. That is why someone is called 4 weeks pregnant around the time of a first positive test."],
  ["What if my cycle is not 28 days?","The estimate can be off by roughly the difference from a 28-day cycle, and more with irregular cycles. Tell your clinician your usual cycle length, and expect an early scan to set the working due date."],
  ["Is the due date the day the baby will arrive?","No, it is the middle of a normal window. Only a small share of babies arrive on the exact date, and births from 37 to 42 weeks are all considered term. Plan around a range, not a day."],
  ["Is this medical advice?","No. It is a planning estimate from one date, with no knowledge of your health or scan results. Follow your clinician for dating, screening windows and any decisions about timing of birth."]],
 related:["date-add", "week-num", "countdown", "sleep-calc"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["time-calc"]={
 lead:"Add or subtract two clock durations, or find the duration between two times, for shifts, timesheets and editing, with the answer in hours and minutes and in decimal hours.",
 steps:["Choose Add, Subtract or Duration between.","Enter the First time and Second time as HH:MM, with two minute digits.","Press Run and read the result in both notations."],
 tips:["Worked example: Add with First time 07:45 and Second time 02:30 returns 'Sum: 10:15 (10.25 hours)', the shape of a long shift plus overtime expressed for a timesheet.","Choose Subtract when order matters and a negative answer would warn you something is backwards. Choose Duration between when you only need the size of the gap, whichever time came first.","Use the decimal-hours figure for payroll and billing, where 10.25 multiplies cleanly by a rate, and the hours-and-minutes figure when telling a person how long something takes."],
 traps:["Symptom: Run fails with 'Enter times as HH:MM.' Cause: minutes need exactly two digits, so 7:5 is rejected while 07:05 works. Fix: pad minutes to two digits; the hour may be one to three digits.","Symptom: 1000:00 fails with the same message. Cause: hours are capped at three digits, so 999:59 is the largest entry. Fix: split very long spans into chunks under a thousand hours.","Symptom: 1:75 is accepted and adds up as if it were 2:15. Cause: minutes above 59 are not checked, just carried into the total. Fix: normalise entries yourself when a stray 75 might hide a typing slip.","Symptom: Subtract with 02:30 first and 07:45 second returns a negative difference of 5:15. Cause: subtraction keeps its sign. Fix: swap the fields, or use Duration between for the unsigned gap.","Limit: these are durations, not moments on a clock. There are no seconds, dates or time zones, so crossing midnight is simply a larger number of hours rather than a next-day calculation."],
 cheat:[
  {t:"Examples",c:["Operation","Result"],r:[["07:45 + 02:30","10:15 (10.25 hours)"],["02:30 - 07:45","Negative 5:15 (-5.25 hours)"],["Duration 02:30 to 07:45","5:15 (5.25 hours)"],["45 minutes as decimal","0.75 hours"]]},
  {t:"Choosing the operation",c:["Mode","Use when"],r:[["Add","Totalling shifts or segments"],["Subtract","Order matters, sign is a check"],["Duration between","Only the gap size matters"]]}],
 faq:[
  ["Can hours exceed 24?","Yes. Hours may run to three digits, so adding 24:00 and 24:00 gives 48:00 without wrapping around a clock face. That makes the tool suitable for weekly totals and long editing timelines."],
  ["Why is my subtraction negative?","Subtract keeps the sign, so a smaller first time minus a larger second time reports a negative difference. Swap the fields if the order was accidental, or use Duration between for an always-positive gap."],
  ["Can I include seconds?","No. Entries are hours and two-digit minutes only, and anything else triggers the format error. Round seconds to the nearest minute first, or track frame-accurate timings in your editing software instead."],
  ["How does crossing midnight work?","It does not need special handling, because the fields are durations rather than clock times. A shift from 22:00 to 06:00 is entered as its length, or worked out with Duration between on 22:00 and 30:00 style figures."],
  ["What is the decimal figure for?","Payroll, billing and spreadsheets prefer decimal hours, so 10:15 is also shown as 10.25 hours. Multiply that by an hourly rate directly, instead of converting minutes by hand and risking slips."]],
 related:["business-days","timestamp","pace-calc","world-clock"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["coin-flip"]={
 lead:"Flip a fair coin up to 100,000 times with cryptographic randomness and read the heads and tails counts, the heads percentage and the longest streak on either side.",
 steps:["Enter Flips; the default is 100.","Press Run.","Compare the heads share and longest streak with what you expected."],
 tips:[
  "Worked example: Flips 10000 produced 'Heads: 5012 (50.1%)' with 4988 tails and 'Longest streak (either side): 12' on one executed run. Your counts will differ, but the share should usually sit close to half at that size.",
  "Run 10 flips first, then 100, then 10000. Watching the percentage settle toward 50 as the sample grows teaches the law of large numbers better than any single result.",
  "Use the longest streak to test intuition before a class or game: even in 100 fair flips, a run of six or more on one side is unremarkable."],
 traps:[
  "Symptom: Flips 0, a blank box or letters return 100 flips. Cause: an unreadable or zero count falls back to the default 100. Fix: type a positive whole number when you want a specific sample size.",
  "Symptom: asking for 100001 flips reports 'Flips: 100000', and -5 reports one flip. Cause: the count is clamped between 1 and 100000. Fix: stay inside that range, or run several batches and add the counts.",
  "Symptom: 2.9 flips becomes 2 flips. Cause: the field is read as a whole number and the fraction is discarded. Fix: enter integers only, so the sample size in the output matches your plan.",
  "Symptom: the streak line does not say whether heads or tails produced it. Cause: the tool tracks the longest run of either side and reports only its length. Fix: rerun smaller batches if the side matters, because the sequence itself is never shown.",
  "Limit: counts only, with no flip-by-flip sequence, no seed and no way to weight the coin. The closing line, 'Expected heads share is 50%', is a reminder that small samples wander rather than a promise about your run."],
 cheat:[{t:"Streak probabilities",c:["Event","Chance for a named side"],r:[["Heads on one flip","50%"],["Two heads in a row","25%"],["Three heads in a row","12.5%"],["Six heads in a row","about 1.6%"]]},
  {t:"Choosing a sample size",c:["Flips","What it shows"],r:[["10","Wild swings are normal"],["100","Share often a few points off"],["10000","Share usually near 50%"],["100000","Maximum, tightest share"]]}],
 faq:[
  ["Is the coin actually fair?","Each flip takes one random bit from crypto.getRandomValues, the browser cryptographic source, so heads and tails are equally likely and past flips do not influence later ones. Fairness describes the process, not a guarantee for any single batch."],
  ["Why is my heads share not 50 percent?","Random samples wander around the expected value, and the wander is large when flips are few. Ten flips can easily land at 30 or 70 percent heads, while ten thousand usually finish within about a point of half."],
  ["What does longest streak mean?","It is the longest run of identical results in a row, counting heads runs and tails runs together and reporting only the length. A streak of 6 means six consecutive flips matched, whichever side they were."],
  ["Can I see the individual flips?","No, the output summarises counts, percentage and streak without listing the sequence. For a single visible toss with dice alongside, use Dice Roller and Coin Flip; for winners drawn from names, use Random Picker instead."],
  ["Do past flips make tails due?","No. Every flip is independent, so a run of heads does not raise the chance of tails next time. Expecting a correction is the gambler's fallacy; large samples even out by dilution, not by compensation."]],
 related:["dice","random-num","random-picker","team-generator"]
};

TOOL_DOCS["hydration"]={
 lead:"Estimate a daily water target from body weight at about 35 ml per kilogram, plus about 12 ml for each minute of exercise.",
 steps:["Enter Weight in kilograms.", "Enter Exercise in minutes per day, or leave it at zero on rest days.", "Run it and read the target in litres, millilitres and 250 ml glasses."],
 tips:[
  "Worked example: Weight 64 kg with Exercise 45 minutes returns 'Daily target: 2.78 litres (2780 ml)', made of a 2240 ml base plus 540 ml for exercise, or about 11 glasses of 250 ml.",
  "Run it twice, once for a rest day and once for a training day, and keep the higher figure in mind for workout days rather than forcing one number daily.",
  "Spread the target through the day with meals and training instead of drinking a large volume at once, which mostly ends up as extra bathroom trips."],
 traps:[
  "Symptom: Run fails with 'Enter your weight.' Cause: weight was blank or zero, so no base amount can be calculated. Fix: enter body weight in kilograms, converting pounds by dividing by about 2.2 first.",
  "Symptom: entering 154 gives a target of 5.39 litres. Cause: the box is read as kilograms, so a weight in pounds is treated as 154 kg. Fix: convert to kilograms before entering, and sanity-check the litres.",
  "Symptom: negative exercise minutes lower the target and print a line like 'Exercise: +-360 ml'. Cause: exercise is never checked for being positive. Fix: enter zero or more minutes, and ignore any result below the base amount.",
  "Symptom: the glasses count looks rounded oddly, such as 2450 ml becoming about 10 glasses. Cause: millilitres are divided by 250 and rounded to a whole glass. Fix: use the millilitre figure when you need precision.",
  "Limit: 35 ml per kilogram is a rule of thumb, not a prescription. Heat, illness, pregnancy, kidney or heart conditions and some medicines change fluid needs, and food also supplies part of daily water."],
 cheat:[
  {t:"Formula used",c:["Part", "Amount"],r:[["Base", "35 ml per kg of body weight"], ["Exercise", "12 ml per minute"], ["One glass", "250 ml"], ["Output", "Litres to two decimals, ml rounded"]]},
  {t:"Quick targets, no exercise",c:["Weight", "Daily target"],r:[["50 kg", "1.75 litres"], ["60 kg", "2.10 litres"], ["70 kg", "2.45 litres"], ["80 kg", "2.80 litres"], ["90 kg", "3.15 litres"]]}],
 faq:[
  ["Does food count toward the target?","Partly, yes. Fruit, vegetables, soups and cooked grains carry meaningful water, so the drinking target is best read as total fluid guidance rather than a volume that must all come from a bottle."],
  ["Why does exercise add 12 ml per minute?","It approximates sweat and breathing losses during activity, adding about 720 ml for an hour of exercise. Hard sessions in heat lose far more, so weigh-ins and thirst remain better guides for athletes."],
  ["Is more water always better?","No. Drinking far beyond thirst, especially during long exercise without salts, can dilute blood sodium and become dangerous. Aim near the target, drink to thirst, and seek advice for endurance events."],
  ["How can I tell if I am drinking enough?","Thirst plus pale-yellow urine is the practical check the tool itself suggests. Dark urine, headache or dizziness can signal too little, while constantly clear urine may mean you are overdoing it."],
  ["Is this medical advice?","No, it is a general estimate from weight and exercise minutes. Anyone with kidney, heart or liver conditions, or on fluid-affecting medication, should follow their clinician rather than a formula."]],
 related:["tdee", "macros", "bmi", "sleep-calc"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["macros"]={
 lead:"Split a daily calorie target into grams of protein, carbohydrate and fat using one of four standard percentage templates.",
 steps:["Enter Calories as a daily target in kilocalories.", "Pick a Template, from Balanced to Keto, that matches your eating style.", "Run it and read grams per macro plus the per-meal split."],
 tips:[
  "Worked example: 2000 kcal on Balanced returns 'Protein: 150 g (600 kcal, 30%)', 'Carbs: 200 g (800 kcal, 40%)' and 'Fat: 67 g (600 kcal, 30%)', with about 50 g protein per meal across three meals.",
  "Get the calorie figure from the Calorie (TDEE) tool first, adjusted for your goal, then split it here. Changing calories moves every gram target at once.",
  "Compare templates at the same calories before committing. At 2000 kcal, Keto drops carbs to 25 g while fat rises to 167 g, a very different shopping list."],
 traps:[
  "Symptom: Run fails with 'Enter a calorie target.' Cause: calories were blank, zero or negative. Fix: enter a positive daily kilocalorie target, such as 2000, before choosing a template.",
  "Symptom: grams multiplied back do not total the calorie target exactly. Cause: each gram figure is rounded to a whole number, and fat at 9 kcal per gram rounds coarsely. Fix: treat grams as targets within a few kilocalories.",
  "Symptom: the per-meal line does not suit two or four meals. Cause: it always divides the day by three meals. Fix: divide the daily grams by your own meal count when your routine differs.",
  "Symptom: Keto protein looks low for someone training hard. Cause: templates are fixed percentages, so protein scales only with calories. Fix: pick High protein, or set protein from body weight with professional guidance.",
  "Limit: percentages say nothing about food quality, fibre, micronutrients or medical needs. The split is arithmetic on a calorie number, not a diet plan, and very low calorie targets deserve professional supervision."],
 cheat:[
  {t:"Templates, protein carbs fat percent",c:["Template", "Split"],r:[["Balanced", "30 / 40 / 30"], ["High protein", "40 / 30 / 30"], ["Low carb", "35 / 25 / 40"], ["Keto", "20 / 5 / 75"]]},
  {t:"Energy per gram",c:["Macro", "kcal per gram"],r:[["Protein", "4"], ["Carbohydrate", "4"], ["Fat", "9"], ["Per-meal line", "Daily grams divided by 3"]]}],
 faq:[
  ["Why is fat fewer grams than protein?","Fat carries 9 kilocalories per gram against 4 for protein and carbohydrate. Equal calorie shares therefore need less than half the grams of fat, which is why 600 kcal is 150 g protein but only 67 g fat."],
  ["Which template should I choose?","Pick the split you can actually sustain: Balanced for a general diet, High protein when training or cutting, Low carb or Keto only if you enjoy eating that way. Adherence beats small percentage differences."],
  ["Where should the calorie target come from?","Estimate maintenance with the Calorie (TDEE) tool, then adjust down for fat loss or up for gaining, in modest steps. This tool only divides whatever number you give it, sensible or not."],
  ["Do the grams need to be hit exactly?","No. Rounding alone moves totals by a few kilocalories, and real food labels are estimates. Landing within about 10 g of each macro on most days is plenty for the split to do its job."],
  ["Does it account for body weight?","No, only calories and the chosen percentages. Protein needs often scale with body weight and training, so check the protein gram figure against your weight rather than trusting the percentage blindly."]],
 related:["tdee", "hydration", "bmi", "pace-calc"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["stopwatch"]={
 lead:"Time an activity in this browser tab with hundredths of a second, pause and resume, and record cumulative lap readings under the clock.",
 steps:["Press Start; the button then reads Pause.","Press Lap whenever you want a reading recorded.","Press Pause to freeze the clock, Start to resume, or Reset to clear everything."],
 tips:[
  "Worked example: in an executed widget test the clock read 01:05.43 after 65.432 seconds, Lap recorded 'Lap 2: 01:05.43', pausing at 01:15.43 held that reading through a further minute, and resuming added time from there.",
  "Lap readings are cumulative times from the start, so subtract the previous lap yourself when you need the duration of one segment, such as a single lap of a track.",
  "Keep the tab visible when hundredths matter for judging a finish. The elapsed maths uses the device clock, but a throttled background tab refreshes the display less often."],
 traps:[
  "Symptom: pressing Lap before starting records 'Lap 1: 00:00.00'. Cause: Lap always stores the current reading, even zero or paused time. Fix: ignore or Reset away accidental laps, because individual laps cannot be deleted.",
  "Symptom: the pause button says Start, not Stop or Resume. Cause: one button toggles between Start and Pause labels, and Start doubles as resume. Fix: read the frozen display to confirm the state before pressing it again.",
  "Symptom: after an hour the display reads 61:20.43 rather than 1:01:20.43. Cause: minutes keep counting past 59 and there is no hours field. Fix: divide the minute figure by 60 yourself for long sessions.",
  "Symptom: laps and time vanish after reloading or leaving the tool. Cause: state lives only in this tab's widget memory, with nothing saved. Fix: copy lap readings elsewhere before navigating away from the page.",
  "Limit: hundredths are truncated, not rounded, and the display refreshes roughly every 31 milliseconds, so treat the last digit as indicative. There is no countdown, alarm, split difference or export."],
 cheat:[{t:"Buttons",c:["Button","What it does"],r:[["Start","Begin, or resume after a pause"],["Pause","Freeze the elapsed time"],["Lap","Record the cumulative reading"],["Reset","Clear time and all laps"]]},
  {t:"Reading the display",c:["Display","Meaning"],r:[["01:05.43","1 minute, 5 seconds, 43 hundredths"],["61:20.43","61 minutes, no hours field"],["Lap 2: 01:05.43","Cumulative time at that press"]]}],
 faq:[
  ["Are laps split times or total times?","They are cumulative totals measured from the original start, including any paused gaps being excluded. To get one segment's duration, subtract the previous lap reading from the next; the tool does not show that difference for you."],
  ["Does pausing lose time?","No. Pausing banks the elapsed time and resuming continues from the banked total, so the wall-clock gap while paused is not counted. The button label returns to Start while paused, which is the resume control."],
  ["How accurate are the hundredths?","Elapsed time is computed from the device clock rather than by counting screen refreshes, which keeps it honest. The display truncates to hundredths and updates about every 31 milliseconds, so the final digit is approximate."],
  ["What happens in a background tab?","Browsers may refresh the display rarely, but because the reading is derived from timestamps it jumps to the correct elapsed time when you return. For judging a precise finish moment, keep the tab in front of you."],
  ["Can I save or export my laps?","No. Laps exist only under the clock until Reset, a reload or leaving the tool clears them. Copy the readings into your notes before navigating away if they matter for training logs or results."]],
 related:["countdown-timer","pomodoro-timer","time-calc","pace-calc"]
};

TOOL_DOCS["countdown-timer"]={
 lead:"Count down a duration set in minutes, including fractions, with a progress bar, pause and resume, and two beeps when the timer reaches zero.",
 steps:["Enter Minutes; the default is 5 and 0.5 means 30 seconds.","Begin with Start; its label switches to Pause while counting.","Press Pause and Resume as needed, Reset to clear, and keep the tab audible for the beeps."],
 tips:[
  "Worked example: Minutes 0.5 started at 00:30.00 counting down, showed 00:20.00 with the bar about one third full after 10 seconds, paused at 00:20.00, and beeped twice on reaching zero in an executed widget test.",
  "Use fractions for short timers instead of converting by hand: 0.25 is 15 seconds, 1.5 is 90 seconds and 2.5 is two and a half minutes.",
  "For a focus block with automatic breaks, Pomodoro Timer is the better tool. Use this countdown for one-off durations such as presentations, cooking steps or exam practice."],
 traps:[
  "Symptom: changing Minutes while paused or running has no effect. Cause: the box is read only when starting from zero remaining time. Fix: press Reset, set the new duration, then Start, or let the current timer finish first.",
  "Symptom: Minutes 0 or a negative value shows 'enter minutes above first' under 00:00.00. Cause: the duration must be positive. Fix: enter a value above zero, using a fraction for anything under a minute.",
  "Symptom: a blank Minutes box starts a 5 minute timer. Cause: an empty field falls back to the default 5. Fix: check the box holds your duration before pressing Start, especially after clearing it.",
  "Symptom: a 100 minute timer shows a clipped display such as 100:00.0. Cause: the readout is cut to eight characters, which squeezes out a hundredth digit past 99 minutes. Fix: treat the last digit cautiously on very long timers; the countdown itself still runs.",
  "Limit: one timer only, with no hours-and-minutes fields, labels, repeat or saved presets. Background tabs can delay the beeps, because the refresh that notices zero may be throttled, so glance back near the end for anything critical."],
 cheat:[{t:"Quick settings",c:["Minutes","Duration","Use"],r:[["0.25","15 seconds","Quick drill"],["0.5","30 seconds","Short rest"],["5","5 minutes","Break"],["25","25 minutes","Focus block"]]},
  {t:"Controls",c:["Control","Behaviour"],r:[["Start","Read Minutes and begin from zero remaining"],["Pause / Resume","Freeze and continue the same countdown"],["Reset","Clear remaining time and the bar"],["Minutes box","Read only on a fresh start"]]}],
 faq:[
  ["Can I enter seconds directly?","Not as a separate field, but fractions of a minute cover it: divide seconds by 60, so 45 seconds is 0.75 and 90 seconds is 1.5. The display then counts down in minutes, seconds and hundredths."],
  ["Why did my new duration not apply?","The Minutes box is read only when a countdown starts from zero. Editing it mid-run or while paused changes nothing until you Reset or the timer finishes, which protects a running countdown from accidental edits."],
  ["What sound plays at zero?","Two short beeps at the same pitch, about six tenths of a second apart, provided the tab is allowed to play audio. If the device is muted or the tab is backgrounded, the visual zero may be all you get."],
  ["Does the progress bar show time left?","It shows time elapsed: empty at the start, about a third full after a third of the duration, and full at zero. The numeric display beside it is the remaining time, so read the two in opposite directions."],
  ["Will it survive a reload or tab switch?","Switching tabs keeps it running, although beeps can be delayed by throttling. Reloading or closing the tab destroys the timer entirely, because nothing is stored, so use a phone alarm for anything you cannot afford to miss."]],
 related:["pomodoro-timer","stopwatch","countdown","time-calc"]
};

TOOL_DOCS["pomodoro-timer"]={
 lead:"Alternate fixed 25 minute focus blocks with 5 minute breaks in this tab, with a beep at each switch and a counter of fully completed cycles.",
 steps:["Decide the one task for the block, then press Start.","Work until the beep, then take the 5 minute break.","Press Pause to freeze a phase, Resume to continue, or Reset to return to a fresh Focus block."],
 tips:[
  "Worked example: in an executed widget test the display opened at 25:00.00 labelled Focus with 0 cycles, switched to a 5 minute Break after the focus block, and showed 1 full cycle done only after that break finished.",
  "Write the task down before starting and park distractions on paper during the block. The timer enforces the rhythm, but the single-task rule is what makes the 25 minutes productive.",
  "After four cycles, take a longer break of 15 to 30 minutes yourself. This tool repeats the same 25 and 5 pattern and never inserts a long break automatically."],
 traps:[
  "Symptom: the cycle counter still reads 0 after your first focus block. Cause: a cycle counts only when the following break finishes. Fix: judge progress by completed focus blocks during the day, not the counter alone.",
  "Symptom: the display sits at 00:00.00 with the old phase label for a blink at each switch. Cause: the label updates on the next refresh after the beep. Fix: wait a moment and the new phase and its full duration appear.",
  "Symptom: returning to a long-backgrounded tab finds the phase restarted with time missing. Cause: only one switch is processed per refresh and the overshoot is discarded. Fix: keep the tab reasonably active, or accept the drift after long absences.",
  "Symptom: there is nowhere to set 50 minute focus or 10 minute breaks. Cause: durations are fixed at 25 and 5 in this tool. Fix: use Countdown Timer for custom lengths, accepting that it will not alternate phases for you.",
  "Limit: no task list, session log, sound choice or saved history, and Reset also zeroes the cycle counter. Reloading or leaving the tool loses the current phase entirely."],
 cheat:[{t:"The cycle",c:["Phase","Length","Ends with"],r:[["Focus","25 minutes","Higher beep, break begins"],["Break","5 minutes","Lower beep, cycle counts up"]]},
  {t:"Controls",c:["Control","Behaviour"],r:[["Start / Resume","Run the current phase"],["Pause","Freeze the phase clock"],["Reset","Back to Focus 25:00, cycles zeroed"]]}],
 faq:[
  ["Can I change the 25 and 5 lengths?","No, both durations are fixed in this tool, which suits the classic technique. If your work needs longer blocks, run Countdown Timer for each phase manually, or treat two back-to-back cycles as one longer session."],
  ["When does a cycle count as done?","Only after the 5 minute break finishes and the next Focus block begins. Finishing the focus block alone leaves the counter unchanged, so a reading of 3 means three full focus-and-break rounds are complete."],
  ["What happens if I pause mid-break?","The break clock freezes and Resume continues it, so a paused break can stretch in wall-clock time without eating focus minutes. Pausing often defeats the rhythm though; Reset is cleaner when a session is truly interrupted."],
  ["Are the beeps different for each switch?","Yes. The end of Focus beeps at a higher pitch and the end of Break at a lower one, so you can tell which phase is starting without looking, provided the tab can play audio."],
  ["Does it remember sessions between visits?","No. Phase, remaining time and cycle count live only in the open tab, and a reload starts again at Focus 25:00 with zero cycles. Note completed cycles in your own log if you track them."]],
 related:["countdown-timer","stopwatch","time-calc","sleep-calc"]
};

TOOL_DOCS["metronome"]={
 lead:"Play a steady click from 40 to 208 beats per minute, with a higher accented beat every four beats, using the browser audio output.",
 steps:["Move the tempo slider; it starts at 90 BPM.","Press Start and play along with the accented first beat of each four.","Drag the slider to change tempo while running, or press Stop to end."],
 tips:[
  "Worked example: at the default 90 BPM an executed widget test clicked immediately on Start with the accented tone, then three ordinary clicks, then the accent again, with beats spaced about 667 milliseconds apart.",
  "Practise below performance tempo and raise the slider in small steps only when a passage is clean. Most pop sits between 90 and 130 BPM, and 60 BPM is exactly one beat per second.",
  "Count the accent as beat one of the bar. In 3/4 time the fixed four-beat accent will fight the music, so treat every click as equal and count bars yourself."],
 traps:[
  "Symptom: pressing Start produces silence. Cause: the browser has no usable audio context, or audio is muted, and the tool gives no error message. Fix: check device volume and try a current Chrome, Edge, Firefox or Safari tab.",
  "Symptom: beats stutter or arrive late when the tab is in the background. Cause: clicks are driven by a repeating browser timer, which background tabs throttle, despite the steady audio-clock wording elsewhere. Fix: keep the metronome tab visible while practising.",
  "Symptom: after dragging the tempo mid-run, the accent lands on an unexpected beat. Cause: changing tempo restarts the beat interval but keeps the accent count running. Fix: press Stop then Start to realign the accent with your bar.",
  "Symptom: the first click sounds the instant you press Start, before you are ready. Cause: Start plays beat one immediately rather than counting you in. Fix: start the metronome, listen for one accented cycle, then join on the next accent.",
  "Limit: tempo range is the slider's 40 to 208 BPM, the accent is fixed every four beats, and there is no volume control, tap tempo, subdivision, visual flash or choice of click sound."],
 cheat:[{t:"BPM to interval",c:["BPM","Seconds per beat","Feel"],r:[["40","1.50","Very slow practice"],["60","1.00","One per second"],["90","0.67","Default, relaxed groove"],["120","0.50","March tempo"],["208","0.29","Slider maximum"]]},
  {t:"Behaviour",c:["Action","Result"],r:[["Start","Accent click immediately, then steady beats"],["Drag slider while running","New interval, accent count continues"],["Stop, then Start","Accent resets to beat one"]]}],
 faq:[
  ["How steady is the timing?","In a visible tab the clicks are regular enough for practice, spaced at 60 divided by the BPM in seconds. Because a browser timer drives them, a backgrounded or heavily loaded tab can delay beats, so keep it in front."],
  ["Why is every fourth click higher?","The accent marks beat one of a four-beat bar, the common time signature of most popular music. It uses a higher pitch than the other three clicks, helping you feel where each bar begins."],
  ["Can I use it for 3/4 or 6/8 time?","Only by ignoring the accent, since the four-beat pattern cannot be changed. Count your own bar lines against the even clicks, or restart the metronome at each bar so the accent at least lands predictably."],
  ["What tempo should I practise at?","Start where you can play the passage without mistakes, even if that is far below the target, then raise the slider a few BPM at a time. Speed built on clean slow repetitions transfers better than chasing the final tempo."],
  ["Does it work without an internet connection?","Once the page has loaded, the clicks are generated locally by the browser audio system and need no network. Reloading the page itself may need a connection unless the site is already cached by your browser."]],
 related:["stopwatch","countdown-timer","noise-gen","pomodoro-timer"]
};

TOOL_DOCS["whatsapp-mockup"]={
 lead:"Turn one message per line into a WhatsApp-style chat picture drawn on a canvas in your browser, ready to download as a PNG for demos and illustrations.",
 steps:["Write one message per line in the Input box.", "Start outgoing lines with > and named incoming lines with a name, a colon and a space.", "Press Run and inspect the chat preview above the result.", "Press Download PNG to save the picture as whatsapp-mockup.png."],
 tips:[
  "Worked example: three lines, 'Mira: Did the notebooks arrive?', '> They did, two boxes' and 'Mira: Great, see you at 9', return 'Rendered 3 message(s) above' and draw Mira on the left in white bubbles with your replies on the right in green.",
  "Keep each bubble short, like a real chat exchange. Long paragraphs wrap inside a bubble at most 300 pixels wide, which quickly makes the picture tall and hard to read in a slide.",
  "Use invented names and harmless sample wording for training screenshots, onboarding guides and feature demos, so the illustration never looks like a leaked private conversation."],
 traps:[
  "Symptom: Run fails with 'Write at least one chat line first.' Cause: every line was blank, and blank lines are discarded before rendering. Fix: type at least one message, then run it again.",
  "Symptom: a line starting 'Note: bring tape' shows Note as a pink sender name. Cause: any short text before a colon and space is treated as a name. Fix: reword the line so the colon is not near the start.",
  "Symptom: a long sender name stays inside the bubble instead of becoming a label. Cause: names are only recognised up to 24 characters before the colon. Fix: shorten the name, or accept it as part of the message.",
  "Symptom: every message shows 09:41 and the header says Chat preview, online. Cause: the time, header and status are fixed drawing details with no settings. Fix: crop or caption the PNG if those details would confuse readers.",
  "Limit: there are no avatars, dates, voice notes, images, ticks beyond the fixed outgoing pair, or group-member colours you can choose. It is a labelled mockup drawn locally, never a real screenshot, and should be presented that way."],
 cheat:[{"t": "Line syntax", "c": ["You type", "Bubble drawn"], "r": [["> On my way", "Outgoing, green, right"], ["Mira: Hello there", "Incoming, white, Mira label"], ["Hello there", "Incoming, white, no label"], ["Blank line", "Ignored completely"]]},
  {"t": "Fixed drawing details", "c": ["Detail", "Value"], "r": [["Canvas width", "440 pixels"], ["Widest bubble", "300 pixels"], ["Header", "Chat preview, online"], ["Message time", "09:41 on every bubble"]]}],
 faq:[
  ["Is my chat text uploaded anywhere?", "No. The lines are drawn onto a canvas in your browser and the PNG is created from that canvas on your device. Nothing in the tool sends the wording to a server."],
  ["How do I make a message look like mine?", "Start the line with the greater-than sign, with or without a following space. That message is drawn on the right in a green bubble with the fixed double-tick time stamp."],
  ["Can I set the contact name in the header?", "No, the header always reads Chat preview with online underneath, and there is no avatar or phone number setting. Sender names only appear as small labels inside incoming bubbles."],
  ["Why did part of my message become a name?", "A short run of text followed by a colon and a space at the start of an incoming line is read as the sender. Move the colon later, or drop it, to keep the words in the message."],
  ["What size is the downloaded picture?", "The canvas is always 440 pixels wide, and its height grows with the number and length of your messages. The download is named whatsapp-mockup.png each time, so rename copies you keep."]],
 related:["tweet-mockup", "whatsapp-fmt", "whatsapp-link", "social-image-maker"]};

TOOL_DOCS["scientific-calc"]={
 lead:"Evaluate a math expression with a built-in parser rather than eval, supporting powers, roots, trig, logs and constants.",
 steps:["Type an expression such as 2 + 3 * 4 ^ 2 - sqrt(81).","Press Run."],
 tips:[
  "Worked example: '2 + 3 * 4 ^ 2 - sqrt(81)' echoes the expression and returns '= 41', because the power is worked out first (16), then the multiplication (48), then the square root (9) is subtracted.",
  "Use brackets to make order obvious, and remember ^ binds tighter than * and /, which bind tighter than + and -.",
  "Functions accept a bracketed value, and even a bare one: 'sqrt 16 + abs(-5)' returns 9."],
 traps:[
  "Symptom: Run fails with 'Trailing characters not understood: (3+4)' for 2(3+4). Cause: implied multiplication is not supported. Fix: write the times sign explicitly, as 2*(3+4).",
  "Symptom: Run fails with 'Missing closing bracket.' Cause: an opening bracket was never closed, as in (2+3. Fix: balance the brackets and run again.",
  "Symptom: Run fails with 'Could not parse at: banana'. Cause: only sqrt, sin, cos, tan, log, ln, abs, pi and e are recognised names. Fix: replace unknown words or variables with numbers before calculating.",
  "Symptom: sin(90) gives about 0.894 instead of 1. Cause: angles are in radians, as the result note states. Fix: convert degrees first, writing sin(pi/2) for ninety degrees.",
  "Limit: -2^2 returns 4 here, because the minus is applied before the power, unlike many textbooks. Also 1/0 returns Infinity rather than an error, so sanity-check surprising results."],
 cheat:[{t:"Supported",c:["Item","Meaning"],r:[["+ - * / ^","Arithmetic and power"],["sqrt(x)","Square root"],["sin cos tan","Radians"],["log(x) / ln(x)","Base 10 / natural"],["abs(x)","Absolute value"],["pi, e","Constants"]]},
  {t:"Order of operations",c:["First","Then"],r:[["Brackets and functions","Powers with ^"],["Powers","Multiplication and division"],["Multiplication","Addition and subtraction"],["2^3^2","512, powers group right to left"]]}],
 faq:[
  ["Can I use x and the division sign?","Yes. The multiplication and division symbols, and the long minus sign, are converted before parsing, so an expression pasted from a document usually runs unchanged. Letters other than the named functions and constants still cause a parse error."],
  ["Is log base 10 or natural?","Here log means base 10 and ln means the natural logarithm, matching most school calculators. The combined example sin(pi/2) + log(1000) + ln(e) returns exactly 5, which is a quick way to confirm both conventions."],
  ["Why did my percentage fail?","There is no percent operator, so a % sign ends the parse with a trailing-characters error. Rewrite 15% of 200 as 0.15*200, or divide by 100 explicitly, and the expression will evaluate as expected."],
  ["How precise are the answers?","Results are rounded to ten decimal places, which hides floating-point noise in most everyday sums. Very large or tiny numbers still print in full rather than scientific notation, so long digit strings deserve a careful read."],
  ["Can it solve equations or plot graphs?","No. It evaluates one numeric expression per run, with no variables, solving or graphing. For quadratic equations use the Quadratic Solver, and for logarithms alone the Log Calculator shows bases and antilogs in more detail."]],
 related:["log-calc","quadratic","factorial-calc","modulo-calc"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["social-size-check"]={
 lead:"Paste an image width and height to see how that shape fits the target sizes this tool uses for X, LinkedIn, Instagram, YouTube and link previews.",
 steps:["Type dimensions in the form 1200x628, using x or the multiplication sign.", "Press Run to get the ratio and one verdict per target.", "Look for the good fit lines first, then read the ratio advice on the rest."],
 tips:[
  "Worked example: 1200x628 reports a ratio of 1.91:1 for 1200×628, gives a good fit for LinkedIn post (1200×627) and Open Graph (1200×630), and marks the other four targets usable with their recommended ratios listed.",
  "Judge ratio before pixel count. A 1280x720 image earns a good fit for the 1600x900 X target here, because the shape matches and the width reaches at least 80 percent of the target width.",
  "When an image must serve several placements, aim near 1.91 to 1 for link previews and LinkedIn, then make a separate square or portrait crop for Instagram rather than forcing one file everywhere."],
 traps:[
  "Symptom: Run fails with 'Enter dimensions like 1200x628.' Cause: no number, separator, number pattern was found in the text. Fix: type plain dimensions, for example 1080x1350, with no commas or units between the numbers.",
  "Symptom: 800x450 is only usable for X even though its ratio matches 1.78 exactly. Cause: good fit also needs width at least 80 percent of 1600, which is 1280. Fix: export a wider version of the same crop.",
  "Symptom: entering 1200.5x628 reports 5×628. Cause: the pattern matches the 5 after the decimal point as the width. Fix: round dimensions to whole pixels before checking them.",
  "Symptom: a square image is still called usable for a wide banner. Cause: usable is the fallback wording for every non-matching target, however far off the shape is. Fix: compare the two ratios printed on that line before trusting it.",
  "Limit: only six fixed targets are checked, height is judged through the ratio rather than on its own, and 0x0 slips through with a NaN ratio. Platforms revise sizes, so confirm current guidance before a big campaign."],
 cheat:[{"t": "Targets used by this tool", "c": ["Format", "Size", "Ratio"], "r": [["X / Twitter post", "1600 x 900", "1.78"], ["LinkedIn post", "1200 x 627", "1.91"], ["Instagram square", "1080 x 1080", "1.00"], ["Instagram portrait", "1080 x 1350", "0.80"], ["YouTube thumbnail", "1280 x 720", "1.78"], ["Open Graph preview", "1200 x 630", "1.90"]]},
  {"t": "Reading a verdict", "c": ["Verdict", "Meaning"], "r": [["Good fit", "Ratio within 0.06 and width at least 80 percent"], ["Usable", "Fallback wording, check both ratios"], ["Smaller than recommended", "Width below the full target width"]]}],
 faq:[
  ["What does good fit actually require?", "Two things: your width-to-height ratio must be within 0.06 of the target ratio, and your width must reach at least 80 percent of the target width. Both checks use the fixed target list shown in the result."],
  ["Why is a smaller image sometimes a good fit?", "Because the width bar is 80 percent of the target, not the full target. A 1280 pixel wide image passes for the 1600 wide X slot when the ratio matches, although a larger export will look sharper."],
  ["Can I paste a filename with dimensions in it?", "Yes, the first number-separator-number pattern in the text is used, so a label like photo 1600 × 900 px works. Beware stray numbers earlier in the text, because the first match wins."],
  ["Does it check file size or format?", "No, it only reads the two numbers you type. File weight, format, colour profile and safe areas are separate checks, so a good fit here does not guarantee the platform will accept the upload unchanged."],
  ["Which single size covers the most placements?", "Around 1200x630 covers link previews and LinkedIn well, while 1600x900 covers X and YouTube shapes. Instagram square and portrait crops differ enough that they usually deserve their own exports."]],
 related:["social-sizer", "social-canvas", "resolution-calc", "og-tags"]};

TOOL_DOCS["social-image-maker"]={
 lead:"Compose a social image from your photo at one of five platform sizes, with an optional headline band at the top, centre or bottom, exported as a PNG.",
 steps:["Choose a Canvas size and a Headline band position.", "Replace the sample Headline and Sub-line with your own wording, or clear them.", "Load your photo with the image control and let the tool compose the canvas.", "Check the preview, then save the PNG from the Download bar."],
 tips:[
  "Worked example: a 1600x1200 photo named market.jpg at the Open Graph 1200x630 size is cover-fitted at scale 0.75 to 1200x900, so about 135 pixels are cropped from top and bottom, and the download is named market-social-image.png.",
  "Pick Bottom for most link previews, because faces and products usually sit higher in the frame. Pick Centre only for a deliberate poster look, since its band is a flat dark panel across the middle.",
  "Keep the headline to a few large words. At 1200x630 the headline is drawn at 54 pixels and squeezed to fit 92 percent of the width, so a long sentence becomes small and cramped."],
 traps:[
  "Symptom: the sample words Ship it on Friday appear on your image. Cause: the Headline and Sub-line boxes arrive prefilled and are used as-is. Fix: overwrite both boxes, or clear them, before loading the photo.",
  "Symptom: heads or product edges are cut off in the export. Cause: the photo is cover-fitted and centre-cropped to the canvas shape with no pan or zoom control. Fix: pre-crop the photo near the target ratio, keeping the subject central.",
  "Symptom: choosing Bottom still produces a photo with no band. Cause: the band is skipped when both Headline and Sub-line are empty. Fix: type at least one line of text, or choose No band if plain is intended.",
  "Symptom: a long headline looks stretched thin rather than wrapping. Cause: the text is drawn on one line and compressed to fit the width. Fix: shorten the headline and move detail into the sub-line.",
  "Limit: five fixed sizes only, one typeface style, white headline over a dark gradient, and PNG export only. There are no logos, stickers, colour pickers or custom dimensions, and platform size guidance can change after these presets."],
 cheat:[{"t": "Canvas sizes offered", "c": ["Format", "Size"], "r": [["Open Graph / link preview", "1200 x 630"], ["Instagram square", "1080 x 1080"], ["Instagram portrait", "1080 x 1350"], ["X / Twitter", "1600 x 900"], ["YouTube thumbnail", "1280 x 720"]]},
  {"t": "Band position guide", "c": ["Position", "Look and best use"], "r": [["Bottom", "Dark gradient rising from the base, default choice"], ["Top", "Dark gradient falling from the top edge"], ["Centre", "Flat dark panel, poster style"], ["No band", "Photo only, exact size crop"]]}],
 faq:[
  ["How is this different from Social Post Canvas?", "This maker offers five sizes plus a centre band and centred text. The canvas tool offers nine sizes including stories, headers and banners, left-aligned text, and an optional safe-area guide drawn into a checking copy."],
  ["Will my photo be stretched to fit?", "No, it is scaled until it covers the canvas and the overflow is cropped from the centre, so proportions stay correct. Anything important near the edges of a mismatched photo may be trimmed away."],
  ["Can I export a JPG instead of PNG?", "The composition is exported as a PNG. If a platform or email tool needs a smaller JPG, run the downloaded PNG through an image converter or compressor afterwards."],
  ["What happens if I clear both text boxes?", "No band is drawn at all, even with Bottom selected, and you simply get your photo cover-cropped to the chosen size. That is a quick way to produce an exact-size crop."],
  ["Is the photo uploaded for processing?", "The canvas work happens in your browser, and the PNG is generated on your device. Keep the original photo as well, because the cropped export cannot recover the trimmed edges."]],
 related:["social-canvas", "social-sizer", "social-size-check", "og-tags"]};

TOOL_DOCS["heat-index"]={
 lead:"Compute how hot it feels from air temperature and relative humidity using the NOAA Rothfusz regression, with the official category label.",
 steps:["Type temperature and humidity separated by a comma, such as 35, 60.", "Choose the Temperature unit, degrees C or degrees F, to match your input.", "Run it and read the heat index in both units with its NOAA category."],
 tips:[
  "Worked example: entering 35, 60 with the unit set to C returns 'Heat index: 113.1 F (45.1 C)' at 95.0 F air temperature and 60 percent humidity, labelled Danger. The same air in F, 95, 60, gives the identical result.",
  "Use the category, not just the number, for outdoor work decisions. Extreme caution and above means planned shade, water and rest breaks, not just willpower.",
  "Pair this with the Dew Point tool when planning exercise. A high dew point explains why sweat stops cooling you even before the heat index peaks."],
 traps:[
  "Symptom: Run fails with 'Type temperature and relative humidity, e.g. 35, 60.' Cause: only one number was given, or words replaced numbers. Fix: type two numbers separated by a comma or space, temperature first.",
  "Symptom: 20, 60 in C reports a heat index of 76.1 F, above the 68.0 F air temperature. Cause: the regression is still applied below its 80 F design range, despite the note printed under the result. Fix: below about 27 C, just use the air temperature.",
  "Symptom: humidity 140 is quietly shown as 100 percent, and minus 5 as 0 percent. Cause: humidity is clamped to the 0 to 100 range. Fix: check the humidity line in the output matches what you meant to enter.",
  "Symptom: entering 95 while the unit is still C gives an extreme result. Cause: the unit selector, not the number size, decides interpretation. Fix: set F for Fahrenheit readings, or convert to Celsius first.",
  "Limit: the regression assumes shade and light wind. Direct sun can add several degrees of felt heat, and heavy exertion, clothing and acclimatisation all change real risk beyond this single number."],
 cheat:[
  {t:"Categories used, heat index in F",c:["Range", "Category"],r:[["Below 80", "No heat stress expected"], ["80 to 89", "Caution"], ["90 to 102", "Extreme caution"], ["103 to 124", "Danger"], ["125 and above", "Extreme danger"]]},
  {t:"Input rules",c:["Item", "Behaviour"],r:[["Order", "Temperature, then humidity percent"], ["Separator", "Comma or space"], ["Humidity", "Clamped to 0 to 100"], ["Unit selector", "C converts input, F uses it as typed"], ["Output", "Heat index in F and C"]]}],
 faq:[
  ["What is the heat index?","It combines air temperature and humidity into a feels-like temperature, because humid air slows sweat evaporation and cooling. The NOAA regression behind it is the basis for official heat warnings in the United States."],
  ["Which unit should I type in?","Whichever your thermometer or forecast uses, as long as the selector matches. Entering 35, 60 as Celsius and 95, 60 as Fahrenheit describe the same air and return the same heat index."],
  ["Why does humidity matter so much?","At 35 C, raising humidity from 40 to 60 percent pushes the heat index up sharply, because sweat cannot evaporate into already saturated air. That is why muggy heat exhausts faster than dry heat."],
  ["Is the result valid on a cool day?","Not really. The regression is designed for air temperatures of 80 F and above, and this tool still applies it below that, producing numbers above the air temperature. On cool days, ignore it."],
  ["Does it account for sunshine or wind?","No. The standard heat index assumes shade and light wind. Working in direct sun or heavy protective clothing raises real heat strain well beyond the printed category, so plan extra breaks."]],
 related:["wind-chill", "dew-point", "temp-convert", "hydration"],
 compare:["vs-calculator-net"]
};

/* ---------- Weather, home, contacts and electronics ---------- */
TOOL_DOCS["wind-chill"]={
 lead:"Calculate how cold moving air feels on exposed skin using the NWS and Environment Canada wind-chill formula, with frostbite timing notes.",
 steps:["Type temperature and wind speed separated by a comma, such as -5, 30.", "Choose Units: degrees C with km/h, or degrees F with mph.", "Run it and read wind chill in both units plus any frostbite warning."],
 tips:[
  "Worked example: entering -5, 30 with units C and km/h returns 'Wind chill: 8.6 F (-13.0 C)' from 23.0 F air and 18.6 mph wind, with a note that frostbite is possible with prolonged exposure.",
  "Use the result to choose layers, gloves and face cover, and to judge how long exposed skin can stay out, rather than as a replacement air temperature.",
  "Check the frostbite line before winter runs or site work. At minus 30 C with 50 km/h wind the tool reports minus 49.0 C and frostbite within 5 minutes."],
 traps:[
  "Symptom: Run fails with 'Type temperature and wind speed, e.g. -5, 30.' Cause: only one number was typed, or words replaced numbers. Fix: give temperature first, then wind speed, separated by a comma or space.",
  "Symptom: 15, 30 in metric reports wind chill 13.1 C, below the air temperature. Cause: the formula is still applied above its 10 C design limit, despite the note under the result. Fix: in mild weather, treat wind chill as equal to air temperature.",
  "Symptom: wind speed 0 reports wind chill 10.0 C for minus 5 C air. Cause: zero wind breaks the formula, which needs wind above about 3 mph. Fix: with calm air there is no wind chill, whatever the tool prints.",
  "Symptom: the wind line shows 18.6 mph when you typed 30. Cause: metric input is converted from km/h to mph for the formula and echoed in mph. Fix: read the converted line to confirm the units you selected.",
  "Limit: wind chill describes heat loss from exposed skin on a walking person. It does not cool objects below air temperature, and sun, clothing and activity change how cold you personally feel."],
 cheat:[
  {t:"Frostbite notes, wind chill in C",c:["At or below", "Note"],r:[["-10", "Possible with prolonged exposure"], ["-28", "Possible within 10 to 30 minutes"], ["-40", "Within 10 minutes"], ["-47", "Within 5 minutes"], ["-55", "Within 2 minutes"]]},
  {t:"Input rules",c:["Item", "Behaviour"],r:[["Order", "Temperature, then wind speed"], ["Metric units", "Degrees C and km/h"], ["Imperial units", "Degrees F and mph"], ["Valid range", "At or below 10 C, wind above 3 mph"], ["Output", "Wind chill in F and C"]]}],
 faq:[
  ["Does wind chill change the real temperature?","No. Air temperature stays what the thermometer says; wind only strips heat from exposed skin faster, making it feel colder. A car radiator or water pipe cannot be cooled below the actual air temperature by wind."],
  ["When does the formula apply?","Officially at air temperatures of 50 F, or 10 C, and below, with wind above 3 mph. This tool computes outside that range anyway, so mild or calm inputs produce numbers you should disregard."],
  ["Why do both units appear in the output?","The formula is defined in Fahrenheit and mph, so the tool converts metric input, computes, then shows both scales. That lets you compare with forecasts from either system without converting by hand."],
  ["What should the frostbite note change?","It estimates how quickly exposed skin can freeze at that wind chill. Cover skin, shorten exposure, and treat the shortest times as a hard limit for children, older people and anyone with poor circulation."],
  ["Does sunshine cancel wind chill?","Partly. Bright sun warms skin and clothing and can offset several degrees of wind chill, but the formula ignores it. In shade or after dark, the printed figure is the safer one to dress for."]],
 related:["heat-index", "dew-point", "temp-convert", "hydration"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["dew-point"]={
 lead:"Find the dew point from air temperature and relative humidity with the Magnus formula, plus a comfort label and the temperature spread.",
 steps:["Type temperature and humidity separated by a comma, such as 25, 60.", "Set the unit selector to C or F so it matches the temperature you typed.", "Run it and read dew point, spread and the comfort description."],
 tips:[
  "Worked example: entering 25, 60 with the unit set to C returns 'Dew point: 16.7 C (62.0 F)', a spread of 8.3 C, and the label 'Slightly humid'. The Fahrenheit form, 77, 60, returns the same dew point.",
  "Watch the spread for fog and condensation. When air temperature falls to the dew point overnight, dew, fog or frost forms on surfaces at or below that temperature.",
  "Use dew point rather than humidity alone to judge muggy weather. A dew point above about 21 C feels oppressive to most people whatever the temperature."],
 traps:[
  "Symptom: the error 'Type temperature and relative humidity, e.g. 25, 60.' appears. Cause: only one number was given, or words replaced numbers. Fix: type temperature first, then humidity percent, separated by a comma or space.",
  "Symptom: humidity 0 is shown as 1 percent and 140 as 100 percent. Cause: humidity is clamped to the 1 to 100 range before calculating. Fix: check the Air line in the output to see the humidity actually used.",
  "Symptom: at 25, 100 the dew point equals the air temperature and spread is 0.0 C. Cause: saturated air condenses at its current temperature by definition. Fix: expect dew or fog, and ventilate before surfaces cool further.",
  "Symptom: entering 77 while the unit is still C gives a tropical dew point. Cause: the selector decides interpretation, not the size of the number. Fix: switch to F for Fahrenheit readings, or convert the temperature first.",
  "Limit: the Magnus formula is an approximation that works best at everyday temperatures and over water. Below freezing, frost point over ice differs slightly, and indoor comfort also depends on airflow and clothing."],
 cheat:[
  {t:"Comfort bands, dew point in C",c:["Dew point", "Feel"],r:[["Below 10", "Dry and comfortable"], ["10 to 15", "Comfortable for most"], ["16 to 17", "Slightly humid"], ["18 to 20", "Muggy"], ["21 to 23", "Very muggy"], ["24 and above", "Extremely humid"]]},
  {t:"Input rules",c:["Item", "Behaviour"],r:[["Order", "Temperature, then humidity percent"], ["Separator", "Comma or space"], ["Humidity", "Clamped to 1 to 100"], ["Unit selector", "C uses input as typed, F converts"], ["Spread", "Air temperature minus dew point"]]}],
 faq:[
  ["What is the dew point?","It is the temperature air must cool to, at constant pressure, for water vapour to condense into dew or fog. A higher dew point means more moisture in the air, whatever the relative humidity says."],
  ["How is it different from relative humidity?","Relative humidity compares moisture with how much air could hold at that temperature, so it swings through the day. Dew point tracks the actual moisture content, making it the steadier comfort measure."],
  ["What does the spread tell me?","Spread is air temperature minus dew point. A small spread, under about 2 C, means fog or dew is close as surfaces cool. A large spread means dry air with condensation unlikely tonight."],
  ["Why do cold pipes and windows sweat?","Any surface at or below the dew point condenses moisture from the air touching it. Raising the surface temperature with insulation, or lowering indoor dew point with ventilation, stops the dripping."],
  ["Which unit is the answer in?","Both. The dew point prints in Celsius first and Fahrenheit second, with the air line echoing the converted temperature and clamped humidity, so you can verify the inputs the calculation actually used."]],
 related:["heat-index", "wind-chill", "temp-convert", "hydration"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["paint-calc"]={
 lead:"Estimate litres of wall paint for a rectangular room from its dimensions, the number of coats and the coverage printed on the tin.",
 steps:["Type length, width and height in metres in the main box, such as 4, 3.5, 2.7.","Set Coats for the finish paint.","Set Coverage per litre, per coat (m²) from the tin label.","Press Run for wall area, litres needed and a separate ceiling add-on."],
 tips:[
  "Worked example with a fictional room: 4, 3.5, 2.7 with 2 coats at coverage 12 returns 'Wall area (gross): 40.5 m²', '34.4 m² to paint' after the doors and windows allowance, and 'Paint needed: 5.7 L' with a buy figure of 6 L.",
  "Take coverage from the actual tin, because it varies by product and surface. In the fictional room above, dropping coverage from 12 to 10 square metres per litre raises the need from 5.7 to about 6.9 litres.",
  "Add the ceiling line only if you plan to paint it. The same fictional room adds 14.0 m² of ceiling, about 2.3 L more at 2 coats and coverage 12, on top of the wall total."],
 traps:[
  "Symptom: Run fails with 'Type length, width and height in metres, e.g. 4, 3.5, 2.7.' Cause: fewer than three numbers were given, or a word replaced a number. Fix: type three metre measurements separated by commas or spaces.",
  "Symptom: a modest room supposedly needs 56.1 L. Cause: feet were typed where metres belong, as in 12, 10, 9. Fix: convert each dimension to metres first, since the tool performs no unit conversion at all.",
  "Symptom: the estimate ignores your actual windows. Cause: a fixed 15% of gross wall area is always deducted for doors and windows, and the ceiling stays outside the main total. Fix: adjust your buying quantity when openings are unusually large or small.",
  "Symptom: 'Paint needed: 5.7 L' is paired with a buy figure of 6 L yet suggests one 10 L bucket. Cause: the tin suggestion is a size bracket, not an exact match. Fix: buy close to the rounded litre figure in whatever tins your shop stocks.",
  "Symptom: blank Coats or Coverage silently become 2 and 12, and 2.9 coats truncates to 2. Cause: fallback defaults replace empty or zero values, and coats are read as a whole number. Fix: enter deliberate whole coats and the coverage from your tin."],
 cheat:[
  {t:"Formulas",c:["Item","Formula"],r:[["Gross wall area","2 x (L + W) x H"],["Paintable area","gross x 0.85"],["Litres for walls","paintable area x coats / coverage"],["Ceiling extra","L x W x coats / coverage"]]},
  {t:"Tin suggestion brackets in the code",c:["Litres needed","Suggestion shown"],r:[["Up to 1","one 1 L tin"],["Over 1 and up to 4","one 4 L tin"],["Over 4 and up to 10","one 10 L bucket"],["Over 10","a 10 L bucket plus the remainder"]]}],
 faq:[
  ["Why does it round the buying amount up?","Paint is sold in whole tins, so the exact need is rounded up to the next whole litre as a buying guide. A fictional need of 5.7 L therefore shows a buy figure of 6 L, leaving a little for touch-ups."],
  ["Is the ceiling included in the main total?","No. The headline litres cover walls only, after the fixed 15% deduction for doors and windows. A separate line estimates the ceiling area and its extra litres, which you add only when the ceiling is being painted too."],
  ["Does the estimate include primer?","No. Primer on fresh plaster is a separate coat with its own coverage, and the output reminds you to check the tin. Rough surfaces and strong colour changes also eat coverage, so allow extra beyond the wall calculation."],
  ["Can I change the doors and windows deduction?","Not inside the tool, which always removes 15% of gross wall area. Rooms with full-height glass or almost no openings will be over or under estimated, so adjust the final buying quantity using your own measurements."],
  ["What does coverage per litre mean?","It is the wall area one litre covers in a single coat, as printed on the tin. Higher coverage means fewer litres: the fictional room needs 5.7 L at coverage 12 with 2 coats, and proportionally more at lower coverage."]],
 related:["unit-price","fuel-cost","ratio-calc","resolution-calc"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["ics-gen"]={
 lead:"Create the text of an iCalendar .ics event from a title, start and end times, location and description, ready to save as a file that calendar apps can import.",
 steps:["Fill Event title, Location, Starts, Ends and Description.","Press Run.","Copy or download the output, save it as event.ics, and open it in your calendar app."],
 tips:["Worked example: a fictional 'Mira Bakery tasting, spring menu; bring notes' on 2027-03-14 from 10:00 to 11:30 produces DTSTART:20270314T100000, DTEND:20270314T113000 and a SUMMARY line with the comma and semicolon escaped by backslashes.","Location and description are optional; leaving them blank simply omits those lines from the file. Title, start and end are the three fields the event cannot be built without.","Use this for a one-off event you want to share as a file, such as a workshop or deadline. Because times carry no time zone, it suits attendees who all read the clock the same way."],
 traps:["Symptom: Run fails with 'Title, start and end are required.' Cause: one of those three fields was left empty. Fix: fill all three; location and description may stay blank without blocking the file.","Symptom: an event ending before it starts is generated without complaint. Cause: start and end are never compared. Fix: check the two fields yourself, since importing apps may reject or silently fix a backwards event.","Symptom: commas and semicolons in the title appear with backslashes in the file. Cause: iCalendar escaping protects those characters so parsers read the text correctly. Fix: leave them; calendar apps display the plain punctuation again.","Symptom: attendees in another time zone see the event at the wrong hour. Cause: times are floating local times with no zone attached, exactly as entered. Fix: agree a zone in the description, or convert times before sharing widely.","Limit: one event per file, with no recurrence, attendees, reminders or alarms. The UID is built from the current time, so regenerating and re-importing can create a duplicate instead of updating the original."],
 cheat:[
  {t:"Key lines",c:["Line","Meaning"],r:[["BEGIN:VEVENT","Start of event"],["UID","Unique ID from the current time"],["DTSTAMP","When the file was generated, in UTC"],["DTSTART / DTEND","Start and end, YYYYMMDDTHHMMSS"],["SUMMARY","Title, punctuation escaped"],["LOCATION / DESCRIPTION","Optional, omitted when blank"]]},
  {t:"Fields",c:["Field","Required"],r:[["Event title","Yes"],["Starts and Ends","Yes, end after start is your check"],["Location","No"],["Description","No"]]}],
 faq:[
  ["Why is there a UID?","Every iCalendar event needs a unique identifier so apps can tell events apart. The tool builds one from the current time, which also means each regeneration looks like a brand-new event on import."],
  ["Which time zone does the event use?","None is attached. Start and end are written as floating local times, exactly as you entered them, so each calendar app reads them in its own zone. That is fine locally and risky across zones."],
  ["Can it make a repeating event?","No. The file contains a single event with no recurrence rule, attendees or reminders. For weekly meetings, create the series inside your calendar app, or generate separate files for each occurrence."],
  ["What do I do with the output?","Save it as a file named event.ics and open it; Google, Outlook and Apple calendars import it as an event. If copying by hand, leave off the explanatory note after the final END:VCALENDAR line."],
  ["Why are there backslashes in my text?","Commas, semicolons and backslashes are escaped because they have special meaning in the iCalendar format. The importing app removes the escapes and shows your original wording, so no cleanup is needed."]],
 related:["vcard-gen","date-add","world-clock","meeting-planner"]};

TOOL_DOCS["vcard-gen"]={
 lead:"Build a vCard 3.0 contact file from a name, organisation, job title, phone and email, ready to import on phones and mail apps.",
 steps:["Fill Full name, and any of Organisation, Job title, Phone and Email.", "Run the generator and copy the block from BEGIN:VCARD to END:VCARD.", "Save that block as contact.vcf, or paste it into the QR Code tool."],
 tips:[
  "Worked example: Mira Shah of Notebook Studio, title Founder, phone +91 90000 00000 and mira@example.test returns lines including 'N:Shah;Mira;;;', 'FN:Mira Shah', 'ORG:Notebook Studio' and 'TEL;TYPE=CELL:+91 90000 00000' between BEGIN:VCARD and END:VCARD.",
  "Leave a field blank to omit it entirely. A name-only card still imports cleanly, which suits a minimal share-my-number code for events and shop counters.",
  "Paste the block, without the explanatory note under it, into the QR Code Generator to print a scan-to-save contact code for a desk, stall or badge."],
 traps:[
  "Symptom: Run fails with 'A name is required.' Cause: Full name was blank or only spaces. Fix: enter at least a first name, since every other field is optional but the name is not.",
  "Symptom: 'Mira van der Shah' files under Shah with given names 'Mira van der'. Cause: the last word is always treated as the family name. Fix: check multi-part names after import and correct the contact if your naming order differs.",
  "Symptom: an organisation like 'Studio; North, Wing' appears with backslashes before the semicolon and comma. Cause: those characters are escaped so they do not break vCard fields. Fix: leave the escapes in; importing apps display the plain text.",
  "Symptom: a mistyped email or phone imports without complaint. Cause: fields are copied as typed, with no format validation at all. Fix: proofread the block, and test-import it on your own phone before printing or sending.",
  "Limit: only one phone number is written, labelled as a cell, and there are no fields for address, website, photo or second number. Add those in your contacts app after import if needed."],
 cheat:[
  {t:"Fields written, vCard 3.0",c:["Property", "Source"],r:[["N", "Family name, then given names"], ["FN", "Full name as typed"], ["ORG", "Organisation, if given"], ["TITLE", "Job title, if given"], ["TEL;TYPE=CELL", "Phone, if given"], ["EMAIL", "Email, if given"]]},
  {t:"Using the output",c:["Route", "How"],r:[["File", "Save block as contact.vcf and send it"], ["QR code", "Paste block into QR Code Generator"], ["Note under block", "Instructions only, never include it"], ["Blank fields", "Omitted from the card entirely"]]}],
 faq:[
  ["What is a vCard file?","It is a plain-text contact format, saved with a .vcf extension, that phones and mail apps import directly as a contact. This tool writes version 3.0, the most widely supported variant across devices."],
  ["Is any data sent anywhere?","No. The card is assembled in your browser from the fields you type, and nothing is uploaded. The finished text only goes where you paste or send it, so check before sharing personal numbers."],
  ["Why does the name appear twice?","The FN line is the display name exactly as typed, while the N line splits it into family and given names for sorting. Both are standard, and importing apps use each for its own purpose."],
  ["Can I add an address or website?","Not through this form, which covers name, organisation, title, one phone and one email. Import the card first, then add address, website, photo or extra numbers in your contacts app."],
  ["Will the QR version scan on any phone?","Most modern phone cameras read a vCard QR code and offer to save the contact. Keep the card short, since long text makes a denser code, and test the printed size before a big run."]],
 related:["qr-code", "wifi-qr", "ics-gen", "whatsapp-link"]
};

TOOL_DOCS["og-preview"]={
 lead:"Paste a page's HTML to see which Open Graph and Twitter Card tags it carries, which are missing, and whether title and description lengths are likely to be trimmed in share sheets.",
 steps:["View the page source and copy its head HTML.","Paste it into Input and press Run.","Fix any tag marked missing or flagged with a warning, then paste the updated HTML and rerun."],
 tips:["Worked example: HTML with a title, a meta description, an og:title and a relative og:image of /images/spring.png reports the description through fallback, warns that the image is a relative URL, and gives a verdict of six missing tags.","Run this after generating tags with the Open Graph generator, as an audit of the finished head section. Attribute order does not matter, since content before property is recognised just as well.","Aim for the verdict that every core tag is present, then still open the image itself. The tool checks that an image URL exists, not that the picture loads or suits a large card."],
 traps:["Symptom: a page full of tags reports all eleven rows missing. Cause: only double-quoted attributes are matched, so single-quoted tags are invisible. Fix: paste HTML with double quotes, as most templates and view-source output already use.","Symptom: og:title shows a tick even though the page has no og:title tag. Cause: the plain title element is used as a fallback, and the meta description fills in for og:description. Fix: add real og tags if you want share text to differ.","Symptom: a warning says the og:image is a relative URL and crawlers need an absolute https address. Cause: the value began with a slash instead of a scheme. Fix: write the full https URL of the image in the tag.","Symptom: warnings flag a 100-character title and a 5-character description. Cause: titles over 95 characters and descriptions over 200, or under 50, are called out. Fix: shorten or expand the text, then rerun the audit.","Limit: it reads pasted HTML only and cannot fetch a live URL, follow redirects or see tags added later by scripts. Image dimensions are not measured either, despite the verdict mentioning 1200 by 630."],
 cheat:[
  {t:"Tags checked",c:["Tag","Why it matters"],r:[["og:title","Share headline, falls back to title"],["og:description","Share summary, falls back to meta description"],["og:image","Preview picture, absolute https URL"],["og:url","Canonical page link"],["og:type","Content type"],["twitter:card","Card layout"],["twitter:title / description / image","Twitter-specific overrides"],["title and meta description","Fallbacks and search basics"]]},
  {t:"Length warnings",c:["Field","Warning when"],r:[["Title","Over 95 characters"],["Description","Over 200 characters"],["Description","Under 50 characters"],["og:image","Not an absolute http or https URL"]]}],
 faq:[
  ["How do I generate the missing tags?","Use the Open Graph / Social Meta Tag Generator in this category, paste the tags it builds into your page head, then bring the updated HTML back here to confirm the missing count drops to zero."],
  ["Can it fetch my live page instead?","No. It works only on HTML you paste, because fetching a URL would need a server. Use view-source on the page, copy the head section, and paste that here for the same audit."],
  ["Why is og:title ticked without the tag?","The checker falls back to the ordinary title element for og:title, and to the meta description for og:description. A tick can therefore mean a fallback was found, so read the value shown to see which text shares will use."],
  ["Does Twitter fall back to the og tags here?","Not in this audit. The twitter:title, twitter:description and twitter:image rows are checked separately, so they report missing even when matching og tags exist. Some platforms do fall back in practice, but the tool does not assume it."],
  ["Does it verify my preview image?","Only that an og:image value exists and looks like an absolute URL. It does not load the picture, measure its dimensions or check the file type, so open the image address yourself before relying on it."]],
 related:["og-tags","social-size-check","social-sizer","utm"]};

TOOL_DOCS["gpa-calc"]={
 lead:"Calculate a credit-weighted GPA on the US 4.0 scale from lines of course, credits and grade, using letters or percentages.",
 steps:["Enter one line per course as: Course, credits, grade.","Use a letter such as B+ or a percentage such as 95.","Press Run."],
 tips:[
  "Worked example: Data Structures 4 A, Calculus II 4 B+, English Composition 3 A- and Physics Lab 1 at 95 give quality points 16.00, 13.20, 11.10 and 4.00, total credits 12, and 'GPA: 3.692 (about 3.69 / 4.0)'.",
  "Enter every course from the term, including failed ones at F, or the average will flatter you; an F adds credits with zero points.",
  "Mix letters and percentages freely in one list, since each line is converted on its own before the weighted average is taken."],
 traps:[
  "Symptom: Run fails with 'Each line needs: course, credits, grade' and names the bad line. Cause: a line is missing a part, like 'History, 3'. Fix: give every line all three comma-separated parts.",
  "Symptom: Run fails with 'Credits must be a positive number: History, 0, A'. Cause: credits were zero, negative or text. Fix: enter the real credit value, which may be fractional for labs.",
  "Symptom: Run fails with 'Grade not recognised' for a grade like E. Cause: only A to F with plus or minus, or a percentage, are accepted. Fix: translate other grading schemes into letters or percentages first.",
  "Symptom: 64 percent earns 0.0 points while 65 percent earns 1.0. Cause: the printed conversion cuts off below 65. Fix: check your institution's table, since its pass mark and points may differ from this one.",
  "Limit: one term at a time on the US 4.0 scale, with A+ capped at 4.0. For a cumulative GPA, combine all terms' quality points and credits, or weight term GPAs by their credits."],
 cheat:[{t:"Letter scale used",c:["Grade","Points"],r:[["A+ / A","4.0"],["A-","3.7"],["B+","3.3"],["B","3.0"],["B-","2.7"],["C+","2.3"],["C","2.0"],["C-","1.7"],["D+","1.3"],["D","1.0"],["D-","0.7"],["F","0.0"]]},
  {t:"Percentage conversion used",c:["Percent","Points"],r:[["93 and above","4.0"],["90 to 92","3.7"],["87 to 89","3.3"],["83 to 86","3.0"],["80 to 82","2.7"],["77 to 79","2.3"],["73 to 76","2.0"],["70 to 72","1.7"],["67 to 69","1.3"],["65 to 66","1.0"],["below 65","0.0"]]}],
 faq:[
  ["How is the GPA computed?","Each course contributes credits multiplied by grade points, called quality points. The GPA is total quality points divided by total credits, so a four-credit A moves the result far more than a one-credit lab grade."],
  ["Why is my A+ only worth 4.0?","This scale caps the top at 4.0, so A+ and A earn the same points. Some schools award 4.3 for an A+, which would raise the average slightly; check your handbook before quoting the figure anywhere official."],
  ["Can course names contain commas?","No, because commas separate the three fields, and a comma inside a name shifts credits and grade into the wrong slots. Use a tab or a pipe as the separator for such lines, which the parser also accepts."],
  ["How do I get a cumulative GPA?","Run all terms' courses together in one list if you have them, since the weighting then happens naturally. Otherwise multiply each term GPA by its credits, add those products, and divide by the total credits across terms."],
  ["Does a repeated course count twice?","In this tool, yes: identical lines are counted separately, like any other course. Institutions often replace the earlier grade instead, so drop the superseded attempt from your list if that is your school's policy."]],
 related:["final-grade","weighted-avg","percentile","ielts-clb"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["matrix-calc"]={
 lead:"Add, subtract or multiply two matrices, or transpose, find the determinant or invert one matrix, with rows typed as plain numbers.",
 steps:["Write matrix A with one row per line and values separated by spaces, commas or semicolons.", "For two-matrix operations, add a line containing only --- and write matrix B below it.", "Choose the Operation, run it, and read the resulting matrix or determinant."],
 tips:[
  "Worked example: A as rows '1; 2; 3' and '4; 5; 6' multiplied by B as rows '7; 8', '9; 10' and '11; 12' returns 'A x B (2x2):' with rows '58  64' and '139  154'.",
  "Pick Transpose, Determinant or Inverse when you have a single matrix; those operations ignore anything after a --- line, so B can be left out entirely.",
  "Spaces, commas and semicolons all separate values, so paste rows from a spreadsheet or notes as they are, keeping one matrix row per line."],
 traps:[
  "Symptom: Run fails with 'This operation needs matrix B' and asks for a --- line. Cause: multiply, add or subtract was chosen with only matrix A present. Fix: add the --- separator line, then the rows of B.",
  "Symptom: Run fails with 'Cannot multiply: A's columns (3) must equal B's rows (1).' Cause: the inner dimensions do not match. Fix: count columns in A and rows in B, and transpose one matrix if that was the intent.",
  "Symptom: Run fails with 'This matrix is singular (det = 0)' and no inverse. Cause: the rows are linearly dependent, so no inverse exists. Fix: check for a duplicated or scaled row, and use the determinant to confirm zero.",
  "Symptom: typing 1/2 is read as 1, so a determinant comes out wrong. Cause: values are read as leading decimal numbers and the slash part is dropped. Fix: enter fractions as decimals, such as 0.5, before running.",
  "Symptom: Run fails with 'Not a number: two' or a rows-must-match-length error. Cause: a word slipped in, or one row has fewer values than the others. Fix: use digits only and count values on every row.",
  "Limit: results print rounded to four decimal places with tiny values shown as 0, and there are no eigenvalues, rank or equation solving. For large or ill-conditioned matrices, use a dedicated numerical tool."],
 cheat:[
  {t:"Operations and requirements",c:["Operation", "Requirement"],r:[["A x B multiply", "Columns of A equal rows of B"], ["A + B, A - B", "Both matrices the same size"], ["Transpose of A", "Any size"], ["Determinant of A", "Square matrix"], ["Inverse of A", "Square and non-singular"]]},
  {t:"Input format",c:["Item", "Rule"],r:[["Rows", "One per line"], ["Values", "Separated by space, comma or semicolon"], ["Separator", "A line with only ---"], ["Decimals", "Use 0.5, not 1/2"], ["Output", "Rounded to 4 decimal places"]]}],
 faq:[
  ["How do I enter two matrices?","Write matrix A with one row per line, then a line containing only three hyphens, then matrix B the same way. Values within a row can be separated by spaces, commas or semicolons."],
  ["Why does multiplication order matter?","Matrix multiplication is not commutative, so A times B usually differs from B times A, and one order may not even be defined. Check that columns of the first equal rows of the second."],
  ["What does a zero determinant mean?","The matrix is singular: its rows or columns are linearly dependent, it flattens space onto a lower dimension, and it has no inverse. The inverse operation reports this instead of printing nonsense."],
  ["How are matrix results rounded?","Entries are rounded to four decimal places, trailing zeros are trimmed, and values smaller than 0.0000000001 print as 0. That is plenty for checking homework, but keep more digits for chained calculations."],
  ["Can it solve linear equations?","Not directly. You can invert the coefficient matrix and multiply by the constants vector yourself using two runs, which works for small systems. Singular systems will stop at the inverse step, as they should."]],
 related:["scientific-calc", "quadratic", "fractions", "gcd-lcm"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["ohms-law"]={
 lead:"Enter any two of voltage, current, resistance and power, labelled V, I, R and P, and get all four values from V = I x R and P = V x I.",
 steps:["Type two known values like V=12, I=2 or R=100, P=25, separated by commas.","Press Run.","Read voltage, current, resistance and power, then compare power with component ratings."],
 tips:[
  "Worked example: V=12, I=2 returns 'Voltage V = 12 volts', 'Current I = 2 amps', 'Resistance R = 6' ohms and 'Power P = 24 watts', the classic small power-supply check.",
  "Worked check from the other direction: R=100, P=25 gives 50 volts and 0.5 amps, handy when a resistor value and its heat dissipation are what you know.",
  "Always compare the watts figure with the rating of the resistor, fuse or wire. Power is the number that decides what gets hot, and a part run at its limit ages fast."],
 traps:[
  "Symptom: Run fails with 'Give any two of V, I, R, P'. Cause: fewer than two values were recognised, often because of unit suffixes like V=12 volts or a minus sign like V=-12. Fix: enter plain positive numbers with bare letters, such as V=12, I=2.",
  "Symptom: V=12, I=2, R=999 reports resistance 999 alongside 24 watts, an inconsistent set. Cause: extra values are kept as typed and only missing ones are calculated, with no consistency check. Fix: enter exactly two values you trust.",
  "Symptom: entering V twice, as in V=12, V=24, I=2, uses 24 volts. Cause: the later entry overwrites the earlier one. Fix: scan your input for repeated letters before trusting the result.",
  "Symptom: V=12, I=0 shows a dash for resistance, and R=0, P=25 shows a dash for current. Cause: those combinations divide by zero, so no finite answer exists. Fix: treat a dash as impossible input, not as a real component value.",
  "Limit: plain DC-style relationships only, rounded to three decimals, with no reactance, power factor, wire resistance or temperature effects. AC circuits with motors or capacitors need more than this calculator."],
 cheat:[{t:"Formulas",c:["Find","From"],r:[["V","I x R, P / I, sqrt(P x R)"],["I","V / R, P / V, sqrt(P / R)"],["R","V / I, V squared / P, P / I squared"],["P","V x I, I squared x R, V squared / R"]]},
  {t:"Letters and units",c:["Letter","Quantity","Unit"],r:[["V","Voltage","volts"],["I","Current","amps"],["R","Resistance","ohms"],["P","Power","watts"]]}],
 faq:[
  ["Which two values should I enter?","Any two you know reliably: supply voltage and load current, resistance and power rating, or voltage and resistance are all common. The remaining pair is derived, so the answer is only as trustworthy as your two inputs."],
  ["Why does power matter so much?","Power in watts is the rate at which electrical energy becomes heat or work. A resistor dissipating 24 watts needs a rating comfortably above that, and undersized parts overheat, drift in value or fail outright."],
  ["Can I type units or negative values?","No. Entries must look like V=12 with a plain number; suffixes, minus signs and words are not recognised and can trigger the give-any-two error. Direction and polarity are outside what this simple calculator models."],
  ["What does the dash in the output mean?","It marks a value that cannot be computed, usually because the inputs force a division by zero, such as voltage with zero current implying infinite resistance. Re-check the inputs rather than quoting the dash as a result."],
  ["Does this work for AC mains circuits?","For purely resistive loads, such as heaters, the same relationships hold with RMS voltage and current. Motors and other reactive loads also involve power factor, so use Amps to kW Calculator for those conversions instead."]],
 related:["amps-kw","voltage-drop","resistor-code","awg-converter"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["resistor-code"]={
 lead:"Decode a through-hole resistor's resistance and tolerance by typing its 4 or 5 colour bands in order, starting opposite the tolerance band.",
 steps:["Read the bands with the gold or silver tolerance band on the right.","Type the colours in order, such as red violet brown gold.","Press Run and read the resistance, digits, multiplier and tolerance."],
 tips:[
  "Worked example: red violet brown gold returns 'Resistance: 270' ohms at plus-or-minus 5 percent, with 'Digits: 27' and multiplier x10^1, because red is 2, violet is 7 and brown multiplies by ten.",
  "Five-band example: yellow violet black brown gold gives 4.7 kilo-ohms, since three digit bands 470 are multiplied by ten. Precision resistors use that extra digit band.",
  "Commas and capitals are fine, and purple and gray are accepted spellings. Under poor light, compare a doubtful band against known resistors before deciding between red, orange and brown."],
 traps:[
  "Symptom: Run fails with 'Give 4 or 5 band colours in order'. Cause: three bands, six bands or a stray word changed the count. Fix: type exactly the bands you can see; a sixth temperature-coefficient band is not supported here.",
  "Symptom: 'Band 1 (gold) is not a digit colour' appears. Cause: gold and silver can be multiplier or tolerance bands but never digits, so the resistor is probably being read backwards. Fix: turn it around so gold or silver sits on the right.",
  "Symptom: 'Unknown colour: pink' appears. Cause: pink is not a standard band colour name the tool knows. Fix: re-check the band under better light; faded red and violet are common misreads.",
  "Symptom: red violet brown black reports plus-or-minus 20 percent. Cause: black is not a tolerance colour, so the tool falls back to the no-band 20 percent value instead of erroring. Fix: suspect a misread final band and verify before relying on it.",
  "Limit: it decodes the printed code only, with no minimum and maximum resistance range, no SMD numeric codes and no measurement. A burnt or drifted resistor can measure far from its bands, so confirm critical parts with a meter."],
 cheat:[{t:"Digit colours",c:["Colour","Digit"],r:[["black","0"],["brown","1"],["red","2"],["orange","3"],["yellow","4"],["green","5"],["blue","6"],["violet or purple","7"],["grey or gray","8"],["white","9"]]},
  {t:"Multiplier and tolerance",c:["Band colour","As multiplier","As tolerance"],r:[["silver","x0.01","plus-or-minus 10%"],["gold","x0.1","plus-or-minus 5%"],["black","x1","falls back to 20%"],["brown","x10","plus-or-minus 1%"],["red","x100","plus-or-minus 2%"],["green","x100000","plus-or-minus 0.5%"]]}],
 faq:[
  ["How do I know which end to start from?","The tolerance band, usually gold or silver, sits apart at one end; start from the opposite end. If your first band is gold or silver, you are reading backwards and the tool will complain that it is not a digit."],
  ["What is the difference between 4 and 5 bands?","Four-band resistors carry two digit bands, a multiplier and a tolerance. Five-band types carry three digit bands before the multiplier, giving values like 4.70 kilo-ohms and usually a tighter tolerance for precision work."],
  ["What does the tolerance percentage mean?","It is how far the actual resistance may sit from the printed value. A 270 ohm, 5 percent part may measure anywhere from about 256 to 284 ohms and still be within its specification."],
  ["Why did my value come out in kilo or mega ohms?","Large results are scaled for readability: thousands show as kilo-ohms and millions as mega-ohms, with the full ohm figure in brackets beside it. Very large multipliers can produce unwieldy mega-ohm numbers rather than giga-ohms."],
  ["Can it read surface-mount resistors?","No. Surface-mount parts usually carry printed numeric codes such as 472, not colour bands, and this tool accepts colour names only. Larger through-hole resistors may also print the value directly on the body."]],
 related:["ohms-law","awg-converter","voltage-drop","amps-kw"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["team-generator"]={
 lead:"Shuffle a list of names into a chosen number of teams, dealt round-robin after the shuffle so team sizes differ by at most one person.",
 steps:["Enter one name per line; blank lines are ignored.","Set Teams; 2 is the default.","Press Run, copy the result, and press Run again only if you want a fresh shuffle."],
 tips:[
  "Worked example: ten names from Asha to Jaya with Teams 3 produced team sizes 4, 3 and 3 on one executed run, with Team 1 holding Jaya, Gita, Farhan and Deepak. Your membership will differ each shuffle.",
  "Copy or screenshot the result before reshuffling, because every press of Run replaces the teams completely and there is no history to go back to.",
  "For fair classroom or game teams, enter everyone once and let the deal balance sizes. If skill balance matters, seed strong players into separate lines and check the outcome before announcing."],
 traps:[
  "Symptom: Run fails with 'You need at least as many names as teams (1 names, 3 teams)'. Cause: names typed on one comma-separated line count as a single entry. Fix: put one name per line, with no commas between them.",
  "Symptom: Teams 25 happily makes 25 teams, and Teams 1 makes one team of everybody. Cause: the labelled 2 to 20 range is not enforced in the code. Fix: sanity-check the team count yourself before running.",
  "Symptom: Teams 0, blank or letters quietly produce 2 teams. Cause: an unreadable count falls back to the default 2. Fix: type a positive whole number and confirm the output headings match it.",
  "Symptom: the same person appears on two teams. Cause: duplicate lines are treated as separate entries and both get dealt. Fix: remove repeated names from the list before shuffling, unless one person genuinely fills two slots.",
  "Limit: the shuffle uses ordinary Math.random with no seed, audit trail or skill, gender or friendship balancing. Fine for classrooms and games, but not evidence for a contested draw or anything security related."],
 cheat:[{t:"Team sizes from the deal",c:["Names","Teams","Sizes"],r:[["10","2","5, 5"],["10","3","4, 3, 3"],["11","4","3, 3, 3, 2"],["7","7","1 each"]]},
  {t:"Input rules",c:["Rule","Detail"],r:[["One name per line","Commas do not separate names"],["Blank lines","Removed before dealing"],["Duplicate lines","Kept as separate entries"],["Extra person","Goes to the earliest teams"]]}],
 faq:[
  ["Why deal round-robin after shuffling?","Dealing one shuffled name at a time to each team in turn guarantees sizes differ by at most one, however the shuffle falls. Splitting the shuffled list into blocks could leave the last team short by several people."],
  ["Is the shuffle fair?","Every ordering is roughly equally likely, which is fair for classroom groups, games and chores. It uses Math.random rather than a cryptographic source and keeps no record, so it cannot prove fairness afterwards."],
  ["Can I keep certain people apart or together?","Not directly; there are no pairing rules. A practical workaround is to merge must-stay-together names into one line, such as Asha plus Bala, then split that entry manually once teams are announced."],
  ["What if names do not divide evenly?","The earliest teams receive one extra person, so 10 names in 3 teams gives 4, 3 and 3. Nobody is left unassigned, and the size of each team is printed in its heading."],
  ["Can I reshuffle until I like the result?","You can press Run again, but repeated reshuffling until a favourite grouping appears quietly biases the draw. Decide beforehand whether the first result stands, especially when other people are watching."]],
 related:["random-picker","random-num","dice","coin-flip"]
};

TOOL_DOCS["whatsapp-link"]={
 lead:"Build a wa.me click-to-chat link with a phone number and a pre-filled message.",
 steps:["Enter the phone number with country code in the Phone field.","Type the pre-filled message in Input, or leave it empty.","Press Run and copy the link."],
 tips:[
  "Worked example: phone +91 98765 43210 with the message 'Hi Mira, is the blue notebook in stock?' gives https://wa.me/919876543210?text=Hi%20Mira%2C%20is%20the%20blue%20notebook%20in%20stock%3F followed by a note that the visitor still presses send.",
  "Put the link behind a button, in a bio, or inside a QR code made with the QR Code Generator, so one tap opens the chat.",
  "Write the pre-filled message as the visitor would say it, naming the product or page, so enquiries arrive with context already attached."],
 traps:[
  "Symptom: Run fails with 'Enter the phone number with country code in the field above'. Cause: fewer than 8 digits remained after stripping symbols. Fix: enter the full international number, country code first, such as 91 followed by the mobile number.",
  "Symptom: the link opens a chat with the wrong person or nobody. Cause: a leading zero was kept, giving wa.me/09876543210, because only non-digits are removed. Fix: drop the trunk zero and start with the country code instead.",
  "Symptom: the message looks garbled in the link, full of %20 and %3F. Cause: that is normal URL encoding of spaces and punctuation. Fix: leave it encoded; WhatsApp decodes it back into readable text in the chat box.",
  "Symptom: visitors tap the link but no message is ever sent. Cause: the link only pre-fills the box; the visitor must still press send. Fix: keep the suggested message short and easy to send unchanged.",
  "Limit: this is a plain wa.me link with no account, API key or tracking. It cannot send messages for you, confirm delivery, or tell you how many people tapped it."],
 cheat:[{t:"Link format",c:["Part","Example"],r:[["Base","https://wa.me/919876543210"],["With message","?text=Hello%20there"],["Line break in message","%0A"]]},
  {t:"Phone field rules",c:["You type","Link uses"],r:[["+91 98765 43210","919876543210"],["09876543210","09876543210 (wrong, drop the 0)"],["12345","Error, under 8 digits"]]}],
 faq:[
  ["Do I need an API key or business account?","No. wa.me is WhatsApp's own public link format, so the finished link works with an ordinary number and costs nothing. Business platform features like catalogues or automated replies are separate services that this simple link does not provide."],
  ["What happens when someone taps the link?","WhatsApp opens, in the app or the web version, on a chat with your number and your message already typed. Nothing is sent until the visitor presses send, and they can edit the text first if they want."],
  ["Can the message span several lines?","Yes. Line breaks typed in the input box are encoded as %0A in the link and reappear as separate lines in the chat. Keep it to a few short lines so the pre-filled text does not overwhelm the visitor."],
  ["Should I include the plus sign or spaces?","You may type them for readability, because everything except digits is stripped before the link is built. What matters is the digit sequence itself: country code first, no leading zero, and the full mobile number after it."],
  ["Where should I place the finished link?","Anywhere a tap is natural: a website contact button, an Instagram or LinkedIn bio, an email signature, or printed material via a QR code. Test it on your own phone first to confirm it opens the right chat."]],
 related:["whatsapp-fmt","whatsapp-mockup","qr-code","utm"]
};

/* ---------- Scanner, electrical, science and planning ---------- */
TOOL_DOCS["barcode-scanner"]={
 lead:"Scan a QR code or retail barcode with the camera or from an image file, decoded by the browser's built-in BarcodeDetector so the image stays on your device.",
 steps:["Press Start camera and allow access, or choose Scan an image.","Point the camera at the code, or pick an image file that contains it.","Read the decoded format and value, then copy them from the output box."],
 tips:[
  "Worked example: in an executed widget test, an image whose detector result was a QR code and an EAN-13 showed 'Found 2 code(s)' and filled the output box with 'qr_code: https://shop.example.test/spring' and 'ean_13: 9780201379624', one code per line.",
  "Good light, a flat code and a steady hand scan fastest. For image files, crop close to the code so it fills the frame, and avoid screenshots shrunk until the bars blur together.",
  "The camera checks for a code about twice a second and stops by itself after the first successful read, so hold still for a moment rather than waving the phone around."],
 traps:[
  "Symptom: the page says 'This browser has no built-in barcode detector' and both buttons are disabled. Cause: BarcodeDetector ships in Chrome, Edge and Android Chrome, not every browser. Fix: open the tool in one of those browsers; no setting here can add the detector.",
  "Symptom: 'Camera permission was denied' appears. Cause: the browser prompt was refused, or the page is not in a secure context. Fix: allow camera access for the site, or use Scan an image, which needs no camera permission.",
  "Symptom: 'No barcode or QR code was found in that image' appears. Cause: the code was too small, blurred, cropped off or in a format this browser does not detect. Fix: retry with a sharper, closer image in good contrast.",
  "Symptom: scanning a second code replaces the first result instead of adding to it. Cause: each successful read overwrites the output box. Fix: copy each result away before scanning the next item when building a list.",
  "Limit: it decodes text and numbers only, with no product lookup, price check, link opening or scan history. Which formats work depends on the browser detector, and only the first chosen image file is scanned."],
 cheat:[{t:"Common formats",c:["Format label","Typical use"],r:[["qr_code","URLs, Wi-Fi, contacts"],["ean_13","Retail products"],["upc_a","Retail products, North America"],["code_128","Shipping and logistics labels"]]},
  {t:"Camera or image",c:["Route","Best for"],r:[["Start camera","Codes in front of you, stops after a read"],["Scan an image","Screenshots and saved photos, first file only"],["Unsupported browser","Both disabled, use Chrome or Edge"]]}],
 faq:[
  ["Does my image get uploaded anywhere?","No. Decoding happens in the browser through its own BarcodeDetector, and the camera feed or image file is processed on the device. Only the decoded text is shown, ready for you to copy wherever you choose."],
  ["Why does nothing happen in my browser?","Most likely the browser lacks BarcodeDetector, in which case the tool says so and disables both buttons rather than pretending. Camera problems are separate: check the permission prompt and that the page was opened over a secure connection."],
  ["What does the format label mean?","It is the symbology the browser detected, such as qr_code, ean_13 or code_128, printed before the decoded value. The exact labels and supported formats come from your browser, so they can vary between devices."],
  ["Can it scan several codes at once?","If one camera frame or image contains several readable codes, they are listed together, one per line in the output box. Separate scans overwrite earlier results, so copy each batch before scanning again."],
  ["Will it tell me what product this is?","No. A retail barcode decodes to its number only, and the tool performs no database lookup, price comparison or web search. Paste the number into a search engine or inventory system if you need product details."]],
 related:["qr-code","wifi-qr","isbn-check","vcard-gen"]
};

TOOL_DOCS["final-grade"]={
 lead:"Work out what you must average on the remaining coursework to reach a target grade, whether that target is already secured or out of reach, and the outcome for every final score in steps of ten.",
 steps:["Enter Current grade (%), your average over work already decided.","Enter Course weight already decided (%) and Target grade (%).","Press Run and read the needed average plus the outcome table."],
 tips:[
  "Worked example: current 88 percent, decided weight 70 percent and target 90 percent returns 'You need to average 94.7% on the remaining 30% of the course', with a perfect remaining score finishing at 91.6 percent.",
  "Read the outcome table before panicking: in that example, scoring 90 percent on the rest finishes at 88.6 percent, so the gap between a good result and the target is visible at a glance.",
  "If the final exam and other remaining work carry different weights, run the calculator once per piece, treating each piece as the remaining weight in turn."],
 traps:[
  "Symptom: Run fails with 'Enter a current grade and target between 0 and 100, and a decided weight between 1 and 99'. Cause: decided weight was 0 or 100, a grade sat outside 0 to 100, or a box was blank. Fix: use the weight already marked, not the weight remaining.",
  "Symptom: decided weight 99.5 is accepted despite that message mentioning 99. Cause: the check allows anything strictly between 0 and 100, and tiny remaining weights produce extreme needed scores. Fix: double-check the weight when the needed figure looks absurd, like 488.0 percent.",
  "Symptom: 'Target already secured' appears even though work remains. Cause: your banked marks already pass the target, so even zero on the rest keeps you above it. Fix: still check course rules, since some require attempting or passing the final itself.",
  "Symptom: 'Not reachable' shows a needed score above 100 percent. Cause: the remaining weight is too small to pull the average up to target. Fix: aim for the perfect-score finish the tool reports, or renegotiate the target.",
  "Limit: one weighted average with no dropped lowest score, curving, extra credit above 100 or letter-grade boundaries. Results round to one decimal, so aim a little above the needed figure rather than exactly at it."],
 cheat:[{t:"Formula",c:["Item","Formula"],r:[["Needed score","(target - current x decided) / remaining"],["Final grade","current x decided + score x remaining"],["Remaining weight","100 - decided weight"]]},
  {t:"Example outcomes, current 88 and decided 70",c:["Remaining score","You finish at"],r:[["0%","61.6%"],["50%","76.6%"],["90%","88.6%"],["100%","91.6%"]]}],
 faq:[
  ["What exactly is the current grade?","It is your weighted average over the coursework already decided, not your average over the whole course. Pair it with the percentage of total course weight that work represents, and the calculator handles the rest."],
  ["How do I find the decided weight?","Add the syllabus weights of everything already marked: if a midterm worth 30 percent and assignments worth 40 percent are done, decided weight is 70 and the remaining 30 is what you can still influence."],
  ["Why is the needed score higher than my target?","Because the remaining work must pull your current average up, not merely match the target. Sitting at 88 with a 90 target means the rest must average above 90 to compensate for marks already banked."],
  ["What if the target is already secured?","The tool says so and shows the finish line even with zero on the remaining work. Check whether your course still requires a minimum final score or attendance, since those rules sit outside grade arithmetic."],
  ["Can it handle several remaining pieces?","Only as one combined average. If a final worth 20 percent and a project worth 10 percent remain, the answer is the average needed across both; run it separately per piece to plan each one."]],
 related:["gpa-calc","weighted-avg","percentile","ratio-calc"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["voltage-drop"]={
 lead:"Estimate voltage lost along a cable run from supply voltage, load current, one-way length, cable size and conductor material, checked against common 3 and 5 percent design limits.",
 steps:["Enter Supply voltage, Load current and One-way run length in metres.","Choose Cable size, Conductor and System: single-phase or DC, or three-phase.","Press Run and read the drop, the load voltage and the one-size-up comparison."],
 tips:[
  "Worked example: the defaults 230 V, 16 A, 30 m one-way, 2.5 mm2 copper single-phase return 'Voltage drop: 6.72 V (2.92% of 230 V)', the load seeing about 223.3 V, within the 3 percent limit, and 4 mm2 dropping only 4.20 V.",
  "Switch Conductor to Aluminium to see the same run drop 10.83 V, or 4.71 percent, over the lighting limit. Material choice matters as much as a cable size step.",
  "Use the one-size-up line to price the fix before buying cable: if the next size brings the drop under your limit, that is usually cheaper than shortening the run."],
 traps:[
  "Symptom: Run fails with 'Voltage, current and length must all be positive numbers'. Cause: one of the three boxes held zero, a negative value or nothing. Fix: enter real positive figures; a zero-length run needs no calculation.",
  "Symptom: the drop looks double what you expected. Cause: length is one-way, and single-phase or DC correctly doubles it for the return conductor. Fix: enter the route length once, not the round trip, or you will double-count.",
  "Symptom: at 50 mm2 there is no one-size-up line. Cause: 50 is the largest size in the list, so no next size exists here. Fix: use manufacturer tables for larger feeders, which this tool does not cover.",
  "Symptom: a low-voltage run fails the percentage test despite a small volt drop, such as 0.44 V on 12 V reading 3.65 percent. Cause: the limit is a share of supply voltage. Fix: judge DC and battery runs by percentage, not raw volts.",
  "Limit: a resistive estimate using fixed resistivity, 0.0175 for copper and 0.0282 for aluminium, ignoring reactance, temperature swings and unbalanced three-phase loads. The 3 and 5 percent figures are common design guidance, not your local electrical code."],
 cheat:[{t:"Formula",c:["System","Voltage drop"],r:[["Single-phase or DC","2 x L x I x rho / A"],["Three-phase balanced","sqrt(3) x L x I x rho / A"]]},
  {t:"Inputs and constants",c:["Item","Value"],r:[["Cable sizes","1.5 to 50 mm2 in nine steps"],["Copper rho","0.0175 ohm mm2 per m"],["Aluminium rho","0.0282 ohm mm2 per m"],["Length","One-way metres, doubled where needed"]]}],
 faq:[
  ["Why does length get doubled?","Current travels out along one conductor and back along another, so single-phase and DC circuits drop voltage on both legs. Three-phase balanced circuits use a sqrt(3) factor instead, which the System selector applies for you."],
  ["Which limit, 3 or 5 percent, applies to me?","Common IEC guidance uses 3 percent for lighting circuits and 5 percent for other uses, and the tool reports against both. Your local code and the equipment tolerance decide the real requirement, so treat these as design targets."],
  ["Does a passing drop mean the cable is safe?","No. This checks voltage loss only, not current-carrying capacity, insulation temperature, fault protection or installation method. A cable can pass the drop test and still be undersized for its breaker or bundling conditions."],
  ["Why is aluminium drop higher than copper?","Aluminium has higher resistivity, 0.0282 against 0.0175 ohm mm2 per m here, so the same size drops about 60 percent more voltage. Aluminium runs usually step up a size or two to match copper performance."],
  ["How accurate is the estimate?","Good for planning ordinary runs, since it uses working-temperature resistivity. Long runs and large cables also have reactance, which this ignores, so big three-phase feeders should be checked against the cable maker's tables."]],
 related:["awg-converter","amps-kw","ohms-law","resistor-code"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["awg-converter"]={
 lead:"Convert American Wire Gauge sizes to diameter in millimetres and inches, cross-section in mm2, DC resistance per kilometre for copper and aluminium, and the nearest metric cable size.",
 steps:["Enter one AWG size per line, or comma-separated, such as 12, 0, 00 or 4/0.","Press Run.","Read diameter, area, both resistances and the nearest metric size for each line."],
 tips:[
  "Worked example: 12 returns 'AWG 12: diameter 2.05 mm (0.0808 in)', area 3.31 mm2, copper 5.21 ohms per km, aluminium 8.54 ohms per km and nearest metric size 4 mm2.",
  "Convert several sizes at once when comparing a wiring schedule: entering 12, 10 and 4/0 together prints one line each, ready to paste into notes.",
  "Sizes 1/0, 2/0, 3/0 and 4/0 may also be written 0, 00, 000 and 0000, and -3 means 4/0. Note that 1/0 is labelled AWG 0 in the output."],
 traps:[
  "Symptom: a line reads 'ABC: not an AWG size I recognise' while other lines still convert. Cause: bad entries are reported per line instead of failing the run, and text like 12 AWG is not accepted. Fix: enter bare sizes, one per line or comma.",
  "Symptom: 41 and 5/0 report 'outside the AWG range (4/0 to 40)'. Cause: the accepted span stops at 4/0 at the thick end and 40 at the thin end. Fix: check for typos, since 5/0 is not a standard size here.",
  "Symptom: 00000 converts as AWG 0 instead of erroring. Cause: a run of zeros falls through to plain number parsing, which reads it as zero. Fix: write aught sizes with at most four zeros, as in 0000 for 4/0.",
  "Symptom: nearest metric size for 4/0 is 95 mm2, smaller than its 107.22 mm2 area. Cause: nearest means closest by area, not the next size up. Fix: when substituting cable, choose a metric size at or above the AWG area yourself.",
  "Limit: resistance is solid-conductor DC at 20 degrees C, so stranding, working temperature and AC skin effect raise the real figure. Ampacity is deliberately not shown, because it depends on insulation, bundling and your electrical code."],
 cheat:[{t:"Formula used",c:["Item","Formula or value"],r:[["Diameter (in)","0.005 x 92^((36 - n) / 39)"],["Diameter (mm)","inches x 25.4"],["Copper resistivity","0.01724 ohm mm2 per m"],["Aluminium resistivity","0.02826 ohm mm2 per m"]]},
  {t:"Common sizes",c:["AWG","Area mm2","Nearest metric"],r:[["14","2.08","2.5 mm2"],["12","3.31","4 mm2"],["10","5.26","6 mm2"],["4/0","107.22","95 mm2, smaller: size up"]]}],
 faq:[
  ["Why is a bigger AWG number a thinner wire?","The gauge originally counted how many drawing dies the wire passed through, so more steps meant thinner wire. Each step changes diameter by a fixed ratio, and three gauge numbers roughly halve or double the cross-section area."],
  ["What do 1/0 to 4/0 mean?","They continue the scale past zero for thick conductors, read as one-aught to four-aught, with 4/0 the thickest here. The same sizes can be written 0, 00, 000 and 0000, counting the zeros."],
  ["Can I swap AWG cable for the nearest metric size?","Only with care. Nearest is closest by area and can be smaller, as 4/0 at 107.22 mm2 maps to 95 mm2. For a safe substitution pick a metric size at or above the area, then check ampacity in code tables."],
  ["Why is there no ampacity or current rating?","Because safe current depends on insulation type, ambient temperature, bundling and installation method, not gauge alone. Printing one number would invite misuse, so read ampacity from the code table for your installation."],
  ["How exact are the resistance figures?","They are plain DC values for solid conductor at 20 degrees C, rounded to two decimals. Stranded, hot or AC-carrying cable resists more, so treat the figure as a baseline for voltage-drop estimates."]],
 related:["voltage-drop","amps-kw","ohms-law","resistor-code"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["amps-kw"]={
 lead:"Convert between current in amps and power in kilowatts for DC, single-phase AC and three-phase AC circuits, using voltage and power factor.",
 steps:["Choose I know: Power (kW) to find amps, or Current (amps) to find kW.","Enter the Value, the Voltage, and pick the System.","Set Power factor for AC, then press Run."],
 tips:[
  "Worked example: the defaults, 10 kW at 400 V three-phase with power factor 0.85, return 'Power: 10.000 kW' and 'Current: 16.98 A', the per-line current of a balanced load.",
  "Reverse example: 16 amps at 230 V single-phase with power factor 0.9 gives 3.312 kW, useful for checking what a known breaker load actually consumes.",
  "For three-phase, enter the line-to-line voltage, such as 400 V, not the 230 V phase voltage. Mixing those up understates or overstates current by a factor of about 1.73."],
 traps:[
  "Symptom: Run fails with 'Enter a positive value and voltage'. Cause: the Value or Voltage box held zero, a negative number or nothing. Fix: enter the known kW or amps and the supply voltage as positive figures.",
  "Symptom: 'Power factor must be between 0.1 and 1 for AC' appears. Cause: power factor was above 1 or zero on an AC system. Fix: use the equipment rating, typically 0.8 to 0.95, or 1 for resistive heating.",
  "Symptom: power factor 0.05 is accepted and 10 kW suddenly needs 288.68 A. Cause: despite the message wording, any positive factor up to 1 passes. Fix: treat tiny power factors as typos, since real loads rarely sit below 0.5.",
  "Symptom: changing Power factor on DC changes nothing. Cause: DC has no power factor, so the field is ignored even at zero. Fix: switch System to an AC option if your circuit is actually alternating current.",
  "Limit: balanced, steady-state conversion only, with no efficiency, harmonics or motor starting surge. Size breakers and cables from the equipment rated current and local code, not from this conversion alone."],
 cheat:[{t:"Formulas (kW)",c:["System","Formula"],r:[["DC","V x A / 1000"],["Single-phase AC","V x A x pf / 1000"],["Three-phase AC","sqrt(3) x V x A x pf / 1000"]]},
  {t:"Settings guide",c:["Setting","Choose"],r:[["I know","The quantity you already have"],["Voltage","Line-to-line for three-phase"],["Power factor","Nameplate value, 0.85 default, AC only"]]}],
 faq:[
  ["What power factor should I use if unknown?","The tool defaults to 0.85, a reasonable middle value for mixed motor loads. Replace it with the equipment nameplate figure when you have one, use 1 for heaters and incandescent loads, and expect lower values for lightly loaded motors."],
  ["Why does three-phase use sqrt(3)?","Because the entered voltage is line-to-line while power is delivered across three phases. The sqrt(3) factor, about 1.732, converts between line and phase quantities for a balanced load, giving total power from per-line current."],
  ["Is the current per phase or total?","For three-phase it is the per-line current, the value each conductor and breaker pole carries in a balanced system. That is the figure cable and protection sizing starts from, before derating and code factors."],
  ["Why do motors need more current than this shows?","Starting a motor draws several times its running current briefly, and cheap power supplies distort the waveform. This conversion describes steady running load, so protection must be chosen for the equipment rating and starting behaviour."],
  ["Can I convert kVA with this tool?","Indirectly: kVA is kW divided by power factor. Run the conversion with power factor 1 to get the kVA figure for a given current, or divide your kW by the power factor before entering it."]],
 related:["ohms-law","voltage-drop","awg-converter","resistor-code"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["projectile"]={
 lead:"Compute flight time, range, peak height and impact speed for a launched object from speed, angle and launch height, using standard projectile equations with no air resistance.",
 steps:["Enter Launch speed (m/s), Launch angle (degrees) and Launch height (m).","Press Run.","Read the velocity components, flight time, range, peak height and impact speed."],
 tips:[
  "Worked example: the defaults 20 m/s at 45 degrees from ground level return components of 14.14 m/s each, 'Flight time: 2.88 s', 'Range: 40.79 m', peak height 10.20 m and impact speed 20.00 m/s.",
  "Raising the launch point changes the answer a lot: 20 m/s at 30 degrees from 10 m flies 2.77 s, lands 48.06 m away and peaks at 15.10 m, beating the same launch from the ground.",
  "From ground level, 45 degrees gives the longest range. From a height, the best angle drops below 45, so try a few angles and compare ranges when launching from a cliff or platform."],
 traps:[
  "Symptom: Run fails with 'Enter a positive launch speed'. Cause: speed was zero, negative or blank, since a blank box reads as zero. Fix: enter the launch speed in metres per second, converting from km/h by dividing by 3.6.",
  "Symptom: 'Angle must be between 0 and 90 degrees' appears. Cause: the angle sat outside the upward quarter circle. Fix: measure from horizontal, so a flat throw is 0 and straight up is 90.",
  "Symptom: a negative launch height, such as -5 m, computes happily and shortens the flight. Cause: height is not range-checked. Fix: treat negative heights as input errors unless you truly model landing above the launch point.",
  "Symptom: at 90 degrees the range is 0.00 m while peak height is 20.39 m for 20 m/s. Cause: all velocity is vertical, so the object returns to its start. Fix: lower the angle if any horizontal travel is wanted.",
  "Limit: vacuum trajectory with g fixed at 9.80665 m/s2, landing at ground level zero. Air resistance, wind, spin and object shape are ignored, so light or fast real objects fall noticeably short of these figures."],
 cheat:[{t:"Constants and formulas",c:["Item","Value"],r:[["g","9.80665 m/s2"],["Components","vx = v cos a, vy = v sin a"],["Peak height","h + vy^2 / 2g"],["Flight time","(vy + sqrt(vy^2 + 2 g h)) / g"]]},
  {t:"Angle guide from ground level",c:["Angle","Character"],r:[["0 degrees","Flat throw, falls from launch height"],["30 degrees","Longer flight than 15, lower peak"],["45 degrees","Maximum range from ground level"],["90 degrees","Straight up, zero range"]]}],
 faq:[
  ["Is impact speed the same as launch speed?","Only when launch and landing heights match, as in the 45 degree ground-level example. Launching from 10 m adds speed during the longer fall, so impact speed exceeds the launch speed there."],
  ["Why does 45 degrees give maximum range?","Range depends on the product of horizontal and vertical velocity components, which is largest when they are equal, at 45 degrees from ground level. From a raised launch, a slightly flatter angle wins because extra fall time helps."],
  ["What does launch height change?","It lengthens flight time, extends range and raises impact speed, while peak height simply adds the starting elevation. A horizontal throw from 5 m at 20 m/s still travels 20.20 m before landing."],
  ["How far off are real throws?","Air resistance shortens range and peak height, most for light, large or fast objects like balls and shuttlecocks. Dense, slow objects such as a thrown stone follow the vacuum figures fairly closely."],
  ["Can I use feet or miles per hour?","Not directly; inputs and outputs are metric only. Convert speed to metres per second and height to metres first, using 1 mph equals about 0.447 m/s and 1 foot equals 0.3048 m."]],
 related:["quadratic","scientific-calc","log-calc","ph-calc"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["ph-calc"]={
 lead:"Convert between pH, pOH and hydrogen-ion concentration at 25 degrees C, where pH plus pOH equals 14, and read the matching hydroxide concentration at the same time.",
 steps:["In I know, choose what you have: [H+] concentration (mol/L), pOH or pH.","Enter the Value, using exponent form such as 1e-3 for small concentrations.","Press Run and read pH, pOH, [H+] and [OH-] together."],
 tips:[
  "Worked example: [H+] concentration mode with Value 0.001 returns 'pH:   3.000', 'pOH:  11.000', '[H+]  = 1.000e-3 mol/L' and '[OH-] = 1.000e-11 mol/L', followed by the label 'Acidic (below 7).'",
  "Match the mode to the number you actually measured. A pOH of 2.5 entered in pOH mode gives pH 11.500 and the alkaline label, while pH mode suits a meter reading you want turned into concentrations.",
  "Each whole pH step means a tenfold concentration change, so 0.001 mol/L is pH 3 and 0.0001 mol/L is pH 4. Use that to sanity-check a result before trusting its third decimal."],
 traps:[
  "Symptom: Run fails with 'Enter a numeric value.' Cause: the Value box is empty or holds no number. Fix: type the value, as a decimal or in exponent form like 1e-3, then run again.",
  "Symptom: Run fails with '[H⁺] must be positive.' Cause: concentration mode was given 0 or a negative number, and a logarithm of those is undefined. Fix: check the exponent sign; 1e-3 is a small positive value, not a negative one.",
  "Symptom: pH 15 is accepted and shows 'pOH:  -1.000' with '[OH-] = 1.000e+1 mol/L'. Cause: pH and pOH modes have no range check. Fix: treat values outside 0 to 14 as possible only for very concentrated solutions, and re-check ordinary samples.",
  "Symptom: pH 6.5 is labelled 'Essentially neutral (around 7).' even though it sits below 7. Cause: the label bands are below 6.5 acidic, 6.5 to 7.5 essentially neutral, above 7.5 alkaline. Fix: judge by the number itself when the exact side of 7 matters.",
  "Limit: this converts between given values at 25 degrees C only. It does not solve weak-acid equilibrium, buffers or titrations, and at other temperatures the pH plus pOH total is no longer exactly 14."],
 cheat:[{t:"Relations the tool uses",c:["Item","Formula"],r:[["pH","-log10 of [H+]"],["pOH","14 - pH"],["[H+]","10^(-pH) mol/L"],["[OH-]","10^(-pOH) mol/L"]]},
  {t:"Label bands and examples",c:["pH","Label","Example [H+]"],r:[["below 6.5","Acidic","0.001 mol/L gives pH 3.000"],["6.5 to 7.5","Essentially neutral","pH 7.200 gives pOH 6.800"],["above 7.5","Alkaline / basic","pOH 2.5 gives pH 11.500"]]}],
 faq:[
  ["Does it handle weak acids?","No. It converts between a pH, a pOH and the two ion concentrations, assuming you already know one of them. Working out the pH of a weak acid from its concentration and Ka needs an equilibrium calculation this tool does not attempt."],
  ["Why do pH and pOH add to 14?","At 25 degrees C the product of the hydrogen and hydroxide concentrations in water is 10^-14, and taking negative logarithms turns that product into a sum of 14. Warmer or colder water changes the product, so the total moves."],
  ["Can pH go below 0 or above 14?","Yes, for very concentrated strong acids and bases, and the tool accepts such values without complaint. Ordinary dilute solutions sit inside 0 to 14, so an outside value in schoolwork usually means a slipped decimal point or exponent."],
  ["How do I enter a tiny concentration?","Use exponent form in the Value box, for example 1e-3 instead of 0.001, with [H+] concentration mode selected. Both spellings give pH 3.000 here, and exponent form stays readable when the concentration has many leading zeros."],
  ["What does essentially neutral mean?","It is the tool's label for pH 6.5 to 7.5, a band around the neutral point of 7 at 25 degrees C. A reading of 6.5 is still slightly acidic in strict terms, so use the number, not the label, for precise work."]],
 related:["molar-mass","log-calc","scientific-calc","temp-convert"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["molar-mass"]={
 lead:"Compute the molar mass of a chemical formula from standard atomic weights, with brackets, subscripts, hydrates and a per-element breakdown of where the total comes from.",
 steps:["Type a formula such as C6H12O6, Ca(OH)2 or CuSO4.5H2O, with plain digits for subscripts.","Press Run.","Read the total in g/mol and check the breakdown lines element by element."],
 tips:[
  "Worked example: C6H12O6 returns 'Molar mass of C6H12O6: 180.156 g/mol' with breakdown lines 'C x 6 = 72.066', 'H x 12 = 12.096' and 'O x 6 = 95.994', listed alphabetically rather than in formula order.",
  "Join hydrate parts with a middle dot or a plain dot: CuSO4·5H2O and CuSO4.5H2O both return 249.677 g/mol, counting 10 hydrogens and 9 oxygens in total. Use the hydrate form whenever the solid actually contains that water.",
  "A leading coefficient multiplies everything, so 2H2O returns 36.030 g/mol. Leave the coefficient off for a molar mass, and add it only when you want the mass of several formula units in a reaction."],
 traps:[
  "Symptom: Run fails with 'Enter a formula, e.g. C6H12O6 or Ca(OH)2.' Cause: the input was empty. Fix: type the formula with capitalised element symbols and plain digits where subscripts belong.",
  "Symptom: 'co' fails with 'Element not in this tool's table: co'. Cause: symbols are case sensitive, so CO is carbon plus oxygen at 28.010 g/mol while Co is cobalt at 58.933 g/mol. Fix: capitalise the first letter of every symbol, lowercase only the second.",
  "Symptom: Na+ fails with 'Element not in this tool's table: +' and [Fe(CN)6] fails on the square bracket. Cause: charges and square brackets are not parsed. Fix: drop the charge and rewrite with round brackets, which nest correctly, as Ca((OH)2) shows.",
  "Symptom: Ca(OH2 fails with 'Unbalanced brackets in Ca(OH2', while H2O) fails with 'Could not parse: H2O)'. Cause: a bracket is missing or extra. Fix: count opening and closing round brackets and make sure each group ends before its subscript.",
  "Limit: the built-in table holds 46 elements, so rarer elements error out instead of being guessed. Weights are standard atomic weights rounded in the output to three decimals, not isotope-specific masses."],
 cheat:[{t:"Some atomic weights used (g/mol)",c:["Element","Weight","Element","Weight"],r:[["H","1.008","O","15.999"],["C","12.011","Na","22.99"],["N","14.007","S","32.06"],["Cl","35.45","Ca","40.078"],["Fe","55.845","Cu","63.546"]]},
  {t:"Formula spellings that work",c:["You type","Result"],r:[["C6H12O6","180.156 g/mol"],["Ca(OH)2","74.092 g/mol"],["CuSO4.5H2O","249.677 g/mol"],["2H2O","36.030 g/mol, coefficient applied"],["C6 H12 O6","Spaces ignored, same as C6H12O6"]]}],
 faq:[
  ["Is the unit g/mol?","Yes. The total is the mass of one mole of the formula units you typed, in grams per mole, and each breakdown line is that element's contribution. A leading coefficient scales the figure, so check for one before quoting it."],
  ["How are hydrates written?","Separate the water part with a middle dot or a plain dot, as in CuSO4·5H2O or CuSO4.5H2O. Both spellings parse identically here and give 249.677 g/mol, with the hydrate hydrogens and oxygens merged into the breakdown totals."],
  ["Why did my element error out?","Either the symbol's case is wrong, as with co instead of Co, or the element is outside the tool's 46-element table. The error names the exact text it could not match, which usually points straight at the typo."],
  ["Can I include charges or isotopes?","No. A plus or minus sign stops the parse with an element error, and there is no isotope notation. Enter the neutral formula instead; removing an electron changes the mass by far less than the three decimals shown."],
  ["How exact are the weights?","They are standard atomic weights, the average over natural isotopes, and totals print to three decimal places. That suits school, lab and recipe-scale work, while mass spectrometry or isotope studies need more precise, isotope-specific figures."]],
 related:["ph-calc","scientific-calc","ratio-calc","proportion"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["flashcard-maker"]={
 lead:"Turn lines of question :: answer into an Anki-importable TSV, a numbered question sheet and a separate answer list, so the same cards serve both spaced repetition and paper practice.",
 steps:["Write one card per line as Question :: Answer.","Press Run.","Copy the ANKI IMPORT section into a file named cards.tsv and import it into Anki.","Use the STUDY SHEET questions first, then check yourself against the ANSWERS section."],
 tips:[
  "Worked example: two lines, 'What does SCD Type 2 preserve? :: The full history' and 'Which join keeps unmatched left rows? :: LEFT JOIN', produce two tab-separated Front and Back rows, a numbered sheet asking both questions, then '1. The full history' and '2. LEFT JOIN' under ANSWERS.",
  "Keep each card to one fact with a short answer. A card whose answer needs a paragraph is really several cards, and splitting it makes both the Anki reviews and the paper sheet far more honest.",
  "A tab or a spaced pipe also separates question from answer, so 'Term | Definition here' becomes a card too. Use :: as your standard separator anyway, since tabs are invisible when you proofread the list."],
 traps:[
  "Symptom: Run fails with 'No cards found' and asks for one card per line as Question :: Answer. Cause: no line had a separator with text on both sides, as with 'Q :: ' or 'a|b' without spaces around the pipe. Fix: give every card a separator and a non-empty answer.",
  "Symptom: a line you wrote never appears in the output. Cause: lines without a recognised separator are skipped silently, with no warning count. Fix: compare the footer card count against your line count to spot dropped lines.",
  "Symptom: the answer reads 'part one :: part two'. Cause: only the first :: splits the line, and later separators are rejoined into the answer text. Fix: keep :: out of answers, or accept it as literal text inside the Back field.",
  "Symptom: the same card appears twice in Anki after import. Cause: duplicate lines are kept as separate cards, and this tool does not de-duplicate. Fix: remove repeated lines before running, or let Anki's own duplicate handling catch them at import.",
  "Limit: cards are plain Front and Back text only. There are no tags, decks, images, cloze deletions or reversed cards, and the TSV must be copied out by hand because nothing downloads automatically."],
 cheat:[{t:"Separators accepted",c:["Separator","Example","Note"],r:[["::","Question :: Answer","Recommended, visible when proofreading"],["Tab","Question [tab] Answer","Handy from a spreadsheet paste"],["Spaced pipe","Question | Answer","Spaces required on both sides"]]},
  {t:"The three output sections",c:["Section","Use it for"],r:[["ANKI IMPORT","Save as cards.tsv, import as Front and Back"],["STUDY SHEET","Answer aloud before scrolling"],["ANSWERS","Check yourself, kept apart on purpose"]]}],
 faq:[
  ["What fields does Anki get?","Two fields per card, Front and Back, separated by a tab. Save the first output section as cards.tsv and import it, mapping the first column to Front and the second to Back in Anki's import dialog."],
  ["Can answers contain the separator?","Yes, after the first one. A line like 'Multi :: part one :: part two' keeps 'part one :: part two' as the answer, because only the first separator splits. Tabs inside an answer are riskier, since they would look like extra fields."],
  ["Why keep answers in a separate section?","So the study sheet tests recall instead of recognition. Reading a question with its answer beside it feels like knowing, while answering aloud first and checking afterwards shows what you can actually produce under exam conditions."],
  ["Are duplicate cards removed?","No. Identical lines become identical cards, and the footer count includes both. Scan your list for repeats before importing, especially when merging notes from several sources, where the same fact often appears in slightly different words."],
  ["Can I make cloze or image cards?","Not here. Every card is a plain question and answer pair with no media, tags or cloze markup. Build those card types inside Anki itself, and use this tool for the fast first pass over text notes."]],
 related:["team-generator","random-picker","text-counters","number-sorter"]};

TOOL_DOCS["meeting-planner"]={
 lead:"Show one meeting time, entered in UTC, across several time zones with the correct date and daylight saving for that day, so you can see who gets an unsocial hour before sending the invite.",
 steps:["Set Meeting time (UTC), remembering the value is read as UTC, not your local time.","Select one or more time zones, using Ctrl or Cmd-click for several.","Press Run and check every line for a time between 22:00 and 07:00 local."],
 tips:[
  "Worked example: 2026-12-10T09:00 UTC with UTC, India, London, New York and Sydney selected returns 'Asia/Kolkata:  Thu 10 Dec, 14:30 GMT+5:30', 'America/New_York:  Thu 10 Dec, 04:00 GMT-5' and 'Australia/Sydney:  Thu 10 Dec, 20:00 GMT+11', so New York is the painful seat.",
  "Enter the date of the actual meeting, not today. The same 09:00 UTC in July returns London at 10:00 BST and New York at 05:00 GMT-4, because daylight saving is worked out for the date you picked.",
  "Select every zone with a real attendee, including your own, then slide the UTC time until no line falls in the small hours. A time that suits two continents often strands the third, which the full list exposes."],
 traps:[
  "Symptom: Run fails with 'Pick the meeting time (UTC) first.' Cause: the date-time box was left empty. Fix: set a date and time, keeping in mind it will be treated as UTC however your own clock reads.",
  "Symptom: Run fails with 'Select at least one time zone.' Cause: every option in the list was deselected. Fix: click one zone, or Ctrl or Cmd-click to build the set of zones you need.",
  "Symptom: every line is shifted by your own offset from what you expected. Cause: the typed time is UTC, so a Hyderabad organiser typing 14:30 gets 20:00 IST in the output. Fix: convert your intended local time to UTC first, or read the India line as the truth.",
  "Symptom: a zone shows GMT+5:30 or GMT-5 instead of a familiar abbreviation. Cause: labels come from the browser's time zone database in en-GB format, and some zones have no short name there. Fix: trust the offset and clock time, which are the parts that matter.",
  "Limit: only the eleven listed zones are offered, with no search box and no way to add a city. For a zone outside the list, use World Clock, and always confirm the final invite in the calendar app attendees actually use."],
 cheat:[{t:"Zones offered",c:["Label","Zone ID"],r:[["UTC","UTC"],["India (IST)","Asia/Kolkata"],["Dubai (GST)","Asia/Dubai"],["London","Europe/London"],["Berlin / Paris (CET)","Europe/Berlin"],["New York (ET)","America/New_York"],["Chicago (CT)","America/Chicago"],["Los Angeles (PT)","America/Los_Angeles"],["Singapore","Asia/Singapore"],["Tokyo","Asia/Tokyo"],["Sydney","Australia/Sydney"]]},
  {t:"Reading a line",c:["Part","Meaning"],r:[["Thu 10 Dec","Local date, which may differ from UTC"],["14:30","Local start time, 24-hour clock"],["GMT+5:30","Offset in force on that date"],["22:00 to 07:00","Unsocial hour, per the tool's own note"]]}],
 faq:[
  ["Is daylight saving included?","Yes. Each line uses that zone's rules for the exact date entered, taken from the browser's time zone database. That is why London reads 09:00 GMT in December but 10:00 BST for the same UTC time in July."],
  ["Why must I enter the time in UTC?","UTC is the one reference every zone can be derived from without ambiguity. Convert your intended start to UTC once, and each attendee's local line follows, including date changes for zones far ahead of or behind you."],
  ["Can the local date differ from UTC?","Yes, and the weekday and date on each line show it. A late-evening UTC meeting can already be tomorrow in Sydney while still yesterday in Los Angeles, which is exactly the detail that causes missed meetings."],
  ["What counts as an unsocial hour?","The tool's own note flags lines landing between 22:00 and 07:00 local time. It only shows the problem rather than solving it, so sliding the UTC start until every line clears that window is your call."],
  ["Can I add a city that is not listed?","No, the eleven zones in the dropdown are the whole menu. Pick the listed zone that shares your attendee's offset and daylight saving rules, or check that city in World Clock before finalising the invite."]],
 related:["world-clock","ics-gen","time-calc","date-add"]};

/* ---------- Games, generators, math and canvases ---------- */
TOOL_DOCS["bingo-card"]={
 lead:"Deal a fresh 5x5 bingo card with the standard 75-ball column ranges and a free centre square, one card per run, for game nights, classrooms and workshop icebreakers.",
 steps:["Press Run to deal a card.","Press Run again for each additional player's card, copying or printing each one before dealing the next.","Mark the FREE centre as covered from the start."],
 tips:[
  "Worked example: one executed run dealt a card whose first row read 7, 26, 44, 58, 64 under B, I, N, G, O, with FREE in the centre and every number inside its column range. Your card will differ, because each run shuffles fresh.",
  "Deal and hand out one card at a time rather than generating a stack first. There is no list of dealt cards, so a card you did not copy or print is gone the moment you run again.",
  "For a classroom set, paste each card into a document with the player's name above it. The plain-text grid keeps its shape in a monospace font, which stops columns drifting apart on paper."],
 traps:[
  "Symptom: two players end up holding the same card. Cause: each run is independent and nothing remembers earlier cards, so a repeat is possible, if unlikely. Fix: compare cards as you hand them out, and redeal any exact match.",
  "Symptom: the N column shows only four numbers. Cause: the centre square is replaced with FREE after dealing, so the middle N number is discarded. Fix: none needed; that free centre is part of the standard 75-ball card.",
  "Symptom: numbers look unevenly spread, with several from one end of a range. Cause: each column draws five values at random without repeats, and short runs of luck are normal. Fix: judge fairness over many cards, not one deal.",
  "Symptom: the pasted card looks ragged in a document. Cause: the output is space-padded plain text, and proportional fonts break the alignment. Fix: set the pasted card in a monospace font, or rebuild it as a table.",
  "Limit: this deals cards only. There is no ball caller, no marking, no win checker and no printable layout, and the randomness is Math.random, fine for games but not for anything with prizes worth auditing."],
 cheat:[{t:"Columns and ranges",c:["Letter","Numbers","On the card"],r:[["B","1 to 15","5 numbers"],["I","16 to 30","5 numbers"],["N","31 to 45","4 numbers plus FREE centre"],["G","46 to 60","5 numbers"],["O","61 to 75","5 numbers"]]},
  {t:"Card facts",c:["Item","Detail"],r:[["Numbers per card","24 plus the free centre"],["Repeats on one card","None, each column draws without replacement"],["New card","Every Run deals a fresh one"],["History","None kept between runs"]]}],
 faq:[
  ["Can a number repeat on a card?","No. Each column draws its five values from its own fifteen-number range without putting any back, so a card holds 24 distinct numbers plus the free centre. Repeats can still occur between two different players' cards."],
  ["Why is the centre free?","The free centre is part of the standard 75-ball format this tool follows. It gives every player one covered square from the start and makes lines through the middle need only four called numbers."],
  ["How do I make cards for a whole class?","Run the tool once per player, copying or printing each card before dealing the next, and label each with a name. Nothing stores the set for you, so work through the class list in order to avoid missing anyone."],
  ["Is the deal fair?","Each column is a random draw without repeats using Math.random, which is even-handed for games, classrooms and icebreakers. It is not a cryptographic source, so do not use it where prizes or money depend on provable fairness."],
  ["Can it call the numbers too?","No, it only deals cards. Use Random Number Generator or Random Picker to draw called numbers from 1 to 75, keeping a written list of what has been called so winning claims can be checked."]],
 related:["random-num","dice","random-picker","team-generator"]};

TOOL_DOCS["dead-pixel"]={
 lead:"Fill the panel with flat colours, stepping through nine of them, so a dead or stuck pixel stands out as the one dot that refuses to match the rest of the screen.",
 steps:["Clean the screen first, since dust impersonates a dead pixel.","Click the colour panel or press Next colour to step through the colours.","Press Full screen for the cleanest view, and look for any dot that differs from the flat colour around it."],
 tips:[
  "Worked example: after stepping to the third colour, Run reports 'Now showing: Red. A dead pixel stays black on the bright colours; a stuck pixel keeps one colour on all of them.' The label under the panel names the current colour at the same time.",
  "Spend longest on white and black. White exposes dead dark pixels, black exposes stuck bright ones, and the red, green, blue, yellow, cyan and magenta screens then pin down which sub-pixel is misbehaving.",
  "Dim the room lights and view the panel straight on at your normal distance. A defect you can only find with your nose to the glass at full brightness is rarely worth a warranty argument."],
 traps:[
  "Symptom: Run answers 'The colour panel is above' and names no colour. Cause: the widget data was not ready when Run was pressed. Fix: click the panel itself to step colours, and read the label beneath it, which always names the current colour.",
  "Symptom: a dark speck appears on white but vanishes on other colours and moves when you wipe. Cause: that is dust or a smudge on the surface, not a dead pixel. Fix: clean the screen gently and repeat the white screen before concluding anything.",
  "Symptom: one dot glows red on black, white and blue alike. Cause: a stuck sub-pixel holds one colour whatever the panel shows. Fix: note its position and colour for a warranty claim; this tool detects, it does not repair.",
  "Symptom: the panel fills only part of the display, so edges go untested. Cause: the panel is a fixed-height block until Full screen is pressed. Fix: use Full screen, and move the pointer to a corner so it does not hide a defect.",
  "Limit: only the screen this browser window sits on is tested, at its current resolution and scaling. Browser zoom, display scaling or a second monitor can hide or invent apparent defects, so test at native resolution."],
 cheat:[{t:"The nine colours, in order",c:["Colour","Hex","What it reveals"],r:[["Black","#000000","Stuck bright pixels"],["White","#ffffff","Dead dark pixels"],["Red","#ff0000","Green or blue sub-pixel faults"],["Green","#00c853","Red or blue sub-pixel faults"],["Blue","#2962ff","Red or green sub-pixel faults"],["Yellow","#ffd600","Blue sub-pixel faults"],["Cyan","#00bcd4","Red sub-pixel faults"],["Magenta","#d500f9","Green sub-pixel faults"],["Grey","#9e9e9e","Uneven patches and banding"]]},
  {t:"Dead, stuck or dust",c:["What you see","Likely cause"],r:[["Black dot on bright colours","Dead pixel"],["One colour on every screen","Stuck pixel or sub-pixel"],["Speck that moves when wiped","Dust on the surface"],["Whole area slightly uneven","Backlight or panel uniformity"]]}],
 faq:[
  ["Can software fix a stuck pixel?","This tool only detects them; it shows flat colours and names the current one. Some stuck pixels recover with time or gentle pressure, but dead pixels are a hardware fault, so keep your notes for the seller or warranty."],
  ["What is the difference between dead and stuck?","A dead pixel stays black whatever the screen shows, because it never lights. A stuck pixel or sub-pixel holds one colour on every screen. Stepping through all nine colours separates the two cases cleanly."],
  ["Why so many colours?","Each colour stresses a different combination of the red, green and blue sub-pixels. A fault invisible on white may glare on black or magenta, so the full cycle catches defects that a single white screen would miss."],
  ["Does full screen matter?","Yes. The panel is a modest block in the page, so corners and edges of the display escape testing until Full screen stretches the colour everywhere. Press it, park the pointer in a corner, and scan slowly."],
  ["Can it test my second monitor?","Only by moving the browser window onto that monitor and running the test there. The panel can only paint the display it sits on, so each screen needs its own pass at its native resolution."]],
 related:["resolution-calc","social-size-check","stopwatch","noise-gen"]};

TOOL_DOCS["number-sorter"]={
 lead:"Sort numbers found anywhere in pasted text in true numeric order, with count, min, max, sum, mean and median, or switch modes to generate an integer range with a step.",
 steps:["Choose Mode: Sort numbers from the input, or Generate an integer range.","For sorting, paste text containing numbers and tick Sort descending if needed.","For a range, set Range from, Range to and Step.","Press Run."],
 tips:[
  "Worked example: sorting 42, 7, 19, 3, 19, 105 returns 3, 7, 19, 19, 42, 105 followed by 'Count: 6, Min: 3, Max: 105, Sum: 195, Mean: 32.5, Median: 19', duplicates kept and counted.",
  "Use sort mode on messy pasted text, since numbers are pulled out of surrounding words. Use range mode for sequences: From 1, To 20, Step 2 returns the ten odd numbers ending at 19, with a footer naming the count and step.",
  "Tick Sort descending when the largest values matter most, such as top scores. The statistics footer stays the same either way, and the median is always worked out from the ascending order."],
 traps:[
  "Symptom: Run fails with 'No numbers found in the input.' Cause: sort mode found no digits in the pasted text. Fix: check the paste landed, and remember number words like twelve are not read, only digit forms.",
  "Symptom: '1,000' contributes 1 and 0, and '3e4' contributes 3 and 4. Cause: the finder reads plain decimals with an optional minus sign, so commas and exponent letters split values apart. Fix: strip thousands separators and expand exponents before pasting.",
  "Symptom: a date like 2026-12-10 adds 2026, -12 and -10 to the list. Cause: hyphens are read as minus signs, so dates, ratios and ranges all break into signed pieces. Fix: paste bare numbers, or expect the statistics to include those fragments.",
  "Symptom: a range request fails saying it would produce over 10,000 numbers. Cause: the span divided by the step exceeds the cap. Fix: narrow From and To, or raise Step, exactly as the error suggests.",
  "Limit: range values are whole numbers only, bounds and step are truncated to integers, and a negative or zero step is treated as its positive size or as 1. Sorting keeps duplicates and offers no de-duplication or grouping."],
 cheat:[{t:"Statistics shown in sort mode",c:["Stat","Note"],r:[["Count, Min, Max","Of every number found, duplicates included"],["Sum, Mean","Mean shows up to 4 decimal places"],["Median","Middle value, or average of the two middle ones"]]},
  {t:"Range mode behaviour",c:["Setting","Behaviour"],r:[["From below To","Counts up by Step"],["From above To","Counts down, as 10 to 1 by 3 gives 10, 7, 4, 1"],["Step 0 or negative","Treated as 1, or as its positive size"],["Blank From","Falls back to 1"],["Cap","Over 10,000 values is refused"]]}],
 faq:[
  ["Can the range count down?","Yes. When From is larger than To, the sequence steps downward, so From 10, To 1, Step 3 returns 10, 7, 4, 1. The step is always applied as a positive size, whichever direction the range runs."],
  ["Are duplicates removed when sorting?","No. Repeated values stay in the sorted list and count toward the statistics, as the worked example shows with 19 appearing twice. Remove repeats yourself first if you want distinct values only."],
  ["What number formats are understood?","Integers and plain decimals, with an optional leading minus sign, found anywhere in the text. Thousands separators, percent signs, fractions and exponent notation are not understood, and their digits are read as separate smaller numbers instead."],
  ["How is the median worked out?","From the ascending order: the middle value for an odd count, or the average of the two middle values for an even count. Sorting 10, 2, 1 descending still reports a median of 2."],
  ["Why cap ranges at 10,000 numbers?","A runaway range would flood the page with output nobody can use. The cap keeps results copyable, and splitting a bigger sequence into chunks, or raising the step, gets you the same values in manageable pieces."]],
 related:["percentile","stats-calc","random-num","weighted-avg"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["random-values"]={
 lead:"Generate small random values of one chosen type: hex or binary strings, bytes, decimals, fractions, letters, words, IPv4 addresses, dates, times or prime numbers, up to a hundred at a time.",
 steps:["Choose a Type.","Set How many values to draw, between 1 and 100.","For hex or binary, set Hex / binary length, from 1 to 256.","Press Run and copy the values, one per line."],
 tips:[
  "Worked example: Type Hex string, How many 5 and length 8 produced five lines such as 6342c395 and 41e6c4bd on one executed run, all lowercase. Your values will differ, since every run draws fresh random numbers.",
  "Match the type to the test data you need: bytes for protocol fixtures, fractions for maths worksheets, dates and times for seed rows, primes for number-theory examples. One type per run keeps the column clean to paste.",
  "Set the length before running hex or binary. Length 16 is the default, and a 32-character hex string makes a tidy-looking sample identifier, as long as nobody mistakes it for a real credential."],
 traps:[
  "Symptom: asking for 500 values returns exactly 100 lines, and length 300 returns 256 characters. Cause: How many is clamped to 100 and length to 256. Fix: run several batches and combine them when you need more.",
  "Symptom: How many 0 returns 8 values, and length 0 returns 16 characters. Cause: a zero or blank field falls back to the defaults of 8 and 16 instead of meaning none. Fix: type the count you actually want, at least 1.",
  "Symptom: the same word or value appears twice in one batch. Cause: every value is drawn independently with no memory, and the word list even contains a few repeats such as meadow. Fix: generate extras and de-duplicate, or accept repeats in test data.",
  "Symptom: a generated date is years in the past, and an IP address looks like a real host. Cause: dates fall in a fixed window from 2020 to the end of 2029, and addresses are random across the IPv4 space. Fix: treat both as fictional fixtures, never as reachable or current values.",
  "Limit: everything comes from Math.random, so hex strings and bytes here are not suitable for keys, tokens or passwords. Use Password Generator or Random Number Generator, which use the cryptographic source, for anything secret."],
 cheat:[{t:"Types and ranges",c:["Type","What you get"],r:[["Hex string","Lowercase hex, length 1 to 256"],["Binary string","0 and 1 characters, length 1 to 256"],["Bytes","Whole numbers 0 to 255"],["Decimal number","0.00 to 1000.00, two decimals"],["Fraction","Numerator below denominator, denominator 2 to 99"],["Letter","One lowercase letter, a to z"],["Word","From a built-in list of 65 words"],["IPv4 address","First and last parts 1 to 254, middle 0 to 255"],["Date","2020-01-01 to 2029-12-31"],["Time","HH:MM:SS, 24-hour clock"],["Prime number","A prime up to 100,000"]]},
  {t:"Field behaviour",c:["Field","Behaviour"],r:[["How many","Clamped to 1 to 100, blank or 0 gives 8"],["Hex / binary length","Clamped to 1 to 256, blank or 0 gives 16"],["Other types","Length is ignored"]]}],
 faq:[
  ["Where can I get secure random values?","Use Password Generator for secrets or Random Number Generator for numbers, since both draw on the browser cryptographic source. This tool uses Math.random, which is fine for fixtures and examples but predictable enough to be unsafe for keys."],
  ["Why did my count come out wrong?","How many is clamped between 1 and 100, and a blank or zero entry falls back to 8 rather than producing nothing. The same fallback applies to length, where blank or zero means the default 16 characters."],
  ["Are the fractions ever improper?","No. The denominator is drawn from 2 to 99 and the numerator is always smaller, so every fraction is proper, like 4/52. They are not reduced to lowest terms, which suits worksheets that practise simplifying."],
  ["How are the primes chosen?","The tool sieves every prime up to 100,000, then picks uniformly from that list, so small and large primes are equally likely. That makes values like 67181 and 9697 typical, rather than mostly tiny primes."],
  ["Can I mix types in one run?","No, each run produces one type only. Run it once per type and paste the columns side by side; matching How many across runs keeps the rows aligned for a seed table."]],
 related:["random-num","random-generator","password","name-gen"]};

TOOL_DOCS["random-generator"]={
 lead:"Generate invented names from local word lists across twelve categories, from usernames and business names to project codenames, fictional cities, restaurant names and book titles.",
 steps:["Choose a Category.","Set How many, from 1 to 50.","Press Run and shortlist the names you like."],
 tips:[
  "Worked example: Category Usernames with How many 3 produced summitlunar581, willowquiet352 and orchardazure659 on one executed run, each a noun, an adjective and a three-digit number with no separator. Your names will differ every run.",
  "Generate a long list and shortlist rather than expecting a perfect first result. Fifty names at a time is the maximum, and reading them aloud quickly separates the keepers from the tongue-twisters.",
  "Match the category to the job: Project codenames gives Project plus a noun, Fictional cities builds place names from fantasy roots, and Book titles follows a The X of Y Z pattern. The footer reminder about trademarks applies to all of them."],
 traps:[
  "Symptom: asking for 500 names returns 50, and How many 0 returns 10. Cause: the count is clamped to 50, while a blank or zero entry falls back to the default 10. Fix: run repeated batches for a longer shortlist, and type a real count.",
  "Symptom: the same name appears twice in one batch, as Othfield did in a three-city draw. Cause: names are assembled from small lists, twenty adjectives and twenty nouns at the core, with no memory between draws. Fix: de-duplicate the list, or treat repeats as a sign to rerun.",
  "Symptom: a band name starts with a leading space, like ' Amber Ciphers'. Cause: the optional The is sometimes empty, leaving the space behind it. Fix: trim leading spaces when copying band names into a document or design.",
  "Symptom: a generated business or product name turns out to belong to a real company. Cause: combinations are invented locally with no trademark, domain or handle check, exactly as the footer warns. Fix: search the name properly before printing, registering or announcing anything.",
  "Limit: the word lists are small and fixed, with no way to add your own words, set a style or seed a repeatable batch. Pet names come from a fixed list of sixteen, so a batch of fifty is mostly repeats by design."],
 cheat:[{t:"Categories and their patterns",c:["Category","Pattern"],r:[["Usernames","noun + adjective + 100 to 999"],["Business names","The Adjective Noun Company, Collective, Studio, Works, Group or Partners"],["Team names","The Adjective Nouns"],["Startup names","Noun plus ly, hub, base, stack, loop, flow, forge, wise, sync or beam"],["Fantasy character names","Two invented name parts"],["Pet names","One of sixteen fixed names"],["Band names","Optional The, then Adjective Nouns"],["Product names","Noun plus Pro, Max, Lite, Air, Go, One, Plus or Mini, then a version like 6.0"],["Project codenames","Project plus a noun"],["Fictional cities","Fantasy root plus pur, abad, nagar, ville, ford, mouth, haven, field, bridge or ton"],["Restaurant names","The Adjective Noun Kitchen, Table, House, Café, Dhaba or Bistro"],["Book titles","The Noun of Adjective Tides, Stars, Hours, Roads, Seasons, Letters, Echoes or Gardens"]]},
  {t:"Field behaviour",c:["Field","Behaviour"],r:[["How many","Clamped to 1 to 50"],["Blank or 0 count","Falls back to 10"],["Footer","Trademark and handle warning on every run"]]}],
 faq:[
  ["Is anything checked against real brands?","No. Names are random combinations from local word lists, generated on your device, with no search of trademarks, domains or social handles. The footer says to check availability yourself before any real-world use, and that step matters."],
  ["Why do names repeat so often?","The core lists hold only twenty adjectives and twenty nouns, and each name is drawn independently, so collisions arrive quickly in big batches. Pet names repeat fastest, since that category draws from just sixteen fixed names."],
  ["Can I get more than fifty at once?","Not in one run, because How many is clamped at 50. Run the tool again for another batch and merge the lists; repeats between batches are normal, so de-duplicate before shortlisting."],
  ["Are usernames safe to use as handles?","They are invented combinations, but availability on any platform is unchecked, and a three-digit suffix does not guarantee uniqueness. Search the exact handle where you plan to use it, and avoid names that resemble real people."],
  ["Can I add my own words to the lists?","No, the lists are built in and there is no custom word field. Generate a batch for raw material, then swap in your own nouns or adjectives by hand where a name is nearly right."]],
 related:["name-gen","random-values","hashtags","team-generator"]};

TOOL_DOCS["chinese-zodiac"]={
 lead:"Find the Chinese zodiac animal and element for a birth year, from the 12-year animal cycle crossed with the 10-year element cycle, with the Lunar New Year edge case stated rather than hidden.",
 steps:["Enter a birth year between 1900 and 2100.","Press Run.","If the birthday falls in January or early February, read the edge-case line for the previous year's sign."],
 tips:[
  "Worked example: entering 1996 returns 'Year: 1996', 'Sign: Fire Rat' and 'Often described as: resourceful, quick-thinking, observant.', then warns that a birthday before Lunar New Year that year belongs to the previous sign, Wood Pig.",
  "Use the edge-case line for January and early February births. The zodiac year starts at Lunar New Year, not on 1 January, so someone born in late January 2024 may be a Water Rabbit rather than a Wood Dragon.",
  "Check family members a few years apart to see the cycles move: 2024 is Wood Dragon, 2026 is Fire Horse, and the element changes every two years while the animal changes every year."],
 traps:[
  "Symptom: Run fails with 'Enter a birth year between 1900 and 2100.' Cause: the input was empty, not a number, or outside that range, as 1899 is. Fix: enter a four-digit year inside the range; for earlier years, add or subtract multiples of 60, which repeat the full cycle.",
  "Symptom: entering 1996.9 or 2024abc still returns a sign. Cause: only the leading whole number is read, and the rest is ignored. Fix: type the plain year, and double-check the Year line in the output matches the year you meant.",
  "Symptom: a January birthday gets the wrong animal from the headline sign. Cause: the tool works from the calendar year and cannot know the exact Lunar New Year date or your birth date. Fix: if the birthday precedes that year's Lunar New Year, use the previous year's sign from the edge-case line.",
  "Symptom: two people twelve years apart share an animal but not an element. Cause: the animal cycle is 12 years and the element cycle is 10, so the same pairing repeats only every 60 years. Fix: none needed; that offset is how the system works.",
  "Limit: the traits line is traditional folklore attached to each animal, not a personality measurement, and there is no month, day, hour or birthplace input for a fuller chart. Treat the result as cultural reference and entertainment."],
 cheat:[{t:"Animal cycle with example years",c:["Animal","Example years"],r:[["Rat","1996, 2008, 2020"],["Ox","1997, 2009, 2021"],["Tiger","1998, 2010, 2022"],["Rabbit","1999, 2011, 2023"],["Dragon","2000, 2012, 2024"],["Snake","2001, 2013, 2025"],["Horse","2002, 2014, 2026"],["Goat","2003, 2015, 2027"],["Monkey","2004, 2016, 2028"],["Rooster","2005, 2017, 2029"],["Dog","2006, 2018, 2030"],["Pig","2007, 2019, 2031"]]},
  {t:"Element cycle",c:["Element","Covers"],r:[["Wood","Two consecutive years, then Fire"],["Fire","Two years, then Earth"],["Earth","Two years, then Metal"],["Metal","Two years, then Water"],["Water","Two years, then Wood again"],["Full pairing","Repeats every 60 years"]]}],
 faq:[
  ["How are elements assigned?","Each element covers two consecutive years in the order Wood, Fire, Earth, Metal, Water, giving a ten-year element cycle. Crossed with the twelve animals, the same element and animal pairing returns every sixty years."],
  ["Why does the January warning matter?","The zodiac year begins at Lunar New Year, which falls in late January or February, so early-year birthdays belong to the previous sign. The tool prints that previous sign on its edge-case line for exactly this situation."],
  ["What years can I enter?","Any year from 1900 to 2100. Outside that range the tool refuses, but the full sixty-year cycle repeats, so adding or subtracting 60 from an earlier year gives the same animal and element pairing."],
  ["Are the traits meant seriously?","They are the traditional descriptions attached to each animal in folklore, printed as 'Often described as' for that reason. Enjoy them as cultural colour, and do not treat them as evidence about a real person's character."],
  ["Does it need my exact birth date?","No, only the year, plus your own knowledge of whether the birthday fell before that year's Lunar New Year. Month, day and hour pillars belong to fuller chart readings, which this single-year lookup does not attempt."]],
 related:["zodiac","pet-age","date-add","week-num"]};

TOOL_DOCS["ielts-clb"]={
 lead:"Convert an IELTS band score to a Canadian Language Benchmark level, or the reverse, separately for listening, reading, writing and speaking, using the equivalency table the tool carries.",
 steps:["Choose the Skill, because each skill converts differently.","Enter an IELTS band score, or tick the CLB box and enter a CLB level from 4 to 10.","Press Run, then repeat for each of the other three skills."],
 tips:[
  "Worked example: Listening with a score of 7.5 returns 'IELTS 7.5 (listening) = CLB 8', followed by a note that programmes set their own minimums per skill and Express Entry uses all four skills separately.",
  "Convert each skill on its own setting. A 6.0 is CLB 7 in both listening and reading here, but the tables diverge elsewhere, so copying one skill's result across the other three invites errors.",
  "Tick the reverse box when a programme states a CLB minimum and you need the IELTS target: CLB 7 in listening returns 'IELTS 6.0 to 7.0', showing the whole band range that lands on that level."],
 traps:[
  "Symptom: Run fails with 'Enter an IELTS band score between 0 and 9 (halves like 7.5 are fine).' Cause: the score was empty, not a number, or above 9. Fix: enter the band for the selected skill, in whole or half steps.",
  "Symptom: Run fails with 'Enter a CLB level between 4 and 10.' Cause: reverse mode was given a level outside the table, such as 3. Fix: enter a whole CLB level from 4 to 10, noting that 7.9 is quietly read as 7.",
  "Symptom: a listening score of 4.0 reports that it is below CLB 4. Cause: the lowest listening row starts at 4.5, so 4.0 does not reach the table. Fix: treat it as below the published equivalency, and check the programme minimum directly.",
  "Symptom: an in-between score like 7.25 in listening also reports below CLB 4, which is misleading. Cause: only whole and half bands sit in the table rows, and 7.25 falls in a gap. Fix: enter real IELTS bands, which come in half steps, never quarter values.",
  "Limit: this is a lookup against one equivalency table, not an official ruling. Confirm against the current IRCC table before filing anything, since programmes set their own per-skill minimums and tables can be revised."],
 cheat:[{t:"IELTS band for each CLB level (tool's table)",c:["CLB","Listening","Reading","Writing","Speaking"],r:[["10","8.5 to 9.0","8.0 to 9.0","7.5 to 9.0","7.5 to 9.0"],["9","8.0","7.0 to 7.5","7.0","7.0"],["8","7.5","6.5","6.5","6.5"],["7","6.0 to 7.0","6.0","6.0","6.0"],["6","5.5","5.0 to 5.5","5.5","5.5"],["5","5.0","4.0 to 4.5","5.0","5.0"],["4","4.5","3.5","4.0","4.0"]]},
  {t:"Choosing the direction",c:["You have","Setting"],r:[["An IELTS score","Leave the CLB box unticked"],["A CLB target","Tick the CLB box, enter 4 to 10"],["Four skill scores","Run four times, once per skill"]]}],
 faq:[
  ["Why does listening differ from reading?","Each skill has its own published equivalency, because the same band does not mean the same benchmark in every skill. Listening 7.5 reaches CLB 8, while reading needs only 7.0 to 7.5 for CLB 9, so skill selection matters."],
  ["Can I convert an overall band score?","No, and you should not average first. The table works per skill, and programmes such as Express Entry assess listening, reading, writing and speaking separately, so convert each of the four scores on its own setting."],
  ["What if my score is below the table?","The tool says so plainly, reporting that the score does not reach CLB 4, the lowest level listed. That usually means retaking the test for immigration purposes, since most programmes require at least that floor per skill."],
  ["Does a CLB result guarantee eligibility?","No. It only translates the score; each programme sets its own minimums per skill, and other factors decide eligibility. Confirm the current official table and programme rules before filing, as the tool's own note advises."],
  ["Why does reverse mode give a range?","Because several IELTS bands can map to one CLB level, such as listening 6.0 to 7.0 all landing on CLB 7. The range shows the lowest band that reaches the level, which is the target worth aiming for."]],
 related:["gpa-calc","final-grade","percentile","date-add"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["multi-url-opener"]={
 lead:"Open a list of URLs, one per line, each in its own browser tab, for a morning dashboard round, a set of documents to review or competitor pages to compare side by side.",
 steps:["Paste one URL per line; blank lines are ignored.","Press Run.","Allow popups for this page if your browser blocks some tabs, then run again for the rest."],
 tips:[
  "Worked example: three lines, example.test/a, https://example.test/b and http://example.test/c, return 'Attempted 3 URL(s); the browser accepted 3 new tab(s).' followed by the cleaned list, with https:// added to the first line and the http line left as typed.",
  "Keep each run to a working set you will actually read, such as five dashboards or a review queue. Twenty tabs is the ceiling per run, and a smaller set is far easier to close down afterwards.",
  "Save recurring lists in a note and paste them in each morning. The tool keeps no history or bookmarks, so your note is the record, and editing it there keeps the routine current."],
 traps:[
  "Symptom: Run fails with 'Paste at least one URL, one per line.' Cause: the box held only blank lines or spaces. Fix: paste at least one address, one per line, rather than several separated by commas or spaces.",
  "Symptom: the result says the browser accepted fewer tabs than attempted, and warns that the popup blocker stopped the rest. Cause: browsers limit how many tabs one click may spawn. Fix: allow popups for this page, or split the list into smaller runs.",
  "Symptom: with 25 lines pasted, only 20 are attempted, yet the popup warning still appears. Cause: the tool attempts at most 20 URLs per run, and the warning compares accepted tabs against the full list. Fix: run the remaining lines separately; they stay visible in the output list.",
  "Symptom: a line like example.test/a b opens as one broken address with a space in it. Cause: lines are trimmed but never validated or encoded, and anything without http or https simply gets https:// prefixed. Fix: check each line is a single clean URL before running.",
  "Limit: there is no checking that a site exists, is safe or is the page you meant, and duplicate lines open duplicate tabs. Only open links you trust, especially lists pasted from messages or documents others sent you."],
 cheat:[{t:"Behaviour",c:["Item","Detail"],r:[["Input","One URL per line, blank lines ignored"],["Missing scheme","https:// is added"],["Existing http or https","Left exactly as typed"],["Maximum per run","20 URLs attempted"],["Result line","Attempted versus accepted tab count"]]},
  {t:"If tabs do not open",c:["Situation","What to do"],r:[["Popup warning shown","Allow popups for this page, rerun"],["More than 20 lines","Run the leftover lines separately"],["One address fails","Check that line for spaces or typos"],["Tabs opened twice","Remove duplicate lines and rerun"]]}],
 faq:[
  ["Why were only some tabs opened?","Your browser's popup blocker stopped the rest, since browsers limit how many tabs a single click may spawn and the allowance varies. Allow popups for this page, or open the list in smaller batches, and compare attempted against accepted."],
  ["Do I need to type https:// each time?","No. Any line not starting with http:// or https:// gets https:// added, so bare domains like example.test/a work. Lines already carrying a scheme are left untouched, including plain http addresses."],
  ["How many URLs can one run open?","At most 20 are attempted, however many lines you paste. The full cleaned list still prints in the result, so the leftover lines are easy to copy into a second run once the first set is open."],
  ["Are the addresses checked before opening?","No. Lines are trimmed, given a scheme if missing, and opened as typed, with no validation, safety check or duplicate removal. Read through lists from other people before running them, just as you would a single link."],
  ["Does it remember my lists?","No, nothing is saved between visits. Keep recurring sets, such as a morning dashboard round, in your own notes and paste them in each time, which also makes the list easy to edit and share."]],
 related:["utm","qr-code","url-codec","url-parse"]};

TOOL_DOCS["youtube-deferred"]={
 lead:"An honest placeholder explaining why a YouTube thumbnail grabber and a video looper are deliberately not built here, and where to do both jobs instead.",
 steps:["Press Run to read the short explanation.", "For looping, use the Loop option in YouTube's own player, as the tool describes.", "For a thumbnail, take it from the video watch page itself rather than a grabber site."],
 tips:[
  "Worked example: pressing Run with anything typed, or nothing, returns the same text beginning 'Deferred, on purpose:' and then explains the thumbnail and looper decisions in two bullet points.",
  "For the YouTube jobs this hub does cover, use YouTube Title Checker before publishing and YouTube Tags Extractor to review tags already attached to a video description or upload.",
  "Bookmark the watch page route instead of a third-party grabber. The first-party player already carries the loop toggle, and the page itself shows the artwork the creator chose."],
 traps:[
  "Symptom: Run returns an explanation instead of a thumbnail file. Cause: this entry is intentionally not a working grabber, and any input is ignored. Fix: open the video watch page and copy the thumbnail from there, as the text suggests.",
  "Symptom: no loop player appears after pressing Run. Cause: a looper would need Google's IFrame player script, which this on-device hub declines to embed. Fix: right-click the YouTube player and use its own Loop option.",
  "Symptom: a pasted video link changes nothing in the output. Cause: the tool has no input field in use and returns fixed wording every time. Fix: do not paste links here expecting analysis; use the title and tags tools for text checks.",
  "Symptom: the explanation mentions terms and tracking you did not ask about. Cause: those are the stated reasons for deferring, namely third-party artwork terms and an external tracking-capable script. Fix: treat the page as a policy note, not an error.",
  "Limit: nothing is fetched, embedded or converted here, and no thumbnail sizes or loop counts can be chosen. If YouTube changes its player menus, the right-click routes described may move, so check the player options first."],
 cheat:[{"t": "Deferred jobs and first-party routes", "c": ["Job", "Where to do it"], "r": [["Loop a video", "Loop option in the YouTube player"], ["Get a thumbnail", "Copy it from the watch page"], ["Check a title length", "YouTube Title Checker here"], ["Review video tags", "YouTube Tags Extractor here"]]},
  {"t": "Why each job is deferred", "c": ["Job", "Reason given"], "r": [["Thumbnail Grabber", "Artwork sits on YouTube's CDN under its terms"], ["YouTube Looper", "Needs Google's external IFrame API script"], ["Both", "Hub promise is on-device processing"]]}],
 faq:[
  ["Why is there no thumbnail download button?", "The tool states that thumbnails live on YouTube's content delivery network under YouTube's terms, and this hub does not hotlink or guess URLs for third-party artwork. The watch page itself is the suggested source."],
  ["Why can the hub not just embed a looper?", "Looping through an embedded player requires Google's IFrame API script, an external and tracking-capable dependency. That conflicts with the hub's on-device approach, so the player's native Loop toggle is the recommended route."],
  ["Does pasting a video URL do anything?", "No. The entry ignores input entirely and always returns the same explanation, so a link, a video ID or an empty box all produce identical wording about the two deferred jobs."],
  ["Which YouTube tasks can I do on Stackpile?", "Text-side checks: measuring a title against the limits this hub uses, and extracting hashtags or tags from pasted text. Image sizing for a thumbnail you create yourself is covered by the social canvas tools."],
  ["Will these tools be added later?", "The page presents the decision as deliberate rather than a missing feature, tied to artwork terms and external scripts. Unless those constraints change, expect the explanation and first-party routes to remain."]],
 related:["yt-title", "yt-tags", "social-sizer", "og-tags"]};

TOOL_DOCS["resolution-calc"]={
 lead:"Calculate megapixels, simplified aspect ratio, total pixels and optional pixel density in PPI from a width, a height and a screen diagonal, the numbers behind most display and image-size questions.",
 steps:["Enter Width (px) and Height (px).","Optionally enter Diagonal (inches) if you want pixel density.","Press Run and read megapixels, aspect ratio, total pixels and PPI."],
 tips:[
  "Worked example: Width 1920, Height 1080 and Diagonal 24 returns 'Megapixels: 2.07 MP', 'Aspect ratio: 16:9 (1.778:1)', 'Total pixels: 2,073,600' and 'Pixel density at 24 inch diagonal: 91.8 PPI', with a note that screens are fine at 110 plus.",
  "Leave Diagonal at 0 when you only need the ratio for resizing an image without distortion. Add it when comparing screens, since the same 1920 x 1080 looks sharper on a small laptop than on a large monitor.",
  "Compare PPI, not just resolution, when choosing between displays of different sizes: 3840 x 2160 at 27 inches gives 163.2 PPI, far denser than Full HD at 24 inches, which is why text looks crisper."],
 traps:[
  "Symptom: Run fails with 'Enter width and height in pixels.' Cause: Width or Height was empty or zero. Fix: enter both dimensions; Diagonal is the only optional field, and leaving it at 0 simply skips the PPI lines.",
  "Symptom: 1366 x 768 reports an aspect ratio of 683:384 instead of a tidy 16:9. Cause: the ratio is simplified exactly, and those dimensions are not a perfect 16:9. Fix: read the decimal form, 1.779:1, to see how close it sits.",
  "Symptom: a decimal width like 1920.5 produces 'Aspect ratio: 1920.5:1080'. Cause: megapixels use the decimal as typed, while the simplification step rounds for its divisor. Fix: enter whole pixels, since real resolutions are integers.",
  "Symptom: negative dimensions are accepted and report negative megapixels. Cause: only empty or zero values are rejected. Fix: treat any negative line as a typing error and re-enter positive width and height.",
  "Limit: PPI assumes square pixels and uses the diagonal you supply, so a wrong diagonal gives a confident but wrong density. It says nothing about colour, brightness, refresh rate or how large interface elements will appear."],
 cheat:[{t:"Common resolutions",c:["Name","Pixels","Ratio","Megapixels"],r:[["HD","1280 x 720","16:9","0.92 MP"],["Full HD","1920 x 1080","16:9","2.07 MP"],["QHD","2560 x 1440","16:9","3.69 MP"],["4K UHD","3840 x 2160","16:9","8.29 MP"],["Portrait post","1080 x 1350","4:5","1.46 MP"]]},
  {t:"Formulas used",c:["Value","Formula"],r:[["Megapixels","Width x Height / 1,000,000"],["Aspect ratio","Width and Height divided by their greatest common divisor"],["PPI","Diagonal pixels / diagonal inches"],["Diagonal pixels","Square root of Width squared plus Height squared"]]}],
 faq:[
  ["How is PPI computed?","The diagonal pixel count, from Pythagoras on width and height, is divided by the diagonal size in inches. Full HD at 24 inches gives 91.8 PPI, meaning about 92 pixels sit along each inch of screen at full scale."],
  ["Why does the ratio sometimes look ugly?","Because it is simplified exactly rather than rounded to a familiar shape. A 1366 x 768 screen is 683:384, close to but not exactly 16:9, and the decimal form beside it shows the near miss honestly."],
  ["Is more megapixels always better?","Not on its own. Megapixels count total pixels, while PPI spreads them over a physical size, so a large low-density screen can look softer than a smaller one with fewer pixels. Judge resolution and size together."],
  ["What PPI do I need for print?","The tool's own note suggests about 300 PPI at final print size, against 110 or more being fine for screens. Print is viewed closer and held still, so it rewards density that a monitor does not need."],
  ["Can I leave the diagonal empty?","Yes. With Diagonal at 0 or blank, you still get megapixels, aspect ratio and total pixels, and only the two PPI lines are skipped. Add the diagonal later if you start comparing physical screens."]],
 related:["ratio-calc","social-size-check","social-sizer","dead-pixel"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["factorial-calc"]={
 lead:"Compute n factorial exactly with big integers, together with its digit count and number of trailing zeros, so even 100! comes out with every digit correct instead of rounded.",
 steps:["Enter a non-negative whole number, up to 5000.","Press Run.","Read the exact value, then the Digits and Trailing zeros lines beneath it."],
 tips:[
  "Worked example: entering 20 returns '20! = 2432902008176640000' with 'Digits: 19' and 'Trailing zeros: 4'. An ordinary calculator would show that value in rounded scientific notation and hide the exact final digits.",
  "Use small values to check combinatorics by hand, since 5! is 120 and 10! is 3628800, then trust the same tool for 100!, whose 158 digits and 24 trailing zeros no pocket calculator will print in full.",
  "Read the trailing zeros line when a problem asks how a factorial ends. It counts factors of 5 in the product, which is why 20! ends in four zeros rather than the two a quick guess suggests."],
 traps:[
  "Symptom: Run fails with 'Enter a non-negative whole number.' Cause: the input was empty, not a number, or negative. Fix: enter a whole number from 0 upward; factorials of negative integers are undefined in this setting.",
  "Symptom: 5001 fails with a message beginning 'Up to 5000!' and noting that 5000! already has 20,009 digits. Cause: output beyond that stops being readable. Fix: stay at or below 5000, or use an approximation when only the size matters.",
  "Symptom: entering 3.9 returns '3! = 6', and 10abc returns 10!. Cause: only the leading whole number is read, and the rest is silently dropped. Fix: type the plain integer, and check the left-hand side of the result matches your n.",
  "Symptom: 0! returns 1, which looks like an error. Cause: by convention the empty product is 1, keeping formulas like n choose 0 consistent. Fix: none needed; the Digits line confirms a single digit.",
  "Limit: exact values only, with no gamma function for fractional inputs and no permutations or combinations built in. Very large results are also slow to copy and proofread, so use the digit count to verify a paste."],
 cheat:[{t:"Small factorials",c:["n","n!","Digits","Trailing zeros"],r:[["0","1","1","0"],["5","120","3","1"],["10","3628800","7","2"],["15","1307674368000","13","3"],["20","2432902008176640000","19","4"],["100","158 digits in full","158","24"]]},
  {t:"Reading the output",c:["Line","Meaning"],r:[["n! = value","Exact integer, never rounded"],["Digits","How many digits the value has"],["Trailing zeros","Zeros at the end, from factors of 5"]]}],
 faq:[
  ["Why is 0! equal to 1?","By convention, as the empty product, and because it keeps counting formulas consistent: there is exactly one way to arrange zero objects, and n choose 0 equals 1. The tool follows that convention and returns 1."],
  ["Why are trailing zeros counted separately?","Because they are a common question in their own right, and counting them in a 158-digit number by eye is error-prone. Each factor of 5 in the product pairs with a factor of 2 to make one trailing zero."],
  ["How large can n be?","Up to 5000, whose factorial already runs to 20,009 digits. Beyond that the tool refuses, since the output stops being readable or copyable, even though the big-integer arithmetic itself could continue."],
  ["Why not use a normal calculator?","Ordinary calculators switch to scientific notation and round, so the final digits of 20! or 100! are invented rather than exact. Big integers keep every digit, which matters when the exact value is the answer."],
  ["Can it do permutations or combinations?","Not directly. It gives exact factorials, and you combine them yourself, for example dividing 10! by 7! for an ordering count. Keep the intermediate values whole to avoid rounding before the final answer."]],
 related:["prime-check","gcd-lcm","scientific-calc","modulo-calc"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["log-calc"]={
 lead:"Compute a logarithm in any base, with ln, log2 and log10 shown alongside and the change-of-base working spelled out, so the result is never a black box.",
 steps:["Enter the Value (x).","Enter the Base (b).","Press Run and read your base first, then the three named logarithms."],
 tips:[
  "Worked example: Value 1000 and Base 10 returns 'log_10(1000) = 3', 'ln(1000) = 6.90775528', 'log2(1000) = 9.96578428' and the working 'Change of base: log_b(x) = ln(x) / ln(b) = 6.90775528 / 2.30258509.'",
  "Choose Base 2 when the question is about bits or doublings: log2 of 8 is exactly 3, and log2 of 1000 at 9.96578428 tells you ten bits cover a thousand values. Choose Base 10 for orders of magnitude.",
  "Use the ln line when calculus or growth formulas expect the natural logarithm, even if you entered a different base. All four answers arrive in one run, so there is no need to rerun for each."],
 traps:[
  "Symptom: Run fails with 'The value must be greater than 0', explaining that logs of 0 and negatives are not real numbers. Cause: Value was 0, negative or empty. Fix: enter a positive value; fractions between 0 and 1 are fine and give negative results.",
  "Symptom: Run fails with 'The base must be greater than 0 and not 1.' Cause: Base was 1, 0, negative or empty, and no power of 1 reaches anything but 1. Fix: pick a positive base other than 1, such as 2, 10 or 0.5.",
  "Symptom: a value below 1, like 0.5 in base 2, returns -1 and looks wrong. Cause: it is correct, since 2 to the power -1 equals 0.5. Fix: none needed; negative logarithms simply mean the value is a fraction.",
  "Symptom: Base 0.5 with Value 8 returns -3, the mirror of the base 2 answer. Cause: bases below 1 reverse the direction, so larger values give more negative results. Fix: use a base above 1 unless the problem deliberately asks otherwise.",
  "Limit: results show up to 8 decimal places, so long repeating values are rounded for display. There is no antilog or exponent mode, and complex logarithms of negative values are outside its scope."],
 cheat:[{t:"The named logarithms",c:["Notation","Base","Typical use"],r:[["ln(x)","e, about 2.71828","Calculus and growth"],["log2(x)","2","Bits and doublings"],["log10(x)","10","Orders of magnitude"],["log_b(x)","Your Base entry","Any other base"]]},
  {t:"Identities worth knowing",c:["Rule","Meaning"],r:[["log_b(x) = ln x / ln b","Change of base, as shown in the output"],["log_b(xy) = log_b x + log_b y","Product rule"],["log_b(x^k) = k log_b x","Power rule"],["log_b(b) = 1","The base itself"],["log_b(1) = 0","One, in every base"]]}],
 faq:[
  ["What do ln and log mean?","ln is the logarithm to base e, log10 is base 10, and log2 is base 2. The tool prints all three plus your chosen base, so whichever notation a textbook or formula uses, the matching value is on screen."],
  ["Why show the change of base?","So the number is checkable rather than magic. Dividing ln(x) by ln(b) is how any base is computed from natural logarithms, and seeing both parts lets you verify the result with any calculator that has an ln key."],
  ["Can the value be a fraction?","Yes, any positive value works. Fractions between 0 and 1 give negative logarithms in bases above 1, such as log2 of 0.5 equalling -1, which correctly says a negative power is needed to reach the fraction."],
  ["How many decimals do the answers show?","Up to eight decimal places, with trailing zeros dropped, so exact results like log10 of 1000 print as a clean 3. For work needing more digits, carry the change-of-base division through with a higher-precision calculator."],
  ["What base should I use for decibels or pH?","Base 10, since both scales are built on powers of ten. That is also why the pH calculator's answers move by one for every tenfold concentration change, a base 10 logarithm in action."]],
 related:["scientific-calc","ph-calc","factorial-calc","modulo-calc"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["modulo-calc"]={
 lead:"Show the mathematical modulo and the programming remainder side by side, with both quotients, so the negative-number surprise in code stops being one.",
 steps:["Enter the Dividend (a).","Enter the Divisor (b).","Press Run and compare the mathematical and programming lines."],
 tips:[
  "Worked example: Dividend -17 and Divisor 5 returns 'Mathematical modulo:  a mod b = 3' with quotient -4, and 'Programming remainder: a % b = -2' with quotient -3, then explains that Python's % is the mathematical one.",
  "Use the mathematical modulo for clocks, wrap-around indexes and hashing buckets, where the answer must land inside the cycle. Use the programming remainder when predicting what % returns in JavaScript, C or Java code.",
  "Try your own language's behaviour against both lines before debugging. Most off-by-one and negative-index bugs trace back to assuming % always returns a positive result, which this pair of lines disproves at a glance."],
 traps:[
  "Symptom: Run fails with 'The divisor cannot be zero.' Cause: Divisor was 0 or left empty, and division by zero is undefined. Fix: enter a non-zero divisor; a blank Dividend, by contrast, is quietly treated as 0.",
  "Symptom: -17 with divisor 5 gives 3 on one line and -2 on the other. Cause: the mathematical version floors the quotient, while programming remainder truncates it toward zero. Fix: pick the line matching your language, remembering Python follows the mathematical definition.",
  "Symptom: a negative divisor, 17 with -5, gives mathematical -3 but remainder 2. Cause: the mathematical result takes the divisor's sign, so it lands between the divisor and zero. Fix: avoid negative divisors in code unless that sign behaviour is what you want.",
  "Symptom: decimal inputs like 5.5 and 2 both return 1.5, which looks like a coincidence. Cause: with a positive dividend the two definitions agree, decimals included. Fix: none needed; the split only appears once signs differ.",
  "Limit: this explains two definitions for one pair of numbers. It does not evaluate expressions, and languages differ further, with some offering separate mod and remainder functions whose names swap meanings between ecosystems."],
 cheat:[{t:"Example with a = -17, b = 5",c:["Kind","Result","Quotient"],r:[["Mathematical modulo","3","-4, floor of a/b"],["Programming remainder","-2","-3, truncation of a/b"]]},
  {t:"Which definition where",c:["Context","Use"],r:[["Python %","Mathematical modulo"],["JavaScript, C, Java %","Programming remainder"],["Clock arithmetic","Mathematical modulo"],["Wrap-around array index","Mathematical modulo"],["Predicting existing code","Match the language first"]]}],
 faq:[
  ["Do decimals work?","Yes, both inputs accept decimal values, so 5.5 modulo 2 returns 1.5 on both lines. The definitions only part company when signs differ, and with positive numbers they always agree, decimals or not."],
  ["Why do the two answers differ?","Because they round the quotient differently. Mathematical modulo floors it, keeping the result inside the divisor's cycle, while programming remainder truncates toward zero, keeping the dividend's sign. For -17 and 5 that gives 3 against -2."],
  ["Which one does Python use?","The mathematical one, as the tool's own note states: -17 % 5 is 3 in Python, but -2 in JavaScript, C and Java. Porting code between those languages without checking is a classic source of sign bugs."],
  ["What is the quotient for?","It shows how many whole divisor steps were taken, and it is where the definitions diverge: floor gives -4 for -17 over 5, truncation gives -3. Checking the quotient confirms which convention produced a result."],
  ["When do I want the mathematical version?","Whenever the answer must sit inside a cycle: clock hours, weekday offsets, ring buffers and hash buckets. A negative remainder there breaks indexing, while the mathematical result always lands in range for a positive divisor."]],
 related:["gcd-lcm","prime-check","isbn-check","scientific-calc"],
 compare:["vs-calculator-net"]};

TOOL_DOCS["working-days"]={
 lead:"Count business days between two dates, skipping weekends and any holidays you list, with weekend and holiday counts.",
 steps:["Type: start | end | holidays, for example 2026-12-01 | 2026-12-31 | 2026-12-25.","Holidays are optional and comma separated.","Press Run."],
 tips:[
  "Worked example: '2026-12-01 | 2026-12-31 | 2026-12-25' reports Period: 2026-12-01 to 2026-12-31 (inclusive), Total days: 31, Working days: 22, Weekend days: 8 and Holidays on weekdays: 1, because Christmas Day 2026 falls on a Friday.",
  "List your local public holidays in the third part so they stop inflating the count, as the result note itself advises for SLAs and notice periods.",
  "Use the weekend and holiday lines to sanity-check the total: working plus weekend plus weekday holidays should equal total days."],
 traps:[
  "Symptom: Run fails with 'Use: start date | end date | holidays (optional)'. Cause: only one date was given, with no pipe. Fix: supply both dates separated by a pipe, adding holidays after a second pipe if needed.",
  "Symptom: Run fails with 'Dates must look like 2026-12-01.' Cause: a date was written in words or another order. Fix: write every date, holidays included, as YYYY-MM-DD.",
  "Symptom: a holiday you listed does not reduce the working count. Cause: it fell on a Saturday or Sunday, so it is counted as a weekend day instead, like 26 December 2026. Fix: nothing is broken; check the Holidays on weekdays line to confirm.",
  "Symptom: swapping start and end gives the identical answer. Cause: reversed dates are swapped back silently. Fix: read the Period line to see the order actually counted before quoting the figure.",
  "Limit: both end dates are inclusive, so a single weekday counts as 1 working day, and only Saturday and Sunday are weekends. Half days, shutdowns and regional observances must be added to the holiday list yourself."],
 cheat:[{t:"Result lines",c:["Line","Meaning"],r:[["Total days","Calendar days in the span"],["Working days","Weekdays that are not holidays"],["Weekend days","Saturdays and Sundays"],["Holidays on weekdays","Listed holidays on Monday to Friday"]]},
  {t:"Input shape",c:["Part","Example"],r:[["Start","2026-12-01"],["End","2026-12-31"],["Holidays (optional)","2026-12-25, 2026-12-28"]]}],
 faq:[
  ["Are both end dates counted?","Yes, the span is inclusive at both ends, which the Period line states openly. A Monday-to-Friday week therefore counts five working days, and a single weekday counts one. Subtract one if your agreement excludes the final day."],
  ["How do I add days instead of counting them?","Use Business Days Adder, which takes a start date and a number of working days and returns the landing date. This calculator answers the reverse question: how many working days sit between two dates you already know."],
  ["What if a holiday list is long?","Paste every date comma-separated after the second pipe; there is no practical limit for a year of holidays. Dates outside the span, or falling on weekends, simply do not change the working-day count."],
  ["Can it handle a full year or more?","Yes, it walks the calendar day by day, so multi-year spans work, though very long ranges take a moment. For annual planning, run one year at a time so the holiday list stays manageable and checkable."],
  ["Why does my count differ from a spreadsheet?","Spreadsheets vary in whether they include both endpoints and which holiday table they use. Compare the Period line and holiday list first; once the inclusive span and holidays match, the working-day totals should agree exactly."]],
 related:["business-days","date-add","countdown","week-num"],
 compare:["vs-calculator-net"]
};

TOOL_DOCS["noise-gen"]={
 lead:"Generate white, pink or brown noise on your device and save it as a WAV file, for focus, sleep, masking or testing, with the character of each type explained in the menu itself.",
 steps:["Choose a Noise type: white, pink or brown.","Set Length (seconds), from 1 to 300.","Press Run, then collect the WAV file from the download bar when rendering finishes."],
 tips:[
  "Worked example: Pink noise at Length 30 returns 'Rendering 30 s of pink noise (2.5 MB as WAV).' and explains that the file lands on the Download bar when rendering finishes, ready to loop in your player for all-night use.",
  "Pick pink for sleep and focus, since its equal energy per octave sounds rain-like and softer than white. Pick white for masking sharp office sounds, and brown when you want a deep rumble closer to distant thunder.",
  "Generate a few minutes and loop it rather than rendering the maximum every time. The ends are faded, so a 30-second file loops smoothly and stays at 2.5 MB instead of the 25.2 MB a full 300 seconds needs."],
 traps:[
  "Symptom: Length 600 renders only 300 seconds, and the message says so. Cause: length is clamped to the 1 to 300 second range. Fix: loop the five-minute file in your player for longer sessions instead of rendering more.",
  "Symptom: Length 0 renders 30 seconds of noise. Cause: a blank or zero length falls back to the 30-second default rather than meaning none. Fix: type the length you want, at least 1 second; decimals like 2.5 are accepted as typed.",
  "Symptom: nothing seems to download immediately after Run. Cause: the audio renders first, and the message says the file lands on the Download bar when rendering finishes. Fix: wait a moment on long files, then look for the WAV named after its type and length.",
  "Symptom: white noise feels harsh at a volume where pink was comfortable. Cause: white carries equal energy per hertz, so high frequencies dominate perception, while pink balances per octave. Fix: lower the volume, or switch type rather than forcing the same level.",
  "Limit: output is a mono WAV at a fixed level with faded ends, generated with Math.random, which suits ambient sound and rough testing but not calibrated acoustic measurement. There is no equaliser, timer or in-page player."],
 cheat:[{t:"Noise types",c:["Type","Character","Good for"],r:[["White","Equal energy per Hz, bright hiss","Masking, fans, test signals"],["Pink","Equal energy per octave, rain-like","Sleep and focus"],["Brown","Deep rumble, most energy low","Storms, low background"]]},
  {t:"Length and file size",c:["Length","WAV size","Note"],r:[["2.5 seconds","0.2 MB","Decimals accepted"],["30 seconds","2.5 MB","The default length"],["300 seconds","25.2 MB","Maximum, five minutes"],["Blank or 0","2.5 MB","Falls back to 30 seconds"]]}],
 faq:[
  ["Is the audio uploaded?","No. The noise is generated and rendered on this device, and the WAV is handed to your browser's download bar. Nothing about the file, its length or its type needs to leave the machine."],
  ["Which type is best for sleep?","Pink is the usual choice, and the menu labels it rain-like for sleep and focus, because its balance per octave avoids the harsh top end of white noise. Brown suits people who prefer a deeper, storm-like rumble."],
  ["Why loop instead of rendering hours?","A short faded file loops seamlessly in most players and stays small, while the tool caps a single render at 300 seconds and about 25.2 MB. Looping a minute of pink noise gives the same night of sound."],
  ["Can I use it to test speakers?","For a rough check, yes: white noise exercises the full range and reveals rattles or a dead tweeter quickly. It is not calibrated, so do not treat levels or frequency balance as measurement-grade evidence."],
  ["What format is the file?","A WAV named after the type and length, such as pink-noise-30s.wav, rendered at a fixed level with short fades at both ends. Convert it elsewhere if your player prefers MP3 or a smaller file."]],
 related:["metronome","stopwatch","pomodoro-timer","countdown-timer"]};

TOOL_DOCS["social-canvas"]={
 lead:"Compose a social image at any of nine platform sizes, from Instagram story to YouTube banner, with a cover-fitted photo, headline band and optional safe-area guide.",
 steps:["Choose a Canvas size and whether the headline band sits at the top, bottom or nowhere.", "Replace the sample Headline and Sub-line with your wording.", "Turn on the safe-area guide only for a checking copy, then load your photo.", "Preview the result and save the PNG from the Download bar."],
 tips:[
  "Worked example: a photo named stall.jpg at Instagram story size exports as stall-social-1080x1920.png, with a bottom band 384 pixels tall, headline text starting 54 pixels from the left at 56 pixel type, and the sub-line beneath it.",
  "Choose this canvas over Social Image Maker when you need story, header or banner shapes, or when you want the safe-area guide. Choose the maker when you want centred text or a centre band.",
  "Make two exports for banners: one with the safe-area guide to check faces and words, then a clean one with the guide off for actual posting."],
 traps:[
  "Symptom: yellow dashed lines and SAFE AREA wording appear in the posted image. Cause: the guide is drawn into the export itself, as its label warns. Fix: untick the guide and export again for the final file.",
  "Symptom: a long headline runs off the right edge. Cause: canvas text here is left-aligned on one line with no shrinking or wrapping. Fix: shorten the headline, especially on narrow story and square sizes.",
  "Symptom: the sub-line floats with a gap above it. Cause: its position assumes a headline line above, even when the Headline box is empty. Fix: put the main wording in Headline and keep Sub-line as the smaller second line.",
  "Symptom: the sample Ship it on Friday text is burned into the picture. Cause: both text boxes are prefilled and used exactly as they stand. Fix: overwrite or clear them before loading the photo.",
  "Limit: nine fixed sizes, top or bottom bands only, one text style, centre-cropped cover fit with no repositioning, and PNG export only. Recommended platform sizes change over time, so verify before a major launch."],
 cheat:[{"t": "Canvas sizes offered", "c": ["Format", "Size"], "r": [["Instagram post", "1080 x 1080"], ["Instagram story / reel cover", "1080 x 1920"], ["X / Twitter post", "1600 x 900"], ["X / Twitter header", "1500 x 500"], ["LinkedIn post", "1200 x 627"], ["LinkedIn banner", "1584 x 396"], ["YouTube thumbnail", "1280 x 720"], ["YouTube banner", "2560 x 1440"], ["Open Graph preview", "1200 x 630"]]},
  {"t": "Guide and band settings", "c": ["Setting", "Effect"], "r": [["Safe-area guide on", "Dashed border stays in the export"], ["Tall canvas guide", "Extra middle rectangle for stories"], ["Very wide canvas guide", "Extra central rectangle for banners"], ["No band", "Photo only at the exact size"]]}],
 faq:[
  ["How does it differ from Social Image Maker?", "This canvas covers nine sizes including stories, headers and banners, uses left-aligned text and offers the safe-area guide. The maker covers five sizes, centres its text and adds a centre band option."],
  ["Does the safe-area guide appear in downloads?", "Yes, it is drawn onto the canvas, so the PNG contains the dashed border and label. Treat that file as a checking copy, then export again with the guide unticked for posting."],
  ["Why are the edges of my photo missing?", "The photo is scaled to cover the whole canvas and centre-cropped, preserving proportions. A landscape photo in a tall story frame loses its sides, so pre-crop or choose a photo with the subject central."],
  ["Can I move the headline to the centre?", "No, this tool offers top, bottom or no band. For a centred panel with centred wording, use Social Image Maker instead, accepting its smaller list of five canvas sizes."],
  ["What file do I get back?", "A PNG named from your photo plus the canvas dimensions, for example stall-social-1080x1920.png. Convert or compress it afterwards if a platform prefers JPG or a smaller file."]],
 related:["social-image-maker", "social-sizer", "social-size-check", "og-tags"]};

TOOL_DOCS["caption-formatter"]={
 lead:"Tidy a social caption for posting: keep blank lines from collapsing, gather hashtags into one block at the end, strip trailing spaces, and see the character, word and hashtag counts.",
 steps:["Paste the caption as you drafted it, hashtags anywhere.","Press Run.","Copy only the section under the formatted caption heading, not the counts below it."],
 tips:["Worked example: a three-paragraph Mira Bakery caption carrying #Sourdough, #BakingTips, a repeat of #sourdough and #BakeryLife returns the paragraphs with protected blank lines, the tag block '#Sourdough #BakingTips #BakeryLife', and counts of 98 characters, 16 words and 3 hashtags.","Use the formatted version for Instagram and LinkedIn, where blank lines collapse. For X and Threads, which keep real blank lines, paste your original text instead, exactly as the note under the counts advises.","Draft naturally with hashtags inline where they read well. The tool lifts them out and regroups them at the end, so you do not need to maintain a separate tag block while writing."],
 traps:["Symptom: Run fails with 'Paste a caption first.' Cause: the input was empty or only spaces. Fix: paste the caption text, including at least some words, before running.","Symptom: '#Baking-Tips' leaves '-Tips' stranded in the sentence and only #Baking joins the block. Cause: a hyphen ends a hashtag match. Fix: write tags without hyphens, such as #BakingTips, in the draft.","Symptom: double spaces appear where hashtags used to sit, as in 'Fresh  and  today'. Cause: tags are removed but the spaces around them stay. Fix: skim the formatted caption and tidy leftover gaps before posting.","Symptom: a caption of only hashtags returns an invisible line above the tag block. Cause: the emptied body still leaves a protected blank line. Fix: add at least a sentence of real text, or delete that first line when pasting.","Limit: counts describe the formatted output, invisible filler and tag block included, not your original draft. Duplicate hashtags are removed case-insensitively, and three or more newlines are reduced to one blank line."],
 cheat:[
  {t:"What changes",c:["Part","Result"],r:[["Blank lines","Filled with an invisible U+2800 character"],["Hashtags","Unique, grouped at the end"],["Trailing spaces","Removed from each line"],["3 or more newlines","Reduced to one blank line"]]},
  {t:"Which version to paste",c:["Platform","Use"],r:[["Instagram, LinkedIn","Formatted caption from this tool"],["X, Threads","Your original text with real blank lines"],["Anywhere","Check leftover double spaces first"]]}],
 faq:[
  ["Why not use plain blank lines?","Some apps collapse empty lines when a caption is posted, squashing paragraphs together. The invisible braille-blank character, U+2800, makes the line technically non-empty, so the spacing survives while still looking blank to readers."],
  ["What happens to duplicate hashtags?","They are removed ignoring case, so #Sourdough and #sourdough become a single entry in the end block, keeping the first spelling. The hashtag count in the output reflects the unique tags that remain."],
  ["Should I use this for X or Threads?","Probably not. Those platforms keep real blank lines, so the invisible filler is unnecessary and only adds stray characters. The tool's own note says to paste the caption as you typed it for X and Threads."],
  ["Do the counts include the tag block?","Yes. Characters and words are counted on the finished formatted caption, tag block and invisible filler included. That makes the numbers a fair guide to what you are about to paste, rather than to your draft."],
  ["Where do inline hashtags end up?","Every hashtag is lifted out of the body and placed in one block after a blank line at the end, in first-appearance order. Check the sentences they left behind, since the surrounding spaces and punctuation remain."]],
 related:["hashtags","post-counter","linkedin-fmt","thread-splitter"]};
