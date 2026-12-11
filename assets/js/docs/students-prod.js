"use strict";
/* Curated tool docs: Students, Productivity. Same shape as docs/business-design.js.
   No recipes field: scripts/validate-docs.js rejects it. */
var TOOL_DOCS=window.TOOL_DOCS||{};

/* ---------- Students ---------- */
TOOL_DOCS["speed-distance-time"]={
 lead:"Find the missing one of speed, distance and time, with the formula and the substitution shown so you can follow each step.",
 steps:["Pick what to find: speed, distance or time.","Enter the two values you know, using the hint under the fields.","Press Run and read the formula, the working and the answer."],
 tips:["Keep the units matched: kilometres with hours gives km/h, metres with seconds gives m/s.","Write the formula first on paper, then check it against the working shown."],
 traps:["Speed mode needs distance and time. If you enter speed and time instead, switch the mode to Distance.","A time answer in hours can hide minutes: 1.5 hours is 1 hour 30 minutes, not 1 hour 50 minutes."],
 cheat:[{t:"The three formulas",c:["Find","Formula",""],r:[["Speed","distance / time",""],["Distance","speed x time",""],["Time","distance / speed",""]]},
  {t:"Unit pairs",c:["Distance","Time","Speed"],r:[["km","hours","km/h"],["metres","seconds","m/s"],["miles","hours","mph"]]}],
 faq:[["Why does the time answer show hours and minutes?","Because a decimal hour is hard to read on a clock. 2.25 hours is 2 hours 15 minutes."]],
 related:["fractions","quadratic","pace-calc","time-calc"]
};

TOOL_DOCS["multiplication-tables"]={
 lead:"Print the times table for any number from 1 to 99, up to any limit from 1 to 20, one line per fact.",
 steps:["Enter the number for the table.","Set how far the table goes, usually 12.","Press Run, then say each line aloud before reading the answer."],
 tips:["Cover the answers with your hand and test yourself line by line.","Learn the x10 line first: it is the number with a zero on the end, and it anchors the rest."],
 traps:["A table is not memorised by reading it once. Repeat it across several days.","The check line at the end is a quick test, not a shortcut for the whole table."],
 cheat:[{t:"Patterns that help",c:["Table","Pattern"],r:[["x2","Double the number"],["x5","Ends in 0 or 5"],["x9","Digits of the answer add to 9, up to 9 x 10"],["x10","The number with a zero added"],["x11","Up to 9 x 11, the digit repeats: 7 x 11 is 77"]]}],
 faq:[["What is the table for 0?","Every line is 0, so it is not offered here. Tables start at 1."]],
 related:["fractions","gcd-lcm","mental-maths","scientific-calc"]
};

TOOL_DOCS["mental-maths"]={
 lead:"A fresh set of mental maths questions on every run: addition, subtraction, multiplication, division or a mix, with answers kept at the end.",
 steps:["Pick an operation, or Mixed for all four.","Set how many questions and the largest number.","Press Run, answer in your head, then scroll to the answers to mark yourself."],
 tips:["Say the question aloud before answering: hearing it stops you rushing past it.","Do the round again the next day with a larger top number instead of more questions."],
 traps:["Division questions are built to divide exactly, so a remainder means a slip, not a trick question.","Subtraction never goes below zero in this tool, so a negative answer is a sign to recheck."],
 cheat:[{t:"Quick checks",c:["Operation","Check"],r:[["Addition","Estimate by rounding to the nearest 10 first"],["Subtraction","Add the answer back to the smaller number"],["Multiplication","Try x10 then adjust: 7 x 9 is 70 minus 7"],["Division","Multiply the answer by the divisor to get back the first number"]]}],
 faq:[["Are the questions the same each time?","No, every run draws a new set. The answers are printed at the end of each run."]],
 related:["multiplication-tables","fractions","flashcard-maker","gcd-lcm"]
};

TOOL_DOCS["roman-numerals"]={
 lead:"Convert between ordinary numbers from 1 to 3999 and Roman numerals, with the place-value breakdown shown so you can see how the numeral is built.",
 steps:["Pick the direction: number to Roman, or Roman to number.","Enter the value.","Press Run and read the breakdown as well as the answer."],
 tips:["Read a numeral left to right, adding values, except when a smaller value sits before a larger one, when it subtracts.","Learn the six subtraction pairs first: IV, IX, XL, XC, CD, CM."],
 traps:["IIII is not standard for 4. The standard form is IV.","Roman numerals here cover 1 to 3999 only: there is no standard symbol for zero or for 4000 and above in this tool."],
 cheat:[{t:"Symbols",c:["Symbol","Value"],r:[["I","1"],["V","5"],["X","10"],["L","50"],["C","100"],["D","500"],["M","1000"]]},
  {t:"Subtraction pairs",c:["Pair","Value"],r:[["IV","4"],["IX","9"],["XL","40"],["XC","90"],["CD","400"],["CM","900"]]}],
 faq:[["How is 2026 written?","MMXXVI: 2000 plus 20 plus 6. The breakdown in the result shows each part."]],
 related:["fractions","quadratic","gcd-lcm","percentage"]
};

/* ---------- Productivity ---------- */
TOOL_DOCS["cooking-converter"]={
 lead:"Convert cups, tablespoons, teaspoons, millilitres, grams and ounces for the kitchen, with the maths shown at each step.",
 steps:["Enter the amount.","Pick the unit you have and the unit you want.","If you are crossing between weight and volume, pick the ingredient.","Press Run and read the working."],
 tips:["Volume to volume and weight to weight are exact. Weight to volume depends on the ingredient, so it is an estimate.","A US cup here is 240 ml. Recipes that use a metric cup mean 250 ml, so check your recipe."],
 traps:["A cup of flour weighs much less than a cup of honey: never swap weight and volume without the ingredient.","Spoon measures are level, not heaped, unless the recipe says otherwise."],
 cheat:[{t:"Common volume swaps",c:["From","To",""],r:[["1 cup","240 ml",""],["1 tablespoon","15 ml",""],["1 teaspoon","5 ml",""],["1 tablespoon","3 teaspoons",""]]},
  {t:"Common weight swaps",c:["From","To",""],r:[["1 ounce","28.35 g",""],["1 pound","453.6 g",""],["1 kg","1000 g",""]]}],
 faq:[["Why does the ingredient matter?","Flour is light and honey is heavy, so the same cup of each weighs a different number of grams."]],
 related:["proportion","fractions","percentage","time-calc"]
};

TOOL_DOCS["shopping-list"]={
 lead:"A plain shopping list that lives only in this browser, on this device. Add items, tick them off as you buy them, and clear them when done.",
 steps:["Type an item and press Add item.","Tick the box beside an item once it is in the basket.","Press Clear ticked to drop bought items, or Clear all to start over.","Press Run to see the whole list as plain text for copying."],
 tips:["Add the quantity in the item text, for example Milk 1 litre, so you do not have to remember it in the shop.","Clear ticked at the end of each shop so the list is ready for the next one."],
 traps:["The list lives only in this browser on this device. Clearing browser data or switching devices starts a fresh empty list.","There is no account and no sync, so nobody else can see or share this list."],
 cheat:[{t:"Buttons",c:["Button","Action"],r:[["Add item","Adds the typed item to the list"],["Tick box","Marks an item bought"],["Clear ticked","Removes bought items only"],["Clear all","Empties the whole list"]]}],
 faq:[["Is my list uploaded anywhere?","No. It is stored in this browser on this device only."]],
 related:["percentage","proportion","countdown-timer","time-calc"]
};

TOOL_DOCS["interval-timer"]={
 lead:"Work and rest intervals on repeat for HIIT or Tabata: set the work seconds, rest seconds and rounds, then start. It beeps at every switch.",
 steps:["Enter work seconds, rest seconds and rounds.","Press Run to see the full session plan with timings.","Press Start above to run it live. Pause and Reset are beside it."],
 tips:["A classic Tabata is 20 seconds work, 10 seconds rest, 8 rounds.","Decide the exercises before pressing Start, so the rest is rest, not planning."],
 traps:["The timer stops if you close or reload the tab, so keep it open for the session.","Browsers can throttle background tabs, so keep the tab visible and audible for the beeps."],
 cheat:[{t:"Starter sessions",c:["Session","Work","Rest","Rounds"],r:[["Tabata","20 s","10 s","8"],["HIIT","30 s","15 s","10"],["Beginner","20 s","20 s","6"],["Long effort","45 s","15 s","8"]]}],
 faq:[["Is there a rest after the last round?","No. The session ends after the last work interval, with a double beep."]],
 related:["pomodoro-timer","countdown-timer","stopwatch","time-calc"]
};

TOOL_DOCS["alarm-clock"]={
 lead:"Set an alarm for a time of day. It rings in this tab, so keep the tab open and audible, and it tells you how long until it goes off.",
 steps:["Enter the alarm time.","Press Run to see how long until it rings.","Press Set alarm to arm the beep, or Cancel to stop it."],
 tips:["If the time has already passed today, the alarm is set for tomorrow at that time.","Check the line under the clock: it states today or tomorrow and the wait in hours and minutes."],
 traps:["Closing the tab cancels the alarm: it only rings while this tab is open.","A muted tab or muted device means no sound, so check the volume before relying on it."],
 cheat:[{t:"Buttons",c:["Button","Action"],r:[["Run","Shows the wait until the alarm, without arming it"],["Set alarm","Arms the alarm to beep three times at the time"],["Cancel","Stops the alarm"]]}],
 faq:[["Does it ring if I close the laptop lid?","No. The tab has to stay open and the device awake."]],
 related:["countdown-timer","pomodoro-timer","stopwatch","sleep-calc"]
};

TOOL_DOCS["tally-counter"]={
 lead:"A simple tap counter with +1 and -1 buttons and a reset, for counting people, laps, reps or anything you tally by hand.",
 steps:["Tap +1 for each thing you count.","Tap -1 if you tapped once too often.","Press Reset to return to zero.","Press Run to see the count as plain text."],
 tips:["Use -1 instead of Reset when you make one mistake: Reset throws away the whole count.","For long counts, glance at the number after each batch of ten."],
 traps:["Reloading the page resets the count to zero, so copy the number out first if it matters.","The count is kept only in this tab: it is not saved or synced."],
 cheat:[{t:"Buttons",c:["Button","Action"],r:[["+1","Adds one to the count"],["-1","Takes one off the count"],["Reset","Returns the count to zero"]]}],
 faq:[["Is the count saved?","No. It lives in this tab only and resets when the page reloads."]],
 related:["stopwatch","countdown-timer","pomodoro-timer","time-calc"]
};
