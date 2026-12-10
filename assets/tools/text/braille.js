/* Stackpile tool: braille (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("braille",{id:"braille",cat:"Text",name:"Braille Translator",desc:"Convert text to Unicode Braille patterns (English grade-1: letters, digits with the number sign, common punctuation) and back again — for learning the cell patterns, checking signage text, and accessibility demos.",
 sample:"Hello 123",
 run:function(inp){
  var L={a:"⠁",b:"⠃",c:"⠉",d:"⠙",e:"⠑",f:"⠋",g:"⠛",h:"⠓",i:"⠊",j:"⠚",k:"⠅",l:"⠇",m:"⠍",n:"⠝",o:"⠕",p:"⠏",q:"⠟",r:"⠗",s:"⠎",t:"⠞",u:"⠥",v:"⠧",w:"⠺",x:"⠭",y:"⠽",z:"⠵"};
  var P={".":"⠲",",":"⠂","?":"⠦","!":"⠖","'":"⠄","-":"⠤",":":"⠒",";":"⠆"};
  var s=(inp||"").trim();if(!s)throw new Error("Type some text, or paste Braille patterns to decode.");
  if(/[⠀-⣿]/.test(s)){
    var rev={};Object.keys(L).forEach(function(k){rev[L[k]]=k;});Object.keys(P).forEach(function(k){rev[P[k]]=k;});
    var num=false,out="";
    for(var i=0;i<s.length;i++){var ch=s[i];
      if(ch==="⠼"){num=true;out+="";continue;}
      if(ch===" "){num=false;out+=" ";continue;}
      if(num&&rev[ch]&&"abcdefghij".indexOf(rev[ch])>=0){out+=String("abcdefghij".indexOf(rev[ch])+1)%10;continue;}
      num=false;out+=rev[ch]||ch;
    }
    return out;
  }
  var enc="",inNum=false;
  for(var j=0;j<s.length;j++){var c=s[j],lc=c.toLowerCase();
    if(/[0-9]/.test(c)){if(!inNum){enc+="⠼";inNum=true;}enc+=L["abcdefghij"[c==="0"?9:+c-1]];continue;}
    inNum=false;
    if(L[lc]){if(c!==lc)enc+="⠠";enc+=L[lc];}
    else if(P[c])enc+=P[c];
    else enc+=c;
  }
  return enc+"\n\n⠠ is the capital sign (one letter follows), ⠼ is the number sign (digits follow as a–j). Grade-1 (uncontracted) only — real signage and books use grade-2 contractions.";
 }});
