/* Stackpile tool: batch-rename-zip (Files). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("batch-rename-zip",{id:"batch-rename-zip",cat:"Files",name:"Batch Rename (Real Files → ZIP)",desc:"The rename, actually applied: choose files, give a pattern like photo-{n}.jpg ({n} is a padded counter), and download a ZIP holding renamed copies — originals untouched on disk. The Rename Plan tool is the dry-run sibling; this one does it.",
 special:"file",fileMultiple:true,fileAccept:"",
 fileOpts:'<div class="row"><div><label class="f" for="brPattern">Name pattern ({n} = counter, {name} = original name)</label><input type="text" id="brPattern" value="photo-{n}"></div><div><label class="f" for="brStart">Counter starts at</label><input type="number" id="brStart" value="1" min="0"></div></div>',sample:""});
