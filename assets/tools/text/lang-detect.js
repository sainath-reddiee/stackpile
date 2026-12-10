/* Stackpile tool: lang-detect (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("lang-detect",{id:"lang-detect",cat:"Text",name:"Language Detector",desc:"Paste text in any language and this names it — script detection for Telugu, Hindi, Tamil, Bengali, Arabic, Hebrew, Greek, Cyrillic, Chinese, Japanese, Korean and Thai, plus stopword scoring for 12 Latin-script languages. Runs entirely on-device; short or mixed texts are honestly labelled low-confidence.",
 sample:"El zorro marrón rápido salta sobre el perro perezoso, y luego corre hacia el bosque con el viento de la mañana.",
 run:function(inp){
   var s=inp.trim();
   if(s.length<3)throw new Error("Paste at least a few words of text first.");
   var letters=0,scripts={};
   var RANGES=[["Telugu",/[\u0C00-\u0C7F]/],["Tamil",/[\u0B80-\u0BFF]/],["Bengali",/[\u0980-\u09FF]/],["Devanagari (Hindi / Marathi)",/[\u0900-\u097F]/],["Arabic (Arabic / Urdu / Persian)",/[\u0600-\u06FF]/],["Hebrew",/[\u0590-\u05FF]/],["Greek",/[\u0370-\u03FF]/],["Cyrillic",/[\u0400-\u04FF]/],["Han (Chinese / Japanese kanji)",/[\u4E00-\u9FFF]/],["Hiragana (Japanese)",/[\u3040-\u309F]/],["Katakana (Japanese)",/[\u30A0-\u30FF]/],["Hangul (Korean)",/[\uAC00-\uD7AF]/],["Thai",/[\u0E00-\u0E7F]/]];
   for(var i=0;i<s.length;i++){var ch=s[i];if(/\p{L}/u.test(ch)){letters++;for(var r=0;r<RANGES.length;r++){if(RANGES[r][1].test(ch)){scripts[RANGES[r][0]]=(scripts[RANGES[r][0]]||0)+1;break;}}}}
   if(!letters)throw new Error("No letters found in that text — paste words, not just numbers or symbols.");
   var out=[];
   var bestScript=null,bestCount=0;
   Object.keys(scripts).forEach(function(k){if(scripts[k]>bestCount){bestCount=scripts[k];bestScript=k;}});
   if(bestScript&&bestCount/letters>=0.3){
     var lang=bestScript;
     if(bestScript.indexOf("Hiragana")===0||bestScript.indexOf("Katakana")===0)lang="Japanese";
     if(bestScript==="Han (Chinese / Japanese kanji)")lang=(scripts["Hiragana (Japanese)"]||scripts["Katakana (Japanese)"])?"Japanese":"Chinese (Simplified script assumed)";
     var cyrNote="";
     if(bestScript==="Cyrillic"){
       var low=" "+s.toLowerCase()+" ";
       var uk=(low.match(/ (і|ї|є|що|це|як|він|вона|для|від|при|між|через) /g)||[]).length;
       var ru=(low.match(/ (что|это|как|он|она|для|от|при|между|через|который|также) /g)||[]).length;
       lang=uk>ru?"Ukrainian (Cyrillic script)":"Russian (Cyrillic script)";cyrNote=" (picked over the other Cyrillic language by stopwords)";
     }
     out.push("Detected language: "+lang+cyrNote);
     out.push("Confidence: high — "+Math.round(bestCount/letters*100)+"% of the letters are in the "+bestScript+" script.");
     out.push("Letters counted: "+letters+" of "+s.length+" characters.");
     out.push("","How it works: every letter is matched against the Unicode script ranges above; a script covering 30%+ of the letters decides it. Latin-script text is scored by stopwords instead (try English, Spanish, French, German, Italian, Portuguese, Dutch, Swedish, Turkish, Indonesian, Polish or Romanian).");
     return out.join("\n");
   }
   var words=s.toLowerCase().replace(/[^\p{L}\s']/gu," ").split(/\s+/).filter(Boolean);
   if(words.length<3)return "Not enough Latin-script words to score — paste at least a full sentence.\nLetters counted: "+letters+". A non-Latin script below 30% also lands here, so mixed-script text reads as low-confidence by design.";
   var STOP={
     "English":["the","of","and","a","to","in","is","you","that","it","he","was","for","on","are","with","as","i","his","they","be","at","one","have","this","from","or","had","by","word","but","not","what","all","were","we","when","your","can","said","there","use","an","each","which"],
     "Spanish":["el","la","de","que","y","en","un","una","los","las","del","se","su","es","por","con","no","me","lo","le","al","las","más","pero","sus","ya","o","este","esta","como","le","si","sin","sobre","también","cuando","muy","hasta","desde","donde","quien"],
     "French":["le","la","de","des","et","à","un","une","du","est","je","tu","il","nous","vous","ils","ce","dans","que","qui","sur","plus","pas","pour","au","aux","avec","ce","en","on","être","avoir","faire","comme","mais","ou","tout","son","sa","ses","lui","elle"],
     "German":["der","die","und","in","den","von","zu","das","mit","sich","des","auf","für","ist","im","dem","nicht","ein","eine","als","auch","es","an","werden","aus","er","hat","dass","sie","nach","wird","bei","einer","um","am","sind","noch","wie","einem","über","einen"],
     "Italian":["il","di","che","e","la","per","un","una","in","con","del","sono","le","è","i","dei","gli","delle","da","lo","ci","come","ma","questo","questa","anche","essere","alla","nel","nella","suo","sua","noi","loro","dove","quando","molto","senza"],
     "Portuguese":["o","a","de","e","do","da","em","um","uma","para","com","não","os","as","dos","das","se","por","que","mais","como","ao","ele","ela","das","seu","sua","ou","quando","muito","já","eu","também","só","pelo","pela","isso","entre"],
     "Dutch":["de","het","een","van","ik","te","dat","die","in","is","zijn","het","op","met","voor","hij","niet","aan","tot","er","ook","maar","als","bij","om","dit","deze","mijn","zijn","nog","naar","hebben","hoe","wel","waar","kunnen","zou","wie"],
     "Swedish":["och","det","att","i","en","jag","hon","som","han","på","den","för","av","till","är","var","de","inte","har","du","men","med","ett","om","sig","så","till","från","efter","om","över","under","när","bara","också","utan","skulle","vill"],
     "Turkish":["bir","ve","de","da","bu","ile","için","çok","en","o","ne","gibi","daha","ama","kadar","sonra","önce","şey","zaman","nasıl","niçin","her","şu","ki","ise","olan","olarak","olan","göre","ya","hem","vardır","yoktur","ben","sen","biz","siz"],
     "Indonesian":["yang","dan","di","ke","dari","ini","itu","untuk","pada","adalah","dengan","tidak","akan","atau","juga","saya","kamu","dia","mereka","kita","dalam","bisa","ada","telah","lebih","sudah","karena","oleh","sebagai","bahwa","jika","saat","para"],
     "Polish":["i","w","z","nie","na","do","to","się","że","jest","jak","ale","po","tak","co","tym","już","dla","jego","od","roku","był","ich","też","może","jeszcze","przy","bardzo","wie","mnie","sobie","go","mi","nad","pod","lub"],
     "Romanian":["și","în","la","de","un","o","pe","cu","nu","a","este","sunt","pentru","mai","din","care","acest","aceasta","după","prin","dacă","dar","sau","lui","ei","ele","noi","voi","se","ce","că","cum","când","unde","foarte","mult","fără"]
   };
   var diac={"Spanish":/[ñ¿¡]/,"Portuguese":/[ãõç]/,"Turkish":/[ğış]/,"Romanian":/[ăâîșț]/,"Polish":/[łąężźćńś]/,"German":/[ß]/,"French":/[œ]/};
   var scores=[];
   Object.keys(STOP).forEach(function(name){
     var set={};STOP[name].forEach(function(w){set[w]=1;});
     var hit=0;words.forEach(function(w){if(set[w])hit++;});
     var sc=hit/words.length;
     if(diac[name]&&diac[name].test(s))sc+=0.04;
     scores.push([name,hit,sc]);
   });
   scores.sort(function(a,b){return b[2]-a[2];});
   var top=scores[0];
   if(top[1]===0)return "No stopword match in any of the 12 Latin-script languages scored (English, Spanish, French, German, Italian, Portuguese, Dutch, Swedish, Turkish, Indonesian, Polish, Romanian).\nThe text may be a language outside that set, very short, or mostly names and numbers.\nLetters counted: "+letters+".";
   var conf=top[2]>=0.25?"high":(top[2]>=0.12?"medium":"low");
   out.push("Detected language: "+top[0]);
   out.push("Confidence: "+conf+" — "+top[1]+" of "+words.length+" words are common "+top[0]+" stopwords ("+Math.round(top[2]*100)+"% match).");
   out.push("","Runner-up scores:");
   scores.slice(0,4).forEach(function(sc){out.push("  "+sc[0]+": "+sc[1]+" stopword hits ("+Math.round(sc[2]*100)+"%)");});
   out.push("","How it works: Latin-script languages share one alphabet, so the detector scores the text's most frequent function words (the, el, der, le…) against built-in lists for 12 languages, with a small bonus for signature letters like ñ, ã, ğ or ą. Short texts and heavy name-dropping lower the confidence — it says so rather than guessing silently.");
   return out.join("\n");
 }});
