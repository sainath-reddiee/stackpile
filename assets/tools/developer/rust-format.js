/* Stackpile tool: rust-format (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("rust-format",{id:"rust-format",cat:"Developer",name:"Rust Formatter (rustfmt)",desc:"The real rustfmt — Rust's own formatter compiled to WebAssembly (the @scalar/rust-fmt build of rustfmt; rustfmt is Apache-2.0 / MIT) — so the output is what `cargo fmt` would produce, not an approximation: it re-flows chains, normalises generics spacing and applies your max_width and edition exactly like a rustfmt.toml. The first Run downloads the compressed engine (~1.4 MB from the jsDelivr CDN, ~6.5 MB expanded in-tab); after that it runs entirely in this tab and your code never leaves the device.",
 sample:"pub fn total(rows: &[(String,i64)]) -> i64 { rows.iter().map(|r| r.1).sum() }\nfn main() { let data = vec![(\"etl\".to_string(), 120), (\"bi\".to_string(), 98)]; println!(\"total: {}\", total(&data)); }",
 engineDl:"rustfmt engine (~1.4 MB download)",
 extras:'<div class="row"><div><label class="f" for="rsWidth">Max width</label><select id="rsWidth"><option value="80">80</option><option value="100" selected>100 (rustfmt default)</option><option value="120">120</option></select></div><div><label class="f" for="rsEdition">Edition</label><select id="rsEdition"><option value="2015">2015</option><option value="2018">2018</option><option value="2021" selected>2021</option><option value="2024">2024</option></select></div><div><label class="f" for="rsTabs">Indentation</label><select id="rsTabs"><option value="spaces">4 spaces (rustfmt default)</option><option value="tabs">Hard tabs</option></select></div></div>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some Rust first.");
   var cfg={max_width:parseInt(($("rsWidth")&&$("rsWidth").value)||"100",10),edition:(($("rsEdition")&&$("rsEdition").value)||"2021"),hard_tabs:(($("rsTabs")&&$("rsTabs").value)==="tabs")};
   if(isNaN(cfg.max_width))cfg.max_width=100;
   return fmtRustRun(inp,cfg);
 }});
