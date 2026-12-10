/* Stackpile tool: unit-convert (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("unit-convert",{id:"unit-convert",cat:"Utilities",name:"Unit Converter",desc:"One converter for the whole pile: length, mass, volume, area, speed, temperature, time, energy, pressure, data and angle — pick any two units in a group and get the answer plus the value in every other unit of that group.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ucVal">Value</label><input type="number" id="ucVal" value="10"></div><div><label class="f" for="ucFrom">From</label><select id="ucFrom">'
 +'<optgroup label="Length"><option value="mm">Millimetres</option><option value="cm">Centimetres</option><option value="m">Metres</option><option value="km" selected>Kilometres</option><option value="in">Inches</option><option value="ft">Feet</option><option value="yd">Yards</option><option value="mi">Miles</option><option value="nmi">Nautical miles</option></optgroup>'
 +'<optgroup label="Mass"><option value="mg">Milligrams</option><option value="g">Grams</option><option value="kg">Kilograms</option><option value="t">Tonnes</option><option value="oz">Ounces</option><option value="lb">Pounds</option><option value="st">Stone</option></optgroup>'
 +'<optgroup label="Volume"><option value="ml">Millilitres</option><option value="l">Litres</option><option value="m3">Cubic metres</option><option value="tsp">Teaspoons (US)</option><option value="tbsp">Tablespoons (US)</option><option value="cup">Cups (US)</option><option value="galus">Gallons (US)</option><option value="galuk">Gallons (UK)</option></optgroup>'
 +'<optgroup label="Area"><option value="m2">Square metres</option><option value="km2">Square kilometres</option><option value="ha">Hectares</option><option value="ft2">Square feet</option><option value="ac">Acres</option><option value="mi2">Square miles</option></optgroup>'
 +'<optgroup label="Speed"><option value="ms">Metres / second</option><option value="kmh">km/h</option><option value="mph">mph</option><option value="kn">Knots</option><option value="fts">Feet / second</option></optgroup>'
 +'<optgroup label="Temperature"><option value="c">°C Celsius</option><option value="f">°F Fahrenheit</option><option value="k">Kelvin</option></optgroup>'
 +'<optgroup label="Time"><option value="sec">Seconds</option><option value="min">Minutes</option><option value="hr">Hours</option><option value="day">Days</option><option value="wk">Weeks</option><option value="yr">Years (365.25 d)</option></optgroup>'
 +'<optgroup label="Energy"><option value="j">Joules</option><option value="kj">Kilojoules</option><option value="cal">Calories</option><option value="kcal">Kilocalories</option><option value="kwh">Kilowatt-hours</option><option value="btu">BTU</option></optgroup>'
 +'<optgroup label="Pressure"><option value="pa">Pascals</option><option value="kpa">Kilopascals</option><option value="bar">Bar</option><option value="atm">Atmospheres</option><option value="psi">PSI</option><option value="mmhg">mmHg</option></optgroup>'
 +'<optgroup label="Data"><option value="bit">Bits</option><option value="byte">Bytes</option><option value="kb">KB (1000)</option><option value="kib">KiB (1024)</option><option value="mb">MB (1000²)</option><option value="mib">MiB (1024²)</option><option value="gb">GB (1000³)</option><option value="gib">GiB (1024³)</option><option value="tb">TB (1000⁴)</option></optgroup>'
 +'<optgroup label="Angle"><option value="deg">Degrees</option><option value="rad">Radians</option><option value="grad">Gradians</option><option value="turn">Turns</option></optgroup>'
 +'</select></div><div><label class="f" for="ucTo">To</label><select id="ucTo">'
 +'<optgroup label="Length"><option value="mm">Millimetres</option><option value="cm">Centimetres</option><option value="m">Metres</option><option value="km">Kilometres</option><option value="in">Inches</option><option value="ft">Feet</option><option value="yd">Yards</option><option value="mi" selected>Miles</option><option value="nmi">Nautical miles</option></optgroup>'
 +'<optgroup label="Mass"><option value="mg">Milligrams</option><option value="g">Grams</option><option value="kg">Kilograms</option><option value="t">Tonnes</option><option value="oz">Ounces</option><option value="lb">Pounds</option><option value="st">Stone</option></optgroup>'
 +'<optgroup label="Volume"><option value="ml">Millilitres</option><option value="l">Litres</option><option value="m3">Cubic metres</option><option value="tsp">Teaspoons (US)</option><option value="tbsp">Tablespoons (US)</option><option value="cup">Cups (US)</option><option value="galus">Gallons (US)</option><option value="galuk">Gallons (UK)</option></optgroup>'
 +'<optgroup label="Area"><option value="m2">Square metres</option><option value="km2">Square kilometres</option><option value="ha">Hectares</option><option value="ft2">Square feet</option><option value="ac">Acres</option><option value="mi2">Square miles</option></optgroup>'
 +'<optgroup label="Speed"><option value="ms">Metres / second</option><option value="kmh">km/h</option><option value="mph">mph</option><option value="kn">Knots</option><option value="fts">Feet / second</option></optgroup>'
 +'<optgroup label="Temperature"><option value="c">°C Celsius</option><option value="f">°F Fahrenheit</option><option value="k">Kelvin</option></optgroup>'
 +'<optgroup label="Time"><option value="sec">Seconds</option><option value="min">Minutes</option><option value="hr">Hours</option><option value="day">Days</option><option value="wk">Weeks</option><option value="yr">Years (365.25 d)</option></optgroup>'
 +'<optgroup label="Energy"><option value="j">Joules</option><option value="kj">Kilojoules</option><option value="cal">Calories</option><option value="kcal">Kilocalories</option><option value="kwh">Kilowatt-hours</option><option value="btu">BTU</option></optgroup>'
 +'<optgroup label="Pressure"><option value="pa">Pascals</option><option value="kpa">Kilopascals</option><option value="bar">Bar</option><option value="atm">Atmospheres</option><option value="psi">PSI</option><option value="mmhg">mmHg</option></optgroup>'
 +'<optgroup label="Data"><option value="bit">Bits</option><option value="byte">Bytes</option><option value="kb">KB (1000)</option><option value="kib">KiB (1024)</option><option value="mb">MB (1000²)</option><option value="mib">MiB (1024²)</option><option value="gb">GB (1000³)</option><option value="gib">GiB (1024³)</option><option value="tb">TB (1000⁴)</option></optgroup>'
 +'<optgroup label="Angle"><option value="deg">Degrees</option><option value="rad">Radians</option><option value="grad">Gradians</option><option value="turn">Turns</option></optgroup>'
 +'</select></div></div>',
 noInput:true,
 run:function(){
   var U={mm:["Length",0.001,"Millimetres"],cm:["Length",0.01,"Centimetres"],m:["Length",1,"Metres"],km:["Length",1000,"Kilometres"],in:["Length",0.0254,"Inches"],ft:["Length",0.3048,"Feet"],yd:["Length",0.9144,"Yards"],mi:["Length",1609.344,"Miles"],nmi:["Length",1852,"Nautical miles"],
   mg:["Mass",0.001,"Milligrams"],g:["Mass",1,"Grams"],kg:["Mass",1000,"Kilograms"],t:["Mass",1000000,"Tonnes"],oz:["Mass",28.349523125,"Ounces"],lb:["Mass",453.59237,"Pounds"],st:["Mass",6350.29318,"Stone"],
   ml:["Volume",1,"Millilitres"],l:["Volume",1000,"Litres"],m3:["Volume",1000000,"Cubic metres"],tsp:["Volume",4.92892159375,"Teaspoons (US)"],tbsp:["Volume",14.78676478125,"Tablespoons (US)"],cup:["Volume",236.5882365,"Cups (US)"],galus:["Volume",3785.411784,"Gallons (US)"],galuk:["Volume",4546.09,"Gallons (UK)"],
   m2:["Area",1,"Square metres"],km2:["Area",1000000,"Square kilometres"],ha:["Area",10000,"Hectares"],ft2:["Area",0.09290304,"Square feet"],ac:["Area",4046.8564224,"Acres"],mi2:["Area",2589988.110336,"Square miles"],
   ms:["Speed",1,"Metres / second"],kmh:["Speed",1/3.6,"km/h"],mph:["Speed",0.44704,"mph"],kn:["Speed",0.514444444,"Knots"],fts:["Speed",0.3048,"Feet / second"],
   sec:["Time",1,"Seconds"],min:["Time",60,"Minutes"],hr:["Time",3600,"Hours"],day:["Time",86400,"Days"],wk:["Time",604800,"Weeks"],yr:["Time",31557600,"Years"],
   j:["Energy",1,"Joules"],kj:["Energy",1000,"Kilojoules"],cal:["Energy",4.184,"Calories"],kcal:["Energy",4184,"Kilocalories"],kwh:["Energy",3600000,"Kilowatt-hours"],btu:["Energy",1055.05585262,"BTU"],
   pa:["Pressure",1,"Pascals"],kpa:["Pressure",1000,"Kilopascals"],bar:["Pressure",100000,"Bar"],atm:["Pressure",101325,"Atmospheres"],psi:["Pressure",6894.757293168,"PSI"],mmhg:["Pressure",133.322387415,"mmHg"],
   bit:["Data",0.125,"Bits"],byte:["Data",1,"Bytes"],kb:["Data",1000,"KB"],kib:["Data",1024,"KiB"],mb:["Data",1000000,"MB"],mib:["Data",1048576,"MiB"],gb:["Data",1000000000,"GB"],gib:["Data",1073741824,"GiB"],tb:["Data",1000000000000,"TB"],
   deg:["Angle",1,"Degrees"],rad:["Angle",57.29577951308232,"Radians"],grad:["Angle",0.9,"Gradians"],turn:["Angle",360,"Turns"],
   c:["Temperature",0,"°C"],f:["Temperature",0,"°F"],k:["Temperature",0,"K"]};
   var val=parseFloat($("ucVal").value),from=$("ucFrom").value,to=$("ucTo").value;
   if(isNaN(val))throw new Error("Enter a value.");
   if(!U[from]||!U[to])throw new Error("Pick both units.");
   if(U[from][0]!==U[to][0])throw new Error("Those units measure different things ("+U[from][0]+" vs "+U[to][0]+") — pick units from the same group.");
   function fmt(x){if(x===0)return "0";var ax=Math.abs(x);if(ax>=1e12||ax<1e-4)return x.toExponential(5);return String(Math.round(x*1e8)/1e8);}
   function toC(v,u){return u==="c"?v:u==="f"?(v-32)*5/9:v-273.15;}
   function fromC(v,u){return u==="c"?v:u==="f"?v*9/5+32:v+273.15;}
   var lines=[];
   if(U[from][0]==="Temperature"){
     var res=fromC(toC(val,from),to);
     lines.push(val+" "+U[from][2]+" = "+fmt(res)+" "+U[to][2],"","All temperature scales:");
     ["c","f","k"].forEach(function(u){lines.push("  "+fmt(fromC(toC(val,from),u))+" "+U[u][2]);});
     return lines.join("\n");
   }
   var base=val*U[from][1],res=base/U[to][1];
   lines.push(val+" "+U[from][2]+" = "+fmt(res)+" "+U[to][2],"","The same "+U[from][0].toLowerCase()+" in every unit:");
   Object.keys(U).forEach(function(u){if(U[u][0]===U[from][0])lines.push("  "+fmt(base/U[u][1])+" "+U[u][2]);});
   return lines.join("\n");
 }});
