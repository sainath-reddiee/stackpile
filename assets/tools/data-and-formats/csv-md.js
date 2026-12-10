/* Stackpile tool: csv-md (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csv-md",{id:"csv-md",cat:"Data & Formats",name:"CSV → Markdown Table",desc:"Turn CSV into a GitHub-ready Markdown table for READMEs, PRs and docs.",
 sample:"tool,category,free\nFivetran,Ingestion,No\nDuckDB,Warehouse,Yes",
 run:function(inp){var rows=parseCSV(inp);if(!rows.length)return "";var out=["| "+rows[0].join(" | ")+" |","| "+rows[0].map(function(){return "---";}).join(" | ")+" |"];rows.slice(1).forEach(function(r){out.push("| "+r.map(function(c){return String(c).replace(/\|/g,"\\|");}).join(" | ")+" |");});return out.join("\n");}});
