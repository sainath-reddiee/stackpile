/* Stackpile tool: rule72 (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("rule72",{id:"rule72",cat:"Business & Finance",name:"Rule of 72 Calculator",desc:"72 ÷ rate = years for money to double. Also the inverse: the rate you need to double in N years.",sample:"",
 extras:'<div class="row"><div><label class="f" for="r72R">Annual return (%)</label><input type="number" id="r72R" value="12" step="0.1"></div><div><label class="f" for="r72Y">…or years to double</label><input type="number" id="r72Y" value="6" step="0.1"></div></div>',
 noInput:true,
 run:function(){var R=parseFloat($("r72R").value)||0,Y=parseFloat($("r72Y").value)||0;var out=[];if(R>0)out.push("At "+R+"% a year, money doubles in ~"+(72/R).toFixed(1)+" years (exact: "+(Math.log(2)/Math.log(1+R/100)).toFixed(1)+").");if(Y>0)out.push("To double in "+Y+" years you need ~"+(72/Y).toFixed(1)+"% a year (exact: "+((Math.pow(2,1/Y)-1)*100).toFixed(1)+"% ).");out.push("","Quick table: 4% → 18 yrs · 6% → 12 yrs · 8% → 9 yrs · 10% → 7.2 yrs · 12% → 6 yrs · 15% → 4.8 yrs");return out.join("\n");}});
