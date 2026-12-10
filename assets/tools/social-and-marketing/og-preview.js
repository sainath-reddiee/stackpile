/* Stackpile tool: og-preview (Social & Marketing). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("og-preview",{id:"og-preview",cat:"Social & Marketing",name:"Open Graph Preview Checker",desc:"Paste a page's HTML and see exactly which Open Graph and Twitter Card tags it carries, which are missing, and whether the lengths will survive a share sheet. Live URL fetching needs a server, so this works on the HTML you paste — view-source on any page and bring it here.",
 sample:'<title>My Snowflake cost guide</title>\n<meta name="description" content="What a warehouse really costs, by edition and region.">\n<meta property="og:title" content="My Snowflake cost guide">\n<meta property="og:image" content="https://example.com/cover.png">',
 run:function(inp){
  function meta(re){var m=inp.match(re);return m?m[1].trim():"";}
  var title=meta(/<title[^>]*>([\s\S]*?)<\/title>/i);
  var desc=meta(/<meta[^>]+name\s*=\s*"description"[^>]+content\s*=\s*"([^"]*)"/i)||meta(/<meta[^>]+content\s*=\s*"([^"]*)"[^>]+name\s*=\s*"description"/i);
  function og(p){return meta(new RegExp('<meta[^>]+property\\s*=\\s*"'+p+'"[^>]+content\\s*=\\s*"([^"]*)"',"i"))||meta(new RegExp('<meta[^>]+content\\s*=\\s*"([^"]*)"[^>]+property\\s*=\\s*"'+p+'"',"i"));}
  function tw(n){return meta(new RegExp('<meta[^>]+name\\s*=\\s*"twitter:'+n+'"[^>]+content\\s*=\\s*"([^"]*)"',"i"))||meta(new RegExp('<meta[^>]+content\\s*=\\s*"([^"]*)"[^>]+name\\s*=\\s*"twitter:'+n+'"',"i"));}
  var rows=[["og:title",og("og:title")||title],["og:description",og("og:description")||desc],["og:image",og("og:image")],["og:url",og("og:url")],["og:type",og("og:type")],["twitter:card",tw("card")],["twitter:title",tw("title")],["twitter:description",tw("description")],["twitter:image",tw("image")],["<title>",title],["meta description",desc]];
  var out=["Open Graph / social preview audit",""];
  var missing=[];
  rows.forEach(function(r){
    if(r[1])out.push("✓ "+r[0]+": "+r[1].slice(0,140)+(r[1].length>140?"… ("+r[1].length+" chars)":" ("+r[1].length+" chars)"));
    else{out.push("✗ "+r[0]+": MISSING");missing.push(r[0]);}
  });
  out.push("");
  var ogT=og("og:title")||title,ogD=og("og:description")||desc;
  if(ogT&&ogT.length>95)out.push("⚠ Title is "+ogT.length+" chars — most share sheets trim around 95.");
  if(ogD&&ogD.length>200)out.push("⚠ Description is "+ogD.length+" chars — LinkedIn/Facebook trim around 200.");
  if(ogD&&ogD.length<50&&ogD)out.push("⚠ Description is only "+ogD.length+" chars — thin descriptions unfurl poorly.");
  var img=og("og:image");
  if(img&&!/^https?:\/\//.test(img))out.push("⚠ og:image is a relative URL — crawlers need an absolute https:// URL.");
  if(!missing.length)out.push("Verdict: every core tag is present. Check the image renders at 1200×630 for the large card.");
  else out.push("Verdict: "+missing.length+" tag(s) missing ("+missing.join(", ")+") — generate them with the Open Graph / Social Meta Tag Generator in this category.");
  return out.join("\n");
 }});
