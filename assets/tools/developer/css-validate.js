/* Stackpile tool: css-validate (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("css-validate",{id:"css-validate",cat:"Developer",name:"CSS Validator",desc:"A structural CSS check that runs entirely here: balanced braces with the offending rule named, declarations missing their colon, properties outside the well-known set (likely typos), duplicate properties inside one rule, and empty rules. It validates structure and spelling, not whether a value is legal for its property — that full grammar check is a server-class job.",
 sample:".card { colour: red; margin 10px; padding: 4px; padding: 8px; }\n.empty { }",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some CSS first.");
   var KNOWN="align-content,align-items,align-self,animation,animation-delay,animation-direction,animation-duration,animation-fill-mode,animation-iteration-count,animation-name,aspect-ratio,backdrop-filter,background,background-attachment,background-clip,background-color,background-image,background-origin,background-position,background-repeat,background-size,border,border-bottom,border-bottom-color,border-bottom-left-radius,border-bottom-right-radius,border-bottom-style,border-bottom-width,border-collapse,border-color,border-image,border-left,border-left-color,border-left-style,border-left-width,border-radius,border-right,border-right-color,border-right-style,border-right-width,border-spacing,border-style,border-top,border-top-color,border-top-left-radius,border-top-right-radius,border-top-style,border-top-width,border-width,bottom,box-shadow,box-sizing,caption-side,clear,clip,clip-path,color,column-count,column-gap,columns,content,counter-increment,counter-reset,cursor,direction,display,empty-cells,filter,flex,flex-basis,flex-direction,flex-flow,flex-grow,flex-shrink,flex-wrap,float,font,font-family,font-feature-settings,font-size,font-size-adjust,font-stretch,font-style,font-variant,font-weight,gap,grid,grid-area,grid-auto-columns,grid-auto-flow,grid-auto-rows,grid-column,grid-column-end,grid-column-start,grid-row,grid-row-end,grid-row-start,grid-template,grid-template-areas,grid-template-columns,grid-template-rows,height,inset,inset-block,inset-inline,justify-content,justify-items,justify-self,left,letter-spacing,line-height,list-style,list-style-image,list-style-position,list-style-type,margin,margin-bottom,margin-left,margin-right,margin-top,max-height,max-width,min-height,min-width,object-fit,object-position,opacity,order,outline,outline-color,outline-offset,outline-style,outline-width,overflow,overflow-wrap,overflow-x,overflow-y,padding,padding-bottom,padding-left,padding-right,padding-top,place-content,place-items,place-self,pointer-events,position,quotes,resize,right,row-gap,table-layout,text-align,text-decoration,text-decoration-color,text-decoration-line,text-indent,text-overflow,text-shadow,text-transform,top,transform,transform-origin,transition,transition-delay,transition-duration,transition-property,transition-timing-function,unicode-bidi,user-select,vertical-align,visibility,white-space,width,word-break,word-spacing,word-wrap,z-index".split(",");
   var knownSet={};KNOWN.forEach(function(p){knownSet[p]=1;});
   var css=inp.replace(/\/\*[\s\S]*?\*\//g,"");
   var issues=[],rules=0,declarations=0;
   var depth=0;
   for(var i=0;i<css.length;i++){if(css.charAt(i)==="{")depth++;if(css.charAt(i)==="}")depth--;if(depth<0){issues.push("A closing brace appears before its opening one (near character "+i+").");depth=0;}}
   if(depth>0)issues.push(depth+" unclosed '{' — a rule is missing its closing brace.");
   if(depth<0)issues.push("More '}' than '{' — an extra closing brace somewhere.");
   var blocks=css.match(/([^{}]+)\{([^{}]*)\}/g)||[];
   blocks.forEach(function(block){
     var sel=block.slice(0,block.indexOf("{")).trim().replace(/\s+/g," ");
     var body=block.slice(block.indexOf("{")+1,-1).trim();
     rules++;
     if(!body){issues.push("Empty rule: "+sel);return;}
     var seen={};
     body.split(";").forEach(function(decl){
       var d=decl.trim();if(!d)return;
       declarations++;
       var ci=d.indexOf(":");
       if(ci<0){issues.push(sel+": declaration '"+d+"' has no ':' — invalid.");return;}
       var prop=d.slice(0,ci).trim().toLowerCase();
       if(prop.indexOf("--")===0)return;
       if(prop.charAt(0)==="-")return;
       if(!knownSet[prop])issues.push(sel+": unknown property '"+prop+"' — a typo, or a property this checker does not know.");
       if(seen[prop])issues.push(sel+": property '"+prop+"' declared twice — the later one wins.");
       seen[prop]=1;
       if(!d.slice(ci+1).trim())issues.push(sel+": property '"+prop+"' has an empty value.");
     });
   });
   if(!rules&&depth===0)issues.push("No complete rules found — is this CSS, or a fragment?");
   var head=issues.length?("Found "+issues.length+" issue(s) across "+rules+" rule(s), "+declarations+" declaration(s):"):("✓ No structural issues — "+rules+" rule(s), "+declarations+" declaration(s) checked.");
   return head+(issues.length?"\n\n"+issues.map(function(x){return "• "+x;}).join("\n"):"");
 }});
