/* Stackpile tool: sql-format (SQL & Databases). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sql-format",{id:"sql-format",cat:"SQL & Databases",name:"SQL Formatter",desc:"A full SQL formatter in the PoorSQL tradition, rebuilt from scratch for this hub: six dialects (T-SQL, Snowflake, PostgreSQL, MySQL, SQLite, Standard), 20+ formatting options, syntax-coloured output with copyable HTML, an obfuscate / minify mode and one-click Beautify / Validate presets. Token-based, so strings, comments and quoted identifiers are never mangled.",
 sample:"with daily as (select placed_on, sum(total) as revenue, count(*) as orders from orders where placed_on >= '2026-01-01' group by placed_on), ranked as (select *, row_number() over (partition by placed_on order by revenue desc) as rn, case when revenue > 10000 then 'big day' else 'normal' end as day_kind from daily) select * from ranked where rn <= 3 order by placed_on",
 widget:"sqlfmt",
 extras:'<div class="sf-row"><div><label class="f" for="sfDialect">Dialect</label><select id="sfDialect"><option value="snowflake" selected>Snowflake</option><option value="tsql">T-SQL (SQL Server)</option><option value="postgresql">PostgreSQL</option><option value="mysql">MySQL</option><option value="sqlite">SQLite</option><option value="standard">Standard SQL</option></select></div>'
 +'<div><label class="f" for="sfIndent">Indent size</label><input type="number" id="sfIndent" value="4" min="1" max="8"></div>'
 +'<div><label class="f" for="sfMaxWidth">Max width (chars, 0 = off)</label><input type="number" id="sfMaxWidth" value="120" min="0" max="500"></div></div>'
 +'<div class="sf-grid">'
 +'<label class="check"><input type="checkbox" id="sfTabs"> Use tabs for indent</label>'
 +'<label class="check"><input type="checkbox" id="sfStmtBreaks" checked> Statement breaks</label>'
 +'<label class="check"><input type="checkbox" id="sfClauseBreaks" checked> Clause breaks</label>'
 +'<label class="check"><input type="checkbox" id="sfExpandCommas" checked> Expand comma lists</label>'
 +'<label class="check"><input type="checkbox" id="sfTrailingCommas" checked> Trailing commas</label>'
 +'<label class="check"><input type="checkbox" id="sfSpaceComma" checked> Space after comma</label>'
 +'<label class="check"><input type="checkbox" id="sfExpandBool" checked> Expand boolean expressions</label>'
 +'<label class="check"><input type="checkbox" id="sfExpandCase" checked> Expand CASE expressions</label>'
 +'<label class="check"><input type="checkbox" id="sfExpandBetween"> Expand BETWEEN conditions</label>'
 +'<label class="check"><input type="checkbox" id="sfExpandIn"> Expand IN lists</label>'
 +'<label class="check"><input type="checkbox" id="sfBreakJoinOn" checked> Break JOIN ON sections</label>'
 +'<label class="check"><input type="checkbox" id="sfUpperKw" checked> Uppercase keywords</label>'
 +'<label class="check"><input type="checkbox" id="sfColoring" checked> Enable coloring</label>'
 +'<label class="check"><input type="checkbox" id="sfStandardize"> Keyword standardization</label>'
 +'<label class="check"><input type="checkbox" id="sfObfuscate"> Obfuscate / minify</label>'
 +'<label class="check"><input type="checkbox" id="sfRandColors"> Randomize colors</label>'
 +'<label class="check"><input type="checkbox" id="sfRandWidth"> Randomize line lengths</label>'
 +'<label class="check"><input type="checkbox" id="sfRandKwCase"> Randomize keyword case</label>'
 +'<label class="check"><input type="checkbox" id="sfPreserveComments" checked> Preserve comments</label>'
 +'</div>'
 +'<div class="sf-row"><div style="flex:1;min-width:220px"><label class="f" for="sfKwSub">Keyword substitution (FROM=TO pairs, comma-separated)</label><input type="text" id="sfKwSub" placeholder="e.g. DATETIME2=TIMESTAMP_NTZ, NVARCHAR=VARCHAR"></div></div>'
 +'<div class="sf-presets"><button type="button" class="act" id="sfPresetBeautify">Beautify preset</button><button type="button" class="act2" id="sfPresetMinify">Minify</button><button type="button" class="act2" id="sfPresetValidate">Validate</button></div>'
 +'<div class="sf-views"><label class="f">Coloured preview</label><div id="sqlHtmlPrev"><span style="color:var(--ink-2)">Run the formatter to see the coloured output here.</span></div>'
 +'<label class="f" for="sqlHtmlSrc">HTML source (copy into docs, tickets, READMEs)</label><textarea id="sqlHtmlSrc" class="out" readonly spellcheck="false" placeholder="The self-contained highlighted HTML appears here when coloring is on."></textarea></div>',
 run:function(inp){return sqlRunFormatter(inp);}});
