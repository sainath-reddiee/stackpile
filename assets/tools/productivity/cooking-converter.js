/* Stackpile tool: cooking-converter (Productivity). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cooking-converter",{id:"cooking-converter",cat:"Productivity",name:"Cooking Measurement Converter",desc:"Convert cups, tablespoons, millilitres, grams and ounces for the kitchen, with the maths shown. Weight to volume uses the ingredient you pick.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ccAmt">Amount</label><input type="number" id="ccAmt" value="1" step="any"></div><div><label class="f" for="ccFrom">From</label><select id="ccFrom"><option value="cup">Cup</option><option value="tbsp">Tablespoon</option><option value="tsp">Teaspoon</option><option value="ml">Millilitre (ml)</option><option value="l">Litre (l)</option><option value="g">Gram (g)</option><option value="kg">Kilogram (kg)</option><option value="oz">Ounce (oz)</option><option value="lb">Pound (lb)</option></select></div><div><label class="f" for="ccTo">To</label><select id="ccTo"><option value="ml">Millilitre (ml)</option><option value="cup">Cup</option><option value="tbsp">Tablespoon</option><option value="tsp">Teaspoon</option><option value="l">Litre (l)</option><option value="g">Gram (g)</option><option value="kg">Kilogram (kg)</option><option value="oz">Ounce (oz)</option><option value="lb">Pound (lb)</option></select></div><div><label class="f" for="ccIng">Ingredient (weight to volume only)</label><select id="ccIng"><option value="water">Water</option><option value="milk">Milk</option><option value="flour">Flour</option><option value="sugar">Sugar</option><option value="butter">Butter</option><option value="honey">Honey</option><option value="oil">Oil</option></select></div></div>',
 noInput:true,
 run:function(){
   var amt=parseFloat($("ccAmt").value);
   var from=($("ccFrom")&&$("ccFrom").value)||"cup",to=($("ccTo")&&$("ccTo").value)||"ml";
   var ing=($("ccIng")&&$("ccIng").value)||"water";
   if(!(amt>0))throw new Error("Enter an amount above zero.");
   var vol={tsp:5,tbsp:15,cup:240,ml:1,l:1000}; /* ml per unit */
   var wt={g:1,kg:1000,oz:28.3495,lb:453.592}; /* grams per unit */
   var dens={water:1,milk:1.03,flour:0.55,sugar:0.85,butter:0.96,honey:1.42,oil:0.92}; /* grams per ml */
   function r(x){return Math.round(x*100)/100;}
   function f(x){return String(r(x));}
   var fromVol=vol[from],toVol=vol[to],fromWt=wt[from],toWt=wt[to];
   if(from===to)return ["Answer: "+f(amt)+" "+from+" = "+f(amt)+" "+to,"Nothing to convert: the units are the same."].join("\n");
   if(fromVol&&toVol){
     var ml=amt*fromVol,res=ml/toVol;
     return ["Formula: "+f(amt)+" "+from+" x "+f(fromVol)+" ml per "+from+" = "+f(ml)+" ml, then / "+f(toVol)+" ml per "+to+"","Working: "+f(amt)+" x "+f(fromVol)+" = "+f(ml)+" ml; "+f(ml)+" / "+f(toVol)+" = "+f(res),"Answer: "+f(amt)+" "+from+" = "+f(res)+" "+to].join("\n");
   }
   if(fromWt&&toWt){
     var g=amt*fromWt,res2=g/toWt;
     return ["Formula: "+f(amt)+" "+from+" x "+f(fromWt)+" g per "+from+" = "+f(g)+" g, then / "+f(toWt)+" g per "+to+"","Working: "+f(amt)+" x "+f(fromWt)+" = "+f(g)+" g; "+f(g)+" / "+f(toWt)+" = "+f(res2),"Answer: "+f(amt)+" "+from+" = "+f(res2)+" "+to].join("\n");
   }
   var d=dens[ing];
   if(fromVol&&toWt){
     var grams=amt*fromVol*d,res3=grams/toWt;
     return ["Ingredient: "+ing+" ("+d+" g per ml)","Step 1 (volume to weight): "+f(amt)+" "+from+" x "+f(fromVol)+" ml per "+from+" x "+d+" g per ml = "+f(grams)+" g","Step 2 (weight to weight): "+f(grams)+" g / "+f(toWt)+" g per "+to+" = "+f(res3)+" "+to,"Answer: "+f(amt)+" "+from+" of "+ing+" = "+f(res3)+" "+to].join("\n");
   }
   var ml2=amt*fromWt/d,res4=ml2/toVol;
   return ["Ingredient: "+ing+" ("+d+" g per ml)","Step 1 (weight to volume): "+f(amt)+" "+from+" x "+f(fromWt)+" g per "+from+" / "+d+" g per ml = "+f(ml2)+" ml","Step 2 (volume to volume): "+f(ml2)+" ml / "+f(toVol)+" ml per "+to+" = "+f(res4)+" "+to,"Answer: "+f(amt)+" "+from+" of "+ing+" = "+f(res4)+" "+to].join("\n");
 }});
