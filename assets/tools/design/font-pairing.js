/* Stackpile tool: font-pairing (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("font-pairing",{id:"font-pairing",cat:"Design",name:"Font Pairing Guide & CSS",desc:"Heading + body font pairings that actually work, with the CSS for each: type a mood — modern, editorial, playful, serious, technical, warm — or leave the box empty for the whole shelf. Every pairing uses widely available stacks, so the CSS drops straight into a project.",
 sample:"editorial",
 run:function(inp){
   var pairs=[
     {mood:"modern",h:"'Inter', system-ui, sans-serif",b:"'Inter', system-ui, sans-serif",note:"One family, two weights — the product-UI default that never fights the content."},
     {mood:"editorial",h:"'Playfair Display', Georgia, serif",b:"'Source Serif 4', Georgia, serif",note:"High-contrast display serif over a reading serif — magazines and long-form blogs."},
     {mood:"editorial",h:"Georgia, 'Times New Roman', serif",b:"system-ui, -apple-system, sans-serif",note:"Serif headlines, system body: the newspaper site pattern, zero webfont cost for body text."},
     {mood:"playful",h:"'Fredoka', 'Trebuchet MS', sans-serif",b:"'Nunito', 'Trebuchet MS', sans-serif",note:"Rounded on rounded — friendly SaaS, kids' products, community tools."},
     {mood:"serious",h:"'Libre Franklin', 'Helvetica Neue', Arial, sans-serif",b:"'Libre Franklin', 'Helvetica Neue', Arial, sans-serif",note:"Grotesque discipline — finance, legal and B2B where warmth is a liability."},
     {mood:"technical",h:"'Space Grotesk', 'Segoe UI', sans-serif",b:"'IBM Plex Sans', 'Segoe UI', sans-serif",note:"Dev-tool energy; pair with 'IBM Plex Mono' or 'JetBrains Mono' for code."},
     {mood:"technical",h:"'JetBrains Mono', ui-monospace, monospace",b:"system-ui, sans-serif",note:"Mono headlines are a statement — docs sites and hacker brands only."},
     {mood:"warm",h:"'Fraunces', Georgia, serif",b:"'Work Sans', 'Segoe UI', sans-serif",note:"Soft serif character over a neutral sans — food, craft, hospitality."},
     {mood:"modern",h:"'Sora', 'Segoe UI', sans-serif",b:"'Inter', system-ui, sans-serif",note:"Geometric headline, neutral body — the current startup landing-page pairing."}
   ];
   var want=inp.trim().toLowerCase();
   var hits=pairs.filter(function(p){return !want||p.mood===want;});
   if(!hits.length)throw new Error("Try a mood: "+Array.from(new Set(pairs.map(function(p){return p.mood;}))).join(", ")+".");
   return hits.map(function(p){
     return ["■ "+p.mood.toUpperCase()+" — "+p.note,"  Headings: font-family: "+p.h+";","  Body:     font-family: "+p.b+";","  CSS:","  h1, h2, h3 { font-family: "+p.h+"; }","  body { font-family: "+p.b+"; }"].join("\n");
   }).join("\n\n");
 }});
