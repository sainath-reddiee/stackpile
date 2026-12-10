/* Stackpile tool: dca-calc (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dca-calc",{id:"dca-calc",cat:"Business & Finance",name:"DCA Calculator (Dollar-Cost Averaging)",desc:"Model a fixed-amount investing habit: the same amount buys every month while the price moves by a steady monthly rate — see the units gathered, your average cost, and what lump-sum timing luck would have changed. A scenario model, not a prediction.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="dcaAmt">Amount per purchase</label><input type="number" id="dcaAmt" value="10000" min="1"></div><div><label class="f" for="dcaMonths">Purchases (months)</label><input type="number" id="dcaMonths" value="24" min="1" max="600"></div><div><label class="f" for="dcaStart">Starting price</label><input type="number" id="dcaStart" value="100" min="0" step="any"></div></div><div class="row"><div><label class="f" for="dcaChange">Price change per month (%)</label><input type="number" id="dcaChange" value="1" step="0.1"></div><div><label class="f" for="dcaFee">Fee per purchase (%)</label><input type="number" id="dcaFee" value="0" step="0.05" min="0"></div></div>',
 noInput:true,
 run:function(){
  function gv(id){return parseFloat(($(id)&&$(id).value)||"0")||0;}
  var amt=gv("dcaAmt"),n=Math.floor(gv("dcaMonths")),start=gv("dcaStart"),g=gv("dcaChange")/100,fee=gv("dcaFee")/100;
  if(!(amt>0)||!(n>=1)||!(start>0))throw new Error("Amount, months and starting price must all be positive.");
  if(g<=-1)throw new Error("A monthly change of −100% or worse zeroes the price — enter a rate above −100%.");
  var units=0,rows=[];
  for(var t=0;t<n;t++){var price=start*Math.pow(1+g,t);units+=amt*(1-fee)/price;if(t===0||(t+1)%6===0||t===n-1)rows.push("  Month "+(t+1)+": price "+price.toFixed(2)+" · bought "+(amt*(1-fee)/price).toFixed(4)+" units · total "+units.toFixed(4));}
  var lastPrice=start*Math.pow(1+g,n-1),invested=amt*n,value=units*lastPrice;
  var lumpUnits=invested*(1-fee)/start,lumpValue=lumpUnits*lastPrice;
  function money(x){return "₹"+x.toLocaleString("en-IN",{maximumFractionDigits:2});}
  var out=["DCA scenario — "+money(amt)+" a month for "+n+" months, price "+(g>=0?"+":"")+(g*100).toFixed(2)+"% a month from "+start.toFixed(2)+", fees "+(fee*100).toFixed(2)+"% a purchase.","",
  "Total invested:  "+money(invested),"Units gathered:  "+units.toFixed(4),"Average cost:    "+(invested/units).toFixed(2)+" per unit (fees included in what you paid)","Final price:     "+lastPrice.toFixed(2),"Value at the end: "+money(value)+"  ("+(value>=invested?"+":"")+(value/invested*100-100).toFixed(2)+"%)","",
  "Same money as one lump sum on day 1: "+money(lumpValue)+" — "+(lumpValue>=value?"the lump sum wins in a steadily rising market; DCA's edge appears when prices fall first and recover.":"DCA wins here because the early prices were the cheap ones.")].concat([""],rows,["","A model with a perfectly steady price path — real prices zig-zag, which is precisely the case DCA is built for. Not a prediction and not financial advice."]);
  return out.join("\n");
 }});
