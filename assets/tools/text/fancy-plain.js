/* Stackpile tool: fancy-plain (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("fancy-plain",{id:"fancy-plain",cat:"Text",name:"Fancy Text to Plain Text",desc:"Turn Unicode-styled text (𝐛𝐨𝐥𝐝, 𝓈𝒸𝓇𝒾𝓅𝓉, Ⓑⓤⓑⓑⓛⓔ, sᴍᴀʟʟ ᴄᴀᴘs, strikethrough and upside-down pastes from social posts) back into ordinary letters you can search, sort and paste into a spreadsheet.",
 sample:"𝐃𝐚𝐭𝐚 𝐄𝐧𝐠𝐢𝐧𝐞𝐞𝐫 — 𝒽𝒾𝓇𝒾𝓃ℊ 𝓃ℴ𝓌",
 run:function(inp){
   var smallCapsMap={"ᴀ":"a","ʙ":"b","ᴄ":"c","ᴅ":"d","ᴇ":"e","ꜰ":"f","ɢ":"g","ʜ":"h","ɪ":"i","ᴊ":"j","ᴋ":"k","ʟ":"l","ᴍ":"m","ɴ":"n","ᴏ":"o","ᴘ":"p","ǫ":"q","ʀ":"r","ᴛ":"t","ᴜ":"u","ᴠ":"v","ᴡ":"w","ʏ":"y","ᴢ":"z"};
   var scriptExceptions={"ℬ":"B","ℰ":"E","ℱ":"F","ℋ":"H","ℐ":"I","ℒ":"L","ℳ":"M","ℛ":"R","ℯ":"e","ℊ":"g","ℴ":"o"};
   var out="";
   for(var ch of inp){
     var cp=ch.codePointAt(0);
     if(cp===0x336){continue;}
     if(scriptExceptions[ch]){out+=scriptExceptions[ch];continue;}
     if(smallCapsMap[ch]){out+=smallCapsMap[ch];continue;}
     if(cp>=0x1D400&&cp<=0x1D7CB){
       var rel=-1,kind="";
       var blocks=[[0x1D400,0x1D419,"A"],[0x1D41A,0x1D433,"a"],[0x1D434,0x1D44D,"A"],[0x1D44E,0x1D467,"a"],[0x1D468,0x1D481,"A"],[0x1D482,0x1D49B,"a"],[0x1D49C,0x1D4B5,"A"],[0x1D4B6,0x1D4CF,"a"],[0x1D4D0,0x1D4E9,"A"],[0x1D4EA,0x1D503,"a"],[0x1D504,0x1D51D,"A"],[0x1D51E,0x1D537,"a"],[0x1D538,0x1D551,"A"],[0x1D552,0x1D56B,"a"],[0x1D56C,0x1D585,"A"],[0x1D586,0x1D59F,"a"],[0x1D5A0,0x1D5B9,"A"],[0x1D5BA,0x1D5D3,"a"],[0x1D5D4,0x1D5ED,"A"],[0x1D5EE,0x1D607,"a"],[0x1D608,0x1D621,"A"],[0x1D622,0x1D63B,"a"],[0x1D63C,0x1D655,"A"],[0x1D656,0x1D66F,"a"],[0x1D670,0x1D689,"A"],[0x1D68A,0x1D6A3,"a"]];
       for(var bi=0;bi<blocks.length;bi++){if(cp>=blocks[bi][0]&&cp<=blocks[bi][1]){rel=cp-blocks[bi][0];kind=blocks[bi][2];break;}}
       if(rel>=0){out+=String.fromCharCode((kind==="A"?65:97)+rel);continue;}
     }
     if(cp>=0x1D7CE&&cp<=0x1D7FF){out+=String((cp-0x1D7CE)%10);continue;}
     if(cp>=0x24B6&&cp<=0x24CF){out+=String.fromCharCode(65+(cp-0x24B6));continue;}
     if(cp>=0x24D0&&cp<=0x24E9){out+=String.fromCharCode(97+(cp-0x24D0));continue;}
     if(cp>=0x2460&&cp<=0x2468){out+=String(cp-0x2460+1);continue;}
     if(cp===0x24EA){out+="0";continue;}
     out+=ch;
   }
   return out+"\n\n(Styled characters mapped back to plain ASCII; anything without a plain equivalent is left as it was.)";
 }});
