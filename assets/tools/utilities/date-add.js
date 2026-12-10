/* Stackpile tool: date-add (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("date-add",{id:"date-add",cat:"Utilities",name:"Add / Subtract Days",desc:"A date plus or minus N days — deadlines, notice periods, warranty ends. Result includes the weekday.",sample:"2026-12-09",
 extras:'<div class="row"><div><label class="f" for="daN">Days (negative subtracts)</label><input type="number" id="daN" value="60"></div></div>',
 run:function(inp){var d=new Date(inp.trim()+"T00:00:00");if(isNaN(d))throw new Error("Enter a date as YYYY-MM-DD.");var n=parseInt($("daN").value,10)||0;d.setDate(d.getDate()+n);var days=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];return (n>=0?"+"+n:n)+" days → "+localISO(d)+" ("+days[d.getDay()]+")";}});
