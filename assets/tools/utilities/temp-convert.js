/* Stackpile tool: temp-convert (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("temp-convert",{id:"temp-convert",cat:"Utilities",name:"Temperature Converter",desc:"Celsius, Fahrenheit and Kelvin — type a value with its unit, e.g. “36.5 C”.",
 sample:"100 F",
 run:function(inp){var m=inp.trim().match(/^(-?[\d.]+)\s*([CFK])$/i);if(!m)throw new Error("Use a value plus unit, e.g. 100 F, 36.5 C, 300 K.");var v=parseFloat(m[1]),u=m[2].toUpperCase();var c=u==="C"?v:u==="F"?(v-32)*5/9:v-273.15;function f(x){return Math.round(x*100)/100;}return ["Celsius:    "+f(c)+" °C","Fahrenheit: "+f(c*9/5+32)+" °F","Kelvin:     "+f(c+273.15)+" K"].join("\n");}});
