"use strict";
var TOOL_DOCS=window.TOOL_DOCS||{};

/* ---------- Social & Marketing, basics ---------- */
TOOL_DOCS["utm"]={
 lead:"Build a campaign URL by adding utm_source, utm_medium and utm_campaign parameters to a base link, so analytics can attribute traffic to a post, newsletter or ad.",
 steps:["Enter the Base URL.","Fill Source (where the link is posted), Medium (the channel type) and Campaign (the initiative name).","Press Run and copy the tagged URL."],
 tips:["Pick one naming convention for source and medium and reuse it, so reports do not split into linkedin, LinkedIn and li.","Leave a field empty to omit that parameter."],
 traps:["Values are lowercased and spaces become hyphens, so 'Spring Sale' becomes spring-sale.","The tool appends with & if the base URL already has a ?, but it does not remove existing utm tags in the base URL.","Do not put UTM tags on internal links, they can overwrite the visitor's original source."],
 cheat:[{t:"The three parameters this tool builds",c:["Parameter","Meaning","Example"],r:[["utm_source","Where the click comes from","linkedin"],["utm_medium","Type of channel","social"],["utm_campaign","Campaign or initiative name","spring-launch"]]}],
 faq:[["Are the values URL-encoded?","Yes, each value is passed through encodeURIComponent after lowercasing and hyphenating spaces."]],
 related:["og-tags","hashtags","whatsapp-link","url-codec"]
};

TOOL_DOCS["post-counter"]={
 lead:"Count the characters in a draft and compare the total against the limits this tool uses for X, LinkedIn, Instagram and Threads.",
 steps:["Paste or type your draft in Input.","Press Run.","Read the used and remaining count for each platform, or how many characters you are over."],
 tips:["Trim the draft until every platform you care about shows characters left.","Put the key message early, since feeds truncate long posts behind a see-more link."],
 traps:["The tool counts plain string length. Platforms may count emoji, links and some symbols differently, so leave a margin.","The limits built into the tool are fixed values and platforms change theirs, so confirm on the platform before relying on them."],
 cheat:[{t:"Limits used by this tool",c:["Platform","Limit (characters)"],r:[["X / Twitter","280"],["LinkedIn post","3000"],["Instagram caption","2200"],["Threads post","500"]]}],
 faq:[["Why does the platform count differ from the tool?","Platforms apply their own rules for emoji, URLs and special characters. Treat the tool as a close estimate."]],
 related:["thread-splitter","yt-title","caption-formatter","text-counters"]
};

TOOL_DOCS["bytes"]={
 lead:"Convert a size given in bytes into KB, MB, GB and TB, showing the decimal (1000-based) and binary (1024-based) values side by side.",
 steps:["Enter a size in bytes, for example 1073741824. Commas are ignored.","Press Run.","Compare the decimal units with the KiB, MiB, GiB and TiB values."],
 tips:["Use binary units (GiB) for memory and many OS file sizes, and decimal units (GB) for disk marketing and network quotas.","The input is always bytes. Multiply first if you start from KB or MB."],
 traps:["A drive sold as 1 TB holds 1,000,000,000,000 bytes, which is about 0.909 TiB, so the OS appears to show less.","Results are rounded to 3 decimal places."],
 cheat:[{t:"Decimal vs binary",c:["Unit","Bytes","Binary unit","Bytes "],r:[["1 KB","1,000","1 KiB","1,024"],["1 MB","1,000,000","1 MiB","1,048,576"],["1 GB","1,000,000,000","1 GiB","1,073,741,824"],["1 TB","1,000,000,000,000","1 TiB","1,099,511,627,776"]]}],
 faq:[["Why two sets of numbers?","SI prefixes (kilo, mega) mean powers of 1000, while 1024-based sizes were renamed KiB, MiB and so on to avoid confusion."]],
 related:["temp-convert","resolution-calc","json-format"]
};

TOOL_DOCS["random-num"]={
 lead:"Generate random whole numbers in a range using the browser's cryptographic random source, useful for test data, sampling and raffles.",
 steps:["Set Min and Max (both inclusive).","Set How many, from 1 to 100.","Press Run and copy the numbers, one per line."],
 tips:["Use Random Picker if you need unique winners from a list of names.","Generate in batches and de-duplicate if you need distinct values."],
 traps:["Numbers can repeat, each one is drawn independently.","Max must be greater than Min or the tool shows an error.","Mapping a 32-bit value onto a range uses a modulo, which has a tiny bias for very large ranges."],
 cheat:[{t:"Fields",c:["Field","Behaviour"],r:[["Min / Max","Inclusive whole numbers"],["How many","Clamped to 1 to 100"],["Output","One number per line"]]}],
 faq:[["Is this suitable for passwords?","It uses crypto.getRandomValues, but for secrets use Password Generator, which is built for that."]],
 related:["dice","coin-flip","random-picker","random-values"]
};

TOOL_DOCS["hashtags"]={
 lead:"Turn a list of keywords into CamelCase hashtags with spaces and punctuation removed, ready to paste under a post.",
 steps:["Enter keywords separated by commas or new lines.","Press Run.","Copy the hashtag line."],
 tips:["CamelCase (#DataEngineering) is easier to read and works better with screen readers than all lowercase.","A few targeted tags usually serve better than a long generic list."],
 traps:["Only letters and digits survive, so accents and non-Latin letters are stripped from the tag.","Words are capitalised but the rest of each word is left as typed."],
 cheat:[{t:"Examples of conversion",c:["Keyword","Hashtag"],r:[["data engineering","#DataEngineering"],["sql tips","#SqlTips"],["c++ basics","#CBasics"],["dbt","#Dbt"]]}],
 faq:[["Does it check whether a hashtag is popular or banned?","No. It only formats text. Check tags on the platform itself."]],
 related:["yt-tags","caption-formatter","linkedin-fmt","post-counter"]
};

TOOL_DOCS["temp-convert"]={
 lead:"Convert a temperature between Celsius, Fahrenheit and Kelvin by typing a value followed by its unit letter.",
 steps:["Type a value and a unit, such as 100 F, 36.5 C or 300 K.","Press Run.","Read all three scales, rounded to two decimals."],
 tips:["Negative values work, for example -40 C.","Unit letters are not case sensitive."],
 traps:["The unit letter is required. A bare number shows an error.","Kelvin has no degree sign and cannot go below 0."],
 cheat:[{t:"Formulas",c:["Convert","Formula"],r:[["C to F","F = C x 9/5 + 32"],["F to C","C = (F - 32) x 5/9"],["C to K","K = C + 273.15"]]},
  {t:"Reference points",c:["Point","C","F","K"],r:[["Water freezes","0","32","273.15"],["Body temperature (typical)","37","98.6","310.15"],["Water boils at sea level","100","212","373.15"],["Same in C and F","-40","-40","233.15"]]}],
 faq:[["Why does 98.6 F show 37 C?","98.6 F is exactly 37 C, rounding to two decimals happens after conversion."]],
 related:["heat-index","wind-chill","dew-point","bytes"]
};

TOOL_DOCS["discount-calc"]={
 lead:"Work out a sale price after a percentage discount, the amount saved, and the real combined effect of a second discount.",
 steps:["Enter the Price (in rupees).","Enter the Discount (%).","Optionally enter an Extra discount (%) applied after the first.","Press Run."],
 tips:["Use the extra discount field to check promo stacks like a store sale plus a coupon.","Compare the reported effective discount with the headline numbers."],
 traps:["Stacked discounts multiply, they do not add. 20% then 10% is 28% off in total, not 30%.","The extra discount applies to the already reduced price.","Output is formatted in rupees with Indian digit grouping."],
 cheat:[{t:"Stacked discounts",c:["First","Second","Effective total"],r:[["10%","10%","19%"],["20%","10%","28%"],["25%","25%","43.75%"],["50%","20%","60%"]]}],
 faq:[["How is the final price computed?","Price x (1 - d1/100) x (1 - d2/100)."]],
 related:["unit-price","ratio-calc","percentage"]
};

TOOL_DOCS["bmi"]={
 lead:"Calculate Body Mass Index from weight in kilograms and height in centimetres and show which standard WHO band it falls in.",
 steps:["Enter Weight (kg).","Enter Height (cm).","Press Run to see the BMI and band."],
 tips:["Measure height without shoes and use a recent weight for a meaningful figure."],
 traps:["BMI is a rough population screen, not a diagnosis. Muscle mass, age and build change what a number means.","Inputs are metric only, convert pounds and inches first."],
 cheat:[{t:"Bands used by this tool",c:["BMI","Band"],r:[["below 18.5","Underweight"],["18.5 to 24.9","Normal"],["25 to 29.9","Overweight"],["30 and above","Obese"]]},
  {t:"Formula",c:["Item","Value"],r:[["BMI","weight (kg) / height (m) squared"]]}],
 faq:[["Is this medical advice?","No. Discuss results with a health professional."]],
 related:["tdee","macros","hydration","pace-calc"]
};

TOOL_DOCS["dice"]={
 lead:"Roll one or more dice with any number of sides and flip a coin in the same run, using cryptographic randomness from the browser.",
 steps:["Set Dice sides (2 or more).","Set Dice to roll (1 to 20).","Press Run to see each roll, the total, the average and a coin result."],
 tips:["Use 20 sides for a d20, 100 for percentile rolls.","Every press of Run gives fresh results."],
 traps:["Each Run flips the coin once. For many flips use Coin Flip.","Sides is read as a whole number and has a floor of 2."],
 cheat:[{t:"Common dice",c:["Dice","Sides","Range for one"],r:[["d4","4","1 to 4"],["d6","6","1 to 6"],["d12","12","1 to 12"],["d20","20","1 to 20"],["d100","100","1 to 100"]]}],
 faq:[["Is it fair?","Each face is picked from crypto.getRandomValues, with a negligible modulo bias for small dice."]],
 related:["coin-flip","random-num","random-picker","team-generator"]
};

TOOL_DOCS["qr-code"]={
 lead:"Make a QR code from any text, URL or Wi-Fi string, with a live preview, and download it as a PNG or SVG. It is drawn in your browser.",
 steps:["Type or paste the content in Input.","Choose PNG size, Error correction and Quiet zone, and pick the code and background colours.","Check the live preview.","Download PNG or Download SVG."],
 tips:["Use level H for print or when adding a logo, since it tolerates the most damage.","Keep dark on light with the standard quiet zone of 4 modules for the most reliable scanning.","Use SVG for print because it scales without blur."],
 traps:["Very long text can exceed capacity, especially at level H. Shorten it or drop to L.","Inverted or low contrast colours can fail on some scanners. Test before printing."],
 cheat:[{t:"Error correction levels",c:["Level","Recovers about","Use for"],r:[["L","7%","Short, clean screen use"],["M","15%","Default"],["Q","25%","Print"],["H","30%","Logos, rough surfaces"]]},
  {t:"Common payloads",c:["Type","Format"],r:[["URL","https://example.com/page"],["Wi-Fi","WIFI:T:WPA;S:name;P:password;;"],["Email","mailto:name@example.com"],["Phone","tel:+911234567890"]]}],
 faq:[["Is my text uploaded?","The description states the code is generated entirely on your device."]],
 related:["wifi-qr","barcode-scanner","vcard-gen","whatsapp-link"]
};

TOOL_DOCS["thread-splitter"]={
 lead:"Split a long text into numbered posts of a chosen maximum length, breaking at word boundaries, so you can write once and post as a thread.",
 steps:["Paste the full text in Input.","Set Characters per post (default 280).","Press Run.","Copy each numbered chunk (1/5, 2/5 and so on) into a separate post."],
 tips:["Set the limit to the platform's current value, which you should check on the platform itself.","Read the first chunk on its own, it has to work as the hook."],
 traps:["The tool reserves 8 characters per chunk for the numbering prefix, so chunks are slightly shorter than the limit.","Splitting is by words only. It does not respect sentences or paragraphs, and line breaks are collapsed.","A single word longer than the limit is kept whole."],
 cheat:[{t:"Fields",c:["Field","Behaviour"],r:[["Characters per post","50 to 3000, default 280"],["Reserve","8 characters kept for the n/N prefix"],["Output","Chunks separated by blank lines"]]}],
 faq:[["Can I split at paragraphs instead?","Not with this tool. Pre-split manually or paste one paragraph at a time."]],
 related:["post-counter","caption-formatter","linkedin-fmt","tweet-mockup"]
};

TOOL_DOCS["social-sizer"]={
 lead:"Look up the image sizes this tool lists for common social formats. Type a platform name to filter, or all to see every entry.",
 steps:["Type a platform or format such as linkedin, instagram story or youtube.","Press Run.","Read the recommended size and ratio notes."],
 tips:["Search a platform name to see all its formats at once.","Keep key text and faces in the centre, since feeds and apps crop edges differently."],
 traps:["Platforms change recommended sizes often. Confirm on the platform before producing final artwork.","If nothing matches, the tool says so and lists the supported platform names."],
 cheat:[{t:"Entries from the tool (verify on the platform)",c:["Format","Size"],r:[["Instagram post","1080 x 1080 (1:1) or 1080 x 1350 (4:5)"],["Instagram story","1080 x 1920 (9:16)"],["LinkedIn post","1200 x 627 (link), 1080 x 1080 (image)"],["X header","1500 x 500"],["YouTube thumbnail","1280 x 720 (16:9)"],["Facebook post","1200 x 630 (link), 1080 x 1080 (image)"],["WhatsApp status","1080 x 1920 (9:16)"]]}],
 faq:[["Where can I check a specific image?","Use Social Size Check to test your own dimensions against these entries."]],
 related:["social-size-check","social-canvas","social-image-maker","resolution-calc"]
};

TOOL_DOCS["tweet-mockup"]={
 lead:"Generate an HTML snippet that looks like a social post card, labelled as a mockup, for slides and articles where you need an illustration rather than a real post.",
 steps:["Type the post text in Input.","Set Display name and Handle.","Press Run and copy the HTML.","Paste it into a web page or any editor that accepts HTML."],
 tips:["Use obviously fictional names and handles when illustrating.","The card uses inline styles, so it works without any stylesheet."],
 traps:["The output is HTML, not an image. To get a picture you need to render and screenshot it.","The footer states it is a mockup. Do not present the card as a real post.","Text is escaped, so tags typed into the post appear literally."],
 cheat:[{t:"Fields",c:["Field","Used for"],r:[["Display name","Bold name at the top"],["Handle","Grey handle plus 'now'"],["Input","Post body"]]}],
 faq:[["Does it copy any platform branding?","No, it is plain styled HTML with no logos."]],
 related:["whatsapp-mockup","post-counter","social-image-maker","og-preview"]
};

TOOL_DOCS["linkedin-fmt"]={
 lead:"Turn the first line of a draft into Unicode bold and double the line breaks so paragraphs stay separate in the LinkedIn editor.",
 steps:["Write or paste the post, with the heading on the first line.","Press Run.","Copy the result into LinkedIn."],
 tips:["Keep the heading short, since only the first line is bolded.","Preview in the real editor before publishing."],
 traps:["Unicode bold characters are not real formatting. Screen readers may read them as symbols, and search can miss them.","Only A to Z, a to z and 0 to 9 are converted. Accents are left plain.","Every line break is doubled, so existing blank lines become larger gaps."],
 cheat:[{t:"What changes",c:["Part","Result"],r:[["First line","Mathematical sans-serif bold letters and digits"],["Other lines","Unchanged text"],["Line breaks","Each becomes a blank line"]]}],
 faq:[["Why not bold everything?","Heavy use of Unicode bold hurts accessibility and readability, so the tool bolds only the heading."]],
 related:["caption-formatter","post-counter","hashtags","thread-splitter"]
};

TOOL_DOCS["yt-title"]={
 lead:"Count the characters in a video title, compare against 100 characters and the roughly 50 characters that tend to show on mobile, and preview the truncated version.",
 steps:["Paste your title in Input.","Press Run.","Read the count and whether it truncates, then edit and rerun."],
 tips:["Lead with the keyword and the payoff in the first 50 characters.","Put extras such as the year near the end."],
 traps:["Despite the name, the tool checks the title only and does not measure description length.","The 100 and 50 character figures come from this tool. Display truncation varies by device, so check on the platform."],
 cheat:[{t:"Thresholds in this tool",c:["Check","Value"],r:[["Title limit","100 characters"],["Mobile truncation (approx.)","50 characters"]]}],
 faq:[["How is the mobile preview made?","It cuts the title at 50 characters and adds an ellipsis. Real truncation depends on the device and font."]],
 related:["yt-tags","post-counter","hashtags","og-tags"]
};

TOOL_DOCS["business-days"]={
 lead:"Add or subtract a number of working days (Monday to Friday) from a start date, for notice periods, SLAs and delivery promises.",
 steps:["Enter the date and the number of days as: 2026-12-09 | 60.","Press Run.","Read the result date."],
 tips:["Use a negative number to count backwards.","Use Working Days to count between two dates with holidays."],
 traps:["Public holidays are not skipped. Adjust manually for contract dates.","The start day is not counted, counting begins the next day.","Only the weekend (Saturday and Sunday) is excluded, other weekend patterns are not supported."],
 cheat:[{t:"Input format",c:["Part","Example"],r:[["Date","2026-12-09 (YYYY-MM-DD)"],["Separator","| (pipe)"],["Days","60 or -10"]]}],
 faq:[["Is 0 days allowed?","Yes, it returns the start date."]],
 related:["working-days","date-add","countdown","week-num"]
};

TOOL_DOCS["og-tags"]={
 lead:"Generate Open Graph and Twitter Card meta tags from a title, URL, description and image so a shared link previews properly.",
 steps:["Fill Title, Page URL, Description and Image URL.","Press Run.","Copy the tags into the page's head element."],
 tips:["Use an absolute https image URL. The field hint suggests 1200 x 630.","Keep the title near 60 characters and the description near 160, as the tool's note advises."],
 traps:["Platforms cache previews. After fixing tags you may need to refresh the cache with the platform's debugger.","Values are HTML-escaped for quotes and ampersands. The tool always writes og:type article and summary_large_image."],
 cheat:[{t:"Tags produced",c:["Tag","Source"],r:[["og:title / twitter:title","Title"],["og:description / twitter:description","Description"],["og:url","Page URL"],["og:image / twitter:image","Image URL"],["twitter:card","summary_large_image"],["og:type","article"]]}],
 faq:[["How do I check existing tags?","Use Open Graph Preview and paste the page's HTML."]],
 related:["og-preview","utm","social-sizer","social-size-check"]
};

TOOL_DOCS["percentile"]={
 lead:"Compute quartiles, IQR, the median and any percentile of a list of numbers, shown both by interpolation and by nearest rank.",
 steps:["Paste numbers separated by commas, spaces or new lines.","Set the Percentile to compute.","Press Run."],
 tips:["Compare the interpolated and nearest-rank values to see how method choice shifts the answer.","Use IQR to spot outliers, values beyond 1.5 x IQR from the quartiles."],
 traps:["At least two valid numbers are needed, other text is ignored.","Quartiles use linear interpolation, so they can differ from software that uses another method."],
 cheat:[{t:"Methods",c:["Method","Rule"],r:[["Interpolated","rank = p/100 x (n - 1), then interpolate"],["Nearest rank","value at position ceil(p/100 x n)"],["IQR","Q3 minus Q1"]]}],
 faq:[["Which method does Excel use?","PERCENTILE.INC uses the same interpolation as this tool's interpolated value."]],
 related:["stats-calc","weighted-avg","ratio-calc","number-sorter"]
};

TOOL_DOCS["ratio-calc"]={
 lead:"Simplify a ratio of two numbers to lowest terms and see it as a decimal, a percentage split and a few scaled versions.",
 steps:["Enter two numbers, such as 1920 x 1080 or 4:6.","Press Run.","Read the simplified ratio, decimal, split and scaled values."],
 tips:["Use it to find the aspect ratio of a screen or image.","The scaled results are handy for resizing to a new width."],
 traps:["Only the first two numbers are used.","Decimals are not simplified, only whole numbers reduce by the greatest common divisor."],
 cheat:[{t:"Common aspect ratios",c:["Size","Ratio"],r:[["1920 x 1080","16:9"],["1280 x 1024","5:4"],["1024 x 768","4:3"],["1080 x 1350","4:5"]]}],
 faq:[["What does Decimal mean?","The first number divided by the second."]],
 related:["proportion","resolution-calc","gcd-lcm","fractions"]
};

TOOL_DOCS["unit-price"]={
 lead:"Compare two packs by price per unit so you can see which is cheaper and by what percentage.",
 steps:["Enter the price and quantity of Product 1.","Enter the price and quantity of Product 2.","Press Run."],
 tips:["Use the same unit for both quantities, for example grams or millilitres.","Compare multi-packs by entering the total count as quantity."],
 traps:["The tool does not convert units. 1 kg must be entered as 1000 if the other pack is in grams.","The output shows cost per 100 units, a pack priced equally gets 'Identical unit price'."],
 cheat:[{t:"Quick check",c:["Pack","Price","Quantity","Per 100"],r:[["A","249","500","49.80"],["B","449","1000","44.90"]]}],
 faq:[["Is the bigger pack always cheaper?","No, which is why the per-unit comparison matters."]],
 related:["discount-calc","ratio-calc","bytes","percentage"]
};

TOOL_DOCS["weighted-avg"]={
 lead:"Compute a weighted average from lines of value and weight, such as marks with credits or ratings with counts.",
 steps:["Enter one pair per line, like 85, 4.","Press Run.","Compare the weighted average with the plain average."],
 tips:["Weights can be credits, amounts, counts or percentages, only their ratios matter."],
 traps:["Only the first two numbers on a line are used, anything else is ignored.","Lines with fewer than two numbers are skipped silently.","If total weight is zero the result shows a dash."],
 cheat:[{t:"Formula",c:["Item","Meaning"],r:[["sum(value x weight) / sum(weight)","Weighted average"],["85,4 + 72,3 + 90,2","(340 + 216 + 180) / 9 = 81.778"]]}],
 faq:[["How is this different from the plain average?","The plain average treats each line equally, the tool shows both for contrast."]],
 related:["gpa-calc","final-grade","percentile","stats-calc"]
};

TOOL_DOCS["prime-check"]={
 lead:"Test whether a whole number is prime, find the smallest factor of a composite, and get the next prime above it.",
 steps:["Enter one or more whole numbers.","Press Run.","Read the verdict, the factor pair and the next prime."],
 tips:["Paste several numbers at once, each gets its own line."],
 traps:["Numbers above 100,000,000 are ignored.","0 and 1 are reported as neither prime nor composite."],
 cheat:[{t:"First primes",c:["Range","Primes"],r:[["1 to 20","2 3 5 7 11 13 17 19"],["21 to 50","23 29 31 37 41 43 47"],["51 to 100","53 59 61 67 71 73 79 83 89 97"]]}],
 faq:[["Is 2 prime?","Yes, it is the only even prime."]],
 related:["gcd-lcm","factorial-calc","modulo-calc","fractions"]
};

TOOL_DOCS["gcd-lcm"]={
 lead:"Find the greatest common divisor and least common multiple of two or more whole numbers.",
 steps:["Enter whole numbers separated by commas or spaces.","Press Run to see both results."],
 tips:["Use GCD to simplify fractions and LCM to find common denominators."],
 traps:["Only non-negative whole numbers are read, signs and decimals are dropped.","At least two numbers are required."],
 cheat:[{t:"Relationship",c:["Rule","Example"],r:[["gcd(a,b) x lcm(a,b) = a x b","gcd(12,18)=6, lcm=36, 6 x 36 = 216"],["Three numbers","gcd(48,180,24) = 12"]]}],
 faq:[["How is it computed?","Euclid's algorithm is applied across the list."]],
 related:["fractions","prime-check","ratio-calc","modulo-calc"]
};

TOOL_DOCS["quadratic"]={
 lead:"Solve ax squared plus bx plus c equals 0, showing the discriminant, real or complex roots, and the vertex.",
 steps:["Enter coefficients a, b and c.","Press Run.","Read the discriminant, roots and vertex."],
 tips:["Check the discriminant first: positive gives two real roots, zero one, negative two complex."],
 traps:["a cannot be 0, since the equation would be linear.","Values are rounded to 4 decimal places."],
 cheat:[{t:"Formulas",c:["Item","Formula"],r:[["Discriminant","b^2 - 4ac"],["Roots","(-b +/- sqrt(D)) / 2a"],["Vertex x","-b / 2a"]]}],
 faq:[["What does the vertex tell me?","The turning point, a minimum when a is positive and a maximum when negative."]],
 related:["scientific-calc","projectile","matrix-calc","log-calc"]
};

TOOL_DOCS["fractions"]={
 lead:"Add, subtract, multiply or divide two fractions and get a simplified result, a decimal and a mixed number.",
 steps:["Type the sum like 1/2 + 3/4.","Press Run."],
 tips:["Operators accepted are + - * / and also x, the multiplication sign and the division sign."],
 traps:["Both operands must be written as fractions, mixed numbers are not accepted.","A zero denominator or dividing by a zero fraction gives an error."],
 cheat:[{t:"Rules",c:["Operation","Method"],r:[["a/b + c/d","(ad + cb) / bd"],["a/b x c/d","ac / bd"],["a/b / c/d","ad / bc"]]}],
 faq:[["Is the result simplified?","Yes, by the greatest common divisor."]],
 related:["gcd-lcm","ratio-calc","proportion","percentage"]
};

TOOL_DOCS["proportion"]={
 lead:"Solve a : b = c : x for x, for scaling recipes, maps, screen sizes and mixtures.",
 steps:["Enter a, b and c.","Press Run to see x and a check line."],
 tips:["Match units across the left and right side before solving."],
 traps:["a cannot be 0.","x is rounded to 4 decimal places."],
 cheat:[{t:"Formula",c:["Given","x"],r:[["a : b = c : x","x = b x c / a"],["3 : 4 = 600 : x","x = 800"]]}],
 faq:[["Is it the same as the rule of three?","Yes."]],
 related:["ratio-calc","fractions","unit-price","resolution-calc"]
};

TOOL_DOCS["date-add"]={
 lead:"Add or subtract a number of calendar days from a date and see the resulting date with its weekday.",
 steps:["Enter the start date as YYYY-MM-DD.","Set Days, using a negative number to subtract.","Press Run."],
 tips:["Use it for warranty ends, notice periods and deadlines."],
 traps:["It counts calendar days, weekends included. Use Business Days Adder for working days.","The date must be in YYYY-MM-DD form."],
 cheat:[{t:"Examples",c:["Start","Days","Result"],r:[["2026-12-09","60","2027-02-07"],["2026-12-09","-9","2026-11-30"],["2026-02-28","1","2026-03-01"]]}],
 faq:[["Does it handle month ends and leap years?","Yes, it uses the JavaScript Date object."]],
 related:["business-days","working-days","countdown","week-num"]
};

TOOL_DOCS["countdown"]={
 lead:"Show the exact time from now until a date, or since it if it has passed, in days, hours, minutes and seconds.",
 steps:["Enter a date like 2027-02-01 or add a time such as 2027-02-01 09:30.","Press Run."],
 tips:["Rerun to refresh the remaining time."],
 traps:["Dates are read in your local time zone.","It is a one-shot calculation, not a live ticker. Use Countdown Timer for a running timer."],
 cheat:[{t:"Accepted input",c:["Form","Example"],r:[["Date only","2027-02-01"],["Date and time","2027-02-01 09:30"]]}],
 faq:[["Why does the result say in the past?","The date you entered is earlier than your current clock."]],
 related:["countdown-timer","date-add","relative-time","time-calc"]
};

TOOL_DOCS["relative-time"]={
 lead:"Turn a date into a phrase like 3 days ago or in 2 months, along with the exact distance in days, hours and minutes.",
 steps:["Enter a date such as 2026-11-29.","Press Run."],
 tips:["Add a time to be precise, for example 2026-11-29 14:00."],
 traps:["Months are treated as 30 days and years as 365.25 days, so long spans are approximate.","Results depend on your device clock and time zone."],
 cheat:[{t:"Units used",c:["Span","Shown as"],r:[["under 1 minute","seconds"],["under 1 hour","minutes"],["under 1 day","hours"],["under 30 days","days"],["under a year","months"]]}],
 faq:[["Is it rounded?","It rounds down to whole units."]],
 related:["countdown","date-add","timestamp","week-num"]
};

TOOL_DOCS["week-num"]={
 lead:"Find the ISO 8601 week number of a date and the Monday and Sunday that bound that week.",
 steps:["Enter a date as YYYY-MM-DD, or leave the input empty for today.","Press Run."],
 tips:["ISO weeks start on Monday and week 1 is the week containing the first Thursday of the year."],
 traps:["Near year ends, the ISO week year can differ from the calendar year, for example 1 January can fall in week 52 or 53 of the previous year.","US-style week numbering can differ from ISO."],
 cheat:[{t:"ISO week facts",c:["Rule","Detail"],r:[["First day","Monday"],["Week 1","Contains the first Thursday"],["Weeks per year","52 or 53"]]}],
 faq:[["What does an empty input do?","It uses today's date."]],
 related:["date-add","business-days","countdown","world-clock"]
};

TOOL_DOCS["world-clock"]={
 lead:"See the current time in twelve cities and UTC, calculated from your own device clock.",
 steps:["Press Run.","Read the weekday and time for each city.","Press Run again to refresh."],
 tips:["Use Meeting Planner when you need to find a shared time."],
 traps:["It reads your device clock, so a wrong system time gives wrong results.","It is a snapshot, not a live clock."],
 cheat:[{t:"Standard offsets from UTC (daylight saving shifts some)",c:["City","Standard","Summer"],r:[["Hyderabad (IST)","+5:30","none"],["Dubai","+4","none"],["London","+0","+1"],["Berlin","+1","+2"],["New York","-5","-4"],["Chicago","-6","-5"],["Denver","-7","-6"],["San Francisco","-8","-7"],["Singapore","+8","none"],["Tokyo","+9","none"],["Sydney","+10","+11"]]}],
 faq:[["Can I add cities?","No, the list is fixed."]],
 related:["meeting-planner","time-calc","timestamp","week-num"]
};

TOOL_DOCS["random-picker"]={
 lead:"Pick winners from a list of names, one per line, using cryptographic randomness with no repeats.",
 steps:["Paste one name per line.","Set How many to pick.","Press Run."],
 tips:["Run again for a fresh draw, and record the result somewhere shared if fairness matters."],
 traps:["Blank lines are ignored.","The pick count cannot exceed the list length.","Duplicated names in the list count as separate entries."],
 cheat:[{t:"Behaviour",c:["Item","Detail"],r:[["Input","One entry per line"],["Method","Shuffle by random keys, take the first N"],["Repeats","None in one draw"]]}],
 faq:[["Is it fair?","Each entry gets an independent random sort key."]],
 related:["team-generator","random-num","dice","coin-flip"]
};

TOOL_DOCS["name-gen"]={
 lead:"Produce plausible full names for test data and demos, from built-in lists, so no real person is involved.",
 steps:["Set How many (up to 100).","Choose Style: Indian, Western or Mixed.","Press Run."],
 tips:["Use it for mock users and screenshots."],
 traps:["Lists are short, so large batches will repeat names.","Mixed style uses a non-cryptographic random choice, fine for test data.","Results can coincide with real people by chance."],
 cheat:[{t:"Styles",c:["Style","Source list"],r:[["Indian","Indian first and last names"],["Western","Common English-language names"],["Mixed","Either, chosen at random per name"]]}],
 faq:[["Can I use these for anything real?","They are for test and demo data only."]],
 related:["random-generator","random-values","team-generator","random-picker"]
};

TOOL_DOCS["tdee"]={
 lead:"Estimate resting calories (BMR) with the Mifflin-St Jeor equation, then daily maintenance and cut or bulk targets by activity level.",
 steps:["Choose Sex and enter Age, Weight (kg) and Height (cm).","Pick an Activity level.","Press Run."],
 tips:["Treat results as a starting point and adjust from real weight trends."],
 traps:["Estimates are not medical advice, and real needs vary by roughly 10 to 15 percent, as the tool says.","Cut and bulk lines are fixed offsets of 250 or 500 kcal."],
 cheat:[{t:"Activity multipliers",c:["Level","Multiplier"],r:[["Sedentary","1.2"],["Light (1 to 3 days)","1.375"],["Moderate (3 to 5 days)","1.55"],["Active (6 to 7 days)","1.725"],["Athlete","1.9"]]},
  {t:"BMR formula",c:["Sex","Equation"],r:[["Male","10 x kg + 6.25 x cm - 5 x age + 5"],["Female","10 x kg + 6.25 x cm - 5 x age - 161"]]}],
 faq:[["What is TDEE?","BMR times the activity multiplier."]],
 related:["macros","bmi","hydration","sleep-calc"]
};

TOOL_DOCS["fuel-cost"]={
 lead:"Work out the fuel needed and cost of a trip from distance, vehicle mileage and fuel price, plus the cost per kilometre.",
 steps:["Enter Distance (km).","Enter Mileage (km/l).","Enter Fuel price (rupees per litre).","Press Run."],
 tips:["Use your real-world mileage rather than the brochure figure."],
 traps:["Mileage varies with load, traffic and speed.","Tolls and wear are not included.","The round trip line simply doubles the cost."],
 cheat:[{t:"Formulas",c:["Result","Formula"],r:[["Litres","distance / mileage"],["Trip cost","litres x price"],["Per km","cost / distance"]]}],
 faq:[["Does it handle miles per gallon?","No, it uses kilometres and litres."]],
 related:["electricity-cost","pace-calc","unit-price","discount-calc"]
};

TOOL_DOCS["electricity-cost"]={
 lead:"Estimate the cost of running an appliance from its wattage, daily hours and tariff per unit (kWh).",
 steps:["Enter Power (watts).","Enter Hours per day.","Enter the Tariff in rupees per kWh.","Press Run."],
 tips:["Check the label for watts and your bill for the per-unit rate."],
 traps:["Month is fixed at 30 days and year at 365.","Appliances that cycle, such as fridges and ACs, draw less than rated power on average.","Slab tariffs are not modelled, a single rate is used."],
 cheat:[{t:"Formulas",c:["Result","Formula"],r:[["kWh per day","watts / 1000 x hours"],["Cost per day","kWh x tariff"],["Per month","daily x 30"]]}],
 faq:[["What is a unit?","One kilowatt-hour."]],
 related:["amps-kw","ohms-law","fuel-cost","voltage-drop"]
};

TOOL_DOCS["pace-calc"]={
 lead:"Calculate running pace and speed from a distance and finish time, and predict 5K, 10K, half and full marathon times at the same pace.",
 steps:["Enter Distance (km).","Enter Time as mm:ss or hh:mm:ss.","Press Run."],
 tips:["Use a recent race or hard training run as the input."],
 traps:["Predictions assume the same pace over longer distances, which is optimistic for most runners.","Time must use colons, for example 52:30."],
 cheat:[{t:"Race distances used",c:["Race","Kilometres"],r:[["5K","5"],["10K","10"],["Half marathon","21.0975"],["Marathon","42.195"]]},
  {t:"Conversion",c:["Item","Value"],r:[["1 mile","1.60934 km"]]}],
 faq:[["Does it show pace per mile?","Yes, alongside pace per kilometre."]],
 related:["time-calc","bmi","tdee","stopwatch"]
};

TOOL_DOCS["wifi-qr"]={
 lead:"Create a QR code that lets guests join your Wi-Fi by scanning. The network name and password stay in this tab.",
 steps:["Enter the Network name (SSID) and Password.","Choose Security.","Press Run to render the code and read the payload.","Print or screenshot the code."],
 tips:["Test it with a phone before printing or framing it."],
 traps:["The QR library must load, otherwise the tool shows a message to reload.","Anyone with the code can read the password, so share carefully.","Special characters in the SSID or password are escaped automatically."],
 cheat:[{t:"Payload format",c:["Field","Meaning"],r:[["T:WPA","Security type, WPA, WEP or nopass"],["S:name","SSID"],["P:password","Password, omitted for open networks"]]}],
 faq:[["Does it work on iPhone and Android?","Modern camera apps recognise the Wi-Fi format, but confirm with your own devices."]],
 related:["qr-code","barcode-scanner","vcard-gen","whatsapp-link"]
};

TOOL_DOCS["isbn-check"]={
 lead:"Check an ISBN-10 or ISBN-13 check digit and convert an ISBN-10 to ISBN-13, or a 978 ISBN-13 back to ISBN-10.",
 steps:["Enter an ISBN, hyphens optional.","Press Run."],
 tips:["A single transposed digit is usually caught by the check digit."],
 traps:["A valid check digit does not prove the book exists.","979 ISBN-13s have no ISBN-10 equivalent.","Input must be exactly 10 or 13 characters after cleaning."],
 cheat:[{t:"Check rules",c:["Type","Rule"],r:[["ISBN-10","weights 10 to 1, sum divisible by 11, last char may be X"],["ISBN-13","weights 1 and 3 alternate, sum divisible by 10"],["10 to 13","prefix 978 and recompute check digit"]]}],
 faq:[["Why is X allowed?","In ISBN-10 the check value 10 is written X."]],
 related:["barcode-scanner","modulo-calc","qr-code"]
};

TOOL_DOCS["whatsapp-fmt"]={
 lead:"Convert Markdown emphasis into WhatsApp's own markup so bold, strikethrough and code survive when pasted into a chat.",
 steps:["Paste Markdown text in Input.","Press Run.","Copy the result into WhatsApp."],
 tips:["Check the legend line the tool adds for WhatsApp's own symbols."],
 traps:["WhatsApp does not support headings, links text or lists as Markdown.","Nested or unbalanced markers may not convert as expected."],
 cheat:[{t:"Conversion",c:["Markdown","WhatsApp"],r:[["**bold**","*bold*"],["~~strike~~","~strike~"],["`code`","```code```"],["*italic*","_italic_"]]}],
 faq:[["Will WhatsApp render this?","Yes, WhatsApp uses asterisks, underscores, tildes and triple backticks."]],
 related:["whatsapp-link","whatsapp-mockup","caption-formatter","linkedin-fmt"]
};

/* ---------- Tags, health, time and widgets ---------- */
TOOL_DOCS["yt-tags"]={
 lead:"Extract every #hashtag from a video title and description, de-duplicate them, and build a comma-separated tag list checked against a 500-character limit.",
 steps:["Paste the title on the first line and the description below it.","Press Run.","Copy the comma-separated list into the upload form's tags field."],
 tips:["Hashtags are matched case-insensitively, so #Dbt and #dbt count once and the first spelling is kept."],
 traps:["If no #hashtag is found the tool says so, it does not invent tags.","The 500-character limit is the one this tool applies. Confirm current rules on YouTube.","The count includes the comma and space between tags."],
 cheat:[{t:"Output sections",c:["Section","Content"],r:[["Hashtags found","Unique tags with the # sign"],["Tags for the upload form","Names joined by comma and space"],["Limit check","Characters used out of 500"]]}],
 faq:[["Are non-English hashtags supported?","Yes, letters and digits in any script are matched."]],
 related:["yt-title","hashtags","caption-formatter","post-counter"]
};

TOOL_DOCS["pet-age"]={
 lead:"Convert a dog's or cat's age in years into human-equivalent years using a standard veterinary chart, and show a rough life stage.",
 steps:["Choose Species.","Enter Pet age in years.","Press Run."],
 tips:["Use half years such as 0.5 for puppies and kittens."],
 traps:["It is a rule of thumb. Breed and size change real ageing, and large dogs age faster.","The tool uses one chart for all dogs and one for all cats."],
 cheat:[{t:"Chart used",c:["Pet age","Human years"],r:[["Year 1","15"],["Year 2","24"],["Each later year (dog)","+5"],["Each later year (cat)","+4"]]},
  {t:"Life stage (human-equivalent)",c:["Human years","Stage"],r:[["under 15","Junior"],["15 to 44","Adult"],["45 to 69","Mature"],["70 and over","Senior"]]}],
 faq:[["Is this a veterinary opinion?","No, ask your vet about your own pet."]],
 related:["zodiac","chinese-zodiac","bmi","hydration"]
};

TOOL_DOCS["zodiac"]={
 lead:"Find the Western (tropical) zodiac sign and element for a birth date.",
 steps:["Enter the date as YYYY-MM-DD.","Press Run."],
 tips:["Use Chinese Zodiac for the year animal."],
 traps:["Signs are from the tropical system. The sidereal or Vedic sign can differ by about one sign.","Boundary dates move slightly between sources, the tool uses its own fixed table."],
 cheat:[{t:"Date ranges used",c:["Sign","Dates","Element"],r:[["Aries","Mar 21 to Apr 19","Fire"],["Taurus","Apr 20 to May 20","Earth"],["Gemini","May 21 to Jun 20","Air"],["Cancer","Jun 21 to Jul 22","Water"],["Leo","Jul 23 to Aug 22","Fire"],["Virgo","Aug 23 to Sep 22","Earth"],["Libra","Sep 23 to Oct 22","Air"],["Scorpio","Oct 23 to Nov 21","Water"],["Sagittarius","Nov 22 to Dec 21","Fire"],["Capricorn","Dec 22 to Jan 19","Earth"],["Aquarius","Jan 20 to Feb 18","Air"],["Pisces","Feb 19 to Mar 20","Water"]]}],
 faq:[["Does the birth time matter?","Not for the Sun sign, except on cusp days."]],
 related:["chinese-zodiac","pet-age","week-num","date-add"]
};

TOOL_DOCS["sleep-calc"]={
 lead:"Suggest bedtimes or wake times that line up with 90-minute sleep cycles, allowing about 14 minutes to fall asleep.",
 steps:["Choose a mode: I must wake at, or I am going to bed at.","Enter the time as HH:MM in 24-hour form.","Press Run to see options for 6, 5 and 4 cycles."],
 tips:["The 6-cycle option gives 9 hours in bed from the first calculation point, adjust to your own needs."],
 traps:["Real cycles vary by person and night, so this is a planning aid only.","The time must be 24-hour, such as 07:00."],
 cheat:[{t:"Cycles used",c:["Cycles","Sleep time"],r:[["6","9 h"],["5","7.5 h"],["4","6 h"]]}],
 faq:[["Why 14 minutes?","It is the tool's built-in allowance for falling asleep."]],
 related:["time-calc","hydration","tdee","world-clock"]
};

TOOL_DOCS["due-date"]={
 lead:"Estimate a due date as the last menstrual period plus 280 days (Naegele's rule), with today's gestational age and milestone dates.",
 steps:["Enter the first day of the last period as YYYY-MM-DD.","Press Run."],
 tips:["Use it for planning and bring the date to your clinician."],
 traps:["It is an estimate. A dating scan from a clinician is the authority.","It assumes a regular cycle."],
 cheat:[{t:"Milestones from LMP",c:["Milestone","Days from LMP"],r:[["End of first trimester (12 weeks)","84"],["Anatomy scan window (18 to 20 weeks)","126 to 140"],["Third trimester starts (28 weeks)","196"],["Estimated due date (40 weeks)","280"]]}],
 faq:[["Is this medical advice?","No."]],
 related:["date-add","week-num","countdown","sleep-calc"]
};

TOOL_DOCS["time-calc"]={
 lead:"Add or subtract two clock durations, or find the duration between two times, for shifts, timesheets and editing.",
 steps:["Choose Add, Subtract or Duration between.","Enter the First time and Second time as HH:MM.","Press Run."],
 tips:["The result is shown in hours and minutes and in decimal hours for timesheets."],
 traps:["Values are durations, not time-of-day with dates, so crossing midnight is just a larger number of hours.","Duration between returns the absolute gap."],
 cheat:[{t:"Examples",c:["Operation","Result"],r:[["01:30 + 02:45","4:15 (4.25 hours)"],["02:45 - 01:30","1:15 (1.25 hours)"],["Minutes to decimal","45 min = 0.75 h"]]}],
 faq:[["Can hours exceed 24?","Yes, up to three digits for hours."]],
 related:["business-days","timestamp","pace-calc","world-clock"]
};

TOOL_DOCS["coin-flip"]={
 lead:"Flip a fair coin many times with cryptographic randomness and see heads and tails counts, the heads share and the longest streak.",
 steps:["Enter the number of Flips.","Press Run."],
 tips:["Try 10 flips, then 10,000, to see how the share approaches 50 percent."],
 traps:["Flips are limited to 1 to 100,000.","Long streaks in small samples are normal."],
 cheat:[{t:"Probabilities",c:["Event","Chance"],r:[["One flip heads","50%"],["Two heads in a row","25%"],["Three heads in a row","12.5%"]]}],
 faq:[["Is it a fair coin?","Each flip uses one random bit from crypto.getRandomValues."]],
 related:["dice","random-num","random-picker","team-generator"]
};

TOOL_DOCS["hydration"]={
 lead:"Estimate a daily water target from body weight at about 35 ml per kilogram plus about 12 ml per minute of exercise.",
 steps:["Enter Weight (kg).","Enter Exercise (minutes per day).","Press Run."],
 tips:["Spread intake through the day."],
 traps:["Heat, illness and medical conditions change needs, and the formula is a rule of thumb.","Some fluid comes from food, so this is a target, not a requirement to drink exactly this."],
 cheat:[{t:"Formula",c:["Part","Amount"],r:[["Base","35 ml per kg"],["Exercise","12 ml per minute"],["One glass used","250 ml"]]}],
 faq:[["Is this medical advice?","No, ask a clinician if you have a condition affecting fluids."]],
 related:["tdee","macros","bmi","sleep-calc"]
};

TOOL_DOCS["macros"]={
 lead:"Split a daily calorie target into grams of protein, carbs and fat using a chosen template.",
 steps:["Enter Calories (kcal per day).","Pick a Template.","Press Run."],
 tips:["Get the calorie target from the Calorie (TDEE) tool."],
 traps:["Templates are percentage splits, not personal recommendations.","The per-meal line divides by three meals."],
 cheat:[{t:"Energy per gram",c:["Macro","kcal per g"],r:[["Protein","4"],["Carbs","4"],["Fat","9"]]},
  {t:"Templates (P / C / F %)",c:["Template","Split"],r:[["Balanced","30 / 40 / 30"],["High protein","40 / 30 / 30"],["Low carb","35 / 25 / 40"],["Keto","20 / 5 / 75"]]}],
 faq:[["Why is fat in fewer grams?","It has more than twice the energy per gram."]],
 related:["tdee","hydration","bmi","unit-price"]
};

TOOL_DOCS["stopwatch"]={
 lead:"A stopwatch with lap times and hundredths of a second that runs in this browser tab.",
 steps:["Press Start.","Press Lap to record a split.","Press Stop or Reset when done."],
 tips:["Laps are listed under the clock."],
 traps:["Reloading the page clears the time and laps.","Browsers can throttle background tabs, so keep the tab visible for precision."],
 cheat:[{t:"Buttons",c:["Button","Action"],r:[["Start / Stop","Begin or pause timing"],["Lap","Record the current time"],["Reset","Clear time and laps"]]}],
 faq:[["Does it run offline?","It runs in the tab, no uploads are involved."]],
 related:["countdown-timer","pomodoro-timer","time-calc","pace-calc"]
};

TOOL_DOCS["countdown-timer"]={
 lead:"Count down from a set number of minutes to zero, with a progress bar and a beep at the end.",
 steps:["Enter Minutes.","Press Start.","Wait for the beep, or press Reset."],
 tips:["Keep the tab audible so you hear the end signal."],
 traps:["Background tabs may be throttled, so look back near the end for anything critical.","Closing or reloading the tab loses the timer."],
 cheat:[{t:"Quick settings",c:["Minutes","Use"],r:[["5","Short break"],["25","Focus block"],["0.5","30 seconds"]]}],
 faq:[["Can I use fractions?","Yes, 0.5 is thirty seconds."]],
 related:["pomodoro-timer","stopwatch","countdown","time-calc"]
};

TOOL_DOCS["pomodoro-timer"]={
 lead:"Alternate 25 minutes of focus with 5-minute breaks, with a beep at each switch and a count of finished cycles.",
 steps:["Press Start to begin a focus block.","Work until the beep, then take the break.","Press Reset to stop and return to the start."],
 tips:["Decide your task before pressing Start."],
 traps:["A cycle counts only when a break finishes.","Durations are fixed at 25 and 5 minutes in this tool."],
 cheat:[{t:"Cycle",c:["Phase","Length"],r:[["Focus","25 min"],["Break","5 min"]]}],
 faq:[["Can I change the lengths?","Not in this tool."]],
 related:["countdown-timer","stopwatch","time-calc","sleep-calc"]
};

TOOL_DOCS["metronome"]={
 lead:"A metronome built on the browser's audio clock, from 40 to 208 BPM with an accented beat every four beats.",
 steps:["Move the tempo slider.","Press Start.","Press Stop to end."],
 tips:["Start slow and raise tempo gradually."],
 traps:["The accent is fixed at every 4 beats.","Your browser may require a click before it plays audio."],
 cheat:[{t:"BPM to interval",c:["BPM","Seconds per beat"],r:[["60","1.00"],["90","0.67"],["120","0.50"],["180","0.33"]]}],
 faq:[["Does it drift?","Beats are scheduled on the audio clock, so it should stay steady."]],
 related:["stopwatch","countdown-timer","noise-gen","pomodoro-timer"]
};

TOOL_DOCS["whatsapp-mockup"]={
 lead:"Turn lines of text into a WhatsApp-style chat image you can download as a PNG, for illustration and demos.",
 steps:["Write one message per line. Start a line with > for an outgoing message.","Use Name: message for a named incoming message.","Press Run and check the preview.","Press Download PNG."],
 tips:["Use fictional names in examples."],
 traps:["It is a mockup drawn on a canvas, not a real screenshot. Do not present it as a real conversation.","Blank lines are ignored."],
 cheat:[{t:"Line syntax",c:["Line","Result"],r:[["> On my way","Outgoing (green, right)"],["Asha: Hello","Incoming from Asha"]]}],
 faq:[["Is it uploaded?","It is drawn locally in your browser."]],
 related:["tweet-mockup","whatsapp-fmt","whatsapp-link","social-image-maker"]
};

TOOL_DOCS["scientific-calc"]={
 lead:"Evaluate a math expression with a built-in parser rather than eval, supporting powers, roots, trig, logs and constants.",
 steps:["Type an expression such as 2 + 3 * 4 ^ 2 - sqrt(81).","Press Run."],
 tips:["Use brackets to control order, ^ binds tighter than * and /."],
 traps:["Angles are in radians.","log is base 10 and ln is natural.","Results are rounded to 10 decimals."],
 cheat:[{t:"Supported",c:["Item","Meaning"],r:[["+ - * / ^","Arithmetic and power"],["sqrt(x)","Square root"],["sin cos tan","Radians"],["log(x) / ln(x)","Base 10 / natural"],["abs(x)","Absolute value"],["pi, e","Constants"]]}],
 faq:[["Can I use x and the division sign?","Yes, the multiplication and division symbols are accepted."]],
 related:["log-calc","quadratic","factorial-calc","modulo-calc"]
};

TOOL_DOCS["social-size-check"]={
 lead:"Enter image dimensions and see how well they fit this tool's target sizes for X, LinkedIn, Instagram, YouTube and link previews.",
 steps:["Type dimensions like 1200x628.","Press Run.","Read the verdict for each target."],
 tips:["Match the ratio first and resolution second."],
 traps:["A good fit needs a similar ratio and at least 80 percent of the target width.","Targets are the tool's own list, so confirm current sizes on each platform."],
 cheat:[{t:"Targets used",c:["Format","Size"],r:[["X post","1600 x 900"],["LinkedIn post","1200 x 627"],["Instagram square","1080 x 1080"],["Instagram portrait","1080 x 1350"],["YouTube thumbnail","1280 x 720"],["Open Graph","1200 x 630"]]}],
 faq:[["What separator works?","x or the multiplication sign."]],
 related:["social-sizer","social-canvas","resolution-calc","og-tags"]
};

TOOL_DOCS["social-image-maker"]={
 lead:"Compose a social image on a canvas: choose a size, add a photo and a headline band, then export a PNG.",
 steps:["Choose Canvas size and Headline band position.","Enter the Headline and Sub-line.","Load a photo using the image control.","Download the result."],
 tips:["Keep text short and high contrast.","Leave margin around the edges."],
 traps:["The canvas sizes are those listed in the dropdown and platforms can change theirs.","The image is processed in your browser."],
 cheat:[{t:"Canvas sizes offered",c:["Format","Size"],r:[["Open Graph","1200 x 630"],["Instagram square","1080 x 1080"],["Instagram portrait","1080 x 1350"],["X / Twitter","1600 x 900"],["YouTube thumbnail","1280 x 720"]]}],
 faq:[["Can I skip the band?","Yes, choose No band."]],
 related:["social-canvas","social-sizer","social-size-check","og-tags"]
};

TOOL_DOCS["heat-index"]={
 lead:"Compute the heat index from air temperature and relative humidity using the NOAA Rothfusz regression, with a category label.",
 steps:["Type temperature and humidity, for example 35, 60.","Choose the unit, C or F.","Press Run."],
 tips:["Shade and humidity both change how heat feels."],
 traps:["The regression is defined for about 80 F and above, below that the tool says the heat index is simply the air temperature.","Humidity is limited to 0 to 100."],
 cheat:[{t:"Categories used (heat index in F)",c:["Range","Category"],r:[["below 80","No heat stress expected"],["80 to 89","Caution"],["90 to 102","Extreme caution"],["103 to 124","Danger"],["125 and above","Extreme danger"]]}],
 faq:[["Which unit is the output?","Both F and C are shown."]],
 related:["wind-chill","dew-point","temp-convert","hydration"]
};

/* ---------- Weather, home, contacts and electronics ---------- */
TOOL_DOCS["wind-chill"]={
 lead:"Calculate how cold moving air feels using the NWS and Environment Canada wind-chill formula, with a frostbite note for very low values.",
 steps:["Type temperature and wind speed, for example -5, 30.","Choose units: C and km/h, or F and mph.","Press Run."],
 tips:["Use the value to decide on clothing, not as the real air temperature."],
 traps:["The formula applies at or below 50 F (10 C) with wind above 3 mph. Outside that, the tool says wind chill equals air temperature.","Both numbers must be separated by a comma or space."],
 cheat:[{t:"Frostbite notes used (wind chill in C)",c:["At or below","Note"],r:[["-10","Possible with prolonged exposure"],["-28","Possible within 10 to 30 minutes"],["-40","Within 10 minutes"],["-47","Within 5 minutes"],["-55","Within 2 minutes"]]}],
 faq:[["Does wind chill change the real temperature?","No, it describes heat loss from exposed skin."]],
 related:["heat-index","dew-point","temp-convert","hydration"]
};

TOOL_DOCS["dew-point"]={
 lead:"Find the dew point from air temperature and relative humidity with the Magnus formula, plus a comfort description and the spread between air and dew point.",
 steps:["Type temperature and humidity, for example 25, 60.","Choose C or F.","Press Run."],
 tips:["A small gap between air temperature and dew point means fog or condensation is close."],
 traps:["Humidity is limited to 1 to 100 percent.","Magnus coefficients are approximations that work best at everyday temperatures."],
 cheat:[{t:"Comfort bands used (dew point in C)",c:["Dew point","Feel"],r:[["below 10","Dry and comfortable"],["10 to 15","Comfortable for most"],["16 to 17","Slightly humid"],["18 to 20","Muggy"],["21 to 23","Very muggy"],["24 and above","Extremely humid"]]}],
 faq:[["What is the dew point?","The temperature at which air becomes saturated and condensation forms."]],
 related:["heat-index","wind-chill","temp-convert","hydration"]
};

TOOL_DOCS["paint-calc"]={
 lead:"Estimate paint for a room from its length, width and height in metres, number of coats and coverage per litre.",
 steps:["Type length, width, height in metres, such as 4, 3.5, 2.7.","Set Coats and Coverage per litre per coat.","Press Run."],
 tips:["Check coverage on the tin, since it varies by product and surface."],
 traps:["The tool deducts a fixed 15 percent of wall area for doors and windows.","Ceilings are shown as an add-on line, not included in the main total.","Primer, rough walls and big colour changes need more paint."],
 cheat:[{t:"Formulas",c:["Item","Formula"],r:[["Gross wall area","2 x (L + W) x H"],["Paintable area","gross x 0.85"],["Litres","area x coats / coverage"]]}],
 faq:[["Why does it round up?","Paint is sold in whole tins, so the tool suggests a rounded litre amount."]],
 related:["unit-price","fuel-cost","ratio-calc","resolution-calc"]
};

TOOL_DOCS["ics-gen"]={
 lead:"Create the text of an iCalendar (.ics) event from a title, times, location and description, which calendar apps can import.",
 steps:["Fill Event title, Location, Starts, Ends and Description.","Press Run.","Copy or download the output and save it as event.ics.","Open the file in your calendar app."],
 tips:["Title, start and end are required, location and description are optional."],
 traps:["Times are written as local floating times, exactly as entered, with no time zone attached.","Apps may treat floating times differently for attendees in other time zones."],
 cheat:[{t:"Key lines",c:["Line","Meaning"],r:[["BEGIN:VEVENT","Start of event"],["DTSTART / DTEND","Start and end, YYYYMMDDTHHMMSS"],["SUMMARY","Title"],["LOCATION","Place"],["DESCRIPTION","Notes"]]}],
 faq:[["Why is there a UID?","Each event needs a unique ID, the tool builds one from the current time."]],
 related:["vcard-gen","date-add","world-clock","meeting-planner"]
};

TOOL_DOCS["vcard-gen"]={
 lead:"Create a vCard (.vcf) contact from a name, organisation, job title, phone and email, ready to import on phones and mail apps.",
 steps:["Fill the contact fields. Name is required.","Press Run.","Copy the vCard block and save it as contact.vcf."],
 tips:["Paste the vCard block into the QR Code Generator to make a scan-to-save contact code."],
 traps:["The last word of the name is treated as the family name, so check names with several parts.","Only one phone number, typed as cell, is written.","Do not include the explanatory note when pasting into a QR generator."],
 cheat:[{t:"Fields written (vCard 3.0)",c:["Property","Source"],r:[["N / FN","Full name"],["ORG","Organisation"],["TITLE","Job title"],["TEL;TYPE=CELL","Phone"],["EMAIL","Email"]]}],
 faq:[["Is any data sent anywhere?","The tool only builds text from the fields you type."]],
 related:["qr-code","wifi-qr","ics-gen","whatsapp-link"]
};

TOOL_DOCS["og-preview"]={
 lead:"Paste a page's HTML to see which Open Graph and Twitter Card tags it has, which are missing, and whether title and description lengths are likely to be trimmed.",
 steps:["View the page source and copy its head HTML.","Paste it into Input.","Press Run.","Fix any tag marked missing or flagged with a warning."],
 tips:["The tool falls back to the page title and meta description when og tags are absent."],
 traps:["It reads pasted HTML only, it cannot fetch a live URL.","It matches double-quoted attributes only, so single-quoted tags may be reported missing.","Length warnings use the tool's own thresholds, around 95 characters for titles and 200 for descriptions."],
 cheat:[{t:"Tags checked",c:["Tag","Why it matters"],r:[["og:title","Share headline"],["og:description","Share summary"],["og:image","Preview picture, use an absolute https URL"],["og:url","Canonical page link"],["og:type","Content type"],["twitter:card","Card layout"]]}],
 faq:[["How do I generate missing tags?","Use the Open Graph / Social Meta Tag Generator."]],
 related:["og-tags","social-size-check","social-sizer","utm"]
};

TOOL_DOCS["gpa-calc"]={
 lead:"Calculate a credit-weighted GPA on the US 4.0 scale from lines of course, credits and grade, using letters or percentages.",
 steps:["Enter one line per course as: Course, credits, grade.","Use a letter such as B+ or a percentage such as 95.","Press Run."],
 tips:["Check your school's scale before quoting the result."],
 traps:["Each line needs all three parts or the tool shows an error naming the line.","Courses with the same name are counted separately.","Percentages convert with the table below, which may not match your institution."],
 cheat:[{t:"Letter scale used",c:["Grade","Points"],r:[["A+ / A","4.0"],["A-","3.7"],["B+","3.3"],["B","3.0"],["B-","2.7"],["C+","2.3"],["C","2.0"],["C-","1.7"],["D+","1.3"],["D","1.0"],["D-","0.7"],["F","0.0"]]},
  {t:"Percentage conversion used",c:["Percent","Points"],r:[["93 and above","4.0"],["90 to 92","3.7"],["87 to 89","3.3"],["83 to 86","3.0"],["80 to 82","2.7"],["77 to 79","2.3"],["73 to 76","2.0"],["70 to 72","1.7"],["67 to 69","1.3"],["65 to 66","1.0"],["below 65","0.0"]]}],
 faq:[["How is GPA computed?","Sum of credits times grade points, divided by total credits."]],
 related:["final-grade","weighted-avg","percentile","ielts-clb"]
};

TOOL_DOCS["matrix-calc"]={
 lead:"Add, subtract or multiply two matrices, or transpose, find the determinant or invert one matrix.",
 steps:["Write matrix A with rows on separate lines and values separated by semicolons.","For two-matrix operations, add a line with --- and write matrix B.","Choose the Operation.","Press Run."],
 tips:["Spaces or commas also separate values."],
 traps:["Multiplication needs A's columns to equal B's rows, otherwise it errors.","Add and subtract need identical sizes.","Determinant and inverse need a square matrix, and a singular matrix has no inverse."],
 cheat:[{t:"Operations",c:["Operation","Requirement"],r:[["A x B","cols(A) = rows(B)"],["A + B, A - B","same size"],["Transpose","any matrix"],["Determinant, inverse","square matrix"]]}],
 faq:[["How is the output shown?","Values are rounded to 4 decimals and tiny values print as 0."]],
 related:["scientific-calc","quadratic","fractions","gcd-lcm"]
};

TOOL_DOCS["ohms-law"]={
 lead:"Enter any two of voltage, current, resistance and power and get the other two from V = I x R and P = V x I.",
 steps:["Type two known values like V=12, I=2 or R=100, P=25.","Press Run.","Read V, I, R and P."],
 tips:["Compare the power result with the rating of the resistor, fuse or wire."],
 traps:["Use plain numbers in volts, amps, ohms and watts, without unit suffixes.","Fewer than two values gives an error, and more than two uses the first matching rule.","AC circuits with reactance need more than this DC-style relationship."],
 cheat:[{t:"Formulas",c:["Find","From"],r:[["V","I x R, P / I, sqrt(P x R)"],["I","V / R, P / V, sqrt(P / R)"],["R","V / I, V squared / P, P / I squared"],["P","V x I, I squared x R"]]}],
 faq:[["What do letters mean?","V volts, I amps, R ohms, P watts."]],
 related:["amps-kw","voltage-drop","resistor-code","electricity-cost"]
};

TOOL_DOCS["resistor-code"]={
 lead:"Decode a resistor's value and tolerance from its colour bands, for 4-band and 5-band resistors.",
 steps:["Type the colours in order from the first band, such as red violet brown gold.","Press Run."],
 tips:["Read with the tolerance band, gold or silver, on the right."],
 traps:["Only 4 or 5 bands are accepted. 6-band resistors are not supported.","Unknown colour names give an error.","Gold and silver are valid as multiplier or tolerance, but not as digits."],
 cheat:[{t:"Digit colours",c:["Colour","Digit"],r:[["black","0"],["brown","1"],["red","2"],["orange","3"],["yellow","4"],["green","5"],["blue","6"],["violet","7"],["grey","8"],["white","9"]]},
  {t:"Tolerance colours",c:["Colour","Tolerance"],r:[["brown","1%"],["red","2%"],["green","0.5%"],["blue","0.25%"],["violet","0.1%"],["grey","0.05%"],["gold","5%"],["silver","10%"]]}],
 faq:[["How are multipliers read?","The multiplier band is a power of ten, with gold as 0.1 and silver as 0.01."]],
 related:["ohms-law","awg-converter","voltage-drop","amps-kw"]
};

TOOL_DOCS["team-generator"]={
 lead:"Shuffle a list of names into a chosen number of teams, dealt round-robin so team sizes stay as even as possible.",
 steps:["Enter one name per line.","Set Teams (2 to 20).","Press Run.","Press Run again to reshuffle."],
 tips:["Copy the result into chat before you reshuffle."],
 traps:["You need at least as many names as teams.","The shuffle uses Math.random, which is fine for classrooms and games but not for anything security related.","Blank lines are removed."],
 cheat:[{t:"Sizes",c:["Names","Teams","Team sizes"],r:[["10","2","5, 5"],["10","3","4, 3, 3"],["11","4","3, 3, 3, 2"]]}],
 faq:[["Why round-robin?","Dealing one at a time keeps sizes balanced."]],
 related:["random-picker","random-num","dice","coin-flip"]
};

TOOL_DOCS["whatsapp-link"]={
 lead:"Build a wa.me click-to-chat link with a phone number and a pre-filled message.",
 steps:["Enter the phone number with country code in the Phone field.","Type the pre-filled message in Input, or leave it empty.","Press Run and copy the link."],
 tips:["Use it in bios, buttons and QR codes."],
 traps:["Digits only, with country code and no plus sign. The tool strips other characters and needs at least 8 digits.","The visitor still has to press send.","The message is URL-encoded in the link."],
 cheat:[{t:"Link format",c:["Part","Example"],r:[["Base","https://wa.me/919876543210"],["With message","?text=Hello%20there"]]}],
 faq:[["Do I need an API key?","No, wa.me is a plain link format."]],
 related:["whatsapp-fmt","whatsapp-mockup","qr-code","utm"]
};

/* ---------- Scanner, electrical, science and planning ---------- */
TOOL_DOCS["barcode-scanner"]={
 lead:"Scan a QR code, EAN, UPC or Code 128 barcode with the camera or from an image file, decoded by the browser's own BarcodeDetector so the image stays on your device.",
 steps:["Press Start camera and allow access, or choose Scan an image.","Point the camera at the code, or pick a file that contains it.","Read the decoded text shown below."],
 tips:["Good light and a flat, steady code scan fastest.","For an image, crop close to the code."],
 traps:["It needs a browser with BarcodeDetector, such as Chrome, Edge or Android Chrome. Others show a message instead.","Camera access requires your permission, and works only on a secure page.","A decoded barcode is just its number or text, the tool does not look up a product."],
 cheat:[{t:"Formats the description names",c:["Format","Typical use"],r:[["QR code","URLs, Wi-Fi, contacts"],["EAN","Retail products"],["UPC","Retail products, North America"],["Code 128","Shipping and logistics labels"]]}],
 faq:[["Why does nothing happen?","Check that your browser supports BarcodeDetector and that camera permission was granted."]],
 related:["qr-code","wifi-qr","isbn-check","vcard-gen"]
};

TOOL_DOCS["final-grade"]={
 lead:"Work out what you must average on the remaining coursework to reach a target grade, and see outcomes for every final score in steps of ten.",
 steps:["Enter Current grade (%).","Enter Course weight already decided (%).","Enter Target grade (%).","Press Run."],
 tips:["If the final and other remaining work have different weights, run it once per piece."],
 traps:["Decided weight must be between 1 and 99.","It tells you if the target is already secured or not reachable."],
 cheat:[{t:"Formula",c:["Item","Formula"],r:[["Needed score","(target - current x decided) / remaining"],["Final grade","current x decided + score x remaining"]]},
  {t:"Example",c:["Current","Decided","Target","Needed"],r:[["88%","70%","90%","94.0%"]]}],
 faq:[["Is the current grade the grade so far?","Yes, the average over the work already decided."]],
 related:["gpa-calc","weighted-avg","percentile","ratio-calc"]
};

TOOL_DOCS["voltage-drop"]={
 lead:"Estimate voltage lost along a cable run from supply voltage, load current, one-way length, cable size and conductor, against common 3 and 5 percent design limits.",
 steps:["Enter Supply voltage, Load current and One-way run length.","Choose Cable size, Conductor and System.","Press Run."],
 tips:["The tool also shows the drop for one cable size up."],
 traps:["It is a resistive calculation only and ignores reactance, so use manufacturer tables for large three-phase feeders.","The 3 and 5 percent figures are common design guidance, not your local code.","Length is one-way, the tool doubles it for single-phase."],
 cheat:[{t:"Formula",c:["System","Voltage drop"],r:[["Single-phase or DC","2 x L x I x rho / A"],["Three-phase","sqrt(3) x L x I x rho / A"]]},
  {t:"Resistivity used",c:["Conductor","rho (ohm mm2 per m)"],r:[["Copper","0.0175"],["Aluminium","0.0282"]]}],
 faq:[["Which cable sizes are offered?","1.5, 2.5, 4, 6, 10, 16, 25, 35 and 50 mm2."]],
 related:["awg-converter","amps-kw","ohms-law","electricity-cost"]
};

TOOL_DOCS["awg-converter"]={
 lead:"Convert American Wire Gauge sizes to diameter in mm and inches, cross-section in mm2, DC resistance per kilometre, and the nearest metric size.",
 steps:["Enter one AWG size per line, such as 12, 0, 00 or 4/0.","Press Run."],
 tips:["Sizes 1/0, 2/0, 3/0 and 4/0 may also be written 0, 00, 000 and 0000."],
 traps:["Resistance is solid-conductor DC at 20 C, stranding, temperature and skin effect raise it in use.","Ampacity is deliberately not shown.","The accepted range is 4/0 to 40."],
 cheat:[{t:"Formula used",c:["Item","Formula"],r:[["Diameter (in)","0.005 x 92^((36 - n) / 39)"],["Diameter (mm)","inches x 25.4"],["Copper resistivity","0.01724 ohm mm2 per m"],["Aluminium resistivity","0.02826 ohm mm2 per m"]]}],
 faq:[["Why is a bigger AWG number a thinner wire?","The gauge counts drawing steps, so more steps make thinner wire."]],
 related:["voltage-drop","amps-kw","ohms-law","resistor-code"]
};

TOOL_DOCS["amps-kw"]={
 lead:"Convert between current in amps and power in kW for DC, single-phase and three-phase circuits using voltage and power factor.",
 steps:["Choose whether you know power (kW) or current (amps), and enter the value.","Enter Voltage and pick the System.","Set Power factor for AC.","Press Run."],
 tips:["For three-phase, use the line-to-line voltage."],
 traps:["Size breakers and cables from the equipment's rated current, not from this conversion alone.","Motors draw more at start-up.","Power factor applies to AC only and must be between 0.1 and 1."],
 cheat:[{t:"Formulas (kW)",c:["System","Formula"],r:[["DC","V x A / 1000"],["Single-phase AC","V x A x pf / 1000"],["Three-phase AC","sqrt(3) x V x A x pf / 1000"]]}],
 faq:[["What power factor if I do not know it?","The tool defaults to 0.85, replace it with the equipment rating."]],
 related:["ohms-law","voltage-drop","awg-converter","electricity-cost"]
};

TOOL_DOCS["projectile"]={
 lead:"Compute flight time, range, peak height and impact speed for a launched object using standard projectile equations without air resistance.",
 steps:["Enter Launch speed (m/s), Launch angle (degrees) and Launch height (m).","Press Run."],
 tips:["For a launch from the ground, 45 degrees gives the longest range."],
 traps:["Air resistance is ignored, so real light or fast objects fall short.","Angle must be between 0 and 90 degrees and speed must be positive."],
 cheat:[{t:"Constants and formulas",c:["Item","Value"],r:[["g","9.80665 m/s2"],["Components","vx = v cos a, vy = v sin a"],["Peak height","h + vy^2 / 2g"]]}],
 faq:[["Is impact speed the same as launch speed?","Only when launch and landing heights match."]],
 related:["quadratic","scientific-calc","log-calc","ph-calc"]
};

TOOL_DOCS["ph-calc"]={
 lead:"Convert between pH, pOH and hydrogen-ion concentration at 25 C, using pH + pOH = 14.",
 steps:["Choose what you know: [H+], pOH or pH.","Enter the value.","Press Run."],
 tips:["Enter [H+] in mol/L, for example 0.001 for pH 3."],
 traps:["The relation pH + pOH = 14 holds at 25 C and the neutral point shifts with temperature.","[H+] must be positive."],
 cheat:[{t:"Relations",c:["Item","Formula"],r:[["pH","-log10 [H+]"],["pOH","14 - pH"],["[OH-]","10^(-pOH)"]]},
  {t:"Reading pH",c:["pH","Meaning"],r:[["below 6.5","Acidic"],["6.5 to 7.5","Essentially neutral"],["above 7.5","Alkaline"]]}],
 faq:[["Does it handle weak acids?","No, it converts between given values only."]],
 related:["molar-mass","log-calc","scientific-calc","temp-convert"]
};

TOOL_DOCS["molar-mass"]={
 lead:"Compute the molar mass of a chemical formula from standard atomic weights, with brackets, subscripts, hydrates and a per-element breakdown.",
 steps:["Type a formula such as C6H12O6, Ca(OH)2 or CuSO4.5H2O.","Press Run."],
 tips:["Use a dot or the middle dot to separate a hydrate."],
 traps:["Only elements in the tool's built-in table are supported, others give an error.","Element symbols are case sensitive, Co is cobalt and CO is carbon and oxygen.","Atomic weights are rounded values."],
 cheat:[{t:"Atomic weights used",c:["Element","g/mol"],r:[["H","1.008"],["C","12.011"],["N","14.007"],["O","15.999"],["Na","22.99"],["S","32.06"],["Cl","35.45"],["Ca","40.078"],["Fe","55.845"],["Cu","63.546"]]}],
 faq:[["Is the unit g/mol?","Yes."]],
 related:["ph-calc","scientific-calc","ratio-calc","proportion"]
};

TOOL_DOCS["flashcard-maker"]={
 lead:"Turn lines of question :: answer into an Anki-importable TSV, a numbered question sheet and a separate answer list for self-testing.",
 steps:["Write one card per line as Question :: Answer.","Press Run.","Copy the TSV section into a file named cards.tsv and import it into Anki.","Use the sheet and answers sections for paper practice."],
 tips:["Keep each card to one fact."],
 traps:["Lines without a separator are skipped.","Tabs and a spaced pipe also work as separators, so avoid them inside questions.","Only the first separator splits, later text stays in the answer."],
 cheat:[{t:"Separators accepted",c:["Separator","Example"],r:[["::","Question :: Answer"],["Tab","Question [tab] Answer"],["Spaced pipe","Question | Answer"]]}],
 faq:[["What fields does Anki get?","Front and Back, tab separated."]],
 related:["team-generator","random-picker","text-counters","number-sorter"]
};

TOOL_DOCS["meeting-planner"]={
 lead:"Show one meeting time, entered in UTC, in several time zones with the correct date and daylight saving, so you can see who gets an unsocial hour.",
 steps:["Set Meeting time (UTC).","Select one or more time zones, using Ctrl or Cmd for several.","Press Run."],
 tips:["Look for any line between 22:00 and 07:00 local, as the tool notes."],
 traps:["The time you type is treated as UTC, not your local time.","Zones are limited to the list in the dropdown."],
 cheat:[{t:"Zones offered",c:["Label","Zone ID"],r:[["India (IST)","Asia/Kolkata"],["London","Europe/London"],["Berlin / Paris","Europe/Berlin"],["New York","America/New_York"],["Chicago","America/Chicago"],["Los Angeles","America/Los_Angeles"],["Singapore","Asia/Singapore"],["Tokyo","Asia/Tokyo"],["Sydney","Australia/Sydney"],["Dubai","Asia/Dubai"]]}],
 faq:[["Is daylight saving included?","Yes, it uses the browser's time zone database for that date."]],
 related:["world-clock","ics-gen","time-calc","date-add"]
};

/* ---------- Games, generators, math and canvases ---------- */
TOOL_DOCS["bingo-card"]={
 lead:"Deal a fresh 5x5 bingo card with the standard 75-ball column ranges and a free centre square.",
 steps:["Press Run to deal a card.","Press Run again for each additional player's card.","Copy or print the card."],
 tips:["Run once per player, since every card is different."],
 traps:["Numbers are drawn with Math.random, which is fine for games.","The output is plain text, not a formatted printable card."],
 cheat:[{t:"Columns and ranges",c:["Letter","Numbers"],r:[["B","1 to 15"],["I","16 to 30"],["N","31 to 45 (centre is FREE)"],["G","46 to 60"],["O","61 to 75"]]}],
 faq:[["Can a number repeat on a card?","No, each column draws without repeats."]],
 related:["random-num","dice","random-picker","team-generator"]
};

TOOL_DOCS["dead-pixel"]={
 lead:"Fill the panel with flat colours so a dead or stuck pixel stands out against the uniform background.",
 steps:["Click the colour panel or press Next colour to step through colours.","Press Full screen for the cleanest view.","Look for any dot that differs from the rest of the screen."],
 tips:["Clean the screen first, since dust looks like a dead pixel."],
 traps:["A dead pixel stays dark on bright colours, a stuck pixel keeps one colour throughout.","The test shows only the screen you are using, and browser zoom or scaling can hide small defects."],
 cheat:[{t:"What to look for",c:["Colour on screen","What it reveals"],r:[["Black","Stuck bright pixels"],["White","Dead dark pixels"],["Red, green, blue","Stuck sub-pixels"]]}],
 faq:[["Can software fix a stuck pixel?","This tool only detects them."]],
 related:["resolution-calc","social-size-check","stopwatch","noise-gen"]
};

TOOL_DOCS["number-sorter"]={
 lead:"Sort numbers found in pasted text in true numeric order with summary statistics, or generate an integer range with a step.",
 steps:["Choose Mode: sort or range.","For sorting, paste text containing numbers, and tick Sort descending if needed.","For a range, set Range from, Range to and Step.","Press Run."],
 tips:["Numbers are pulled out of any surrounding text, so you can paste messy lists."],
 traps:["Negative signs and decimals are read, but thousands separators are not, so 1,000 becomes 1 and 0.","A range is capped at 10,000 numbers, and step is always treated as a positive whole number.","Range values are whole numbers only."],
 cheat:[{t:"Statistics shown",c:["Stat","Note"],r:[["Count, Min, Max","Of all numbers found"],["Sum, Mean","Mean has up to 4 decimals"],["Median","Average of the two middle values for even counts"]]}],
 faq:[["Can the range count down?","Yes, if From is larger than To."]],
 related:["percentile","stats-calc","random-num","weighted-avg"]
};

TOOL_DOCS["random-values"]={
 lead:"Generate small random values of one type: hex or binary strings, bytes, decimals, fractions, letters, words, IPv4 addresses, dates, times or primes.",
 steps:["Choose a Type.","Set How many (1 to 100).","For hex or binary, set the length.","Press Run."],
 tips:["Use it for test data and examples."],
 traps:["It uses Math.random, so do not use it for keys, tokens or passwords.","Dates fall in a fixed ten-year window starting in 2020, primes are below 100,000, and decimals are between 0 and 1000.","IP addresses are random and may be private, reserved or in use."],
 cheat:[{t:"Types and ranges",c:["Type","Range"],r:[["Byte","0 to 255"],["Decimal","0.00 to 1000.00"],["Fraction","numerator below denominator, denominator 2 to 99"],["Hex / binary length","1 to 256"],["Prime","up to 100,000"]]}],
 faq:[["Where can I get secure random values?","Use Password Generator or Random Number Generator, which use the cryptographic source."]],
 related:["random-num","random-generator","password","name-gen"]
};

TOOL_DOCS["random-generator"]={
 lead:"Generate invented names from local word lists across twelve categories, such as usernames, business names, codenames and fictional cities.",
 steps:["Choose a Category.","Set How many (1 to 50).","Press Run and copy the names you like."],
 tips:["Generate a long list and shortlist rather than expecting a perfect first result."],
 traps:["Names are random combinations, so check trademark and handle availability before real use.","Word lists are small, so repeats are likely in large batches."],
 cheat:[{t:"Categories",c:["Category","Example kind"],r:[["Usernames","Handles"],["Business, Startup, Product","Brand-style names"],["Team, Band","Group names"],["Fantasy, Pet","Character names"],["Project codenames","Project plus a noun"],["Fictional cities, Restaurants, Book titles","Creative names"]]}],
 faq:[["Is anything checked against real brands?","No."]],
 related:["name-gen","random-values","hashtags","team-generator"]
};

TOOL_DOCS["chinese-zodiac"]={
 lead:"Find the Chinese zodiac animal and element for a birth year, from the 12-year animal cycle and 10-year element cycle.",
 steps:["Enter a birth year between 1900 and 2100.","Press Run."],
 tips:["For January or early February births, use the previous year."],
 traps:["The zodiac year starts at Lunar New Year, not 1 January. The tool shows the previous year's sign as an edge case but does not know the exact date.","The traits text is traditional folklore, not science."],
 cheat:[{t:"Animal cycle",c:["Animal","Example years"],r:[["Rat","1996, 2008, 2020"],["Ox","1997, 2009, 2021"],["Tiger","1998, 2010, 2022"],["Rabbit","1999, 2011, 2023"],["Dragon","2000, 2012, 2024"],["Snake","2001, 2013, 2025"],["Horse","2002, 2014, 2026"],["Goat","2003, 2015, 2027"],["Monkey","2004, 2016, 2028"],["Rooster","2005, 2017, 2029"],["Dog","2006, 2018, 2030"],["Pig","2007, 2019, 2031"]]}],
 faq:[["How are elements assigned?","Each element covers two consecutive years in the order Wood, Fire, Earth, Metal, Water."]],
 related:["zodiac","pet-age","date-add","week-num"]
};

TOOL_DOCS["ielts-clb"]={
 lead:"Convert an IELTS band score to a Canadian Language Benchmark level, or the reverse, for each of the four skills.",
 steps:["Choose the Skill.","Enter an IELTS band score, or tick the CLB box and enter a CLB level from 4 to 10.","Press Run."],
 tips:["Convert each skill separately, since the tables differ."],
 traps:["Always confirm against the current official table before filing any application, as the tool itself advises.","Scores below the CLB 4 row are reported as below the table.","Programmes set their own per-skill minimums."],
 cheat:[{t:"IELTS band for each CLB level (tool's table)",c:["CLB","Listening","Reading","Writing","Speaking"],r:[["10","8.5 to 9.0","8.0 to 9.0","7.5 to 9.0","7.5 to 9.0"],["9","8.0","7.0 to 7.5","7.0","7.0"],["8","7.5","6.5","6.5","6.5"],["7","6.0 to 7.0","6.0","6.0","6.0"],["6","5.5","5.0 to 5.5","5.5","5.5"],["5","5.0","4.0 to 4.5","5.0","5.0"],["4","4.5","3.5","4.0","4.0"]]}],
 faq:[["Why does listening differ from reading?","Each skill has its own published equivalency."]],
 related:["gpa-calc","final-grade","percentile","date-add"]
};

TOOL_DOCS["multi-url-opener"]={
 lead:"Open a list of URLs, one per line, each in its own browser tab.",
 steps:["Paste one URL per line.","Press Run.","Allow popups for this page if your browser blocks some tabs."],
 tips:["Lines without http or https get https added."],
 traps:["Browsers limit how many tabs one click can open and popup blockers vary, so some may be blocked.","The tool attempts at most 20 URLs per run.","Only open links you trust."],
 cheat:[{t:"Behaviour",c:["Item","Detail"],r:[["Input","One URL per line"],["Missing scheme","https:// is added"],["Maximum per run","20"],["Result line","Attempted vs accepted tab count"]]}],
 faq:[["Why were only some tabs opened?","Your browser's popup blocker stopped the rest."]],
 related:["utm","qr-code","url-codec","url-parse"]
};

TOOL_DOCS["youtube-deferred"]={
 lead:"A placeholder explaining why the YouTube thumbnail grabber and looper are not built into this hub, with the first-party alternatives.",
 steps:["Press Run to read the explanation.","Use YouTube's own player options instead, as the tool describes."],
 tips:["For YouTube text checks, use YouTube Title Checker and YouTube Tags Extractor."],
 traps:["This entry does not process anything, it only returns an explanation.","The tool states that thumbnails live on YouTube's CDN under YouTube's terms."],
 cheat:[{t:"Deferred and alternatives",c:["Job","Where to do it"],r:[["Loop a video","The player's own Loop option"],["Get a thumbnail","From the watch page itself"],["Check a title","YouTube Title Checker here"],["Extract tags","YouTube Tags Extractor here"]]}],
 faq:[["Will these be added later?","The page says they are deferred on purpose, for privacy reasons."]],
 related:["yt-title","yt-tags","social-sizer","og-tags"]
};

TOOL_DOCS["resolution-calc"]={
 lead:"Calculate megapixels, simplified aspect ratio, total pixels and optional pixel density (PPI) from a width, height and screen diagonal.",
 steps:["Enter Width and Height in pixels.","Optionally enter the Diagonal in inches.","Press Run."],
 tips:["Use the aspect ratio line to resize images without distortion."],
 traps:["PPI needs the diagonal in inches, leave it empty or zero to skip.","Rounding applies to width and height when finding the ratio."],
 cheat:[{t:"Common resolutions",c:["Name","Pixels","Ratio"],r:[["HD","1280 x 720","16:9"],["Full HD","1920 x 1080","16:9"],["QHD","2560 x 1440","16:9"],["4K UHD","3840 x 2160","16:9"]]}],
 faq:[["How is PPI computed?","Diagonal pixels divided by diagonal inches."]],
 related:["ratio-calc","social-size-check","social-sizer","dead-pixel"]
};

TOOL_DOCS["factorial-calc"]={
 lead:"Compute n factorial exactly with big integers, with its digit count and number of trailing zeros.",
 steps:["Enter a non-negative whole number up to 5000.","Press Run."],
 tips:["Trailing zeros are the count of factors of 5 in n!."],
 traps:["Above 5000 the tool refuses because the output is unreadably long.","Negative numbers and decimals are not accepted."],
 cheat:[{t:"Small factorials",c:["n","n!"],r:[["0","1"],["5","120"],["10","3,628,800"],["15","1,307,674,368,000"],["20","2,432,902,008,176,640,000"]]}],
 faq:[["Why is 0! equal to 1?","By convention, which keeps combinatorics formulas consistent."]],
 related:["prime-check","gcd-lcm","scientific-calc","modulo-calc"]
};

TOOL_DOCS["log-calc"]={
 lead:"Compute a logarithm in any base, with ln, log2 and log10 and the change-of-base working shown.",
 steps:["Enter the Value (x) and Base (b).","Press Run."],
 tips:["Use the base 2 result to find how many bits a number needs."],
 traps:["The value must be above 0, and the base must be above 0 and not 1.","Results show up to 8 decimals."],
 cheat:[{t:"Identities",c:["Rule","Meaning"],r:[["log_b(x) = ln x / ln b","Change of base"],["log_b(xy) = log_b x + log_b y","Product rule"],["log_b(x^k) = k log_b x","Power rule"],["log_b(b) = 1","Base value"]]}],
 faq:[["What do ln and log mean?","ln is base e, log10 is base 10, and log2 is base 2."]],
 related:["scientific-calc","ph-calc","factorial-calc","modulo-calc"]
};

TOOL_DOCS["modulo-calc"]={
 lead:"Show the mathematical modulo and the programming remainder side by side, with both quotients, so negative numbers stop being surprising.",
 steps:["Enter the Dividend (a) and Divisor (b).","Press Run."],
 tips:["Use the mathematical modulo for clocks, wrap-around indexes and hashing."],
 traps:["The divisor cannot be zero.","They differ when a is negative: -17 mod 5 is 3, but -17 % 5 is -2 in JavaScript, C and Java.","Python's % follows the mathematical definition, as the tool notes."],
 cheat:[{t:"Example with a = -17, b = 5",c:["Kind","Result","Quotient"],r:[["Mathematical modulo","3","-4 (floor)"],["Programming remainder","-2","-3 (truncated)"]]}],
 faq:[["Do decimals work?","Yes, the inputs accept decimal values."]],
 related:["gcd-lcm","prime-check","isbn-check","scientific-calc"]
};

TOOL_DOCS["working-days"]={
 lead:"Count business days between two dates, skipping weekends and any holidays you list, with weekend and holiday counts.",
 steps:["Type: start | end | holidays, for example 2026-12-01 | 2026-12-31 | 2026-12-25.","Holidays are optional and comma separated.","Press Run."],
 tips:["List local public holidays in the third part."],
 traps:["Both start and end dates are inclusive.","If end is before start, the dates are swapped.","Only Saturday and Sunday are weekends, and a holiday on a weekend is not counted twice."],
 cheat:[{t:"Result lines",c:["Line","Meaning"],r:[["Total days","Calendar days in the span"],["Working days","Weekdays that are not holidays"],["Weekend days","Saturdays and Sundays"],["Holidays on weekdays","Listed holidays on Monday to Friday"]]}],
 faq:[["How do I add days instead?","Use Business Days Adder."]],
 related:["business-days","date-add","countdown","week-num"]
};

TOOL_DOCS["noise-gen"]={
 lead:"Generate white, pink or brown noise on your device and save it as a WAV file, for focus, sleep or testing.",
 steps:["Choose a Noise type.","Set Length in seconds (1 to 300).","Press Run, then play or download the audio."],
 tips:["Keep the volume low and test before sleeping to it."],
 traps:["Long files take a moment to render and are larger.","It uses Math.random, which is fine for ambient sound."],
 cheat:[{t:"Noise types",c:["Type","Character"],r:[["White","Equal energy per Hz, hiss"],["Pink","Equal energy per octave, rain-like"],["Brown","Deep rumble"]]}],
 faq:[["Is the audio uploaded?","The tool says it renders on this device."]],
 related:["metronome","stopwatch","pomodoro-timer","countdown-timer"]
};

TOOL_DOCS["social-canvas"]={
 lead:"Compose a social image on a canvas at a chosen platform size, with a cover-fitted photo, a headline band and an optional safe-area guide.",
 steps:["Choose Canvas size and Headline band.","Enter the Headline and any other text fields.","Load your photo.","Download the image."],
 tips:["Turn on the safe-area guide to keep text clear of profile pictures and overlays."],
 traps:["Platforms change recommended sizes, so confirm on the platform.","Photos are cover-fitted, so edges may be cropped."],
 cheat:[{t:"Canvas sizes offered",c:["Format","Size"],r:[["Instagram post","1080 x 1080"],["Instagram story","1080 x 1920"],["X post","1600 x 900"],["X header","1500 x 500"],["LinkedIn post","1200 x 627"],["LinkedIn banner","1584 x 396"],["YouTube thumbnail","1280 x 720"],["YouTube banner","2560 x 1440"],["Open Graph","1200 x 630"]]}],
 faq:[["How is it different from Social Image Maker?","It offers more sizes and a safe-area guide."]],
 related:["social-image-maker","social-sizer","social-size-check","og-tags"]
};

TOOL_DOCS["caption-formatter"]={
 lead:"Tidy a social caption: keep blank lines from collapsing, gather hashtags into a block at the end, strip trailing spaces and see character counts.",
 steps:["Paste the caption.","Press Run.","Copy the section under Formatted caption."],
 tips:["For X and Threads, which keep real blank lines, paste your original text instead, as the tool notes."],
 traps:["Blank lines are filled with an invisible character (U+2800) to survive Instagram and LinkedIn.","Hashtags are removed from the body and moved to the end, so check the flow of the text.","Duplicate hashtags are removed, case insensitively."],
 cheat:[{t:"What changes",c:["Part","Result"],r:[["Blank lines","Filled with an invisible character"],["Hashtags","Unique, grouped at the end"],["Trailing spaces","Removed"],["3 or more newlines","Reduced to 2"]]}],
 faq:[["Why not use plain blank lines?","Some apps collapse empty lines, the invisible filler stops that."]],
 related:["hashtags","post-counter","linkedin-fmt","thread-splitter"]
};
