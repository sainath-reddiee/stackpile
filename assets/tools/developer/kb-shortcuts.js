/* Stackpile tool: kb-shortcuts (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("kb-shortcuts",{id:"kb-shortcuts",cat:"Developer",name:"Keyboard Shortcuts Reference",desc:"The shortcuts that pay rent daily — VS Code, the browser, and the terminal — searchable by action. Type to filter ('palette', 'tab', 'kill'), or leave empty for the whole sheet.",
 sample:"",
 run:function(inp){
   var rows=[
["Ctrl+Shift+P","VS Code","Command palette — every command, searchable. The one shortcut to rule them all."],
["Ctrl+P","VS Code","Quick-open a file by name; type @ for symbols, : for line number."],
["Ctrl+D","VS Code","Select the next occurrence of the current word — poor-man's multi-cursor rename."],
["Alt+Click","VS Code","Add another cursor. Edits happen in all of them at once."],
["Ctrl+Shift+L","VS Code","Select every occurrence of the current word in the file."],
["Ctrl+/","VS Code","Toggle comment on the selection — every editor, every language."],
["Ctrl+Shift+F","VS Code","Search across the whole workspace. Ctrl+Shift+H is replace across files."],
["Ctrl+`","VS Code","Toggle the integrated terminal."],
["Ctrl+B","VS Code","Toggle the sidebar — reclaim the screen for code."],
["Ctrl+G","VS Code","Go to line number."],
["F12 / Alt+F12","VS Code","Go to definition / peek definition without leaving the file."],
["Shift+Alt+F","VS Code","Format the document with the configured formatter."],
["Ctrl+T","Browser","Reopen the last closed tab. Press again for the one before. Works in every major browser."],
["Ctrl+Shift+T","Browser","(Same as Ctrl+T in most browsers — reopen closed tab.)"],
["Ctrl+L","Browser","Jump to the address bar and select the URL."],
["Ctrl+Tab / Ctrl+PageDown","Browser","Next tab. Ctrl+Shift+Tab goes the other way."],
["Ctrl+W","Browser","Close the current tab. Ctrl+Shift+W closes the window."],
["Ctrl+Shift+N","Browser","New private/incognito window (Chrome/Edge); Firefox uses Ctrl+Shift+P."],
["Ctrl+Shift+J","Browser","Open the developer console directly (Chrome/Edge)."],
["Ctrl+R / F5","Browser","Reload. Ctrl+Shift+R reloads ignoring the cache — the 'is it just cache?' test."],
["Ctrl+A / Ctrl+E","Terminal","Start of line / end of line. The pair you will use a hundred times a day."],
["Ctrl+U / Ctrl+K","Terminal","Delete from cursor to start / to end of line."],
["Ctrl+W","Terminal","Delete the word before the cursor."],
["Ctrl+R","Terminal","Reverse-search history — start typing the command you half-remember."],
["Ctrl+L","Terminal","Clear the screen (keeps the scrollback in most terminals)."],
["Ctrl+C / Ctrl+Z","Terminal","Interrupt the running command / suspend it (fg brings it back, bg backgrounds it)."],
["Ctrl+D","Terminal","End of input / log out of an empty prompt. In Python and psql it exits the REPL."],
["Alt+B / Alt+F","Terminal","Move back / forward one word — faster than arrow-key tunnelling."],
["!!","Terminal","Not a shortcut but typed constantly: re-runs the last command. sudo !! is the classic."],
["Ctrl+Shift+C / Ctrl+Shift+V","Terminal","Copy / paste in most Linux terminals (plain Ctrl+C is interrupt)."]];
   var q=inp.trim().toLowerCase();
   var hits=rows.filter(function(r){return !q||(r[0]+" "+r[1]+" "+r[2]).toLowerCase().indexOf(q)>=0;});
   if(!hits.length)throw new Error("No shortcut matches '"+inp.trim()+"' — try 'tab', 'cursor', 'history' or 'terminal'.");
   return hits.map(function(r){return r[0]+"\n  ["+r[1]+"] "+r[2];}).join("\n\n")+"\n\n"+hits.length+" of "+rows.length+" shortcuts shown. (Ctrl = Cmd on macOS for the editor and browser rows.)";
 }});
