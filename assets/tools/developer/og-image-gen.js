/* Stackpile tool: og-image-gen (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("og-image-gen",{id:"og-image-gen",cat:"Developer",name:"Open Graph Image Generator",desc:"Make the 1200×630 social-share image every page needs: title, subtitle and site name on a branded card, exported as a real PNG at full size. Drawn locally on canvas.",
 noInput:true,widget:"ogimg",
 extras:'<div class="sf-row"><div style="flex:1;min-width:220px"><label class="f" for="ogTitle">Title</label><input type="text" id="ogTitle" value="Snowflake cost, explained in credits"></div><div style="flex:1;min-width:200px"><label class="f" for="ogSub">Subtitle</label><input type="text" id="ogSub" value="What a credit buys on each edition — and where the waste hides."></div></div>'
 +'<div class="sf-row"><div style="flex:1;min-width:180px"><label class="f" for="ogSite">Site / brand line</label><input type="text" id="ogSite" value="dataengineerhub.blog"></div><div><label class="f" for="ogTheme">Theme</label><select id="ogTheme"><option value="cream">Cream</option><option value="dark">Dark</option><option value="teal">Teal</option><option value="pink">Pink</option></select></div></div>'
 +'<div class="actions"><button type="button" class="act" id="ogRender">Render 1200×630 PNG</button></div>'
 +'<div class="wbox"><canvas id="ogCanvas" width="1200" height="630"></canvas></div>'});
