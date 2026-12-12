/* Stackpile tool: cover-letter (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cover-letter",{id:"cover-letter",cat:"Business & Finance",name:"Cover Letter Generator",desc:"A clean, specific cover letter (also generated from your résumé + JD in Résumé Builder Match & Pipelines) from your details and your strongest achievement lines — built around the evidence, not generic filler paragraphs.",
 sample:"Cut warehouse cost 18% by re-modelling the incremental load\nBuilt the data-quality checks the whole team now runs\nMentored two junior engineers into their first pipelines",
 extras:'<div class="row"><div><label class="f" for="clName">Your name</label><input type="text" id="clName" value="Your Name"></div><div><label class="f" for="clRole">Role you are applying for</label><input type="text" id="clRole" value="Senior Data Engineer"></div><div><label class="f" for="clCompany">Company</label><input type="text" id="clCompany" value="Acme Analytics"></div></div><div class="row"><div><label class="f" for="clManager">Hiring manager (blank = Hiring Manager)</label><input type="text" id="clManager" value=""></div><div><label class="f" for="clYears">Years of experience</label><input type="text" id="clYears" value="5"></div><div><label class="f" for="clSkill">Headline skill</label><input type="text" id="clSkill" value="Snowflake and dbt"></div></div><label class="f" for="toolInput">Your strongest achievements — one per line</label>',
 run:function(inp){
  function gv(id,d){var v=($(id)&&$(id).value||"").trim();return v||d;}
  var role=gv("clRole",""),company=gv("clCompany","");if(!role||!company)throw new Error("Enter the role and the company above.");
  var ach=inp.split("\n").map(function(x){return x.trim();}).filter(Boolean);
  if(!ach.length)throw new Error("Add at least one achievement line — specifics are what make a cover letter work.");
  var out=[gv("clName","Your Name"),new Date().toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"}),"","Dear "+gv("clManager","Hiring Manager")+",",
  "","I am applying for the "+role+" role at "+company+". I have "+gv("clYears","several")+" years of experience, centred on "+gv("clSkill","my field")+", and the work I am proudest of is specific:",
  "",ach.map(function(a){return "• "+a;}).join("\n"),
  "","I would welcome the chance to talk about how that experience maps to what your team is building. Thank you for your time and consideration.",
  "","Sincerely,",gv("clName","Your Name")];
  return out.join("\n");
 }});
