/* Stackpile tool: neobrutalism (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("neobrutalism",{id:"neobrutalism",cat:"Design",name:"Neo-Brutalism CSS Generator",desc:"The thick-border, hard-shadow style this hub itself wears: pick an accent and a shadow offset and get card, button and input CSS with hover/active states that press the shadow down instead of fading it.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="nbColor">Accent colour</label><input type="color" id="nbColor" value="#f2517c"></div><div><label class="f" for="nbShadow">Shadow offset (px)</label><input type="number" id="nbShadow" value="5" min="2" max="12"></div><div><label class="f" for="nbBorder">Border width (px)</label><input type="number" id="nbBorder" value="2" min="1" max="5"></div></div><div id="nbPrev" style="border-radius:14px;padding:22px;background:var(--panel)"></div>',
 run:function(){
   var col=($("nbColor")&&$("nbColor").value)||"#f2517c";
   var sh=parseInt(($("nbShadow")&&$("nbShadow").value)||"5",10)||5;
   var bw=parseInt(($("nbBorder")&&$("nbBorder").value)||"2",10)||2;
   var ink="#26190e";
   var prev=$("nbPrev");
   if(prev)prev.innerHTML='<div style="background:#fffdf7;border:'+bw+'px solid '+ink+';border-radius:16px;box-shadow:'+sh+'px '+sh+'px 0 '+ink+';padding:16px;max-width:340px"><b style="display:block;margin-bottom:6px">Card title</b><span style="font-size:.9rem">A neo-brutalist card: hard shadow, no blur, no apology.</span><div style="margin-top:12px"><span style="display:inline-block;background:'+col+';color:#fff;border:'+bw+'px solid '+ink+';border-radius:999px;padding:7px 16px;font-weight:700;box-shadow:3px 3px 0 '+ink+'">Button</span></div></div>';
   return [".nb-card { background: #fffdf7; border: "+bw+"px solid "+ink+"; border-radius: 16px; box-shadow: "+sh+"px "+sh+"px 0 "+ink+"; padding: 20px; }",
     ".nb-btn { background: "+col+"; color: #fff; border: "+bw+"px solid "+ink+"; border-radius: 999px; padding: 9px 20px; font-weight: 700; box-shadow: 3px 3px 0 "+ink+"; cursor: pointer; transition: transform .08s, box-shadow .08s; }",
     ".nb-btn:hover { transform: translate(-1px,-1px); box-shadow: 4px 4px 0 "+ink+"; }",
     ".nb-btn:active { transform: translate(2px,2px); box-shadow: 1px 1px 0 "+ink+"; }",
     ".nb-input { background: #fff; border: "+bw+"px solid "+ink+"; border-radius: 12px; padding: 10px 14px; box-shadow: inset 2px 2px 0 rgba(38,25,14,.08); }",
     ".nb-input:focus { outline: 3px solid "+col+"; outline-offset: 1px; }"].join("\n");
 }});
