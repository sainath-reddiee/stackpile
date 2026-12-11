"use strict";
/* Curated tool docs: Data & Formats, Text. Same shape as docs/developer.js. */
var TOOL_DOCS=window.TOOL_DOCS||{};

/* ---------- Data & Formats ---------- */
TOOL_DOCS["json-format"]={
 lead:"Validate JSON, pretty-print it, minify it or sort its keys, with the exact parse error when it is invalid.",
 steps:["Paste JSON into Input.","Tick Minify for one compact line, or Sort keys for a stable, diff-friendly order.","Press Run and copy the result."],
 tips:["Sort keys before committing JSON so diffs show real changes only.","Minify only for transport. Keep the pretty version in source control."],
 traps:["JSON allows double quotes only. Single quotes, unquoted keys, comments and trailing commas are all errors.","Integers above 9007199254740991 lose precision when parsed in a browser. Keep big IDs as strings.","Sorting keys reorders objects but never arrays."],
 cheat:[{t:"Syntax rules",c:["Rule","Valid","Invalid"],r:[["Strings","\"text\"","'text'"],["Keys","\"name\": 1","name: 1"],["Trailing comma","[1, 2]","[1, 2,]"],["Comments","none allowed","// note"],["Numbers","0.5  -3  1e6","01  .5  NaN"],["Literals","true false null","True  undefined"]]},
  {t:"Value types",c:["Type","Example",""],r:[["string","\"hello\"",""],["number","42",""],["boolean","true",""],["null","null",""],["array","[1, 2, 3]",""],["object","{\"a\": 1}",""]]}],
 recipes:[{t:"Pretty-print the sample",input:"@sample",set:{optMinify:false,optSort:false}},{t:"Minify for an API call",input:"{\n  \"id\": 7,\n  \"tags\": [\"etl\", \"nightly\"]\n}",set:{optMinify:true,optSort:false}},{t:"Sort keys alphabetically",input:"{\"zeta\":1,\"alpha\":{\"y\":2,\"x\":1},\"mid\":[3,1]}",set:{optMinify:false,optSort:true}}],
 faq:[["Why does it say unexpected token?","The message points at the position of the first character that breaks the rules, usually a trailing comma, a single quote or a missing comma one line above."],["Can it handle huge files?","It runs in your tab, so the limit is your device memory. For very large files use JSON Studio."]],
 related:["json-studio","json-diff","json-csv","json-yaml","json-fixer"],
 compare:[["Stackpile vs JSONLint","vs-jsonlint"],["Stackpile vs IT-Tools","vs-it-tools"]]
};

TOOL_DOCS["json-csv"]={
 lead:"Turn an array of JSON objects into CSV with one column per key.",
 steps:["Paste a JSON array of objects.","Press Run.","Copy the CSV or paste it into a spreadsheet."],
 tips:["Objects with different keys are fine: the header is the union of all keys and gaps stay empty.","Flatten nested objects first with JSON Flatten so each value lands in its own column."],
 traps:["Input must be an array of objects, or a single object. A bare list of numbers has no columns.","Commas, quotes and line breaks inside values are quoted for you, but check dates and long numbers when a spreadsheet opens the file."],
 cheat:[{t:"CSV quoting",c:["Value","Written as","Why"],r:[["a,b","\"a,b\"","Contains a comma"],["say \"hi\"","\"say \"\"hi\"\"\"","Quotes are doubled"],["line1\\nline2","\"line1\\nline2\"","Contains a newline"],["(empty)","","Empty cell"]]}],
 recipes:[{t:"Convert the sample",input:"@sample"},{t:"Rows with different keys",note:"The header gets the union of keys, and missing values stay blank.",input:"[{\"id\":1,\"name\":\"Asha\"},{\"id\":2,\"city\":\"Pune\"}]"},{t:"Values that need quoting",input:"[{\"note\":\"Lee, Kim\",\"quote\":\"said \\\"hi\\\"\"}]"}],
 faq:[["What about nested objects?","Flatten them first, or each nested value may appear as a single cell of JSON text."]],
 related:["csv-json","json-flatten","csv-studio","json-sql"]
};

TOOL_DOCS["csv-json"]={
 lead:"Convert CSV into a JSON array where the first row supplies the keys.",
 steps:["Paste CSV with a header row.","Press Run.","Copy the JSON array."],
 tips:["Make sure the first line holds clean column names, with no duplicates."],
 traps:["Every value comes out as a string, including numbers and booleans. Convert types in your own code.","A row shorter than the header gets empty strings for the missing columns.","Excel on some systems exports semicolons, not commas. Replace them or use CSV Studio, which detects the delimiter."],
 cheat:[{t:"What to expect",c:["CSV","JSON","Note"],r:[["id,name\\n1,Asha","[{\"id\":\"1\",\"name\":\"Asha\"}]","Numbers become strings"],["\"Lee, Kim\"","\"Lee, Kim\"","Quoted commas stay inside the value"],["empty cell","\"\"","Empty string, not null"]]}],
 recipes:[{t:"Convert the sample",input:"@sample"},{t:"Quoted commas and quotes",input:"name,note\n\"Lee, Kim\",\"said \"\"hi\"\"\"\nAsha,plain"}],
 faq:[["Why are my numbers strings?","CSV has no types, so the tool does not guess. This keeps values such as 007 intact."]],
 related:["json-csv","csv-studio","csv-validate","csv-json"]
};

TOOL_DOCS["json-yaml"]={
 lead:"Convert JSON to readable YAML for config files such as Kubernetes, Compose and CI pipelines.",
 steps:["Paste JSON.","Press Run.","Copy the YAML."],
 tips:["YAML is easier to read and diff. JSON is stricter and safer to generate."],
 traps:["YAML is indentation sensitive. Use spaces, never tabs.","Strings such as yes, no, on, off and 1.0 can be read as booleans or numbers by some YAML parsers, so quote them."],
 cheat:[{t:"JSON to YAML",c:["JSON","YAML",""],r:[["{\"a\": 1}","a: 1",""],["[\"x\", \"y\"]","- x\\n- y",""],["{\"k\": [1, 2]}","k:\\n  - 1\\n  - 2",""],["null","null",""],["\"multi\\nline\"","a block string with |",""]]}],
 recipes:[{t:"Convert the sample",input:"@sample"},{t:"A nested pipeline config",input:"{\"service\":{\"name\":\"api\",\"ports\":[80,443],\"env\":{\"LOG\":\"info\"}}}"}],
 faq:[["Can I go back to JSON?","Yes, use YAML to JSON."]],
 related:["yaml-json","json-format","yaml-format","yaml-toml"]
};

TOOL_DOCS["json-diff"]={
 lead:"Compare two JSON documents by path and see what was added, removed or changed.",
 steps:["Paste the original JSON in Input.","Paste the new JSON in the second box.","Press Run to list differences by path."],
 tips:["Compare after sorting keys in both, so ordering never hides or invents a difference."],
 traps:["Both sides must be valid JSON. A single stray comma stops the comparison.","Array items are compared by position, so inserting at the start shifts every later index."],
 cheat:[{t:"How paths read",c:["Path","Means",""],r:[["owner","Top level key",""],["owner.team","Key inside an object",""],["tags[0]","First item of an array",""]]}],
 recipes:[{t:"Spot a changed retry count",input:"{\"name\":\"etl\",\"retries\":2,\"owner\":\"data\"}",set:{optB:"{\"name\":\"etl\",\"retries\":3,\"owner\":\"data\",\"alert\":true}"}}],
 faq:[["Does key order matter?","No. Objects are compared by key, not by position."]],
 related:["json-format","diff","json-flatten","json-sortkeys"]
};

TOOL_DOCS["json-flatten"]={
 lead:"Flatten nested JSON into dotted keys, or rebuild the nesting from dotted keys.",
 steps:["Paste JSON.","Leave Unflatten unticked to flatten, or tick it to rebuild nested objects.","Press Run."],
 tips:["Flat keys are ideal for CSV columns, environment variables and key-value stores."],
 traps:["A literal dot inside a key is indistinguishable from a path separator when you unflatten."],
 cheat:[{t:"Example",c:["Nested","Flat",""],r:[["{\"a\":{\"b\":1}}","{\"a.b\":1}",""],["{\"a\":[1,2]}","{\"a[0]\":1,\"a[1]\":2}",""]]}],
 recipes:[{t:"Flatten the sample",input:"@sample",set:{jfUnflat:false}},{t:"Rebuild nesting",input:"{\"user.name\":\"Asha\",\"user.address.city\":\"Pune\"}",set:{jfUnflat:true}}],
 faq:[["Are arrays flattened?","Array positions can appear in the key path when flattening. Check the output for your data."]],
 related:["json-csv","json-format","json-to-env","env-json"]
};

/* ---------- Text ---------- */
TOOL_DOCS["case"]={
 lead:"Convert text into every common case at once: camel, snake, kebab, title and more.",
 steps:["Type or paste text.","Press Run.","Copy the style you need."],
 tips:["Camel and snake case are split on spaces, underscores, hyphens and lower-to-upper boundaries, so existing identifiers convert cleanly."],
 traps:["Acronyms lose their capitals when converted to camel case."],
 cheat:[{t:"Naming styles",c:["Style","Looks like","Usually used for"],r:[["camelCase","monthlyReport","JavaScript variables"],["PascalCase","MonthlyReport","Classes and types"],["snake_case","monthly_report","Python, SQL columns"],["kebab-case","monthly-report","URLs, CSS classes"],["CONSTANT_CASE","MONTHLY_REPORT","Constants, env vars"],["Title Case","Monthly Report","Headings"]]}],
 recipes:[{t:"Convert a phrase",input:"@sample"},{t:"Re-case an identifier",note:"Existing camelCase is split into words first.",input:"getUserAccountBalance"}],
 faq:[["Does it keep punctuation?","Identifier styles drop punctuation. Plain styles such as UPPER and lower keep your text as typed."]],
 related:["slug","text-cleaner","find-replace","json-codegen"]
};

TOOL_DOCS["diff"]={
 lead:"Compare two blocks of text line by line.",
 steps:["Paste the original text in Input.","Paste the changed text in the second box.","Press Run. Lines starting with - were removed, + were added."],
 tips:["Trim trailing whitespace on both sides first, since an invisible space makes a line differ."],
 traps:["This compares line N with line N. A line inserted near the top makes everything after it look changed. For structured data use JSON Diff."],
 cheat:[{t:"Reading the output",c:["Prefix","Meaning",""],r:[["(space)","Same on both sides",""],["-","Only in the original",""],["+","Only in the changed text",""]]}],
 recipes:[{t:"Spot a changed condition",input:"SELECT id, name\nFROM customers\nWHERE active = true",set:{optB:"SELECT id, name\nFROM customers\nWHERE active = false"}}],
 faq:[["Why does one inserted line mark many lines?","Lines are matched by position, not by content. Insert the new line at the end of both texts to compare fairly."]],
 related:["json-diff","find-replace","dedupe-lines","sort-lines"]
};

TOOL_DOCS["slug"]={
 lead:"Turn a title into a clean, lowercase, URL-safe slug.",
 steps:["Paste a title.","Press Run.","Use the result in your URL."],
 tips:["Short slugs read better in search results. Drop filler words such as a, the and of."],
 traps:["Accents are removed, so cafe and the accented spelling give the same slug.","Non-Latin scripts are stripped, so a title written only in them produces an empty slug."],
 cheat:[{t:"What changes",c:["Input","Output",""],r:[["Hello, World!","hello-world",""],["Crème Brûlée","creme-brulee",""],["  A  B  ","a-b",""],["R&D: 2026","r-d-2026",""]]}],
 recipes:[{t:"Slugify the sample",input:"@sample"},{t:"Accents and symbols",input:"Crème Brûlée & Café: 5 Easy Steps!"}],
 faq:[["Should I change a live slug?","Only with a 301 redirect from the old address, or you lose inbound links and ranking."]],
 related:["case","text-cleaner","url-codec","batch-slug"]
};

TOOL_DOCS["find-replace"]={
 lead:"Replace every occurrence of a piece of text, and see how many were changed.",
 steps:["Paste your text.","Type what to find and what to replace it with.","Press Run. The count appears under the result."],
 tips:["Run it once on a copy first and check the count against your expectation."],
 traps:["Matching is exact and case sensitive. Warehouse and warehouse are different.","This is plain text matching. For patterns use the Regex Tester in Replace mode."],
 cheat:[{t:"Plain text versus regex",c:["Need","Use",""],r:[["Swap a word","Find & Replace",""],["Reorder parts of a line","Regex Tester, Replace mode",""],["Remove blank lines","Remove Empty Lines",""]]}],
 recipes:[{t:"Rename a term",input:"@sample",set:{frFind:"warehouse",frRep:"Snowflake warehouse"}},{t:"Delete a word",note:"Leave the replacement empty to delete.",input:"The warehouse is slow. The warehouse bills by the minute.",set:{frFind:"The ",frRep:""}}],
 faq:[["Can I use regular expressions?","Not here. Open the Regex Tester and choose Replace mode, where $1 and $2 work."]],
 related:["regex","dedupe-lines","text-cleaner","case"]
};

TOOL_DOCS["word-frequency"]={
 lead:"Count how often each word appears, most frequent first.",
 steps:["Paste your text.","Tick Ignore common words to drop filler such as the and of.","Press Run."],
 tips:["Use it on a draft to spot an overused word, or on survey answers to see themes."],
 traps:["Words are compared in lowercase, so Data and data count together.","Counts are for exact words, so run and running are separate."],
 cheat:[{t:"Reading the result",c:["Column","Meaning",""],r:[["Word","The word, lowercased",""],["Count","How many times it appears",""]]}],
 recipes:[{t:"Count the sample",input:"@sample",set:{wfStop:false}},{t:"Skip filler words",input:"@sample",set:{wfStop:true}}],
 faq:[["Which words count as common?","A built-in list of English words such as the, and, of and to."]],
 related:["text-analyzer","readability","dedupe-lines","text-counters"]
};

TOOL_DOCS["dedupe-lines"]={
 lead:"Remove repeated lines and keep the first occurrence of each.",
 steps:["Paste one item per line.","Press Run.","The count of unique lines is shown under the result."],
 tips:["Order is preserved, so the first copy of each line stays where it was."],
 traps:["Lines must match exactly. Apple and apple, or a line with a trailing space, count as different.","Sort the lines first if you also want similar lines grouped."],
 cheat:[{t:"What counts as a duplicate",c:["A","B","Duplicate?"],r:[["apple","apple","Yes"],["apple","Apple","No"],["apple","apple ","No"]]}],
 recipes:[{t:"Remove repeated fruit",input:"@sample"},{t:"Clean an email list",input:"a@x.com\nb@x.com\na@x.com\nc@x.com\nb@x.com"}],
 faq:[["Can it ignore case?","Not in this tool. Lowercase the text first with the Case Converter."]],
 related:["sort-lines","remove-empty","text-cleaner","lines-filter"]
};

TOOL_DOCS["sort-lines"]={
 lead:"Sort lines alphabetically, ascending or reversed.",
 steps:["Paste one item per line.","Tick Reverse for Z to A.","Press Run."],
 tips:["Pair with Remove Duplicate Lines to get a clean unique list."],
 traps:["Blank lines are dropped.","Sorting is alphabetical, so item10 sorts before item2. Use leading zeros, such as item02, if you need numeric order."],
 cheat:[{t:"Alphabetical versus numeric",c:["Alphabetical","Numeric"],r:[["1, 10, 2, 20","1, 2, 10, 20"],["item10, item2","item2, item10"]]}],
 recipes:[{t:"A to Z",input:"@sample",set:{slRev:false}},{t:"Z to A",input:"@sample",set:{slRev:true}}],
 faq:[["Is it case sensitive?","It uses locale-aware comparison, so apple and Apple sort next to each other."]],
 related:["dedupe-lines","word-sorter","number-sorter","remove-empty"]
};
window.TOOL_DOCS=TOOL_DOCS;
