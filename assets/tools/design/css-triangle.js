/* Stackpile tool: css-triangle (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("css-triangle",{id:"css-triangle",cat:"Design",name:"CSS Triangle Generator",desc:"The border-trick triangle in pure CSS — pick a direction, size and colour, get the exact snippet for carets, speech-bubble tails and arrows.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ctDir">Direction (the way it points)</label><select id="ctDir"><option value="up">Up</option><option value="down">Down</option><option value="left">Left</option><option value="right">Right</option></select></div><div><label class="f" for="ctSize">Size (px — half the base, and the height)</label><input type="number" id="ctSize" value="24" min="4" max="200"></div><div><label class="f" for="ctColor">Colour (hex)</label><input type="text" id="ctColor" value="#E4572E"></div></div>',
 noInput:true,
 run:function(){
  var dir=($("ctDir")&&$("ctDir").value)||"up";
  var size=Math.max(4,Math.min(200,parseInt(($("ctSize")&&$("ctSize").value)||"24",10)||24));
  var color=(($("ctColor")&&$("ctColor").value)||"").trim();
  if(!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color))throw new Error("Enter a hex colour like #E4572E.");
  var t=""+size+"px solid transparent",c=""+size+"px solid "+color,lines;
  if(dir==="up")lines=["  border-left: "+t+";","  border-right: "+t+";","  border-bottom: "+c+";"];
  else if(dir==="down")lines=["  border-left: "+t+";","  border-right: "+t+";","  border-top: "+c+";"];
  else if(dir==="left")lines=["  border-top: "+t+";","  border-bottom: "+t+";","  border-right: "+c+";"];
  else lines=["  border-top: "+t+";","  border-bottom: "+t+";","  border-left: "+c+";"];
  return [".triangle {","  width: 0;","  height: 0;"].concat(lines).concat(["}","","A "+(size*2)+"px-wide, "+size+"px-tall triangle pointing "+dir+". Put the class on an empty element; for a speech-bubble tail, position it absolutely against the bubble's edge."]).join("\n");
 }});
