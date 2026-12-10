/* Stackpile tool: ics-gen (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ics-gen",{id:"ics-gen",cat:"Utilities",name:"Calendar Event (.ics) Generator",desc:"Fill in an event and get a standard iCalendar (.ics) file's contents — copy it, save it as event.ics, and any calendar app (Google, Outlook, Apple) imports it. The format every 'Add to calendar' button is built on.",
 noInput:true,
 extras:'<div class="row"><div><label class="f" for="icsTitle">Event title</label><input type="text" id="icsTitle" value="Data platform design review"></div><div><label class="f" for="icsLoc">Location</label><input type="text" id="icsLoc" value="Hyderabad office / Meet"></div></div><div class="row"><div><label class="f" for="icsStart">Starts</label><input type="datetime-local" id="icsStart" value="2026-12-15T15:00"></div><div><label class="f" for="icsEnd">Ends</label><input type="datetime-local" id="icsEnd" value="2026-12-15T16:00"></div></div><label class="f" for="icsDesc">Description</label><input type="text" id="icsDesc" value="Bring the warehouse cost report.">',
 run:function(){
  function g(id){var e=$(id);return e?e.value.trim():"";}
  function dt(v){return v.replace(/[-:]/g,"").replace(/(\d{8})T(\d{2})(\d{2})/,"$1T$2$300");}
  function xe(s){return s.replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\n/g,"\\n");}
  var title=g("icsTitle"),start=g("icsStart"),end=g("icsEnd");
  if(!title||!start||!end)throw new Error("Title, start and end are required.");
  var now=new Date(),stamp=now.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
  var uid="stackpile-"+now.getTime()+"@stackpile";
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Stackpile//ICS Generator//EN","BEGIN:VEVENT","UID:"+uid,"DTSTAMP:"+stamp,"DTSTART:"+dt(start),"DTEND:"+dt(end),"SUMMARY:"+xe(title),g("icsLoc")?"LOCATION:"+xe(g("icsLoc")):"",g("icsDesc")?"DESCRIPTION:"+xe(g("icsDesc")):"","END:VEVENT","END:VCALENDAR"].filter(Boolean).join("\r\n")+"\n\nSave this as event.ics (Download output does it) and open it — your calendar app imports the event. Times are written as local floating times, exactly as entered.";
 }});
