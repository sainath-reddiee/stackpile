/* Stackpile tool: html-gen (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("html-gen",{id:"html-gen",cat:"Developer",name:"HTML Element & Form Generator",desc:"Pick an element, set its text and link, and get production-shaped HTML for it: links, buttons, a full table, every input type, textarea, select, form, details, dialog, meter, progress, marquee, blockquote and the semantic inline tags. The snippet uses real attributes (labels wired with for/id, alt text placeholders) so it is a starting point, not a toy.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="hgEl">Element</label><select id="hgEl"><option value="a">Link (a)</option><option value="button">Button</option><option value="table">Table (3 × 3)</option><option value="ul">Bulleted list</option><option value="img">Image</option><option value="video">Video</option><option value="iframe">iFrame</option><option value="form">Form</option><option value="input-text">Input — text</option><option value="input-email">Input — email</option><option value="input-password">Input — password</option><option value="input-number">Input — number</option><option value="input-date">Input — date</option><option value="input-color">Input — colour</option><option value="input-range">Input — range</option><option value="input-file">Input — file</option><option value="input-search">Input — search</option><option value="input-tel">Input — telephone</option><option value="input-url">Input — URL</option><option value="input-checkbox">Input — checkbox</option><option value="input-radio">Input — radio</option><option value="input-submit">Input — submit</option><option value="textarea">Textarea</option><option value="select">Select dropdown</option><option value="details">Details / summary</option><option value="dialog">Dialog</option><option value="meter">Meter</option><option value="progress">Progress bar</option><option value="marquee">Marquee (legacy)</option><option value="blockquote">Blockquote</option><option value="q">Quote (q)</option><option value="cite">Citation (cite)</option><option value="code">Code</option><option value="em">Emphasis (em)</option><option value="strong">Strong</option><option value="mark">Mark (highlight)</option><option value="sup">Superscript</option><option value="sub">Subscript</option><option value="u">Underlined (u)</option><option value="s">Strikethrough (s)</option><option value="bdo">BDO (text direction)</option><option value="meta">Meta tags set</option><option value="redirect">Redirect page (meta refresh)</option></select></div><div><label class="f" for="hgText">Text / label</label><input type="text" id="hgText" value="Click here"></div><div><label class="f" for="hgUrl">URL / target</label><input type="text" id="hgUrl" value="https://example.com"></div></div>',
 noInput:true,
 run:function(){
   var el=($("hgEl")&&$("hgEl").value)||"a";
   var txt=(($("hgText")&&$("hgText").value)||"").trim()||"Click here";
   var url=(($("hgUrl")&&$("hgUrl").value)||"").trim()||"https://example.com";
   function escA(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");}
   var T=escA(txt),U=escA(url);
   var out={
     a:'<a href="'+U+'">'+T+'</a>',
     button:'<button type="button" class="btn">'+T+'</button>',
     table:'<table>\n  <thead>\n    <tr><th scope="col">Name</th><th scope="col">Role</th><th scope="col">Team</th></tr>\n  </thead>\n  <tbody>\n    <tr><td>Asha</td><td>Data Engineer</td><td>Platform</td></tr>\n    <tr><td>Ravi</td><td>Architect</td><td>Platform</td></tr>\n    <tr><td>Meena</td><td>Analyst</td><td>Finance</td></tr>\n  </tbody>\n</table>',
     ul:'<ul>\n  <li>First item</li>\n  <li>Second item</li>\n  <li>Third item</li>\n</ul>',
     img:'<img src="'+U+'" alt="'+T+'" loading="lazy">',
     video:'<video controls width="640" poster="">\n  <source src="'+U+'" type="video/mp4">\n  Your browser does not support the video tag.\n</video>',
     iframe:'<iframe src="'+U+'" title="'+T+'" width="640" height="360" loading="lazy" allowfullscreen></iframe>',
     form:'<form action="'+U+'" method="post">\n  <label for="f-name">Name</label>\n  <input id="f-name" name="name" type="text" required>\n  <label for="f-email">Email</label>\n  <input id="f-email" name="email" type="email" required>\n  <button type="submit">'+T+'</button>\n</form>',
     textarea:'<label for="f-msg">'+T+'</label>\n<textarea id="f-msg" name="message" rows="4" cols="40" placeholder="Type here…"></textarea>',
     select:'<label for="f-choice">'+T+'</label>\n<select id="f-choice" name="choice">\n  <option value="a">Option A</option>\n  <option value="b">Option B</option>\n  <option value="c">Option C</option>\n</select>',
     details:'<details>\n  <summary>'+T+'</summary>\n  <p>The hidden content goes here.</p>\n</details>',
     dialog:'<dialog id="dlg">\n  <p>'+T+'</p>\n  <form method="dialog"><button>Close</button></form>\n</dialog>\n<button onclick="document.getElementById(\'dlg\').showModal()">Open dialog</button>',
     meter:'<label for="m1">'+T+'</label>\n<meter id="m1" value="0.7" min="0" max="1">70%</meter>',
     progress:'<label for="p1">'+T+'</label>\n<progress id="p1" value="40" max="100">40%</progress>',
     marquee:'<!-- Legacy element: works in browsers, but CSS animation is the modern way. -->\n<marquee behavior="scroll" direction="left">'+T+'</marquee>',
     blockquote:'<blockquote cite="'+U+'">\n  <p>'+T+'</p>\n</blockquote>',
     q:'<q cite="'+U+'">'+T+'</q>',
     cite:'<cite>'+T+'</cite>',
     code:'<code>'+T+'</code>',
     em:'<em>'+T+'</em>',
     strong:'<strong>'+T+'</strong>',
     mark:'<mark>'+T+'</mark>',
     sup:'E = mc<sup>2</sup> — your text: '+T+'<sup>note</sup>',
     sub:'H<sub>2</sub>O — your text: '+T+'<sub>note</sub>',
     u:'<u>'+T+'</u>',
     s:'<s>'+T+'</s>',
     bdo:'<bdo dir="rtl">'+T+'</bdo>',
     meta:'<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>'+T+'</title>\n<meta name="description" content="">\n<meta property="og:title" content="'+T+'">\n<meta property="og:type" content="website">\n<meta property="og:url" content="'+U+'">',
     redirect:'<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta http-equiv="refresh" content="0; url='+U+'">\n<link rel="canonical" href="'+U+'">\n<title>Redirecting…</title>\n</head>\n<body>\n<p>This page has moved to <a href="'+U+'">'+U+'</a>.</p>\n</body>\n</html>\n\nNote: a true 301 is sent by the server (web server config or CDN redirect rule) — no HTML file can send one. This meta-refresh page is the client-side fallback, and search engines treat it as a permanent move when the delay is 0.'
   };
   if(el.indexOf("input-")===0){
     var type=el.slice(6);
     if(type==="checkbox"||type==="radio"){
       var name=type==="radio"?' name="choice" value="a"':"";
       return '<label>\n  <input type="'+type+'"'+name+'> '+T+'\n</label>';
     }
     if(type==="submit")return '<input type="submit" value="'+T+'">';
     if(type==="range")return '<label for="f-r">'+T+'</label>\n<input id="f-r" name="r" type="range" min="0" max="100" value="50">';
     if(type==="color")return '<label for="f-c">'+T+'</label>\n<input id="f-c" name="c" type="color" value="#0f766e">';
     if(type==="file")return '<label for="f-f">'+T+'</label>\n<input id="f-f" name="f" type="file">';
     return '<label for="f-'+type+'">'+T+'</label>\n<input id="f-'+type+'" name="'+type+'" type="'+type+'" placeholder="">';
   }
   return out[el]||out.a;
 }});
