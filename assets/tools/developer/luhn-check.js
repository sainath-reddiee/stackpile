/* Stackpile tool: luhn-check (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("luhn-check",{id:"luhn-check",cat:"Developer",name:"Card Number Checker (Luhn)",desc:"Validate a card number's Luhn check digit and detect the network from its prefix — for testing payment forms with test numbers. Never type a real card number into any website, including this one; use your processor's published test cards.",
 sample:"4242 4242 4242 4242",
 run:function(inp){
  var s=(inp||"").replace(/[^0-9]/g,"");
  if(s.length<12||s.length>19)throw new Error("Card numbers run 12–19 digits — paste a test number.");
  var sum=0,alt=false;
  for(var i=s.length-1;i>=0;i--){var d=+s[i];if(alt){d*=2;if(d>9)d-=9;}sum+=d;alt=!alt;}
  var ok=sum%10===0;
  var brand="Unknown network";
  if(/^4/.test(s))brand="Visa";
  else if(/^(5[1-5]|2[2-7])/.test(s))brand="Mastercard";
  else if(/^3[47]/.test(s))brand="American Express";
  else if(/^(6011|65|64[4-9])/.test(s))brand="Discover";
  else if(/^(30[0-5]|36|38)/.test(s))brand="Diners Club";
  else if(/^35/.test(s))brand="JCB";
  return (ok?"✓ Luhn check passes — the check digit is consistent.":"✗ Luhn check FAILS — one or more digits are wrong; this number can never be a real card.")+"\nNetwork (by prefix): "+brand+"\nDigits: "+s.length+"\nLast 4: "+s.slice(-4)+"\n\nLuhn catches typos, not fraud: a passing number can still be fake, expired or someone else's. In a payment form, pair this with the processor's own validation and never log full numbers.";
 }});
