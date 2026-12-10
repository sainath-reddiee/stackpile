/* Stackpile tool: regex (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("regex",{id:"regex",cat:"Developer",name:"Regex Tester",desc:"A live regex workbench: matches highlight as you type, every match lists its capture groups and position, flags are toggles, there is a pattern library for the classics, and a replace mode with $1-style group references. Built for log lines and messy strings.",
 sample:"2026-12-08 ERROR job=etl_nightly retries=3 status=failed",
 widget:"regexlive",
 extras:'<div class="row"><div><label class="f" for="optPattern">Pattern</label><input type="text" id="optPattern" value="\\w+=[^\\s]+" class="mono"></div><div><label class="f" for="rxLib">Pattern library</label><select id="rxLib"><option value="">Choose a classic…</option><option value="email">Email address</option><option value="url">URL</option><option value="ipv4">IPv4 address</option><option value="date">Date (YYYY-MM-DD)</option><option value="time">Time (HH:MM)</option><option value="hex">Hex colour</option><option value="uuid">UUID</option><option value="kv">key=value pairs</option><option value="words">Words</option><option value="phone">Phone-ish numbers</option><option value="html">HTML tags</option><option value="camel">camelCase words</option></select></div></div>'
 +'<div class="sf-grid" style="margin-top:2px"><label class="check"><input type="checkbox" id="rxFg" checked> g — global (all matches)</label><label class="check"><input type="checkbox" id="rxFi"> i — ignore case</label><label class="check"><input type="checkbox" id="rxFm"> m — multiline ^ $</label><label class="check"><input type="checkbox" id="rxFs"> s — dot matches newline</label><label class="check"><input type="checkbox" id="rxFu"> u — unicode</label></div>'
 +'<div class="row"><div><label class="f" for="rxMode">Mode</label><select id="rxMode"><option value="match">Match &amp; list groups</option><option value="replace">Replace</option><option value="split">Split</option><option value="test">Test (yes/no per line)</option></select></div><div><label class="f" for="rxRepl">Replacement ($1, $2… or $&amp; for the whole match)</label><input type="text" id="rxRepl" value="[$1]" class="mono"></div></div>'
 +'<label class="f">Live preview — matches highlighted</label><div id="rxPreview" class="md-preview" style="max-height:220px;white-space:pre-wrap;font-family:\'IBM Plex Mono\',monospace;font-size:.86rem"></div><div class="st-note" id="rxCount"></div>',
 run:function(inp){
   var pat=($("optPattern")&&$("optPattern").value)||"";
   var flags=rxFlags();
   var mode=($("rxMode")&&$("rxMode").value)||"match";
   var re;
   try{re=new RegExp(pat,flags);}catch(e){throw new Error("Invalid pattern: "+e.message);}
   if(mode==="replace"){
     var repl=($("rxRepl")&&$("rxRepl").value)||"";
     /* Native replacement handles $1, $&, $<name> and $$ correctly. The old hand-rolled
        version read `arguments` of the inner callback, so every $n came out wrong. */
     var n=0;inp.replace(re,function(){n++;return "";});
     var out=inp.replace(re,repl);
     return "Replaced "+n+" match(es):\n\n"+out;
   }
   if(mode==="split"){
     var parts=inp.split(re);
     return "Split into "+parts.length+" part(s):\n"+parts.map(function(p,i){return (i+1)+". "+JSON.stringify(p);}).join("\n");
   }
   if(mode==="test"){
     return inp.split("\n").map(function(line,i){var t=new RegExp(pat,flags.replace("g",""));return "Line "+(i+1)+": "+(t.test(line)?"MATCH":"no match")+" — "+line;}).join("\n");
   }
   var out=[],m,c=0;
   if(flags.indexOf("g")<0){var one=re.exec(inp);if(one){out.push(rxMatchLine(one,1));}return out.length?out.join("\n"):"No matches.";}
   while((m=re.exec(inp))!==null&&c<1000){out.push(rxMatchLine(m,c+1));c++;if(m[0]==="")re.lastIndex++;}
   return out.length?out.join("\n"):"No matches.";
 }});
