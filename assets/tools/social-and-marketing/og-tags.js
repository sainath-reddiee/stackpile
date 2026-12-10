/* Stackpile tool: og-tags (Social & Marketing). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("og-tags",{id:"og-tags",cat:"Social & Marketing",name:"Open Graph / Social Meta Tag Generator",desc:"Generate the Open Graph + Twitter Card meta tags a page needs to unfurl properly on LinkedIn, X, WhatsApp and Slack — the tags every blog post forgets.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ogTitle">Title</label><input type="text" id="ogTitle" value="What Is dbt? A Practical Guide for Data Engineers"></div><div><label class="f" for="ogUrl">Page URL</label><input type="text" id="ogUrl" value="https://dataengineerhub.blog/what-is-dbt/"></div></div><label class="f" for="ogDesc">Description</label><input type="text" id="ogDesc" value="dbt turns SQL into tested, documented models — here is how it fits a modern data stack."><label class="f" for="ogImg">Image URL (1200×630 works everywhere)</label><input type="text" id="ogImg" value="https://dataengineerhub.blog/images/dbt-cover.jpg">',
 noInput:true,
 run:function(){
   function e(s){return String(s||"").replace(/&/g,"&amp;").replace(/"/g,"&quot;");}
   var t=($("ogTitle")&&$("ogTitle").value)||"",d=($("ogDesc")&&$("ogDesc").value)||"",u=($("ogUrl")&&$("ogUrl").value)||"",im=($("ogImg")&&$("ogImg").value)||"";
   return ["<!-- Open Graph -->",'<meta property="og:type" content="article">','<meta property="og:title" content="'+e(t)+'">','<meta property="og:description" content="'+e(d)+'">','<meta property="og:url" content="'+e(u)+'">','<meta property="og:image" content="'+e(im)+'">',"","<!-- Twitter Card -->",'<meta name="twitter:card" content="summary_large_image">','<meta name="twitter:title" content="'+e(t)+'">','<meta name="twitter:description" content="'+e(d)+'">','<meta name="twitter:image" content="'+e(im)+'">',"","Paste into the page's <head>. Keep titles under ~60 characters and descriptions under ~160, or platforms truncate them mid-sentence."].join("\n");
 }});
