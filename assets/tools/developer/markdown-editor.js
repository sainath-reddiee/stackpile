/* Stackpile tool: markdown-editor (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("markdown-editor",{id:"markdown-editor",cat:"Developer",name:"Markdown Editor & Preview",desc:"Write Markdown in the input box and watch the rendered preview update live above it — headings, tables, code blocks, lists, quotes and links. Run copies the generated HTML into the output box.",widget:"markdown",
 sample:"# Release notes\n\nThe **December** build ships:\n\n- Kokoro neural speech, on-device\n- A new dashboard layout\n- `audio-trim` and friends\n\n> Everything still runs in your browser.\n\n| Area | Status |\n| --- | --- |\n| PDF | Done |\n| Media | Done |",
 extras:'<label class="f">Live preview</label><div class="md-preview" id="mdPrev"></div>',
 run:function(inp){if(!inp||!inp.trim())throw new Error("Write some Markdown in the input box first.");return mdToHtml(inp);}});
