"use strict";
var TOOL_DOCS=window.TOOL_DOCS||{};

TOOL_DOCS["cron-builder"]={
 lead:"Assemble a five-field cron expression from three plain inputs (minute, hour and days of week) and get it back ready to paste into a scheduler.",
 steps:["Enter the minute, for example 0.","Enter the hour, for example 2 for 02:00.","Enter the days of week as numbers (0 is Sunday, 6 is Saturday), a range like 1-5, or * for every day.","Press Run to get the expression plus a one-line description."],
 tips:["Day of month and month are fixed to * by this tool. For those, edit the generated expression by hand."],
 traps:["The inputs are free text and are not validated, so check the output before deploying.","Cron uses the scheduler's time zone, which is often UTC on hosted services."],
 cheat:[{t:"Field order",c:["Field","Allowed values"],r:[["minute","0-59"],["hour","0-23"],["day of month","1-31"],["month","1-12"],["day of week","0-6 (0 = Sunday)"]]},{t:"Common patterns",c:["Expression","Runs"],r:[["0 2 * * 1-5","02:00 on weekdays"],["*/15 * * * *","Every 15 minutes"],["0 0 1 * *","Midnight on the 1st of each month"],["30 6 * * 0","06:30 every Sunday"]]}],
 faq:[["Can I set the day of month?","Not in the form. The tool writes * for day of month and month, so adjust those two fields in the expression after copying it."]],
 related:["cron-dialects","regex-escape"]
};

TOOL_DOCS["url-parse"]={
 lead:"Split a URL into protocol, host, path, hash and every query parameter so you can read what a webhook or redirect is really sending.",
 steps:["Paste a full URL including https:// into Input.","Press Run.","Read the protocol, host, path and hash, then the list of key = value query parameters."],
 tips:["Parameters are listed already URL-decoded, which makes encoded redirect targets easy to read."],
 traps:["The URL must include a scheme such as https://. A bare example.com/path fails to parse.","The host line includes the port when one is present."],
 cheat:[{t:"URL parts",c:["Part","Example"],r:[["protocol","https:"],["host","example.com:8080"],["path","/tools/"],["query","?utm_source=x&page=2"],["hash","#section"]]}],
 faq:[["Does it list repeated parameters?","Yes. Each occurrence of a key is printed on its own line."]],
 related:["qs-parse","url-clean","qs-build"]
};

TOOL_DOCS["css-min"]={
 lead:"Strip comments and extra whitespace from CSS to shrink it for production, with a before and after byte count.",
 steps:["Paste your CSS into Input.","Press Run.","Copy the single-line result. The last line shows the size before and after."],
 tips:["Keep the readable source in your repo and only minify the build output."],
 traps:["This is a basic regex minifier. It does not merge rules or shorten colors, and it collapses spaces around : and > everywhere, so test selectors such as a :hover after minifying.","Whitespace inside strings or url() values can also be collapsed."],
 cheat:[{t:"What it removes",c:["Removed","Example"],r:[["Comments","/* header */"],["Extra whitespace","Runs of spaces and newlines become one space"],["Space around { } : ; , >","a { color : red ; } becomes a{color:red}"],["Last semicolon","color:red;} becomes color:red}"]]}],
 faq:[["Is this as good as cssnano?","No. It only removes comments and whitespace, which is enough for snippets and embeds."]],
 related:["css-format","css-validate","html-minify","js-min"]
};

TOOL_DOCS["js-min"]={
 lead:"A basic JavaScript minifier that removes comments and collapses whitespace in snippets and embeds.",
 steps:["Paste your JavaScript into Input.","Press Run.","Copy the compact output. The last line reports the size before and after."],
 tips:["Run your tests or load the result in a page before shipping it."],
 traps:["It is not a parser. A // inside a string on a line without http:// or https:// can be treated as a comment and cut off the rest of that line.","Because newlines become spaces, code that relies on automatic semicolon insertion can break. Use explicit semicolons.","Variable names are not shortened."],
 cheat:[{t:"What it does",c:["Step","Effect"],r:[["Block comments","/* ... */ removed"],["Line comments","Text after // removed unless the line contains http: or https:"],["Whitespace","Collapsed to single spaces, then trimmed around { } ( ) ; , : ="]]}],
 faq:[["Why did my code stop working?","Most often a missing semicolon or a // inside a string. Add semicolons or use a full minifier such as terser for production bundles."]],
 related:["js-beautify","js-validate","css-min","js-obfuscate"]
};

TOOL_DOCS["html-entities"]={
 lead:"Escape HTML special characters so text can be embedded safely in markup, or decode entities back to plain text.",
 steps:["Paste text or markup into Input.","Leave Decode unchecked to encode, or tick Decode instead of encode to reverse it.","Press Run and copy the result."],
 tips:["Encode user-provided text before inserting it into a page to avoid broken markup and injection."],
 traps:["Encoding escapes only five characters. It does not convert accented letters or symbols to named entities (use HTML Symbols for those).","Decoding handles any entity the browser knows, including numeric ones like &#169;."],
 cheat:[{t:"Characters escaped on encode",c:["Character","Entity"],r:[["&","&amp;"],["<","&lt;"],[">","&gt;"],["\"","&quot;"],["'","&#39;"]]}],
 faq:[["Is encoding the same as sanitizing?","No. Encoding makes text display literally. To allow some HTML safely you need a sanitizer library."]],
 related:["html-symbols","text-to-html","string-escape-multi"]
};

TOOL_DOCS["html-format"]={
 lead:"Indent HTML so page source, email templates and embeds become readable again.",
 steps:["Paste HTML into Input.","Press Run.","Copy the result, which has one tag per line indented two spaces per level."],
 tips:["Run it on minified markup to find a missing closing tag quickly."],
 traps:["It is a simple tag splitter. Inline text and tags are separated onto their own lines, which can change how whitespace renders in pre blocks.","Tags such as br, hr, img, input, meta and link do not increase the indent. Other unclosed tags will push everything after them to the right."],
 cheat:[{t:"Indent rules",c:["Input","Effect"],r:[["Opening tag","Next line indents one level"],["Closing tag","Indent drops one level first"],["br, hr, img, input, meta, link","No indent change"],["Comments and doctype","No indent change"]]}],
 faq:[["Does it fix invalid HTML?","No. It only re-indents what you give it."]],
 related:["html-minify","css-format","js-beautify"]
};

TOOL_DOCS["css-format"]={
 lead:"Beautify minified CSS into one property per line with indented rules, the reverse of the CSS Minifier.",
 steps:["Paste minified or messy CSS into Input.","Press Run.","Copy the formatted stylesheet."],
 tips:["Pair it with CSS Validate to spot syntax mistakes once the code is readable."],
 traps:["Nested rules, at-rules with blocks and comments are not given deeper indentation, so heavily nested CSS looks flat.","A semicolon inside a string or url() will start a new line."],
 cheat:[{t:"Output layout",c:["Part","Result"],r:[["Selector","Own line, ends with {"],["Declaration","Own line, indented two spaces"],["Closing brace","Own line, no indent"]]}],
 faq:[["Does it sort properties?","No, the original order is kept."]],
 related:["css-min","scss-format","css-validate"]
};

TOOL_DOCS["text-binary"]={
 lead:"Convert text to binary or octal byte values, or decode those numbers back to text, for protocol and encoding debugging.",
 steps:["Choose a Mode: Encode to Binary, Decode Binary to Text, Encode to Octal or Decode Octal to Text.","Paste text (encode) or space-separated numbers (decode) into Input.","Press Run."],
 tips:["Encoding works on UTF-8 bytes, so a character like é produces two bytes."],
 traps:["For decoding, separate each byte with whitespace. Binary bytes are not split for you.","Binary output is 8 digits per byte, octal output is 3 digits per byte."],
 cheat:[{t:"Examples",c:["Text","Binary","Octal"],r:[["A","01000001","101"],["a","01100001","141"],["0","00110000","060"],["space","00100000","040"]]}],
 faq:[["Why is my decode garbled?","The numbers were probably not valid UTF-8 bytes or were run together without spaces."]],
 related:["ascii-codes","reverse-hex","base32","utf8-converter"]
};

TOOL_DOCS["semver"]={
 lead:"Bump a semantic version by patch, minor or major and get the matching git tag and npm version commands.",
 steps:["Enter the current version such as 1.4.2 (a leading v is accepted).","Choose Bump: Patch, Minor or Major.","Press Run to get the next version and the commands."],
 tips:["Use Major only for breaking changes, since consumers rely on that signal."],
 traps:["Only plain MAJOR.MINOR.PATCH is accepted. Pre-release and build tags like 1.0.0-beta.1 are rejected (use SemVer Parse for those).","Bumping minor resets patch to 0, bumping major resets both."],
 cheat:[{t:"Bump rules",c:["Bump","1.4.2 becomes","Use when"],r:[["patch","1.4.3","Backwards-compatible bug fix"],["minor","1.5.0","Backwards-compatible feature"],["major","2.0.0","Breaking change"]]}],
 faq:[["Does it run git for me?","No. It prints the commands for you to copy."]],
 related:["semver-parse","changelog-gen","commit-builder"]
};

TOOL_DOCS["nanoid"]={
 lead:"Generate short URL-safe random IDs in the Nano ID style for tokens, slugs and test fixtures.",
 steps:["Set Length (4 to 64, default 21).","Set How many (1 to 50, default 5).","Press Run. Each ID is on its own line."],
 tips:["Longer IDs lower collision risk. 21 characters is the Nano ID default."],
 traps:["Values outside the limits are clamped to 4-64 and 1-50.","These IDs are random, not sortable. Use ULID or UUID v7 if you need time ordering."],
 cheat:[{t:"Alphabet used (64 symbols)",c:["Set","Characters"],r:[["Uppercase","A-Z"],["Lowercase","a-z"],["Digits","0-9"],["URL-safe symbols","_ and -"]]}],
 faq:[["Is it cryptographically random?","It draws from the browser's crypto.getRandomValues, the same source used for secure random numbers."]],
 related:["ulid","uuid7","secret-key-gen"]
};

TOOL_DOCS["curl-fetch"]={
 lead:"Turn a cURL command into JavaScript fetch() code so you can move an API call from the terminal into a script.",
 steps:["Paste a cURL command into Input.","Press Run.","Copy the generated fetch() call and adjust it as needed."],
 tips:["Quote header and body values with single or double quotes so they are picked up."],
 traps:["It reads only the first URL, -X, -H and -d / --data / --data-raw. Flags like -u, -F, --compressed or -k are ignored.","The body is wrapped in JSON.stringify(...), so use it with JSON bodies. Form-encoded data needs hand editing.","The output always ends with r.json(), which fails for non-JSON responses."],
 cheat:[{t:"Flags understood",c:["cURL","fetch option"],r:[["-X POST","method: 'POST'"],["-H \"Name: value\"","headers object"],["-d '...' or --data","body (method defaults to POST)"],["no -X and no data","method: 'GET'"]]}],
 faq:[["Need other languages?","Use cURL to Code for a wider set of targets."]],
 related:["curl-to-code","curl-axios","curl-python","http-codegen"]
};

TOOL_DOCS["gitignore-gen"]={
 lead:"Generate a .gitignore for data engineering projects covering Python, dbt, Airflow, Terraform, data files and secrets.",
 steps:["Type the stacks you use, separated by commas, for example python, dbt, terraform.","Press Run.","Save the output as .gitignore in your repo root."],
 tips:["Check that .env files and keys are listed before the first commit."],
 traps:["Only the python, dbt, terraform, airflow and data blocks exist. Unrecognised names are ignored, and with no matches you get python, dbt and data.","The data block ignores all *.csv, *.parquet and *.json.gz files, so remove those lines if you commit sample data.","Ignoring a file does not untrack one that is already committed."],
 cheat:[{t:"Blocks",c:["Keyword","Ignores"],r:[["python","__pycache__, .venv, .env, egg-info"],["dbt","target/, dbt_packages/, logs/, profiles.yml"],["terraform",".terraform/, *.tfstate*, *.tfvars"],["airflow","logs/, airflow.db, webserver_config.py"],["data","csv, parquet, data/, .env*, *.pem, *.key"]]}],
 faq:[["Is the data block always included?","Yes, along with OS and editor entries."]],
 related:["git-ref","git-builder","env-example"]
};

TOOL_DOCS["git-builder"]={
 lead:"Look up the exact git command for common jobs such as undoing a commit, amending, cherry-picking, stashing and rebasing.",
 steps:["Type a few words describing the job, for example undo last commit or stash.","Press Run to see matching commands.","Replace placeholders like <file> or <commit-sha> before running them."],
 tips:["Leave Input blank-ish or use an unmatched word to list all built-in commands."],
 traps:["Matching is keyword based on a short built-in list of ten tasks, not a general search.","git reset --hard discards work permanently. Prefer --soft unless you mean it."],
 cheat:[{t:"Built-in commands",c:["Task","Command"],r:[["undo last commit, keep changes","git reset --soft HEAD~1"],["amend last commit","git commit --amend"],["stash and restore","git stash push -m \"wip\" then git stash pop"],["new branch","git switch -c feature/my-branch"],["discard a file's changes","git restore <file>"],["squash last 3","git rebase -i HEAD~3"]]}],
 faq:[["Does it run git?","No. It only shows commands to copy."]],
 related:["git-ref","git-branch-gen","commit-builder"]
};

TOOL_DOCS["html-md"]={
 lead:"Convert basic HTML such as headings, paragraphs, lists, links, bold and code back to Markdown for docs migrations.",
 steps:["Paste HTML into Input.","Press Run.","Copy the Markdown."],
 tips:["Review the result for tables, images and nested lists, which are not converted."],
 traps:["Only h1 to h3, p, ul/li, a, b/strong, i/em and code are handled. Anything else is stripped to plain text.","Ordered lists come out as bullet lists, and nested lists are flattened."],
 cheat:[{t:"Conversions",c:["HTML","Markdown"],r:[["<h1>Title</h1>","# Title"],["<h2>, <h3>","## and ###"],["<li>item</li>","- item"],["<a href=\"u\">text</a>","[text](u)"],["<b>x</b> or <strong>","**x**"],["<i>x</i> or <em>","*x*"],["<code>x</code>","`x`"]]}],
 faq:[["Can it handle whole pages?","It is meant for simple fragments. Headings below h3, tables and images are dropped."]],
 related:["md-formatter","text-to-html","html-format"]
};

TOOL_DOCS["json-ts"]={
 lead:"Infer a TypeScript interface from a JSON sample so API responses get types without hand typing every field.",
 steps:["Paste a JSON object or an array of objects into Input.","Press Run.","Copy the interface Root into your code and rename it."],
 tips:["Use a sample that has every field populated, since types come from the values you provide."],
 traps:["For an array, only the first element is inspected, so optional fields are not detected. Use JSON to Types for merged samples.","null becomes unknown, and an empty array becomes unknown[].","Keys with spaces or dashes are emitted unquoted and will need quoting."],
 cheat:[{t:"Mapping",c:["JSON value","TypeScript"],r:[["\"text\"","string"],["42 or 1.5","number"],["true","boolean"],["null","unknown"],["[1,2]","number[]"],["{...}","inline object type"]]}],
 faq:[["Where are nested interfaces?","Nested objects are written inline rather than as separate named interfaces."]],
 related:["json-types","json-python","json-go","json-rust"]
};

TOOL_DOCS["json-python"]={
 lead:"Infer a Python dataclass from a JSON sample for typed ingestion models.",
 steps:["Paste a JSON object or array of objects into Input.","Press Run.","Copy the @dataclass Record and rename it."],
 tips:["Add default values or Optional by hand for fields that can be missing."],
 traps:["Only the first array element is read.","Nested objects become plain dict and arrays become plain list, without element types.","null maps to Optional[Any]. Field names are copied as is, so keys that are not valid Python identifiers need fixing."],
 cheat:[{t:"Mapping",c:["JSON value","Python type"],r:[["\"text\"","str"],["42","int"],["1.5","float"],["true","bool"],["[...]","list"],["{...}","dict"],["null","Optional[Any]"]]}],
 faq:[["Does it generate Pydantic?","Not this tool. JSON to Types can emit dataclass, Pydantic or TypedDict."]],
 related:["json-types","json-ts","json-go"]
};

TOOL_DOCS["json-go"]={
 lead:"Infer a Go struct with json tags from a JSON sample.",
 steps:["Paste a JSON object or array of objects into Input.","Press Run.","Copy the Record struct and rename it."],
 tips:["Field names are converted from snake_case to exported CamelCase, with the original key kept in the tag."],
 traps:["Integers become int64 and decimals float64, decided by the sample value alone, so 5.0 is read as int64.","Nested objects become map[string]interface{}, not nested structs.","Only the first array element is read."],
 cheat:[{t:"Mapping",c:["JSON value","Go type"],r:[["\"text\"","string"],["42","int64"],["1.5","float64"],["true","bool"],["[...]","[]T from first item"],["{...}","map[string]interface{}"],["null","interface{}"]]}],
 faq:[["Why CamelCase?","Go only exports fields that start with a capital letter, and the json tag keeps the original name."]],
 related:["json-types","json-rust","json-ts"]
};

TOOL_DOCS["base32"]={
 lead:"Encode or decode RFC 4648 Base32, used for TOTP secrets, recovery codes and case-insensitive identifiers.",
 steps:["Paste text into Input.","Leave Decode unchecked to encode, or tick it to decode a Base32 string.","Press Run."],
 tips:["Base32 output uses only A-Z and 2-7, so it survives case-insensitive systems."],
 traps:["Decoding rejects any character outside A-Z and 2-7, and upper-cases input first.","The alphabet is standard RFC 4648, not the extended hex variant used by some systems.","Output is padded with = to a multiple of 8 characters."],
 cheat:[{t:"Alphabet",c:["Values","Characters"],r:[["0-25","A-Z"],["26-31","2-7"],["padding","="]]}],
 faq:[["Is Base32 encryption?","No, it is only an encoding and anyone can reverse it."]],
 related:["base58","base85","recipe-chainer"]
};

TOOL_DOCS["ipv6-tool"]={
 lead:"Expand a compressed IPv6 address to its full 8-group form, or compress a full address using ::.",
 steps:["Paste an IPv6 address into Input.","Press Run.","An address containing :: is expanded. A full 8-group address is compressed."],
 tips:["Expanded form is handy for string comparison and sorting."],
 traps:["Addresses with an embedded IPv4 part (such as ::ffff:1.2.3.4) and zone IDs are not supported.","Compression replaces the first run of zero groups it finds, which may not be the longest run."],
 cheat:[{t:"Examples",c:["Compressed","Expanded"],r:[["::1","0000:0000:0000:0000:0000:0000:0000:0001"],["2001:db8::1","2001:0db8:0000:0000:0000:0000:0000:0001"],["fe80::","fe80:0000:0000:0000:0000:0000:0000:0000"]]}],
 faq:[["How many groups are there?","Eight groups of four hex digits, 128 bits in total."]],
 related:["ip-convert","subnet-split","ip-range-cidr"]
};

TOOL_DOCS["ua-parser"]={
 lead:"Break a User-Agent string into browser, OS, device and bot signals for quick log analysis.",
 steps:["Paste a User-Agent string into Input.","Press Run.","Read the Browser, OS, Device and Signal lines."],
 tips:["Edge reports both Edg/ and Chrome/, so the tool checks Edge first."],
 traps:["Detection is by simple substring checks and does not give browser or OS versions.","Device is Desktop (assumed) unless Mobile, Tablet or iPad appears.","The bot flag looks only for bot, crawler, spider, curl, wget or python-requests."],
 cheat:[{t:"Tokens checked",c:["Token","Result"],r:[["Edg/","Microsoft Edge"],["Chrome/","Chrome"],["Firefox/","Firefox"],["Safari/","Safari"],["Windows NT 10","Windows 10/11"],["Mac OS X","macOS"],["Android","Android"],["iPhone, iPad","iOS"]]}],
 faq:[["Can it read my own browser's string?","Use Browser Info to see your current browser details."]],
 related:["browser-info","access-log-parser","http-headers-ref"]
};

TOOL_DOCS["mime-lookup"]={
 lead:"Look up the MIME type for a file extension, or the extension for a MIME type, for formats data teams ship such as parquet, avro, csv and json.",
 steps:["Type an extension like parquet or a MIME fragment like image/png.","Press Run.","Copy the result."],
 tips:["A leading dot is ignored, so .csv works."],
 traps:["The list is a built-in set of about 23 entries. Unlisted types return a hint instead of a result.","ORC has no widely registered MIME type, so the tool shows application/octet-stream."],
 cheat:[{t:"Data formats",c:["Extension","MIME type"],r:[["parquet","application/vnd.apache.parquet"],["avro","application/avro"],["csv","text/csv"],["tsv","text/tab-separated-values"],["json","application/json"],["jsonl","application/jsonl"],["xlsx","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],["gz","application/gzip"]]}],
 faq:[["Why does a MIME search return several rows?","Reverse lookup matches any entry that contains your text, for example jpg and jpeg both map to image/jpeg."]],
 related:["http-headers-ref","gzip-tool","base64-to-file"]
};

TOOL_DOCS["recipe-chainer"]={
 lead:"Chain text operations left to right in the style of CyberChef, such as upper-casing then Base64 encoding, in a single run.",
 steps:["Paste your text into Input.","Edit the Recipe field with comma-separated steps, for example upper, base64-encode.","Press Run. Output appears with a log of the length after each step."],
 tips:["Order matters, so build a recipe and its reverse to check you can round-trip."],
 traps:["An unknown step name raises an error and nothing is output.","hex-decode converts each byte to a character directly, so multi-byte UTF-8 text may not round-trip.","base64-decode fails on invalid Base64."],
 cheat:[{t:"Steps",c:["Step","Effect"],r:[["upper","Upper-case"],["lower","Lower-case"],["reverse","Reverse the characters"],["base64-encode","Base64 of the UTF-8 text"],["base64-decode","Decode Base64 to text"],["hex-encode","Bytes as hex"],["hex-decode","Hex to characters"],["url-encode","encodeURIComponent"],["rot13","Rotate letters by 13"]]}],
 faq:[["Can I use rot13 twice?","Yes, ROT13 is its own inverse."]],
 related:["base32","base58","text-binary","string-escape-multi"]
};

TOOL_DOCS["json-types"]={
 lead:"Infer types from one JSON sample, or merge several samples so optional fields and mixed types are caught, and generate code for 13 target outputs from TypeScript to Dart.",
 steps:["Paste a JSON object, or an array of objects to merge several samples, into Input.","Pick the Target language and set the Root type name.","Press Run and copy the generated types."],
 tips:["Paste several real records as an array so fields that are missing in some of them are marked optional.","Nested objects become their own named types."],
 traps:["Input must be an object or an array of objects. A bare array of numbers or strings is rejected.","Inference only knows what the sample shows. A field that is always null in your data cannot be typed precisely."],
 cheat:[{t:"Targets",c:["Option","Output"],r:[["typescript","TypeScript interface"],["zod","TypeScript plus Zod schema"],["pydantic, dataclass, typeddict","Python models"],["go","Go struct"],["rust","Rust struct with serde"],["csharp","C# class"],["java, javarecord","Java class or record"],["kotlin","Kotlin data class"],["swift","Swift Codable struct"],["dart","Dart class with fromJson and toJson"]]}],
 faq:[["How is this different from JSON to TypeScript?","It merges multiple samples, names nested types, and supports many more languages."]],
 related:["json-ts","json-python","json-go","json-rust"]
};

TOOL_DOCS["curl-to-code"]={
 lead:"Paste a cURL command and get the same request as code in one of 11 targets: fetch, Axios, Python requests or httpx, Go, PHP, Java, C#, Ruby, Rust reqwest, or an HTTPie command.",
 steps:["Paste a cURL command into Input.","Choose a Target.","Press Run and copy the code."],
 tips:["Multi-line commands ending in a backslash are joined for you.","Replace tokens in the output with environment variables before committing."],
 traps:["Real credentials pasted in a cURL command will appear in the generated code.","Exotic flags such as client certificates or proxies are not carried over."],
 cheat:[{t:"Targets",c:["Option","Output"],r:[["fetch","JavaScript fetch"],["axios","JavaScript Axios"],["requests, httpx","Python"],["go","Go net/http"],["php","PHP cURL"],["java","Java HttpClient"],["csharp","C# HttpClient"],["ruby","Ruby Net::HTTP"],["rust","Rust reqwest"],["httpie","HTTPie command"]]},{t:"Flags read",c:["Flag","Meaning"],r:[["-X, --request","HTTP method"],["-H, --header","Request header"]]}],
 faq:[["Is there a single-language version?","Yes, cURL to fetch, Axios, Python and HTTPie have their own simple tools."]],
 related:["curl-fetch","curl-axios","curl-python","curl-httpie","http-codegen"]
};

TOOL_DOCS["cron-dialects"]={
 lead:"Translate one 5-field cron expression into plain English, the next 5 run times, and the Quartz, AWS EventBridge, Airflow, Kubernetes CronJob and GitHub Actions forms.",
 steps:["Enter a standard 5-field expression such as 30 2 * * 1-5.","Press Run.","Copy the dialect you need from the output sections."],
 tips:["Check the next five runs in UTC to catch time zone surprises before deploying."],
 traps:["Only digits and * / , - are accepted. Names such as MON or JAN are rejected.","When both day-of-month and day-of-week are set, standard cron runs on either match (OR), not both.","AWS and GitHub Actions use UTC, so a 02:30 IST job is 21:00 UTC the previous day."],
 cheat:[{t:"Dialect differences",c:["Dialect","Format"],r:[["Unix, Airflow, Kubernetes","5 fields, Sunday is 0 or 7"],["Quartz","Seconds first, Sunday is 1, one of day fields must be ?"],["AWS EventBridge","cron(min hr dom mon dow year), UTC"],["GitHub Actions","5 fields in on.schedule, UTC"]]}],
 faq:[["Why does Quartz show a ?","Quartz and AWS require exactly one of day-of-month or day-of-week to be ? when the other is set."]],
 related:["cron-builder","gha-ci"]
};

TOOL_DOCS["env-example"]={
 lead:"Turn a real .env file into a committable .env.example with the same keys and comments but safe placeholder values, plus a report of secret-looking keys and duplicates.",
 steps:["Paste your .env contents into Input.","Press Run.","Save the output as .env.example and delete the report comments if you prefer."],
 tips:["Review the report: any key listed as secret-looking should be rotated if the real file was ever committed."],
 traps:["Secret detection is by key name only (SECRET, TOKEN, PASSWORD, API_KEY, DATABASE_URL and similar). A secret stored under an innocent name is not flagged, so read the result before committing.","Booleans, numbers, log levels and environment names are kept as they are."],
 cheat:[{t:"Placeholder rules",c:["Key pattern","Placeholder"],r:[["_URL, _URI, _ENDPOINT","https://example.com"],["_HOST","localhost"],["_PORT","8080"],["_EMAIL","you@example.com"],["_REGION","us-east-1"],["secret-looking names","blank"]]}],
 faq:[["Do the values leave the page?","The description says real values never leave this tab."]],
 related:["env-check","env-json","json-to-env","gitignore-gen"]
};

TOOL_DOCS["gha-ci"]={
 lead:"Generate a GitHub Actions CI workflow for Node, Python, Go, Java (Maven) or a Docker image build from a single line of input.",
 steps:["Type stack | version | branch, for example python | 3.12 | main.","Press Run.","Save the output as .github/workflows/ci.yml."],
 tips:["Leave version blank to use the default: Node 20, Python 3.12, Go 1.22, Java 21."],
 traps:["Stack must be node, python, go, java or docker. Anything else is an error.","The Python job expects requirements.txt and runs ruff and pytest, so adjust to your tooling.","The Docker job builds without pushing."],
 cheat:[{t:"Input format",c:["Part","Default"],r:[["stack","required"],["version","per stack, see tips"],["branch","main"]]},{t:"Generated steps",c:["Stack","Main commands"],r:[["node","npm ci, lint, test, build"],["python","pip install, ruff, pytest"],["go","go vet, test, build"],["java","mvn -B verify"],["docker","buildx build, push false"]]}],
 faq:[["Does it cache dependencies?","Yes for node, python and java via the setup actions, and for docker via the GitHub Actions cache."]],
 related:["dockerfile-gen","compose-gen","gitignore-gen"]
};

TOOL_DOCS["jwt-verify"]={
 lead:"Verify an HS256 JWT's signature against a secret and check its exp and nbf claims, locally using WebCrypto.",
 steps:["Paste the token into Input.","Enter the HMAC secret.","Press Run to see whether the signature is valid and whether the token is expired or active."],
 tips:["A failing check means do not trust any claim in the token."],
 traps:["Only HS256 is supported. RS256 and other algorithms return an error.","Passing verification does not mean the claims such as audience or issuer are right for your app."],
 cheat:[{t:"Claims checked",c:["Claim","Meaning"],r:[["exp","Expiry time, reports EXPIRED when past"],["nbf","Not valid before this time"],["iat","Issued at (shown only)"]]}],
 faq:[["Does the sample verify?","Yes, the default sample is the standard jwt.io token with the secret your-256-bit-secret."]],
 related:["jwt-sign","secret-key-gen","base64-to-file"]
};

TOOL_DOCS["base58"]={
 lead:"Encode or decode Base58 with the Bitcoin alphabet, which drops 0, O, I and l so codes survive being read aloud or typed.",
 steps:["Paste text into Input.","Leave Decode unchecked to encode, or tick it to decode a Base58 string.","Press Run."],
 tips:["Use Base58 for short human-friendly IDs rather than Base64."],
 traps:["Decoding rejects characters outside the Base58 alphabet.","This is plain Base58, not Base58Check, so there is no checksum.","Leading zero bytes are written as leading 1 characters."],
 cheat:[{t:"Alphabet",c:["Group","Characters"],r:[["Digits","1-9"],["Uppercase","A-Z without I and O"],["Lowercase","a-z without l"]]}],
 faq:[["Does it handle binary files?","Input is treated as text and encoded as UTF-8 bytes."]],
 related:["base32","base85","nanoid"]
};

TOOL_DOCS["env-check"]={
 lead:"Lint a .env file for duplicate keys, invalid names, unclosed quotes, unquoted values with spaces and empty values.",
 steps:["Paste the .env content into Input.","Press Run.","Fix each reported line, then run it again."],
 tips:["Run it before copying config between staging and production."],
 traps:["Values are never printed back, only key names and line numbers.","Empty values are reported as issues even when intentional.","Comment lines starting with # and blank lines are skipped."],
 cheat:[{t:"Checks",c:["Problem","Example"],r:[["No = sign","BAD LINE HERE"],["Invalid key","MY-KEY=1"],["Duplicate key","API_KEY set twice, last one wins"],["Unclosed quote","QUOTED=\"never closed"],["Unquoted spaces","NAME=hello world"],["Empty value","EMPTY="]]}],
 faq:[["Does it understand export?","Yes, a leading export is stripped before checking."]],
 related:["env-example","env-json","json-to-env"]
};

TOOL_DOCS["ulid"]={
 lead:"Generate ULIDs, 26-character IDs that sort by creation time, useful as keys for append-only tables and event streams.",
 steps:["Set How many (1 to 50).","Press Run.","Copy the IDs from the output."],
 tips:["IDs generated in the same millisecond share a prefix but are not strictly ordered within it."],
 traps:["Characters use Crockford Base32, which has no I, L, O or U.","The first 10 characters encode the time, so IDs reveal when they were made."],
 cheat:[{t:"Structure",c:["Part","Length"],r:[["Timestamp (ms)","10 characters"],["Randomness","16 characters"],["Total","26 characters"]]}],
 faq:[["ULID or UUID v7?","Both sort by time. UUID v7 fits UUID columns, ULID is shorter as text."]],
 related:["uuid7","nanoid","mongo-objectid"]
};

TOOL_DOCS["jsonpath"]={
 lead:"Walk a JSON document with a simple path such as $.users[0].name and see the value found, or a clear error where the path breaks.",
 steps:["Paste JSON into Input.","Enter a Path starting with $.","Press Run to see the value and the path walked."],
 tips:["On a missing key the error lists the keys that do exist."],
 traps:["Only a subset is supported: dot keys, [index] and quoted bracket keys. Filters like [?(@.x)] and wildcards are not."],
 cheat:[{t:"Path syntax",c:["Path","Selects"],r:[["$","Whole document"],["$.meta.count","Key inside key"],["$.users[0]","First array item"],["$.users[1].role","Field of second item"],["$['key name']","Key with spaces"]]}],
 faq:[["Why does a wildcard fail?","The tester reads one path to one value only."]],
 related:["json-format","json-log-filter","mock-json"]
};

TOOL_DOCS["commit-builder"]={
 lead:"Build a Conventional Commits header in the form type(scope): subject and get warnings for common mistakes.",
 steps:["Type the subject in Input.","Choose a Type and optional Scope.","Press Run to get the header and any warnings."],
 tips:["Write the subject in the imperative mood: add, not added."],
 traps:["Headers over 72 characters, a trailing full stop and past-tense openers such as added or fixed are flagged.","Only the first line of input is used, and its first letter is lower-cased."],
 cheat:[{t:"Types",c:["Type","Use for"],r:[["feat","A user-facing feature"],["fix","A bug fix"],["docs","Documentation"],["refactor","Code change without behavior change"],["perf","Performance"],["test","Tests"],["build, ci, chore","Tooling and housekeeping"],["style, revert","Formatting, reverts"]]}],
 faq:[["How do I mark a breaking change?","Add ! after the type and a BREAKING CHANGE: footer, as the tool reminds you."]],
 related:["changelog-gen","git-branch-gen","semver"]
};

TOOL_DOCS["regex-escape"]={
 lead:"Escape a plain string so it matches literally when pasted into a regular expression.",
 steps:["Paste the text into Input.","Press Run.","Paste the result into your pattern."],
 tips:["Use it for user-supplied search terms before building a RegExp."],
 traps:["It escapes characters for JavaScript-style regex. The forward slash and hyphen are not escaped."],
 cheat:[{t:"Characters escaped",c:["Character","Becomes"],r:[[".","\\."],["*","\\*"],["+","\\+"],["?","\\?"],["^  $","\\^  \\$"],["( ) { } [ ]","backslash before each"],["|","\\|"],["\\","\\\\"]]}],
 faq:[["Why is the slash left alone?","It only needs escaping inside a regex literal, not in a RegExp constructor string."]],
 related:["regex-extract","regex-library","regex-split"]
};

TOOL_DOCS["regex-extract"]={
 lead:"Pull every match of a pattern out of a text, one per line, with a count.",
 steps:["Paste the text into Input.","Enter a Pattern and Flags (g is added if missing).","Press Run."],
 tips:["Add i for case-insensitive matching."],
 traps:["Only the whole match is listed, not capture groups.","An invalid pattern shows an error, and output stops after 10000 matches."],
 cheat:[{t:"Handy patterns",c:["Pattern","Finds"],r:[["[A-Z]{3}-\\d+","Codes like ORD-1023"],["\\d+(?:\\.\\d+)?","Numbers"],["[\\w.+-]+@[\\w-]+\\.[\\w.]+","Emails"],["https?://\\S+","URLs"],["#\\w+","Hashtags"]]}],
 faq:[["Why do I get no matches?","Check escaping, for example \\d not d, and flag i if case differs."]],
 related:["regex","regex-library","regex-escape","regex-split"]
};

TOOL_DOCS["url-clean"]={
 lead:"Remove utm_ parameters, fbclid, gclid and other tracking parameters from URLs, one URL per line, keeping the rest.",
 steps:["Paste one or more URLs, one per line.","Press Run.","Copy the cleaned URLs."],
 tips:["Useful before sharing links or storing them as canonical references."],
 traps:["Any parameter named ref, si, spm or feature is removed too, which can break a link that really uses one.","Invalid lines are left unchanged and marked."],
 cheat:[{t:"Removed parameters",c:["Name","Source"],r:[["utm_*","Google Analytics campaigns"],["fbclid","Facebook"],["gclid, dclid","Google Ads"],["msclkid","Microsoft Ads"],["igshid","Instagram"],["mc_cid, mc_eid","Mailchimp"],["_ga, spm, ref, ref_src, si, feature","Various"]]}],
 faq:[["Does it follow redirects?","No, it only edits the query string."]],
 related:["url-parse","qs-parse","ungoogle-link"]
};

TOOL_DOCS["qs-build"]={
 lead:"Turn key=value lines into a properly encoded query string, and into a full URL when you give a base.",
 steps:["Type one key=value pair per line in Input.","Optionally fill in the Base URL.","Press Run."],
 tips:["Spaces and & characters in values are encoded for you."],
 traps:["Lines without an = sign are ignored.","Values are trimmed, so leading or trailing spaces are lost."],
 cheat:[{t:"Encoding examples",c:["Raw","Encoded"],r:[["space","%20"],["&","%26"],["=","%3D"],["/","%2F"],["#","%23"]]}],
 faq:[["Does it add ? or &?","Yes. It starts with ? or, if the base already has one, uses &."]],
 related:["qs-parse","url-parse","url-clean"]
};

TOOL_DOCS["gh-parse"]={
 lead:"Break a GitHub URL (repo, blob, tree, pull, issue, commit or SSH clone) into owner, repo and type-specific parts.",
 steps:["Paste a github.com URL or git@github.com: address.","Press Run.","Read owner, repo, type and the ref, path, number or SHA."],
 tips:["Branch names containing slashes are not split reliably in blob and tree links."],
 traps:["Only github.com URLs are accepted.","The URL needs at least owner and repo."],
 cheat:[{t:"URL types",c:["URL shape","Type"],r:[["/owner/repo/blob/ref/path","File"],["/owner/repo/tree/ref/path","Folder"],["/owner/repo/pull/N","Pull request"],["/owner/repo/issues/N","Issue"],["/owner/repo/commit/SHA","Commit"],["git@github.com:owner/repo.git","SSH clone"]]}],
 faq:[["Does it call the GitHub API?","No, it only reads the text of the URL."]],
 related:["url-parse","git-ref","git-branch-gen"]
};

TOOL_DOCS["browser-info"]={
 lead:"Show what your browser reports about itself: user agent, platform, cores, memory, screen, language, timezone and more.",
 steps:["Press Run. No input is needed.","Read the list.","Copy the lines you need for a bug report."],
 tips:["Include this output when reporting a layout or compatibility bug."],
 traps:["Device memory is Chrome only and rounded, otherwise it says not reported.","Values are what the browser chooses to expose and may be spoofed by extensions."],
 cheat:[{t:"Fields",c:["Field","Source"],r:[["User agent","navigator.userAgent"],["Platform","navigator.platform"],["CPU cores","navigator.hardwareConcurrency"],["Device memory","navigator.deviceMemory"],["Screen","screen.width by screen.height"],["Timezone","Intl DateTimeFormat"]]}],
 faq:[["Is anything sent anywhere?","The description says it is only shown to you."]],
 related:["ua-parser","keyboard-inspector","http-headers-ref"]
};

TOOL_DOCS["subnet-split"]={
 lead:"Split an IPv4 CIDR block into equal subnets for VPC and network planning. The count rounds up to a power of two.",
 steps:["Enter an IPv4 CIDR such as 10.0.0.0/16 in Input.","Set Number of subnets.","Press Run to list each subnet with its address range."],
 tips:["Plan for growth, because each subnet is the same size."],
 traps:["Asking for 5 subnets gives 8, since the count rounds up to a power of two.","IPv4 only. At most 256 subnets are listed, with a count of the remainder.","Cloud providers reserve some addresses in each subnet, so usable hosts are fewer than the total shown."],
 cheat:[{t:"Prefix sizes",c:["Prefix","Addresses"],r:[["/16","65,536"],["/20","4,096"],["/24","256"],["/26","64"],["/28","16"],["/30","4"],["/32","1"]]}],
 faq:[["How many bits does it add?","It adds the log base 2 of the subnet count, so 4 subnets turn a /16 into four /18 blocks."]],
 related:["ip-range-cidr","ip-convert","ipv6-tool"]
};

TOOL_DOCS["ip-range-cidr"]={
 lead:"Convert a start and end IPv4 address into the smallest list of CIDR blocks that covers the range exactly.",
 steps:["Enter two IPv4 addresses, for example 192.168.1.10 - 192.168.1.200.","Press Run.","Copy the CIDR blocks for a firewall or allow-list."],
 tips:["Ranges that start on a block boundary need far fewer blocks."],
 traps:["The end must not be before the start.","Only the first two IPv4 addresses found are used, and IPv6 is not supported."],
 cheat:[{t:"Block sizes",c:["CIDR","Addresses"],r:[["/24","256"],["/25","128"],["/26","64"],["/27","32"],["/28","16"],["/29","8"],["/30","4"],["/31","2"],["/32","1"]]}],
 faq:[["Why many blocks for an odd range?","CIDR blocks must be aligned powers of two, so an irregular range needs several."]],
 related:["subnet-split","ip-convert","ipv6-tool"]
};

TOOL_DOCS["ip-convert"]={
 lead:"Convert an IPv4 address to its integer, hex and binary forms, or paste a plain integer to get the dotted address back.",
 steps:["Paste an IPv4 address or an integer into Input.","Press Run.","Copy the form you need."],
 tips:["Integer form is handy for range checks in SQL and code."],
 traps:["Integers above 4294967295 are rejected.","An address with octets above 255 is not validated and gives a wrong integer."],
 cheat:[{t:"Example",c:["Form","Value for 192.168.1.1"],r:[["Dotted","192.168.1.1"],["Integer","3232235777"],["Hex","0xC0A80101"],["Binary","11000000.10101000.00000001.00000001"]]}],
 faq:[["Does it support IPv6?","No. Use IPv6 Expander for IPv6."]],
 related:["ipv6-tool","subnet-split","ip-range-cidr"]
};

TOOL_DOCS["ascii-codes"]={
 lead:"Show each character with its decimal and hex code point, or paste space-separated decimal codes to decode them to text.",
 steps:["Type text to see a table of characters with their codes.","Or paste numbers separated by spaces or commas to decode them.","Press Run."],
 tips:["Spaces are shown as the symbol for space so they are visible."],
 traps:["Input made only of digits, spaces and commas is always treated as codes to decode, so to look up digit characters add a letter or other symbol.","Decoding takes decimal values, not hex."],
 cheat:[{t:"Common codes",c:["Character","Decimal","Hex"],r:[["space","32","0x20"],["0","48","0x30"],["A","65","0x41"],["a","97","0x61"],["newline","10","0x0A"],["tab","9","0x09"]]}],
 faq:[["Does it handle emoji?","Yes, it works on full Unicode code points, not only ASCII."]],
 related:["ascii-table","unicode-inspector","text-binary","utf8-converter"]
};

TOOL_DOCS["crc32"]={
 lead:"Compute the CRC-32 (IEEE, as used by ZIP and PNG) checksum of text as hex and decimal.",
 steps:["Paste text into Input.","Press Run.","Read the CRC-32 in hex, the decimal value and the byte count."],
 tips:["Use the classic test string 123456789, which must give CBF43926, to check another implementation."],
 traps:["Text is hashed as UTF-8 bytes, so line endings and accents change the result.","CRC-32 detects accidental corruption only. It is not a secure hash."],
 cheat:[{t:"Test vectors",c:["Input","CRC-32"],r:[["123456789","CBF43926"],["(empty)","00000000"]]}],
 faq:[["Can it checksum a file?","This tool takes text. Use File Hash for files."]],
 related:["file-hash","sha3-hash","legacy-hash"]
};

TOOL_DOCS["base85"]={
 lead:"Encode text to Ascii85 (Base85), the compact encoding used in PDF, or decode an Ascii85 string back to text.",
 steps:["Paste text into Input.","Tick Decode instead to decode, otherwise it encodes.","Press Run."],
 tips:["Base85 is about 25 percent bigger than the source, versus 33 percent for Base64."],
 traps:["Decoding rejects characters outside ! to u, and whitespace is ignored.","Four zero bytes are written as z.","This is Ascii85 without the <~ ~> wrapper."],
 cheat:[{t:"Size comparison",c:["Encoding","Overhead"],r:[["Base64","About 33 percent"],["Base85","About 25 percent"],["Base32","About 60 percent"],["Hex","100 percent"]]}],
 faq:[["Which alphabet?","The characters from ! (33) to u (117)."]],
 related:["base32","base58","recipe-chainer"]
};

TOOL_DOCS["mongo-objectid"]={
 lead:"Generate MongoDB ObjectIds, or paste one to read the timestamp, random part and counter embedded in it.",
 steps:["Set How many to generate (1 to 100) and press Run with Input empty.","Or paste a 24-character hex ObjectId into Input and press Run to decode it."],
 tips:["The first 4 bytes are a Unix timestamp, so ObjectIds sort roughly by creation time."],
 traps:["The generated IDs share one random part and increment the counter, so they are test values only. Let your driver generate real ones.","Decoding only accepts exactly 24 hex characters."],
 cheat:[{t:"Layout (12 bytes)",c:["Bytes","Part"],r:[["4","Timestamp in seconds"],["5","Random value"],["3","Counter"]]}],
 faq:[["Why use it?","To inspect when a document was created from its _id, or to create fixtures."]],
 related:["uuid7","ulid","nanoid"]
};

TOOL_DOCS["uuid7"]={
 lead:"Generate time-ordered UUID v7 values (RFC 9562), or paste one to read its embedded millisecond timestamp.",
 steps:["Set How many (1 to 100) and press Run with Input empty.","Or paste a UUID v7 into Input and press Run to read its timestamp."],
 tips:["Version 7 keys insert in near-sorted order, which is friendlier to database indexes than random UUID v4."],
 traps:["Decoding only works for version 7 UUIDs.","Values made in the same millisecond are random after the timestamp and are not strictly ordered."],
 cheat:[{t:"Layout",c:["Bits","Part"],r:[["48","Unix time in milliseconds"],["4","Version (7)"],["12 + 62","Random"],["2","Variant (10)"]]}],
 faq:[["v4 or v7?","Use v7 for new database keys, v4 when you want no time information in the ID."]],
 related:["ulid","nanoid","mongo-objectid"]
};

TOOL_DOCS["mac-address"]={
 lead:"Generate locally administered unicast MAC addresses for VMs and test setups, or validate and normalize one you paste.",
 steps:["To generate, leave Input empty, set How many (1 to 100) and press Run.","To validate, paste a MAC address with any separator or case and press Run."],
 tips:["Generated addresses set the locally administered bit, so they will not clash with vendor addresses."],
 traps:["A pasted value must be 12 hex digits after removing : . and - separators.","These are random, so check for duplicates in a large lab."],
 cheat:[{t:"First byte flags",c:["Bit","Meaning"],r:[["Lowest bit 1","Multicast"],["Lowest bit 0","Unicast"],["Second bit 1","Locally administered"],["Second bit 0","Vendor assigned (OUI)"]]}],
 faq:[["What format is output?","Upper-case hex pairs separated by colons."]],
 related:["ip-convert","ipv6-tool","uuid7"]
};

TOOL_DOCS["dockerfile-gen"]={
 lead:"Generate a small starter Dockerfile for Node.js 20, Python 3.12, Go 1.22 (multi-stage) or a static nginx site.",
 steps:["Choose a Runtime.","Set the App port.","Press Run and save the output as Dockerfile."],
 tips:["Dependencies are copied and installed before source, so Docker's layer cache survives code edits."],
 traps:["The start commands assume server.js for Node and app.py for Python. Edit CMD to match your entry point.","No non-root user or healthcheck is added, so harden it before production.","Add a .dockerignore so node_modules and .git are not copied."],
 cheat:[{t:"Base images used",c:["Runtime","Image"],r:[["node","node:20-alpine"],["python","python:3.12-slim"],["go","golang:1.22-alpine, then alpine:3.20"],["static","nginx:alpine"]]}],
 faq:[["Does EXPOSE publish the port?","No, it only documents it. Publish with -p or ports in Compose."]],
 related:["compose-gen","docker-run-compose","k8s-gen","gha-ci"]
};

TOOL_DOCS["compose-gen"]={
 lead:"Generate a minimal docker-compose.yml for one service with an image, a port mapping and a restart policy.",
 steps:["Fill in Service name, Image, Host port and Container port.","Press Run.","Save as docker-compose.yml and extend it."],
 tips:["Add volumes and environment under the service as you need them."],
 traps:["The output has no version key, which current Compose no longer needs.","If the host port is busy, change it and keep the container port as the app expects."],
 cheat:[{t:"Fields",c:["Input","Output line"],r:[["Service name","Service key under services"],["Image","image:"],["Host:Container","ports: \"8080:80\""],["(fixed)","restart: unless-stopped"]]}],
 faq:[["Can it build several services?","No, it makes one. Convert a docker run command with the Docker Run to Compose tool."]],
 related:["dockerfile-gen","docker-run-compose","k8s-gen"]
};

TOOL_DOCS["k8s-gen"]={
 lead:"Generate a starter Kubernetes Deployment and Service for one container, with labels and selectors wired consistently.",
 steps:["Enter App name, Image, Replicas and Container port.","Press Run.","Save as a YAML file and apply it with kubectl apply -f."],
 tips:["Pin an explicit image tag instead of latest."],
 traps:["The Service exposes port 80 mapped to your container port and has the default ClusterIP type.","No resource limits, probes or namespace are included, so add them for production."],
 cheat:[{t:"Wiring",c:["Field","Value"],r:[["Deployment selector.matchLabels.app","App name"],["Pod template label app","App name"],["Service selector app","App name"],["Service targetPort","Container port"]]}],
 faq:[["Why must labels match?","The Service finds pods through its selector, and the Deployment owns pods through its own."]],
 related:["dockerfile-gen","compose-gen","cron-dialects"]
};

TOOL_DOCS["license-gen"]={
 lead:"Produce the MIT or BSD-3-Clause license text, or the Apache-2.0 appendix notice, with your name and year filled in.",
 steps:["Choose a License.","Enter the Copyright holder and Year.","Press Run and save the text as LICENSE."],
 tips:["MIT and BSD are permissive. Apache-2.0 adds an express patent grant."],
 traps:["A holder name is required.","For Apache-2.0 the tool gives only the standard appendix notice, so ship the full license text from apache.org with your project.","The form is pre-filled with a sample holder name and year, so replace them."],
 cheat:[{t:"Options",c:["License","Output"],r:[["MIT","Full MIT text"],["BSD-3-Clause","Full BSD 3-Clause text"],["Apache-2.0","Appendix notice only"]]}],
 faq:[["Is this legal advice?","No. For commercial or contested cases, have your legal team confirm the choice."]],
 related:["readme-gen","changelog-gen","gitignore-gen"]
};

TOOL_DOCS["readme-gen"]={
 lead:"Create a README.md skeleton with title, description, install, usage, features and license from five short fields.",
 steps:["Fill in Project name, One-line description, Install command, Usage command and License.","Press Run.","Copy it into README.md and write the real content."],
 tips:["Replace the empty Features bullets with real capabilities."],
 traps:["The form comes pre-filled with sample values, so overwrite all of them.","Install and usage are placed in bash code blocks."],
 cheat:[{t:"Sections generated",c:["Heading","Source"],r:[["# Title","Project name"],["Tagline","One-line description"],["## Install","Install command"],["## Usage","Usage command"],["## Features","Three empty bullets"],["## License","License"]]}],
 faq:[["Can I add badges?","Not in this tool. Add them by hand under the title."]],
 related:["license-gen","changelog-gen","markdown-editor"]
};

TOOL_DOCS["changelog-gen"]={
 lead:"Turn Conventional Commits log lines into a grouped Keep a Changelog style Unreleased section.",
 steps:["Paste commit subjects, one per line, such as feat: add export.","Press Run.","Copy the section into CHANGELOG.md."],
 tips:["Get lines with git log --oneline and trim the hashes first."],
 traps:["Lines that are not in type: subject form go under Other Changes.","The heading is always ## [Unreleased], so rename it to the version when you release.","Types other than feat, fix, perf, refactor and docs go under Other Changes."],
 cheat:[{t:"Grouping",c:["Type","Section"],r:[["feat","Features"],["fix","Bug Fixes"],["perf","Performance"],["refactor","Refactoring"],["docs","Documentation"],["anything else","Other Changes"]]}],
 faq:[["Are scopes kept?","Yes, fix(cost): text becomes a bullet with the scope in bold."]],
 related:["commit-builder","semver","git-ref"]
};

TOOL_DOCS["robots-gen"]={
 lead:"Generate a robots.txt that blocks listed paths for all crawlers and optionally declares your sitemap.",
 steps:["List the paths to block in Input, one per line.","Enter the Sitemap URL, or clear it.","Press Run and save the result as robots.txt at your site root."],
 tips:["Allow crawling by default and block only what truly should not be crawled."],
 traps:["Disallow is not security. Blocked URLs can still be linked and indexed, so use authentication for private pages.","Output is a single User-agent: * group. Per-bot rules need manual edits.","A path without a leading slash gets one added."],
 cheat:[{t:"Directives",c:["Directive","Meaning"],r:[["User-agent: *","Applies to all crawlers"],["Disallow: /admin","Do not crawl paths starting with /admin"],["Allow: /admin/help","Exception to a Disallow"],["Sitemap: URL","Where the sitemap lives"]]}],
 faq:[["Where does the file go?","At the root of the domain, for example example.com/robots.txt."]],
 related:["sitemap-gen","http-headers-ref","url-clean"]
};

TOOL_DOCS["sitemap-gen"]={
 lead:"Turn a list of page URLs into a valid sitemap.xml, with priority set from the path depth.",
 steps:["Paste one full URL per line.","Press Run.","Save the output as sitemap.xml and reference it in robots.txt."],
 tips:["List only canonical, indexable URLs."],
 traps:["No lastmod or changefreq is written.","Search engines allow up to 50,000 URLs per sitemap file, so larger sites need an index.","Priority is a guess from depth and is only a hint to crawlers."],
 cheat:[{t:"Priority rules",c:["Path depth","Priority"],r:[["Home page","1.0"],["One segment, such as /pricing","0.8"],["Two or more segments","0.6"]]}],
 faq:[["Are special characters escaped?","Yes, &, < and > in URLs are XML-escaped."]],
 related:["robots-gen","url-clean","url-parse"]
};

TOOL_DOCS["markdown-editor"]={
 lead:"Write Markdown and see a live rendered preview, with the generated HTML available on Run.",
 steps:["Type or paste Markdown into Input. The preview updates as you type.","Press Run to put the generated HTML into the output box.","Copy the HTML."],
 tips:["Use it to check tables and code fences before publishing."],
 traps:["Rendering follows this tool's own Markdown converter, so exotic extensions may differ from GitHub.","Run needs non-empty input."],
 cheat:[{t:"Syntax",c:["Markdown","Result"],r:[["# Heading","Heading level 1"],["**bold**","Bold"],["*italic*","Italic"],["`code`","Inline code"],["- item","Bullet list"],["> quote","Block quote"],["[text](url)","Link"],["| A | B |","Table row"]]}],
 faq:[["Is the preview editable?","No. Edit in Input and the preview follows."]],
 related:["md-formatter","html-md","readme-gen","text-to-html"]
};

TOOL_DOCS["html-playground"]={
 lead:"A small playground where HTML, CSS and JavaScript panes render into a sandboxed preview frame when you press Run preview, for trying snippets without a dev server.",
 steps:["Edit the HTML, CSS and JavaScript panes.","Press Run preview, or Run.","Check the frame below for the result."],
 tips:["Keep experiments small and copy working code into your project."],
 traps:["The frame is sandboxed with scripts allowed, so it cannot reach this page or its storage.","The preview only refreshes when you press Run preview or Run, not on every keystroke.","Code is not saved, so copy it before leaving."],
 cheat:[{t:"Panes",c:["Pane","Goes to"],r:[["HTML","Body of the preview page"],["CSS","A style block"],["JavaScript","A script that runs in the frame"]]}],
 faq:[["Where does my CSS go?","Into a style block in the head of the preview page, and the JavaScript runs from a script at the end of the body."]],
 related:["css-playground","js-playground","html-to-pdf","markdown-editor"]
};

TOOL_DOCS["curl-axios"]={
 lead:"Turn a cURL command into Axios JavaScript with the method, headers and body carried over.",
 steps:["Paste a cURL command into Input.","Press Run.","Copy the generated axios call."],
 tips:["Wrap header and body values in quotes in the cURL command so they are picked up."],
 traps:["The body is pasted as written, so JSON appears as an object literal only if your cURL data was valid JSON.","With no -X, the method is post when there is data and get otherwise.","Only -X, -H and -d (and --data, --data-raw) are read."],
 cheat:[{t:"Mapping",c:["cURL","Axios"],r:[["-X PUT","axios.put(url, data, config)"],["-H \"K: V\"","headers: { K: V }"],["-d '{...}'","second argument (data)"],["no -X, no data","axios.get(url)"]]}],
 faq:[["Where are the other languages?","Use cURL to Code for 11 targets in one tool."]],
 related:["curl-to-code","curl-fetch","curl-python","http-codegen"]
};

TOOL_DOCS["curl-python"]={
 lead:"Turn a cURL command into Python requests code with headers and a JSON body carried over.",
 steps:["Paste a cURL command into Input.","Press Run.","Copy the code into your script."],
 tips:["Move tokens into environment variables in the generated headers dict."],
 traps:["The method defaults to post when -X is missing, even for a plain GET, so add -X GET for GET requests.","The -d body is passed as json= exactly as typed, so it must be a Python-valid literal."],
 cheat:[{t:"Mapping",c:["cURL","requests"],r:[["-X DELETE","requests.delete(url)"],["-H \"K: V\"","headers dict entry"],["-d '{...}'","json=..."]]}],
 faq:[["Why json= and not data=?","The generated code assumes a JSON API. Change it to data= for form bodies."]],
 related:["curl-to-code","curl-fetch","curl-axios","http-codegen"]
};

TOOL_DOCS["curl-httpie"]={
 lead:"Turn a cURL command into a clean HTTPie http command.",
 steps:["Paste a cURL command into Input.","Press Run.","Copy the http command and run it."],
 tips:["HTTPie shows formatted, coloured JSON by default."],
 traps:["The method defaults to POST when -X is absent.","A JSON body becomes key=value items. Nested values use raw JSON strings, so use the := operator for numbers and booleans if you edit by hand."],
 cheat:[{t:"HTTPie syntax",c:["Item","Meaning"],r:[["Name:Value","Request header"],["key=value","JSON string field"],["key:=value","Raw JSON field (number, bool, array)"],["name==value","URL query parameter"]]}],
 faq:[["Is HTTPie installed with curl?","No, it is a separate tool installed with pip or a package manager."]],
 related:["curl-to-code","curl-fetch","curl-python"]
};

TOOL_DOCS["regex-library"]={
 lead:"Look up a ready-made regular expression by name, with a plain-English explanation, for email, url, ipv4, date, slug, hex, uuid and phone.",
 steps:["Type a pattern name, for example email.","Press Run.","Copy the pattern. An unknown name lists every pattern."],
 tips:["Test the pattern against your real data with the Regex tester before relying on it."],
 traps:["The email and phone patterns are deliberately loose.","The date pattern checks format only, so 2026-02-31 still matches."],
 cheat:[{t:"Names",c:["Name","Matches"],r:[["email","Pragmatic email address"],["url","HTTP or HTTPS URL"],["ipv4","IPv4 with octets 0 to 255"],["date","ISO YYYY-MM-DD"],["slug","Lowercase words joined by hyphens"],["hex","#RGB or #RRGGBB"],["uuid","Canonical hyphenated UUID"],["phone","Loose phone number"]]}],
 faq:[["Are patterns anchored?","Yes, each starts with ^ and ends with $ so it must match the whole string."]],
 related:["regex","regex-extract","regex-escape","regex-random"]
};

TOOL_DOCS["basic-auth"]={
 lead:"Build an HTTP Basic Authorization header from username:password, with ready curl and fetch snippets.",
 steps:["Enter credentials as username:password in Input.","Press Run.","Copy the header or snippet."],
 tips:["Use throwaway test credentials when experimenting."],
 traps:["The first colon splits user from password, so a password may contain colons but a username cannot.","Base64 is not encryption, and the header is as sensitive as the password. Use only over HTTPS.","The curl -u snippet prints the full password."],
 cheat:[{t:"Format",c:["Item","Value"],r:[["Header","Authorization: Basic <base64>"],["Payload","base64(username:password)"],["Example","deploy_bot:s3cr3t-pass"]]}],
 faq:[["Is anything uploaded?","The description says it runs locally and nothing is sent anywhere."]],
 related:["jwt-verify","jwt-sign","http-headers-ref","recipe-chainer"]
};

TOOL_DOCS["json-to-env"]={
 lead:"Convert a JSON object into .env lines, flattening nested objects into PREFIX_KEY names and quoting values that need it.",
 steps:["Paste a JSON object into Input.","Press Run.","Save the output as .env."],
 tips:["Nested keys join with underscores and everything is upper-cased."],
 traps:["The top level must be an object, not an array.","Arrays are joined with commas into one value, and null becomes an empty value.","Keys are normalised, so different keys can collapse to the same name."],
 cheat:[{t:"Rules",c:["JSON","Result"],r:[["{\"snowflake\":{\"role\":\"X\"}}","SNOWFLAKE_ROLE=X"],["[\"a\",\"b\"]","TAGS=a,b"],["true","DEBUG=true"],["null","KEY="],["value with space","double-quoted and escaped"]]}],
 faq:[["Is there a reverse tool?","Yes, .env to JSON."]],
 related:["env-json","env-check","env-example"]
};

TOOL_DOCS["luhn-check"]={
 lead:"Check a card number's Luhn check digit and detect the network from its prefix, for testing payment forms with test numbers.",
 steps:["Paste a test card number into Input. Spaces are ignored.","Press Run.","Read whether the Luhn check passes and which network the prefix suggests."],
 tips:["Use your payment provider's published test card numbers only."],
 traps:["Never enter a real card number into any website, including this one.","Passing Luhn only means the digits are consistent, not that the card exists or is valid.","Input must be 12 to 19 digits."],
 cheat:[{t:"Network prefixes detected",c:["Prefix","Network"],r:[["4","Visa"],["51-55, 22-27","Mastercard"],["34, 37","American Express"],["6011, 65, 644-649","Discover"],["300-305, 36, 38","Diners Club"],["35","JCB"]]}],
 faq:[["What does Luhn catch?","Single-digit typos and most adjacent swaps."]],
 related:["crc32","regex-library","mock-json"]
};

TOOL_DOCS["json-rust"]={
 lead:"Infer serde-ready Rust structs from a JSON sample, with nested objects as separate structs and nulls as Option-like values.",
 steps:["Paste a JSON object or an array of objects into Input.","Press Run.","Copy the structs into your crate and add serde to Cargo.toml."],
 tips:["Keys that are not valid identifiers get a serde rename attribute, and Rust keywords use r# names."],
 traps:["Only the first array element is inspected.","null becomes Option<serde_json::Value>, not a precise type. Replace it by hand once you know the type.","Fields are required unless you change them to Option, because a single sample cannot show optional ones. Use JSON to Types to merge samples."],
 cheat:[{t:"Mapping",c:["JSON","Rust"],r:[["string","String"],["integer","i64"],["decimal","f64"],["boolean","bool"],["array","Vec<T>"],["object","Named struct"],["null","Option<serde_json::Value>"]]}],
 faq:[["Which derives are added?","Debug, Clone, Serialize and Deserialize."]],
 related:["json-types","json-go","json-ts","json-python"]
};

TOOL_DOCS["docker-run-compose"]={
 lead:"Convert a docker run command into a docker-compose.yml service, carrying across ports, env, volumes, restart policy, networks and the command.",
 steps:["Paste the full docker run command into Input.","Press Run.","Save the YAML as docker-compose.yml and start it with docker compose up -d."],
 tips:["Compose files are easier to keep in version control than long run commands."],
 traps:["-d, --rm and -it are run-time choices and are not converted.","Flags that are not handled, such as --cpus, --memory or --health-cmd, are dropped, so review the result.","The command must include the image name."],
 cheat:[{t:"Flag mapping",c:["docker run","Compose key"],r:[["--name","container_name"],["-p 8080:80","ports"],["-e K=V","environment"],["--env-file","env_file"],["-v","volumes"],["--restart","restart"],["--network","networks"],["-w","working_dir"],["--user","user"]]}],
 faq:[["Is the service name the container name?","If --name is set, yes. Otherwise the image name is used."]],
 related:["compose-gen","dockerfile-gen","k8s-gen"]
};

TOOL_DOCS["api-tester"]={
 lead:"Send an HTTP request from your browser and read the status, response headers and body, like a pocket request bin for JSON APIs.",
 steps:["Choose a Method and enter the full URL.","Add headers one per line as Name: value, and a body for POST, PUT or PATCH.","Press Run and read the status, timing, headers and body."],
 tips:["JSON responses are pretty-printed automatically."],
 traps:["The request goes from your browser directly to the URL. If the API does not send CORS headers, the browser blocks the response and the tool says so. The same call from curl or a server may work.","GET and DELETE ignore the body.","Output is cut at 20,000 characters, and secrets in headers are visible on screen."],
 cheat:[{t:"Methods",c:["Method","Typical use"],r:[["GET","Read a resource"],["POST","Create a resource"],["PUT","Replace a resource"],["PATCH","Partially update"],["DELETE","Remove a resource"]]},{t:"Status classes",c:["Range","Meaning"],r:[["2xx","Success"],["3xx","Redirect"],["4xx","Client error"],["5xx","Server error"]]}],
 faq:[["Why does it say the request failed before a response?","Usually CORS. The API must allow your page's origin, or you call it from a backend."]],
 related:["http-headers-ref","basic-auth","curl-builder","websocket-tester"]
};

TOOL_DOCS["env-json"]={
 lead:"Parse a .env file into JSON, handling quotes, comments and duplicate keys, for moving config between tools.",
 steps:["Paste .env content into Input.","Optionally tick the box to convert numbers and true or false into typed JSON values.","Press Run."],
 tips:["Typed mode turns 3 into the number 3, which is usually what config consumers expect."],
 traps:["A non-comment line without = raises an error and stops.","When a key repeats, the last value wins and the duplicates are listed.","Typing is off by default, so every value is a string."],
 cheat:[{t:"Parsing rules",c:["Input","Result"],r:[["export KEY=1","export prefix removed"],["KEY=\"a b\"","double quotes stripped, \\n unescaped"],["KEY='a b'","single quotes stripped"],["KEY=x # note","inline comment removed (unquoted only)"],["# line","skipped"]]}],
 faq:[["Is it the reverse of JSON to .env?","Yes, apart from the key flattening, which only goes the other way."]],
 related:["json-to-env","env-check","env-example"]
};

TOOL_DOCS["html-minify"]={
 lead:"Shrink HTML for email templates, embeds and static pages by removing comments and collapsing whitespace, leaving pre, textarea, script and style contents untouched.",
 steps:["Paste HTML into Input.","Press Run.","Copy the minified markup, and note the size saving shown at the end."],
 tips:["Check the rendered page once, because spacing between inline elements can change."],
 traps:["Conditional comments (<!--[if ...]) are kept, all other comments are removed.","Whitespace between tags is removed, which can join inline elements that relied on a space between them.","Inline script and style are not minified, only preserved."],
 cheat:[{t:"Handling",c:["Part","Action"],r:[["Normal comments","Removed"],["Conditional comments","Kept"],["Whitespace between tags","Removed"],["Whitespace in text","Collapsed to one space"],["pre, textarea, script, style","Left exactly as written"]]}],
 faq:[["Does it remove attribute quotes?","No."]],
 related:["html-format","css-min","js-min"]
};

TOOL_DOCS["graphql-format"]={
 lead:"Re-indent a GraphQL query, mutation or schema with one field per line, keeping arguments inline.",
 steps:["Paste GraphQL into Input.","Press Run.","Copy the formatted result."],
 tips:["Format first, then read nesting depth to spot overly deep queries."],
 traps:["It is a basic token-based formatter, so unusual constructs such as long directives may need manual tidying.","It does not validate the query or schema."],
 cheat:[{t:"Layout rules",c:["Element","Result"],r:[["{","Opens a block, indent two spaces"],["}","Closes a block"],["Field name","New line at the current depth"],["(args)","Kept on one line"],["...","Fragment spread starts a line"]]}],
 faq:[["Does it sort fields?","No, the order is kept."]],
 related:["graphql-builder","json-format","openapi-viewer"]
};

TOOL_DOCS["string-escape-multi"]={
 lead:"Escape a raw string for JavaScript, Java, C#, SQL, CSV or XML and HTML, or unescape a literal back to raw text.",
 steps:["Paste the string into Input.","Choose the Language and tick Unescape instead to reverse it.","Press Run."],
 tips:["For SQL, always prefer parameterised queries over hand-escaped strings."],
 traps:["Code escapes wrap the result in double quotes, and SQL wraps it in single quotes.","SQL uses doubled quotes, which suits Snowflake, Postgres and BigQuery. MySQL also allows backslash escapes.","C# verbatim strings (@\"\") use a different rule that the tool only mentions."],
 cheat:[{t:"Escape rules",c:["Language","Quote","Newline"],r:[["JavaScript, Java, C#","\\\"","\\n"],["SQL","'' (doubled)","unchanged"],["CSV","\"\" (doubled, field quoted)","field quoted"],["XML, HTML","&quot; and &apos;","unchanged"]]},{t:"XML entities",c:["Character","Entity"],r:[["&","&amp;"],["<","&lt;"],[">","&gt;"]]}],
 faq:[["Is JSON the same as JavaScript here?","Yes, the first option produces a valid JSON string."]],
 related:["html-entities","unicode-escape","recipe-chainer","regex-escape"]
};

TOOL_DOCS["css-unit-convert"]={
 lead:"Convert one CSS length into px, rem, em, %, pt, pc, in, cm and mm at once, using your base font size and reference width.",
 steps:["Type a value with a unit in Input, such as 24px or 1.5rem.","Set the Base font size and the Reference width.","Press Run."],
 tips:["Browsers default to a 16px base, which is why 1rem equals 16px unless changed."],
 traps:["A value without a unit is treated as px.","em equals rem here. In a real page, em compounds from the parent's font size.","Percent depends on the reference width you set."],
 cheat:[{t:"Fixed ratios",c:["Unit","In px"],r:[["1in","96px"],["1pt","1.3333px"],["1pc","16px"],["1cm","37.795px"],["1mm","3.7795px"],["1rem","base size, 16px by default"]]}],
 faq:[["Why does % need a reference?","A percentage is relative to a parent size, so the tool needs one number to compare against."]],
 related:["grid-8px","css-playground","responsive-deferred"]
};

TOOL_DOCS["code-format-multi"]={
 lead:"Re-indent C-family code (Java, C, C++, C#, PHP and TypeScript) with one brace-based engine that respects strings and comments.",
 steps:["Paste code into Input.","Press Run.","Copy the formatted code."],
 tips:["Use the dedicated clang-format and Prettier tools for Java, C# and PHP when you need an exact style."],
 traps:["It is a basic formatter. Generics get spaces around < and >, and template literal ${ } contents are treated as plain text.","Ruby, Perl, Lua and JSX are not supported.","It does not wrap long lines or fix syntax."],
 cheat:[{t:"Style produced",c:["Element","Result"],r:[["Indent","2 spaces per level"],["{","Same line after a space"],["}","Own line"],["Statement","One per line"],["else, catch, finally","Follow } on the same line"]]}],
 faq:[["Does it keep comments?","Yes, line and block comments are kept in place."]],
 related:["java-format","csharp-format","cpp-format","php-format"]
};

TOOL_DOCS["scss-format"]={
 lead:"Re-indent SCSS or LESS with nesting preserved in 2-space steps and one declaration per line.",
 steps:["Paste SCSS or LESS into Input.","Press Run.","Copy the formatted stylesheet."],
 tips:["Variables, mixins and & selectors pass through unchanged."],
 traps:["Line comments with // are placed on their own lines.","It does not compile or validate, so use the LESS Compiler for output CSS.","Edge syntax such as maps spanning lines may need a manual look."],
 cheat:[{t:"Layout",c:["Element","Result"],r:[[".a {","Selector opens a block"],["prop: value;","One declaration per line, colon followed by a space"],["Nested rule","Indented one more level"],["}","Closes at the parent indent"]]}],
 faq:[["Does it work for plain CSS?","Yes, but the CSS Formatter is simpler for flat stylesheets."]],
 related:["css-format","less-compiler","css-validate"]
};

TOOL_DOCS["python-format-basic"]={
 lead:"Fix Python whitespace only: tabs to 4 spaces, trailing spaces trimmed, blank lines capped, and two blank lines before top-level defs and classes.",
 steps:["Paste Python into Input.","Press Run.","Copy the cleaned code."],
 tips:["It never re-indents code lines, so it cannot change program meaning."],
 traps:["Because indentation is not corrected, mixed or wrong indentation stays as it is.","Triple-quoted strings are left alone.","For full PEP 8 formatting use the Ruff based Python Formatter."],
 cheat:[{t:"What changes",c:["Before","After"],r:[["Leading tab","4 spaces"],["Trailing spaces","Removed"],["4 or more blank lines","Capped at 2"],["Top-level def or class","Two blank lines before it"]]}],
 faq:[["Does it need a download?","The description says this basic tool is instant and needs no download."]],
 related:["python-format","python-playground","js-beautify"]
};

TOOL_DOCS["sha3-hash"]={
 lead:"Compute SHA3-224, 256, 384 and 512 or SHAKE128 and SHAKE256 (FIPS 202) hashes of text, which the browser's crypto API does not provide.",
 steps:["Paste text into Input.","Choose an Algorithm. For SHAKE, set the output length in bits.","Press Run."],
 tips:["SHA3-256 is a good default when you need SHA-3."],
 traps:["SHAKE output length is clamped to 8 through 4096 bits.","SHA-3 differs from SHA-2, so the digests of the same text will not match a SHA-256 tool.","Input text is hashed as UTF-8."],
 cheat:[{t:"Output sizes",c:["Algorithm","Digest bits"],r:[["SHA3-224","224"],["SHA3-256","256"],["SHA3-384","384"],["SHA3-512","512"],["SHAKE128, SHAKE256","Chosen by you"]]}],
 faq:[["Where are SHA-1 and SHA-256?","In the Hash Generator tool."]],
 related:["legacy-hash","file-hash","crc32"]
};

TOOL_DOCS["legacy-hash"]={
 lead:"Compute older digests in one go: MD5, MD4, NTLM, CRC-16 (CCITT-FALSE and MODBUS), Adler-32 and a 16-bit byte sum.",
 steps:["Paste text into Input.","Press Run.","Read all digests listed together."],
 tips:["Use it for checksums and interoperability with older systems."],
 traps:["MD5 and MD4 are collision-broken, so never use them for security.","NTLM treats the input as a password and hashes MD4 of its UTF-16LE form.","MD2, MD6 and Whirlpool are not included."],
 cheat:[{t:"Outputs",c:["Name","Size"],r:[["MD5","128 bits"],["MD4","128 bits"],["NTLM","128 bits"],["CRC-16","16 bits"],["Adler-32","32 bits"],["Byte sum","16 bits"]]}],
 faq:[["What is the MD5 of an empty string?","d41d8cd98f00b204e9800998ecf8427e, which you can use to check the tool."]],
 related:["sha3-hash","crc32","file-hash"]
};

TOOL_DOCS["gzip-tool"]={
 lead:"Compress text to Gzip or Zlib as Base64, or paste Base64 of a gzip or zlib payload to read the text inside, using the browser's own compression streams.",
 steps:["Choose an Action: compress or decompress, Gzip or Zlib.","Paste text (compress) or Base64 (decompress) into Input.","Press Run."],
 tips:["Useful for Lambda payloads, CloudWatch log exports and gzipped API bodies."],
 traps:["To decompress, the Base64 must match the chosen format. Gzip and Zlib are not interchangeable.","Needs a browser that supports Compression Streams.","The result is decoded as UTF-8 text, so binary payloads look garbled."],
 cheat:[{t:"Formats",c:["Format","Starts with (Base64)"],r:[["Gzip","H4sI"],["Zlib (default compression)","eJ"]]}],
 faq:[["Why does a payload fail?","Usually the wrong format is chosen or the Base64 was cut off."]],
 related:["base64-to-file","recipe-chainer","file-hash"]
};

TOOL_DOCS["punycode-conv"]={
 lead:"Convert internationalised domain names to and from their xn-- ASCII form (RFC 3492), one label at a time.",
 steps:["Paste a domain name such as bücher.example.de.","Tick Decode to turn xn-- labels back into Unicode, otherwise it encodes.","Press Run."],
 tips:["ASCII labels pass through unchanged, which is how DNS treats them."],
 traps:["Input is lower-cased first.","It converts labels only. It does not apply full IDNA normalisation or validate the domain.","Decode only touches labels that start with xn--."],
 cheat:[{t:"Example",c:["Unicode","Punycode"],r:[["bücher.de","xn--bcher-kva.de"],["example.com","example.com"]]},{t:"Rules",c:["Item","Value"],r:[["ACE prefix","xn--"],["Applies to","Each label between dots"]]}],
 faq:[["Why does a link look odd in logs?","Browsers show Unicode, but DNS and logs use the xn-- form."]],
 related:["url-parse","html-entities","utf8-converter"]
};

TOOL_DOCS["js-beautify"]={
 lead:"Re-indent minified or flattened JavaScript with braces, semicolons and blocks on their own lines at 2-space indents.",
 steps:["Paste JavaScript into Input.","Press Run.","Copy the formatted code."],
 tips:["Strings, template literals and comments are kept exactly as written."],
 traps:["It is a conservative formatter, not a parser. Heavily metaprogrammed code may format oddly.","Template ${ } expressions are not re-formatted.","It does not rename minified variables."],
 cheat:[{t:"Output style",c:["Element","Result"],r:[["Indent","2 spaces"],["{ ... }","Block contents on new lines"],["Statement ending in ;","New line"],["Strings and comments","Unchanged"]]}],
 faq:[["Will it restore variable names?","No, minification loses them permanently."]],
 related:["js-min","js-validate","code-format-multi"]
};

TOOL_DOCS["js-validate"]={
 lead:"Run static checks on JavaScript without executing it: bracket, quote and comment balance, plus common lint warnings.",
 steps:["Paste JavaScript into Input.","Press Run.","Read the balance result and any warnings with their line numbers."],
 tips:["Because nothing is executed, it is safe to paste unknown code."],
 traps:["This is not a full syntax check. Code can pass the balance scan and still have errors.","Warnings are style hints such as eval, debugger, ==, var and TODO markers, not proof of bugs."],
 cheat:[{t:"Warnings reported",c:["Pattern","Why it is flagged"],r:[["eval","Runs arbitrary strings as code"],["debugger","Leftover breakpoint"],["==","Loose equality, prefer ==="],["var","Prefer let or const"],["TODO","Unfinished work marker"]]}],
 faq:[["Why not just run it?","A checker should never execute pasted code."]],
 related:["js-beautify","css-validate","js-playground"]
};

TOOL_DOCS["js-obfuscate"]={
 lead:"Apply light obfuscation to a JavaScript snippet: comments removed, string literals rewritten as escapes, whitespace collapsed.",
 steps:["Paste JavaScript into Input.","Press Run.","Copy the result and test it."],
 tips:["Use it only to make casual copying harder."],
 traps:["Anyone determined can reverse it in minutes, and it protects nothing.","Never put API keys or secrets in client-side code, obfuscated or not.","Template literals are left readable, and variable names are not changed."],
 cheat:[{t:"What changes",c:["Part","Effect"],r:[["Comments","Removed"],["\"text\"","Hex escapes such as \\x74\\x65"],["Non-ASCII in strings","\\u escapes"],["Whitespace","Collapsed"]]}],
 faq:[["Is this the same as minifying?","It also hides string text, but unlike a real obfuscator it does not rename identifiers."]],
 related:["js-min","js-beautify","js-validate"]
};

TOOL_DOCS["css-validate"]={
 lead:"Check CSS structure and spelling: balanced braces, missing colons, unknown property names, duplicate properties and empty rules.",
 steps:["Paste CSS into Input.","Press Run.","Fix each reported rule and run it again."],
 tips:["Typos such as colour for color are the most common finds."],
 traps:["It checks structure and property names only, not whether a value is valid for its property.","A property outside its built-in known list is reported as a likely typo, which may include very new or vendor-specific properties."],
 cheat:[{t:"Checks",c:["Problem","Example"],r:[["Unbalanced braces","A missing } closes nothing"],["Missing colon","margin 10px;"],["Unknown property","colour: red;"],["Duplicate property","padding set twice in one rule"],["Empty rule",".empty { }"]]}],
 faq:[["Does it check selectors?","It focuses on braces and declarations rather than selector grammar."]],
 related:["css-format","css-min","scss-format"]
};

TOOL_DOCS["less-compiler"]={
 lead:"Compile LESS to plain CSS using the real Less compiler, with variables, nesting, mixins and functions supported.",
 steps:["Paste LESS into Input.","Press Run. The compiler downloads once on first use.","Copy the CSS output."],
 tips:["Run it again after the first load for instant results."],
 traps:["It needs a network connection on the first run to fetch the compiler from a CDN, and says so if that fails.","SCSS, Sass and Stylus compilers are not offered."],
 cheat:[{t:"LESS features",c:["Syntax","Meaning"],r:[["@brand: #0f766e;","Variable"],["&:hover { }","Parent selector in a nested rule"],[".mixin() { }","Reusable block"],["lighten(@c, 10%)","Colour function"]]}],
 faq:[["What if the CDN is blocked?","The tool shows an error and does not fake a result."]],
 related:["scss-format","css-format","css-min","css-validate"]
};

TOOL_DOCS["cheat-sheets"]={
 lead:"Five pocket reference sheets in copyable text: Vim essentials, CSS selectors, JavaScript methods, JSON rules and YAML gotchas.",
 steps:["Choose a Sheet.","Press Run. No input is needed.","Copy the text into your notes."],
 tips:["Keep the sheet next to the editor while you learn a new tool."],
 traps:["These are short summaries, not complete references."],
 cheat:[{t:"Vim quick keys",c:["Keys","Action"],r:[["i  Esc","Insert mode, back to normal"],["dd  yy  p","Delete line, copy line, paste"],["u  Ctrl-r","Undo, redo"],["/text  n","Search, next match"],[":wq","Save and quit"],[":q!","Quit without saving"],[":%s/old/new/g","Replace everywhere"]]},{t:"Sheets",c:["Option","Covers"],r:[["vim","Modes, movement, editing, search, files"],["css","Selectors"],["js","Array and string methods"],["json","Syntax rules"],["yaml","Common mistakes"]]}],
 faq:[["Can I print them?","Copy the text and paste it into a document."]],
 related:["regex-library","http-headers-ref","git-ref","kb-shortcuts"]
};

TOOL_DOCS["html-gen"]={
 lead:"Pick an HTML element, set its text and link, and get a production-shaped snippet with real attributes such as labels wired by for and id.",
 steps:["Choose an Element from the list (links, buttons, tables, inputs, form, details, dialog and more).","Fill in any text or link fields shown.","Press Run and copy the snippet."],
 tips:["Treat the output as a starting point and replace the placeholder text and alt values."],
 traps:["Image and media snippets include placeholder sources and alt text that you must replace.","The snippets contain no styling beyond the markup itself."],
 cheat:[{t:"Elements offered",c:["Group","Examples"],r:[["Text and links","a, ul, blockquote"],["Media","img, video, iframe"],["Inputs","text, email, password, number, date, color, range, file, checkbox, radio"],["Forms","form, textarea, select"],["Interactive","details, dialog, meter, progress"]]}],
 faq:[["Does it include accessibility attributes?","It wires labels to inputs and adds alt placeholders."]],
 related:["html-symbols","html-playground","html-table-data","html-format"]
};

TOOL_DOCS["html-table-data"]={
 lead:"Extract the first table from pasted HTML as CSV, JSON, TSV or a Markdown table.",
 steps:["Paste an HTML page or fragment containing a table.","Choose the Output format.","Press Run."],
 tips:["Handy for pulling numbers out of report emails and admin pages."],
 traps:["Only the first table is read.","For JSON, the first row becomes the keys, so a table without a header row gives odd names.","Cell text is whitespace-collapsed, and merged cells are not expanded."],
 cheat:[{t:"Output formats",c:["Format","Shape"],r:[["csv","Comma separated rows"],["json","Array of objects keyed by header"],["tsv","Tab separated rows"],["md","Markdown pipe table"]]}],
 faq:[["Is there a reverse tool?","Yes, the CSV to HTML Table tool."]],
 related:["html-md","csv-json","text-to-html"]
};

TOOL_DOCS["html-pug-jsx"]={
 lead:"Convert an HTML fragment to Pug or to JSX, with class and for renamed, inline styles turned into style objects and void elements self-closed.",
 steps:["Paste an HTML fragment into Input.","Choose the Target, Pug or JSX.","Press Run."],
 tips:["Review attributes after converting, because the conversion is structural."],
 traps:["Event-handler attributes such as onclick and unusual style values need a manual fix.","The input is parsed as an HTML document, so stray tags are normalised first."],
 cheat:[{t:"HTML to JSX",c:["HTML","JSX"],r:[["class=\"a\"","className=\"a\""],["for=\"id\"","htmlFor=\"id\""],["style=\"color: red\"","style={{ color: 'red' }}"],["<img>","<img />"],["<!-- note -->","{/* note */}"]]}],
 faq:[["What does Pug look like?","Indentation-based tags, such as div.card#main with child lines indented."]],
 related:["html-format","html-md","html-gen"]
};

TOOL_DOCS["bbcode-convert"]={
 lead:"Convert forum BBCode to HTML, or turn simple HTML back into BBCode.",
 steps:["Paste BBCode into Input, or HTML with the checkbox ticked.","Tick Input is HTML to convert to BBCode instead.","Press Run."],
 tips:["BBCode input is escaped first, so markup inside the text cannot inject HTML."],
 traps:["Only common tags are handled.","Nested or unclosed tags can give unexpected results."],
 cheat:[{t:"Tags",c:["BBCode","HTML"],r:[["[b]x[/b]","<strong>x</strong>"],["[i]x[/i]","<em>x</em>"],["[url=u]t[/url]","<a href>"],["[img]u[/img]","<img>"],["[quote]x[/quote]","<blockquote>"],["[code]x[/code]","<code>"],["[color=red]","colored span"],["[size=n]","sized span"],["[list][*]a[/list]","ul and li"]]}],
 faq:[["Is the output safe to publish?","Text is escaped, but review URLs before posting."]],
 related:["text-to-html","html-md","html-entities"]
};

TOOL_DOCS["text-to-html"]={
 lead:"Turn plain text into clean HTML paragraphs, headings and bullet lists, with bold, italic and links honoured.",
 steps:["Paste plain text into Input.","Press Run.","Copy the HTML."],
 tips:["Separate paragraphs with a blank line."],
 traps:["Only h1 to h3 headings are produced, from # to ###.","Everything else is escaped, so raw HTML in the input appears as text.","Links must start with http or https."],
 cheat:[{t:"Rules",c:["Text","HTML"],r:[["Blank line","New paragraph"],["# Title","h1 (## h2, ### h3)"],["- item lines","ul with li items"],["**bold**","<strong>"],["*italic*","<em>"],["[text](https://x)","<a href>"],["Single line break","<br>"]]}],
 faq:[["Is it the same as Markdown?","It supports a small Markdown-like subset."]],
 related:["md-formatter","markdown-editor","html-md","html-entities"]
};

TOOL_DOCS["html-symbols"]={
 lead:"A reference chart of arrows, maths, currency, punctuation and misc symbols with their named entities, ready to copy.",
 steps:["Choose a Group, or All groups.","Press Run. No input is needed.","Copy the character or entity you need."],
 tips:["Use the entity in HTML source when your file encoding is uncertain."],
 traps:["Some entities need a semicolon, so always copy the whole thing, such as &rarr;.","A symbol that displays fine may not exist in every font."],
 cheat:[{t:"Frequently used",c:["Entity","Symbol"],r:[["&rarr;","→"],["&times;","×"],["&euro;","€"],["&copy;","©"],["&nbsp;","Non-breaking space"],["&mdash;","Long dash"],["&hellip;","…"]]}],
 faq:[["Do I need entities with UTF-8?","Not for most characters, but you always need them for &, < and >."]],
 related:["html-entities","ascii-table","unicode-inspector","unicode-escape"]
};

TOOL_DOCS["md-formatter"]={
 lead:"Tidy Markdown without changing its meaning: heading spacing, blank lines, list markers and table padding.",
 steps:["Paste Markdown into Input.","Press Run.","Copy the cleaned Markdown."],
 tips:["Run it before committing docs so diffs stay small."],
 traps:["Code blocks inside triple backticks are left exactly as written.","List markers *, + and - all become -.","Indented code without fences and complex nested lists may not be spaced as you expect."],
 cheat:[{t:"Fixes applied",c:["Before","After"],r:[["#Title","# Title"],["-  two","- two"],["3 or more blank lines","One blank line"],["Trailing spaces","Removed"],["Pipe table rows","Cells padded with single spaces"],["Separator row","| --- | --- |"]]}],
 faq:[["Does it change wording?","No, only whitespace and markers."]],
 related:["markdown-editor","html-md","text-to-html"]
};

TOOL_DOCS["lua-minifier"]={
 lead:"Minify Lua source by removing comments and collapsing whitespace while keeping string literals intact.",
 steps:["Paste Lua into Input.","Press Run.","Copy the minified code."],
 tips:["Long strings and long comments in [[ ]] or [=[ ]=] form are handled as units."],
 traps:["Whitespace inside strings is data and is preserved.","Collapsing whitespace is not a full parser, so test the result."],
 cheat:[{t:"Lua comment and string forms",c:["Form","Meaning"],r:[["-- text","Line comment, removed"],["--[[ ... ]]","Block comment, removed"],["[[ ... ]]","Long string, kept"],["[=[ ... ]=]","Long string with level 1"]]}],
 faq:[["Does it rename variables?","No."]],
 related:["js-min","css-min","html-minify"]
};

TOOL_DOCS["bitwise-calc"]={
 lead:"Run AND, OR, XOR, NAND, NOR, XNOR, NOT and shifts on two 32-bit integers, shown in decimal, hex and binary.",
 steps:["Choose the Input base: decimal, hex or binary.","Enter A and B.","Press Run to see every operation in all three bases."],
 tips:["A leading 0x on hex input is accepted."],
 traps:["Values are treated as unsigned 32-bit integers, so larger numbers are truncated.","Invalid digits for the chosen base give an error."],
 cheat:[{t:"Operators",c:["Operation","Rule"],r:[["AND","1 only if both bits are 1"],["OR","1 if either bit is 1"],["XOR","1 if the bits differ"],["NOT","Flip every bit"],["NAND, NOR, XNOR","Inverse of AND, OR, XOR"],["<<  >>","Shift left or right"]]},{t:"Example, A=60 B=13",c:["Operation","Result (dec)"],r:[["A AND B","12"],["A OR B","61"],["A XOR B","49"]]}],
 faq:[["Why 32 bits?","The tool works on 32-bit values, like most JavaScript bitwise operators."]],
 related:["ip-convert","text-binary","reverse-hex","crc32"]
};

TOOL_DOCS["reverse-hex"]={
 lead:"Reverse the byte order of a hex string for little-endian and big-endian conversions, for example 01020304 to 04030201.",
 steps:["Paste a hex string into Input.","Press Run.","Copy the reversed bytes."],
 tips:["Spaces, colons and a 0x prefix are removed before processing."],
 traps:["An odd number of digits gets a leading 0, which changes the byte alignment.","Non-hex characters raise an error."],
 cheat:[{t:"Example",c:["Original","Reversed"],r:[["01 02 03 04","04 03 02 01"],["0xA0B0","B0 A0"],["12345678","78563412"]]}],
 faq:[["Is this the same as reversing the text?","No. It swaps whole bytes, not individual characters."]],
 related:["bitwise-calc","text-binary","utf8-converter","ip-convert"]
};

TOOL_DOCS["utf8-converter"]={
 lead:"Convert text to its UTF-8 bytes, decode UTF-8 hex or decimal bytes back to text, or make text ASCII-safe with \\u escapes.",
 steps:["Choose an Action.","Paste text, hex bytes or decimal bytes into Input.","Press Run."],
 tips:["Use it to debug mojibake by comparing the bytes you see with the bytes you expect."],
 traps:["Decoding is strict, and invalid UTF-8 raises an error rather than guessing.","Hex input must have an even number of digits, and decimal bytes must be 0 to 255."],
 cheat:[{t:"UTF-8 byte lengths",c:["Code points","Bytes"],r:[["U+0000 to U+007F","1"],["U+0080 to U+07FF","2"],["U+0800 to U+FFFF","3"],["U+10000 to U+10FFFF","4"]]}],
 faq:[["Why is an emoji four bytes?","It lies above U+FFFF, which UTF-8 stores in four bytes."]],
 related:["unicode-inspector","unicode-escape","ascii-codes","text-binary"]
};

TOOL_DOCS["ungoogle-link"]={
 lead:"Recover the real destination from a redirect-wrapped link such as a Google /url?q=, DuckDuckGo uddg= or Facebook l.php?u= link.",
 steps:["Paste the wrapped link into Input.","Press Run.","Copy the decoded destination."],
 tips:["Wrappers up to three levels deep are unwrapped."],
 traps:["A link with no wrapper is returned unchanged with a note.","Only these parameters are checked: q, url, u, uddg, target, redirect, redirect_url, dest, destination and to, and only http(s) values count."],
 cheat:[{t:"Parameters checked",c:["Parameter","Typical source"],r:[["q","Google /url"],["uddg","DuckDuckGo"],["u","Facebook l.php"],["url","Many redirectors"],["target, redirect, dest","Generic redirectors"]]}],
 faq:[["Does it open the link?","No, it only reads the URL text."]],
 related:["url-clean","url-parse","qs-parse"]
};

TOOL_DOCS["regex-random"]={
 lead:"Generate random sample strings that match a regular expression, for test data shaped like your real IDs, codes and SKUs.",
 steps:["Enter a pattern in Input, for example [A-Z]{3}-\\d{4}.","Set How many (1 to 50).","Press Run."],
 tips:["Use alternation such as (IN|US|EU) to cover a set of known values."],
 traps:["Lookarounds, backreferences and non-capturing or named groups are rejected with an error.","Leading ^ and trailing $ are ignored.","Samples are random and may repeat."],
 cheat:[{t:"Supported syntax",c:["Syntax","Generates"],r:[["\\d  \\w  \\s","A digit, word character, whitespace"],["[A-Z]  [a-f0-9]","One char from a class or range"],["(ab|cd)","One of the alternatives"],["{n}  {n,m}","Repeat n or n to m times"],["+  *  ?","Repeat with small random counts"]]}],
 faq:[["Why did my pattern fail?","It probably uses (?:...) or a lookahead. Rewrite it with a plain group."]],
 related:["regex","regex-library","mock-json","regex-extract"]
};

TOOL_DOCS["code-highlight"]={
 lead:"Turn a code snippet into a self-contained highlighted HTML block with inline styles, for docs, READMEs and blog posts.",
 steps:["Paste code into Input.","Choose JavaScript, CSS or HTML.","Press Run and paste the HTML into your page."],
 tips:["No CSS file is needed because colours are inline."],
 traps:["Only JavaScript, CSS and HTML are supported.","It uses a simple tokenizer, so unusual syntax may be coloured approximately.","The theme is a fixed dark block."],
 cheat:[{t:"What is coloured",c:["Token","Examples"],r:[["Keywords","function, return, const"],["Strings","\"text\""],["Comments","// note, /* note */"],["Numbers","42, 3.14"],["HTML tags","<div class=\"x\">"]]}],
 faq:[["Is the output escaped?","Yes, &, < and > in your code are escaped."]],
 related:["html-playground","code-to-image","markdown-editor"]
};

TOOL_DOCS["base64-to-file"]={
 lead:"Decode a Base64 string back into a real file you can download, such as an image, PDF, audio clip or zip.",
 steps:["Paste the Base64 text into Input. A data: prefix is accepted.","Set the File name and File type.","Press Run, then use the Download bar to save the file."],
 tips:["Pick a file name whose extension matches the type, so your system opens it correctly."],
 traps:["Characters outside the Base64 alphabet cause an error, although URL-safe - and _ are converted for you.","The type list only labels the file. It does not convert formats, so choosing the wrong one gives a file that will not open."],
 cheat:[{t:"Types offered",c:["Option","MIME"],r:[["Text","text/plain"],["JSON","application/json"],["PNG","image/png"],["JPEG","image/jpeg"],["PDF","application/pdf"],["MP3","audio/mpeg"],["ZIP","application/zip"],["Binary","application/octet-stream"]]},{t:"Recognising a payload",c:["Starts with","File"],r:[["iVBORw0KGgo","PNG"],["/9j/","JPEG"],["JVBERi0","PDF"],["UEsDB","ZIP"]]}],
 faq:[["Does it handle data URLs?","Yes, anything before the first comma of a data: URL is removed."]],
 related:["mime-lookup","gzip-tool","recipe-chainer"]
};

TOOL_DOCS["dns-lookup"]={
 lead:"Look up live DNS records (A, AAAA, MX, TXT, NS, CNAME, SOA, CAA, SRV or all common types) over HTTPS from a public resolver.",
 steps:["Enter a domain name in Input.","Choose a Record type.","Press Run and read the answers."],
 tips:["Check TXT records to confirm SPF, DKIM or verification entries."],
 traps:["This tool makes a network request: your query goes to Cloudflare's public resolver, with Google's as fallback.","Answers can be cached, so a recent DNS change may not appear immediately."],
 cheat:[{t:"Record types",c:["Type","Holds"],r:[["A","IPv4 address"],["AAAA","IPv6 address"],["MX","Mail servers"],["TXT","Text, SPF, verification"],["NS","Nameservers"],["CNAME","Alias target"],["SOA","Zone authority"],["CAA","Allowed certificate authorities"],["SRV","Service location"]]}],
 faq:[["Is this offline?","No. It is the one lookup here that talks to a resolver."]],
 related:["dns-deferred","ip-convert","ipv6-tool","punycode-conv"]
};

TOOL_DOCS["dns-deferred"]={
 lead:"A placeholder entry that explains which network tools cannot run in a web page and points to the DNS Lookup and offline IP tools.",
 steps:["Press Run to read the explanation. No input is needed.","Use DNS Lookup for real DNS records.","Use the offline IP tools for subnet, range and address conversions."],
 tips:["Browsers cannot open raw TCP connections, so an in-page port checker would be misleading."],
 traps:["It does not look anything up. It only lists what is deferred: hostname to IP, port checks and My IP."],
 cheat:[{t:"Where to go instead",c:["Need","Use"],r:[["DNS records","dns-lookup"],["CIDR splitting","subnet-split"],["IPv4 conversion","ip-convert"],["Range to CIDR","ip-range-cidr"],["IPv6 forms","ipv6-tool"]]}],
 faq:[["Why no port checker?","Web pages have no API for raw socket probes."]],
 related:["dns-lookup","subnet-split","ip-convert","ip-range-cidr"]
};

TOOL_DOCS["responsive-deferred"]={
 lead:"A placeholder entry explaining why an in-page responsive website tester is not offered, and what to use instead.",
 steps:["Press Run to read the explanation. No input is needed.","Open your browser developer tools.","Toggle the device toolbar and pick a device or width."],
 tips:["Chrome and Firefox open the device toolbar with Ctrl+Shift+M."],
 traps:["It does not test any site. Most sites block framing, and pages cannot screenshot cross-origin frames."],
 cheat:[{t:"Common breakpoints",c:["Device","Width in px"],r:[["Phone","375"],["Large phone","430"],["Tablet","768"],["Small laptop","1024"],["Desktop","1280 and up"]]}],
 faq:[["Is a real tool planned?","The entry says it is deferred on purpose, because a working version is not possible in a static page."]],
 related:["css-unit-convert","grid-8px","css-playground"]
};

TOOL_DOCS["qs-parse"]={
 lead:"Parse a URL or bare query string into a readable parameter list and a JSON object, with repeated keys as arrays and percent-encoding decoded.",
 steps:["Paste a URL or a query string into Input.","Press Run.","Read the key = value list and the JSON below it."],
 tips:["Repeated keys such as tag=etl&tag=nightly become a JSON array."],
 traps:["An error appears if no parameters are found.","The fragment after # is ignored.","Empty values show as (empty), and + is decoded as a space."],
 cheat:[{t:"Decoding",c:["Encoded","Decoded"],r:[["%20 or +","space"],["%26","&"],["%3D","="],["%2F","/"],["a=1&a=2","a: [\"1\",\"2\"]"]]}],
 faq:[["Is there a reverse tool?","Yes, Query String Builder."]],
 related:["qs-build","url-parse","url-clean"]
};

TOOL_DOCS["curl-builder"]={
 lead:"Build a ready-to-paste cURL command from a URL, headers and body, with a method and optional bearer or basic authentication.",
 steps:["On line 1 enter the full URL, then Header: value lines, a blank line, then the body.","Choose a Method and Auth type, and enter the token or user:pass.","Press Run and copy the command."],
 tips:["Keep tokens in environment variables once the command works."],
 traps:["Line 1 must start with http:// or https://.","A line without a colon before the blank line is treated as body text.","Credentials you type appear in the command, so avoid sharing it."],
 cheat:[{t:"Input layout",c:["Line","Content"],r:[["1","URL"],["2 to n","Header: value"],["blank line","Starts the body"],["after blank","Request body"]]},{t:"Auth options",c:["Option","Result"],r:[["None","No auth header"],["Bearer token","Authorization: Bearer ..."],["Basic","user:pass credentials"]]}],
 faq:[["Is this the reverse of cURL to fetch?","Yes, it builds cURL instead of converting it."]],
 related:["curl-to-code","curl-fetch","basic-auth","api-tester"]
};

TOOL_DOCS["http-headers-ref"]={
 lead:"A searchable pocket reference for common HTTP headers: what each does, which side sends it, and the gotcha to watch for.",
 steps:["Type a word such as cache or auth to filter, or leave Input empty for the full table.","Press Run.","Read the header, direction, purpose and gotcha."],
 tips:["Search by topic, for example cors or cookie, to find related headers together."],
 traps:["Header names are case-insensitive on the wire, but tools and docs often use a canonical form."],
 cheat:[{t:"Headers you meet daily",c:["Header","Use"],r:[["Accept","Media types the client can read"],["Authorization","Credentials such as Bearer or Basic"],["Cache-Control","Caching policy, for example max-age=60"],["Content-Type","Media type of the body"],["Set-Cookie","Response asks the client to store a cookie"],["Access-Control-Allow-Origin","CORS: which origins may read the response"],["Location","Redirect target"]]}],
 faq:[["Is no-cache the same as no-store?","No. no-cache means revalidate before reuse, no-store means do not store at all."]],
 related:["api-tester","mime-lookup","basic-auth","curl-builder"]
};

TOOL_DOCS["git-ref"]={
 lead:"A plain-language reference of the git commands developers reach for, searchable by what you want to do.",
 steps:["Type a word such as undo, stash or cherry, or leave Input empty for everything.","Press Run.","Copy the command and replace file names or SHAs."],
 tips:["Run git status often, and git diff --staged before each commit."],
 traps:["Some entries are destructive. git reset --hard and git restore discard changes you cannot get back.","Amending or rebasing commits you have already pushed rewrites shared history."],
 cheat:[{t:"Everyday commands",c:["Command","Does"],r:[["git status","Show changed, staged and untracked files"],["git switch -c feat/x","Create and move to a branch"],["git add -p","Stage changes hunk by hunk"],["git restore --staged file","Unstage but keep edits"],["git reset --soft HEAD~1","Undo last commit, keep it staged"],["git stash push -m 'wip'","Park uncommitted work"],["git log --oneline --graph --all","Show the commit map"]]}],
 faq:[["How is this different from Git Command Builder?","This is a longer searchable list, and the builder offers a small set of task-based answers."]],
 related:["git-builder","git-branch-gen","commit-builder","gh-parse"]
};

TOOL_DOCS["git-branch-gen"]={
 lead:"Turn a plain-English description and optional ticket ID into clean branch names: slugified, lower-case and length-capped.",
 steps:["Describe the change in Input.","Choose a Type and optionally enter a Ticket id.","Press Run, pick a name and use the git switch -c command shown."],
 tips:["The first option includes the ticket ID, which many teams require."],
 traps:["Slugs are capped at 48 characters, so long descriptions are shortened.","Punctuation and non-ASCII letters are replaced by hyphens, so accented words may be cut."],
 cheat:[{t:"Types",c:["Type","Use for"],r:[["feature","New functionality"],["fix","Bug fix"],["hotfix","Urgent production fix"],["chore","Maintenance"],["docs","Documentation"],["refactor","Restructure without behavior change"],["spike","Time-boxed experiment"]]}],
 faq:[["Does it create the branch?","No, it prints the git command for you to run."]],
 related:["commit-builder","git-builder","git-ref"]
};

TOOL_DOCS["regex-split"]={
 lead:"Split text wherever a regular expression matches and list every part with its index and the separators found.",
 steps:["Paste the text into Input.","Enter a Split pattern and Flags.","Press Run."],
 tips:["Use a group-free pattern, since captured groups are included in the split output by JavaScript."],
 traps:["Only the flags g, i, m, s, u and y are kept.","A pattern that can match an empty string splits between every character.","An empty part appears when two separators sit side by side."],
 cheat:[{t:"Handy split patterns",c:["Pattern","Splits on"],r:[["[^a-z0-9]+","Anything that is not a letter or digit"],["\\s+","Whitespace runs"],["\\s*,\\s*","Commas with optional spaces"],["\\r?\\n","Line breaks"],["[;|]","Semicolon or pipe"]]}],
 faq:[["Is it the same as String.split?","Yes, it uses the JavaScript split method with your regular expression."]],
 related:["regex","regex-extract","regex-escape","regex-library"]
};

TOOL_DOCS["jwt-sign"]={
 lead:"Create and sign a JWT with HS256, HS384 or HS512 from a JSON payload and a shared secret, using Web Crypto in the browser.",
 steps:["Paste the JSON payload into Input.","Enter the HMAC secret and choose an Algorithm.","Press Run and copy the token."],
 tips:["Set exp as a Unix timestamp in seconds so tokens expire."],
 traps:["Use a throwaway secret for experiments, and keep real secrets out of any browser tool unless you trust the page.","The payload must be valid JSON.","Only HMAC algorithms are supported, not RS256 or ES256."],
 cheat:[{t:"Algorithms",c:["Algorithm","Hash"],r:[["HS256","SHA-256"],["HS384","SHA-384"],["HS512","SHA-512"]]},{t:"Registered claims",c:["Claim","Meaning"],r:[["iss","Issuer"],["sub","Subject"],["aud","Audience"],["exp","Expiry (Unix seconds)"],["nbf","Not valid before"],["iat","Issued at"]]}],
 faq:[["How do I check the token?","Use JWT Verify with the same secret."]],
 related:["jwt-verify","jwt","secret-key-gen","basic-auth"]
};

TOOL_DOCS["secret-key-gen"]={
 lead:"Generate API keys, tokens and shared secrets from the browser's cryptographic random source in hex, Base64, URL-safe Base64 or alphanumeric form.",
 steps:["Choose a Format.","Choose the Bytes of entropy (16, 32, 48 or 64) and How many.","Press Run and copy a key."],
 tips:["32 bytes (256 bits) is a good default for signing secrets."],
 traps:["Keys are shown on screen and not stored, so save the one you use to a secrets manager right away.","Alphanumeric output is drawn from the random bytes you choose, so its length differs from the byte count."],
 cheat:[{t:"Entropy",c:["Bytes","Bits"],r:[["16","128"],["32","256"],["48","384"],["64","512"]]},{t:"Formats",c:["Format","Characters"],r:[["Hex","0-9 a-f"],["Base64","A-Z a-z 0-9 + / ="],["Base64 URL-safe","A-Z a-z 0-9 - _"],["Alphanumeric","A-Z a-z 0-9"]]}],
 faq:[["Is it truly random?","It uses crypto.getRandomValues, which is the browser's secure random source."]],
 related:["nanoid","jwt-sign","uuid7","base58"]
};

TOOL_DOCS["ascii-table"]={
 lead:"The full 0 to 127 ASCII chart with decimal, hex, octal and control-character names.",
 steps:["Press Run. No input is needed.","Read down the four columns of 32.","Copy the value you need."],
 tips:["Remember that 0x0A is LF and 0x0D is CR, which differ across Unix and Windows line endings."],
 traps:["It covers only 7-bit ASCII. For accented letters, symbols and emoji use the Unicode tools."],
 cheat:[{t:"Landmarks",c:["Char","Dec","Hex"],r:[["NUL","0","0x00"],["HT (tab)","9","0x09"],["LF (newline)","10","0x0A"],["CR","13","0x0D"],["ESC","27","0x1B"],["space","32","0x20"],["0","48","0x30"],["A","65","0x41"],["a","97","0x61"],["DEL","127","0x7F"]]}],
 faq:[["Why is a lower-case letter 32 more than the upper-case one?","The two cases differ only in bit 5, which is worth 32."]],
 related:["ascii-codes","html-symbols","unicode-inspector","text-binary"]
};

TOOL_DOCS["kb-shortcuts"]={
 lead:"Keyboard shortcuts for VS Code, the browser and the terminal, searchable by action.",
 steps:["Type a word such as palette, tab or kill, or leave Input empty for the whole sheet.","Press Run.","Find the key combination and the app it belongs to."],
 tips:["Learn one shortcut a week, starting with the VS Code command palette."],
 traps:["Shortcuts shown use Ctrl. On macOS use Cmd in most places.","Terminal shortcuts depend on your shell and terminal app."],
 cheat:[{t:"VS Code",c:["Keys","Action"],r:[["Ctrl+Shift+P","Command palette"],["Ctrl+P","Quick open a file"],["Ctrl+D","Select next occurrence"],["Ctrl+Shift+L","Select all occurrences"],["Ctrl+/","Toggle comment"],["Ctrl+Shift+F","Search across files"],["F12","Go to definition"]]}],
 faq:[["Can I change them?","Yes, in each app's keyboard shortcut settings."]],
 related:["cheat-sheets","keyboard-inspector","git-ref"]
};

TOOL_DOCS["grid-8px"]={
 lead:"Snap pixel sizes onto the 8-point spacing grid and see the nearest steps and the rem equivalent for each value.",
 steps:["Enter one or more pixel values separated by commas or spaces, for example 13, 27, 42.","Press Run.","Read the snapped, floor and ceil values with their rem equivalents."],
 tips:["Pick the floor or ceil value if the snapped one is not what the design needs."],
 traps:["rem values assume a 16px base.","Ties between two steps snap down."],
 cheat:[{t:"Common 8pt scale",c:["px","rem"],r:[["4","0.25"],["8","0.5"],["16","1"],["24","1.5"],["32","2"],["48","3"],["64","4"],["96","6"]]}],
 faq:[["Why use an 8px grid?","Most screen sizes divide evenly by 8, so spacing stays consistent."]],
 related:["css-unit-convert","css-playground","responsive-deferred"]
};

TOOL_DOCS["mock-json"]={
 lead:"Generate fake records as a JSON array of people, products, orders or events, with coherent fields, for fixtures and demos.",
 steps:["Choose the Records type.","Set Rows (1 to 500).","Press Run and copy the JSON."],
 tips:["Output is random on each run, so save one set if tests need stable data."],
 traps:["Data is fictional. Names and values are drawn from small built-in lists, so repeats are common in large sets.","Rows are clamped to 1 through 500."],
 cheat:[{t:"Record types",c:["Type","Use for"],r:[["people","Contacts and users"],["products","Catalog items"],["orders","Orders where the total matches quantity times price"],["events","Activity or log events"]]}],
 faq:[["Can I define my own fields?","No, the shapes are fixed."]],
 related:["json-format","regex-random","json-types","json-log-filter"]
};

TOOL_DOCS["semver-parse"]={
 lead:"Parse a semantic version into parts, compare two versions, or test a version against a range such as ^1.2.0, ~1.2.0 or 1.2.x.",
 steps:["Enter a version, such as 1.4.0.","Add a second version to compare, or a range to test, separated by a space.","Press Run."],
 tips:["Pre-release ordering follows the spec: alpha is lower than alpha.1, lower than beta, lower than rc.1, lower than the release."],
 traps:["Versions must be full MAJOR.MINOR.PATCH, with an optional leading v.","Build metadata after + is shown but ignored when comparing."],
 cheat:[{t:"Range operators",c:["Range","Allows"],r:[["^1.2.0","1.2.0 up to below 2.0.0"],["~1.2.0","1.2.0 up to below 1.3.0"],[">=1.2.0","1.2.0 or higher"],["1.2.x","Any 1.2 patch"]]}],
 faq:[["Is 1.0.0-beta lower than 1.0.0?","Yes, a pre-release is lower than its release."]],
 related:["semver","changelog-gen","commit-builder"]
};

TOOL_DOCS["unicode-inspector"]={
 lead:"Inspect each character in a string: code point, UTF-8 bytes, UTF-16 units, escape forms and Unicode block, to expose invisible or look-alike characters.",
 steps:["Paste the text into Input.","Press Run.","Read one line per character."],
 tips:["Use it to find zero-width spaces and smart quotes that break parsers."],
 traps:["Only the first 60 characters are listed.","The block name covers a built-in list of common blocks and shows Other for the rest."],
 cheat:[{t:"Characters that cause trouble",c:["Code point","Name"],r:[["U+200B","Zero-width space"],["U+00A0","Non-breaking space"],["U+FEFF","Byte order mark"],["U+2018 U+2019","Curly single quotes"],["U+201C U+201D","Curly double quotes"],["U+2013 U+2014","En dash, em dash"]]}],
 faq:[["Why does an emoji have two UTF-16 units?","Code points above U+FFFF are stored as a surrogate pair."]],
 related:["unicode-escape","utf8-converter","ascii-codes","html-symbols"]
};

TOOL_DOCS["unicode-escape"]={
 lead:"Convert text to and from \\uXXXX escapes, U+XXXX code point lists and HTML numeric entities.",
 steps:["Choose a Mode.","Paste text or escapes into Input.","Press Run."],
 tips:["Emoji become surrogate pairs in \\u form, such as \\uD83D\\uDE00."],
 traps:["To-escape mode leaves printable ASCII as is and escapes everything else.","Decoding handles \\u{...}, \\uXXXX and \\xXX forms, and also numeric entities such as &#x20B9;."],
 cheat:[{t:"Forms of the rupee sign",c:["Form","Value"],r:[["Code point","U+20B9"],["JavaScript","\\u20B9"],["HTML hex","&#x20B9;"],["HTML decimal","&#8377;"]]}],
 faq:[["What is the difference from the Unicode Inspector?","The inspector explains each character, and this tool converts the whole string."]],
 related:["unicode-inspector","utf8-converter","html-entities","string-escape-multi"]
};

TOOL_DOCS["graphql-builder"]={
 lead:"Build a GraphQL operation from an indented field list, with two spaces per nesting level and arguments kept as written.",
 steps:["Write one field per line in Input, indenting children by two spaces.","Choose the Operation and an optional Operation name.","Press Run."],
 tips:["Write arguments on the field line, such as orders(first: 5)."],
 traps:["Indentation must be in multiples of two spaces, otherwise nesting is misread.","It does not check fields against a schema."],
 cheat:[{t:"Input and output",c:["Input","Output"],r:[["viewer + indented children","viewer { ... }"],["orders(first: 5)","Arguments kept as written"],["Operation: mutation","mutation Name { ... }"]]}],
 faq:[["Can it format an existing query?","Use the GraphQL Formatter for that."]],
 related:["graphql-format","openapi-viewer","api-tester"]
};

TOOL_DOCS["openapi-viewer"]={
 lead:"Paste an OpenAPI 3.x or Swagger 2.0 spec in JSON or YAML and get a readable view of the title, version, servers and every endpoint with its parameters and response codes.",
 steps:["Paste the spec into Input.","Press Run.","Read the endpoint list and check parameters and responses."],
 tips:["Use it to review an API before writing a client."],
 traps:["The spec is only read. It is not validated against the OpenAPI schema.","The YAML parser is built in and may not handle every YAML feature, so convert to JSON if it fails."],
 cheat:[{t:"Fields shown",c:["Spec field","Appears as"],r:[["info.title and version","Header"],["servers[].url","Server list"],["paths","Endpoints by method"],["parameters","Name, location, required"],["responses","Status codes"]]},{t:"Parameter locations",c:["in","Meaning"],r:[["path","Part of the URL path"],["query","After ? in the URL"],["header","Request header"],["cookie","Cookie value"]]}],
 faq:[["Does it call the API?","No, it only reads the spec text."]],
 related:["api-tester","graphql-builder","json-format","http-headers-ref"]
};

TOOL_DOCS["ssh-keygen"]={
 lead:"Generate an SSH key pair in your browser with Web Crypto: RSA 2048, RSA 4096 or Ed25519, with the OpenSSH public key line and a PKCS#8 PEM private key.",
 steps:["Choose a Key type.","Enter a Comment, usually your email.","Press Run, then save the private key somewhere safe and add the public line to authorized_keys."],
 tips:["Ed25519 keys are short and widely supported by modern servers."],
 traps:["The pair is shown once and is not stored, so copy it before leaving.","The private key is PKCS#8 PEM with no passphrase. Protect the file, and OpenSSH may need it converted if your tools expect the older format.","Ed25519 needs a browser with Web Crypto Ed25519 support."],
 cheat:[{t:"Key types",c:["Type","Notes"],r:[["RSA 2048","Common minimum, large public key"],["RSA 4096","Stronger, slower to generate"],["Ed25519","Compact and modern"]]},{t:"After generating",c:["Step","Command"],r:[["Restrict the private key","chmod 600 ~/.ssh/id_key"],["Install the public key","append the line to ~/.ssh/authorized_keys"],["Connect","ssh -i ~/.ssh/id_key user@host"]]}],
 faq:[["Does the key leave my device?","The description says the pair is created in this tab and not stored."]],
 related:["secret-key-gen","jwt-sign","gitignore-gen"]
};

TOOL_DOCS["html-to-pdf"]={
 lead:"Turn an HTML snippet into a text-faithful PDF where headings, paragraphs, lists and links become readable text pages.",
 steps:["Paste HTML into Input.","Press Run.","Download the PDF from the Download bar."],
 tips:["The page title is taken from a title tag when present."],
 traps:["Layout and styling are not kept. For pixel-accurate output use your browser's print to PDF.","Script, style and comment content is dropped."],
 cheat:[{t:"Conversion",c:["HTML","In the PDF"],r:[["h1 to h6","Text between = marks"],["p, div, section","Separate blocks"],["li","Bullet line"],["a href","Text followed by the URL in brackets"],["br","Line break"]]}],
 faq:[["Does it keep images or CSS?","No, it outputs text only."]],
 related:["html-playground","html-format","text-to-html","code-to-image"]
};

TOOL_DOCS["keyboard-inspector"]={
 lead:"Press any key and see what the browser reports: key, code, legacy keyCode, modifiers, location and repeat state.",
 steps:["Click the stage area so it has focus.","Press a key.","Read the values and the history of the last 8 keys."],
 tips:["Use code for physical key position and key for the character produced."],
 traps:["The stage only captures keys while it has focus.","Some browser or OS shortcuts are intercepted before the page sees them.","keyCode is legacy and should not be used in new code."],
 cheat:[{t:"Event fields",c:["Field","Meaning"],r:[["key","Value produced, such as a or Enter"],["code","Physical key, such as KeyA or Enter"],["keyCode","Legacy numeric code"],["location","Standard, left, right or numpad"],["repeat","True while the key is held down"]]}],
 faq:[["Why differ key and code?","On other keyboard layouts the same physical key gives a different character."]],
 related:["kb-shortcuts","js-playground","ascii-table"]
};

TOOL_DOCS["css-playground"]={
 lead:"A CSS sandbox where you edit a stylesheet and watch sample elements restyle live, with selectors scoped to the preview.",
 steps:["Edit the CSS in the text area.","Watch the preview card, button and note update.","Copy the CSS you like."],
 tips:["Try hover states and spacing changes to see their effect quickly."],
 traps:["Rules apply only to the sample elements shown, so use the demo class names (.demo-card, .demo-btn, .demo-note).","Your CSS cannot affect the rest of the page."],
 cheat:[{t:"Sample classes",c:["Selector","Element"],r:[[".demo-card","The card container"],[".demo-card h4","Card heading"],[".demo-btn","The button"],[".demo-btn:hover","Button hover state"],[".demo-note","Note text"]]}],
 faq:[["Can I change the HTML?","No. Use the HTML Playground for your own markup."]],
 related:["html-playground","css-unit-convert","css-format","css-validate"]
};

TOOL_DOCS["js-playground"]={
 lead:"Run JavaScript in a sandboxed frame with its console output captured beside the code.",
 steps:["Write or edit code in the JavaScript box.","Press Run.","Read console.log output, tables and errors in the Console frame."],
 tips:["The frame is rebuilt each time you press Run, so state never carries over."],
 traps:["The code runs in a sandbox and cannot touch the page around it.","Code is not saved, so copy it before leaving.","Network and DOM access follow normal sandbox limits."],
 cheat:[{t:"Console methods",c:["Method","Use"],r:[["console.log(x)","Print values"],["console.table(obj)","Print as a table"],["console.error(x)","Print an error"],["console.time(label) and timeEnd(label)","Time a block"]]}],
 faq:[["Is there a Python version?","Yes, Python Playground."]],
 related:["js-playground-packages","html-playground","python-playground","js-validate"]
};

TOOL_DOCS["code-to-image"]={
 lead:"Turn a code snippet into a clean PNG for slides, docs and posts, rendered on a local canvas with basic syntax colouring.",
 steps:["Paste your code.","Choose a Theme, Font size and whether to show line numbers.","Press Render image, then download from the bar."],
 tips:["Keep snippets short so text stays readable at slide size."],
 traps:["Syntax colouring is basic and not language specific.","Very long lines may be clipped by the image width."],
 cheat:[{t:"Options",c:["Option","Choices"],r:[["Theme","Dark or Cream"],["Font size","15, 17 or 20"],["Line numbers","On or off"]]}],
 faq:[["Is the code uploaded?","The description says it is rendered on a local canvas."]],
 related:["code-highlight","og-image-gen","placeholder-image"]
};

TOOL_DOCS["og-image-gen"]={
 lead:"Make a 1200 by 630 social share image with title, subtitle and site name on a branded card, exported as a PNG.",
 steps:["Enter the Title, Subtitle and Site line.","Choose a Theme: Cream, Dark, Teal or Pink.","Press Render and download the PNG."],
 tips:["Keep the title short so it stays legible in feeds."],
 traps:["Long text may wrap or be cut, so preview the canvas before downloading.","Reference the image from your page with an og:image meta tag after uploading it."],
 cheat:[{t:"Sizes",c:["Platform use","Size"],r:[["Open Graph, general","1200 x 630"],["Aspect ratio","1.91:1"]]},{t:"Meta tags",c:["Tag","Purpose"],r:[["og:image","Image URL"],["og:title","Title"],["twitter:card","summary_large_image"]]}],
 faq:[["Is the PNG full size?","Yes, the canvas is 1200 by 630."]],
 related:["placeholder-image","code-to-image","robots-gen","sitemap-gen"]
};

TOOL_DOCS["placeholder-image"]={
 lead:"Generate a placeholder PNG at any size with your own colours and label for wireframes and layout tests.",
 steps:["Set Width and Height (16 to 4000 px).","Pick Background and Text colours and an optional Label.","Press Render PNG and download it."],
 tips:["Leaving the label blank prints the dimensions on the image."],
 traps:["Very large sizes use more memory and may be slow.","It generates a file, not a hosted URL."],
 cheat:[{t:"Common sizes",c:["Use","Size"],r:[["Social card","1200 x 630"],["16:9 hero","1280 x 720"],["Square avatar","400 x 400"],["Thumbnail","320 x 180"]]}],
 faq:[["Can I use it without hotlinking?","Yes, you download the PNG and host it yourself."]],
 related:["og-image-gen","app-icon-gen","sprite-sheet"]
};

TOOL_DOCS["websocket-tester"]={
 lead:"Connect to a WebSocket server from the browser, send messages and read replies live in a log.",
 steps:["Enter a wss:// Server URL and press Connect.","Type a Message and press Send message.","Read replies in the log, and press Disconnect when done."],
 tips:["Use a message your server understands, such as a JSON ping."],
 traps:["The browser cannot set custom headers on the handshake, so servers that need an Authorization header will refuse.","The server must allow this page's origin and be reachable over wss://.","Messages are sent as text."],
 cheat:[{t:"Close codes",c:["Code","Meaning"],r:[["1000","Normal closure"],["1001","Going away"],["1006","Abnormal, no close frame"],["1008","Policy violation"],["1011","Server error"]]}],
 faq:[["Why wss:// and not ws://?","A page served over HTTPS cannot open an insecure ws:// connection."]],
 related:["api-tester","http-headers-ref","js-playground"]
};

TOOL_DOCS["file-hash"]={
 lead:"Drop a file and get its MD5, SHA-1, SHA-256, SHA-384, SHA-512 and CRC-32 checksums, read and hashed on your device only.",
 steps:["Choose or drop a file.","Wait for hashing to finish.","Compare the checksum with the one the publisher lists."],
 tips:["Prefer SHA-256 or stronger when verifying downloads."],
 traps:["MD5 and SHA-1 are broken for security, so use them only for quick comparison.","A matching hash proves the file is identical, not that the publisher is trustworthy."],
 cheat:[{t:"Algorithms",c:["Algorithm","Hex length"],r:[["CRC-32","8"],["MD5","32"],["SHA-1","40"],["SHA-256","64"],["SHA-384","96"],["SHA-512","128"]]},{t:"Verify from a shell",c:["System","Command"],r:[["Linux","sha256sum file"],["macOS","shasum -a 256 file"],["Windows PowerShell","Get-FileHash file"]]}],
 faq:[["Is the file uploaded?","No, the description says it is hashed on this device only."]],
 related:["crc32","sha3-hash","legacy-hash"]
};

TOOL_DOCS["sprite-sheet"]={
 lead:"Combine several images into one sprite sheet PNG on a grid, and get the CSS background-position rules for each sprite.",
 steps:["Choose several images.","Set Columns (0 for automatic) and Padding in pixels.","Run, then download the PNG and copy the CSS."],
 tips:["Similar sized images pack best."],
 traps:["Each image is centred in a cell sized to the largest image, so mixed sizes waste space.","With HTTP/2 and HTTP/3, sprites matter less than they once did, and SVG icons are often better."],
 cheat:[{t:"CSS pattern",c:["Property","Purpose"],r:[["background-image","The sprite sheet"],["background-position","Negative x and y offset to the sprite"],["width and height","Size of one cell"]]}],
 faq:[["What does Columns 0 do?","It picks a roughly square grid automatically."]],
 related:["app-icon-gen","placeholder-image","code-to-image"]
};

TOOL_DOCS["app-icon-gen"]={
 lead:"From one square image, generate the app icon set as a ZIP: iOS sizes from 180 down to 40, Android sizes from 512 down to 48 and a simple manifest.",
 steps:["Choose a square source image.","Run the tool.","Download the ZIP."],
 tips:["Start from a large square image, ideally 1024 by 1024."],
 traps:["A non-square image will be distorted or cropped, so crop it first.","Check store requirements, as they change over time."],
 cheat:[{t:"Range generated",c:["Platform","Sizes"],r:[["iOS","180 down to 40 px"],["Android","512 down to 48 px"],["Manifest","Included"]]}],
 faq:[["Is anything uploaded?","The description says it is generated locally with no upload."]],
 related:["sprite-sheet","placeholder-image","og-image-gen"]
};

TOOL_DOCS["http-codegen"]={
 lead:"Write one HTTP request and get the same call as fetch(), Axios, HTTPie and cURL code.",
 steps:["On line 1 write METHOD URL, for example POST https://api.example.com/v1/users.","Add Header: value lines, a blank line, then the body.","Press Run and copy the version you need."],
 tips:["Write the request once, then copy the format that fits your project."],
 traps:["The first line must be a method and an http or https URL.","A header line without a colon raises an error."],
 cheat:[{t:"Input layout",c:["Line","Content"],r:[["1","METHOD URL"],["2 to n","Header: value"],["blank line","Starts the body"],["after blank","Request body"]]},{t:"Outputs",c:["Format","Notes"],r:[["fetch","Native JavaScript"],["Axios","Library call"],["HTTPie","http command"],["cURL","Shell command"]]}],
 faq:[["How is this different from cURL to Code?","It starts from a plain request text instead of a cURL command."]],
 related:["curl-builder","curl-to-code","curl-fetch","api-tester"]
};

TOOL_DOCS["python-format"]={
 lead:"Format and lint Python with the real Ruff engine (WebAssembly): it re-wraps long lines, normalises quotes and spacing, and can add a lint report.",
 steps:["Paste Python into Input.","Choose Mode (Format only, or Format plus lint report) and the Line length.","Press Run. The first run downloads the engine."],
 tips:["Match the line length to your project's Ruff or Black configuration."],
 traps:["The first Run downloads about 10 MB from a CDN, so it needs a connection that one time.","Code with syntax errors cannot be formatted and reports an error."],
 cheat:[{t:"Modes",c:["Mode","Does"],r:[["Format only","Reformats the code"],["Format + lint report","Also lists Ruff lint findings"]]},{t:"Common line lengths",c:["Length","Used by"],r:[["79","PEP 8 default"],["88","Black and Ruff default"],["100","Many team configs"]]}],
 faq:[["Is my code uploaded?","The description says that after the engine downloads it runs entirely in this tab."]],
 related:["python-format-basic","python-playground","go-format","rust-format"]
};

TOOL_DOCS["go-format"]={
 lead:"Format Go with the real gofmt compiled to WebAssembly, giving the same output as gofmt on your machine.",
 steps:["Paste Go code into Input.","Press Run. The first run downloads the engine.","Copy the formatted code, or fix the line and column from a parse error."],
 tips:["gofmt has no style options, so there is one canonical result."],
 traps:["The first Run downloads about 270 KB from a CDN.","Code must parse. Syntax errors are returned with line and column instead of output.","Output uses tabs for indentation, as gofmt does."],
 cheat:[{t:"What gofmt does",c:["Rule","Example"],r:[["Indent","Tabs"],["Spacing","a+b becomes a + b"],["Imports","Sorted within blocks"],["Braces","Opening brace on the same line"]]}],
 faq:[["Can I change the style?","No, gofmt deliberately offers none."]],
 related:["rust-format","python-format","code-format-multi"]
};

TOOL_DOCS["bash-format"]={
 lead:"Format shell scripts with the real shfmt compiled to WebAssembly, with options that mirror shfmt's flags.",
 steps:["Paste a script into Input.","Choose Indent and the other shfmt options.","Press Run. The first run downloads the engine."],
 tips:["Run it before committing scripts so style stays consistent."],
 traps:["The first Run downloads about 400 KB from a CDN.","Real shell syntax errors are reported with positions instead of output.","It formats shell syntax only and does not check commands."],
 cheat:[{t:"Options",c:["Option","shfmt flag"],r:[["Tabs","default"],["2 or 4 spaces","-i 2 or -i 4"],["Binary ops start the line","-bn"],["Indent case bodies","-ci"]]}],
 faq:[["Does it work for zsh?","shfmt targets Bash, POSIX and similar dialects, so zsh-only syntax may not parse."]],
 related:["python-format","go-format","gitignore-gen","git-ref"]
};

TOOL_DOCS["php-format"]={
 lead:"Format PHP with Prettier and its official PHP plugin, with a choice of print width and brace style.",
 steps:["Paste PHP into Input.","Choose Print width and Brace style.","Press Run. The first run downloads Prettier and the plugin."],
 tips:["Choose PSR-2 braces if your project follows PSR coding standards."],
 traps:["The first Run downloads about 630 KB from a CDN.","Parse errors show the line, column and the offending line instead of output.","Code should start with <?php."],
 cheat:[{t:"Brace styles",c:["Style","Braces"],r:[["PSR-2","Own line for classes and functions"],["1TBS","Same line as the statement"]]},{t:"Print width",c:["Width","Use"],r:[["80","Default"],["100","Wider screens"],["120","Long lines"]]}],
 faq:[["Is this PHP-CS-Fixer?","No, it is Prettier with the PHP plugin."]],
 related:["code-format-multi","java-format","csharp-format"]
};

TOOL_DOCS["java-format"]={
 lead:"Format Java with clang-format compiled to WebAssembly, using the Google, LLVM, Chromium, Mozilla or WebKit style presets.",
 steps:["Paste Java into Input.","Choose a Base style and Indent width.","Press Run. The first run downloads the engine."],
 tips:["Use Google style as the closest match to common Java conventions."],
 traps:["It is clang-format, not google-java-format. If your project pins google-java-format output, treat this as an approximation.","The first Run downloads about 2.6 MB from a CDN."],
 cheat:[{t:"Base styles",c:["Style","Origin"],r:[["Google","Google C++ and Java style"],["LLVM","LLVM project"],["Chromium","Chromium project"],["Mozilla","Mozilla project"],["WebKit","WebKit project"]]}],
 faq:[["Does the engine download again for C# and C++?","The description says the same engine is shared by the Java, C# and C or C++ tools."]],
 related:["csharp-format","cpp-format","kotlin-format","code-format-multi"]
};

TOOL_DOCS["csharp-format"]={
 lead:"Format C# with clang-format compiled to WebAssembly, with the Microsoft (Allman braces) preset or LLVM or Google bases.",
 steps:["Paste C# into Input.","Choose a Base style and Indent width.","Press Run. The first run downloads the engine."],
 tips:["Microsoft style gives the Visual Studio look with braces on their own line."],
 traps:["It is clang-format, not CSharpier, so a project pinned to CSharpier output should treat this as an approximation.","The first Run downloads about 2.6 MB, shared with the Java tool."],
 cheat:[{t:"Base styles",c:["Style","Look"],r:[["Microsoft","Allman braces"],["LLVM","LLVM defaults"],["Google","Google defaults"]]}],
 faq:[["Does it fix naming or usings?","No, it only changes layout."]],
 related:["java-format","cpp-format","code-format-multi"]
};

TOOL_DOCS["cpp-format"]={
 lead:"Format C and C++ with clang-format compiled to WebAssembly, with style presets, indent width and a settable column limit.",
 steps:["Paste C or C++ into Input.","Choose Base style, Indent width and column limit.","Press Run. The first run downloads the engine."],
 tips:["LLVM is the default style, and Google is common in open source projects."],
 traps:["The first Run downloads about 2.6 MB from a CDN, shared with the Java and C# tools.","It formats layout only and does not compile or check the code."],
 cheat:[{t:"Base styles",c:["Style","Origin"],r:[["LLVM","LLVM project"],["Google","Google"],["Chromium","Chromium"],["Mozilla","Mozilla"],["WebKit","WebKit"]]}],
 faq:[["Can I turn off line wrapping?","The description says the column limit can be set or switched off."]],
 related:["java-format","csharp-format","rust-format","code-format-multi"]
};

TOOL_DOCS["rust-format"]={
 lead:"Format Rust with the real rustfmt compiled to WebAssembly, with max width and edition options like a rustfmt.toml.",
 steps:["Paste Rust into Input.","Choose Max width and Edition.","Press Run. The first run downloads the engine."],
 tips:["The default max width is 100, matching rustfmt."],
 traps:["The first Run downloads about 1.4 MB, expanding to about 6.5 MB in the tab.","Code that does not parse returns an error instead of output."],
 cheat:[{t:"Options",c:["Option","Values"],r:[["Max width","80, 100 (default), 120"],["Edition","Selectable Rust edition"]]}],
 faq:[["Is the result the same as cargo fmt?","The description says it is rustfmt itself, so yes for the same settings."]],
 related:["go-format","json-rust","python-format","kotlin-format"]
};

TOOL_DOCS["kotlin-format"]={
 lead:"Format Kotlin with ktfmt in its Meta, Google and Kotlinlang styles, with optional max width.",
 steps:["Paste Kotlin into Input.","Choose a Style and optionally a Max width.","Press Run."],
 tips:["Leave Max width blank to use the style's own default."],
 traps:["Unlike most engines here, the ktfmt engine ships with the page and loads on the first Run, about 880 KB.","Code with syntax errors is rejected."],
 cheat:[{t:"Styles",c:["Style","Notes"],r:[["Meta","ktfmt default, 100 columns"],["Google","Android Kotlin style"],["Kotlinlang","kotlinlang.org style"]]}],
 faq:[["Does it remove unused imports?","The description lists unused-import removal as a ktfmt option."]],
 related:["java-format","swift-format","rust-format"]
};

TOOL_DOCS["swift-format"]={
 lead:"Format Swift with Apple's swift-format compiled to WebAssembly, with line length, indentation and case indent options.",
 steps:["Paste Swift into Input.","Choose Line length and the other options.","Press Run. The first run downloads the engine."],
 tips:["Use a desktop browser for this tool."],
 traps:["The engine is about a 13 MB download and uses about 52 MB of memory, so it can be slow or fail on phones.","Invalid Swift returns an error instead of output."],
 cheat:[{t:"Line length",c:["Value","Note"],r:[["80","Narrow"],["100","swift-format default"],["120","Wide"]]}],
 faq:[["Why is it so large?","The engine includes the full Swift toolchain runtime."]],
 related:["kotlin-format","java-format","rust-format"]
};

TOOL_DOCS["access-log-parser"]={
 lead:"Turn raw Apache or Nginx access log lines into a summary of status classes, top paths and IPs, methods, bytes and busiest minutes, or export every line as JSON or CSV.",
 steps:["Paste log lines into Input.","Choose Output: Summary report, JSON records or CSV records.","Press Run."],
 tips:["The summary also reports lines that did not parse, which often reveals a different log format."],
 traps:["It recognises the common and combined formats only, so custom log formats will not parse.","An error appears if no line matches. A dash for bytes counts as 0."],
 cheat:[{t:"Fields parsed",c:["Field","From"],r:[["ip","First column"],["user","Third column, - becomes null"],["time","Inside [ ]"],["method, path, protocol","The quoted request"],["status, bytes","After the request"],["referer, agent","Last two quoted fields (combined format)"]]},{t:"Status classes",c:["Range","Meaning"],r:[["2xx","Success"],["3xx","Redirect"],["4xx","Client error"],["5xx","Server error"]]}],
 faq:[["Is a log line uploaded?","No, parsing runs in the browser."]],
 related:["json-log-filter","ua-parser","http-headers-ref"]
};

TOOL_DOCS["json-log-filter"]={
 lead:"Filter a JSON lines log by level, field value and free text, and see the matching lines with counts per level.",
 steps:["Paste JSON lines into Input, one object per line.","Set the Level field name, a Level to match, optional Line contains text and a Field = value filter.","Press Run."],
 tips:["Compare the counts to see whether your filter is the main story or a footnote."],
 traps:["Lines that are not valid JSON are counted but not matched.","Level matching ignores case and expects an exact value, and the field filter must be written as name=value.","Leave Level blank to match any level."],
 cheat:[{t:"Filters",c:["Filter","Example"],r:[["Level field name","level"],["Level equals","ERROR"],["Line contains","timeout"],["Field = value","service=etl"]]}],
 faq:[["What is JSONL?","One complete JSON object per line, also called JSON Lines or NDJSON."]],
 related:["access-log-parser","json-format","jsonpath","mock-json"]
};

TOOL_DOCS["python-playground"]={
 lead:"Run real CPython (Pyodide on WebAssembly) in your tab with a captured console, an AST view and optional installs of pure-Python packages.",
 steps:["Write Python in the code box.","Optionally enter a pure-Python package to install first.","Press Run, or Show AST to see the syntax tree."],
 tips:["Everything runs locally after the first load."],
 traps:["The first Run downloads about 15 MB from a CDN.","Packages with compiled extensions cannot be installed.","There is no type checker such as mypy."],
 cheat:[{t:"Buttons",c:["Button","Does"],r:[["Run","Executes the code and shows output"],["Show AST","Prints ast.dump of your code"],["Clear console","Empties the output"]]}],
 faq:[["Is the standard library available?","Yes, Pyodide includes it."]],
 related:["python-format","python-format-basic","js-playground"]
};

TOOL_DOCS["js-playground-packages"]={
 lead:"A JavaScript playground that loads real npm packages through import statements, served from esm.sh inside a sandboxed frame.",
 steps:["Write ES module code with imports such as import _ from \"lodash\".","Press Run.","Read console output and errors in the Console frame."],
 tips:["Pin versions in the import, such as lodash@4.17.21, when you need repeatable results."],
 traps:["Packages load from esm.sh on every Run, which is a network call to a public CDN.","TypeScript syntax is not supported, only JavaScript modules.","The frame is sandboxed and cannot reach this page."],
 cheat:[{t:"Import forms",c:["Code","Loads"],r:[["import _ from \"lodash\"","Default export"],["import { z } from \"zod\"","Named export"],["import dayjs from \"dayjs@1.11.10\"","Pinned version"]]}],
 faq:[["How is it different from the basic JavaScript Playground?","It resolves bare package imports, and the basic one runs plain code."]],
 related:["js-playground","python-playground","html-playground"]
};
