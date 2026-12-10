"use strict";
/* Curated tool docs: Security, Utilities. Same shape as docs/developer.js. */
var TOOL_DOCS=window.TOOL_DOCS||{};

/* ---------- Security ---------- */
TOOL_DOCS["password"]={
 lead:"Generate strong random passwords, passphrases or PINs with your browser's secure random source.",
 steps:["Choose a mode: random characters, a word passphrase, or a PIN.","Set the length and which character types to include.","Press Run and copy the result into your password manager."],
 tips:["Length matters more than complexity. 16 or more characters is a solid default.","Use a unique password for every account and keep them in a password manager."],
 traps:["Do not reuse a generated password across sites.","Excluding look-alike characters makes a password easier to read but slightly weaker. Add length to make up for it."],
 cheat:[{t:"Strength by length and character set",c:["Password","Approx. bits","Verdict"],r:[["8 lowercase letters","38","Weak"],["12 letters and digits","71","Good"],["16 letters and digits","95","Strong"],["20 with symbols","131","Excellent"]]},
  {t:"The math",c:["Character set","Size","Bits per character"],r:[["Lowercase","26","4.7"],["Letters and digits","62","5.95"],["All printable","94","6.55"]]}],
 recipes:[{t:"A strong site password",input:"",set:{pwMode:"random",pwLen:"20",pwCount:"1"}},{t:"Five options to pick from",input:"",set:{pwMode:"random",pwLen:"16",pwCount:"5"}},{t:"An easy-to-type passphrase",input:"",set:{pwMode:"phrase",pwCount:"1"}},{t:"A numeric PIN",input:"",set:{pwMode:"pin",pwCount:"1"}}],
 faq:[["Is it generated on my device?","Yes. It uses crypto.getRandomValues and nothing is sent anywhere."],["Passphrase or random characters?","Both are strong at a good length. Passphrases are easier to type and remember."]],
 related:["passphrase","pw-strength","pin-gen","api-key-gen","totp"]
};

TOOL_DOCS["pw-strength"]={
 lead:"Estimate how strong a password is from its length and the character types it uses.",
 steps:["Type or paste a password.","Press Run to see the estimated entropy and a verdict."],
 tips:["Test the shape of a password, such as its length and mix, rather than a real one you use."],
 traps:["This is a rough estimate. A common phrase or a predictable pattern such as Password1! is far weaker than the number suggests.","Never enter a password you currently use anywhere that matters."],
 cheat:[{t:"Verdict scale",c:["Entropy","Verdict",""],r:[["below 40 bits","Weak",""],["40 to 59","Fair",""],["60 to 79","Strong",""],["80 and up","Excellent",""]]}],
 recipes:[{t:"A passphrase",input:"correct-horse-battery-staple"},{t:"A short complex-looking password",note:"Looks complex, but its length caps the score.",input:"P@ss1!"}],
 faq:[["Does it check breached passwords?","No. It runs locally and has no list of leaked passwords."]],
 related:["password","passphrase","hash","secret-scanner"]
};

TOOL_DOCS["passphrase"]={
 lead:"Generate a memorable passphrase from random words.",
 steps:["Choose how many words and the separator.","Press Run.","Copy it into your password manager."],
 tips:["Each word adds a fixed amount of strength, so add words, not tricks.","For a stronger passphrase use the Passphrase mode of Password Generator, which draws from a larger word list and adds a digit."],
 traps:["This tool picks from a small built-in word list, so each word adds only about 5 bits. Five words is roughly 27 bits, which is weak against an offline attack. The result line shows the estimate: believe it.","Words must be chosen by a random generator. A phrase you invent yourself is much easier to guess."],
 cheat:[{t:"Bits added per word",c:["Word list size","Bits per word",""],r:[["About 40 words (this tool)","about 5.4",""],["About 180 words (Password Generator, passphrase mode)","about 7.5",""],["7776 words (the Diceware list)","about 12.9",""]]},{t:"Target strength",c:["Goal","Bits needed",""],r:[["Online account behind rate limits","about 40",""],["Protects an encrypted file or vault","80 or more",""]]}],
 recipes:[{t:"Five words with dashes",input:"",set:{ppWords:"5",ppSep:"-"}},{t:"Six words with spaces",input:"",set:{ppWords:"6",ppSep:" "}}],
 faq:[["How random is it?","Words are picked with the browser's secure random generator from a built-in list."]],
 related:["password","pw-strength","pin-gen","bip39"]
};

TOOL_DOCS["hmac-gen"]={
 lead:"Sign a message with a secret key using HMAC-SHA-256, the way webhooks and APIs do.",
 steps:["Paste the message exactly as it is sent.","Enter the secret key.","Press Run and compare the signature with the one you received."],
 tips:["Sign the raw request body, byte for byte. Re-serialising JSON changes the signature.","Compare signatures with a constant-time comparison in your server code."],
 traps:["A different key, a stray newline or a re-encoded body gives a completely different signature.","Never paste a production secret into any web page. Use a test secret here."],
 cheat:[{t:"HMAC at a glance",c:["Item","Detail",""],r:[["Algorithm","HMAC with SHA-256",""],["Output","64 hex characters",""],["Key","Shared secret",""],["Use","Prove a message is unchanged and came from the key holder",""]]}],
 recipes:[{t:"Sign a webhook body",input:"order_id=1024&status=paid",set:{hmKey:"whsec_test_secret"}},{t:"Change one character",note:"Flip paid to Paid and the whole signature changes.",input:"order_id=1024&status=Paid",set:{hmKey:"whsec_test_secret"}}],
 faq:[["Is HMAC encryption?","No. The message stays readable. HMAC proves integrity and origin."]],
 related:["hash","jwt-sign","jwt-verify","sha3-hash"]
};

TOOL_DOCS["secret-scanner"]={
 lead:"Scan text for leaked keys, tokens and passwords before you commit or share it.",
 steps:["Paste a config file, log or code.","Press Run.","Review each finding, then rotate and remove anything real."],
 tips:["Scan before every public commit, ticket or chat paste."],
 traps:["A removed secret can still live in git history. Rotate it, do not just delete the line.","No scanner catches everything. Treat a clean result as a good sign, not proof."],
 cheat:[{t:"Patterns it looks for",c:["Type","Looks like",""],r:[["AWS access key","AKIA followed by 16 characters",""],["GitHub token","ghp_ or github_pat_ prefixes",""],["Slack token","xoxb-, xoxp- prefixes",""],["Stripe live key","sk_live_ prefix",""]]}],
 recipes:[{t:"Scan the demo text",note:"The keys in the sample are the vendors' published examples, not real secrets.",input:"@sample"}],
 faq:[["Is my text uploaded?","No. The scan runs locally in this tab."]],
 related:["env-check","hash","password","ai-shield"]
};

TOOL_DOCS["totp"]={
 lead:"Generate the six-digit two-factor code from a base32 secret, as an authenticator app does.",
 steps:["Paste the base32 secret.","Press Run to see the current code and when it changes.","Use it only with your own test secrets."],
 tips:["Codes change every 30 seconds. If a code is rejected, check that your device clock is accurate."],
 traps:["A TOTP secret is as sensitive as a password. Do not paste a real account secret into any web page."],
 cheat:[{t:"TOTP basics",c:["Item","Typical value",""],r:[["Digits","6",""],["Period","30 seconds",""],["Algorithm","HMAC-SHA-1",""],["Secret","Base32 text",""]]}],
 recipes:[{t:"Try the demo secret",note:"JBSWY3DPEHPK3PXP is a well-known sample secret.",input:"JBSWY3DPEHPK3PXP"}],
 faq:[["Why is my code wrong?","Usually clock drift, or the secret was copied with a typo."]],
 related:["base32","hmac-gen","password","qr-code"]
};

/* ---------- Utilities ---------- */
TOOL_DOCS["age-calc"]={
 lead:"Work out an exact age in years from a date of birth, plus days lived and the next birthday.",
 steps:["Enter a date of birth as YYYY-MM-DD.","Press Run."],
 tips:["Use the ISO format year-month-day to avoid day and month mix-ups."],
 traps:["Ambiguous dates such as 03/04/1990 mean different things in different countries. Type it as 1990-04-03."],
 cheat:[{t:"Date formats it accepts",c:["Format","Example",""],r:[["YYYY-MM-DD","1995-06-15",""]]}],
 recipes:[{t:"The sample date",input:"@sample"},{t:"A leap-day birthday",input:"2000-02-29"}],
 faq:[["Why might my age be one off?","Your birthday has not happened yet this year, so the completed years are one fewer."]],
 related:["date-diff","date-add","week-num","countdown"]
};

TOOL_DOCS["date-diff"]={
 lead:"Count the days between two dates, and the working days among them.",
 steps:["Enter two dates separated by a vertical bar, for example 2026-01-01 | 2026-03-31.","Press Run."],
 tips:["The order does not matter. The earlier date is used first."],
 traps:["Holidays are not subtracted from the working-day count."],
 cheat:[{t:"Input format",c:["Pattern","Example",""],r:[["start | end","2026-01-01 | 2026-03-31",""]]}],
 recipes:[{t:"A quarter",input:"2026-01-01 | 2026-03-31"},{t:"A full year",input:"2026-01-01 | 2027-01-01"}],
 faq:[["Are both ends counted?","The result is the gap between the two dates. Add one if you count both the first and last day."]],
 related:["business-days","working-days","date-add","age-calc"]
};

TOOL_DOCS["roman"]={
 lead:"Convert between numbers and Roman numerals, in either direction.",
 steps:["Enter a number from 1 to 3999, or a Roman numeral.","Press Run."],
 tips:["Subtractive pairs shorten numbers: IV is 4, IX is 9, XL is 40, XC is 90, CD is 400 and CM is 900."],
 traps:["There is no zero and no standard symbol above 3999 without overbars."],
 cheat:[{t:"Symbols",c:["Symbol","Value",""],r:[["I","1",""],["V","5",""],["X","10",""],["L","50",""],["C","100",""],["D","500",""],["M","1000",""]]}],
 recipes:[{t:"This year",input:"2026"},{t:"Read a numeral",input:"MCMXCIV"}],
 faq:[["Why can I not use 4000?","Classical Roman numerals stop at 3999. Larger values need an overline notation this tool does not use."]],
 related:["number-words","number-base","scientific-calc"]
};

TOOL_DOCS["unit-convert"]={
 lead:"Convert between units of length, mass, volume, area, speed, temperature, time, energy, pressure, data and angle.",
 steps:["Enter a value.","Choose the unit to convert from and to.","Press Run."],
 tips:["Both units must belong to the same kind of measurement."],
 traps:["Temperature does not scale linearly, so it uses its own formulas.","In data storage, KB and KiB differ: 1 KB is 1000 bytes and 1 KiB is 1024."],
 cheat:[{t:"Handy equivalents",c:["Convert","Equals",""],r:[["1 inch","2.54 cm",""],["1 mile","1.609344 km",""],["1 kg","2.20462 lb",""],["1 lb","0.45359237 kg",""],["1 US gallon","3.785 litres",""],["1 acre","4046.86 m2",""],["1 GiB","1024 MiB",""]]},
  {t:"Temperature",c:["From","Formula",""],r:[["Celsius to Fahrenheit","F = C x 9/5 + 32",""],["Fahrenheit to Celsius","C = (F - 32) x 5/9",""],["Celsius to Kelvin","K = C + 273.15",""]]}],
 recipes:[{t:"Miles to kilometres",input:"",set:{ucVal:"26.2",ucFrom:"mi",ucTo:"km"}},{t:"Body temperature",input:"",set:{ucVal:"98.6",ucFrom:"f",ucTo:"c"}},{t:"Disk size in binary units",input:"",set:{ucVal:"512",ucFrom:"gb",ucTo:"gib"}}],
 faq:[["Why is my disk smaller than advertised?","Makers count a gigabyte as 1000 MB, while your system may show 1024-based gibibytes."]],
 related:["temp-convert","bytes","percentage","scientific-calc"]
};

TOOL_DOCS["tz-convert"]={
 lead:"Convert a date and time from one timezone into the major world zones.",
 steps:["Enter a date, a 24 hour time and a zone, for example 2026-12-09 14:00 IST.","Press Run."],
 tips:["Say the zone in every meeting invite. Local times without a zone cause missed calls."],
 traps:["Daylight saving moves ET and PT by an hour for part of the year. Check the date you enter.","Only the listed zone codes are accepted."],
 cheat:[{t:"Supported zones",c:["Code","Region","Offset from UTC"],r:[["IST","India","+5:30, no daylight saving"],["UTC / GMT","Universal","0"],["ET","US East","-5, or -4 in summer"],["PT","US West","-8, or -7 in summer"],["BST","UK summer","+1"]]}],
 recipes:[{t:"A morning call in India",input:"2026-12-09 14:00 IST"},{t:"A US evening in UTC",input:"2026-07-15 18:30 ET"}],
 faq:[["Which format does it want?","Year-month-day, a 24 hour time, then the zone code, all on one line."]],
 related:["world-clock","meeting-planner","timestamp","date-add"]
};

TOOL_DOCS["stats-calc"]={
 lead:"Get the mean, median, mode, range and spread of a list of numbers.",
 steps:["Paste numbers separated by commas, spaces or new lines.","Press Run."],
 tips:["When the mean and median differ a lot, the data is skewed or has outliers."],
 traps:["Standard deviation has two versions. Population divides by n and sample divides by n minus 1. This tool reports the population figure, so for a sample of a larger group the true sample value is slightly higher."],
 cheat:[{t:"Measures",c:["Measure","Meaning",""],r:[["Mean","Sum divided by count",""],["Median","Middle value when sorted",""],["Mode","Most frequent value",""],["Range","Largest minus smallest",""],["Std deviation","Typical distance from the mean",""]]}],
 recipes:[{t:"The sample list",input:"@sample"},{t:"A set with an outlier",note:"Compare the mean with the median.",input:"10, 12, 11, 13, 12, 400"}],
 faq:[["Is the standard deviation for a sample or a whole population?","The tool prints the population value, as its label says."]],
 related:["percentile","weighted-avg","ratio-calc","percentage"]
};

TOOL_DOCS["number-words"]={
 lead:"Write a number out in words, in both the Indian (lakh, crore) and international (million, billion) systems.",
 steps:["Enter a whole number.","Press Run to see it in both naming systems."],
 tips:["Useful for cheque amounts and legal documents, where the figure must also appear in words."],
 traps:["Always check the result against the figure before you sign anything."],
 cheat:[{t:"Place names",c:["Number","Indian system","International"],r:[["1,000","One thousand","One thousand"],["1,00,000","One lakh","One hundred thousand"],["10,00,000","Ten lakh","One million"],["1,00,00,000","One crore","Ten million"]]}],
 recipes:[{t:"The sample amount",input:"@sample"},{t:"One crore",input:"10000000"}],
 faq:[["What is the largest number?","Up to 999,999,999,999."]],
 related:["roman","percentage","gst-calc","amortization"]
};
window.TOOL_DOCS=TOOL_DOCS;
