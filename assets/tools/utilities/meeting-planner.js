/* Stackpile tool: meeting-planner (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("meeting-planner",{id:"meeting-planner",cat:"Utilities",name:"Meeting Planner (from a UTC time)",desc:"One meeting time in UTC, shown across the world's working time zones — who gets it at 9 am and who gets it at midnight. Conversions are exact for the date, daylight saving included, via the browser's time-zone database.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="mpWhen">Meeting time (UTC)</label><input type="datetime-local" id="mpWhen" value="2026-12-10T09:00"></div><div><label class="f" for="mpZones">Time zones (Ctrl/Cmd-click for several)</label><select id="mpZones" multiple size="6"><option value="UTC" selected>UTC</option><option value="Asia/Kolkata" selected>India (IST)</option><option value="Asia/Dubai">Dubai (GST)</option><option value="Europe/London" selected>London</option><option value="Europe/Berlin">Berlin / Paris (CET)</option><option value="America/New_York" selected>New York (ET)</option><option value="America/Chicago">Chicago (CT)</option><option value="America/Los_Angeles">Los Angeles (PT)</option><option value="Asia/Singapore">Singapore</option><option value="Asia/Tokyo">Tokyo</option><option value="Australia/Sydney">Sydney</option></select></div></div>',
 noInput:true,
 run:function(){
  var v=($("mpWhen")&&$("mpWhen").value)||"";if(!v)throw new Error("Pick the meeting time (UTC) first.");
  var d=new Date(v.length===16?v+"Z":v);if(isNaN(d))throw new Error("That date/time is not valid.");
  var sel=$("mpZones"),zones=[];
  if(sel&&sel.selectedOptions)for(var i=0;i<sel.selectedOptions.length;i++)zones.push(sel.selectedOptions[i].value);
  if(!zones.length)throw new Error("Select at least one time zone.");
  var out=["Meeting at "+d.toUTCString(),""];
  zones.forEach(function(z){var f=new Intl.DateTimeFormat("en-GB",{timeZone:z,weekday:"short",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",hour12:false,timeZoneName:"short"});out.push(z+":  "+f.format(d));});
  out.push("","Each line uses that zone's rules for that date, daylight saving included. If a line lands between 22:00 and 07:00 local, someone is joining at an unsocial hour — the planner shows it; choosing fairer is your call.");
  return out.join("\n");
 }});
