/* Stackpile tool: heart-rate-zones (Health). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("heart-rate-zones",{id:"heart-rate-zones",cat:"Health",name:"Heart Rate Zone Calculator",desc:"Five training zones from your age and the standard max heart rate formula, with the maths shown. Reference ranges only, not medical advice.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="hzAge">Age (years)</label><input type="number" id="hzAge" value="30"></div></div>',
 noInput:true,
 run:function(){
   var age=parseFloat($("hzAge").value);
   if(!(age>0))throw new Error("Enter an age.");
   if(age<10||age>100)throw new Error("Age should be between 10 and 100 for this formula.");
   var max=220-age;
   function z(lo,hi){return Math.round(max*lo/100)+" - "+Math.round(max*hi/100)+" bpm";}
   return ["Formula: max heart rate = 220 - age = 220 - "+Math.round(age)+" = "+max+" bpm",
    "",
    "Max heart rate: "+max+" bpm",
    "Zone 1 Recovery (50-60%): "+z(50,60)+" - easy, warm up and cool down",
    "Zone 2 Aerobic base (60-70%): "+z(60,70)+" - steady, can hold a conversation",
    "Zone 3 Tempo (70-80%): "+z(70,80)+" - comfortably hard",
    "Zone 4 Threshold (80-90%): "+z(80,90)+" - hard, short sentences only",
    "Zone 5 Maximum (90-100%): "+z(90,100)+" - all out, short bursts",
    "",
    "220 minus age is a population average - a real maximum can sit 10-15 beats either side, and it gets less accurate with age and fitness. These zones guide effort, they are not a medical test. If you feel chest pain, dizziness or unusual breathlessness during exercise, stop and ask a clinician."].join("\n");
 }});
