"use strict";
TOOLS.push(
__lt("business-and-finance/iban-check",{id:"iban-check",cat:"Business & Finance",name:"IBAN Validator",desc:"Check an IBAN's structure and mod-97 checksum, and read its country, bank and account parts. Catches the transposed digit before a payment bounces — the maths runs locally, and you should never paste a live IBAN into any website you do not trust, including this one: use a test IBAN."},["sample","run"]),
__lt("developer/luhn-check",{id:"luhn-check",cat:"Developer",name:"Card Number Checker (Luhn)",desc:"Validate a card number's Luhn check digit and detect the network from its prefix — for testing payment forms with test numbers. Never type a real card number into any website, including this one; use your processor's published test cards."},["sample","run"]),
__lt("data-and-formats/csv-xml",{id:"csv-xml",cat:"Data & Formats",name:"CSV → XML",desc:"Turn CSV into XML — one element per row, columns as child elements, with a root and row element name you choose. For feeding the legacy system that still only speaks XML."},["sample","extras","run"]),
__lt("data-and-formats/md-csv",{id:"md-csv",cat:"Data & Formats",name:"Markdown Table → CSV",desc:"Extract a Markdown table back into CSV — for the table someone pasted into a doc or a README that you now need in a spreadsheet or a warehouse."},["sample","run"]),
__lt("developer/json-rust",{id:"json-rust",cat:"Developer",name:"JSON → Rust Structs",desc:"Infer serde-ready Rust structs from a JSON sample — nested objects become their own structs, arrays take their element type, and nulls become Option fields. The Rust twin of the JSON → Go / TypeScript converters."},["sample","run"]),
__lt("text/braille",{id:"braille",cat:"Text",name:"Braille Translator",desc:"Convert text to Unicode Braille patterns (English grade-1: letters, digits with the number sign, common punctuation) and back again — for learning the cell patterns, checking signage text, and accessibility demos."},["sample","run"]),
__lt("utilities/heat-index",{id:"heat-index",cat:"Utilities",name:"Heat Index Calculator",desc:"How hot it actually feels: air temperature plus humidity through the NOAA Rothfusz regression — the number behind heat warnings. Type “temperature, humidity %” and pick the unit."},["sample","extras","run"]),
__lt("utilities/wind-chill",{id:"wind-chill",cat:"Utilities",name:"Wind Chill Calculator",desc:"How cold moving air makes it feel — the NWS / Environment Canada wind-chill formula used in official forecasts. Type “temperature, wind speed” and pick the units."},["sample","extras","run"]),
__lt("utilities/dew-point",{id:"dew-point",cat:"Utilities",name:"Dew Point Calculator",desc:"The temperature at which air saturates and condensation forms — from temperature and relative humidity, via the Magnus formula. The number that decides fog, dew, and whether a cold pipe sweats."},["sample","extras","run"]),
__lt("design/ppi-calc",{id:"ppi-calc",cat:"Design",name:"Screen PPI Calculator",desc:"Pixels per inch and the physical size of a screen from its resolution and diagonal — the sharpness number behind every monitor and phone comparison. Type “1920x1080, 27”."},["sample","run"]),
__lt("utilities/paint-calc",{id:"paint-calc",cat:"Utilities",name:"Paint Calculator",desc:"How much paint a room needs: type “length, width, height” in metres, set coats and coverage, and get wall area (less a standard allowance for doors and windows) and the litres to buy."},["sample","extras","run"]),
__lt("utilities/ics-gen",{id:"ics-gen",cat:"Utilities",name:"Calendar Event (.ics) Generator",desc:"Fill in an event and get a standard iCalendar (.ics) file's contents — copy it, save it as event.ics, and any calendar app (Google, Outlook, Apple) imports it. The format every 'Add to calendar' button is built on."},["noInput","extras","run"]),
__lt("utilities/vcard-gen",{id:"vcard-gen",cat:"Utilities",name:"vCard Contact Generator",desc:"Turn a name, phone, email and organisation into a vCard (.vcf) — the universal contact format phones import directly. Save the output as a .vcf, or paste it into a QR generator to make a scan-my-contact code."},["noInput","extras","run"])
);
TOOLS.push(
__lt("developer/docker-run-compose",{id:"docker-run-compose",cat:"Developer",name:"Docker Run → Compose Converter",desc:"Turn a docker run command into a docker-compose.yml service — ports, env, volumes, restart policy, networks and the command all carried across. Paste the run command you found in a README and get the Compose file you actually keep."},["sample","run"]),
__lt("social-and-marketing/og-preview",{id:"og-preview",cat:"Social & Marketing",name:"Open Graph Preview Checker",desc:"Paste a page's HTML and see exactly which Open Graph and Twitter Card tags it carries, which are missing, and whether the lengths will survive a share sheet. Live URL fetching needs a server, so this works on the HTML you paste — view-source on any page and bring it here."},["sample","run"]),
__lt("utilities/gpa-calc",{id:"gpa-calc",cat:"Utilities",name:"GPA Calculator",desc:"Weighted GPA on the US 4.0 scale from course, credit and grade lines — letter grades and percentages both accepted. Grading scales vary by school and country; the conversion used is printed with the result."},["sample","run"]),
__lt("utilities/matrix-calc",{id:"matrix-calc",cat:"Utilities",name:"Matrix Calculator",desc:"Add, subtract and multiply matrices, or transpose, determinant and inverse of one matrix. Write rows separated by semicolons; put the second matrix after a --- line."},["sample","extras","run"]),
__lt("utilities/ohms-law",{id:"ohms-law",cat:"Utilities",name:"Ohm's Law & Power Calculator",desc:"Give any two of voltage, current, resistance and power — get the other two, from V = I × R and P = V × I. The electrician's and electronics hobbyist's first calculation."},["sample","run"]),
__lt("utilities/resistor-code",{id:"resistor-code",cat:"Utilities",name:"Resistor Colour Code Calculator",desc:"Read a resistor from its colour bands: type the band colours in order (4 or 5 bands) and get the resistance and tolerance. The through-hole resistor's label, decoded."},["sample","run"]),
__lt("developer/api-tester",{id:"api-tester",cat:"Developer",name:"API Tester",desc:"Send a request from your browser and read the status, headers and body — a pocket request bin for JSON APIs. The request goes from your browser straight to the URL you enter; APIs that do not send CORS headers will be blocked by the browser, and the tool tells you when that is what happened."},["sample","noInput","extras","run"]),
__lt("text/bionic-reading",{id:"bionic-reading",cat:"Text",name:"Bionic Reading Converter",desc:"Bolds the first part of every word (in Markdown ** markers) so your eye can anchor on each word and skim faster. Paste the result anywhere Markdown renders — or read it raw; the markers are light. Whether it speeds you up is personal; many readers with attention difficulties swear by it."},["sample","run"]),
__lt("utilities/team-generator",{id:"team-generator",cat:"Utilities",name:"Random Team Generator",desc:"Shuffle a list of names into fair teams — one per line, pick how many teams, and the deal is round-robin so no team stacks the first picks."},["sample","extras","run"]),
__lt("social-and-marketing/whatsapp-link",{id:"whatsapp-link",cat:"Social & Marketing",name:"WhatsApp Click-to-Chat Link Builder",desc:"Build a wa.me link with the number and a pre-filled message — the link every shop, tutor and clinic puts on its site and Instagram bio so a tap opens a chat already started."},["sample","extras","run"]),
__lt("pdf/pdf-sig-check",{id:"pdf-sig-check",cat:"PDF",name:"PDF Signature Checker",desc:"Check whether a PDF carries a real digital signature and whether anything was appended after it was signed — the structural check that catches a contract edited after signing. Not a cryptographic verification: the tool says exactly what it can and cannot prove."},["special","fileAccept","sample"]),
__lt("utilities/barcode-scanner",{id:"barcode-scanner",cat:"Utilities",name:"Barcode & QR Scanner",desc:"Scan a QR code, EAN, UPC or Code 128 with the camera, or from an image file — decoded by your browser's own BarcodeDetector, so the image never leaves the device. Needs Chrome, Edge or Android Chrome; the tool says so plainly on browsers without a detector."},["widget","extras","sample"]),
__lt("images/passport-photo",{id:"passport-photo",cat:"Images",name:"Passport Photo Maker",desc:"Crop a portrait to the exact passport / ID photo size, saved as a JPEG with 300 DPI metadata written in. The background is checked and plain backgrounds can be replaced with white — busy backgrounds are warned about, never silently kept — US & India 2×2 in, UK / EU 35×45 mm, Canada 50×70 mm, China 33×48 mm. Zoom and slide until head and shoulders fill the frame, then download the finished JPEG. Photo rules differ by authority and change — check the current spec before you submit."},["widget","extras","sample"]),
__lt("images/svg-png",{id:"svg-png",cat:"Images",name:"SVG → PNG Converter",desc:"Rasterise SVG markup or a .svg file to a PNG at the width you choose — the icon, logo or diagram as a crisp raster for slides, docs and app stores. The browser renders the vector itself, so edges stay sharp at any size, and transparency is preserved unless you pick a background."},["widget","extras","sample"]),
__lt("design/whiteboard",{id:"whiteboard",cat:"Design",name:"Whiteboard",desc:"A whiteboard in your browser, solo or live with others: pen, highlighter, eraser, rectangle, ellipse, line and arrow shapes, text, sticky notes and image insert, with colour and stroke controls and undo/redo. Open a PDF as the background and annotate page by page — each page keeps its own marks — then export PNG or PDF. Tick the box to keep the board in this browser between visits; otherwise nothing is saved. Open a collaboration room to draw together live — presence, cursors, chat and a laser pointer over an encrypted peer-to-peer connection, with host approval for every joiner — or keep it solo. Board contents never pass through our server."},["widget","extras","sample"]),
__lt("files/p2p-share",{id:"p2p-share",cat:"Files",name:"P2P Share",desc:"Send files directly browser-to-browser over an encrypted WebRTC connection — no upload, no account, no file-size cap from a server. Create a room and share the 6-character code, link or QR; approve every joiner; give each receiver their own revocable link. Optionally compress or password-encrypt before sending. If room signalling is unavailable, exchange connection codes manually with no server involved. Keep the tab open until the transfer finishes: there is no relay and nothing is stored anywhere."},["widget","extras","sample"]),
);
var BIP39W="abandon ability able about above absent absorb abstract absurd abuse access accident account accuse achieve acid acoustic acquire across act action actor actress actual adapt add addict address adjust admit adult advance advice aerobic affair afford afraid again age agent agree ahead aim air airport aisle alarm album alcohol alert alien all alley allow almost alone alpha already also alter always amateur amazing among amount amused analyst anchor ancient anger angle angry animal ankle announce annual another answer antenna antique anxiety any apart apology appear apple approve april arch arctic area arena argue arm armed armor army around arrange arrest arrive arrow art artefact artist artwork ask aspect assault asset assist assume asthma athlete atom attack attend attitude attract auction audit august aunt author auto autumn average avocado avoid awake aware away awesome awful awkward axis baby bachelor bacon badge bag balance balcony ball bamboo banana banner bar barely bargain barrel base basic basket battle beach bean beauty because become beef before begin behave behind believe below belt bench benefit best betray better between beyond bicycle bid bike bind biology bird birth bitter black blade blame blanket blast bleak bless blind blood blossom blouse blue blur blush board boat body boil bomb bone bonus book boost border boring borrow boss bottom bounce box boy bracket brain brand brass brave bread breeze brick bridge brief bright bring brisk broccoli broken bronze broom brother brown brush bubble buddy budget buffalo build bulb bulk bullet bundle bunker burden burger burst bus business busy butter buyer buzz cabbage cabin cable cactus cage cake call calm camera camp can canal cancel candy cannon canoe canvas canyon capable capital captain car carbon card cargo carpet carry cart case cash casino castle casual cat catalog catch category cattle caught cause caution cave ceiling celery cement census century cereal certain chair chalk champion change chaos chapter charge chase chat cheap check cheese chef cherry chest chicken chief child chimney choice choose chronic chuckle chunk churn cigar cinnamon circle citizen city civil claim clap clarify claw clay clean clerk clever click client cliff climb clinic clip clock clog close cloth cloud clown club clump cluster clutch coach coast coconut code coffee coil coin collect color column combine come comfort comic common company concert conduct confirm congress connect consider control convince cook cool copper copy coral core corn correct cost cotton couch country couple course cousin cover coyote crack cradle craft cram crane crash crater crawl crazy cream credit creek crew cricket crime crisp critic crop cross crouch crowd crucial cruel cruise crumble crunch crush cry crystal cube culture cup cupboard curious current curtain curve cushion custom cute cycle dad damage damp dance danger daring dash daughter dawn day deal debate debris decade december decide decline decorate decrease deer defense define defy degree delay deliver demand demise denial dentist deny depart depend deposit depth deputy derive describe desert design desk despair destroy detail detect develop device devote diagram dial diamond diary dice diesel diet differ digital dignity dilemma dinner dinosaur direct dirt disagree discover disease dish dismiss disorder display distance divert divide divorce dizzy doctor document dog doll dolphin domain donate donkey donor door dose double dove draft dragon drama drastic draw dream dress drift drill drink drip drive drop drum dry duck dumb dune during dust dutch duty dwarf dynamic eager eagle early earn earth easily east easy echo ecology economy edge edit educate effort egg eight either elbow elder electric elegant element elephant elevator elite else embark embody embrace emerge emotion employ empower empty enable enact end endless endorse enemy energy enforce engage engine enhance enjoy enlist enough enrich enroll ensure enter entire entry envelope episode equal equip era erase erode erosion error erupt escape essay essence estate eternal ethics evidence evil evoke evolve exact example excess exchange excite exclude excuse execute exercise exhaust exhibit exile exist exit exotic expand expect expire explain expose express extend extra eye eyebrow fabric face faculty fade faint faith fall false fame family famous fan fancy fantasy farm fashion fat fatal father fatigue fault favorite feature february federal fee feed feel female fence festival fetch fever few fiber fiction field figure file film filter final find fine finger finish fire firm first fiscal fish fit fitness fix flag flame flash flat flavor flee flight flip float flock floor flower fluid flush fly foam focus fog foil fold follow food foot force forest forget fork fortune forum forward fossil foster found fox fragile frame frequent fresh friend fringe frog front frost frown frozen fruit fuel fun funny furnace fury future gadget gain galaxy gallery game gap garage garbage garden garlic garment gas gasp gate gather gauge gaze general genius genre gentle genuine gesture ghost giant gift giggle ginger giraffe girl give glad glance glare glass glide glimpse globe gloom glory glove glow glue goat goddess gold good goose gorilla gospel gossip govern gown grab grace grain grant grape grass gravity great green grid grief grit grocery group grow grunt guard guess guide guilt guitar gun gym habit hair half hammer hamster hand happy harbor hard harsh harvest hat have hawk hazard head health heart heavy hedgehog height hello helmet help hen hero hidden high hill hint hip hire history hobby hockey hold hole holiday hollow home honey hood hope horn horror horse hospital host hotel hour hover hub huge human humble humor hundred hungry hunt hurdle hurry hurt husband hybrid ice icon idea identify idle ignore ill illegal illness image imitate immense immune impact impose improve impulse inch include income increase index indicate indoor industry infant inflict inform inhale inherit initial inject injury inmate inner innocent input inquiry insane insect inside inspire install intact interest into invest invite involve iron island isolate issue item ivory jacket jaguar jar jazz jealous jeans jelly jewel job join joke journey joy judge juice jump jungle junior junk just kangaroo keen keep ketchup key kick kid kidney kind kingdom kiss kit kitchen kite kitten kiwi knee knife knock know lab label labor ladder lady lake lamp language laptop large later latin laugh laundry lava law lawn lawsuit layer lazy leader leaf learn leave lecture left leg legal legend leisure lemon lend length lens leopard lesson letter level liar liberty library license life lift light like limb limit link lion liquid list little live lizard load loan lobster local lock logic lonely long loop lottery loud lounge love loyal lucky luggage lumber lunar lunch luxury lyrics machine mad magic magnet maid mail main major make mammal man manage mandate mango mansion manual maple marble march margin marine market marriage mask mass master match material math matrix matter maximum maze meadow mean measure meat mechanic medal media melody melt member memory mention menu mercy merge merit merry mesh message metal method middle midnight milk million mimic mind minimum minor minute miracle mirror misery miss mistake mix mixed mixture mobile model modify mom moment monitor monkey monster month moon moral more morning mosquito mother motion motor mountain mouse move movie much muffin mule multiply muscle museum mushroom music must mutual myself mystery myth naive name napkin narrow nasty nation nature near neck need negative neglect neither nephew nerve nest net network neutral never news next nice night noble noise nominee noodle normal north nose notable note nothing notice novel now nuclear number nurse nut oak obey object oblige obscure observe obtain obvious occur ocean october odor off offer office often oil okay old olive olympic omit once one onion online only open opera opinion oppose option orange orbit orchard order ordinary organ orient original orphan ostrich other outdoor outer output outside oval oven over own owner oxygen oyster ozone pact paddle page pair palace palm panda panel panic panther paper parade parent park parrot party pass patch path patient patrol pattern pause pave payment peace peanut pear peasant pelican pen penalty pencil people pepper perfect permit person pet phone photo phrase physical piano picnic picture piece pig pigeon pill pilot pink pioneer pipe pistol pitch pizza place planet plastic plate play please pledge pluck plug plunge poem poet point polar pole police pond pony pool popular portion position possible post potato pottery poverty powder power practice praise predict prefer prepare present pretty prevent price pride primary print priority prison private prize problem process produce profit program project promote proof property prosper protect proud provide public pudding pull pulp pulse pumpkin punch pupil puppy purchase purity purpose purse push put puzzle pyramid quality quantum quarter question quick quit quiz quote rabbit raccoon race rack radar radio rail rain raise rally ramp ranch random range rapid rare rate rather raven raw razor ready real reason rebel rebuild recall receive recipe record recycle reduce reflect reform refuse region regret regular reject relax release relief rely remain remember remind remove render renew rent reopen repair repeat replace report require rescue resemble resist resource response result retire retreat return reunion reveal review reward rhythm rib ribbon rice rich ride ridge rifle right rigid ring riot ripple risk ritual rival river road roast robot robust rocket romance roof rookie room rose rotate rough round route royal rubber rude rug rule run runway rural sad saddle sadness safe sail salad salmon salon salt salute same sample sand satisfy satoshi sauce sausage save say scale scan scare scatter scene scheme school science scissors scorpion scout scrap screen script scrub sea search season seat second secret section security seed seek segment select sell seminar senior sense sentence series service session settle setup seven shadow shaft shallow share shed shell sheriff shield shift shine ship shiver shock shoe shoot shop short shoulder shove shrimp shrug shuffle shy sibling sick side siege sight sign silent silk silly silver similar simple since sing siren sister situate six size skate sketch ski skill skin skirt skull slab slam sleep slender slice slide slight slim slogan slot slow slush small smart smile smoke smooth snack snake snap sniff snow soap soccer social sock soda soft solar soldier solid solution solve someone song soon sorry sort soul sound soup source south space spare spatial spawn speak special speed spell spend sphere spice spider spike spin spirit split spoil sponsor spoon sport spot spray spread spring spy square squeeze squirrel stable stadium staff stage stairs stamp stand start state stay steak steel stem step stereo stick still sting stock stomach stone stool story stove strategy street strike strong struggle student stuff stumble style subject submit subway success such sudden suffer sugar suggest suit summer sun sunny sunset super supply supreme sure surface surge surprise surround survey suspect sustain swallow swamp swap swarm swear sweet swift swim swing switch sword symbol symptom syrup system table tackle tag tail talent talk tank tape target task taste tattoo taxi teach team tell ten tenant tennis tent term test text thank that theme then theory there they thing this thought three thrive throw thumb thunder ticket tide tiger tilt timber time tiny tip tired tissue title toast tobacco today toddler toe together toilet token tomato tomorrow tone tongue tonight tool tooth top topic topple torch tornado tortoise toss total tourist toward tower town toy track trade traffic tragic train transfer trap trash travel tray treat tree trend trial tribe trick trigger trim trip trophy trouble truck true truly trumpet trust truth try tube tuition tumble tuna tunnel turkey turn turtle twelve twenty twice twin twist two type typical ugly umbrella unable unaware uncle uncover under undo unfair unfold unhappy uniform unique unit universe unknown unlock until unusual unveil update upgrade uphold upon upper upset urban urge usage use used useful useless usual utility vacant vacuum vague valid valley valve van vanish vapor various vast vault vehicle velvet vendor venture venue verb verify version very vessel veteran viable vibrant vicious victory video view village vintage violin virtual virus visa visit visual vital vivid vocal voice void volcano volume vote voyage wage wagon wait walk wall walnut want warfare warm warrior wash wasp waste water wave way wealth weapon wear weasel weather web wedding weekend weird welcome west wet whale what wheat wheel when where whip whisper wide width wife wild will win window wine wing wink winner winter wire wisdom wise wish witness wolf woman wonder wood wool word work world worry worth wrap wreck wrestle wrist write wrong yard year yellow you young youth zebra zero zone zoo".split(" ");
function bip39Sha256(buf){
  if(window.crypto&&crypto.subtle&&crypto.subtle.digest)return crypto.subtle.digest("SHA-256",buf).then(function(h){return new Uint8Array(h);});
  return Promise.reject(new Error("This browser has no WebCrypto SHA-256 — the checksum cannot be computed here."));
}
function bip39Bits(bytes){var s="";for(var i=0;i<bytes.length;i++)s+=("00000000"+bytes[i].toString(2)).slice(-8);return s;}
TOOLS.push(
__lt("security/bip39",{id:"bip39",cat:"Security",name:"BIP39 Mnemonic Generator & Validator",desc:"Generate a real BIP39 seed phrase (12 or 24 words) from your browser's secure random generator, or validate a phrase and recover its entropy. Uses the official 2,048-word English list from the BIP-0039 spec, verified against its published test vectors. Safety: a generated phrase IS a wallet seed — anyone who sees it controls the funds. Generate only on a device you trust, never type a real wallet's phrase into any website (use validation offline), and for real money use a hardware wallet."},["sample","extras","run"]),
__lt("pdf/pdf-split-bookmark",{id:"pdf-split-bookmark",cat:"PDF",name:"Split PDF by Bookmarks",desc:"Split a PDF at its bookmarks (the outline a reader shows in its sidebar) — top level only, down to level 2, or every level. One named PDF per chapter or section, each downloadable on its own plus a ZIP. Pages before the first bookmark are kept as a first part unless you choose otherwise."},["special","pdfMode","fileAccept","fileOpts","sample"]),
__lt("pdf/pdfa-check",{id:"pdfa-check",cat:"PDF",name:"PDF/A Readiness Checker (Basic)",desc:"A structural readiness check for PDF/A archiving — version, XMP metadata, encryption, JavaScript, embedded files and a font-embedding heuristic — plus a prep copy with the XMP identification added. Labelled limits: this is not a certified PDF/A conversion; that needs a Ghostscript-class engine, and the tool says exactly what it cannot do."},["special","pdfMode","fileAccept","sample"])
);
TOOLS.push(
__lt("medical-coding/med-global-days",{id:"med-global-days",cat:"Medical Coding",name:"Global Period & Multiple-Procedure Calculator",desc:"From a date of surgery and the code's global-days indicator (000 / 010 / 090 / YYY / ZZZ / MMM — read it off your own PFS fee-schedule lookup; the PFS table itself is not bundled here), get the global window, the last bundled day, whether a second date falls inside it and which modifier family that points to — plus the standard multiple-procedure reduction on a list of allowed amounts."},["sample","extras","run"]),
__lt("medical-coding/med-productivity",{id:"med-productivity",cat:"Medical Coding",name:"Coder Productivity Tracker",desc:"A per-chart timer and session counters for a coding day: time each chart, log it with your self-check result, and watch charts/hour, average minutes per chart and self-check accuracy build up. Counts and timers only — never a patient name, MRN or note — and the session lives in this tab only; closing it clears everything."},["noInput","widget","extras","run"]),
__lt("utilities/final-grade",{id:"final-grade",cat:"Utilities",name:"Final Grade Calculator",desc:"What do you need on the final? Enter your current grade, how much of the course weight is already decided, and the grade you want — get the exact score the remaining work has to average, whether it is still reachable, and a table of outcomes for every final score."},["sample","extras","noInput","run"]),
__lt("utilities/voltage-drop",{id:"voltage-drop",cat:"Utilities",name:"Voltage Drop Calculator",desc:"Voltage lost in a cable run — the check that decides whether the cable size is big enough. Enter the supply voltage, load current, one-way run length, cable size and material; get the drop in volts and percent for single-phase, three-phase or DC, against the usual 3% / 5% design limits."},["sample","extras","noInput","run"]),
__lt("utilities/awg-converter",{id:"awg-converter",cat:"Utilities",name:"AWG Wire Gauge Converter",desc:"Convert American Wire Gauge sizes to the numbers the rest of the world uses: diameter in mm and inches, cross-section in mm², and DC resistance per kilometre for copper and aluminium. One size per line — 12, 4/0, 000 and -3 all work."},["sample","run"])
);
TOOLS.push(
__lt("data-and-formats/sql-insert-convert",{id:"sql-insert-convert",cat:"Data & Formats",name:"SQL INSERT → JSON / CSV",desc:"Turn INSERT INTO … VALUES … statements into clean JSON or CSV — moving seed data and fixtures between systems without a database round-trip."},["sample","extras","run"]),
__lt("data-and-formats/jsonl-convert",{id:"jsonl-convert",cat:"Data & Formats",name:"JSON Lines ⇄ JSON Array",desc:"Convert between JSON Lines (one JSON value per line — the log, streaming and LLM-dataset format) and a single JSON array."},["sample","extras","run"]),
__lt("data-and-formats/toml-json",{id:"toml-json",cat:"Data & Formats",name:"TOML → JSON (Basic)",desc:"Convert everyday TOML config — tables, key = value pairs, strings, numbers, booleans, dates and arrays — to JSON: the subset most config files actually use. Multiline strings and inline tables are outside it, and the tool says so when it meets them."},["sample","run"]),
__lt("developer/env-json",{id:"env-json",cat:"Developer",name:".env → JSON",desc:"Parse a .env file into JSON — keys, values, quotes, comments and duplicate keys handled — for moving config into another tool or checking what a file really sets."},["sample","extras","run"]),
__lt("business-and-finance/cover-letter",{id:"cover-letter",cat:"Business & Finance",name:"Cover Letter Generator",desc:"A clean, specific cover letter from your details and your strongest achievement lines — built around the evidence, not generic filler paragraphs."},["sample","extras","run"]),
__lt("business-and-finance/privacy-policy-gen",{id:"privacy-policy-gen",cat:"Business & Finance",name:"Privacy Policy Generator",desc:"A plain-language privacy policy draft built from the data you actually collect and why — a starting template to review and complete, not legal advice."},["sample","extras","run"]),
__lt("business-and-finance/terms-gen",{id:"terms-gen",cat:"Business & Finance",name:"Terms of Service Generator",desc:"A plain terms-of-service draft for a small service — acceptable use, accounts, intellectual property, liability and changes — as a template to have reviewed, not legal advice."},["sample","extras","run"]),
__lt("business-and-finance/nda-gen",{id:"nda-gen",cat:"Business & Finance",name:"NDA Template Generator",desc:"A mutual non-disclosure agreement draft from the parties, purpose, term and the categories of information it covers — a template to have reviewed before anyone signs, not legal advice."},["sample","extras","run"]),
__lt("business-and-finance/retirement-plan",{id:"retirement-plan",cat:"Business & Finance",name:"Retirement Planner",desc:"Will the savings reach? Projects your corpus at retirement against the corpus your spending needs — with inflation running on both sides — and the extra monthly investment that closes any gap. A planning model with stated assumptions, not financial advice."},["sample","extras","noInput","run"]),
__lt("business-and-finance/dca-calc",{id:"dca-calc",cat:"Business & Finance",name:"DCA Calculator (Dollar-Cost Averaging)",desc:"Model a fixed-amount investing habit: the same amount buys every month while the price moves by a steady monthly rate — see the units gathered, your average cost, and what lump-sum timing luck would have changed. A scenario model, not a prediction."},["sample","extras","noInput","run"]),
__lt("business-and-finance/loan-payoff",{id:"loan-payoff",cat:"Business & Finance",name:"Loan Payoff with Extra Payments",desc:"What an extra monthly payment really does to a loan: months saved, interest saved, and the balance year by year — simulated month by month at the loan's actual rate."},["sample","extras","noInput","run"]),
__lt("utilities/amps-kw",{id:"amps-kw",cat:"Utilities",name:"Amps ⇄ kW Calculator",desc:"Convert between current and power for DC, single-phase and three-phase circuits — the sizing maths behind breakers, cables and gensets."},["sample","extras","noInput","run"]),
__lt("utilities/projectile",{id:"projectile",cat:"Utilities",name:"Projectile Motion Calculator",desc:"Range, peak height, flight time and impact speed for a launched object — textbook projectile maths with g = 9.80665 m/s² and no air resistance."},["sample","extras","noInput","run"]),
__lt("utilities/ph-calc",{id:"ph-calc",cat:"Utilities",name:"pH Calculator",desc:"Convert between pH, pOH and hydrogen-ion concentration at 25 °C, where pH + pOH = 14."},["sample","extras","noInput","run"]),
__lt("utilities/molar-mass",{id:"molar-mass",cat:"Utilities",name:"Molar Mass Calculator",desc:"The molar mass of a chemical formula — brackets, subscripts and hydrates (CuSO4·5H2O) included — with the per-element breakdown, from standard atomic weights."},["sample","run"]),
__lt("design/cubic-bezier",{id:"cubic-bezier",cat:"Design",name:"CSS Cubic-Bézier Generator",desc:"Design an easing curve by its two control points: get the cubic-bezier() value, the CSS to paste, a progress table (how far along the animation is at each moment) and the curve as SVG."},["sample","run"]),
__lt("design/css-triangle",{id:"css-triangle",cat:"Design",name:"CSS Triangle Generator",desc:"The border-trick triangle in pure CSS — pick a direction, size and colour, get the exact snippet for carets, speech-bubble tails and arrows."},["sample","extras","noInput","run"]),
__lt("design/svg-pattern",{id:"svg-pattern",cat:"Design",name:"SVG Pattern Generator",desc:"A repeating background pattern as inline SVG plus the CSS that tiles it — dots, grid or diagonal stripes, in your colours and size."},["sample","extras","noInput","run"]),
__lt("utilities/flashcard-maker",{id:"flashcard-maker",cat:"Utilities",name:"Flashcard & Anki Card Maker",desc:"Turn question :: answer lines into study cards three ways: an Anki-importable TSV, a question sheet, and the answers kept apart at the end for honest self-testing."},["sample","run"]),
__lt("utilities/meeting-planner",{id:"meeting-planner",cat:"Utilities",name:"Meeting Planner (from a UTC time)",desc:"One meeting time in UTC, shown across the world's working time zones — who gets it at 9 am and who gets it at midnight. Conversions are exact for the date, daylight saving included, via the browser's time-zone database."},["sample","extras","noInput","run"]),
__lt("utilities/bingo-card",{id:"bingo-card",cat:"Utilities",name:"Bingo Card Generator",desc:"A fresh 5×5 bingo card — B 1–15, I 16–30, N 31–45, G 46–60, O 61–75, FREE in the middle — for game nights, classrooms and workshop icebreakers. Every Run deals a new card."},["sample","noInput","run"]),
__lt("utilities/dead-pixel",{id:"dead-pixel",cat:"Utilities",name:"Dead Pixel Test",desc:"Fill the panel with flat colours — black, white, red, green, blue and more — so a dead or stuck pixel stands out as the one dot that does not change. Click the panel (or Next) to step through; Full screen gives the cleanest look."},["sample","noInput","widget","extras","run"]),
__lt("images/base64-image",{id:"base64-image",cat:"Images",name:"Base64 → Image",desc:"Turn a Base64 string (or a full data: URL) back into an image file and download it — the reverse of Image to Base64, for payloads pulled out of JSON, CSS and logs. You see the decoded picture before you download it."},["extras","sample","run"]),
__lt("images/image-watermark",{id:"image-watermark",cat:"Images",name:"Image Watermark",desc:"Stamp text or a logo on a photo — nine positions or a tiled proof pattern, with a live preview, opacity and size controls — drawn locally on a canvas. The original file is untouched; photos download as JPG, transparency stays PNG. One image or a whole batch."},["special","imgMode","sample","extras"]),
__lt("images/favicon-set",{id:"favicon-set",cat:"Images",name:"Favicon Set Generator",desc:"From one image, the whole favicon kit in a ZIP: favicon.ico (16/32/48), PNG icons, apple-touch-icon, Android 192/512 icons, a web app manifest and the HTML snippet that links them — centre-cropped to square, all locally."},["special","imgMode","sample"]),
__lt("pdf/pdf-json",{id:"pdf-json",cat:"PDF",name:"PDF → JSON",desc:"Export a PDF as structured JSON — file info, metadata and the text of every page as data — for pipelines, search indexing and LLM prep. Built from the text layer via PDF.js; scanned-image PDFs are flagged so you can run OCR first."},["special","pdfMode","fileAccept","sample"]),
__lt("pdf/pdf-split-size",{id:"pdf-split-size",cat:"PDF",name:"Split PDF by File Size",desc:"Split a PDF into sequential parts that each stay under a target size — presets from 500 KB to 25 MB, or your own MB/KB number, with a live measured preview of the parts before you run. Each part downloads on its own plus a ZIP; a single page over the target ships alone and is flagged."},["special","pdfMode","fileAccept","fileOpts","sample"]),
__lt("media/ocr-search-pdf",{id:"ocr-search-pdf",cat:"Media",name:"OCR → Searchable PDF",desc:"Make a scanned image or image-only PDF searchable: each page is read with OCR and rebuilt as a PDF with an invisible text layer over the page image, so find, selection and copy work. Pick the page language — 22 languages including Hindi, Tamil and Telugu; the OCR engine and language data download once on first use (needs a connection once) and it covers the first 20 pages of a PDF. The invisible text layer carries the real characters, so Hindi, Tamil, Arabic, Chinese and other scripts search and copy as themselves. OCR mistakes become searchable mistakes — proofread critical documents."},["special","ocrMode","fileAccept","fileOpts","sample"]),
__lt("pdf/pdf-form-creator",{id:"pdf-form-creator",cat:"PDF",name:"Fillable PDF Form Creator",desc:"Design a real fillable PDF form from a field list — text boxes, multiline areas, dropdowns and checkboxes laid out on A4 pages — and download it ready to send. The fields are true AcroForm fields, fillable in any PDF reader."},["sample","run"]),
__lt("files/file-splitter",{id:"file-splitter",cat:"Files",name:"File Splitter (ZIP of Parts)",desc:"Split one file into numbered parts of a chosen size, packed into a single ZIP with a manifest carrying the original size and SHA-256 — for email limits and chunked transfers. Join them back with File Joiner."},["special","fileAccept","fileOpts","sample"]),
__lt("files/file-joiner",{id:"file-joiner",cat:"Files",name:"File Joiner",desc:"Reassemble the numbered parts made by File Splitter — select all the .part files (in any order; they are sorted by name) and get the original file back, byte for byte."},["special","fileMultiple","fileAccept","fileOpts","sample"])
);
TOOLS.push(
__lt("pdf/pdf-sanitize",{id:"pdf-sanitize",cat:"PDF",name:"Sanitize PDF",desc:"Rebuild a PDF clean before sharing: strips all metadata, the form-field catalogue, embedded attachments, document-level JavaScript and open actions, and deletes every page annotation (comments, highlights, links). Page content is copied untouched."},["special","pdfMode","fileAccept","sample"]),
__lt("pdf/pdf-remove-annotations",{id:"pdf-remove-annotations",cat:"PDF",name:"Remove PDF Annotations",desc:"Delete every annotation from a PDF — comments, sticky notes, highlights and link annotations — while the pages themselves stay exactly as they were."},["special","pdfMode","fileAccept","sample"]),
__lt("pdf/pdf-insert-pages",{id:"pdf-insert-pages",cat:"PDF",name:"Insert Pages into PDF",desc:"Insert a blank page — or every page of a second PDF — at any position in a PDF: cover sheets, annexes, a separator page between sections. The first file is the Main PDF; the second is the Pages to insert. Pick only one file to insert a blank page."},["special","pdfMode","fileAccept","fileMultiple","fileOpts","sample"]),
__lt("pdf/pdf-add-image",{id:"pdf-add-image",cat:"PDF",name:"Add Image to PDF",desc:"Place an image — a logo, a stamp graphic, a signature scan — on a PDF. Choose the Main PDF and the Image to place together in the picker, click where it should sit, and pick its width."},["special","pdfMode","fileAccept","fileMultiple","fileOpts","sample"]),
__lt("pdf/pdf-grayscale",{id:"pdf-grayscale",cat:"PDF",name:"Convert PDF to Grayscale",desc:"Turn a colour PDF into a true grayscale one — cheaper printing, smaller files, no colour surprises. Pages are rendered and rebuilt in grey via PDF.js, so text becomes part of the page image (the honest browser trade-off, stated on the result)."},["special","pdfMode","fileAccept","sample"]),
__lt("pdf/pdf-remove-blank",{id:"pdf-remove-blank",cat:"PDF",name:"Remove Blank Pages from PDF",desc:"Detect and remove the blank pages duplex scanners leave behind. Detection renders each page and counts non-white pixels; surviving pages are copied across untouched, so text stays selectable. If no page is blank, the tool says so and makes no new file."},["special","pdfMode","fileAccept","sample"]),
__lt("pdf/pdf-to-xml",{id:"pdf-to-xml",cat:"PDF",name:"PDF → XML",desc:"Export a PDF as structured XML — file info, metadata, and every page’s text as <line> elements in reading order — for pipelines, indexing and downstream transforms. Built from the text layer via PDF.js; scanned-image PDFs are flagged so you can run OCR first."},["special","pdfMode","fileAccept","sample"]),
__lt("data-and-formats/xml-diff",{id:"xml-diff",cat:"Data & Formats",name:"XML Diff",desc:"Compare two XML documents side by side: both are pretty-printed first (so formatting noise disappears), then a line diff shows exactly what was added, removed or changed. Paste document A, a line with just ===, then document B."},["sample","run"]),
__lt("data-and-formats/xml-minify",{id:"xml-minify",cat:"Data & Formats",name:"XML Minifier",desc:"Strip the pretty-printing back out of XML: whitespace between tags removed, text runs collapsed — one dense document for payloads, configs and storage."},["sample","run"]),
__lt("data-and-formats/yaml-format",{id:"yaml-format",cat:"Data & Formats",name:"YAML Formatter & Validator",desc:"Validate and re-format simple YAML — flat and nested maps plus scalar lists — into clean 2-space YAML. Bad structure (a line with no key, broken indentation) is reported with its line number instead of silently mangled."},["sample","run"]),
__lt("data-and-formats/opml-viewer",{id:"opml-viewer",cat:"Data & Formats",name:"OPML Viewer",desc:"Open an OPML file (feed-reader subscriptions, outline exports) as a readable indented outline — folders, feed names and URLs — plus a JSON view of the same tree. Paste the OPML; nothing is fetched."},["sample","run"]),
__lt("developer/html-minify",{id:"html-minify",cat:"Developer",name:"HTML Minifier",desc:"Shrink HTML for email templates, embeds and static pages: comments removed (conditional comments kept), whitespace between tags and inside text collapsed. <pre>, <textarea>, <script> and <style> contents are left byte-for-byte alone."},["sample","run"]),
__lt("developer/graphql-format",{id:"graphql-format",cat:"Developer",name:"GraphQL Formatter",desc:"Re-indent a GraphQL query, mutation or schema definition — braces opened onto their own structure, one field per line, arguments kept inline. A basic formatter for everyday queries; exotic fragments may need a quick manual tidy."},["sample","run"]),
__lt("developer/string-escape-multi",{id:"string-escape-multi",cat:"Developer",name:"String Escape / Unescape — JS · Java · C# · SQL · CSV · XML",desc:"Escape a raw string for the language you are pasting it into — JavaScript / JSON, Java, C# string literals, SQL quoted strings, CSV fields, XML/HTML text — or unescape one back to raw text. One tool, the six escapes CodeBeautify splits across six pages."},["sample","extras","run"]),
__lt("developer/css-unit-convert",{id:"css-unit-convert",cat:"Developer",name:"CSS Unit Converter (px · rem · em · % · pt · in · cm · mm)",desc:"Convert a CSS length between every unit at once — px, rem, em, %, pt, pc, in, cm, mm — against your base font size and reference width. Type a value with its unit, e.g. 24px or 1.5rem."},["sample","extras","run"])
);
TOOLS.push(
__lt("developer/code-format-multi",{id:"code-format-multi",cat:"Developer",name:"Code Formatter — Java · C · C++ · C# · PHP · TypeScript",desc:"Re-indent C-family code: braces onto their own structure, one statement per line, strings and comments respected. One brace engine covers Java, C, C++, C#, PHP and TypeScript. A basic formatter — generics get spaces around < >, and template-literal ${ } expressions are treated as opaque text. Deliberately not covered: Ruby, Perl and Lua (heredocs, sigils and syntax variants need a real per-language parser — a brace counter would corrupt them, so they are deferred rather than faked), JSX (needs an HTML+JS hybrid parser; the HTML Formatter covers markup-only fragments), SVG (it is XML — the XML Formatter covers it) and Avro schemas (they are JSON — the JSON Formatter covers them). For Java and C# with a real formatting engine, see the clang-format tools (Java Formatter, C# Formatter); for PHP, the PHP Formatter (Prettier)."},["sample","run"]),
__lt("developer/scss-format",{id:"scss-format",cat:"Developer",name:"SCSS / LESS Formatter",desc:"Re-indent nested stylesheets — SCSS and LESS: selectors and at-rules opened by braces, one declaration per line, nesting preserved at 2-space steps. Variables, mixins and & selectors pass through untouched."},["sample","run"]),
__lt("developer/python-format-basic",{id:"python-format-basic",cat:"Developer",name:"Python Formatter (Basic — Whitespace Only)",desc:"PEP 8 whitespace hygiene for Python: leading tabs become 4 spaces, trailing spaces are trimmed, runs of blank lines collapse to two, and top-level defs and classes get their two blank lines. It never re-indents code — in Python indentation is meaning, so a formatter that guesses at it would break programs. Triple-quoted strings are left alone. For the full Ruff formatter and linter, use Python Formatter & Linter (Ruff) — it downloads its engine on the first run; this basic tool stays instant and needs no download."},["sample","run"])
);
var SPX={};
SPX._rc=[0x0000000000000001n,0x0000000000008082n,0x800000000000808an,0x8000000080008000n,0x000000000000808bn,0x0000000080000001n,0x8000000080008081n,0x8000000000008009n,0x000000000000008an,0x0000000000000088n,0x0000000080008009n,0x000000008000000an,0x000000008000808bn,0x800000000000008bn,0x8000000000008089n,0x8000000000008003n,0x8000000000008002n,0x8000000000000080n,0x000000000000800an,0x800000008000000an,0x8000000080008081n,0x8000000000008080n,0x0000000080000001n,0x8000000080008008n];
SPX._rr=[[0,36,3,41,18],[1,44,10,45,2],[62,6,43,15,61],[28,55,25,21,56],[27,20,39,8,14]];
SPX._mask=(1n<<64n)-1n;
SPX._rotl=function(v,n){if(n===0)return v;var b=BigInt(n);return ((v<<b)|(v>>(64n-b)))&SPX._mask;};
SPX._keccakF=function(A){
  for(var round=0;round<24;round++){
    var C=[],D=[],x,y;
    for(x=0;x<5;x++)C[x]=A[x]^A[x+5]^A[x+10]^A[x+15]^A[x+20];
    for(x=0;x<5;x++)D[x]=C[(x+4)%5]^SPX._rotl(C[(x+1)%5],1);
    for(y=0;y<5;y++)for(x=0;x<5;x++)A[x+5*y]^=D[x];
    var B=new Array(25);
    for(y=0;y<5;y++)for(x=0;x<5;x++)B[y+5*((2*x+3*y)%5)]=SPX._rotl(A[x+5*y],SPX._rr[x][y]);
    for(y=0;y<5;y++)for(x=0;x<5;x++)A[x+5*y]=B[x+5*y]^((~B[(x+1)%5+5*y])&B[(x+2)%5+5*y]);
    A[0]^=SPX._rc[round];
  }
};
SPX.keccak=function(bytes,rate,suffix,outLen){
  var A=[],i;for(i=0;i<25;i++)A.push(0n);
  function absorb(block){for(var j=0;j<block.length;j++){A[(j/8)|0]^=BigInt(block[j])<<BigInt(8*(j%8));}SPX._keccakF(A);}
  var off=0;
  while(off+rate<=bytes.length){absorb(bytes.subarray(off,off+rate));off+=rate;}
  var last=new Uint8Array(rate);last.set(bytes.subarray(off));
  last[bytes.length-off]^=suffix;last[rate-1]^=0x80;absorb(last);
  var out=new Uint8Array(outLen),o=0;
  while(o<outLen){for(var j2=0;j2<rate&&o<outLen;j2++){out[o++]=Number((A[(j2/8)|0]>>BigInt(8*(j2%8)))&0xffn);}if(o<outLen)SPX._keccakF(A);}
  return out;
};
SPX.hex=function(bytes){return Array.prototype.map.call(bytes,function(b){return b.toString(16).padStart(2,"0");}).join("");};
SPX.sha3=function(text,variant){
  var bytes=new TextEncoder().encode(text);
  var conf={"sha3-224":[144,28],"sha3-256":[136,32],"sha3-384":[104,48],"sha3-512":[72,64]}[variant];
  return SPX.hex(SPX.keccak(bytes,conf[0],0x06,conf[1]));
};
SPX.shake=function(text,variant,outBits){
  var bytes=new TextEncoder().encode(text);
  return SPX.hex(SPX.keccak(bytes,variant==="shake128"?168:136,0x1f,Math.max(1,Math.ceil(outBits/8))));
};
SPX._mdPad=function(bytes){
  var ml=bytes.length,withOne=ml+1;
  var padLen=(withOne%64<=56)?(56-(withOne%64)):(120-(withOne%64));
  var total=withOne+padLen+8,buf=new Uint8Array(total);
  buf.set(bytes);buf[ml]=0x80;
  var bitLen=ml*8;
  for(var i=0;i<8;i++)buf[total-8+i]=Math.floor(bitLen/Math.pow(2,8*i))%256;
  return buf;
};
SPX._wordsLE=function(buf){var w=[];for(var i=0;i<buf.length;i+=4)w.push((buf[i]|(buf[i+1]<<8)|(buf[i+2]<<16)|(buf[i+3]<<24))>>>0);return w;};
SPX._hexWords=function(words){return words.map(function(w){var s="";for(var i=0;i<4;i++)s+=((w>>>(8*i))&0xff).toString(16).padStart(2,"0");return s;}).join("");};
SPX._rotl32=function(v,n){return ((v<<n)|(v>>>(32-n)))>>>0;};
SPX._md5K=[];
for(var _ki=0;_ki<64;_ki++)SPX._md5K.push(Math.floor(Math.abs(Math.sin(_ki+1))*4294967296)>>>0);
SPX.md5Bytes=function(bytes){
  var S=[7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  var w=SPX._wordsLE(SPX._mdPad(bytes));
  var a0=0x67452301,b0=0xefcdab89,c0=0x98badcfe,d0=0x10325476;
  for(var off=0;off<w.length;off+=16){
    var a=a0,b=b0,c=c0,d=d0;
    for(var i=0;i<64;i++){
      var f,g;
      if(i<16){f=(b&c)|(~b&d);g=i;}
      else if(i<32){f=(d&b)|(~d&c);g=(5*i+1)%16;}
      else if(i<48){f=b^c^d;g=(3*i+5)%16;}
      else{f=c^(b|~d);g=(7*i)%16;}
      var tmp=d;d=c;c=b;
      b=(b+SPX._rotl32((a+f+SPX._md5K[i]+w[off+g])>>>0,S[i]))>>>0;
      a=tmp;
    }
    a0=(a0+a)>>>0;b0=(b0+b)>>>0;c0=(c0+c)>>>0;d0=(d0+d)>>>0;
  }
  return SPX._hexWords([a0,b0,c0,d0]);
};
SPX.md5=function(text){return SPX.md5Bytes(new TextEncoder().encode(text));};
SPX.md5Raw=function(bytes){
  var hex=SPX.md5Bytes(bytes),out=new Uint8Array(16);
  for(var i=0;i<16;i++)out[i]=parseInt(hex.substr(i*2,2),16);
  return out;
};
SPX.md4Bytes=function(bytes){
  var w=SPX._wordsLE(SPX._mdPad(bytes));
  function F(x,y,z){return (x&y)|(~x&z);}
  function G(x,y,z){return (x&y)|(x&z)|(y&z);}
  function H(x,y,z){return x^y^z;}
  var ord2=[0,4,8,12,1,5,9,13,2,6,10,14,3,7,11,15];
  var ord3=[0,8,4,12,2,10,6,14,1,9,5,13,3,11,7,15];
  var s1=[3,7,11,19],s2=[3,5,9,13],s3=[3,9,11,15];
  var a0=0x67452301,b0=0xefcdab89,c0=0x98badcfe,d0=0x10325476;
  for(var off=0;off<w.length;off+=16){
    var v=[a0,b0,c0,d0];
    function step(fn,wordIdx,stepNum,s,add){
      var t=[0,3,2,1][stepNum%4];
      v[t]=(v[t]+fn(v[(t+1)%4],v[(t+2)%4],v[(t+3)%4])+w[off+wordIdx]+add)>>>0;
      v[t]=SPX._rotl32(v[t],s);
    }
    for(var i=0;i<16;i++)step(F,i,i,s1[i%4],0);
    for(var j=0;j<16;j++)step(G,ord2[j],j,s2[j%4],0x5a827999);
    for(var k=0;k<16;k++)step(H,ord3[k],k,s3[k%4],0x6ed9eba1);
    a0=(a0+v[0])>>>0;b0=(b0+v[1])>>>0;c0=(c0+v[2])>>>0;d0=(d0+v[3])>>>0;
  }
  return SPX._hexWords([a0,b0,c0,d0]);
};
SPX.ntlm=function(password){
  var b=new Uint8Array(password.length*2);
  for(var i=0;i<password.length;i++){var c=password.charCodeAt(i);b[i*2]=c&0xff;b[i*2+1]=(c>>8)&0xff;}
  return SPX.md4Bytes(b).toUpperCase();
};
SPX.crc16=function(bytes,variant){
  var crc=0xffff,i,j;
  if(variant==="modbus"){
    for(i=0;i<bytes.length;i++){crc^=bytes[i];for(j=0;j<8;j++)crc=(crc&1)?((crc>>>1)^0xa001):(crc>>>1);}
  }else{
    for(i=0;i<bytes.length;i++){crc^=(bytes[i]<<8);for(j=0;j<8;j++)crc=(crc&0x8000)?(((crc<<1)^0x1021)&0xffff):((crc<<1)&0xffff);}
  }
  return crc&0xffff;
};
SPX.adler32=function(bytes){
  var a=1,b=0;
  for(var i=0;i<bytes.length;i++){a=(a+bytes[i])%65521;b=(b+a)%65521;}
  return ((b<<16)|a)>>>0;
};
SPX._itoa="./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
SPX._encode64=function(input,count){
  var out="",i=0;
  do{
    var v=input[i++];
    out+=SPX._itoa.charAt(v&0x3f);
    if(i<count)v|=input[i]<<8;
    out+=SPX._itoa.charAt((v>>6)&0x3f);
    if(i++>=count)break;
    if(i<count)v|=input[i]<<16;
    out+=SPX._itoa.charAt((v>>12)&0x3f);
    if(i++>=count)break;
    out+=SPX._itoa.charAt((v>>18)&0x3f);
  }while(i<count);
  return out;
};
SPX.phpassCrypt=function(password,setting){
  if(setting.indexOf("$P$")!==0&&setting.indexOf("$H$")!==0)return null;
  var countLog2=SPX._itoa.indexOf(setting.charAt(3));
  if(countLog2<7||countLog2>30)return null;
  var salt=setting.slice(4,12);
  if(salt.length!==8)return null;
  var count=1<<countLog2;
  var pw=new TextEncoder().encode(password),sb=new TextEncoder().encode(salt);
  var both=new Uint8Array(sb.length+pw.length);both.set(sb);both.set(pw,sb.length);
  var hash=SPX.md5Raw(both);
  do{
    var nb=new Uint8Array(hash.length+pw.length);nb.set(hash);nb.set(pw,hash.length);
    hash=SPX.md5Raw(nb);
  }while(--count);
  return setting.slice(0,12)+SPX._encode64(hash,16);
};
SPX.phpassHash=function(password){
  var rnd=new Uint8Array(6);
  if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(rnd);
  else for(var i=0;i<6;i++)rnd[i]=Math.floor(Math.random()*256);
  return SPX.phpassCrypt(password,"$P$"+SPX._itoa.charAt(13)+SPX._encode64(rnd,6));
};
SPX._punyAdapt=function(delta,numPoints,first){
  var base=36,tmin=1,tmax=26,skew=38,damp=700;
  delta=first?Math.floor(delta/damp):Math.floor(delta/2);
  delta+=Math.floor(delta/numPoints);
  var k=0;
  while(delta>Math.floor((base-tmin)*tmax/2)){delta=Math.floor(delta/(base-tmin));k+=base;}
  return k+Math.floor((base-tmin+1)*delta/(delta+skew));
};
SPX.punyEncode=function(input){
  var base=36,tmin=1,tmax=26,initBias=72;
  function digit(d){return d<26?String.fromCharCode(97+d):String.fromCharCode(48+d-26);}
  var output=[],n=128,delta=0,bias=initBias;
  var cps=Array.from(input);
  cps.forEach(function(ch){if(ch.codePointAt(0)<0x80)output.push(ch);});
  var b=output.length,h=b;
  if(b>0&&h<cps.length)output.push("-");
  while(h<cps.length){
    var m=Infinity;
    cps.forEach(function(ch){var cp=ch.codePointAt(0);if(cp>=n&&cp<m)m=cp;});
    delta+=(m-n)*(h+1);n=m;
    for(var i=0;i<cps.length;i++){
      var cp=cps[i].codePointAt(0);
      if(cp<n)delta++;
      else if(cp===n){
        var q=delta;
        for(var k=base;;k+=base){
          var t=k<=bias?tmin:(k>=bias+tmax?tmax:k-bias);
          if(q<t)break;
          output.push(digit(t+(q-t)%(base-t)));
          q=Math.floor((q-t)/(base-t));
        }
        output.push(digit(q));
        bias=SPX._punyAdapt(delta,h+1,h===b);
        delta=0;h++;
      }
    }
    delta++;n++;
  }
  return output.join("");
};
SPX.punyDecode=function(input){
  var base=36,tmin=1,tmax=26,initBias=72;
  function value(ch){
    var c=ch.charCodeAt(0);
    if(c>=97&&c<=122)return c-97;
    if(c>=65&&c<=90)return c-65;
    if(c>=48&&c<=57)return c-48+26;
    throw new Error("Invalid punycode character: "+ch);
  }
  var output=[],n=128,idx=0,bias=initBias;
  var dpos=input.lastIndexOf("-"),enc="",i;
  if(dpos>=0){for(i=0;i<dpos;i++)output.push(input.charAt(i));enc=input.slice(dpos+1);}
  else enc=input;
  var pos=0;
  while(pos<enc.length){
    var oldi=idx,w=1;
    for(var k=base;;k+=base){
      if(pos>=enc.length)throw new Error("Truncated punycode.");
      var dig=value(enc.charAt(pos++));
      idx+=dig*w;
      var t=k<=bias?tmin:(k>=bias+tmax?tmax:k-bias);
      if(dig<t)break;
      w*=base-t;
    }
    var outLen=output.length+1;
    bias=SPX._punyAdapt(idx-oldi,outLen,oldi===0);
    n+=Math.floor(idx/outLen);
    idx=idx%outLen;
    output.splice(idx,0,String.fromCodePoint(n));
    idx++;
  }
  return output.join("");
};
SPX.bmpBytes=function(rgba,w,h){
  var rowSize=Math.floor((24*w+31)/32)*4;
  var imgSize=rowSize*h,fileSize=54+imgSize;
  var buf=new Uint8Array(fileSize),dv=new DataView(buf.buffer);
  buf[0]=0x42;buf[1]=0x4d;
  dv.setUint32(2,fileSize,true);dv.setUint32(10,54,true);
  dv.setUint32(14,40,true);dv.setInt32(18,w,true);dv.setInt32(22,h,true);
  dv.setUint16(26,1,true);dv.setUint16(28,24,true);dv.setUint32(34,imgSize,true);
  for(var y=0;y<h;y++){
    var srcRow=h-1-y,dst=54+y*rowSize;
    for(var x=0;x<w;x++){
      var si=(srcRow*w+x)*4,di=dst+x*3;
      buf[di]=rgba[si+2];buf[di+1]=rgba[si+1];buf[di+2]=rgba[si];
    }
  }
  return buf;
};
SPX.yamlScalar=function(v){
  v=v.trim();
  if(v===""||v==="~"||v==="null")return null;
  if(v==="true"||v==="True")return true;
  if(v==="false"||v==="False")return false;
  if(/^-?(0|[1-9]\d*)$/.test(v))return parseInt(v,10);
  if(/^-?\d*\.\d+$/.test(v)&&!/^-?0\d/.test(v))return parseFloat(v);
  if(v.length>=2&&((v.charAt(0)==='"'&&v.charAt(v.length-1)==='"')||(v.charAt(0)==="'"&&v.charAt(v.length-1)==="'"))){
    var inner=v.slice(1,-1);
    return v.charAt(0)==='"'?inner.replace(/\\n/g,"\n").replace(/\\t/g,"\t").replace(/\\"/g,'"').replace(/\\\\/g,"\\"):inner.replace(/''/g,"'");
  }
  if(v.charAt(0)==="["&&v.charAt(v.length-1)==="]"){
    var innerF=v.slice(1,-1).trim();
    if(!innerF)return [];
    return innerF.split(",").map(function(x){return SPX.yamlScalar(x);});
  }
  if(v.charAt(0)==="{"&&v.charAt(v.length-1)==="}"){
    var innerM=v.slice(1,-1).trim(),obj={};
    if(!innerM)return obj;
    innerM.split(",").forEach(function(pair){
      var ci=pair.indexOf(":");
      if(ci>0)obj[pair.slice(0,ci).trim()]=SPX.yamlScalar(pair.slice(ci+1));
    });
    return obj;
  }
  return v;
};
SPX.parseYAML=function(text){
  var rawLines=String(text).replace(/\r\n?/g,"\n").split("\n"),lines=[],i;
  for(i=0;i<rawLines.length;i++){
    var raw=rawLines[i];
    if(/^\s*$/.test(raw)||/^\s*#/.test(raw))continue;
    if(/^\t/.test(raw))throw new Error("Line "+(i+1)+": tabs cannot indent YAML — use spaces.");
    var ind=raw.match(/^ */)[0].length;
    lines.push({ind:ind,txt:raw.trim(),n:i+1});
  }
  if(!lines.length)throw new Error("Nothing to parse — the YAML is empty.");
  var pos={i:0};
  function peek(){return lines[pos.i];}
  function parseBlock(indent){
    var first=peek();
    if(!first||first.ind<indent)return null;
    if(first.txt.indexOf("- ")===0||first.txt==="-"){
      var arr=[];
      while(pos.i<lines.length&&lines[pos.i].ind===indent&&(lines[pos.i].txt.indexOf("- ")===0||lines[pos.i].txt==="-")){
        var ln=lines[pos.i],rest=ln.txt==="-"?"":ln.txt.slice(2);
        pos.i++;
        if(rest===""){
          arr.push(parseBlock(indent+1));
        }else if(/^[^:\s][^:]*:(\s|$)/.test(rest)){
          // inline map start inside a list item
          var itemIndent=indent+2;
          var synth={ind:itemIndent,txt:rest,n:ln.n};
          lines.splice(pos.i,0,synth);
          arr.push(parseBlock(itemIndent));
        }else{
          arr.push(SPX.yamlScalar(rest));
        }
      }
      return arr;
    }
    if(/^[^:\s][^:]*:(\s|$)/.test(first.txt)||first.txt.indexOf(":")>0){
      var obj={};
      while(pos.i<lines.length&&lines[pos.i].ind===indent&&lines[pos.i].txt.indexOf("- ")!==0){
        var ln2=lines[pos.i];
        var ci=ln2.txt.indexOf(":");
        if(ci<0)throw new Error("Line "+ln2.n+": expected 'key: value'.");
        var key=ln2.txt.slice(0,ci).trim();
        if(key.length>=2&&((key.charAt(0)==='"'&&key.charAt(key.length-1)==='"')||(key.charAt(0)==="'"&&key.charAt(key.length-1)==="'")))key=key.slice(1,-1);
        var val=ln2.txt.slice(ci+1).trim();
        pos.i++;
        if(val===""){
          var nxt=peek();
          obj[key]=(nxt&&(nxt.ind>indent||(nxt.ind===indent&&(nxt.txt.indexOf("- ")===0||nxt.txt==="-"))))?parseBlock(nxt.ind):null;
        }else if(val==="|"||val===">"||val==="|-"||val===">-"){
          var parts=[];
          while(pos.i<lines.length&&lines[pos.i].ind>indent){parts.push(lines[pos.i].txt);pos.i++;}
          obj[key]=parts.join(val.charAt(0)===">"?" ":"\n");
        }else{
          obj[key]=SPX.yamlScalar(val);
        }
      }
      return obj;
    }
    var scalarLines=[];
    while(pos.i<lines.length&&lines[pos.i].ind===indent){scalarLines.push(lines[pos.i].txt);pos.i++;}
    if(scalarLines.length===1)return SPX.yamlScalar(scalarLines[0]);
    return scalarLines.join("\n");
  }
  var result=parseBlock(lines[0].ind);
  if(pos.i<lines.length)throw new Error("Line "+lines[pos.i].n+": could not parse from here — check the indentation.");
  return result;
};
SPX.xmlToObj=function(xmlText){
  var doc=new DOMParser().parseFromString(String(xmlText).trim(),"text/xml");
  if(doc.getElementsByTagName("parsererror").length)throw new Error("That is not valid XML — check for unclosed tags or unescaped & characters.");
  function typed(s){
    if(/^-?\d+$/.test(s))return parseInt(s,10);
    if(/^-?\d*\.\d+$/.test(s))return parseFloat(s);
    if(s==="true")return true; if(s==="false")return false;
    return s;
  }
  function el2obj(el){
    var kids=[],i;
    for(i=0;i<el.childNodes.length;i++)if(el.childNodes[i].nodeType===1)kids.push(el.childNodes[i]);
    var text="";
    for(i=0;i<el.childNodes.length;i++)if(el.childNodes[i].nodeType===3)text+=el.childNodes[i].nodeValue;
    text=text.trim();
    if(!kids.length&&!el.attributes.length)return typed(text);
    var obj={};
    for(i=0;i<el.attributes.length;i++)obj["@"+el.attributes[i].name]=typed(el.attributes[i].value);
    var groups={};
    kids.forEach(function(k){(groups[k.tagName]=groups[k.tagName]||[]).push(el2obj(k));});
    Object.keys(groups).forEach(function(k){obj[k]=groups[k].length===1?groups[k][0]:groups[k];});
    if(text)obj["#text"]=typed(text);
    return obj;
  }
  var root=doc.documentElement,out={};
  out[root.tagName]=el2obj(root);
  return out;
};
SPX.schemaOf=function(v){
  if(v===null||v===undefined)return {t:"null"};
  if(Array.isArray(v)){
    var item={t:"any"};
    for(var i=0;i<v.length;i++){if(v[i]!==null&&v[i]!==undefined){item=SPX.schemaOf(v[i]);break;}}
    return {t:"array",items:item};
  }
  if(typeof v==="object"){
    var props={};
    Object.keys(v).forEach(function(k){props[k]=SPX.schemaOf(v[k]);});
    return {t:"object",props:props};
  }
  if(typeof v==="number")return {t:(v%1===0)?"int":"float"};
  if(typeof v==="boolean")return {t:"bool"};
  return {t:"string"};
};
SPX.pascal=function(s){
  var p=String(s).replace(/^@/,"").split(/[^a-zA-Z0-9]+/).filter(Boolean).map(function(w){return w.charAt(0).toUpperCase()+w.slice(1);}).join("");
  if(!p)p="Item";
  if(/^\d/.test(p))p="N"+p;
  return p;
};
SPX.camel=function(s){
  var p=SPX.pascal(s);
  return p.charAt(0).toLowerCase()+p.slice(1);
};
SPX.codegen=function(rootValue,lang,rootName){
  var rootSchema=SPX.schemaOf(rootValue);
  if(rootSchema.t==="array"&&rootSchema.items&&rootSchema.items.t==="object")rootSchema=rootSchema.items;
  if(rootSchema.t!=="object")throw new Error("The top level needs to be an object (or an array of objects) to generate classes from.");
  var classes=[],seen={};
  function collect(schema,name){
    if(seen[name])return;
    seen[name]=1;
    var fields=Object.keys(schema.props).map(function(k){
      var fs=schema.props[k],className=null,inner=fs;
      if(fs.t==="array")inner=fs.items||{t:"any"};
      if(inner.t==="object"){className=SPX.pascal(k);collect(inner,className);}
      return {key:k,schema:fs,className:className};
    });
    classes.push({name:name,fields:fields});
  }
  collect(rootSchema,rootName||"Root");
  function typeOf(f,scalar,arr){
    var s=f.schema;
    if(s.t==="array"){
      var inner=s.items||{t:"any"};
      var it=inner.t==="object"?(f.className||"Item"):scalar(inner.t);
      return arr(it);
    }
    if(s.t==="object")return f.className||"Item";
    return scalar(s.t);
  }
  var out=[],ci,fi,f;
  if(lang==="jsonschema"){
    function toSchema(s){
      if(s.t==="object"){var pr={};Object.keys(s.props).forEach(function(k){pr[k]=toSchema(s.props[k]);});return {type:"object",properties:pr};}
      if(s.t==="array")return {type:"array",items:toSchema(s.items||{t:"any"})};
      if(s.t==="int")return {type:"integer"};
      if(s.t==="float")return {type:"number"};
      if(s.t==="bool")return {type:"boolean"};
      if(s.t==="null")return {type:"null"};
      if(s.t==="string")return {type:"string"};
      return {};
    }
    return JSON.stringify(toSchema(SPX.schemaOf(rootValue)),null,2);
  }
  if(lang==="java"){
    var scJ=function(t){return {string:"String",int:"long",float:"double",bool:"boolean",null:"Object",any:"Object"}[t];};
    for(ci=0;ci<classes.length;ci++){
      out.push("public class "+classes[ci].name+" {");
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push("    public "+typeOf(f,scJ,function(it){return "java.util.List<"+it+">";})+" "+SPX.camel(f.key)+";");}
      out.push("}","");
    }
  }
  if(lang==="csharp"){
    var scC=function(t){return {string:"string",int:"long",float:"double",bool:"bool",null:"object",any:"object"}[t];};
    out.push("using System.Collections.Generic;","");
    for(ci=0;ci<classes.length;ci++){
      out.push("public class "+classes[ci].name,"{");
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push("    public "+typeOf(f,scC,function(it){return "List<"+it+">";})+" "+SPX.pascal(f.key)+" { get; set; }");}
      out.push("}","");
    }
  }
  if(lang==="dart"){
    var scD=function(t){return {string:"String",int:"int",float:"double",bool:"bool",null:"dynamic",any:"dynamic"}[t];};
    for(ci=0;ci<classes.length;ci++){
      out.push("class "+classes[ci].name+" {");
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push("  final "+typeOf(f,scD,function(it){return "List<"+it+">";})+" "+SPX.camel(f.key)+";");}
      out.push("");
      out.push("  "+classes[ci].name+"({"+classes[ci].fields.map(function(f2){return "required this."+SPX.camel(f2.key);}).join(", ")+"});");
      out.push("}","");
    }
  }
  if(lang==="objc"){
    var scO=function(t){return {string:"NSString *",int:"NSNumber *",float:"NSNumber *",bool:"BOOL",null:"id",any:"id"}[t];};
    for(ci=0;ci<classes.length;ci++){
      out.push("@interface "+classes[ci].name+" : NSObject");
      for(fi=0;fi<classes[ci].fields.length;fi++){
        f=classes[ci].fields[fi];
        var ot=typeOf(f,scO,function(){return "NSArray *";});
        if(ot.slice(-1)!=="*"&&ot!=="BOOL")ot+=" *";
        var isScalar=(ot==="BOOL");
        out.push("@property (nonatomic, "+(isScalar?"assign":"strong")+") "+ot+(ot.slice(-1)==="*"?"":" ")+SPX.camel(f.key)+";");
      }
      out.push("@end","");
    }
  }
  if(lang==="javascript"){
    var scJs=function(t){return {string:"string",int:"number",float:"number",bool:"boolean",null:"null",any:"*"}[t];};
    for(ci=0;ci<classes.length;ci++){
      out.push("/**"," * @typedef {Object} "+classes[ci].name);
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push(" * @property {"+typeOf(f,scJs,function(it){return it+"[]";})+"} "+SPX.camel(f.key));}
      out.push(" */","");
      out.push("class "+classes[ci].name+" {");
      out.push("  constructor(data) {");
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push("    this."+SPX.camel(f.key)+" = data."+f.key+";");}
      out.push("  }","}","");
    }
  }
  if(lang==="python"){
    var scP=function(t){return {string:"str",int:"int",float:"float",bool:"bool",null:"Optional[Any]",any:"Any"}[t];};
    out.push("from dataclasses import dataclass","from typing import Any, List, Optional","","");
    for(ci=0;ci<classes.length;ci++){
      out.push("@dataclass","class "+classes[ci].name+":");
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push("    "+f.key.replace(/^@/,"attr_")+": "+typeOf(f,scP,function(it){return "List["+it+"]";}));}
      out.push("","");
    }
  }
  if(lang==="go"){
    var scG=function(t){return {string:"string",int:"int64",float:"float64",bool:"bool",null:"interface{}",any:"interface{}"}[t];};
    out.push("package main","");
    for(ci=0;ci<classes.length;ci++){
      out.push("type "+classes[ci].name+" struct {");
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push("\t"+SPX.pascal(f.key)+" "+typeOf(f,scG,function(it){return "[]"+it;})+" `json:\""+f.key+"\"`");}
      out.push("}","");
    }
  }
  if(lang==="typescript"){
    var scT=function(t){return {string:"string",int:"number",float:"number",bool:"boolean",null:"null",any:"unknown"}[t];};
    for(ci=0;ci<classes.length;ci++){
      out.push("export interface "+classes[ci].name+" {");
      for(fi=0;fi<classes[ci].fields.length;fi++){f=classes[ci].fields[fi];out.push("  "+(/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(f.key)?f.key:JSON.stringify(f.key))+": "+typeOf(f,scT,function(it){return it+"[]";})+";");}
      out.push("}","");
    }
  }
  return out.join("\n").replace(/\n{3,}/g,"\n\n").trim();
};
SPX.textToPdfBytes=async function(lines,title){
  if(typeof PDFLib==="undefined")throw new Error("The PDF library didn't load — check your connection and reload.");
  var doc=await PDFLib.PDFDocument.create();
  var font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
  var wrapped=[];
  lines.forEach(function(p){
    var s=typeof pdfSafeText==="function"?pdfSafeText(p):(typeof pdfWinAnsiSafe==="function"?pdfWinAnsiSafe(p):String(p==null?"":p).replace(/[^\x20-\x7E\xA0-\xFF]/g,"?"));
    if(s.length===0){wrapped.push("");return;}
    while(s.length>92){var cut=s.lastIndexOf(" ",92);if(cut<30)cut=92;wrapped.push(s.slice(0,cut));s=s.slice(cut).replace(/^\s+/,"");}
    wrapped.push(s);
  });
  var perPage=46;
  for(var i=0;i<wrapped.length||i===0;i+=perPage){
    var page=doc.addPage([595,842]);
    var chunk=wrapped.slice(i,i+perPage);
    chunk.forEach(function(ln,j){if(ln)page.drawText(ln,{x:48,y:842-64-j*16,size:10.5,font:font,color:PDFLib.rgb(0.1,0.1,0.1)});});
    if(title&&i===0)page.drawText("",{x:48,y:800,size:1,font:font});
  }
  if(title)doc.setTitle(typeof pdfSafeText==="function"?pdfSafeText(title):String(title));
  var outBytes=await doc.save();
  return typeof verifyPdfBytes==="function"?verifyPdfBytes(outBytes):outBytes;
};
TOOLS.push(
__lt("developer/sha3-hash",{id:"sha3-hash",cat:"Developer",name:"SHA-3 & SHAKE Hash Generator",desc:"SHA3-224 / 256 / 384 / 512 and the SHAKE128 / SHAKE256 extendable-output functions (FIPS 202), computed by a Keccak implementation written for this hub and checked against the standard test vectors. The Hash Generator covers SHA-1 / 256 / 512; this one covers the SHA-3 family your browser's crypto API does not expose."},["sample","extras","run"]),
__lt("developer/legacy-hash",{id:"legacy-hash",cat:"Developer",name:"Legacy Hashes — MD5 · MD4 · NTLM · CRC-16",desc:"The older digests other tools still ask for: MD5 (RFC 1321) and MD4 (RFC 1320) implemented here and checked against the RFC test suites, NTLM (MD4 of the UTF-16LE password — the Windows hash), CRC-16 in CCITT-FALSE and MODBUS flavours, Adler-32, and a plain byte-sum checksum. Not included, deliberately: MD2, MD6, Whirlpool and the truncated SHA-512/224 and /256 — no browser crypto API offers them and their constant tables are too easy to get subtly wrong to hand-roll responsibly. MD5 and MD4 are collision-broken: fine for checksums and legacy interop, never for security."},["sample","run"]),
__lt("security/wordpress-hash",{id:"wordpress-hash",cat:"Security",name:"WordPress Password Hash (phpass)",desc:"Generate a WordPress portable password hash ($P$…) with the phpass scheme — MD5 stretched over 8192 iterations with a random salt — or verify a password against an existing hash. The implementation here reproduces the published algorithm exactly (it matches the well-known reference test hashes). New WordPress versions prefer bcrypt / Argon2 via password_hash(); phpass is what older installs and migrations still carry."},["sample","extras","run"]),
__lt("developer/gzip-tool",{id:"gzip-tool",cat:"Developer",name:"Gzip / Zlib — Compress & Decompress",desc:"Compress text to Gzip or Zlib (deflate) and get it back as Base64 — or paste Base64 of a .gz / zlib payload and read the text inside. Uses the browser's own compression streams, so it is the real formats, not a lookalike. Handy for Lambda payloads, CloudWatch log exports and gzipped API bodies."},["sample","extras","run"]),
__lt("developer/punycode-conv",{id:"punycode-conv",cat:"Developer",name:"Punycode Converter",desc:"Convert internationalised domain names to and from their xn-- ASCII form (RFC 3492), label by label: bücher.de ⇄ xn--bcher-kva.de. ASCII labels pass through unchanged, exactly as DNS treats them. Paste a whole domain; each label is handled on its own."},["sample","extras","run"]),
__lt("developer/js-beautify",{id:"js-beautify",cat:"Developer",name:"JavaScript Beautifier",desc:"Re-indent JavaScript that arrives minified or flattened: braces, semicolons and blocks onto their own lines with 2-space indents. Strings, template literals and comments are preserved byte-for-byte (template ${…} expressions are kept as written, not re-formatted). A conservative formatter, not a full parser — deeply metaprogrammed code still deserves a real AST tool."},["sample","run"]),
__lt("developer/js-validate",{id:"js-validate",cat:"Developer",name:"JavaScript Validator",desc:"Static checks on JavaScript without running it: bracket, quote and comment balance from a small token scanner, plus common lint warnings (eval, debugger, ==, var, TODO markers). A full parse needs a JS engine executing the code, which a checker should never do to pasted code — this is the safe static pass, and it says so."},["sample","run"]),
__lt("developer/js-obfuscate",{id:"js-obfuscate",cat:"Developer",name:"JavaScript Obfuscator (Basic)",desc:"Light obfuscation for a pasted snippet: comments stripped, string literals rewritten as hex escapes, whitespace collapsed. It raises the reading effort, nothing more — anyone determined can undo it in minutes, so never treat obfuscation as protection for secrets. API keys do not belong in client-side code, obfuscated or not."},["sample","run"]),
__lt("developer/css-validate",{id:"css-validate",cat:"Developer",name:"CSS Validator",desc:"A structural CSS check that runs entirely here: balanced braces with the offending rule named, declarations missing their colon, properties outside the well-known set (likely typos), duplicate properties inside one rule, and empty rules. It validates structure and spelling, not whether a value is legal for its property — that full grammar check is a server-class job."},["sample","run"]),
__lt("developer/less-compiler",{id:"less-compiler",cat:"Developer",name:"LESS → CSS Compiler",desc:"Compile LESS to plain CSS with the real Less compiler (Apache-2.0), loaded once from CDN and then run entirely in this tab: variables, nesting, mixins and functions all work. If the CDN is unreachable the tool says so rather than faking a result. SCSS / Sass and Stylus compilers are not offered: their in-browser builds are multi-megabyte compiler ports whose output this page cannot verify, and a wrong compile is worse than none."},["sample","run"]),
__lt("developer/cheat-sheets",{id:"cheat-sheets",cat:"Developer",name:"Cheat Sheets — Vim · CSS · JavaScript · JSON · YAML",desc:"Five pocket reference sheets written for this hub, in plain text you can copy into your notes: Vim essentials, CSS selectors, JavaScript array and string methods, JSON syntax rules, and YAML gotchas. Pick a sheet and press Run."},["sample","extras","noInput","run"]),
__lt("developer/html-gen",{id:"html-gen",cat:"Developer",name:"HTML Element & Form Generator",desc:"Pick an element, set its text and link, and get production-shaped HTML for it: links, buttons, a full table, every input type, textarea, select, form, details, dialog, meter, progress, marquee, blockquote and the semantic inline tags. The snippet uses real attributes (labels wired with for/id, alt text placeholders) so it is a starting point, not a toy."},["sample","extras","noInput","run"]),
__lt("developer/html-table-data",{id:"html-table-data",cat:"Developer",name:"HTML Table → Data (CSV · JSON · TSV · Markdown)",desc:"Paste an HTML page or fragment and pull its first table out as data: CSV, JSON (array of objects keyed by the header row), TSV or a Markdown table. The mirror of the CSV → HTML Table tool — handy for rescuing numbers out of report emails and admin pages."},["sample","extras","run"]),
__lt("developer/html-pug-jsx",{id:"html-pug-jsx",cat:"Developer",name:"HTML → Pug / JSX Converter",desc:"Convert an HTML fragment to Pug (the indentation-based template syntax) or to JSX (class → className, for → htmlFor, inline styles → style objects, void elements self-closed, comments → JSX comments). Structural conversion only: event-handler attributes and exotic style values need a hand pass afterwards, and the tool says so on the result."},["sample","extras","run"]),
__lt("developer/bbcode-convert",{id:"bbcode-convert",cat:"Developer",name:"BBCode ⇄ HTML Converter",desc:"Convert forum BBCode to HTML — [b], [i], [url], [img], [quote], [code], [color], [size], [list] — or turn simple HTML back into BBCode. The BBCode side is escaped first, so markup in the text itself cannot inject HTML into the result."},["sample","extras","run"]),
__lt("developer/text-to-html",{id:"text-to-html",cat:"Developer",name:"Text → HTML",desc:"Turn plain text into clean HTML paragraphs: blank lines split paragraphs, lines starting with # become headings, and runs of - lines become bullet lists. **bold**, *italic* and [text](url) links are honoured; everything else is escaped, so the output is safe to paste into a page."},["sample","run"]),
__lt("developer/html-symbols",{id:"html-symbols",cat:"Developer",name:"HTML Symbols & Entities Chart",desc:"A reference chart of the symbols that come up in real markup — arrows, maths, currency, punctuation and misc marks — each with its named entity, decimal and hex codes, ready to copy. Pick a group and press Run."},["sample","extras","noInput","run"]),
__lt("developer/md-formatter",{id:"md-formatter",cat:"Developer",name:"Markdown Formatter",desc:"Tidy Markdown without changing its meaning: a space after heading #s, blank lines around headings and lists, list markers normalised to -, three-plus blank lines collapsed to one, trailing spaces stripped, and table rows given even padding. Code blocks are left byte-for-byte alone."},["sample","run"]),
__lt("developer/lua-minifier",{id:"lua-minifier",cat:"Developer",name:"Lua Minifier",desc:"Minify Lua source: line and block comments removed, whitespace collapsed, spaces around punctuation dropped — while string literals (single, double and long-bracket) are preserved exactly, since in Lua a space inside a string is data. Long strings and long comments are handled as units."},["sample","run"]),
__lt("developer/bitwise-calc",{id:"bitwise-calc",cat:"Developer",name:"Bitwise Calculator",desc:"AND, OR, XOR, NAND, NOR, XNOR, NOT and shifts on two 32-bit integers, shown in decimal, hex and binary. The calculators other tool sites split into six pages, on one — pick the input base, enter A and B, press Run."},["sample","extras","noInput","run"]),
__lt("developer/reverse-hex",{id:"reverse-hex",cat:"Developer",name:"Reverse Hex (Endian Swap)",desc:"Reverse the byte order of a hex string — the endianness swap you need when a little-endian dump meets a big-endian spec: 01020304 becomes 04030201. Odd nibbles and 0x prefixes are handled; anything that is not hex is reported, not guessed."},["sample","run"]),
__lt("developer/utf8-converter",{id:"utf8-converter",cat:"Developer",name:"UTF-8 Converter & Decoder",desc:"Text to its UTF-8 bytes (hex, Base64 and code points), UTF-8 hex back to text, decimal byte lists back to text, and text to an ASCII-safe form with \\u escapes — the UTF-8 toolbox for debugging encodings, payloads and mojibake."},["sample","extras","run"]),
__lt("developer/ungoogle-link",{id:"ungoogle-link",cat:"Developer",name:"Un-Google a Link",desc:"Paste a redirect-wrapped link — a Google /url?q=…, a DuckDuckGo uddg=…, a Facebook l.php?u=…, or any URL carrying url= / u= / target= / redirect= parameters — and get the real destination back, decoded. Links with no wrapper are returned unchanged with a note."},["sample","run"]),
__lt("developer/regex-random",{id:"regex-random",cat:"Developer",name:"Random Data from a Regex",desc:"Generate sample strings that match a regular expression — test data shaped like your real IDs, codes and SKUs. Supports literals, \\d \\w \\s (and capitals), character classes and ranges, groups with | alternation, and the quantifiers {n}, {n,m}, +, *, ?. Lookarounds, backreferences and anchors inside the pattern are reported as unsupported rather than silently mishandled."},["sample","extras","run"]),
__lt("developer/code-highlight",{id:"code-highlight",cat:"Developer",name:"Syntax Highlighter — Code to HTML",desc:"Turn a code snippet into a self-contained highlighted HTML block (inline styles, no CSS file needed) for docs, READMEs and blog posts: keywords, strings, comments and numbers coloured for JavaScript, CSS or HTML. A conservative tokenizer, not a full parser — exotic syntax may colour approximately."},["sample","extras","run"]),
__lt("developer/base64-to-file",{id:"base64-to-file",cat:"Developer",name:"Base64 → File",desc:"Decode a Base64 string back into a real file — the reverse of File → Base64 tools everywhere: paste the Base64 (a data: prefix is fine), name the file, pick its type, and the decoded bytes are staged on the Download bar. Image, PDF, audio, zip: if it was Base64, it comes back."},["sample","extras","run"]),
__lt("developer/dns-lookup",{id:"dns-lookup",cat:"Developer",name:"DNS Lookup (over HTTPS)",desc:"Real DNS answers for any domain — A, AAAA, MX, TXT, NS, CNAME, SOA, CAA, SRV — fetched live from a public resolver over HTTPS (DNS-over-HTTPS). This is the one lookup tool in the hub that talks to the network: your query goes to Cloudflare's public resolver (1.1.1.1), with Google's resolver as fallback, exactly as it would from any DNS tool. The rest of Stackpile still makes no network calls with your data."},["sample","extras","run"]),
__lt("developer/dns-deferred",{id:"dns-deferred",cat:"Developer",name:"DNS & IP Lookup Tools",desc:"Partly shipped, partly impossible — read carefully. DNS record lookups now WORK: use the DNS Lookup (over HTTPS) tool in this category, the one tool here that talks to a public resolver. What remains impossible in any web page — and is therefore not faked here — is raw port scanning and direct socket checks: browsers expose no such API, so a port 'checker' in a page would be theatre. Offline, this hub offers the Subnet / CIDR Calculator, IP Address Converter, IP Range tools and IPv6 tools."},["sample","noInput","run"]),
__lt("developer/responsive-deferred",{id:"responsive-deferred",cat:"Developer",name:"Responsive Website Tester",desc:"Honestly deferred — not a working tool. Testing how an arbitrary website looks at phone / tablet / desktop widths means loading that site inside frames at several sizes and screenshotting it. Most real sites refuse to be framed (X-Frame-Options / CSP frame-ancestors), and a static page cannot screenshot cross-origin content at all — so an in-page version would show blank boxes for exactly the sites you would test. Your browser's own device toolbar (DevTools → Toggle device toolbar) does this job properly, locally, today."},["sample","noInput","run"])
);
TOOLS.push(
__lt("data-and-formats/json5-tool",{id:"json5-tool",cat:"Data & Formats",name:"JSON5 Validator & Converter",desc:"Validate JSON5 — the relaxed JSON humans actually write (comments, unquoted keys, single quotes, trailing commas, hex numbers) — and convert it to strict JSON. Every relaxation that had to be normalised is listed under the result. NaN and Infinity have no strict-JSON form, so they become null and are called out."},["sample","run"]),
__lt("data-and-formats/json-fixer",{id:"json-fixer",cat:"Data & Formats",name:"JSON Fixer",desc:"Repair the JSON that arrives broken from logs, emails and hand edits: strip a BOM and // comments, single quotes → double, unquoted keys quoted, Python's True / False / None → true / false / null, trailing commas removed. Each fix applied is listed; if the result still will not parse, the real parse error is reported instead of a silent mangling."},["sample","run"]),
__lt("data-and-formats/json-cleaner",{id:"json-cleaner",cat:"Data & Formats",name:"JSON Cleaner",desc:"Strip the noise out of a JSON document: null values, empty strings, empty objects and empty arrays removed recursively (tick what counts as noise), and duplicate values dropped from arrays of scalars. The result reports how many entries each rule removed — handy before feeding API payloads to a schema generator or a diff."},["sample","extras","run"]),
__lt("data-and-formats/json-proto",{id:"json-proto",cat:"Data & Formats",name:"JSON → Protobuf Schema",desc:"Infer a proto3 message from a JSON example: strings, int64 / double by shape, bools, nested messages named after their keys, and repeated fields for arrays. Field numbers follow the key order of your example — re-order before you ship it, because in protobuf the numbers are the contract."},["sample","extras","run"]),
__lt("data-and-formats/json-php",{id:"json-php",cat:"Data & Formats",name:"JSON → PHP Array",desc:"Convert JSON to a PHP array literal — the format WordPress configs, Laravel seeds and legacy PHP services eat: array( 'key' => value ) with strings single-quoted and escaped, nested arrays indented, null as NULL."},["sample","run"]),
__lt("data-and-formats/json-codegen",{id:"json-codegen",cat:"Data & Formats",name:"JSON → Code — Java · C# · Dart · Objective-C · JavaScript",desc:"Generate model classes from a JSON example in the five languages the dedicated generators do not cover: Java POJOs, C# classes, Dart classes, Objective-C interfaces and JavaScript classes with JSDoc typedefs. Nested objects become their own classes, named after their keys. (Python, Go, TypeScript and JSON Schema have their own generators in this hub.)"},["sample","extras","run"]),
__lt("data-and-formats/xml-codegen",{id:"xml-codegen",cat:"Data & Formats",name:"XML → Code — 9 Languages",desc:"Generate model classes from an XML example — Java, C#, Dart, Objective-C, JavaScript, Python, Go, TypeScript or a JSON Schema. Attributes become @-prefixed fields, repeated elements become lists, and text content lands in #text. Types are inferred from the example's values, so feed it a representative document."},["sample","extras","run"]),
__lt("data-and-formats/yaml-codegen",{id:"yaml-codegen",cat:"Data & Formats",name:"YAML → Code — 9 Languages",desc:"Generate model classes from a YAML example — Java, C#, Dart, Objective-C, JavaScript, Python, Go, TypeScript or a JSON Schema. The YAML is parsed by this hub's own everyday-YAML parser (maps, lists, scalars), so deeply exotic YAML (anchors, multi-line documents) may need simplifying first — the tool reports what it cannot parse instead of guessing."},["sample","extras","run"]),
__lt("data-and-formats/xml-xpath",{id:"xml-xpath",cat:"Data & Formats",name:"XPath Tester & XML Text Extractor",desc:"Run an XPath expression against an XML document with the browser's own XPath engine and see the matched nodes, values or text — or tick the box to skip XPath and pull the document's full text content out instead. Namespaced documents may need the prefixes your document declares; an expression the engine rejects is reported as-is."},["sample","extras","run"]),
__lt("data-and-formats/xml-xslt",{id:"xml-xslt",cat:"Data & Formats",name:"XSLT Transformer",desc:"Apply an XSLT stylesheet to an XML document with the browser's built-in XSLT processor. Paste the XML, a line containing only ===, then the stylesheet — the same two-document convention as the XML Diff tool. Output is the transformed result (text, XML or HTML depending on the stylesheet's output method)."},["sample","run"]),
__lt("data-and-formats/xml-validator",{id:"xml-validator",cat:"Data & Formats",name:"XML Validator",desc:"Check an XML document for well-formedness with the browser's real XML parser and get a structural summary: root element, element and attribute counts, maximum depth. If the document is malformed, the parser's own complaint is shown. (DTD / XSD schema validation needs the schema engine of a server tool — this checks the document itself, thoroughly.)"},["sample","run"]),
__lt("data-and-formats/yaml-xml",{id:"yaml-xml",cat:"Data & Formats",name:"YAML → XML",desc:"Convert YAML to XML: maps become nested elements, lists become repeated <item> elements under their key, scalars become text. Attribute-style data has no YAML equivalent here, so everything is elements — predictable output your pipelines can rely on."},["sample","extras","run"]),
__lt("data-and-formats/yaml-csv",{id:"yaml-csv",cat:"Data & Formats",name:"YAML → CSV",desc:"Convert a YAML list of records into CSV — the shape warehouse seed files and config exports actually ship in. A single map becomes a one-row CSV; anything else is reported, not mangled."},["sample","run"]),
__lt("data-and-formats/toml-validator",{id:"toml-validator",cat:"Data & Formats",name:"TOML Validator",desc:"Validate TOML configuration (pyproject.toml, Cargo.toml, dbt profiles) and see it as JSON: sections, key/value pairs, strings, numbers, booleans, dates, arrays and inline tables. Errors are reported with their line number. The parser covers everyday TOML; multi-line basic strings and dotted-key edge cases beyond that are reported rather than misread."},["sample","run"]),
__lt("data-and-formats/csv-multiline",{id:"csv-multiline",cat:"Data & Formats",name:"CSV → Multiline Records",desc:"Expand CSV into readable multiline records — one block per row, 'Header: value' per line — for pasting a row into a ticket, an email or a review doc without the comma soup. The reverse direction of the multiline listings other CSV tools produce."},["sample","run"]),
__lt("data-and-formats/csv-escape",{id:"csv-escape",cat:"Data & Formats",name:"CSV Escape / Unescape",desc:"The field-level CSV rules, isolated: escape one field per line into its quoted CSV form (quotes doubled, fields wrapped when they contain commas, quotes or newlines), unescape a CSV record back to plain fields, or wrap a whole block as a single field. What the converters do internally, visible."},["sample","extras","run"]),
__lt("data-and-formats/tsv-converter",{id:"tsv-converter",cat:"Data & Formats",name:"TSV Converter — JSON · XML · HTML · CSV",desc:"The full TSV family in one tool: tab-separated data out to JSON, XML, an HTML table or CSV. (The TSV ⇄ CSV quick swap has its own tool; this one is the converter hub for TSV the way the CSV tools are for CSV.)"},["sample","extras","run"]),
__lt("data-and-formats/random-xml",{id:"random-xml",cat:"Data & Formats",name:"Random XML Generator",desc:"Generate a plausible random XML document — a root element wrapping N item elements, each with an id attribute and name / amount / date / active fields drawn from built-in lists. Fixtures for parser tests, XSLT practice and pipeline drills; the values are invented for testing and labelled as such by their shape."},["sample","extras","noInput","run"]),
__lt("data-and-formats/rtf-text",{id:"rtf-text",cat:"Data & Formats",name:"RTF → Plain Text",desc:"Extract the plain text from an RTF document: control words stripped, \\par becomes a line break, \\'hh hex escapes and \\uN Unicode escapes decoded, and the font / colour tables skipped. RTF written by Word, WordPad and old macOS TextEdit all reads the same way. Formatting is not preserved — the words are the point."},["sample","run"])
);
TOOLS.push(
__lt("design/color-ops",{id:"color-ops",cat:"Design",name:"Colour Tints, Shades, Invert & Desaturate",desc:"One base colour, the operations palette tools split across pages: a 10-step tint ramp (towards white), a 10-step shade ramp (towards black), the inverted colour, a desaturated version, and the complement. Every step given as HEX and RGB so it drops straight into CSS."},["sample","extras","run"]),
__lt("design/css-bg-gen",{id:"css-bg-gen",cat:"Design",name:"CSS Background Generator",desc:"Build a background declaration the visual way: solid colour, a two-stop linear or radial gradient, or a dot / grid pattern made from layered gradients — with size, angle and repeat controls. The CSS comes out ready to paste; the pattern modes use the classic gradient-layer technique, no images involved."},["sample","extras","noInput","run"]),
__lt("design/css-border-gen",{id:"css-border-gen",cat:"Design",name:"CSS Border & Resize Generator",desc:"Borders and the resize property, dialled in: width, style, colour, per-corner radius, outline with offset, and resize: both / horizontal / vertical / none for textareas and panels. One snippet out, ready to paste — the border playground other sites split into four tools."},["sample","extras","noInput","run"]),
__lt("text/glitch-text",{id:"glitch-text",cat:"Text",name:"Glitch / Cursed Text Generator",desc:"Zalgo-style corrupted text: combining diacritical marks stacked above, through and below each character until it bleeds into the lines around it — the cursed / glitch effect from the fun-text tool sites. Three intensities; the underlying letters stay intact, so it still copies and searches as your original text."},["sample","extras","run"]),
__lt("text/text-scrub",{id:"text-scrub",cat:"Text",name:"Remove Punctuation & Accents",desc:"Two cleanups other sites sell separately, one pass: strip punctuation marks out of text, and / or strip accents and diacritics (é → e, ñ → n, ü → u) by decomposing characters and dropping the combining marks. Smart quotes can be straightened in the same pass. What was removed is counted under the result."},["sample","extras","run"]),
__lt("text/lines-filter",{id:"lines-filter",cat:"Text",name:"Keep / Remove Lines Containing…",desc:"Filter a list by content: remove every line containing a word, keep only the lines that contain it, or remove the lines that do NOT contain it. Plain text or a real regular expression, case-sensitive or not — the line surgery that log files, exports and mailing lists always need."},["sample","extras","run"]),
__lt("text/word-sorter",{id:"word-sorter",cat:"Text",name:"Word Sorter",desc:"Pull every word out of a text and sort the words themselves alphabetically — deduplicated, one per line, with the count. For glossaries, keyword lists, tag clouds and checking which words a document actually uses. (Sort Lines sorts whole lines; this sorts the words inside the text.)"},["sample","extras","run"]),
__lt("text/bytes-text",{id:"bytes-text",cat:"Text",name:"Bytes ⇄ Text (Decimal Bytes)",desc:"Text as a list of decimal byte values (its UTF-8 bytes: 72 101 108 108 111) and back again — the form byte arrays take in packet dumps, firmware strings and C arrays. Commas or spaces both work on the way back."},["sample","extras","run"]),
__lt("text/vertical-text",{id:"vertical-text",cat:"Text",name:"Vertical Text Generator",desc:"Stack text vertically, one character per line — for narrow banners, spine labels, social posts and the classic acrostic look. Each input line becomes its own column block, separated by a blank line."},["sample","extras","run"]),
__lt("text/shuffle-letters",{id:"shuffle-letters",cat:"Text",name:"Shuffle Letters in Each Word",desc:"Shuffle the letters inside every word while the word order and punctuation stay put. Tick the classic option to keep the first and last letters fixed — the famous readability effect: aoccdrnig to rscheearch, the olny iprmoetnt tihng is the frist and lsat ltteer."},["sample","extras","run"]),
__lt("utilities/number-sorter",{id:"number-sorter",cat:"Utilities",name:"Number Sorter & Range Generator",desc:"Two number chores in one: sort a pile of numbers found anywhere in pasted text (prices, IDs, measurements — real numeric order, not the alphabetical 1, 10, 2 trap), with count / min / max / sum / mean / median; or generate an integer range with a step."},["sample","extras","run"]),
__lt("utilities/random-values",{id:"random-values",cat:"Utilities",name:"Random Value Generator — Hex · IP · Date · Prime & More",desc:"One generator for the small random values other sites split into a dozen tools: hex strings, binary, bytes, decimals, fractions, a random letter, a random word, IPv4 addresses, dates, times and prime numbers. Pick a type, pick a count, press Run."},["sample","extras","noInput","run"]),
__lt("utilities/random-generator",{id:"random-generator",cat:"Utilities",name:"Random Generator — Usernames · Business · Teams · Fantasy & More",desc:"The name-generator family as ONE tool with many categories, all from local word lists — no 150 near-identical pages: usernames, business names, team names, startup names, fantasy character names, pet names, band names, product names, project codenames, fictional cities, restaurant names and book titles. Pick a category, pick a count."},["sample","extras","noInput","run"]),
__lt("utilities/chinese-zodiac",{id:"chinese-zodiac",cat:"Utilities",name:"Chinese Zodiac Finder",desc:"The Chinese zodiac animal and element for a birth year: the 12-year animal cycle (Rat → Pig) crossed with the 10-year element cycle (Wood, Fire, Earth, Metal, Water). One honest caveat, stated rather than hidden: the zodiac year starts at Lunar New Year (late Jan / Feb), so January and early-February birthdays belong to the previous sign — the tool flags those years' edge."},["sample","run"]),
__lt("utilities/ielts-clb",{id:"ielts-clb",cat:"Utilities",name:"IELTS ⇄ CLB Converter",desc:"Convert between IELTS band scores and Canadian Language Benchmark (CLB) levels, per skill — the table IRCC publishes for immigration programmes. Listening, reading, writing and speaking each convert differently (a 6.0 in listening is not the same CLB as a 6.0 in reading), so pick the skill. Always confirm against the current official table before filing anything."},["sample","extras","run"]),
__lt("utilities/multi-url-opener",{id:"multi-url-opener",cat:"Utilities",name:"Multiple URL Opener",desc:"Open many URLs at once — one per line — each in its own tab: the morning dashboard round, a list of docs to review, competitor pages to compare. Browsers limit how many tabs a single click may spawn (often around 10, and popup blockers vary), so the tool opens in order and tells you how many it attempted; anything blocked stays in the list for a second pass."},["sample","run"]),
__lt("pdf/json-to-pdf",{id:"json-to-pdf",cat:"PDF",name:"JSON → PDF",desc:"Render a JSON document as a tidy, readable PDF — pretty-printed with its structure intact, one key per line — for attaching payloads to tickets, archiving API responses and sharing configs with people who do not read raw JSON. Long documents flow over as many pages as they need."},["sample","run"]),
__lt("social-and-marketing/youtube-deferred",{id:"youtube-deferred",cat:"Social & Marketing",name:"YouTube Thumbnail Grabber & Looper",desc:"Honestly deferred — not working tools. A thumbnail grabber hotlinks images from YouTube's CDN (i.ytimg.com) — URLs this page would have to guess per video, on a third-party host whose terms govern that artwork; and a looper needs the YouTube IFrame player API, an external Google script with its own tracking, inside a hub whose promise is that your activity stays on your device. The honest route: a video's thumbnail lives at the video page itself (right-click → copy image on the watch page), and YouTube's own player has a native Loop toggle (right-click the player)."},["sample","noInput","run"]),
__lt("pdf/pdf-exotic-deferred",{id:"pdf-exotic-deferred",cat:"PDF",name:"PSD · XPS · MOBI · DjVu → PDF",desc:"Honestly deferred — not working converters. PSD (layered Photoshop files), XPS (Microsoft's print format), MOBI (legacy Kindle format) and DjVu (scanned-document format) each need a dedicated decoding engine — none exists as a browser library this page can bundle and verify, and a fake converter that emits a broken or empty PDF would be worse than none. What does convert here, honestly and on-device: images (incl. WebP / SVG / BMP / GIF), TXT, JSON, DOCX and XLSX (text-faithful), EPUB and CBZ (this batch), and Markdown via the text tools."},["sample","noInput","run"]),
__lt("pdf/pdf-deskew-deferred",{id:"pdf-deskew-deferred",cat:"PDF",name:"PDF Deskew & Layer (OCG) Tools",desc:"Honestly deferred — not working tools. Deskewing means measuring each scanned page's skew angle from its pixels and counter-rotating: the angle estimation (projection-profile / Hough analysis over full-page rasters) is heavy, error-prone on sparse pages, and a wrong angle makes scans worse — this hub will not ship an estimator it cannot verify page by page. Layer (OCG) management needs optional-content group editing that pdf-lib does not expose; flattening or deleting layer dictionaries corrupts files that reference them. Both stay listed so the gap is visible."},["sample","noInput","run"])
);
TOOLS.push(
__lt("files/file-base64",{id:"file-base64",cat:"Files",name:"File → Base64 (Any File)",desc:"Encode any file — MP3 or other audio, PNG / JPEG / SVG / BMP / GIF / WebP images, a binary blob, a zip — as a Base64 string and a ready-to-embed data: URL. This is the one encoder behind the whole Base64 family: every 'X to Base64' tool on other sites is this operation with a different file picker. The result is copyable text; nothing is uploaded."},["special","sample","extras"]),
__lt("images/image-ascii",{id:"image-ascii",cat:"Images",name:"Image to ASCII Art",desc:"Render an image as ASCII art: the picture is sampled down to character size and each cell's brightness becomes a character from a light-to-dark ramp. Works best on high-contrast images; pick a wider canvas for detail, a narrower one for chunkier art."},["special","imgMode","sample","extras"]),
__lt("images/image-blur",{id:"image-blur",cat:"Images",name:"Blur Image",desc:"Blur a whole photo in the browser. Pick a radius from a light soften to a heavy censor. For a box over just a face or a plate, use Image Redaction Studio instead — this tool blurs every pixel."},["special","imgMode","sample","extras"]),
__lt("images/image-pixelate",{id:"image-pixelate",cat:"Images",name:"Pixelate / Censor Image",desc:"Pixelate an image into chunky mosaic blocks — the censor effect for faces, plates, screens and names in screenshots. The whole image is pixelated here (draw a box over just one area with the Image Redaction Studio instead). Block size is yours to pick; bigger blocks hide more."},["special","imgMode","sample","extras"]),
__lt("images/image-sharpen",{id:"image-sharpen",cat:"Images",name:"Sharpen Image",desc:"Apply a classic 3×3 sharpening convolution to an image — edges and text in screenshots get crisper. One honest warning: sharpening cannot invent detail that is not there, and pushing soft photos too far adds halos; the original is never modified, the sharpened copy downloads as PNG."},["special","imgMode","sample"]),
__lt("images/image-round-corners",{id:"image-round-corners",cat:"Images",name:"Round Image Corners",desc:"Round off an image's corners with a transparent mask — avatars, cards, app icons and thumbnails. The corners become true transparency, so the result is always a PNG."},["special","imgMode","sample","extras"]),
__lt("images/image-to-bmp",{id:"image-to-bmp",cat:"Images",name:"Image → BMP",desc:"Convert an image to a true BMP file, encoded by this hub (24-bit, uncompressed) — for the legacy software, embedded systems and Windows tooling that still ask for .bmp. Canvas cannot encode BMP natively, which is why most web converters skip it; this one writes the format directly."},["special","imgMode","sample"]),
__lt("images/image-splitter",{id:"image-splitter",cat:"Images",name:"Image Splitter (Grid → ZIP)",desc:"Cut an image into a grid of tiles — 2×2, 3×3, 2×3 or 4×4 — and download them as one ZIP of PNGs, named by row and column. For Instagram grid posts, print tiling, map tiles and puzzle prints."},["special","imgMode","sample","extras"]),
__lt("pdf/pdf-anyimg",{id:"pdf-anyimg",cat:"PDF",name:"Any Image → PDF (WebP · SVG · BMP · GIF)",desc:"Turn images your browser can display into a PDF — including WebP, SVG, BMP, GIF (first frame) and AVIF where supported — with the same page-size, orientation and margin options as Image to PDF. TIFF and HEIC only work where the browser itself can decode them; the tool names any file it had to skip."},["special","pdfMode","fileMultiple","fileAccept","sample","extras"]),
__lt("pdf/pdf-cbz",{id:"pdf-cbz",cat:"PDF",name:"CBZ Comic → PDF",desc:"Convert CBZ comic archives (a ZIP of page images) to PDF on this device — several at once into a ZIP if you like. Pages keep numeric filename order (or reverse, for right-to-left reading), fit each image or A4/Letter without stretching, with margin and quality controls; ComicInfo.xml title and writer become the PDF metadata. Honest limits: pages are re-encoded as JPEG pictures (no OCR), and CBR (RAR) archives are not supported."},["special","pdfMode","fileAccept","fileMultiple","fileOpts","sample"]),
__lt("pdf/pdf-eml",{id:"pdf-eml",cat:"PDF",name:"Email (.eml) → PDF",desc:"Turn a saved email file (.eml — from Outlook, Thunderbird, Apple Mail or Gmail's 'Show original → Download') into a readable PDF: From / To / Subject / Date header block, then the plain-text body (the HTML part is converted to text when no plain part exists). Attachments are listed on the last page, not embedded."},["special","pdfMode","fileAccept","sample"]),
__lt("pdf/pdf-epub",{id:"pdf-epub",cat:"PDF",name:"eBook (EPUB, MOBI, FB2) → PDF",desc:"Convert EPUB, MOBI/AZW and FB2 ebooks to PDF on this device — several at once into a ZIP if you like. Cover, contents list, chapter breaks and PDF bookmarks are kept, images embed, and you choose theme, paper, font size and margins; the text reflows to fit. Honest limits: the publisher's exact layout and fonts do not carry over, MOBI/AZW books are read in MOBI6 form, while KF8-only AZW3, HUFF/CDIC-compressed and DRM-protected books are refused plainly — no DRM stripping."},["special", "pdfMode", "fileAccept", "fileMultiple", "fileOpts", "sample"]),
__lt("pdf/pdf-rotate-custom",{id:"pdf-rotate-custom",cat:"PDF",name:"Rotate PDF by Custom Degrees",desc:"Rotate every page of a PDF by any angle — 5°, 30°, 137° — not just right angles: the fix for slightly skewed scans and deliberately angled layouts. Pages are re-drawn onto a canvas-sized page that fits the rotated content (nothing is clipped), so text stays selectable; the page size grows to the rotated bounding box."},["special","pdfMode","fileAccept","fileOpts","sample"]),
__lt("pdf/pdf-divide",{id:"pdf-divide",cat:"PDF",name:"Divide PDF Pages",desc:"Split every page of a PDF into two half-pages — left + right, or top + bottom — doubling the page count. For two-up scans (two book pages photographed as one) and wide slides that need to become single pages. The halves are true page crops: text stays selectable, nothing is re-rendered."},["special","pdfMode","fileAccept","fileOpts","sample"]),
__lt("pdf/pdf-combine-single",{id:"pdf-combine-single",cat:"PDF",name:"Combine PDF into a Single Page",desc:"Stack every page of a PDF onto one tall continuous page, in order — the single-scroll view of a short document, and the starting point for long-image exports. Pages keep their own widths, centred on the widest. Very long documents make very tall pages; viewers handle them, printers will not."},["special","pdfMode","fileAccept","sample"]),
__lt("pdf/pdf-altmerge",{id:"pdf-altmerge",cat:"PDF",name:"Alternate Merge (Interleave Two PDFs)",desc:"Merge two PDFs by alternating their pages — A1, B1, A2, B2… — for marrying two partial scans or interleaving a document with its annexes. The first file is PDF A, the second is PDF B. If one file runs out, the other’s remaining pages follow in order. (Front/back scanner passes? Interleave Front/Back Scans adds a reversed-backs option.)"},["special","pdfMode","fileAccept","fileMultiple","sample"]),
__lt("pdf/pdf-to-zip",{id:"pdf-to-zip",cat:"PDF",name:"PDF to ZIP (Page Images or Page PDFs)",desc:"Turn a PDF into a ZIP of page images — JPG, PNG, WebP, BMP or TIFF at your chosen DPI and JPEG quality, all pages or a range — or keep the classic one-PDF-per-page ZIP, copied untouched. All on your device."},["special","pdfMode","fileAccept","sample"]),
__lt("pdf/pdf-posterize",{id:"pdf-posterize",cat:"PDF",name:"Posterize PDF (Poster Tiles)",desc:"Blow each page up into a grid of tiles — 2×2, 3×3 or 4×4 sheets at the original page size — so a big poster, chart or map spans several normal pages and tapes together. Tile order is row by row, left to right, top to bottom; each tile is labelled in the result so assembly is not guesswork."},["special","pdfMode","fileAccept","fileOpts","sample"]),
__lt("pdf/pdf-invert",{id:"pdf-invert",cat:"PDF",name:"Invert PDF Colours",desc:"Invert page colours, white becomes black and black becomes white, for dark-mode reading of bright documents. Choose all, odd, even or typed pages, the output resolution, and whether photos keep their original colours. Inverted pages are rendered and rebuilt as images, so their text becomes part of the picture; pages you do not invert are copied untouched and stay selectable. The original is never changed."},["special","pdfMode","fileAccept","sample"]),
__lt("pdf/pdf-to-bmp",{id:"pdf-to-bmp",cat:"PDF",name:"PDF → BMP Images",desc:"Render PDF pages as true BMP images (24-bit, one per page, ZIP for several). BMP is uncompressed, so files are large — megabytes per page; Screen quality and a size estimate before converting keep that from being a surprise. For legacy tooling that asks for .bmp by name; JPG or PNG is far smaller."},["special","pdfMode","fileAccept","fileOpts","sample"]),
__lt("pdf/pdf-tables",{id:"pdf-tables",cat:"PDF",name:"PDF to Excel (XLSX) — Tables",desc:"Extract tables from a PDF into a real Excel .xlsx on this device: ruled-line grids and whitespace columns are detected, you choose a sheet per table, per page, or one combined sheet, and numbers, money, percents and dates are stored as typed values Excel can calculate with. CSV downloads are offered too: the first sheet alone, or every sheet as a ZIP of CSVs (one per table). Merged header cells are kept as real Excel merges. Scanned pages are read with the in-tool OCR fallback (up to 20 scanned pages per run) instead of producing an empty file."},["special", "pdfMode", "fileAccept", "fileOpts", "sample"]),
__lt("pdf/pdf-rasterize",{id:"pdf-rasterize",cat:"PDF",name:"Rasterize PDF",desc:"Rebuild a PDF with every page rendered to a high-resolution image — flattening layers, fonts and vector art into pixels. Use it to freeze a document exactly as it looks, or to make content non-extractable before sharing. The trade-off is stated plainly: text in the copy is no longer selectable or searchable, and the file usually grows."},["special","pdfMode","fileAccept","sample"]),
__lt("pdf/pdf-to-docx",{id:"pdf-to-docx",cat:"PDF",name:"PDF → DOCX (Page Breaks Kept)",desc:"Convert a PDF to a genuine Word .docx with headings, tables (merged cells kept), lists and embedded images rebuilt from the page, and a page break per PDF page so the document keeps its shape. One file, or several at once into a ZIP. Scanned pages are read with the in-tool OCR fallback (up to 20 scanned pages per run). Honest limit: a clean re-layout — exact fonts, columns and floating boxes can differ. Whole document by default, or choose pages."},["special","pdfMode","fileAccept","fileMultiple","fileOpts","sample"]),
__lt("pdf/pdf-bgcolor",{id:"pdf-bgcolor",cat:"PDF",name:"PDF Background Colour",desc:"Put a colour behind every page of a PDF — a soft cream for reading, a brand tint for handouts, or black for an inverted look. Page content is embedded untouched on top of the colour (text stays selectable); pages that were transparent get the full tint, and white page backgrounds painted by the source may cover it — the tool says which happened."},["special","pdfMode","fileAccept","fileOpts","sample"]),
__lt("pdf/pdf-stamp",{id:"pdf-stamp",cat:"PDF",name:"Stamp a PDF",desc:"Stamp a word or short phrase — APPROVED, PAID, DRAFT, RECEIVED — in a bordered stamp, the way a rubber stamp lands on paper. Pick a position or click the page to place it, on every page or one chosen page. A visible workflow mark, not a digital signature (the Sign tool covers signatures, and certified signing stays server-side by design)."},["special","pdfMode","fileAccept","fileOpts","sample"]),
__lt("pdf/pdf-toc",{id:"pdf-toc",cat:"PDF",name:"Add a Table of Contents Page",desc:"Prepend a contents page to a PDF from your own list — one entry per line, ‘Title — page’ (the page numbers refer to the ORIGINAL document; the contents page itself becomes page 1, and the tool says so on the page it adds). For reports assembled from parts, scanned bundles and course packs."},["special","pdfMode","fileAccept","fileOpts","sample"]),
__lt("pdf/pdf-bookmarks",{id:"pdf-bookmarks",cat:"PDF",name:"PDF Bookmarks — View & Edit",desc:"See a PDF's bookmark outline (the sidebar table of contents), or replace it with your own: leave the box empty and press Run to LIST the current bookmarks; type entries as 'Title — page' (indent with two spaces per level for nesting) to WRITE a new outline. pdf-lib has no outline API, so this tool writes the outline objects directly — verified round-trip: what it writes, it can read back."},["special","pdfMode","fileAccept","fileOpts","sample"])
);
TOOLS.push(
__lt("developer/qs-parse",{id:"qs-parse",cat:"Developer",name:"Query String Parser",desc:"Parse a URL or bare query string into a readable parameter table and a JSON object — repeated keys become arrays, percent-encoding is decoded. The companion to the Query String Builder."},["sample","run"]),
__lt("developer/curl-builder",{id:"curl-builder",cat:"Developer",name:"cURL Generator",desc:"Build a ready-to-paste cURL command. Line 1 is the URL, then any Header: value lines, a blank line, then the request body. Method and auth are options — the everyday reverse of the cURL converters."},["sample","extras","run"]),
__lt("developer/http-headers-ref",{id:"http-headers-ref",cat:"Developer",name:"HTTP Headers Reference",desc:"A searchable pocket reference for the HTTP headers that actually show up in API work — what each one does, which side sends it, and the gotcha that bites. Type to filter; leave the input empty for the full table."},["sample","run"]),
__lt("developer/git-ref",{id:"git-ref",cat:"Developer",name:"Git Command Reference",desc:"The git commands working developers actually reach for, in plain words — search by what you are trying to do ('undo', 'stash', 'cherry'). The companion to the Git Command Builder, which assembles commands interactively."},["sample","run"]),
__lt("developer/git-branch-gen",{id:"git-branch-gen",cat:"Developer",name:"Git Branch Name Generator",desc:"Turn a plain-English change description (and an optional ticket id) into clean, conventional branch names — slugified, lowercased, length-capped, with the variants teams actually use."},["sample","extras","run"]),
__lt("developer/regex-split",{id:"regex-split",cat:"Developer",name:"Regex Splitter",desc:"Split text wherever a regular expression matches — the split() companion to the Regex Tester. Shows every part, its index, and what the separator was."},["sample","extras","run"]),
__lt("developer/jwt-sign",{id:"jwt-sign",cat:"Developer",name:"JWT Generator / Signer",desc:"Create and sign a real JWT (HS256 / HS384 / HS512) from a JSON payload and a shared secret, using Web Crypto — the token is signed in this tab and the secret never leaves it. Pair with the JWT Decoder to inspect the result."},["sample","extras","run"]),
__lt("developer/secret-key-gen",{id:"secret-key-gen",cat:"Developer",name:"Secret Key Generator",desc:"Generate API keys, tokens and shared secrets from the browser's cryptographic random source — pick the encoding and length, get a batch of unique keys. Generated in this tab; nothing is stored or sent anywhere."},["noInput","extras","run"]),
__lt("developer/ascii-table",{id:"ascii-table",cat:"Developer",name:"ASCII Table",desc:"The full 0–127 ASCII chart — decimal, hex, octal and the control-character names — the reference you need when a protocol doc says 'terminate with 0x0A' or a file starts with a BOM."},["noInput","run"]),
__lt("developer/kb-shortcuts",{id:"kb-shortcuts",cat:"Developer",name:"Keyboard Shortcuts Reference",desc:"The shortcuts that pay rent daily — VS Code, the browser, and the terminal — searchable by action. Type to filter ('palette', 'tab', 'kill'), or leave empty for the whole sheet."},["sample","run"]),
__lt("developer/grid-8px",{id:"grid-8px",cat:"Developer",name:"8px Grid Calculator",desc:"Snap sizes onto the 8-point spacing grid every design system is built on: for each value you get the nearest grid steps, the snapped value, and the rem equivalent. Paste one value or many."},["sample","run"]),
__lt("developer/mock-json",{id:"mock-json",cat:"Developer",name:"Mock JSON Generator",desc:"Generate realistic fake records as a JSON array — people, products, orders or events with coherent fields (an order's total matches its quantity × price). Fixtures for front-ends, demos and pipeline tests without touching real data."},["sample","noInput","extras","run"]),
__lt("developer/semver-parse",{id:"semver-parse",cat:"Developer",name:"SemVer Parser & Comparator",desc:"Parse a semantic version into its parts, compare two versions, or test a version against a range (^, ~, >=, 1.2.x). Pre-release ordering follows the SemVer spec — alpha < alpha.1 < beta < rc.1 < release."},["sample","run"]),
__lt("developer/unicode-inspector",{id:"unicode-inspector",cat:"Developer",name:"Unicode Character Inspector",desc:"Inspect every character in a string: code point, UTF-8 bytes, UTF-16 units, HTML entity and escape forms, plus the Unicode block it lives in — for debugging the invisible (zero-width spaces, smart quotes, emoji) in data."},["sample","run"]),
__lt("developer/unicode-escape",{id:"unicode-escape",cat:"Developer",name:"Unicode Escape Converter",desc:"Convert text to and from escape forms: \\uXXXX (with surrogate pairs for emoji), code-point lists (U+0041), and HTML numeric entities — the formats that show up in JSON, Java properties files and legacy feeds."},["sample","extras","run"]),
__lt("developer/graphql-builder",{id:"graphql-builder",cat:"Developer",name:"GraphQL Query Builder",desc:"Build a GraphQL operation from an indented field list — two spaces per nesting level, one field per line, arguments in brackets kept as written. The structural companion to the GraphQL Formatter."},["sample","extras","run"]),
__lt("developer/openapi-viewer",{id:"openapi-viewer",cat:"Developer",name:"OpenAPI / Swagger Viewer",desc:"Paste an OpenAPI 3.x or Swagger 2.0 spec (JSON or YAML) and get the human view: title, version, servers and every endpoint with its parameters and response codes — no upload, no account, the spec is parsed in this tab."},["sample","run"]),
__lt("developer/ssh-keygen",{id:"ssh-keygen",cat:"Developer",name:"SSH Key Generator",desc:"Generate a real SSH key pair on this device with Web Crypto — RSA (2048 / 4096) or Ed25519. You get the OpenSSH public key line for authorized_keys and the private key as a PKCS#8 PEM. The pair is created in this tab and shown once: save the private key somewhere safe, it is not stored."},["noInput","extras","run"]),
__lt("developer/html-to-pdf",{id:"html-to-pdf",cat:"Developer",name:"HTML to PDF",desc:"Turn HTML into a clean PDF on this device: paste markup, load an .html file, or fetch a web address (your browser contacts that site directly — see the note in the tool), preview it live, and choose theme, paper, margins and page numbers. Headings, paragraphs, lists, tables, links and embedded images are laid out properly. Honest limit: this is a clean re-layout, not a browser print — floats, flex/grid positioning and web fonts do not carry over, and most sites block cross-site fetching (CORS), so URL fetch often needs the save-and-load workaround."},["sample", "extras", "run"])
);
TOOLS.push(
__lt("developer/keyboard-inspector",{id:"keyboard-inspector",cat:"Developer",name:"Keyboard Inspector",desc:"Press any key and see exactly what the browser reports: key, code, legacy keyCode, modifier state and repeat — for shortcut handling, game controls and 'why doesn't my handler fire?' debugging."},["noInput","widget","extras"]),
__lt("developer/css-playground",{id:"css-playground",cat:"Developer",name:"CSS Playground",desc:"A focused CSS sandbox: edit the stylesheet and watch a set of sample elements restyle live. Selectors are auto-scoped to the preview, so your experiments cannot leak into the hub's own styles."},["noInput","widget","extras"]),
__lt("developer/js-playground",{id:"js-playground",cat:"Developer",name:"JavaScript Playground",desc:"Run JavaScript in a sandboxed frame with its console captured beside the code — console.log, errors and all. Nothing runs in the hub's own page; the frame is rebuilt from scratch on every Run."},["noInput","widget","extras"]),
__lt("developer/code-to-image",{id:"code-to-image",cat:"Developer",name:"Code to Image",desc:"Turn a code snippet into a clean PNG for slides, docs and posts — monospace rendering with basic syntax colouring, on a dark or cream card. Rendered on a local canvas; download from the Download bar."},["noInput","widget","extras"]),
__lt("developer/og-image-gen",{id:"og-image-gen",cat:"Developer",name:"Open Graph Image Generator",desc:"Make the 1200×630 social-share image every page needs: title, subtitle and site name on a branded card, exported as a real PNG at full size. Drawn locally on canvas."},["noInput","widget","extras"]),
__lt("developer/placeholder-image",{id:"placeholder-image",cat:"Developer",name:"Placeholder Image Generator",desc:"Generate a placeholder PNG at any size with your own colours and label — for wireframes, layout tests and 'image goes here' slots, without hotlinking a placeholder service."},["noInput","widget","extras"]),
__lt("developer/websocket-tester",{id:"websocket-tester",cat:"Developer",name:"WebSocket Tester",desc:"Connect to a WebSocket server from this tab, send messages and read the replies live. Honest limits: the browser cannot set custom headers on the handshake, the server must accept connections from this page's origin, and it must be reachable over wss:// — if a server refuses, the log says so plainly."},["noInput","widget","extras"]),
__lt("developer/file-hash",{id:"file-hash",cat:"Developer",name:"File Hash / Fingerprint (Generate · Verify · Compare)",desc:"Fingerprint any file three ways, on this device: Generate MD5, SHA-1, SHA-256, SHA-384, SHA-512 and CRC-32 with copy buttons; Verify a file against a pasted expected hash (algorithm auto-detected from its length, match or mismatch verdict); or Compare two files byte-for-byte. Nothing is uploaded."},["special","fileAccept","fileOpts","sample"]),
__lt("developer/sprite-sheet",{id:"sprite-sheet",cat:"Developer",name:"Image Sprite Sheet Generator",desc:"Combine several images into one sprite sheet PNG on a tidy grid, with the CSS background-position rules for each sprite written out — the classic web-performance trick, done locally."},["special","fileMultiple","fileAccept","sample","fileOpts"]),
__lt("developer/app-icon-gen",{id:"app-icon-gen",cat:"Developer",name:"App Icon Generator",desc:"From one square image, the full app-icon set as a ZIP: iOS sizes (180 down to 40), Android sizes (512 down to 48) and a simple app manifest — generated locally, no upload, no watermark."},["special","fileAccept","sample"])
);
function initKbInspect(){
  var stage=$("kbStage");if(!stage)return;
  var hist=[];
  var locs=["standard","left","right","numpad"];
  function show(e,phase){
    var keyName=e.key===" "?"Space":e.key;
    $("kbBig").textContent=keyName;
    $("kbKey").textContent=e.key===" "?"' '(space)":e.key;
    $("kbCode").textContent=e.code||"—";
    $("kbKeyCode").textContent=(e.keyCode!=null?e.keyCode:"—");
    var mods=[];if(e.ctrlKey)mods.push("Ctrl");if(e.shiftKey)mods.push("Shift");if(e.altKey)mods.push("Alt");if(e.metaKey)mods.push("Meta");
    try{if(e.getModifierState&&e.getModifierState("CapsLock"))mods.push("CapsLock");}catch(err){}
    $("kbMods").textContent=mods.length?mods.join(" + "):"(none)";
    $("kbLoc").textContent=locs[e.location]||String(e.location||0);
    $("kbRepeat").textContent=e.repeat?"yes (held)":"no";
    if(phase==="down"){
      hist.unshift(keyName+"  ·  "+(e.code||""));
      hist=hist.slice(0,8);
      $("kbHist").innerHTML=hist.map(function(h){return esc(h);}).join("<br>");
    }
  }
  function onKey(e){
    if(e.key===" "||e.key.indexOf("Arrow")===0||e.key==="Tab")e.preventDefault();
    show(e,"down");
  }
  function onUp(e){show(e,"up");}
  stage.addEventListener("keydown",onKey);
  stage.addEventListener("keyup",onUp);
  stage.addEventListener("click",function(){stage.focus();});
  WIDGET.stops.push(function(){stage.removeEventListener("keydown",onKey);stage.removeEventListener("keyup",onUp);});
}
function initCssPlay(){
  var ta=$("cpCss"),prev=$("cpPrev");if(!ta||!prev)return;
  var styleEl=document.createElement("style");styleEl.id="cpStyleEl";
  prev.parentNode.insertBefore(styleEl,prev);
  function apply(){
    var css=ta.value||"";
    var scoped=css.replace(/([^{}]+)\{/g,function(m,sel){
      var s=sel.trim();
      if(!s||s.charAt(0)==="@"||s.indexOf("#cpPrev")===0)return m;
      return s.split(",").map(function(x){return "#cpPrev "+x.trim();}).join(", ")+" {";
    });
    styleEl.textContent=scoped;
  }
  ta.addEventListener("input",apply);
  apply();
  WIDGET.stops.push(function(){if(styleEl.parentNode)styleEl.parentNode.removeChild(styleEl);});
}
function initJsPlay(){
  var btn=$("jpRun"),frame=$("jpFrame"),ta=$("jpCode");
  if(!btn||!frame||!ta)return;
  function run(){
    var code=ta.value||"";
    var capture='<script>var _log=[];function _fmt(a){return a.map(function(x){try{return typeof x==="object"?JSON.stringify(x):String(x);}catch(e){return String(x);}}).join(" ");}["log","info","warn","error","table"].forEach(function(k){var orig=console[k];console[k]=function(){var line=(k==="log"?"":k.toUpperCase()+": ")+_fmt(Array.prototype.slice.call(arguments));_log.push(line);document.getElementById("out").textContent=_log.join("\\n");};});window.onerror=function(m,s,l){_log.push("ERROR: "+m+" (line "+l+")");document.getElementById("out").textContent=_log.join("\\n");};<\/script>';
    var user='<script>try{\n'+code.replace(/<\/script/gi,"<\\/script")+'\n}catch(e){console.error(e&&e.message?e.message:e);}<\/script>';
    var doc='<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;background:#1c1712;color:#f0e6d2}pre{margin:0;padding:12px 14px;white-space:pre-wrap}</style></head><body><pre id="out">Running…</pre>'+capture+user+'</body></html>';
    frame.srcdoc=doc;
  }
  btn.addEventListener("click",run);
  run();
}
function codeTokens(line){
  /* tiny heuristic colouriser: comments, strings, numbers, keywords */
  var kw=/\b(select|from|where|group|by|order|join|left|right|inner|outer|on|as|case|when|then|else|end|function|return|const|let|var|if|for|while|new|class|import|from|def|print|true|false|null|None|True|False)\b/gi;
  var escH=function(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");};
  var parts=[];
  var re=/(\/\/[^\n]*|--[^\n]*|#[^\n]*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?\b)/g;
  var last=0,m;
  function pushKw(text){
    var l2=0,mm;
    kw.lastIndex=0;
    while((mm=kw.exec(text))){parts.push({t:"pl",v:text.slice(l2,mm.index)});parts.push({t:"kw",v:mm[0]});l2=mm.index+mm[0].length;}
    parts.push({t:"pl",v:text.slice(l2)});
  }
  while((m=re.exec(line))){
    if(m.index>last)pushKw(line.slice(last,m.index));
    if(m[1])parts.push({t:"cm",v:m[1]});
    else if(m[2])parts.push({t:"st",v:m[2]});
    else if(m[3])parts.push({t:"nm",v:m[3]});
    last=m.index+m[0].length;
  }
  if(last<line.length)pushKw(line.slice(last));
  return parts.filter(function(p){return p.v!=="";});
}
function initCodeImg(){
  var cv=$("ciCanvas");if(!cv)return;
  var themes={dark:{bg:"#1c1712",ink:"#f0e6d2",kw:"#c4b5fd",st:"#86efac",nm:"#fca5a5",cm:"#8d7f6a",ln:"#6b5d4a"},cream:{bg:"#fffdf7",ink:"#26190e",kw:"#7c3aed",st:"#15803d",nm:"#c2410c",cm:"#a08b6d",ln:"#b8a888"}};
  function render(){
    var code=($("ciCode")&&$("ciCode").value)||"";
    var th=themes[($("ciTheme")&&$("ciTheme").value)||"dark"]||themes.dark;
    var fs=parseInt(($("ciFont")&&$("ciFont").value)||"17",10)||17;
    var nums=$("ciNums")&&$("ciNums").checked;
    var lines=code.split("\n");
    var ctx=cv.getContext("2d");
    var font=fs+"px ui-monospace, Menlo, Consolas, monospace";
    ctx.font=font;
    var numW=nums?ctx.measureText(String(lines.length)).width+18:0;
    var maxW=0;lines.forEach(function(l){maxW=Math.max(maxW,ctx.measureText(l).width);});
    var pad=26,lh=Math.round(fs*1.5);
    cv.width=Math.ceil(pad*2+numW+maxW)+4;
    cv.height=pad*2+lines.length*lh;
    ctx.fillStyle=th.bg;ctx.fillRect(0,0,cv.width,cv.height);
    ctx.font=font;ctx.textBaseline="top";
    lines.forEach(function(l,i){
      var y=pad+i*lh;
      if(nums){ctx.fillStyle=th.ln;ctx.fillText(String(i+1),pad,y);}
      var x=pad+numW;
      codeTokens(l).forEach(function(p){
        ctx.fillStyle=p.t==="kw"?th.kw:(p.t==="st"?th.st:(p.t==="nm"?th.nm:(p.t==="cm"?th.cm:th.ink)));
        ctx.fillText(p.v,x,y);
        x+=ctx.measureText(p.v).width;
      });
    });
  }
  ["ciCode","ciTheme","ciFont","ciNums"].forEach(function(id){var e=$(id);if(e)e.addEventListener("input",render);});
  var rb=$("ciRender");
  if(rb)rb.addEventListener("click",function(){render();cv.toBlob(function(b){if(b)dlBlob(b,"code-snippet.png");},"image/png");});
  render();
}
function wrapTextCtx(ctx,text,x,y,maxW,lh){
  var words=text.split(/\s+/),line="",lines=0;
  words.forEach(function(w){
    var test=line?line+" "+w:w;
    if(ctx.measureText(test).width>maxW&&line){ctx.fillText(line,x,y+lines*lh);line=w;lines++;}
    else line=test;
  });
  if(line){ctx.fillText(line,x,y+lines*lh);lines++;}
  return lines*lh;
}
function initOgImg(){
  var cv=$("ogCanvas");if(!cv)return;
  var themes={cream:{bg:"#faf1e2",ink:"#26190e",sub:"#7d6c57",bar:"#f2517c",chip:"#0e7a5f"},dark:{bg:"#171310",ink:"#f5ecdd",sub:"#cdbca3",bar:"#f2517c",chip:"#3ecf8f"},teal:{bg:"#0e7a5f",ink:"#ffffff",sub:"#d7f0e6",bar:"#ffcf4d",chip:"#ffffff"},pink:{bg:"#f2517c",ink:"#ffffff",sub:"#ffe3ec",bar:"#26190e",chip:"#ffffff"}};
  function render(){
    var th=themes[($("ogTheme")&&$("ogTheme").value)||"cream"]||themes.cream;
    var ctx=cv.getContext("2d");
    ctx.fillStyle=th.bg;ctx.fillRect(0,0,1200,630);
    ctx.fillStyle=th.bar;ctx.fillRect(0,0,1200,18);ctx.fillRect(0,612,1200,18);
    ctx.fillStyle=th.ink;ctx.font="800 64px Georgia, 'Times New Roman', serif";ctx.textBaseline="top";
    var used=wrapTextCtx(ctx,($("ogTitle")&&$("ogTitle").value)||"Title",70,92,1060,78);
    ctx.fillStyle=th.sub;ctx.font="400 32px Georgia, 'Times New Roman', serif";
    wrapTextCtx(ctx,($("ogSub")&&$("ogSub").value)||"",70,110+used,1000,44);
    ctx.fillStyle=th.chip;ctx.font="700 30px ui-monospace, Menlo, monospace";
    ctx.fillText(($("ogSite")&&$("ogSite").value)||"",70,540);
  }
  ["ogTitle","ogSub","ogSite","ogTheme"].forEach(function(id){var e=$(id);if(e)e.addEventListener("input",render);});
  var rb=$("ogRender");
  if(rb)rb.addEventListener("click",function(){render();cv.toBlob(function(b){if(b)dlBlob(b,"og-image-1200x630.png");},"image/png");});
  render();
}
function initPhImg(){
  var cv=$("phCanvas");if(!cv)return;
  function render(){
    var w=Math.min(4000,Math.max(16,parseInt(($("phW")&&$("phW").value)||"800",10)||800));
    var h=Math.min(4000,Math.max(16,parseInt(($("phH")&&$("phH").value)||"450",10)||450));
    cv.width=w;cv.height=h;
    var ctx=cv.getContext("2d");
    ctx.fillStyle=($("phBg")&&$("phBg").value)||"#fdebd5";ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=($("phFg")&&$("phFg").value)||"#26190e";ctx.globalAlpha=0.35;ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(w,h);ctx.moveTo(w,0);ctx.lineTo(0,h);ctx.stroke();
    ctx.globalAlpha=1;
    var label=(($("phText")&&$("phText").value)||"").trim()||(w+" × "+h);
    var fs=Math.max(14,Math.min(64,Math.floor(Math.min(w,h)/8)));
    ctx.fillStyle=($("phFg")&&$("phFg").value)||"#26190e";
    ctx.font="700 "+fs+"px ui-monospace, Menlo, monospace";
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText(label,w/2,h/2);
  }
  ["phW","phH","phBg","phFg","phText"].forEach(function(id){var e=$(id);if(e)e.addEventListener("input",render);});
  var rb=$("phRender");
  if(rb)rb.addEventListener("click",function(){render();cv.toBlob(function(b){if(b)dlBlob(b,"placeholder-"+cv.width+"x"+cv.height+".png");},"image/png");});
  render();
}
function initWsTest(){
  var log=$("wsLog");if(!log)return;
  var sock=null;
  function line(txt){log.textContent+=(log.textContent?"\n":"")+txt;log.scrollTop=log.scrollHeight;}
  function connect(){
    var url=(($("wsUrl")&&$("wsUrl").value)||"").trim();
    if(!url){line("Enter a wss:// URL first.");return;}
    if(sock){try{sock.close();}catch(e){}sock=null;}
    line("Connecting to "+url+" …");
    try{sock=new WebSocket(url);}
    catch(e){line("Could not start the connection: "+(e.message||e));return;}
    sock.onopen=function(){line("✓ Connected. The server accepted the handshake from this page.");};
    sock.onmessage=function(ev){
      if(typeof ev.data==="string")line("← "+ev.data);
      else if(ev.data instanceof Blob)line("← (binary frame, "+ev.data.size+" bytes)");
      else line("← (frame received)");
    };
    sock.onerror=function(){line("✗ Connection error — the server may be down, may require wss://, or may reject connections from this origin.");};
    sock.onclose=function(ev){line("Closed (code "+ev.code+(ev.reason?": "+ev.reason:"")+").");sock=null;};
  }
  var c=$("wsConnect"),d=$("wsClose"),s=$("wsSend"),cl=$("wsClear");
  if(c)c.addEventListener("click",connect);
  if(d)d.addEventListener("click",function(){if(sock){sock.close();line("Disconnect requested.");}});
  if(s)s.addEventListener("click",function(){
    if(!sock||sock.readyState!==1){line("Not connected — connect first.");return;}
    var msg=($("wsMsg")&&$("wsMsg").value)||"";
    sock.send(msg);line("→ "+msg);
  });
  if(cl)cl.addEventListener("click",function(){log.textContent="Log cleared.";});
  WIDGET.stops.push(function(){if(sock){try{sock.close();}catch(e){}sock=null;}});
}
/* Fingerprint: Generate / Verify / Compare (Parity Batch 4).
   Verify auto-detects the algorithm from the pasted hash length and
   tolerates case, spaces, colons and a 0x prefix. */
function sp4HashAll(f){
  return f.arrayBuffer().then(function(buf){
    var bytes=new Uint8Array(buf),out={};
    function hexOf(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return x.toString(16).padStart(2,"0");}).join("");}
    var jobs=[];
    if(typeof crypto!=="undefined"&&crypto.subtle){
      ["SHA-1","SHA-256","SHA-384","SHA-512"].forEach(function(alg){
        jobs.push(crypto.subtle.digest(alg,buf).then(function(d){out[alg]=hexOf(d);}).catch(function(){out[alg]=null;}));
      });
    }
    return Promise.all(jobs).then(function(){
      var t=sp4HashAll._t;
      if(!t){t=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);t.push(c>>>0);}sp4HashAll._t=t;}
      var crc=0xFFFFFFFF;
      for(var i=0;i<bytes.length;i++)crc=t[(crc^bytes[i])&0xFF]^(crc>>>8);
      out["CRC-32"]=((crc^0xFFFFFFFF)>>>0).toString(16).padStart(8,"0");
      out["MD5"]=(typeof SPX!=="undefined"&&SPX.md5Bytes)?SPX.md5Bytes(bytes):null;
      return out;
    });
  });
}
var SP4_HASH_BY_LEN={8:"CRC-32",32:"MD5",40:"SHA-1",64:"SHA-256",96:"SHA-384",128:"SHA-512"};
function sp4NormaliseHash(v){
  return String(v||"").trim().toLowerCase().replace(/^0x/,"").replace(/[\s:_-]/g,"");
}
if(typeof window!=="undefined")window.SP_HASH={normalise:sp4NormaliseHash,byLen:SP4_HASH_BY_LEN};
function runFileHash(f){
  var modeEl=document.querySelector('input[name="fpHashMode"]:checked');
  var mode=modeEl?modeEl.value:"generate";
  var expectedRaw=(($("fpExpectedHash")&&$("fpExpectedHash").value)||"");
  var expected=sp4NormaliseHash(expectedRaw);
  if(mode==="verify"){
    if(!expected){fileMsg("Paste the expected hash first - Verify compares this file against it. The algorithm is detected from its length.",false);
      var inp=$("fpExpectedHash");if(inp)inp.focus();return;}
    if(!/^[0-9a-f]+$/.test(expected)){fileMsg("That expected hash contains non-hex characters - paste the plain checksum (letters a-f and digits; spaces and colons are fine). Nothing was hashed.",false);return;}
    if(!SP4_HASH_BY_LEN[expected.length]){fileMsg("That hash is "+expected.length+" hex characters, which matches no known algorithm here (CRC-32 = 8, MD5 = 32, SHA-1 = 40, SHA-256 = 64, SHA-384 = 96, SHA-512 = 128). Check for a truncated paste. Nothing was hashed.",false);return;}
  }
  var second=null;
  if(mode==="compare"){
    var sf=$("fpSecondFile");
    second=sf&&sf.files&&sf.files[0];
    if(!second){fileMsg("Choose the second file to compare against - Compare needs two files. Nothing was hashed yet.",false);
      if(sf)sf.focus();return;}
  }
  fileMsg(mode==="verify"?"Verifying locally…":mode==="compare"?"Comparing locally…":"Hashing locally…",true);
  var jobs=[sp4HashAll(f)];
  if(second)jobs.push(sp4HashAll(second));
  Promise.all(jobs).then(function(results){
    var hashes=results[0],order=["MD5","SHA-1","SHA-256","SHA-384","SHA-512","CRC-32"];
    var rows=order.map(function(alg){
      var v=hashes[alg];
      return '<div style="display:flex;gap:8px;align-items:flex-start;border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:6px 0">'+
        '<strong style="min-width:64px">'+alg+'</strong>'+
        '<span class="mono" style="word-break:break-all;font-size:.82rem;flex:1">'+esc(v||"(unavailable in this browser)")+"</span>"+
        (v?'<button type="button" class="act2 sp4-copyhash" data-hash="'+v+'">Copy</button>':"")+"</div>";
    }).join("");
    var head='<p class="mono" style="font-size:.9rem">File: '+esc(f.name)+" · "+f.size.toLocaleString()+" bytes · "+esc(f.type||"unknown type")+"</p>";
    if(mode==="verify"){
      var alg=SP4_HASH_BY_LEN[expected.length],actual=hashes[alg];
      var match=!!actual&&actual===expected;
      var otherMatch=order.filter(function(a){return a!==alg&&hashes[a]===expected;})[0];
      $("fileResult").innerHTML=head+
        '<div style="border:2px solid '+(match?"var(--ok,#2e7d32)":"var(--err,#b3261e)")+';border-radius:12px;padding:12px;margin:10px 0">'+
        "<strong>"+(match?"✓ MATCH":"✗ MISMATCH")+" — "+alg+" (detected from the "+expected.length+"-character length)</strong>"+
        '<div class="mono" style="word-break:break-all;font-size:.82rem;margin-top:6px">Expected: '+esc(expected)+"<br>Actual:&nbsp;&nbsp; "+esc(actual||"(unavailable)")+"</div>"+
        '<p style="font-size:.9rem;margin:6px 0 0">'+(match?
          "This file is byte-for-byte the one that hash was made from.":
          "This file is NOT the one that hash was made from - a single different byte changes the whole hash. Re-download it, or check you pasted the hash for this exact file."+
          (otherMatch?" Note: the pasted value does match this file's "+otherMatch+", so the length pointed at the wrong algorithm - the file itself may be fine.":""))+"</p></div>"+rows;
      fileMsg(match?"Done — ✓ match ("+alg+"). Hashed locally, nothing uploaded.":"Done — ✗ mismatch ("+alg+"). See the verdict above.",match);
    }else if(mode==="compare"){
      var h2=results[1],same=hashes["SHA-256"]&&hashes["SHA-256"]===h2["SHA-256"];
      $("fileResult").innerHTML=head+'<p class="mono" style="font-size:.9rem">Second: '+esc(second.name)+" · "+second.size.toLocaleString()+" bytes</p>"+
        '<div style="border:2px solid '+(same?"var(--ok,#2e7d32)":"var(--err,#b3261e)")+';border-radius:12px;padding:12px;margin:10px 0">'+
        "<strong>"+(same?"✓ Identical files":"✗ Different files")+"</strong>"+
        '<p style="font-size:.9rem;margin:6px 0 0">'+(same?
          "SHA-256 matches, so the two files are byte-for-byte identical, whatever their names say.":
          "SHA-256 differs, so the contents differ somewhere - even if the sizes look the same. First file's hashes are below.")+"</p></div>"+rows;
      fileMsg(same?"Done — ✓ identical files (SHA-256 match).":"Done — ✗ different files (SHA-256 differs).",true);
    }else{
      $("fileResult").innerHTML=head+rows+
        '<p style="font-size:.88rem">Compare these against the publisher\'s checksums - a single different character means a different file. Or switch to the Verify tab and paste the expected hash for a plain match / mismatch verdict.</p>';
      fileMsg("Done — hashed locally, nothing uploaded.",true);
    }
    Array.prototype.forEach.call(document.querySelectorAll(".sp4-copyhash"),function(b){
      b.addEventListener("click",function(){
        var v=b.getAttribute("data-hash");
        function done(){b.textContent="Copied ✓";setTimeout(function(){b.textContent="Copy";},1600);}
        if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(done,function(){done();});
        else done();
      });
    });
    if(typeof spResultShow==="function"&&mode!=="generate"){
      /* verdict card already in fileResult; keep shell state tidy */
    }
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runSpriteSheet(files){
  var list=Array.prototype.slice.call(files);
  if(!list.length){fileMsg(tStr("chooseFirst"),false);return;}
  fileMsg("Building sprite sheet locally…",true);
  var cols=parseInt(($("ssCols")&&$("ssCols").value)||"0",10)||0;
  var pad=parseInt(($("ssPad")&&$("ssPad").value)||"0",10)||0;
  var imgs=[],urls=[];
  var loads=list.map(function(f,i){
    return new Promise(function(res,rej){
      var url=URL.createObjectURL(f);urls.push(url);
      var im=new Image();
      im.onload=function(){imgs[i]=im;res();};
      im.onerror=function(){rej(new Error("Could not read '"+f.name+"' as an image."));};
      im.src=url;
    });
  });
  Promise.all(loads).then(function(){
    var cellW=0,cellH=0;
    imgs.forEach(function(im){cellW=Math.max(cellW,im.width);cellH=Math.max(cellH,im.height);});
    var n=imgs.length;
    var c=cols>0?cols:Math.ceil(Math.sqrt(n));
    var rows=Math.ceil(n/c);
    var cv=document.createElement("canvas");
    cv.width=c*cellW+(c+1)*pad;cv.height=rows*cellH+(rows+1)*pad;
    var ctx=cv.getContext("2d");
    var css=[];
    imgs.forEach(function(im,i){
      var col=i%c,row=Math.floor(i/c);
      var x=pad+col*(cellW+pad)+(cellW-im.width)/2;
      var y=pad+row*(cellH+pad)+(cellH-im.height)/2;
      ctx.drawImage(im,x,y);
      var bgx=-(pad+col*(cellW+pad)),bgy=-(pad+row*(cellH+pad));
      css.push(".sprite-"+(i+1)+" { width: "+cellW+"px; height: "+cellH+"px; background-position: "+bgx+"px "+bgy+"px; }  /* "+list[i].name+" */");
    });
    urls.forEach(function(u){URL.revokeObjectURL(u);});
    cv.toBlob(function(blob){
      if(!blob){fileMsg("The sprite sheet could not be rendered.",false);return;}
      var outNameSp=spConvName(list[0],"png","sprite-sheet");
      var prev=URL.createObjectURL(blob);
      $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">'+n+' image(s) → one sheet, '+cv.width+'×'+cv.height+' px, cells '+cellW+'×'+cellH+'. '+outNameSp+' is staged on the Download bar.</p><img src="'+prev+'" alt="Sprite sheet preview" style="max-width:100%;border:1px solid var(--line);border-radius:10px"><label class="f">CSS (with background-image: url('+outNameSp+'))</label><textarea class="out" readonly style="min-height:130px">'+esc(css.join("\n"))+"</textarea>";
      spImgResult({slot:"file",file:list[0],blob:blob,name:outNameSp,keepPreview:true,againLabel:"Build another sheet",
        title:"Sprite sheet ready — "+outNameSp,
        lines:[n+(n===1?" image":" images")+" → one sheet, "+cv.width+"×"+cv.height+" px, cells "+cellW+"×"+cellH+" · "+fmtBytes(blob.size)+". The CSS for it is below the preview."]});
      fileMsg("Done — sprite sheet built locally.",true);
    },"image/png");
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runAppIcons(f){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP engine didn't load — reload the page.",false);return;}
  fileMsg("Generating icon set locally…",true);
  var url=URL.createObjectURL(f);
  var im=new Image();
  im.onload=function(){
    URL.revokeObjectURL(url);
    var zip=new JSZip();
    var sizes=[[180,"icon-180.png","iOS apple-touch-icon"],[167,"icon-167.png","iOS iPad"],[152,"icon-152.png","iOS iPad"],[120,"icon-120.png","iOS iPhone"],[87,"icon-87.png","iOS Spotlight"],[80,"icon-80.png","iOS Spotlight"],[58,"icon-58.png","iOS Settings"],[40,"icon-40.png","iOS Spotlight small"],[512,"icon-512.png","Android / PWA"],[192,"icon-192.png","Android / PWA"],[144,"icon-144.png","Android"],[96,"icon-96.png","Android"],[72,"icon-72.png","Android"],[48,"icon-48.png","Android"],[32,"favicon-32.png","Browser favicon"],[16,"favicon-16.png","Browser favicon"]];
    var side=Math.min(im.width,im.height);
    var jobs=sizes.map(function(sz){
      return new Promise(function(res){
        var cv=document.createElement("canvas");cv.width=sz[0];cv.height=sz[0];
        var ctx=cv.getContext("2d");
        ctx.drawImage(im,(im.width-side)/2,(im.height-side)/2,side,side,0,0,sz[0],sz[0]);
        cv.toBlob(function(b){
          if(b)b.arrayBuffer().then(function(ab){zip.file(sz[1],ab);res();});
          else res();
        },"image/png");
      });
    });
    Promise.all(jobs).then(function(){
      var manifest={name:"App",short_name:"App",icons:sizes.filter(function(s){return s[0]===192||s[0]===512;}).map(function(s){return {src:s[1],sizes:s[0]+"x"+s[0],type:"image/png"};}),display:"standalone"};
      zip.file("manifest.webmanifest",JSON.stringify(manifest,null,2));
      zip.file("README.txt","App icon set generated locally by Stackpile.\n\n"+sizes.map(function(s){return s[1]+" — "+s[2];}).join("\n")+"\n\nThe source image was centre-cropped to a square ("+side+"×"+side+" from "+im.width+"×"+im.height+").");
      return zip.generateAsync({type:"blob"});
    }).then(function(blob){
      var zipNameAi=spConvName(f,"zip","app-icons");
      spImgResult({slot:"file",file:f,blob:blob,name:zipNameAi,carryBlob:f,carryName:f.name,
        title:"App icons ready — "+zipNameAi,
        lines:[esc(f.name)+" · "+im.width+"×"+im.height+" · "+fmtBytes(f.size)+" → "+sizes.length+" icons + manifest.webmanifest + README in "+zipNameAi+" ("+fmtBytes(blob.size)+"). The source was centre-cropped to a square."],
        previewHtml:""});
      fileMsg("Done — icon set generated locally.",true);
    }).catch(function(e){fileMsg(e.message||String(e),false);});
  };
  im.onerror=function(){URL.revokeObjectURL(url);fileMsg("That file could not be read as an image.",false);};
  im.src=url;
}
var SLUG2CAT={};
/* Seed from CATORDER (app-part-13.js, loaded before this file), not only from
   the tools registered so far: Agent Skills tools register in app-02.js and
   Office tools in office-*.js, both AFTER this file, so a toolCats()-only map
   has no agent-skills/office entry when applyRoute first runs at the end of
   this file. That first pass fell through to goHome() and syncRoute rewrote
   the URL to "/", destroying the deep link before the later scripts (and
   office-ui.js's SLUG2CAT.office patch) could rescue it. The hardcoded list
   mirrors CATORDER as a fallback if it is ever unavailable at this point;
   toolCats() is still overlaid so any extra registered category resolves. */
(typeof CATORDER!=="undefined"&&CATORDER.length?CATORDER:["PDF","Images","Office","AI Tools","Data & Formats","Data Engineering","SQL & Databases","Developer","Business & Finance","Money","Files","Text","Utilities","Security","Design","Social & Marketing","Media","Productivity","Agent Skills","Students","Health","Medical Coding"]).forEach(function(c){SLUG2CAT[catSlug(c)]=c;});
toolCats().forEach(function(c){SLUG2CAT[catSlug(c[0])]=c[0];});
/* First path segments that are never category slugs. Category slugs come
   from catSlug(CATORDER): data-formats, sql-databases, data-engineering,
   developer, ai-tools, agent-skills, medical-coding, health, pdf, images,
   media, files, text, security, design, business-finance, money,
   social-marketing, utilities, students, productivity, office. */
var RESERVED_ROUTE={tool:1,blog:1,categories:1,discovery:1,directory:1,search:1,settings:1,library:1,recent:1,favorites:1,favourites:1,page:1,assets:1,admin:1,api:1};
/* Localized static pages live at /<lang><path> (edge-rendered); the SPA
   routes on the unprefixed path and the language is pinned by the
   middleware boot script (window.__SP_LOCALE / stackpile_lang_v1). */
var SP_LOCALES={es:1,fr:1,de:1,pt:1,id:1,vi:1,ar:1,ja:1,it:1,nl:1,pl:1,tr:1,ru:1,uk:1,zh:1,ko:1};
function stripLocale(path){
  var m=/^\/([a-z]{2})(\/.*)?$/.exec(path||"");
  if(m&&SP_LOCALES[m[1]])return m[2]||"/";
  return path;
}
/* Locale prefix preservation: logical routes stay unprefixed inside
   the SPA, but every URL written to history carries the active
   static locale (/de/tool/..., /ar/blog/...), so in-app navigation
   never drops the endpoint the picker/middleware landed on.
   English and in-place-only languages (hi/te/bn/ta/ur, native
   instant dictionary + Bergamot, no static pages) write unprefixed.

   Boot caveat: CUR_LANG defaults to "en" until shell-batch8 restoreLang
   runs, which is AFTER app-part-17's first syncRoute. Treating that
   default as authoritative made syncRoute strip /ru/... via replaceState,
   then restoreLang location.replace'd back to /ru/... — infinite reload
   on every localized deep link (owner: Russian → Blog). Prefer the URL
   prefix (and only then the middleware boot pin) while CUR_LANG is still
   the English default. Explicit non-English CUR_LANG still wins. */
(function spPinLocaleFromBoot(){
  var pin=window.__SP_LOCALE;
  if(!pin||!SP_LOCALES[pin]){
    try{
      var m=/^\/([a-z]{2})(\/|$)/.exec((typeof location!=="undefined"&&location.pathname)||"");
      if(m&&SP_LOCALES[m[1]])pin=m[1];
    }catch(e){}
  }
  if(!pin||!SP_LOCALES[pin])return;
  if(typeof CUR_LANG!=="undefined"&&CUR_LANG==="en"){
    CUR_LANG=pin;
    try{localStorage.setItem("stackpile_lang_v1",pin);}catch(e){}
  }
  if(!window.__SP_LOCALE)window.__SP_LOCALE=pin;
})();
function spActiveLocale(){
  var c=(typeof CUR_LANG!=="undefined"&&CUR_LANG)||"";
  /* Explicit non-English pick: static locales keep their prefix;
     in-place-only (hi/te/…) write unprefixed even if __SP_LOCALE lingers. */
  if(c&&c!=="en")return SP_LOCALES[c]?c:"";
  /* Default English before applyLang: keep whatever prefix is already
     in the URL so syncRoute cannot strip /ru/... and fight restoreLang.
     Do NOT fall back to __SP_LOCALE while CUR_LANG==="en" — that would
     re-prefix after an explicit English pick still mid-navigation. */
  try{
    var path=(typeof location!=="undefined"&&location.pathname)||"";
    var m=/^\/([a-z]{2})(\/|$)/.exec(path);
    if(m&&SP_LOCALES[m[1]])return m[1];
  }catch(e){}
  if(!c){
    var pin=window.__SP_LOCALE;
    if(pin&&SP_LOCALES[pin])return pin;
  }
  return "";
}
function spLocaleUrl(r){
  var loc=spActiveLocale();
  if(!loc)return r;
  var q=String(r||"/").indexOf("?");
  var p=q>=0?String(r).slice(0,q):String(r||"/");
  var rest=q>=0?String(r).slice(q):"";
  if(p==="/"||!p)return "/"+loc+"/"+rest;
  return "/"+loc+p+rest;
}
/* Prefix SPA-injected anchors so middle-click / open-in-new-tab stay on
   the active locale endpoint (edge HTML is already rewritten; client
   renders of blog cards, page bodies and tool grids are not). */
function spLocaleizeAnchors(root){
  if(!root||typeof root.querySelectorAll!=="function"||!spActiveLocale())return;
  var nodes=root.querySelectorAll('a[href^="/"]');
  for(var i=0;i<nodes.length;i++){
    var a=nodes[i],h=a.getAttribute("href");
    if(!h||h.charAt(1)==="/")continue;
    if(/^\/(assets|api|admin|functions|\.well-known)(\/|$)/.test(h))continue;
    var path=h.split(/[?#]/)[0];
    var m=/^\/([a-z]{2})(\/|$)/.exec(path);
    if(m&&SP_LOCALES[m[1]])continue;
    var next=spLocaleUrl(h);
    if(next&&next!==h)a.setAttribute("href",next);
  }
}
function readRouteRaw(){
  var hash=location.hash||"";
  if(hash.indexOf("#/")===0&&hash!=="#/")return hash.slice(2);
  if(location.protocol==="file:")return "";
  var path=stripLocale(location.pathname||"/");
  path=path.replace(/\/index\.html$/i,"/");
  if(path.length>1&&path.charAt(path.length-1)==="/")path=path.slice(0,-1);
  var rel=(!path||path==="/")?"":path.replace(/^\//,"");
  var search=(location.search||"").replace(/^\?/,"");
  if(!search)return rel;
  return rel?rel+"?"+search:"?"+search;
}
function routeNeedsApply(){
  var raw=readRouteRaw();
  return !!(raw&&raw!=="/");
}
function locKey(){
  var path=stripLocale(location.pathname||"/");
  path=path.replace(/\/index\.html$/i,"/");
  if(path.length>1&&path.charAt(path.length-1)==="/")path=path.slice(0,-1);
  if(!path)path="/";
  return path+(location.search||"");
}
function currentRoute(){
  var cl=document.body.classList,q=typeof routeQuery==="function"?routeQuery():"";
  if(cl.contains("focus")&&activeTool)return "/tool/"+activeTool.id+q;
  if(cl.contains("catv")&&typeof CATVIEW!=="undefined"&&CATVIEW.cat)return "/"+catSlug(CATVIEW.cat)+q;
  if(cl.contains("blogv"))return "/blog";
  if(cl.contains("pagev")&&typeof CURPAGE!=="undefined"&&CURPAGE){
    if(CURPAGE.article)return "/blog/"+CURPAGE.article;
    if(CURPAGE.key)return "/page/"+CURPAGE.key;
    return "/blog";
  }
  if(cl.contains("discv"))return "/discovery";
  if(cl.contains("dirv"))return "/directory";
  if(cl.contains("catsv"))return "/categories";
  if(cl.contains("wb"))return "/search"+q;
  if(cl.contains("settings"))return "/settings";
  if(cl.contains("library"))return (typeof navLib!=="undefined"&&navLib==="fav")?"/favorites":"/recent";
  return "/"+q;
}
TOOLS.push(
__lt("images/img-crop",{id:"img-crop",cat:"Images",name:"Image Cropper (Any Ratio)",desc:"Crop an image visually: drag the box on the picture, pull its handles, or type exact pixels — free shape or a locked ratio (1:1, 4:5, 3:2, 16:9, 9:16). Drawn locally on a canvas; the original file is untouched."},["special","imgMode","sample","extras"]),
__lt("images/img-stripmeta",{id:"img-stripmeta",cat:"Images",name:"Remove Image Metadata (EXIF Stripper)",desc:"Strip EXIF, GPS and camera metadata from a photo by re-encoding its pixels — the metadata blocks simply are not carried into the new file. Verify with the EXIF Viewer before and after. Re-encoding is the honest trade: a JPG re-saves at the quality you pick."},["special","imgMode","sample","extras"]),
__lt("images/img-effects",{id:"img-effects",cat:"Images",name:"Image Effects Studio",desc:"Eighteen one-click effects on a local canvas: film presets (Noir, Warm, Matte), Sepia, Duotone, Posterize, Threshold, Emboss, Edge Detection, Pencil Sketch, Halftone, Tint, Vignette, Film Grain, Blur, Gamma, Hue Shift and Solarize — with a strength slider so an effect can be a hint or a sledgehammer."},["special","imgMode","sample","extras"]),
__lt("images/img-cbsim",{id:"img-cbsim",cat:"Images",name:"Colour Blindness Simulator (Image)",desc:"See a photo, screenshot or chart as a reader with a colour-vision deficiency does: protanopia, deuteranopia, tritanopia, achromatopsia and the two common -anomaly forms, simulated with the standard Brettel / Machado-style matrices on a local canvas. For palette colours, the HEX simulator in Design does the same job per swatch."},["special","imgMode","sample","extras"]),
__lt("images/img-circle",{id:"img-circle",cat:"Images",name:"Circle Crop",desc:"Cut an image to a circle with a transparent surround — drag the circle to choose which part stays. Avatars and profile photos, exported as PNG so the corners stay transparent."},["special","imgMode","sample"]),
__lt("images/img-border",{id:"img-border",cat:"Images",name:"Add Border & Frame",desc:"Put a photo in a frame: padding in a background colour, a solid border line, and an optional soft shadow — the clean bordered look for posts, listings and print. Drawn locally; exported as PNG."},["special","imgMode","sample","extras"]),
__lt("images/img-caption",{id:"img-caption",cat:"Images",name:"Add Caption Bar to Image",desc:"Add a clean caption bar above or below an image — the editorial strip used for listings, before/afters and social posts — with your text, bar colour and text colour. The photo itself is not drawn on; the bar is added canvas around it."},["special","imgMode","sample","extras"]),
__lt("images/img-bgremove",{id:"img-bgremove",cat:"Images",name:"Background Remover (Colour Key)",desc:"Make a plain background transparent by colour key: sample the corner colour automatically, or key out white, green-screen green or blue, with tolerance and edge-softness sliders, a before/after preview over a checkerboard, and the option to replace the background with a colour instead. This is chroma keying for logos, product shots on plain backdrops and signatures — for messy real-world photo backgrounds, the AI Background Removal tool in AI Tools is the right engine."},["special","imgMode","sample","extras"]),
__lt("images/img-sigextract",{id:"img-sigextract",cat:"Images",name:"Signature Extractor",desc:"Lift a handwritten signature off a photo of paper: everything brighter than the threshold becomes transparent, the ink stays as dark pixels on transparency — a clean signature PNG for documents. Photograph the signature flat, in good light, for the cleanest edge."},["special","imgMode","sample","extras"]),
__lt("images/img-winframe",{id:"img-winframe",cat:"Images",name:"Window Frame Mockup (macOS · Windows)",desc:"Drop a screenshot into an operating-system window frame — macOS with its traffic-light buttons or Windows with its title bar and window controls — for docs, changelogs and store listings. Drawn locally; the Device Mockup Studio covers phones, tablets and laptops."},["special","imgMode","sample","extras"]),
__lt("images/img-viewer",{id:"img-viewer",cat:"Images",name:"Image Viewer",desc:"Open an image and actually look at it — it shows the moment you pick it, with a true zoom percentage, fit and 100% views, rotate-view, drag-to-pan and fullscreen, plus its dimensions, format and size. Shown from your device only; the file is never changed or uploaded."},["special","fileAccept","sample"]),
__lt("images/img-dimensions",{id:"img-dimensions",cat:"Images",name:"Image Dimensions & Details",desc:"Pick an image and its details show straight away: dimensions, aspect ratio, megapixels, format read from the file bytes, colour profile, DPI tag, transparency, print sizes and camera EXIF (make, model, date, GPS) — the numbers every upload form, ad spec and print brief asks for, read on your device."},["special","fileAccept","sample"]),
__lt("images/img-compare",{id:"img-compare",cat:"Images",name:"Image Compare (Difference View)",desc:"Compare two versions of an image with a draggable before/after slider, side-by-side and difference views, and the share of pixels that changed at a threshold you control. Pick the original first, then the edited version; different sizes are stretched to match and the result says so. Download the comparison when you are done."},["special","fileMultiple","fileAccept","sample"]),
__lt("images/img-combine",{id:"img-combine",cat:"Images",name:"Image Combiner & Stitcher",desc:"Join images into one: side by side, stacked vertically (the long-screenshot stitch), or in a grid — match the smallest size or keep originals, with gap, alignment and background of your choice. Product comparisons, before/afters and chat-screenshot stitches, drawn locally."},["special","fileMultiple","fileAccept","fileOpts","sample"]),
__lt("images/contact-sheet",{id:"contact-sheet",cat:"Images",name:"Contact Sheet Maker",desc:"Lay out many images in one captioned grid — the photographer's contact sheet: each frame labelled with its file name on a cell background you choose, ready to review, print or send for picks. Built locally as one PNG."},["special","fileMultiple","fileAccept","fileOpts","sample"]),
__lt("images/batch-transform",{id:"batch-transform",cat:"Images",name:"Batch Rotate, Flip & Crop",desc:"Fix a whole folder of images in one pass: rotate every file, flip horizontally or vertically, and crop each to the same aspect ratio — then download them all as one ZIP. With nothing to change, files are copied unchanged instead of being re-encoded bigger."},["special","fileMultiple","fileAccept","fileOpts","sample"]),
__lt("images/gif-maker",{id:"gif-maker",cat:"Images",name:"GIF Maker (Images → GIF)",desc:"Turn a sequence of images into an animated GIF: pick the frames in play order, set the width, frame delay and looping, and the hub's own GIF encoder assembles it locally — no upload, no watermark."},["special","fileMultiple","fileAccept","fileOpts","sample"]),
__lt("images/wallpaper-gen",{id:"wallpaper-gen",cat:"Images",name:"Wallpaper & Background Generator",desc:"Generate a background image at preset or custom sizes, with preview and download always in step: mesh gradients, linear gradients, noise grain, dots, grids, stripes, waves and checks in your two colours — for slides, posts, stream overlays and phone wallpapers. Drawn on a local canvas and downloaded as PNG."},["sample","noInput","extras","run"]),
__lt("media/audio-inspect",{id:"audio-inspect",cat:"Media",name:"Audio Inspector",desc:"Format, duration, sample rate, channels, peak and RMS level and approximate bitrate of an audio file — decoded locally with WebAudio, so the numbers describe the actual samples, not the file extension."},["special","audioMode","fileAccept","sample"]),
__lt("media/audio-waveform",{id:"audio-waveform",cat:"Media",name:"Waveform Viewer",desc:"Render an audio file's waveform as a PNG — the shape of the sound, channel 1, drawn locally from the decoded samples. For frequency-over-time, the Spectrogram Viewer is its sibling."},["special","audioMode","fileAccept","sample"]),
__lt("media/audio-tempo-change",{id:"audio-tempo-change",cat:"Media",name:"Change Tempo (Keep Pitch)",desc:"Make audio faster or slower WITHOUT the chipmunk effect: an overlap-add time-stretch (the same engine as the Pitch Shifter, run the other way) changes duration while pitch stays put. Exported as WAV, processed locally."},["special","audioMode","fileAccept","fileOpts","sample"]),
__lt("media/audio-silence",{id:"audio-silence",cat:"Media",name:"Remove Silence",desc:"Cut the dead air out of a recording: silences below a threshold that last longer than a minimum are removed, keeping a little padding at each cut so words are not clipped. Lectures, podcasts and voice notes, tightened locally and exported as WAV."},["special","audioMode","fileAccept","fileOpts","sample"]),
__lt("media/audio-channels",{id:"audio-channels",cat:"Media",name:"Stereo ↔ Mono Converter",desc:"Channel surgery on an audio file: mix stereo down to mono, duplicate mono to stereo, swap left and right, or keep only one channel. Exported as WAV, processed locally."},["special","audioMode","fileAccept","fileOpts","sample"]),
__lt("media/audio-towav",{id:"audio-towav",cat:"Media",name:"Audio to WAV Converter",desc:"Convert MP3, M4A, Ogg, FLAC — anything this browser can decode — to a WAV file, optionally resampled to 48 kHz, 44.1 kHz, 22.05 kHz or 16 kHz (the speech rate). WAV is uncompressed PCM: bigger files, zero further quality loss."},["special","audioMode","fileAccept","fileOpts","sample"]),
__lt("media/video-metadata",{id:"video-metadata",cat:"Media",name:"Video Metadata & Preview Frame",desc:"Duration, resolution, aspect ratio and file size of a video, plus a preview frame from its first second — the quick facts before you trim, convert or share, read locally without uploading the file."},["special","videoMode","fileAccept","sample"]),
__lt("media/video-thumbs",{id:"video-thumbs",cat:"Media",name:"Video Thumbnails Grid",desc:"A grid of evenly spaced thumbnails from across a video — the storyboard view for picking a moment, checking a render or making a preview sheet. Captured locally and exported as one PNG."},["special","videoMode","fileAccept","fileOpts","sample"]),
__lt("media/video-crop",{id:"video-crop",cat:"Media",name:"Crop Video",desc:"Crop a video to 1:1, 9:16, 4:5 or 16:9 (centred) and re-encode it in real time — the clip plays once while it is captured, exactly like the hub's other video tools. Output is WebM or MP4, whichever this browser can encode."},["special","videoMode","fileAccept","fileOpts","sample"]),
__lt("media/video-rotate",{id:"video-rotate",cat:"Media",name:"Rotate / Flip Video",desc:"Turn a sideways video upright (90°, 180°, 270°) or mirror it, re-encoded in real time while it plays once. Output is WebM or MP4, whichever this browser can encode."},["special","videoMode","fileAccept","fileOpts","sample"]),
__lt("media/video-speed",{id:"video-speed",cat:"Media",name:"Change Video Speed",desc:"Speed a video up or slow it down, re-encoded in real time. Where the browser supports it the audio keeps its pitch (the preservesPitch setting); otherwise the soundtrack shifts with the picture, like tape."},["special","videoMode","fileAccept","fileOpts","sample"]),
__lt("media/video-mute",{id:"video-mute",cat:"Media",name:"Remove Audio from Video",desc:"A silent copy of your video: the picture is re-encoded in real time with no audio track at all — not muted, removed. For screen recordings, B-roll and clips headed for a caption-only post."},["special","videoMode","fileAccept","sample"]),
__lt("media/video-extract-audio",{id:"video-extract-audio",cat:"Media",name:"Extract Audio from Video",desc:"Save a video's soundtrack on its own: the audio track is captured while the clip plays once and saved as a WebM audio file. For WAV or MP3-shaped needs, run the result through the Audio to WAV Converter afterwards."},["special","videoMode","fileAccept","sample"]),
__lt("media/webcam-photo",{id:"webcam-photo",cat:"Media",name:"Webcam Photo",desc:"Take a photo with your camera, with an optional 3- or 5-second countdown — the frame is captured on this device and downloaded as a PNG; nothing is streamed or uploaded anywhere. The browser will ask for camera permission."},["sample","noInput","widget","extras","run"]),
__lt("media/webcam-recorder",{id:"webcam-recorder",cat:"Media",name:"Webcam Recorder",desc:"Record video from your camera and microphone and save it as a WebM clip — talking-head takes, quick demos and video notes, recorded entirely on this device. The browser will ask for camera and microphone permission."},["sample","noInput","widget","extras","run"]),
__lt("media/freq-sweep",{id:"freq-sweep",cat:"Media",name:"Frequency Sweep Generator",desc:"A tone that glides from a low frequency to a high one — for testing speakers and headphones, finding room rattles, and checking what your ears still catch. Rendered locally to a WAV file."},["sample","noInput","extras","run"]),
__lt("media/dtmf-audio",{id:"dtmf-audio",cat:"Media",name:"DTMF Tone Generator (Audio)",desc:"Hear the actual dual tones behind a phone number: type digits (0-9, *, #, A-D) and get a WAV of the keypad tones, 120 ms per digit with short gaps — the audible sibling of the DTMF Tone Chart."},["sample","run"])
);
TOOLS.push(
__lt("pdf/pdf-pagesizes",{id:"pdf-pagesizes",cat:"PDF",name:"PDF Page Size & Orientation",desc:"Every page's exact size — points, inches and millimetres — plus orientation, rotation and the nearest standard paper name (A4, Letter, A3…). The preflight answer to 'what size is this PDF, really?', read locally."},["special","pdfMode","fileAccept","sample"]),
__lt("pdf/pdf-size-analyzer",{id:"pdf-size-analyzer",cat:"PDF",name:"PDF Size Analyzer",desc:"See what makes a PDF large: the bytes split between embedded images, page content, font programs, other streams and file structure — percentages that add up to 100, so you know whether compressing or downscaling images is the fix."},["special","pdfMode","fileAccept","sample"]),
__lt("pdf/pdf-font-inspector",{id:"pdf-font-inspector",cat:"PDF",name:"PDF Font Inspector",desc:"Which fonts a PDF actually uses, and whether they are embedded or standard reader fonts — read from the file itself. Pair with the PDF Inspector for the structural view."},["special","pdfMode","fileAccept","sample"]),
__lt("pdf/pdf-colorspace",{id:"pdf-colorspace",cat:"PDF",name:"PDF Colour Space Inspector",desc:"The colour spaces of a PDF's embedded images (DeviceRGB, DeviceCMYK, ICC-based…) and its annotation types — the print-intent check before a file goes to a press or a picky client portal."},["special","pdfMode","fileAccept","sample"]),
__lt("pdf/pdf-screenshot",{id:"pdf-screenshot",cat:"PDF",name:"PDF Page Screenshot (Region Capture)",desc:"Capture a region of one PDF page as a crisp PNG: choose the page, click to move the dashed capture box (or set the region in percent of the page) — a chart out of a report, a table out of a statement — rendered locally at 2× for sharpness."},["special","pdfMode","fileAccept","fileOpts","sample"]),
__lt("pdf/pptx-pdf",{id:"pptx-pdf",cat:"PDF",name:"PowerPoint (PPTX) → PDF",desc:"Convert PowerPoint .pptx decks to PDF on this device: one slide per page with positioned text, pictures, shapes and backgrounds from the Slide Studio engine — or 2/3/4/6-up handouts (3-up has ruled note lines) and speaker-notes pages. Several decks become a ZIP of PDFs. Honest limits: animations, transitions, charts and SmartArt do not carry over, and exact PowerPoint fonts are substituted."},["special", "fileAccept", "fileMultiple", "fileOpts", "sample"]),
__lt("data-and-formats/csv-charts",{id:"csv-charts",cat:"Data & Formats",name:"CSV Charts",desc:"Chart a CSV in one paste: first column is the labels, the numeric columns become the series — bar, line or pie (pie uses the first numeric column). Rendered as a crisp SVG above the output; the numbers stay yours and local."},["sample","extras","run"]),
__lt("developer/http-codegen",{id:"http-codegen",cat:"Developer",name:"HTTP Request Code Generator (fetch · Axios · HTTPie · cURL)",desc:"Write a request once — method and URL on the first line, headers below, a blank line, then the body — and get the same call as fetch(), Axios, HTTPie and cURL code, ready to paste. The converter sibling of the cURL Generator."},["sample","run"]),
__lt("text/dup-words",{id:"dup-words",cat:"Text",name:"Duplicate Word Finder",desc:"The words you lean on too hard — and the accidental doubles ('the the') that spellcheck waves through. Counts every repeated word with its frequency, then lists the back-to-back doubles separately, because they are different problems."},["sample","run"]),
__lt("text/repeat-phrases",{id:"repeat-phrases",cat:"Text",name:"Repeated Phrase Finder",desc:"Phrases of two to four words that appear more than once in a text — the boilerplate, the verbal tics and the copy-paste seams in docs, posts and proposals. Longest phrases first, with counts."},["sample","run"]),
__lt("text/fancy-plain",{id:"fancy-plain",cat:"Text",name:"Fancy Text to Plain Text",desc:"Turn Unicode-styled text (𝐛𝐨𝐥𝐝, 𝓈𝒸𝓇𝒾𝓅𝓉, Ⓑⓤⓑⓑⓛⓔ, sᴍᴀʟʟ ᴄᴀᴘs, strikethrough and upside-down pastes from social posts) back into ordinary letters you can search, sort and paste into a spreadsheet."},["sample","run"]),
__lt("design/font-pairing",{id:"font-pairing",cat:"Design",name:"Font Pairing Guide & CSS",desc:"Heading + body font pairings that actually work, with the CSS for each: type a mood — modern, editorial, playful, serious, technical, warm — or leave the box empty for the whole shelf. Every pairing uses widely available stacks, so the CSS drops straight into a project."},["sample","run"]),
__lt("design/font-preview",{id:"font-preview",cat:"Design",name:"Font Preview & Specimen",desc:"Preview a font file (TTF, OTF, WOFF, WOFF2) before you install or ship it: the file is loaded in this tab only, and a specimen renders in it — alphabet, figures and a headline at several sizes. Nothing is uploaded or installed."},["special","fileAccept","sample"]),
__lt("design/svg-viewer",{id:"svg-viewer",cat:"Design",name:"SVG Viewer & Inspector",desc:"Paste an SVG and see it rendered (scripts and event handlers stripped first), with its viewBox, dimensions, element counts and file size — the safe way to eyeball an icon or illustration you were handed."},["sample","extras","run"]),
__lt("design/neumorphism",{id:"neumorphism",cat:"Design",name:"Neumorphism CSS Generator",desc:"Soft-UI surfaces done properly: pick the background colour and get the flat, concave, convex and pressed variants as CSS — the two-shadow trick (dark bottom-right, light top-left) computed from your colour, with a live preview."},["sample","noInput","extras","run"]),
__lt("design/neobrutalism",{id:"neobrutalism",cat:"Design",name:"Neo-Brutalism CSS Generator",desc:"The thick-border, hard-shadow style this hub itself wears: pick an accent and a shadow offset and get card, button and input CSS with hover/active states that press the shadow down instead of fading it."},["sample","noInput","extras","run"]),
__lt("design/css-noise",{id:"css-noise",cat:"Design",name:"CSS Noise Generator",desc:"Film-grain texture as pure CSS: a tiny inline SVG turbulence tile, no image file to host. Set the opacity and tile size, copy the snippet onto any element."},["sample","noInput","extras","run"]),
__lt("files/folder-analyzer",{id:"folder-analyzer",cat:"Files",name:"Folder Overview & Size Analyzer",desc:"Drop in a folder's worth of files and see the shape of it: counts and total size by type, the largest files, and what share of the space each kind eats — the clean-up map before you archive, share or delete anything. Read locally; nothing is uploaded."},["special","fileMultiple","fileAccept","sample"]),
__lt("files/batch-rename-zip",{id:"batch-rename-zip",cat:"Files",name:"Batch Rename (Real Files → ZIP)",desc:"The rename, actually applied: choose files, give a pattern like photo-{n}.jpg ({n} is a padded counter), and download a ZIP holding renamed copies — originals untouched on disk. The Rename Plan tool is the dry-run sibling; this one does it."},["special","fileMultiple","fileAccept","fileOpts","sample"]),
__lt("utilities/resolution-calc",{id:"resolution-calc",cat:"Utilities",name:"Resolution Calculator",desc:"Megapixels, simplified aspect ratio and pixel density from a width, a height and (optionally) a screen diagonal — the three numbers behind every 'what resolution is this?' question."},["sample","noInput","extras","run"]),
__lt("utilities/factorial-calc",{id:"factorial-calc",cat:"Utilities",name:"Factorial Calculator (Exact)",desc:"Exact n! for large n — computed with big integers, so 100! comes out with every one of its 158 digits, plus the digit count and trailing zeros. Ordinary calculators quietly round these; this one cannot."},["sample","run"]),
__lt("utilities/log-calc",{id:"log-calc",cat:"Utilities",name:"Logarithm Calculator",desc:"Logarithms in any base, plus the three that have their own names — ln (base e), log₂ and log₁₀ — with the change-of-base shown so the number is never a black box."},["sample","noInput","extras","run"]),
__lt("utilities/modulo-calc",{id:"modulo-calc",cat:"Utilities",name:"Modulo Calculator",desc:"Modulo done carefully: the mathematical mod (always the divisor's sign — what clock arithmetic and hashing want), the programming remainder (truncated, what % gives in JS/C), and both quotients, side by side so the negative-number surprise stops being one."},["sample","noInput","extras","run"]),
__lt("utilities/working-days",{id:"working-days",cat:"Utilities",name:"Working Days Calculator",desc:"Business days between two dates, skipping weekends and any holidays you list: start | end | optional comma-separated holiday dates. Reports working days, weekend days, holidays that fell on weekdays, and the total span."},["sample","run"]),
__lt("utilities/noise-gen",{id:"noise-gen",cat:"Utilities",name:"Noise Generator (White · Pink · Brown)",desc:"Focus, sleep and test noise, generated locally and saved as WAV: white (equal energy per Hz), pink (equal per octave — the natural one), brown (deep rumble). Pick a type and a length; the file renders on this device."},["sample","noInput","extras","run"]),
__lt("business-and-finance/revenue-calc",{id:"revenue-calc",cat:"Business & Finance",name:"Revenue Calculator",desc:"Revenue now, and revenue projected month by month at a steady growth rate — the two-line model behind every forecast deck, with the cumulative total so the compounding is visible, not vibes."},["sample","noInput","extras","run"]),
__lt("business-and-finance/conversion-rate",{id:"conversion-rate",cat:"Business & Finance",name:"Conversion Rate Calculator",desc:"Conversions as a share of visitors — and the reverse question every target asks: how many conversions (or visitors) a goal rate actually needs. The CTR / CPC / CPM / ROAS family lives in the Ad Metrics Calculator; this is the funnel one."},["sample","noInput","extras","run"]),
__lt("social-and-marketing/social-canvas",{id:"social-canvas",cat:"Social & Marketing",name:"Social Post Canvas (All Platform Sizes)",desc:"One canvas for every platform size — Instagram post and story, X post and header, LinkedIn post and banner, YouTube thumbnail and channel banner, Open Graph — with your photo cover-fitted, a headline band, and an optional safe-area guide so nothing important hides under a profile picture or a progress bar."},["special","imgMode","sample","extras"]),
__lt("social-and-marketing/caption-formatter",{id:"caption-formatter",cat:"Social & Marketing",name:"Caption Formatter (Line Breaks & Hashtags)",desc:"Tidy a social caption the way the platforms demand: blank lines that survive Instagram and LinkedIn (a line of invisible filler where the apps would collapse yours), hashtags gathered into a clean block at the end, trailing spaces stripped — plus character counts for the caption as written."},["sample","run"])
);
function runImageMode4(f,mode,msg){
  var url=URL.createObjectURL(f),img=new Image();
  img.onload=function(){
    function done(){URL.revokeObjectURL(url);}
    function finish(cv,name,label,mime,extraLines){
      cv.toBlob(function(blob){
        if(!blob){msg.textContent="This browser could not produce that image.";msg.className="msg err";done();return;}
        var out=URL.createObjectURL(blob);
        var outName=spImgName(f,name);
        var lines=[spImgSummary(f,img.width,img.height,blob,cv.width,cv.height)];
        (extraLines||[]).forEach(function(n){lines.push(n);});
        spImgResult({file:f,blob:blob,name:outName,previewUrl:out,previewAlt:label+" version of your image",
          title:label+" — "+outName+" is ready",
          lines:lines});
        msg.textContent="Done — use the Download bar below.";msg.className="msg ok";done();
      },mime||"image/png",(parseInt(($("imgQuality")&&$("imgQuality").value)||"80",10)||80)/100);
    }
    function baseCanvas(w,h){var cv=document.createElement("canvas");cv.width=w||img.width;cv.height=h||img.height;return cv;}
    function hexRgb(hex){var n=parseInt((hex||"#000000").slice(1),16);return [n>>16&255,n>>8&255,n&255];}
    if(mode==="crop42"){
      var sx,sy,sw,sh;
      var pxX=parseFloat(($("icPxX")&&$("icPxX").value)||""),pxY=parseFloat(($("icPxY")&&$("icPxY").value)||"");
      var pxW=parseFloat(($("icPxW")&&$("icPxW").value)||""),pxH=parseFloat(($("icPxH")&&$("icPxH").value)||"");
      if(isFinite(pxW)&&pxW>0&&isFinite(pxH)&&pxH>0){
        sw=Math.min(img.width,pxW);sh=Math.min(img.height,pxH);
        sx=Math.max(0,Math.min(img.width-sw,isFinite(pxX)?pxX:0));
        sy=Math.max(0,Math.min(img.height-sh,isFinite(pxY)?pxY:0));
      }else{
        var ratio=parseFloat(($("icRatio")&&$("icRatio").value)||"")||0;
        if(ratio){
          var wpct=Math.max(5,Math.min(100,parseFloat(($("icW")&&$("icW").value)||"90")||90));
          sw=img.width*wpct/100;sh=sw/ratio;
          if(sh>img.height){sh=img.height;sw=sh*ratio;}
          sx=(img.width-sw)/2;sy=(img.height-sh)/2;
        }else{
          var px=parseFloat(($("icX")&&$("icX").value)||"0")||0,py=parseFloat(($("icY")&&$("icY").value)||"0")||0;
          var pw=parseFloat(($("icRW")&&$("icRW").value)||"100")||100,ph=parseFloat(($("icRH")&&$("icRH").value)||"100")||100;
          sx=img.width*px/100;sy=img.height*py/100;sw=img.width*Math.min(pw,100-px)/100;sh=img.height*Math.min(ph,100-py)/100;
        }
      }
      var cvC=baseCanvas(Math.max(1,Math.round(sw)),Math.max(1,Math.round(sh)));
      var ctxC=cvC.getContext("2d");
      var alphaC=(typeof spAlphaOf==="function")?spAlphaOf(f,img):false;
      var choiceC=($("icFmt")&&$("icFmt").value)||"auto";
      var mimeC=(typeof spB3bFmt==="function")?spB3bFmt(f,img,alphaC,choiceC):"image/png";
      if(mimeC==="image/jpeg"){ctxC.fillStyle="#ffffff";ctxC.fillRect(0,0,cvC.width,cvC.height);}
      ctxC.drawImage(img,sx,sy,sw,sh,0,0,cvC.width,cvC.height);
      var extC=mimeC==="image/jpeg"?"jpg":mimeC==="image/webp"?"webp":"png";
      var linesC=[];
      if(typeof spB3bFmtNote==="function")linesC.push(spB3bFmtNote(f,img,alphaC,choiceC));
      if(alphaC&&mimeC==="image/jpeg")linesC.push("Transparency was flattened onto white (JPG cannot keep it).");
      finish(cvC,"cropped."+extC,"Cropped",mimeC,linesC);return;
    }
    if(mode==="stripmeta"){
      var fmt=($("smFmt")&&$("smFmt").value)||"image/jpeg";
      var cvS=baseCanvas();var ctxS=cvS.getContext("2d");
      if(fmt==="image/jpeg"){ctxS.fillStyle="#ffffff";ctxS.fillRect(0,0,cvS.width,cvS.height);}
      ctxS.drawImage(img,0,0);
      /* Inventory the source bytes first, so the result can state
         exactly what was removed instead of asking for trust. */
      var scanPromise=(typeof spB4MetaScan==="function")
        ? f.arrayBuffer().then(function(buf){return spB4MetaScan(new Uint8Array(buf));}).catch(function(){return null;})
        : Promise.resolve(null);
      scanPromise.then(function(scan){
        cvS.toBlob(function(blob){
          if(!blob){msg.textContent="This browser could not re-encode that image.";msg.className="msg err";done();return;}
          blob.arrayBuffer().then(function(outBuf){
            var outBytes=new Uint8Array(outBuf);
            var clean=(typeof spB4MetaClean==="function")?spB4MetaClean(outBytes):null;
            var out=URL.createObjectURL(blob),ext=fmt==="image/png"?"png":"jpg";
            var outNameS=spConvName(f,ext,"clean");
            var linesSm=[spImgSummary(f,img.width,img.height,blob,cvS.width,cvS.height)];
            if(scan&&scan.items.length){
              linesSm.push("Removed from "+esc(f.name)+": "+esc(scan.items.join("; "))+".");
            }else if(scan){
              linesSm.push("No EXIF, GPS, XMP or text metadata was found in "+esc(f.name)+" to begin with — the copy is still re-encoded clean.");
            }
            linesSm.push(clean===true
              ? "Verified: the new file's bytes contain no EXIF/GPS/XMP/text metadata blocks (the browser may embed a standard sRGB colour profile — it carries no personal data). Double-check any time in the EXIF Viewer (next step below)."
              : "The new file was drawn pixel-by-pixel onto a fresh canvas, so metadata blocks are not carried over. Verify it in the EXIF Viewer (next step below).");
            if(fmt==="image/jpeg")linesSm.push("Saved as JPG at quality "+(parseInt(($("imgQuality")&&$("imgQuality").value)||"80",10)||80)+"% — transparency, if any, was flattened onto white.");
            spImgResult({file:f,blob:blob,name:outNameS,previewUrl:out,previewAlt:"Your image re-encoded without metadata",
              title:"Metadata removed — "+outNameS+" is ready",
              lines:linesSm});
            msg.textContent="Done — metadata stripped.";msg.className="msg ok";done();
          }).catch(function(){msg.textContent="This browser could not verify the cleaned file.";msg.className="msg err";done();});
        },fmt,(parseInt(($("imgQuality")&&$("imgQuality").value)||"80",10)||80)/100);
      });
      return;
    }
    if(mode==="circlecrop"){
      finish(spB5Render("circlecrop",img,1),"circle.png","Circle-cropped");return;
    }
    if(mode==="cbsim"){
      var type=($("cbType")&&$("cbType").value)||"protanopia";
      var cvB;
      try{cvB=spB5Render("cbsim",img,1);}
      catch(e){msg.textContent="Could not read pixels from that image.";msg.className="msg err";done();return;}
      finish(cvB,"colour-vision-"+type+".png","Simulated ("+type+")",null,
        ["Simulated with the standard Brettel / Machado-style matrix for "+type+". Compare all six types in the preview strip above — tap one to switch."]);
      return;
    }
    if(mode==="fxstudio"){
      var effect=($("fxEffect")&&$("fxEffect").value)||"noir";
      var cvF;
      try{cvF=spB5Render("fxstudio",img,1);}
      catch(e){msg.textContent="Could not read pixels from that image.";msg.className="msg err";done();return;}
      finish(cvF,"effect-"+effect+".png","Effect applied ("+effect+")",null,
        ["One of 18 effects, at "+(parseInt(($("fxAmt")&&$("fxAmt").value)||"80",10)||80)+"% strength. Every effect is previewed in the strip above the preview — tap one to switch without re-running."]);
      return;
    }
    if(mode==="borderframe"){
      finish(spB5Render("borderframe",img,1),"framed.png","Border & frame added");return;
    }
    if(mode==="captionbar"){
      var text=(($("capText")&&$("capText").value)||"").trim();
      if(!text){msg.textContent="Enter the caption text first — the preview shows where it will sit.";msg.className="msg err";done();return;}
      var cvCp=spB5Render("captionbar",img,1);
      finish(cvCp,"captioned.png","Caption bar added",null,
        cvCp.__spLines>1?["Your caption wraps over "+cvCp.__spLines+" lines — the bar grew to fit, nothing was cut off."]:null);
      return;
    }
    if(mode==="bgremove"){
      var oK=(typeof spBgOpts==="function")?spBgOpts():
        {keySel:($("bgKey")&&$("bgKey").value)||"auto",color:($("bgColor")&&$("bgColor").value)||"#ffffff",
         tol:parseFloat(($("bgTol")&&$("bgTol").value)||"48")||48,feather:43,out:"transparent",outColor:"#ffffff",fmt:"auto"};
      var resK;
      try{resK=spBgKeyCanvas(img,img.width,img.height,oK);}
      catch(e){msg.textContent="Could not read pixels from that image.";msg.className="msg err";done();return;}
      var pctK=Math.round(resK.pct);
      var linesK=["Key colour "+spBgRgbHex(resK.key)+" · "+pctK+"% of the image became "+
        (oK.out==="transparent"?"transparent.":"the new background.")];
      if(pctK<2)linesK.push("⚠ Almost nothing matched that colour — this may not be a plain background. Try Auto, raise the tolerance, or use the AI Background Removal tool for messy photos.");
      else if(pctK>95)linesK.push("⚠ Almost everything matched — the subject is probably the same colour as the background. Lower the tolerance and run again.");
      var mimeK=oK.out==="transparent"?"image/png":(oK.fmt==="image/png"?"image/png":"image/jpeg");
      var extK=mimeK==="image/jpeg"?"jpg":"png";
      var labelK=oK.out==="transparent"?"Background keyed out (PNG with transparency)":
        "Background replaced with "+(oK.out==="white"?"white":oK.outColor);
      linesK.push(oK.out==="transparent"?"Downloads as a transparent PNG cut-out — chain it into Add a watermark or the compressor below.":
        "Downloads as "+(mimeK==="image/jpeg"?"JPG":"PNG")+" on the new background colour.");
      finish(resK.canvas,"background-removed."+extK,labelK,mimeK,linesK);return;
    }
    if(mode==="sigextract"){
      var cvSi;
      try{cvSi=spB5Render("sigextract",img,1);}
      catch(e){msg.textContent="Could not read pixels from that image.";msg.className="msg err";done();return;}
      var invS=$("spSigInvert")&&$("spSigInvert").checked;
      finish(cvSi,"signature.png","Signature extracted (transparent PNG)",null,
        ["About "+cvSi.__spInkPct+"% of pixels were kept as ink"+(invS?" (dark-paper invert on — ink drawn dark)":"")
          +(cvSi.__spInkPct<0.2?". ⚠ Almost nothing was kept — lower the threshold and check the live preview.":cvSi.__spInkPct>60?". ⚠ Most of the page was kept — raise the threshold and check the live preview.":".")]);
      return;
    }
    if(mode==="winframe"){
      var styleW=($("wfStyle")&&$("wfStyle").value)||"mac";
      var cvW2=spB5Render("winframe",img,1);
      finish(cvW2,(styleW==="mac"?"macos":"windows")+"-window.png",
        (styleW==="mac"?"macOS":"Windows")+" window frame",null,
        ["Full width kept ("+img.width+" px) with a "+(cvW2.height-img.height)+" px title bar — no silent downscale."]);
      return;
    }
    if(mode==="socialsizes"){
      var sizeStr=($("scSize")&&$("scSize").value)||"1080x1080";
      var dims=sizeStr.split("x").map(Number),TW=dims[0],TH=dims[1];
      var cvSc=baseCanvas(TW,TH),ctxSc=cvSc.getContext("2d");
      ctxSc.fillStyle="#171310";ctxSc.fillRect(0,0,TW,TH);
      var scCover=Math.max(TW/img.width,TH/img.height),dw=img.width*scCover,dh=img.height*scCover;
      ctxSc.drawImage(img,(TW-dw)/2,(TH-dh)/2,dw,dh);
      var posSc=($("scPos")&&$("scPos").value)||"bottom";
      var titleSc=(($("scTitle")&&$("scTitle").value)||"").trim(),subSc=(($("scSub")&&$("scSub").value)||"").trim();
      if(posSc!=="none"&&(titleSc||subSc)){
        var bandH=Math.round(TH*0.2),bandY=posSc==="top"?0:TH-bandH;
        var grd=ctxSc.createLinearGradient(0,bandY,0,bandY+bandH);
        if(posSc==="top"){grd.addColorStop(0,"rgba(23,19,16,0.88)");grd.addColorStop(1,"rgba(23,19,16,0)");}
        else{grd.addColorStop(0,"rgba(23,19,16,0)");grd.addColorStop(1,"rgba(23,19,16,0.88)");}
        ctxSc.fillStyle=grd;ctxSc.fillRect(0,bandY,TW,bandH);
        var fsT=Math.round(TW*0.052);
        ctxSc.fillStyle="#ffffff";ctxSc.textAlign="left";ctxSc.textBaseline="alphabetic";
        ctxSc.font="800 "+fsT+"px Arial, sans-serif";
        var ty=posSc==="top"?bandY+fsT*1.5:TH-bandH+fsT*1.6;
        if(titleSc)ctxSc.fillText(titleSc,TW*0.05,ty);
        if(subSc){ctxSc.font="400 "+Math.round(fsT*0.55)+"px Arial, sans-serif";ctxSc.fillStyle="rgba(255,255,255,0.85)";ctxSc.fillText(subSc,TW*0.05,ty+fsT*0.85);}
      }
      if($("scSafe")&&$("scSafe").checked){
        ctxSc.save();ctxSc.strokeStyle="#ffd23e";ctxSc.lineWidth=3;ctxSc.setLineDash([14,10]);
        var mx=TW*0.06,my=TH*0.06;ctxSc.strokeRect(mx,my,TW-mx*2,TH-my*2);
        if(TH>TW*1.4){ctxSc.strokeRect(0,TH*0.25,TW,TH*0.5);}
        if(TW>TH*2){ctxSc.strokeRect(TW*0.27,TH*0.06,TW*0.46,TH*0.62);}
        ctxSc.fillStyle="#ffd23e";ctxSc.font="700 "+Math.round(TW*0.02)+"px Arial, sans-serif";ctxSc.textAlign="left";
        ctxSc.fillText("SAFE AREA — keep text & faces inside",mx+10,my+Math.round(TW*0.03));
        ctxSc.restore();
      }
      finish(cvSc,"social-"+TW+"x"+TH+".png","Social canvas "+TW+"×"+TH);return;
    }
    msg.textContent="Unknown image mode.";msg.className="msg err";done();
  };
  img.onerror=function(){msg.textContent="“"+f.name+"” could not be read as an image — it may be damaged, or a format this browser can’t open. Try a different copy, ideally JPG or PNG.";msg.className="msg err";URL.revokeObjectURL(url);};
  img.src=url;
}
function b42LoadImage(f){
  return new Promise(function(res,rej){
    var url=URL.createObjectURL(f),img=new Image();
    img.onload=function(){res({img:img,url:url});};
    img.onerror=function(){URL.revokeObjectURL(url);rej(new Error("“"+f.name+"” could not be read as an image — it may be damaged, or a format this browser can’t open. Try a different copy, ideally JPG or PNG."));};
    img.src=url;
  });
}
function b42Result(html){$("fileResult").innerHTML=html;}
function b42Pre(text){return '<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(text)+"</pre>";}
function runImgViewer(f){if(typeof spB6Viewer==="function"){spB6Viewer(f);return;}fileMsg("Viewer failed to load — reload the page.",false);}
function runImgDimensions(f){if(typeof spB6Dimensions==="function"){spB6Dimensions(f);return;}fileMsg("Details reader failed to load — reload the page.",false);}
function runImgCompare(files){if(typeof spB6Compare==="function"){spB6Compare(files);return;}fileMsg("Compare failed to load — reload the page.",false);}
function runImgCombine(files){
  if(files.length<2){fileMsg("Choose at least two images to combine.",false);return;}
  fileBusy(true);fileMsg("Combining…",true);
  var layout=($("cbLayout")&&$("cbLayout").value)||"side";
  var gap=Math.max(0,parseInt(($("cbGap")&&$("cbGap").value)||"12",10)||0);
  var bg=($("cbBg")&&$("cbBg").value)||"#ffffff";
  var sizeMode=($("cbSize")&&$("cbSize").value)||"match";
  var align=($("cbAlign")&&$("cbAlign").value)||"centre";
  var outFmt=($("cbFormat")&&$("cbFormat").value)||"image/png";
  Promise.allSettled(Array.prototype.map.call(files,function(f){return b42LoadImage(f).then(function(r){return {f:f,img:r.img,url:r.url};});})).then(function(rs){
    var ok=rs.filter(function(r){return r.status==="fulfilled";}).map(function(r){return r.value;});
    var failedNames=[];
    rs.forEach(function(r,i){if(r.status!=="fulfilled")failedNames.push(files[i].name);});
    if(ok.length<2){
      fileBusy(false);
      fileMsg("Only "+ok.length+" of "+files.length+" images could be read"+(failedNames.length?" (couldn't read: "+failedNames.join(", ")+")":"")+" — combining needs at least two readable images. Try JPG or PNG copies.",false);
      return;
    }
    var imgs=ok.map(function(r){return r.img;});
    var cv=document.createElement("canvas"),ctx,semantics="";
    function alignOff(container,item){return align==="start"?0:align==="end"?container-item:Math.round((container-item)/2);}
    if(layout==="side"){
      if(sizeMode==="keep"){
        var Hk=Math.max.apply(null,imgs.map(function(im){return im.height;}));
        cv.width=imgs.reduce(function(a,im){return a+im.width;},0)+gap*(imgs.length-1);cv.height=Hk;
        ctx=cv.getContext("2d");ctx.fillStyle=bg;ctx.fillRect(0,0,cv.width,cv.height);
        var xk=0;imgs.forEach(function(im){ctx.drawImage(im,xk,alignOff(Hk,im.height));xk+=im.width+gap;});
        semantics="Original sizes kept; row height = tallest image ("+Hk+" px), alignment "+align+".";
      }else{
        var Hc=Math.min.apply(null,imgs.map(function(im){return im.height;}));
        var widths=imgs.map(function(im){return Math.max(1,Math.round(im.width*Hc/im.height));});
        cv.width=widths.reduce(function(a,b){return a+b;},0)+gap*(imgs.length-1);cv.height=Hc;
        ctx=cv.getContext("2d");ctx.fillStyle=bg;ctx.fillRect(0,0,cv.width,cv.height);
        var x=0;imgs.forEach(function(im,i){ctx.drawImage(im,x,0,widths[i],Hc);x+=widths[i]+gap;});
        semantics="Every image scaled to the shortest height ("+Hc+" px) so the row lines up — nothing cropped.";
      }
    }else if(layout==="stack"){
      if(sizeMode==="keep"){
        var Wk=Math.max.apply(null,imgs.map(function(im){return im.width;}));
        cv.width=Wk;cv.height=imgs.reduce(function(a,im){return a+im.height;},0)+gap*(imgs.length-1);
        ctx=cv.getContext("2d");ctx.fillStyle=bg;ctx.fillRect(0,0,cv.width,cv.height);
        var yk=0;imgs.forEach(function(im){ctx.drawImage(im,alignOff(Wk,im.width),yk);yk+=im.height+gap;});
        semantics="Original sizes kept; column width = widest image ("+Wk+" px), alignment "+align+".";
      }else{
        var Wc=Math.min.apply(null,imgs.map(function(im){return im.width;}));
        var heights=imgs.map(function(im){return Math.max(1,Math.round(im.height*Wc/im.width));});
        cv.width=Wc;cv.height=heights.reduce(function(a,b){return a+b;},0)+gap*(imgs.length-1);
        ctx=cv.getContext("2d");ctx.fillStyle=bg;ctx.fillRect(0,0,cv.width,cv.height);
        var y=0;imgs.forEach(function(im,i){ctx.drawImage(im,0,y,Wc,heights[i]);y+=heights[i]+gap;});
        semantics="Every image scaled to the narrowest width ("+Wc+" px) so the column lines up — nothing cropped.";
      }
    }else{
      var cols=Math.ceil(Math.sqrt(imgs.length)),rows=Math.ceil(imgs.length/cols);
      var cellW=Math.min.apply(null,imgs.map(function(im){return im.width;})),cellH=Math.round(cellW*0.75);
      cv.width=cols*cellW+gap*(cols-1);cv.height=rows*cellH+gap*(rows-1);
      ctx=cv.getContext("2d");ctx.fillStyle=bg;ctx.fillRect(0,0,cv.width,cv.height);
      imgs.forEach(function(im,i){
        var cx=(i%cols)*(cellW+gap),cy=Math.floor(i/cols)*(cellH+gap);
        var sc=Math.max(cellW/im.width,cellH/im.height),dw=im.width*sc,dh=im.height*sc;
        ctx.save();ctx.beginPath();ctx.rect(cx,cy,cellW,cellH);ctx.clip();
        ctx.drawImage(im,cx+(cellW-dw)/2,cy+(cellH-dh)/2,dw,dh);ctx.restore();
      });
      semantics="Grid cells "+cellW+"×"+cellH+" px (from the smallest image); each image centre-cropped to fill its cell.";
    }
    ok.forEach(function(r){URL.revokeObjectURL(r.url);});
    cv.toBlob(function(blob){
      fileBusy(false);
      if(!blob){fileMsg("This browser could not produce the combined image.",false);return;}
      var u=URL.createObjectURL(blob);
      var extCb=outFmt==="image/jpeg"?"jpg":"png";
      var outNameCb=spConvName(ok[0].f,extCb,"combined");
      var inBytesCb=ok.reduce(function(s,r){return s+r.f.size;},0);
      var linesCb=[ok.length+" of "+files.length+" images · "+fmtBytes(inBytesCb)+" in → "+cv.width+"×"+cv.height+" · "+fmtBytes(blob.size)+spImgPct(inBytesCb,blob.size)+". "+semantics+" Gap "+gap+" px, background "+bg+(outFmt==="image/jpeg"?"; JPG flattens transparency onto that background":"")+"."];
      if(failedNames.length)linesCb.push("✗ Couldn't be read and left out: "+esc(failedNames.join(", "))+". The rest combined fine.");
      spImgResult({slot:"file",file:ok[0].f,blob:blob,name:outNameCb,previewUrl:u,previewAlt:"Combined image",
        againLabel:"Combine more images",
        title:"Combined "+ok.length+" of "+files.length+" images — "+outNameCb+" is ready",
        lines:linesCb});
      fileMsg("Done — combined image is ready: tap the Download button below to save it.",true);
    },outFmt,outFmt==="image/jpeg"?0.92:undefined);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function runContactSheet(files){
  if(!files.length){fileMsg("Choose the images for the sheet first.",false);return;}
  fileBusy(true);fileMsg("Building the sheet…",true);
  var colsReq=parseInt(($("csCols")&&$("csCols").value)||"4",10)||4;
  var cellBg=($("csBg")&&$("csBg").value)||"#ffffff";
  var captions=!(($("csCap")&&$("csCap").value)==="");
  Promise.allSettled(Array.prototype.map.call(files,function(f){return b42LoadImage(f).then(function(r){return {img:r.img,url:r.url,name:f.name,f:f};});})).then(function(rs){
    var items=rs.filter(function(r){return r.status==="fulfilled";}).map(function(r){return r.value;});
    var failedNames=[];
    rs.forEach(function(r,i){if(r.status!=="fulfilled")failedNames.push(files[i].name);});
    if(!items.length){
      fileBusy(false);
      fileMsg("None of those "+files.length+" file(s) could be read as images ("+failedNames.join(", ")+") — no sheet was made. Try JPG or PNG copies.",false);
      return;
    }
    var cols=Math.max(1,Math.min(colsReq,items.length));
    var cellW=360,cellH=270,capH=captions?30:0;
    var rows=Math.ceil(items.length/cols);
    var cv=document.createElement("canvas");cv.width=cols*cellW+(cols+1)*10;cv.height=rows*(cellH+capH)+(rows+1)*10;
    var ctx=cv.getContext("2d");ctx.fillStyle="#fffdf7";ctx.fillRect(0,0,cv.width,cv.height);
    var darkCell=cellBg==="#171310";
    items.forEach(function(it,i){
      var cx=10+(i%cols)*(cellW+10),cy=10+Math.floor(i/cols)*(cellH+capH+10);
      var sc=Math.min(cellW/it.img.width,cellH/it.img.height),dw=it.img.width*sc,dh=it.img.height*sc;
      ctx.fillStyle=cellBg;ctx.fillRect(cx,cy,cellW,cellH);
      ctx.drawImage(it.img,cx+(cellW-dw)/2,cy+(cellH-dh)/2,dw,dh);
      if(captions){
        ctx.fillStyle="#26190e";ctx.font="600 15px Arial, sans-serif";ctx.textAlign="center";
        var nm=it.name;while(ctx.measureText(nm).width>cellW-12&&nm.length>4)nm=nm.slice(0,-2);
        if(nm!==it.name)nm=nm.trim()+"…";
        ctx.fillText(nm,cx+cellW/2,cy+cellH+21);
      }
      URL.revokeObjectURL(it.url);
    });
    cv.toBlob(function(blob){
      fileBusy(false);
      if(!blob){fileMsg("This browser could not produce the contact sheet.",false);return;}
      var u=URL.createObjectURL(blob);
      var outNameCs=spConvName(items[0].f,"png","contact-sheet");
      var inBytesCs=items.reduce(function(s,it){return s+it.f.size;},0);
      var linesCs=[items.length+" of "+files.length+(items.length===1?" image":" images")+" · "+fmtBytes(inBytesCs)+" in → "+cols+" across × "+rows+" down · "+cv.width+"×"+cv.height+" · "+fmtBytes(blob.size)+spImgPct(inBytesCs,blob.size)+". Cell background "+(darkCell?"dark":cellBg)+"; transparency sits on that colour, frames fitted whole (never cropped)"+(captions?", file-name captions on":"; captions off")+"."];
      if(cols!==colsReq)linesCs.push("Columns reduced to "+cols+" because there are only "+items.length+" readable image(s).");
      if(failedNames.length)linesCs.push("✗ Couldn't be read and left out: "+esc(failedNames.join(", "))+". The rest are on the sheet.");
      spImgResult({slot:"file",file:items[0].f,blob:blob,name:outNameCs,previewUrl:u,previewAlt:"Contact sheet of your images",
        againLabel:"Make another sheet",
        title:"Contact sheet ready — "+outNameCs,
        lines:linesCs});
      fileMsg("Done — contact sheet is ready: tap the Download button below to save it.",true);
    },"image/png");
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function runBatchTransform(files){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP library didn't load — check your connection and reload the page.",false);return;}
  fileBusy(true);fileMsg("Transforming "+files.length+" image(s)…",true);
  var rot=parseInt(($("btRotate")&&$("btRotate").value)||"0",10)||0;
  var flip=($("btFlip")&&$("btFlip").value)||"";
  var ratio=parseFloat(($("btRatio")&&$("btRatio").value)||"")||0;
  var fmtChoice=($("btFormat")&&$("btFormat").value)||"";
  var noOp=!rot&&!flip&&!ratio;
  var zip=new JSZip(),chain=Promise.resolve(),doneCount=0,failedNames=[],usedNames={},renamed=0,report=[],copiedCount=0,formatChanged=[];
  function dedupe(outName){
    if(typeof spDedupeName==="function"){var d=spDedupeName(outName,usedNames);if(d!==outName)renamed++;return d;}
    if(usedNames[outName]){renamed++;outName=outName.replace(/(\.[^.]+)$/,"-2$1");}
    usedNames[outName]=1;return outName;
  }
  Array.prototype.forEach.call(files,function(f){
    chain=chain.then(function(){
      if(noOp&&!fmtChoice){
        /* Nothing to do: copy the original bytes — re-encoding a JPG
           photo as PNG here used to inflate the ZIP several times over. */
        return f.arrayBuffer().then(function(buf){
          var outName=dedupe(f.name);
          zip.file(outName,buf);doneCount++;copiedCount++;
          report.push("✓ "+f.name+" → "+outName+": copied unchanged ("+fmtBytes(f.size)+")");
        }).catch(function(){failedNames.push(f.name);report.push("✗ "+f.name+": could not be read — skipped.");});
      }
      return b42LoadImage(f).then(function(r){
        var img=r.img;
        var sw=img.width,sh=img.height;
        var tw,th,sx0,sy0;
        if(ratio){tw=sw;th=sw/ratio;if(th>sh){th=sh;tw=sh*ratio;}sx0=(sw-tw)/2;sy0=(sh-th)/2;}
        else{tw=sw;th=sh;sx0=0;sy0=0;}
        var swap=rot===90||rot===270;
        var cv=document.createElement("canvas");cv.width=Math.max(1,Math.round(swap?th:tw));cv.height=Math.max(1,Math.round(swap?tw:th));
        var ctx=cv.getContext("2d");
        var keepMap={"image/png":"image/png","image/webp":"image/webp","image/jpeg":"image/jpeg"};
        var useFmt=fmtChoice||keepMap[f.type]||"image/png";
        var ext=useFmt==="image/png"?"png":useFmt==="image/webp"?"webp":"jpg";
        if(useFmt==="image/jpeg"){ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);}
        ctx.translate(cv.width/2,cv.height/2);
        ctx.rotate(rot*Math.PI/180);
        if(flip==="h")ctx.scale(-1,1);if(flip==="v")ctx.scale(1,-1);
        ctx.drawImage(img,sx0,sy0,tw,th,-tw/2,-th/2,tw,th);
        URL.revokeObjectURL(r.url);
        return new Promise(function(res){cv.toBlob(function(b){
          if(b){
            var outName=dedupe(f.name.replace(/\.[^.]+$/,"")+"."+ext);
            zip.file(outName,b);doneCount++;
            var note="";
            if(!fmtChoice&&!keepMap[f.type]){note=" — became a PNG still (animation/vector not kept)";formatChanged.push(f.name);}
            report.push("✓ "+f.name+" → "+outName+": "+fmtBytes(f.size)+" → "+fmtBytes(b.size)+" · "+cv.width+"×"+cv.height+" "+ext.toUpperCase()+note);
          }else{failedNames.push(f.name);report.push("✗ "+f.name+": could not be encoded — skipped.");}
          res();
        },useFmt,useFmt==="image/png"?undefined:0.92);});
      }).catch(function(){failedNames.push(f.name);report.push("✗ "+f.name+": could not be read as an image — skipped. Try a JPG or PNG copy.");});
    });
  });
  chain.then(function(){
    if(!doneCount)throw new Error("None of those "+files.length+" file(s) could be processed ("+failedNames.join(", ")+") — no ZIP was made. Check the files open as images, or convert them to JPG/PNG first.");
    return zip.generateAsync({type:"blob"});
  }).then(function(zb){
    fileBusy(false);
    var inBytesBt=Array.prototype.reduce.call(files,function(s,x){return s+x.size;},0);
    var what=noOp?(copiedCount===doneCount?"copied unchanged (no rotation, flip or crop chosen — no re-encode, no inflation)":"re-encoded in the format you chose, dimensions unchanged")
      :"transformed (rotate "+rot+"°"+(flip?", flip "+flip:"")+(ratio?", cropped to ratio "+ratio:"")+")";
    var linesBt=[doneCount+" of "+files.length+(doneCount===1?" image":" images")+" "+what+" · "+fmtBytes(inBytesBt)+" in → "+fmtBytes(zb.size)+" ZIP"+spImgPct(inBytesBt,zb.size)+". Per-file details below."];
    if(failedNames.length)linesBt.push("✗ "+failedNames.length+" couldn't be processed and "+(failedNames.length===1?"is":"are")+" not in the ZIP: "+esc(failedNames.join(", "))+". The rest succeeded.");
    if(renamed)linesBt.push(renamed+" duplicate name(s) kept apart with -2/-3 suffixes — no file overwrote another.");
    spImgResult({slot:"file",file:files[0],blob:zb,name:spConvName(files[0],"zip","batch-transformed"),carryBlob:null,
      againLabel:"Transform more images",
      title:"Batch transformed — "+doneCount+" of "+files.length+" images in the ZIP",
      lines:linesBt,
      previewHtml:'<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(report.join("\n"))+"</pre>"});
    fileMsg("Done — the ZIP is ready: tap the Download button below to save it.",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function runGifMaker(files){
  if(files.length<2){fileMsg("Choose at least two images — they become the frames, in the order picked.",false);return;}
  fileBusy(true);fileMsg("Encoding GIF…",true);
  var targetW=Math.max(40,Math.min(1600,parseInt(($("gmWidth")&&$("gmWidth").value)||"480",10)||480));
  var delay=parseInt(($("gmDelay")&&$("gmDelay").value)||"20",10)||20;
  var loopVal=($("gmLoop")&&$("gmLoop").value)||"0";
  var loop=loopVal==="once"?-1:(parseInt(loopVal,10)||0);
  Promise.allSettled(Array.prototype.map.call(files,function(f){return b42LoadImage(f).then(function(r){return {f:f,img:r.img,url:r.url};});})).then(function(rs){
    var ok=rs.filter(function(r){return r.status==="fulfilled";}).map(function(r){return r.value;});
    var failedNames=[];
    rs.forEach(function(r,i){if(r.status!=="fulfilled")failedNames.push(files[i].name);});
    if(ok.length<2){
      fileBusy(false);
      fileMsg("Only "+ok.length+" of "+files.length+" images could be read"+(failedNames.length?" (couldn't read: "+failedNames.join(", ")+")":"")+" — a GIF needs at least two readable frames. Try JPG or PNG copies.",false);
      return;
    }
    var first=ok[0].img;
    var W=targetW,H=Math.max(2,Math.round(first.height*(targetW/first.width)));
    var cv=document.createElement("canvas");cv.width=W;cv.height=H;var ctx=cv.getContext("2d");
    var conformed=ok.some(function(r){return Math.abs(r.img.width/r.img.height-first.width/first.height)>0.01;});
    var frames=ok.map(function(r){
      ctx.fillStyle="#ffffff";ctx.fillRect(0,0,W,H);
      var sc=Math.max(W/r.img.width,H/r.img.height),dw=r.img.width*sc,dh=r.img.height*sc;
      ctx.drawImage(r.img,(W-dw)/2,(H-dh)/2,dw,dh);
      URL.revokeObjectURL(r.url);
      return gifQuantize(ctx.getImageData(0,0,W,H).data);
    });
    var bytes=gifEncode(frames,W,H,delay,loop);
    var blob=new Blob([bytes],{type:"image/gif"}),u=URL.createObjectURL(blob);
    fileBusy(false);
    var outNameG=spConvName(ok[0].f,"gif","animation");
    var inBytesG=ok.reduce(function(s,r){return s+r.f.size;},0);
    var loopText=loop<0?"plays once":loop===0?"loops forever":"plays "+(loop+1)+" times";
    var linesG=[frames.length+" frames from "+ok.length+" of "+files.length+" images · "+fmtBytes(inBytesG)+" in → "+W+"×"+H+" GIF · "+fmtBytes(blob.size)+spImgPct(inBytesG,blob.size)+". Frame delay "+(delay*10)+" ms, "+loopText+". Frame order: "+esc(ok.map(function(r){return r.f.name;}).join(" → "))+"."];
    if(conformed)linesG.push("Frames with a different shape were centre-cropped to the first frame's shape ("+first.width+"×"+first.height+") on white — reorder the queue if another frame should set the shape.");
    if(failedNames.length)linesG.push("✗ Couldn't be read and left out: "+esc(failedNames.join(", "))+". The rest became frames.");
    spImgResult({slot:"file",file:ok[0].f,blob:blob,name:outNameG,previewUrl:u,previewAlt:"Animated GIF made from your images",
      againLabel:"Make another GIF",
      title:"GIF ready — "+outNameG,
      lines:linesG});
    fileMsg("Done — GIF encoded locally. Use the Download bar below.",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function runFolderAnalyzer(files){
  if(!files.length){fileMsg("Choose the files (or a folder's contents) first.",false);return;}
  fileBusy(true);
  var byExt={},total=0,largest=[];
  Array.prototype.forEach.call(files,function(f){
    total+=f.size;
    var ext=(f.name.indexOf(".")>0?f.name.split(".").pop():"(none)").toLowerCase().slice(0,10);
    byExt[ext]=byExt[ext]||{count:0,size:0};byExt[ext].count++;byExt[ext].size+=f.size;
    largest.push(f);
  });
  largest.sort(function(a,b){return b.size-a.size;});
  var exts=Object.keys(byExt).sort(function(a,b){return byExt[b].size-byExt[a].size;});
  function barRow(label,count,size){
    var pct=total?size/total*100:0;
    return '<div style="margin:0 0 8px"><span class="mono" style="font-size:.86rem">'+esc(label)+' — '+count+' file(s) · '+fmtBytes(size)+' ('+pct.toFixed(1)+'%)</span><div style="height:10px;border:2px solid var(--ink);border-radius:6px;overflow:hidden;background:var(--panel)"><div style="height:100%;width:'+Math.max(1,pct)+'%;background:var(--accent)"></div></div></div>';
  }
  fileBusy(false);
  b42Result('<p class="mono" style="font-size:.92rem">'+files.length+' files · '+fmtBytes(total)+' total · average '+fmtBytes(Math.round(total/files.length))+' per file</p>'
    +exts.map(function(e){return barRow("."+e,byExt[e].count,byExt[e].size);}).join("")
    +'<p class="mono" style="font-size:.88rem;margin-top:12px">Largest files:</p>'
    +largest.slice(0,10).map(function(f,i){return '<p class="mono" style="font-size:.86rem;margin:2px 0">'+(i+1)+'. '+esc(f.name)+' — '+fmtBytes(f.size)+"</p>";}).join(""));
  fileMsg("Done — analysed locally.",true);
}
function runFontPreview(f){
  fileBusy(true);fileMsg("Loading font…",true);
  var url=URL.createObjectURL(f),fam="b42font"+Date.now();
  var face;
  try{face=new FontFace(fam,"url("+url+")");}catch(e){fileBusy(false);fileMsg("This browser cannot load font files this way (FontFace API missing).",false);return;}
  face.load().then(function(loaded){
    document.fonts.add(loaded);
    fileBusy(false);
    function spec(size,weight,text){return '<p style="font-family:\''+fam+'\',sans-serif;font-size:'+size+'px;font-weight:'+weight+';margin:6px 0;line-height:1.25">'+esc(text)+"</p>";}
    b42Result('<p class="mono" style="font-size:.9rem">'+esc(f.name)+' · '+(f.size/1024).toFixed(1)+' KB — loaded for this tab only, not installed.</p>'
      +spec(44,700,"Quarterly warehouse report")
      +spec(30,400,"Pack my box with five dozen liquor jugs")
      +spec(20,400,"ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz")
      +spec(20,700,"0123456789 ₹ $ € £ % & @ #")
      +spec(15,400,"The quick brown fox jumps over the lazy dog — Snowflake credits, dbt models and Airflow DAGs at 0123456789."));
    fileMsg("Done — specimen rendered in your font.",true);
  }).catch(function(){fileBusy(false);fileMsg("That file could not be parsed as a font.",false);});
}
function runBatchRenameZip(files){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP library didn't load — check your connection and reload the page.",false);return;}
  var pat=(($("brPattern")&&$("brPattern").value)||"").trim();
  if(!pat){fileMsg("Enter a name pattern first, e.g. photo-{n} or {name}-copy.",false);return;}
  var start=parseInt(($("brStart")&&$("brStart").value)||"1",10)||1;
  fileBusy(true);fileMsg("Renaming into a ZIP…",true);
  var zip=new JSZip(),used={},lines=[];
  Array.prototype.forEach.call(files,function(f,i){
    var n=String(start+i).padStart(3,"0");
    var base=f.name.replace(/\.[^.]+$/,""),ext=f.name.indexOf(".")>0?"."+f.name.split(".").pop():"";
    var out=pat.replace(/\{n\}/g,n).replace(/\{name\}/g,base);
    if(!/\.[A-Za-z0-9]{1,6}$/.test(out))out+=ext;
    if(used[out]){out=out.replace(/(\.[^.]+)?$/,function(m){return "-"+n+(m||"");});}
    used[out]=1;
    zip.file(out,f);
    lines.push(f.name+"  →  "+out);
  });
  zip.generateAsync({type:"blob"}).then(function(zb){
    fileBusy(false);dlBlob(zb,"renamed-files.zip");
    b42Result(b42Pre(lines.join("\n")+"\n\n"+files.length+" renamed cop"+(files.length===1?"y":"ies")+" in renamed-files.zip — your originals on disk are untouched."));
    fileMsg("Done — the ZIP is ready: tap the Download button below to save it.",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function runPptxPdf(f){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP library didn't load — check your connection and reload the page.",false);return;}
  if(typeof PDFLib==="undefined"){fileMsg("The PDF library didn't load — check your connection and reload the page.",false);return;}
  fileBusy(true);fileMsg("Reading the deck…",true);
  f.arrayBuffer().then(function(ab){return JSZip.loadAsync(ab);}).then(async function(zip){
    var names=Object.keys(zip.files).filter(function(n){return /^ppt\/slides\/slide\d+\.xml$/.test(n);}).sort(function(a,b){return parseInt(a.match(/\d+/)[0],10)-parseInt(b.match(/\d+/)[0],10);});
    if(!names.length)throw new Error("No slides found — is this really a .pptx file?");
    var doc=await PDFLib.PDFDocument.create();
    var font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
    var fontB=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
    function wrapText(t,maxCh){var words=t.split(/\s+/),lines=[],cur="";words.forEach(function(w){if((cur+" "+w).trim().length>maxCh&&cur){lines.push(cur);cur=w;}else cur=(cur?cur+" ":"")+w;});if(cur)lines.push(cur);return lines;}
    for(var si=0;si<names.length;si++){
      var xml=await zip.file(names[si]).async("string");
      var texts=[];var re=/<a:t>([^<]*)<\/a:t>/g,m;
      while((m=re.exec(xml))!==null){var tx=m[1].replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").trim();if(tx)texts.push(tx);}
      var page=doc.addPage([960,540]);
      page.drawRectangle({x:0,y:0,width:960,height:540,color:PDFLib.rgb(1,0.992,0.969)});
      var y=486;
      texts.forEach(function(tx,ti){
        var isTitle=ti===0,size=isTitle?30:17,fn=isTitle?fontB:font,maxCh=isTitle?44:88;
        wrapText(pdfSafeText(tx),maxCh).forEach(function(line){
          if(y<48)return;
          page.drawText(pdfSafeText(line).slice(0,110),{x:54,y:y,size:size,font:fn,color:PDFLib.rgb(0.15,0.1,0.05)});
          y-=size*1.45;
        });
        y-=isTitle?16:8;
      });
      page.drawText("Slide "+(si+1)+" of "+names.length,{x:54,y:24,size:10,font:font,color:PDFLib.rgb(0.55,0.48,0.4)});
    }
    var bytes=verifyPdfBytes(await doc.save());
    fileBusy(false);
    dlBlob(new Blob([bytes],{type:"application/pdf"}),"slides.pdf");
    b42Result(b42Pre(names.length+" slide(s) converted to slides.pdf — text-faithful: slide designs, images and animations do not carry over, as the tool states."));
    fileMsg("Done — slides.pdf is ready: tap the Download button below to save it.",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function b42LoadVideo(f){
  return new Promise(function(res,rej){
    var url=URL.createObjectURL(f),video=document.createElement("video");
    video.src=url;video.muted=true;video.playsInline=true;video.preload="auto";
    video.addEventListener("loadedmetadata",function(){
      /* Browser-recorded WebM files (screen recorders, MediaRecorder) report an infinite duration until the end is seen once. */
      if(video.duration===Infinity||isNaN(video.duration)){
        var fin=false,done=function(){if(fin)return;fin=true;video.removeEventListener("timeupdate",done);video.removeEventListener("seeked",done);try{video.currentTime=0;}catch(e){}res({video:video,url:url});};
        video.addEventListener("timeupdate",done);video.addEventListener("seeked",done);setTimeout(done,2500);
        try{video.currentTime=1e101;}catch(e){done();}
      }else res({video:video,url:url});
    });
    video.onerror=function(){URL.revokeObjectURL(url);rej(new Error("That file could not be played as a video in this browser."));};
  });
}
function runVideoMode2(mode,files){
  var f=files[0];
  function fail(e){fileBusy(false);fileMsg(e.message||String(e),false);}
  if(mode==="vmeta"){
    b42LoadVideo(f).then(function(r){
      var v=r.video,dur=v.duration||0;
      var lines=["File: "+f.name,"Duration: "+dur.toFixed(1)+" s","Resolution: "+v.videoWidth+" × "+v.videoHeight,"Aspect ratio: "+(v.videoWidth/Math.max(1,v.videoHeight)).toFixed(3)+":1","Size: "+(f.size/1048576).toFixed(2)+" MB","Approx. bitrate: "+(dur?Math.round(f.size*8/dur/1000)+" kbps":"—")];
      function showFrame(){
        var cv=document.createElement("canvas");cv.width=v.videoWidth;cv.height=v.videoHeight;
        cv.getContext("2d").drawImage(v,0,0);
        fileBusy(false);URL.revokeObjectURL(r.url);
        b42Result(b42Pre(lines.join("\n")));
        var p=document.createElement("p");p.className="mono";p.style.fontSize=".88rem";p.textContent="Preview frame (~1 s in):";$("fileResult").appendChild(p);
        cv.style.width="100%";cv.style.borderRadius="12px";cv.style.border="2px solid var(--ink)";$("fileResult").appendChild(cv);
        fileMsg("Done — video read locally.",true);
      }
      v.addEventListener("seeked",function onS(){v.removeEventListener("seeked",onS);showFrame();});
      try{v.currentTime=Math.min(1,Math.max(0,dur-0.1));}catch(e){showFrame();}
    }).catch(fail);
    return;
  }
  if(mode==="thumbs"){
    fileMsg("Capturing thumbnails…",true);
    b42LoadVideo(f).then(function(r){
      var v=r.video,dur=v.duration||0;
      if(!dur){fail(new Error("Could not read this video's duration."));return;}
      var count=parseInt(($("vtCount")&&$("vtCount").value)||"9",10)||9;
      var cols=count<=6?3:4,rows=Math.ceil(count/cols);
      var cellW=320,cellH=Math.max(2,Math.round(320*v.videoHeight/Math.max(1,v.videoWidth)));
      var cv=document.createElement("canvas");cv.width=cols*cellW;cv.height=rows*cellH;var ctx=cv.getContext("2d");
      ctx.fillStyle="#171310";ctx.fillRect(0,0,cv.width,cv.height);
      var idx=0;
      function step(){
        if(idx>=count){
          fileBusy(false);URL.revokeObjectURL(r.url);
          cv.toBlob(function(b){
            if(b){var u=URL.createObjectURL(b);b42Result('<p class="mono" style="font-size:.9rem">'+count+' thumbnails across '+dur.toFixed(1)+' s · '+cv.width+'×'+cv.height+'</p><img src="'+u+'" alt="Thumbnail grid from your video" style="max-width:100%;border-radius:12px;border:2px solid var(--ink)"><div class="actions"><a class="act" style="text-decoration:none" href="'+u+'" download="thumbnails.png">Download grid PNG</a></div>');}
            fileMsg("Done — thumbnails captured locally.",true);
          },"image/png");
          return;
        }
        v.currentTime=Math.min(dur-0.05,(idx+0.5)*dur/count);
      }
      v.addEventListener("seeked",function(){
        var cx=(idx%cols)*cellW,cy=Math.floor(idx/cols)*cellH;
        ctx.drawImage(v,cx,cy,cellW,cellH);
        ctx.fillStyle="rgba(23,19,16,0.75)";ctx.fillRect(cx,cy+cellH-22,64,22);
        ctx.fillStyle="#fff";ctx.font="600 12px Arial, sans-serif";
        ctx.fillText(((idx+0.5)*dur/count).toFixed(1)+"s",cx+6,cy+cellH-7);
        idx++;fileMsg("Capturing thumbnail "+idx+" of "+count+"…",true);
        step();
      });
      step();
    }).catch(fail);
    return;
  }
  if(mode==="mute"){
    fileMsg("Re-encoding silently in real time — the clip plays once while it is captured…",true);
    recordVideoReencode(f,{mute:true,bitrate:4000000,mimes:["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm","video/mp4"]}).then(function(res){
      fileBusy(false);showVideoResult(res,f,"Silent copy — the audio track was not carried into this file at all.",res.mime.indexOf("mp4")>=0?"silent.mp4":"silent.webm");
      fileMsg("Done — silent copy ready below.",true);
    }).catch(fail);
    return;
  }
  if(mode==="extractaudio"){
    if(typeof MediaRecorder==="undefined"){fail(new Error("MediaRecorder is not available in this browser."));return;}
    fileMsg("Extracting audio in real time — the clip plays once while its soundtrack is captured…",true);
    var urlX=URL.createObjectURL(f),vX=document.createElement("video");
    vX.src=urlX;vX.playsInline=true;vX.preload="auto";
    vX.onerror=function(){fail(new Error("That file could not be played as a video in this browser."));};
    vX.addEventListener("loadedmetadata",function(){
      var stream=null;
      try{stream=vX.captureStream?vX.captureStream():(vX.mozCaptureStream?vX.mozCaptureStream():null);}catch(e){}
      if(!stream||!stream.getAudioTracks().length){URL.revokeObjectURL(urlX);fail(new Error("This browser could not expose the video's audio track — the file may have no audio, or the browser blocks track capture for it."));return;}
      var audioOnly=new MediaStream(stream.getAudioTracks());
      var mimeX=["audio/webm;codecs=opus","audio/webm","audio/mp4"].filter(function(m){return MediaRecorder.isTypeSupported(m);})[0];
      if(!mimeX){URL.revokeObjectURL(urlX);fail(new Error("This browser offers no audio codec for MediaRecorder."));return;}
      var recX=new MediaRecorder(audioOnly,{mimeType:mimeX}),chunksX=[];
      recX.ondataavailable=function(ev){if(ev.data&&ev.data.size)chunksX.push(ev.data);};
      recX.onstop=function(){
        URL.revokeObjectURL(urlX);
        var blob=new Blob(chunksX,{type:mimeX}),u=URL.createObjectURL(blob);
        fileBusy(false);
        b42Result('<p class="mono" style="font-size:.9rem">Soundtrack extracted · '+(blob.size/1024).toFixed(0)+' KB · '+esc(mimeX)+'</p><audio controls src="'+u+'" style="width:100%"></audio><div class="actions"><a class="act" style="text-decoration:none" href="'+u+'" download="soundtrack.webm">Download audio</a></div>');
        fileMsg("Done — soundtrack ready below.",true);
      };
      WIDGET.stops.push(function(){try{if(recX.state!=="inactive")recX.stop();}catch(e){}try{vX.pause();}catch(e){}});
      vX.addEventListener("ended",function(){if(recX.state!=="inactive")recX.stop();});
      recX.start(200);
      vX.play().catch(function(){fail(new Error("The browser blocked playback — click the page once and run again."));});
    });
    return;
  }
  /* crop / vrotate / vspeed — one transform recorder */
  var op=mode;
  fileMsg("Re-encoding in real time — the clip plays once while it is captured…",true);
  b42RecordTransform(f,op).then(function(res){
    fileBusy(false);
    var note={crop:"Cropped (centred) and re-encoded.",vrotate:"Transformed and re-encoded.",vspeed:"Speed changed and re-encoded."}[op]||"Re-encoded.";
    showVideoResult(res,f,note,res.mime.indexOf("mp4")>=0?"video.mp4":"video.webm");
    fileMsg("Done — new copy ready below.",true);
  }).catch(fail);
}
function b42RecordTransform(file,op){
  return new Promise(function(resolve,reject){
    if(typeof MediaRecorder==="undefined"){reject(new Error("MediaRecorder is not available in this browser — video re-encoding needs Chrome, Edge, Firefox or Safari 14.1+."));return;}
    var mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm","video/mp4"].filter(function(m){return MediaRecorder.isTypeSupported(m);})[0];
    if(!mime){reject(new Error("This browser offers no usable MediaRecorder video codec."));return;}
    var url=URL.createObjectURL(file),video=document.createElement("video");
    video.src=url;video.playsInline=true;video.preload="auto";video.volume=0.25;
    var settled=false;
    function fail(e){if(settled)return;settled=true;URL.revokeObjectURL(url);reject(e);}
    video.onerror=function(){fail(new Error("That file could not be played as a video in this browser."));};
    video.addEventListener("loadedmetadata",function(){
      var vw=video.videoWidth,vh=video.videoHeight;
      var sx=0,sy=0,sw=vw,sh=vh,rot=0,flipH=false,flipV=false,rate=1;
      if(op==="crop"){
        var ratio=parseFloat(($("vcrRatio")&&$("vcrRatio").value)||"1")||1;
        if(vw/vh>ratio){sw=Math.round(vh*ratio);sx=Math.round((vw-sw)/2);}
        else{sh=Math.round(vw/ratio);sy=Math.round((vh-sh)/2);}
      }
      if(op==="vrotate"){
        var vop=($("vrOp")&&$("vrOp").value)||"r90";
        if(vop==="r90")rot=90;else if(vop==="r180")rot=180;else if(vop==="r270")rot=270;
        else if(vop==="fliph")flipH=true;else if(vop==="flipv")flipV=true;
      }
      if(op==="vspeed"){rate=parseFloat(($("vsRate")&&$("vsRate").value)||"1.5")||1.5;video.playbackRate=rate;try{video.preservesPitch=true;video.mozPreservesPitch=true;video.webkitPreservesPitch=true;}catch(e){}}
      var swap=rot===90||rot===270;
      var W=Math.max(2,Math.round((swap?sh:sw)/2)*2),H=Math.max(2,Math.round((swap?sw:sh)/2)*2);
      var cv=document.createElement("canvas");cv.width=W;cv.height=H;var ctx=cv.getContext("2d");
      var stream=cv.captureStream(30);
      if(video.captureStream){try{var vs=video.captureStream();vs.getAudioTracks().forEach(function(t){stream.addTrack(t);});}catch(e){}}
      var rec;
      try{rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4000000});}catch(e){fail(e);return;}
      var chunks=[];
      rec.ondataavailable=function(ev){if(ev.data&&ev.data.size)chunks.push(ev.data);};
      var raf=0;
      function draw(){
        ctx.save();
        ctx.fillStyle="#000";ctx.fillRect(0,0,W,H);
        ctx.translate(W/2,H/2);
        if(rot)ctx.rotate(rot*Math.PI/180);
        if(flipH)ctx.scale(-1,1);if(flipV)ctx.scale(1,-1);
        ctx.drawImage(video,sx,sy,sw,sh,-sw/2,-sh/2,sw,sh);
        ctx.restore();
        if(!settled)raf=requestAnimationFrame(draw);
      }
      rec.onstop=function(){
        cancelAnimationFrame(raf);if(settled)return;settled=true;
        URL.revokeObjectURL(url);
        resolve({blob:new Blob(chunks,{type:mime}),mime:mime,w:W,h:H,secs:(video.duration||0)/rate});
      };
      function stopRec(){try{video.pause();}catch(e){}if(rec.state!=="inactive")rec.stop();}
      video.addEventListener("ended",stopRec);
      var watcher=setInterval(function(){
        if(settled){clearInterval(watcher);return;}
        if(video.duration&&video.currentTime>=video.duration-0.05){clearInterval(watcher);stopRec();}
      },150);
      WIDGET.stops.push(function(){clearInterval(watcher);cancelAnimationFrame(raf);try{if(rec.state!=="inactive")rec.stop();}catch(e){}try{video.pause();}catch(e){}});
      rec.start(200);draw();
      video.play().catch(function(){fail(new Error("The browser blocked playback — click the page once and run again."));});
    });
  });
}
function initWebcam(){
  var video=$("wCamVideo"),msg=$("wCamMsg");
  if(!video)return;
  var d={stream:null,rec:null,chunks:[]};WIDGET.data.webcam=d;
  function say(t){if(msg)msg.textContent=t;}
  function stopStream(){if(d.stream){d.stream.getTracks().forEach(function(t){t.stop();});d.stream=null;}}
  WIDGET.stops.push(function(){if(d.rec&&d.rec.state!=="inactive"){try{d.rec.stop();}catch(e){}}stopStream();});
  var openBtn=$("wCamOpen");
  if(openBtn)openBtn.addEventListener("click",function(){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){say("This browser cannot open a camera here.");return;}
    var wantAudio=!!$("wRecStart");
    navigator.mediaDevices.getUserMedia({video:true,audio:wantAudio}).then(function(st){
      d.stream=st;video.srcObject=st;video.hidden=false;video.play();
      openBtn.disabled=true;
      var snap=$("wCamSnap");if(snap)snap.disabled=false;
      var rs=$("wRecStart");if(rs)rs.disabled=false;
      say("Camera on — everything stays on this device.");
    }).catch(function(){say("Camera permission was denied — allow it in the browser prompt, then open the camera again.");});
  });
  var snapBtn=$("wCamSnap");
  if(snapBtn)snapBtn.addEventListener("click",function(){
    if(!d.stream||!video.videoWidth){say("The camera is not ready yet.");return;}
    var delay=parseInt(($("wCamDelay")&&$("wCamDelay").value)||"0",10)||0;
    snapBtn.disabled=true;
    function shoot(){
      var cv=document.createElement("canvas");cv.width=video.videoWidth;cv.height=video.videoHeight;
      cv.getContext("2d").drawImage(video,0,0);
      cv.toBlob(function(b){
        snapBtn.disabled=false;
        if(!b){say("That photo could not be captured.");return;}
        dlBlob(b,"webcam-photo.png");
        var u=URL.createObjectURL(b),shot=$("wCamShot");
        if(shot)shot.innerHTML='<img src="'+u+'" alt="Your webcam photo" style="max-width:100%;border-radius:12px;border:2px solid var(--ink)">';
        say("Photo taken — it is staged on the Download bar below. Take another whenever you like.");
      },"image/png");
    }
    if(delay>0){var left=delay;say("Smile — photo in "+left+"…");var iv=setInterval(function(){left--;if(left<=0){clearInterval(iv);shoot();}else say("Smile — photo in "+left+"…");},1000);WIDGET.timers.push(iv);}
    else shoot();
  });
  var recStart=$("wRecStart"),recStop=$("wRecStop");
  if(recStart)recStart.addEventListener("click",function(){
    if(!d.stream){say("Open the camera first.");return;}
    if(typeof MediaRecorder==="undefined"){say("MediaRecorder is not available in this browser.");return;}
    d.chunks=[];
    try{d.rec=new MediaRecorder(d.stream);}catch(e){say("This browser could not start recording: "+(e.message||e));return;}
    d.rec.ondataavailable=function(ev){if(ev.data&&ev.data.size)d.chunks.push(ev.data);};
    d.rec.onstop=function(){
      var blob=new Blob(d.chunks,{type:d.rec.mimeType||"video/webm"});
      dlBlob(blob,"webcam-recording.webm");
      say("Recording saved — it is staged on the Download bar below ("+(blob.size/1048576).toFixed(2)+" MB).");
      if(recStart)recStart.disabled=false;if(recStop)recStop.disabled=true;
    };
    d.rec.start(200);
    recStart.disabled=true;if(recStop)recStop.disabled=false;
    say("Recording… press Stop & save when you are done.");
  });
  if(recStop)recStop.addEventListener("click",function(){if(d.rec&&d.rec.state!=="inactive")d.rec.stop();});
}
var ROUTE_SYNCING=false;
/* ---- Browser history (swipe-back / Back button) ----
   Every meaningful view change commits a real history entry, so the
   edge-swipe / browser Back returns to the previous in-app view
   (search results, category, …) instead of leaving the site, and
   Forward returns again. Before this, syncRoute only ever called
   replaceState: the whole session was a single history entry and
   swipe-back exited to the browser start page.
   Rules: path change = pushState; query-only change (search text,
   sort, tags) = replaceState on the current entry; restoring via
   popstate / in-app Back = replaceState (canonicalise only), never a
   new entry, so re-renders cannot duplicate entries. A deep link
   (first entry, non-home) gets its parent inserted beneath it, so
   Back lands on the category/blog/home instead of exiting. */
var SP_HIST={idx:0,route:null,seeded:false};
var SP_POPPING=false,SP_POP_SCROLL=0;
try{if(history.state&&history.state.sp)SP_HIST.idx=history.state.idx||0;}catch(e){}
try{if("scrollRestoration" in history)history.scrollRestoration="manual";}catch(e){}
function spRoutePath(r){return String(r||"/").split("?")[0];}
function spHistState(route,scroll){return {sp:1,idx:SP_HIST.idx,route:route,scroll:scroll||0};}
window.__spHistBack=function(){
  if(SP_HIST.idx>0){try{history.back();return true;}catch(e){}}
  return false;
};
function spParentRoute(r){
  var parts=spRoutePath(r).split("/").filter(function(x){return x.length;});
  if(parts[0]==="tool"&&parts[1]){
    var t=(typeof toolById==="function")?toolById(parts[1]):null;
    if(t&&t.cat&&typeof catSlug==="function")return "/"+catSlug(t.cat);
    return "/categories";
  }
  if(parts[0]==="blog"&&parts[1])return "/blog";
  return "/";
}
function spSeedDeepLink(){
  if(SP_HIST.seeded||SP_POPPING||location.protocol==="file:")return;
  SP_HIST.seeded=true;
  var r=currentRoute();
  if(SP_HIST.idx!==0||spRoutePath(r)==="/"){
    /* Home start (or reload mid-session): commit this entry as the
       baseline the first navigation pushes on top of. */
    if(SP_HIST.route===null){
      SP_HIST.route=r;
      try{history.replaceState(spHistState(r,history.state&&history.state.sp?history.state.scroll||0:0),"",spLocaleUrl(r));}catch(e){}
    }
    return;
  }
  var parent=spParentRoute(r);
  try{
    history.replaceState({sp:1,idx:0,route:parent,scroll:0},"",spLocaleUrl(parent));
    SP_HIST.idx=1;
    history.pushState(spHistState(r,0),"",spLocaleUrl(r));
    SP_HIST.route=r;
  }catch(e){}
}
/* Keep the current entry's scroll position fresh (throttled) so Back
   and Forward restore where the user actually was. */
var SP_SCROLL_T=0;
window.addEventListener("scroll",function(){
  if(!SP_HIST.route||SP_POPPING)return;
  var now=Date.now();if(now-SP_SCROLL_T<400)return;SP_SCROLL_T=now;
  try{
    var st=history.state;
    if(st&&st.sp)history.replaceState(spHistState(SP_HIST.route,window.scrollY||0),"",spLocaleUrl(SP_HIST.route));
  }catch(e){}
},{passive:true});
function syncRoute(){
  /* file:// has no server to resolve /tool/<id>. Keep the local file URL. */
  if(location.protocol==="file:")return;
  /* Tool deep links are held until the final boot pass (widget init lives
     in later scripts), while the boot default selectTool("json-format")
     runs first. With a prerendered body class="focus" in the served HTML,
     currentRoute() would report the boot default tool and the body-class
     MutationObserver -> syncNav -> syncRoute chain would rewrite the URL
     to /tool/json-format before the final pass could open the real tool.
     Until the final pass runs, never rewrite a held /tool/<id> URL to a
     different tool (or Home). */
  var r=currentRoute();
  if(!ROUTE_FINAL_DONE){
    var held=readRouteRaw().split("?")[0];
    if(held.indexOf("tool/")===0&&(!activeTool||held!=="tool/"+activeTool.id))return;
    /* Same rule for every other held deep link. A blog article whose
       entry registers in a later script (skill-*, preset-*, med-* auto
       articles) left the boot view on Home, and the body-class observer
       pushed "/" over /blog/<slug> about 0.5 s after load. Googlebot
       rendered that as a JS redirect to Home: the Search Console "Page
       with redirect" bucket for those URLs. */
    if(held&&spRoutePath(r)!=="/"+held)return;
  }
  var hashLeft=location.hash&&location.hash.indexOf("#/")===0&&location.hash!=="#/";
  if(locKey()===r&&!hashLeft&&SP_HIST.route===r&&(location.pathname+(location.search||""))===spLocaleUrl(r))return;
  ROUTE_SYNCING=true;
  try{
    if(SP_POPPING||NAVRESTORING||spRoutePath(r)===spRoutePath(locKey())||
       (SP_HIST.route===null&&ROUTE_FINAL_DONE&&!SP_HIST.seeded)){
      /* Boot canonicalisation (incl. unknown-route landing), popstate
         restore, or in-app-Back restore: current entry only. Note a
         home start's final boot pass only completes on window load,
         so this must not key off ROUTE_FINAL_DONE alone or a
         pre-load navigation would never push. */
      history.replaceState(spHistState(r,SP_POPPING?SP_POP_SCROLL:(history.state&&history.state.sp?history.state.scroll||0:0)),"",spLocaleUrl(r));
    }else if(SP_HIST.route===null||spRoutePath(r)!==spRoutePath(SP_HIST.route)){
      /* Real navigation: save where this entry was left, then push. */
      var leftRoute=SP_HIST.route===null?locKey():SP_HIST.route;
      history.replaceState(spHistState(leftRoute,window.scrollY||0),"",spLocaleUrl(leftRoute));
      SP_HIST.idx++;
      history.pushState(spHistState(r,0),"",spLocaleUrl(r));
    }else{
      /* Query-only refinement (search text / sort / tags). */
      history.replaceState(spHistState(r,history.state&&history.state.sp?history.state.scroll||0:0),"",spLocaleUrl(r));
    }
  }catch(e){}
  SP_HIST.route=r;
  ROUTE_SYNCING=false;
}
var ROUTE_FINAL_DONE=false;
/* Safety net: if a late script fails to load, still open the held route once everything has loaded.
   The final pass must also COMPLETE on a home start: routeNeedsApply()
   is false there, so applyRoute(true) never ran, ROUTE_FINAL_DONE stayed
   false forever, and syncRoute's deep-link hold guard then blocked every
   navigation after the first in the session (home -> category worked,
   category -> tool never updated the URL; same for search -> tool and
   categories -> favorites/settings/...). By window load every deferred
   boot script has registered, so the hold has nothing left to protect.
   SP_HIST.route distinguishes the two cases at load: null means a boot
   deep link is still held and must be applied; non-null means a route
   already committed (user navigated before load, or an early boot pass
   canonicalised it), so applying the URL again would clobber the
   current view — instead mark final and sync the view the user is on. */
window.addEventListener("load",function(){
  if(!ROUTE_FINAL_DONE&&SP_HIST.route===null&&typeof routeNeedsApply==="function"&&routeNeedsApply())applyRoute(true);
  if(!ROUTE_FINAL_DONE&&SP_HIST.route===null&&typeof routeNeedsApply==="function"&&routeNeedsApply()){
    /* applyRoute re-held the URL (late-registered tool, readyState not
       complete): keep the guard until a later pass applies it. */
    spSeedDeepLink();
    return;
  }
  ROUTE_FINAL_DONE=true;
  spSeedDeepLink();
  syncRoute();
});
function applyRoute(finalPass){
  if(finalPass)ROUTE_FINAL_DONE=true;
  var raw=readRouteRaw();
  var qpos=raw.indexOf("?");
  var h=raw;
  if(qpos>=0){ROUTEQ=parseRouteQuery(raw.slice(qpos+1));h=raw.slice(0,qpos);}
  var parts=h.split("/").filter(function(x){return x.length;});
  /* Tools and auto-articles registered by later scripts are not in TOOLS yet.
     Hold the URL so the next boot pass can open them instead of rewriting Home. */
  var holdUrl=false;
  NAVRESTORING=true;
  try{
    if(parts[0]==="admin"){
      /* Never run the SPA/tool loader on the owner console URL: hard-
         navigate to the static admin page (see _redirects + index guard). */
      try{location.replace("/admin/sponsors/index.html");}catch(e){}
    }
    else if(!parts.length)goHome();
    else if(parts[0]==="tool"&&parts[1]){
      /* Widget init functions (initRegexLive, initPdfStudio, ...) are defined by
         app-02.js and studios-pro.js, which load after this file. Opening the tool
         on an early pass threw a ReferenceError, so tool routes wait for the final pass. */
      if(!finalPass)holdUrl=true;
      else if(typeof toolById==="function"&&toolById(parts[1])){
        gotoTool(parts[1]);
        /* URL tool-state / mode preselect (B9). shell-b9.js applies it
           to the opened tool's controls; on the boot pass it may not
           be loaded yet, so it also self-applies from the URL on load. */
        if(ROUTEQ&&ROUTEQ.toolState&&Object.keys(ROUTEQ.toolState).length){
          if(typeof spSetToolState==="function")spSetToolState(parts[1],ROUTEQ.toolState);
          if(typeof window!=="undefined"&&window.spApplyToolState)window.spApplyToolState(parts[1],ROUTEQ.toolState);
        }else if(typeof spSetToolState==="function")spSetToolState(parts[1],{});
      }
      else if(finalPass&&typeof document!=="undefined"&&document.readyState!=="complete"){
        /* Late-registered tools (bundle stubs) may not exist yet on an early
           final pass. Hold the URL; the window-load pass re-applies. Bouncing
           here sent every bundle-tool deep link Home + palette. */
        holdUrl=true;ROUTE_FINAL_DONE=false;
      }
      else if(finalPass){
        goHome();
        /* Unknown tool link: land on Home with the search palette open on the slug. */
        if(typeof window.openCmdPalette==="function"&&parts[1]){setTimeout(function(){window.openCmdPalette(String(parts[1]).replace(/[-_]+/g," "));},350);}
      }
      else holdUrl=true;
    }
    else if(parts[0]==="categories")openCategories();
    else if(parts[0]==="blog"&&parts[1]){
      if(typeof articleBySlug==="function"&&articleBySlug(parts[1]))openArticle(parts[1]);
      else if(finalPass)openArticle(parts[1]);
      else holdUrl=true;
    }
    else if(parts[0]==="blog")openBlog();
    else if(parts[0]==="discovery")openDiscovery();
    else if(parts[0]==="directory")openDirectory();
    else if(parts[0]==="search")openSearch();
    else if(parts[0]==="settings")openSettings();
    else if(parts[0]==="recent")openLibrary("recent");
    else if(parts[0]==="favorites"||parts[0]==="favourites")openLibrary("fav");
    else if(parts[0]==="library")openLibrary(parts[1]==="fav"||parts[1]==="favorites"||parts[1]==="favourites"?"fav":"recent");
    else if(parts[0]==="page"&&parts[1]&&typeof PAGES!=="undefined"&&PAGES[parts[1]])openPage(parts[1]);
    else if(parts[0]&&!RESERVED_ROUTE[parts[0]]&&parts[0].indexOf(".")<0&&typeof SLUG2CAT!=="undefined"&&SLUG2CAT[parts[0]])openCategory(SLUG2CAT[parts[0]]);
    else goHome();
  }finally{NAVRESTORING=false;}
  if(!holdUrl&&typeof syncNav==="function")syncNav();
  if(finalPass&&!holdUrl)spSeedDeepLink();
}
window.addEventListener("popstate",function(e){
  if(ROUTE_SYNCING)return;
  var st=e&&e.state;
  if(st&&st.sp)SP_HIST.idx=st.idx||0;
  SP_POP_SCROLL=(st&&st.sp&&st.scroll)||0;
  SP_POPPING=true;
  try{applyRoute(true);}finally{SP_POPPING=false;}
  /* The legacy in-app stack no longer mirrors position after a
     browser Back/Forward; in-app Back delegates to history anyway. */
  if(typeof NAVHIST!=="undefined")NAVHIST.length=0;
  var y=SP_POP_SCROLL;
  setTimeout(function(){try{window.scrollTo({top:y,left:0,behavior:"instant"});}catch(err){window.scrollTo(0,y);}},90);
});
window.addEventListener("hashchange",function(){
  if(ROUTE_SYNCING)return;
  if(location.hash.indexOf("#/")===0)applyRoute(true);
});
document.addEventListener("click",function(e){
  if(!SHARE_FILES_OK)return;
  if(!(window.matchMedia&&window.matchMedia("(pointer: coarse)").matches))return;
  var t=e.target;
  if(!t||typeof t.closest!=="function")return;
  var a=t.closest('a[download]');
  if(!a)return;
  var href=a.getAttribute("href")||"";
  if(href.indexOf("blob:")!==0)return;
  e.preventDefault();
  var name=a.getAttribute("download")||"download";
  fetch(href).then(function(r){return r.blob();}).then(function(b){
    var f=new File([b],name,{type:b.type||"application/octet-stream"});
    if(navigator.canShare&&navigator.canShare({files:[f]}))return navigator.share({files:[f],title:name});
    throw new Error("share-unsupported");
  }).catch(function(err){
    if(err&&err.name==="AbortError")return;
    toast("That save was blocked here — the staged Download / Share buttons in the Download bar are the reliable path.");
  });
},true);
if($("statTools"))$("statTools").textContent=TOOLS.length;
if($("statTools2"))$("statTools2").textContent=TOOLS.length;
if($("statTools3"))$("statTools3").textContent=TOOLS.length;
if($("statDir"))$("statDir").textContent=DIR.length;
if($("statDir3"))$("statDir3").textContent=DIR.length;
renderToolList();
/* CLS fix: on a /tool/<id> landing the edge has already rendered that
   tool's UI. Selecting the json-format placeholder first emptied it and
   showed the generic text UI, then the final pass rebuilt the real tool:
   two large layout shifts (CLS ~0.5-0.9 on throttled mobile). Boot
   straight into the deep-linked tool when it is registered. */
(function(){
  var bootId="json-format";
  try{
    var held=readRouteRaw().split("?")[0].split("/");
    if(held[0]==="tool"&&held[1]){
      if(typeof toolById==="function"&&toolById(held[1]))bootId=held[1];
      /* Registered by a later script (studios-pro, bundles): leave the
         edge-rendered tool on screen; the held route opens it shortly. */
      else if(document.body.classList.contains("focus"))bootId=null;
    }
  }catch(e){}
  if(bootId)selectTool(bootId);
})();
renderChips();
renderDir();
renderChrome();
buildDropzones();
wireHomeDrop();
if(routeNeedsApply())applyRoute(false);
else if(typeof updateSiteMeta==="function")updateSiteMeta();
if($("statTools4"))$("statTools4").textContent=TOOLS.length;
if($("statTools5"))$("statTools5").textContent=TOOLS.length;
if($("mTools"))$("mTools").textContent=TOOLS.length;
if($("mCats"))$("mCats").textContent=toolCats().length;
if($("mDir"))$("mDir").textContent=DIR.length;
if($("mAi"))$("mAi").textContent=TOOLS.filter(function(t){return t.cat==="AI Tools";}).length;
renderFavs();
var sideToggleEl=$("sideToggle");
if(sideToggleEl)sideToggleEl.addEventListener("click",function(){
  var sb=document.querySelector(".sidebar"),open=sb.classList.toggle("open");
  sideToggleEl.setAttribute("aria-expanded",open?"true":"false");
});
//# sourceMappingURL=app-part-17.js.map
