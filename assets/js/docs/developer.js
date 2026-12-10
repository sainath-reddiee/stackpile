"use strict";
/* Curated tool docs: Developer category.
   Shape per tool id:
     lead     one sentence: what the tool is for
     steps    ordered how-to
     tips     short good habits
     traps    mistakes people actually make
     cheat    [{t:"Section", c:["Col A","Col B","Col C"], r:[[a,b,c],...]}]  (click a first cell to copy it)
     recipes  [{t, note, input, set:{controlId:value|bool}, run:false}]  ("@sample" = the tool's own sample)
     faq      [[question, answer]]
     related  [tool ids]
   To document another tool, add a key here. Tools without an entry still get the Related strip. */
var TOOL_DOCS=window.TOOL_DOCS||{};

TOOL_DOCS["regex"]={
 lead:"Build and debug a JavaScript regular expression against real text, with every match and capture group listed.",
 steps:["Type a pattern, or pick a classic from the Pattern library.","Paste the text you want to search into Input. Matches highlight as you type.","Toggle flags (g, i, m, s, u) and switch Mode to Replace or Split when you need more than matching.","Press Run for the full group-by-group list with positions."],
 tips:["Start with the smallest pattern that matches one example, then widen it.","Name groups with (?<name>...) so replacements stay readable.","Use \\b around words to avoid matching inside longer words.","Keep the g flag on unless you only want the first match."],
 traps:["This is the JavaScript flavor: no possessive quantifiers, no atomic groups, and no inline (?i) flags. Use the flag toggles instead.","Greedy .* swallows everything up to the last match. Use .*? or a negated class like [^&]* instead.","Without the m flag, ^ and $ match only the very start and end of the whole input, not each line.","Dots do not match newlines unless the s flag is on."],
 cheat:[
  {t:"Characters",c:["Token","Matches","Example"],r:[[".","Any character except a newline (all with s flag)","a.c matches abc"],["\\d  \\D","Digit  /  non-digit","\\d{3} matches 042"],["\\w  \\W","Word char [A-Za-z0-9_]  /  anything else","\\w+ matches user_1"],["\\s  \\S","Whitespace  /  non-whitespace","\\s+ matches runs of spaces"],["[abc]","One of a, b or c","[aeiou]"],["[^abc]","Anything except a, b, c","[^0-9]"],["[a-z]","A range","[A-Fa-f0-9]"],["\\p{L}","Any Unicode letter (needs u flag)","\\p{L}+"]]},
  {t:"Anchors and groups",c:["Token","Meaning","Example"],r:[["^  $","Start / end of input (of each line with m)","^ERROR"],["\\b  \\B","Word boundary  /  not a boundary","\\bcat\\b"],["(...)","Capture group, numbered from 1","(\\d+)-(\\d+)"],["(?:...)","Group without capturing","(?:ab)+"],["(?<name>...)","Named capture group","(?<year>\\d{4})"],["\\1  \\k<name>","Repeat an earlier group","(\\w)\\1 finds aa, bb"],["a|b","Either a or b","cat|dog"]]},
  {t:"Quantifiers",c:["Token","Repeats","Note"],r:[["*","0 or more","Greedy"],["+","1 or more","Greedy"],["?","0 or 1","Makes a part optional"],["{3}","Exactly 3",""],["{3,}","3 or more",""],["{3,5}","Between 3 and 5",""],["*?  +?  ??","Lazy versions","Match as little as possible"]]},
  {t:"Lookaround",c:["Token","Means","Example"],r:[["(?=...)","Followed by","\\d+(?=%) the number before %"],["(?!...)","Not followed by","foo(?!bar)"],["(?<=...)","Preceded by","(?<=\\$)\\d+ the amount after $"],["(?<!...)","Not preceded by","(?<!\\d)\\d{3}(?!\\d)"]]},
  {t:"Replacement tokens",c:["Token","Inserts","Note"],r:[["$1  $2","Capture group 1, 2",""],["$<name>","Named group",""],["$&","The whole match",""],["$$","A literal dollar sign",""]]}
 ],
 recipes:[
  {t:"Pull key=value pairs from a log line",note:"Two groups per match: the key and the value.",input:"2026-12-08 ERROR job=etl_nightly retries=3 status=failed",set:{optPattern:"(\\w+)=(\\S+)",rxMode:"match",rxFg:true}},
  {t:"Find ISO dates",note:"\\b stops it matching inside longer digit runs.",input:"Shipped 2026-03-14, invoiced 2026-04-02, due 2026-05-01.",set:{optPattern:"\\b\\d{4}-\\d{2}-\\d{2}\\b",rxMode:"match",rxFg:true}},
  {t:"Swap first and last names",note:"Replace mode with $2, $1 reorders the two groups.",input:"Ada Lovelace\nGrace Hopper",set:{optPattern:"(\\w+) (\\w+)",rxMode:"replace",rxRepl:"$2, $1",rxFg:true,rxFm:true}},
  {t:"Split an email with named groups",note:"Open the match list to see user and domain as separate named groups.",input:"ada@example.com, grace.hopper@navy.mil",set:{optPattern:"(?<user>[\\w.]+)@(?<domain>[\\w.-]+)",rxMode:"match",rxFg:true}},
  {t:"Greedy versus lazy",note:"Lazy .+? stops at the first closing bracket, greedy .+ would not.",input:"<b>bold</b> and <i>italic</i>",set:{optPattern:"<.+?>",rxMode:"match",rxFg:true}}
 ],
 faq:[["Which regex flavor is this?","JavaScript (ECMAScript), the same engine your browser and Node.js use. A pattern that works here works in JS code unchanged. Python, PCRE and Java differ in a few features such as inline flags and possessive quantifiers."],["Why does my pattern only find one match?","The g (global) flag is off. Turn it on to list every match instead of the first."],["How do I match a literal dot or bracket?","Escape it with a backslash: \\. or \\[. The Regex Escape tool does this for a whole string at once."],["Can a bad pattern freeze the tab?","Nested quantifiers such as (a+)+ can backtrack catastrophically on long input. If the page slows down, simplify the pattern or anchor it."]],
 related:["regex-library","regex-extract","regex-escape","regex-split","regex-random"]
};

TOOL_DOCS["jwt"]={
 lead:"Decode a JSON Web Token to read its header, claims and expiry without sending it anywhere.",
 steps:["Paste the full token (three parts separated by dots) into Input.","Read the header for the signing algorithm and the payload for the claims.","Check the exp, nbf and iat lines to see when the token is valid.","To check the signature, use JWT Verify with the secret or public key."],
 tips:["A JWT is encoded, not encrypted. Anyone holding it can read the payload.","Treat a real token like a password: rotate it if it was pasted anywhere public.","Compare exp to the current time in UTC, not local time."],
 traps:["Decoding is not verifying. A token that decodes cleanly can still be forged.","Never accept alg: none in your own code.","exp, nbf and iat are seconds since 1970, not milliseconds."],
 cheat:[
  {t:"Registered claims",c:["Claim","Name","Meaning"],r:[["iss","Issuer","Who created and signed the token"],["sub","Subject","Who the token is about, usually a user id"],["aud","Audience","Who the token is meant for"],["exp","Expiration","Seconds since 1970 after which it is invalid"],["nbf","Not before","Not valid until this time"],["iat","Issued at","When the token was created"],["jti","JWT id","Unique id, useful to block replays"]]},
  {t:"Header fields",c:["Field","Meaning","Common values"],r:[["alg","Signing algorithm","HS256, RS256, ES256"],["typ","Token type","JWT"],["kid","Key id, picks the right key from a key set","any string"]]},
  {t:"Algorithms",c:["alg","Type","Key"],r:[["HS256","HMAC with SHA-256","One shared secret"],["RS256","RSA signature with SHA-256","Private key signs, public key verifies"],["ES256","ECDSA P-256 with SHA-256","Private key signs, public key verifies"],["none","No signature","Never accept this"]]}
 ],
 recipes:[{t:"Decode the sample token",note:"Shows header, payload and the validity window.",input:"@sample"}],
 faq:[["Is it safe to paste a token here?","The decoding runs in your browser and nothing is uploaded. Even so, a live production token is a credential, so prefer a test token or rotate a real one after debugging."],["Why does it say expired?","The exp claim is earlier than the current time. The issuing service must give you a new token."],["Does this check the signature?","No. Use JWT Verify to check an HS256 token against a secret."]],
 related:["jwt-verify","jwt-sign","base64","timestamp"]
};

TOOL_DOCS["base64"]={
 lead:"Encode text to Base64 or decode it back, entirely in the browser.",
 steps:["Paste text into Input.","Leave Decode unchecked to encode, or tick Decode to turn Base64 back into text.","Press Run and copy the result."],
 tips:["Base64 grows data by about one third: every 3 bytes become 4 characters.","The trailing = signs are padding to a multiple of 4 characters."],
 traps:["Base64 is not encryption. Anyone can decode it.","URL-safe Base64 uses - and _ instead of + and /. Convert them back before decoding standard Base64.","Decoding fails on stray spaces or line breaks inside the string."],
 cheat:[
  {t:"Quick facts",c:["Fact","Value","Example"],r:[["Alphabet","A-Z a-z 0-9 + /","64 symbols"],["Padding","= fills the last group","SGVsbG8="],["Size","4 characters per 3 bytes","+33 percent"],["URL-safe variant","+ becomes -, / becomes _","Used inside JWTs"]]},
  {t:"Worked examples",c:["Text","Base64","Note"],r:[["Man","TWFu","3 bytes, no padding"],["Hello","SGVsbG8=","One = pad"],["Hello, World!","SGVsbG8sIFdvcmxkIQ==","Two = pad"]]}
 ],
 recipes:[{t:"Encode a sentence",input:"Hello, World!",set:{optDecode:false}},{t:"Decode a string",note:"Tick Decode first. This one returns Hello, World!",input:"SGVsbG8sIFdvcmxkIQ==",set:{optDecode:true}}],
 faq:[["Is Base64 secure?","No. It only changes the representation. Never use it to hide secrets."],["Why does my decoded text look broken?","The original was probably binary data, not text, or it was URL-safe Base64 that needs - and _ swapped back."]],
 related:["base32","base58","url-codec","jwt","base64-to-file"]
};

TOOL_DOCS["url-codec"]={
 lead:"Percent-encode or decode a URL component, the same way JavaScript's encodeURIComponent does.",
 steps:["Paste the text into Input.","Leave Decode unchecked to encode, or tick it to decode.","Press Run and copy the result."],
 tips:["Encode each query value separately, then join them with & and =.","Encoding a whole URL turns : and / into %3A and %2F, which breaks it."],
 traps:["A space is %20 here. In HTML form bodies a space is +, and this tool does not turn + into a space when decoding.","Double encoding: encoding text that is already encoded turns % into %25.","Decoding fails if a % is not followed by two hex digits."],
 cheat:[{t:"Characters that get encoded",c:["Character","Encoded","Character","Encoded"],r:[["space","%20","/","%2F"],["!","%21","?","%3F"],["#","%23","@","%40"],["$","%24","=","%3D"],["&","%26",":","%3A"],["+","%2B",";","%3B"],[",","%2C","%","%25"]]},
  {t:"Never encoded",c:["Set","Characters",""],r:[["Unreserved","A-Z a-z 0-9 - _ . ~",""],["Also kept by this tool","! * ' ( )",""]]}],
 recipes:[{t:"Encode a query value",note:"Ampersands and slashes are escaped so they stay inside the value.",input:"name=Ada & Grace/100%",set:{optDecode2:false}},{t:"Decode a pasted link parameter",input:"https%3A%2F%2Fexample.com%2Fa%3Fb%3D1%26c%3D2",set:{optDecode2:true}}],
 faq:[["Should I encode the whole URL?","No. Encode only the parts you build, such as a query value or a path segment. The URL Parse tool splits a full link into its parts."],["Why do I see %25?","The text was already encoded and was encoded again."]],
 related:["url-parse","qs-parse","qs-build","base64","url-clean"]
};

TOOL_DOCS["uuid"]={
 lead:"Generate random version 4 UUIDs using your browser's cryptographic random generator.",
 steps:["Set how many you need, from 1 to 100.","Press Run.","Copy the list, one UUID per line."],
 tips:["Use version 7 (see UUID v7) when you want IDs that sort by creation time, which keeps database indexes tidy."],
 traps:["A UUID is an identifier, not a secret. Do not use one as a password or an access token.","Store UUIDs in a native uuid column where your database has one, not as text."],
 cheat:[{t:"Anatomy of a v4 UUID",c:["Part","Detail","Example"],r:[["Layout","8-4-4-4-12 hex digits","550e8400-e29b-41d4-a716-446655440000"],["Version","First digit of the third group","4 means random"],["Variant","First digit of the fourth group","8, 9, a or b"],["Random bits","122 of the 128 bits","Collisions are practically impossible"],["Nil UUID","All zeros","00000000-0000-0000-0000-000000000000"]]},
  {t:"Which version",c:["Version","Built from","Use when"],r:[["v4","Random","You need a unique id and order does not matter"],["v7","Timestamp plus random","You want ids that sort by time"],["v5","Name hashed with SHA-1","You need the same id for the same input"]]}],
 recipes:[{t:"One id",input:"",set:{optCount:"1"}},{t:"A batch of 50 for test data",input:"",set:{optCount:"50"}}],
 faq:[["Are these truly random?","Yes. They come from crypto.randomUUID, which uses the browser's secure random source."],["Can two ever collide?","The chance is negligible in practice. You would need to generate billions per second for years."]],
 related:["uuid7","ulid","nanoid","mongo-objectid"]
};

TOOL_DOCS["timestamp"]={
 lead:"Turn a Unix timestamp into a readable date in local time and UTC, and see how long ago it was.",
 steps:["Paste a Unix timestamp.","The tool detects seconds, milliseconds and finer units from the number of digits.","Read the local time, UTC time and relative time."],
 tips:["Store and transmit UTC. Convert to local time only when showing a person.","Count the digits: 10 is seconds, 13 is milliseconds."],
 traps:["Mixing seconds and milliseconds puts a date in 1970 or the year 50000.","32-bit signed timestamps run out on 19 January 2038.","Daylight saving shifts local time, never the timestamp itself."],
 cheat:[{t:"Units by digit count",c:["Digits","Unit","Example"],r:[["10","Seconds","1700000000"],["13","Milliseconds","1700000000000"],["16","Microseconds","1700000000000000"],["19","Nanoseconds","1700000000000000000"]]},
  {t:"Landmarks",c:["Timestamp","Moment (UTC)","Why it matters"],r:[["0","1970-01-01 00:00:00","The Unix epoch"],["1000000000","2001-09-09 01:46:40","One billion seconds"],["1700000000","2023-11-14 22:13:20","A handy round number"],["2147483647","2038-01-19 03:14:07","Largest 32-bit signed value"]]}],
 recipes:[{t:"Seconds",note:"Resolves to 14 Nov 2023, 22:13:20 UTC.",input:"1700000000"},{t:"Milliseconds",note:"Same moment, 13 digits.",input:"1700000000000"},{t:"The 2038 limit",input:"2147483647"}],
 faq:[["Why does my date show 1970?","The value is probably in seconds where milliseconds were expected, or it is 0 or empty."],["Is a Unix timestamp timezone dependent?","No. It always counts from the UTC epoch. Only the displayed local time depends on your timezone."]],
 related:["cron","cron-builder","number-base","semver"]
};

TOOL_DOCS["hash"]={
 lead:"Compute SHA-1, SHA-256 and SHA-512 digests of text, locally, using the browser's crypto engine.",
 steps:["Paste the text.","Press Run.","Copy the digest you need."],
 tips:["Use SHA-256 for checksums and integrity checks.","Hashing is deterministic: the same input always gives the same digest. Any change gives a completely different one."],
 traps:["Do not store passwords as a plain SHA hash. Use bcrypt, scrypt or Argon2, which are slow on purpose.","SHA-1 has known collision attacks. Keep it for legacy checks only.","A trailing newline or space changes the digest."],
 cheat:[{t:"Digest sizes",c:["Algorithm","Bits","Hex length"],r:[["SHA-1","160","40"],["SHA-256","256","64"],["SHA-512","512","128"]]},
  {t:"Choosing",c:["Goal","Use","Avoid"],r:[["File or message integrity","SHA-256 or SHA-512","MD5, SHA-1"],["Password storage","Argon2id, bcrypt, scrypt","Any plain SHA"],["Keyed authentication","HMAC-SHA-256","Hash of secret + message"]]}],
 recipes:[{t:"Hash a word",note:"The SHA-256 starts with 2cf24dba.",input:"hello"},{t:"See the avalanche effect",note:"One capital letter changes every character of the digest.",input:"Hello"}],
 faq:[["Can a hash be reversed?","Not directly. Short or common inputs can still be guessed by trying candidates, which is why passwords need a slow hash."],["Why is there no MD5?","MD5 is broken for security use. Use SHA-256, or open the Legacy Hash tool if you need MD5 for compatibility."]],
 related:["sha3-hash","file-hash","legacy-hash","crc32"]
};

TOOL_DOCS["cron"]={
 lead:"Read a five-field cron expression in plain words and check each field.",
 steps:["Type or paste an expression with exactly five fields.","Press Run to see each field explained.","Adjust and run again until it matches your schedule."],
 tips:["Build a schedule from scratch in Cron Builder, then paste it here to double check.","Write it in UTC if your servers run in UTC, and say so in a comment."],
 traps:["Standard cron has five fields. A leading seconds field belongs to other schedulers such as Quartz.","When both day-of-month and day-of-week are set, most crons run when either matches, not both.","Cron uses the server's timezone, which may not be yours."],
 cheat:[{t:"Fields in order",c:["Field","Allowed","Notes"],r:[["Minute","0-59",""],["Hour","0-23","24 hour clock"],["Day of month","1-31",""],["Month","1-12",""],["Day of week","0-6","0 is Sunday"]]},
  {t:"Operators",c:["Symbol","Meaning","Example"],r:[["*","Every value","* * * * * runs every minute"],[",","A list","1,15 for the 1st and 15th"],["-","A range","1-5 for Monday to Friday"],["/","A step","*/10 for every 10"]]},
  {t:"Common schedules",c:["Expression","Runs","Note"],r:[["*/5 * * * *","Every 5 minutes",""],["0 * * * *","Every hour on the hour",""],["0 0 * * *","Daily at midnight",""],["0 9 * * 1-5","09:00 on weekdays",""],["0 0 * * 0","Weekly on Sunday",""],["0 0 1 * *","Monthly on the 1st",""]]}],
 recipes:[{t:"Every 5 minutes",input:"*/5 * * * *"},{t:"Weekdays at 9",input:"0 9 * * 1-5"},{t:"Nightly at 02:30",input:"30 2 * * *"},{t:"First of the month",input:"0 0 1 * *"}],
 faq:[["Does it support @daily or seconds?","No. It expects exactly five fields. Use Cron Dialects to see how other schedulers differ."],["Why did my job not run when expected?","Check the server timezone and whether both day fields were set."]],
 related:["cron-builder","cron-dialects","timestamp"]
};

TOOL_DOCS["chmod"]={
 lead:"Translate a Unix permission number into read, write and execute for owner, group and others.",
 steps:["Enter a three or four digit octal mode such as 755.","Press Run.","Copy the symbolic form or the chmod command."],
 tips:["Files rarely need execute. Directories need it to be entered.","SSH private keys must be 600 or 400 or SSH refuses them."],
 traps:["777 lets every user write. Avoid it, even on a dev box you share.","This tool reads the last three digits. The leading digit of a four digit mode sets setuid, setgid or sticky."],
 cheat:[{t:"Bit values",c:["Letter","Permission","Value"],r:[["r","Read","4"],["w","Write","2"],["x","Execute","1"]]},
  {t:"Common modes",c:["Mode","Symbolic","Typical use"],r:[["644","rw-r--r--","Regular files"],["755","rwxr-xr-x","Directories and scripts"],["600","rw-------","Private keys, secrets"],["700","rwx------","Private directories"],["750","rwxr-x---","Group-shared programs"],["400","r--------","Read-only keys"]]}],
 recipes:[{t:"Web file",input:"644"},{t:"SSH key",input:"600"},{t:"Shared script",input:"750"}],
 faq:[["How do I add the numbers?","Add the bits for each class: read 4 plus write 2 plus execute 1. So rwx is 7, rw- is 6 and r-x is 5."]],
 related:["number-base","bitwise-calc","gitignore-gen"]
};

TOOL_DOCS["http-status"]={
 lead:"Look up what an HTTP status code means and how a client should react to it.",
 steps:["Enter a status code such as 404.","Press Run for the meaning and the right response."],
 tips:["Return the most specific code you can. A vague 400 costs the caller debugging time.","Always send Retry-After with 429 and 503."],
 traps:["401 means not authenticated. 403 means authenticated but not allowed.","Do not return 200 with an error in the body. Monitoring and caches only see the code.","301 and 308 are permanent and get cached hard. Test with 302 or 307 first."],
 cheat:[{t:"Classes",c:["Range","Meaning","Who is at fault"],r:[["1xx","Informational","None"],["2xx","Success","None"],["3xx","Redirection","Client must follow"],["4xx","Client error","Caller"],["5xx","Server error","Server"]]},
  {t:"Redirects",c:["Code","Permanent","Keeps the method"],r:[["301","Yes","No, POST may become GET"],["302","No","No, POST may become GET"],["307","No","Yes"],["308","Yes","Yes"]]},
  {t:"Common errors",c:["Code","Name","When"],r:[["400","Bad Request","Malformed input"],["401","Unauthorized","Missing or bad credentials"],["403","Forbidden","Not allowed"],["404","Not Found","No such resource"],["409","Conflict","State clash, duplicate"],["429","Too Many Requests","Rate limited, honor Retry-After"],["500","Internal Server Error","Unhandled bug"],["503","Service Unavailable","Overloaded or down"]]}],
 recipes:[{t:"Rate limited",input:"429"},{t:"Missing",input:"404"},{t:"Permanent move",input:"301"},{t:"Forbidden",input:"403"}],
 faq:[["Which codes can I get from the tool?","The common ones. For a full list of headers and behavior, open the HTTP Headers Reference."]],
 related:["http-headers-ref","api-tester","curl-builder","http-codegen"]
};

TOOL_DOCS["number-base"]={
 lead:"Convert a whole number between binary, octal, decimal and hexadecimal.",
 steps:["Pick the base your number is written in.","Enter the number.","Press Run to see it in all four bases."],
 tips:["Hex is shorthand for binary: one hex digit is exactly four bits.","Do not type 0x or 0b prefixes. Enter just the digits."],
 traps:["Values above 9007199254740991 lose precision in browser numbers.","This handles integers only, not fractions or negatives."],
 cheat:[{t:"Hex digits",c:["Hex","Dec","Binary"],r:[["0-9","0-9","0000-1001"],["A","10","1010"],["B","11","1011"],["C","12","1100"],["D","13","1101"],["E","14","1110"],["F","15","1111"]]},
  {t:"Powers of two",c:["Power","Value","Often seen as"],r:[["2^8","256","One byte"],["2^10","1,024","1 KiB"],["2^16","65,536","Port numbers"],["2^32","4,294,967,296","IPv4 addresses"]]}],
 recipes:[{t:"255 in all bases",input:"255",set:{nbFrom:"10"}},{t:"A byte from binary",input:"11111111",set:{nbFrom:"2"}},{t:"Hex colour channel",note:"ff is 255.",input:"ff",set:{nbFrom:"16"}},{t:"Unix mode 755 as octal",input:"755",set:{nbFrom:"8"}}],
 faq:[["Why is 0.1 not supported?","The tool converts whole numbers. Fractions need a different representation."]],
 related:["bitwise-calc","ascii-codes","chmod","text-binary"]
};

TOOL_DOCS["subnet"]={
 lead:"Work out the network, broadcast, mask and host range for any IPv4 CIDR block.",
 steps:["Enter an address with its prefix, such as 192.168.1.0/24.","Press Run.","Read the network, broadcast, netmask and usable range."],
 tips:["Each extra prefix bit halves the block. /24 has 256 addresses, /25 has 128.","Entering any host address in the block gives the same network."],
 traps:["Usable hosts are two fewer than the size, because the network and broadcast addresses are reserved. /31 and /32 are special cases.","Clouds reserve a few more per subnet, so check your provider."],
 cheat:[{t:"Prefix lengths",c:["Prefix","Netmask","Usable hosts"],r:[["/8","255.0.0.0","16,777,214"],["/16","255.255.0.0","65,534"],["/20","255.255.240.0","4,094"],["/22","255.255.252.0","1,022"],["/24","255.255.255.0","254"],["/25","255.255.255.128","126"],["/26","255.255.255.192","62"],["/27","255.255.255.224","30"],["/28","255.255.255.240","14"],["/29","255.255.255.248","6"],["/30","255.255.255.252","2"]]},
  {t:"Reserved ranges",c:["Block","Purpose",""],r:[["10.0.0.0/8","Private",""],["172.16.0.0/12","Private",""],["192.168.0.0/16","Private",""],["100.64.0.0/10","Carrier-grade NAT",""],["127.0.0.0/8","Loopback",""],["169.254.0.0/16","Link-local",""]]}],
 recipes:[{t:"A home or office LAN",input:"192.168.1.0/24"},{t:"A VPC-sized block",input:"10.0.0.0/22"},{t:"Find the network from a host",note:"Any address in the block resolves to its network.",input:"172.16.5.130/26"}],
 faq:[["How many hosts fit in a /26?","64 addresses, 62 usable."],["Does it do IPv6?","No. Open the IPv6 tool for that."]],
 related:["subnet-split","ip-range-cidr","ip-convert","ipv6-tool"]
};

window.TOOL_DOCS=TOOL_DOCS;
