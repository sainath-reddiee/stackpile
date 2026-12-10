/* Stackpile tool: retirement-plan (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("retirement-plan",{id:"retirement-plan",cat:"Business & Finance",name:"Retirement Planner",desc:"Will the savings reach? Projects your corpus at retirement against the corpus your spending needs — with inflation running on both sides — and the extra monthly investment that closes any gap. A planning model with stated assumptions, not financial advice.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="rpAge">Current age</label><input type="number" id="rpAge" value="30" min="16" max="90"></div><div><label class="f" for="rpRetire">Retirement age</label><input type="number" id="rpRetire" value="60" min="30" max="90"></div><div><label class="f" for="rpLife">Plan until age</label><input type="number" id="rpLife" value="85" min="40" max="110"></div></div><div class="row"><div><label class="f" for="rpExpense">Monthly spending today (₹)</label><input type="number" id="rpExpense" value="50000" min="0"></div><div><label class="f" for="rpSavings">Savings already invested (₹)</label><input type="number" id="rpSavings" value="1000000" min="0"></div><div><label class="f" for="rpMonthly">Monthly investment now (₹)</label><input type="number" id="rpMonthly" value="25000" min="0"></div></div><div class="row"><div><label class="f" for="rpInfl">Inflation (% / yr)</label><input type="number" id="rpInfl" value="6" step="0.1"></div><div><label class="f" for="rpPre">Return before retirement (% / yr)</label><input type="number" id="rpPre" value="12" step="0.1"></div><div><label class="f" for="rpPost">Return in retirement (% / yr)</label><input type="number" id="rpPost" value="8" step="0.1"></div></div>',
 noInput:true,
 run:function(){
  function gv(id){return parseFloat(($(id)&&$(id).value)||"0")||0;}
  var age=gv("rpAge"),ret=gv("rpRetire"),life=gv("rpLife"),exp=gv("rpExpense"),sav=gv("rpSavings"),mon=gv("rpMonthly");
  var infl=gv("rpInfl")/100,pre=gv("rpPre")/100,post=gv("rpPost")/100;
  if(!(ret>age)||!(life>ret))throw new Error("Ages must run in order: current < retirement < plan-until.");
  if(!(exp>0))throw new Error("Enter your monthly spending today.");
  var ytr=ret-age,yin=life-ret;
  function money(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
  var expAtRet=exp*Math.pow(1+infl,ytr),annualAtRet=expAtRet*12;
  var q=(1+infl)/(1+post);
  var corpus=Math.abs(post-infl)<0.0001?annualAtRet*yin/(1+post):annualAtRet*(1-Math.pow(q,yin))/(post-infl);
  var im=pre/12,months=ytr*12;
  var projSav=sav*Math.pow(1+pre,ytr);
  var projMon=im>0?mon*((Math.pow(1+im,months)-1)/im):mon*months;
  var projected=projSav+projMon,gap=corpus-projected;
  var out=["Retirement plan — retire at "+ret+" ("+ytr+" years away), spending funded to age "+life+" ("+yin+" years).","",
  "Monthly spending at retirement: "+money(expAtRet)+" (today's "+money(exp)+" inflated at "+(infl*100).toFixed(1)+"% a year)",
  "Corpus needed at retirement:    "+money(corpus),
  "Projected corpus:               "+money(projected)+"  (savings grow to "+money(projSav)+"; monthly investments add "+money(projMon)+")",""];
  if(gap>0){var add=im>0?gap*im/(Math.pow(1+im,months)-1):gap/months;out.push("Gap: "+money(gap)+" — investing an extra "+money(add)+" a month (on top of the "+money(mon)+" already planned) closes it at these assumptions.");}
  else out.push("On track: the projection exceeds the needed corpus by "+money(-gap)+" at these assumptions — a cushion, not a guarantee.");
  out.push("","Assumptions: returns are smooth annual rates ("+(pre*100).toFixed(1)+"% before, "+(post*100).toFixed(1)+"% after retirement), spending grows with inflation every year of retirement, contributions land at each month-end, and there is no tax, no pension income and no one-off goal in the model. Real returns arrive in lumps — re-run this yearly with the real balances. Planning model, not financial advice.");
  return out.join("\n");
 }});
