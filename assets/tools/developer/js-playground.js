/* Stackpile tool: js-playground (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("js-playground",{id:"js-playground",cat:"Developer",name:"JavaScript Playground",desc:"Run JavaScript in a sandboxed frame with its console captured beside the code — console.log, errors and all. Nothing runs in the hub's own page; the frame is rebuilt from scratch on every Run.",
 noInput:true,widget:"jsplay",
 extras:'<label class="f" for="jpCode">JavaScript</label><textarea id="jpCode" spellcheck="false" style="min-height:150px">const rows = [\n  { team: "data", credits: 120.5 },\n  { team: "platform", credits: 98.25 },\n  { team: "data", credits: 30 }\n];\nconst byTeam = {};\nfor (const r of rows) byTeam[r.team] = (byTeam[r.team] || 0) + r.credits;\nconsole.log("credits by team:", byTeam);\nconsole.table(byTeam);</textarea>'
 +'<div class="actions"><button type="button" class="act" id="jpRun">Run</button></div>'
 +'<label class="f">Console</label><iframe class="play-frame" id="jpFrame" sandbox="allow-scripts" title="JavaScript playground output" style="min-height:180px"></iframe>'});
