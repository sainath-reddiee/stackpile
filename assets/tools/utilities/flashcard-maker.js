/* Stackpile tool: flashcard-maker (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("flashcard-maker",{id:"flashcard-maker",cat:"Utilities",name:"Flashcard & Anki Card Maker",desc:"Turn question :: answer lines into study cards three ways: an Anki-importable TSV, a question sheet, and the answers kept apart at the end for honest self-testing.",
 sample:"What does SCD Type 2 preserve? :: The full history of a dimension row, one version per change\nWhich join keeps unmatched left rows? :: LEFT JOIN\nWhat does idempotent mean? :: Running it twice gives the same result as running it once",
 run:function(inp){
  var cards=[];
  inp.split("\n").forEach(function(l){var t=l.trim();if(!t)return;var m=t.split(/\s*::\s*|\t|\s\|\s/);if(m.length>=2&&m[0].trim()&&m.slice(1).join(" ").trim())cards.push([m[0].trim(),m.slice(1).join(" :: ").trim()]);});
  if(!cards.length)throw new Error("No cards found — write one per line as: Question :: Answer");
  var out=["ANKI IMPORT — save as cards.tsv and import into Anki (tab-separated, Front / Back):",""];
  cards.forEach(function(c){out.push(c[0]+"\t"+c[1]);});
  out.push("","STUDY SHEET — answer each aloud before scrolling:","");
  cards.forEach(function(c,i){out.push((i+1)+". "+c[0]);});
  out.push("","ANSWERS:","");
  cards.forEach(function(c,i){out.push((i+1)+". "+c[1]);});
  out.push("","-- "+cards.length+" card(s). Spaced repetition only works if the reviews actually happen — import them today, not someday.");
  return out.join("\n");
 }});
