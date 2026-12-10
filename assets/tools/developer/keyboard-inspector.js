/* Stackpile tool: keyboard-inspector (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("keyboard-inspector",{id:"keyboard-inspector",cat:"Developer",name:"Keyboard Inspector",desc:"Press any key and see exactly what the browser reports: key, code, legacy keyCode, modifier state and repeat — for shortcut handling, game controls and 'why doesn't my handler fire?' debugging.",
 noInput:true,widget:"kbinspect",
 extras:'<div class="kbd-stage" id="kbStage" tabindex="0"><div class="kbd-big" id="kbBig">Click here, then press a key</div><div style="color:var(--ink-2);font-size:.88rem">The stage captures keydown / keyup while it has focus.</div></div>'
 +'<div class="kbd-grid" id="kbGrid">'
 +'<div class="kbd-cell"><b>key</b><span id="kbKey">—</span></div>'
 +'<div class="kbd-cell"><b>code</b><span id="kbCode">—</span></div>'
 +'<div class="kbd-cell"><b>keyCode (legacy)</b><span id="kbKeyCode">—</span></div>'
 +'<div class="kbd-cell"><b>modifiers</b><span id="kbMods">—</span></div>'
 +'<div class="kbd-cell"><b>location</b><span id="kbLoc">—</span></div>'
 +'<div class="kbd-cell"><b>repeat</b><span id="kbRepeat">—</span></div></div>'
 +'<div class="wbox"><b>Last 8 keys</b><div id="kbHist" class="mono" style="font-size:.88rem;margin-top:6px">Nothing yet.</div></div>'});
