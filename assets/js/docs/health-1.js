"use strict";
/* Curated tool docs: Health. Same shape as docs/business-design.js.
   Health tools give reference ranges only. They do not diagnose and they do not give
   medical advice. Anything outside a healthy range means asking a clinician. */
var TOOL_DOCS=window.TOOL_DOCS||{};

TOOL_DOCS["protein-intake"]={
 lead:"Work out a daily protein target from body weight and activity level, with the maths shown in full.",
 steps:["Enter your body weight in kilograms.","Pick the activity level that matches your week.","Press Run and read the target, the range and the per-meal split."],
 tips:["Spread the target over 3 or 4 meals. The body uses about 25 to 40 g per meal best.","Recheck the target when your weight changes by 5 kg."],
 traps:["The 0.8 g/kg floor is the RDA minimum, not a training target. Active people need more.","Supplements are optional. Count food first before buying powder."],
 cheat:[{t:"Protein factors by activity",c:["Activity","Factor","Target at 70 kg"],r:[["Sedentary","0.8 g/kg","56 g"],["Lightly active","1.0 g/kg","70 g"],["Moderately active","1.4 g/kg","98 g"],["Very active","1.6 g/kg","112 g"],["Athlete","2.0 g/kg","140 g"]]}],
 faq:[["Is more protein always better?","No. Above about 2.0 g/kg there is little extra benefit for most people, and kidney or liver conditions change the safe amount. Ask a clinician if that applies to you."],["Do I need a supplement to hit the target?","Usually not. Food covers 98 g easily across three meals with eggs, dal, curd, chicken or paneer."]],
 related:["tdee","bmi","calories-burned","ideal-weight"]
};

TOOL_DOCS["bp-checker"]={
 lead:"Place a blood pressure reading in the AHA bands, with mean arterial pressure and pulse pressure beside it.",
 steps:["Enter the top number (systolic) and the bottom number (diastolic).","Press Run and read the category.","If the reading is above normal, recheck it and ask a clinician."],
 tips:["Sit, rest five minutes, feet flat, arm supported, correct cuff size. That is the reading a clinician trusts.","The category is the higher of the two numbers. 120/80 is Stage 1, not Elevated."],
 traps:["One reading is not a diagnosis. Pressure moves 10 to 20 points through the day.","Coffee, food, exercise and a wrong cuff size all push a reading up."],
 cheat:[{t:"AHA blood pressure bands",c:["Category","Systolic","Diastolic"],r:[["Normal","Below 120","Below 80"],["Elevated","120-129","Below 80"],["Stage 1","130-139","80-89"],["Stage 2","140 or higher","90 or higher"],["Crisis","Above 180","Above 120"]]}],
 faq:[["What is mean arterial pressure?","The average pressure across one heartbeat, worked out as (systolic + 2 x diastolic) / 3. Clinicians use it to judge blood flow to organs."],["My reading is in the crisis range. What now?","Seek urgent medical care now, especially with chest pain, breathlessness or vision changes."]],
 related:["bmi","heart-rate-zones","tdee","ideal-weight"]
};

TOOL_DOCS["steps-km"]={
 lead:"Turn a step count into kilometres using your height, with the stride maths shown step by step.",
 steps:["Enter your step count.","Enter your height in centimetres.","Press Run for the distance and the walking time."],
 tips:["Compare days by steps, not kilometres. The conversion is an average, so the step count is the honest number.","10,000 steps is about 7 km at average height and about 85 minutes of walking."],
 traps:["Stride length is estimated as height x 0.413. It varies with pace and leg length.","Hills and uneven ground change stride length, so the estimate drifts on rough walks."],
 cheat:[{t:"Distance for 10,000 steps",c:["Height","Stride","Distance"],r:[["160 cm","66 cm","6.61 km"],["172 cm","71 cm","7.10 km"],["185 cm","76 cm","7.64 km"]]}],
 faq:[["Is 10,000 steps a medical target?","No. It is a round marketing number from the 1960s. Any increase over your usual count helps, and the benefit flattens well before extreme counts."]],
 related:["calories-burned","heart-rate-zones","bmi","tdee"]
};

TOOL_DOCS["water-intake"]={
 lead:"Set a daily water target from body weight, exercise and heat, with the full working shown.",
 steps:["Enter your body weight in kilograms.","Pick today's exercise and the weather.","Press Run for the target in litres, glasses and bottles."],
 tips:["A glass with each meal plus one mid-morning and one mid-afternoon covers most targets without thinking.","Front-load the day rather than catching up at night."],
 traps:["This is total fluid, not just plain water. Food, tea and coffee all add water.","A flat two-litre rule under-serves active people and over-serves small ones. Weight is the base."],
 cheat:[{t:"Water base by weight",c:["Weight","Low (30 ml/kg)","Target (35 ml/kg)","High (40 ml/kg)"],r:[["50 kg","1.50 L","1.75 L","2.00 L"],["70 kg","2.10 L","2.45 L","2.80 L"],["90 kg","2.70 L","3.15 L","3.60 L"]]}],
 faq:[["Does tea or coffee count?","Yes, toward total fluid. Caffeine in normal amounts does not cancel the water in the drink."],["Can I drink too much water?","Yes, though it is rare. If a doctor has ever limited your fluids, their limit wins over this calculator."]],
 related:["protein-intake","calories-burned","bmi","tdee"]
};

TOOL_DOCS["body-fat"]={
 lead:"Estimate body fat percentage from tape measurements by the US Navy method, with the formula and bands shown.",
 steps:["Pick male or female.","Measure waist at the navel, neck below the Adam's apple, and hip at the widest point for women.","Enter height and press Run."],
 tips:["Measure twice and average. A 1 cm tape error moves the answer by about a point.","Track the trend monthly. Tape estimates wobble, trends do not lie as easily."],
 traps:["The Navy formula is defined in inches. This tool converts your cm values by dividing by 2.54 first.","Waist must be larger than neck. If it is not, check the measurements.","This is an estimate, usually within 3 to 4 points of a lab scan."],
 cheat:[{t:"Body fat bands",c:["Band","Men","Women"],r:[["Essential fat","2-5%","10-13%"],["Athletes","6-13%","14-20%"],["Fitness","14-17%","21-24%"],["Average","18-24%","25-31%"],["Above average","25% or higher","32% or higher"]]}],
 faq:[["Why does the tool convert cm to inches?","The Navy formula constants were fitted in inches. Feeding cm straight in adds about 26 points to the answer, so the conversion is part of the maths."],["Is this a diagnosis?","No. It is a reference range. A clinician reads body fat with waist, blood pressure and blood tests together."]],
 related:["bmi","ideal-weight","tdee","protein-intake"]
};

TOOL_DOCS["ideal-weight"]={
 lead:"See an ideal weight from the Devine formula next to the healthy BMI weight range for your height.",
 steps:["Pick male or female.","Enter your height in centimetres.","Press Run and read the Devine number and the BMI range."],
 tips:["Aim for the range, not the point. A band survives holidays and bad weeks better than a single kilo.","Read the Devine number and the BMI range together. The range admits build and muscle, the single number does not."],
 traps:["Devine was written for drug dosing, not for life goals. It ignores build, muscle and age.","A healthy weight for you can sit outside the range if you carry a lot of muscle."],
 cheat:[{t:"Devine and BMI range",c:["Height","Devine (man)","Healthy BMI range"],r:[["160 cm","56.9 kg","47.4-63.7 kg"],["172 cm","67.7 kg","54.7-73.7 kg"],["185 cm","79.5 kg","63.3-85.2 kg"]]}],
 faq:[["Which number should I use?","The BMI range, 18.5 to 24.9, is usually the better guide. Devine is one point inside it."],["What if my weight is outside the range but I feel fine?","Ask a clinician before chasing the number. Waist, blood pressure and blood tests matter more than weight alone."]],
 related:["bmi","body-fat","tdee","protein-intake"]
};

TOOL_DOCS["period-tracker"]={
 lead:"Work out the next period, ovulation and fertile window from the last period and cycle length. Entries stay on this device only.",
 steps:["Pick the first day of your last period.","Enter your usual cycle length and period length.","Press Run for the next period, ovulation and fertile window.","Use Save on this device to keep the dates for next time. Nothing is uploaded."],
 tips:["Save the entry once and the tool reuses it when the date box is empty.","A regular cycle makes the prediction useful. Irregular cycles need a clinician, not a calculator."],
 traps:["Ovulation timing assumes a 14-day luteal phase, which is an average, not a rule.","These dates are estimates for planning only. They are not a reliable way to avoid pregnancy.","If cycles are irregular, very painful, or absent for 3 months, ask a clinician."],
 cheat:[{t:"How the dates are worked out",c:["Date","Formula"],r:[["Next period","Last period + cycle length"],["Ovulation","Last period + cycle length - 14 days"],["Fertile window","Ovulation - 5 days to ovulation"],["Following period","Next period + cycle length"]]}],
 faq:[["Where is my data stored?","Only in this browser on this device. There is no account, no sync and no upload. Clear saved entry removes it."],["My cycle is 21 to 45 days. What if it is outside that?","The tool refuses to guess. A cycle outside 21 to 45 days is a reason to ask a clinician."]],
 related:["due-date","bmi","water-intake","ideal-weight"]
};

TOOL_DOCS["heart-rate-zones"]={
 lead:"Find your five training zones from your age and the standard max heart rate formula, with the maths shown.",
 steps:["Enter your age.","Press Run and read your max heart rate and all five zones.","Train mostly in Zone 2 and use the talk test to check you are there."],
 tips:["Zone 2 is where most training time belongs: steady, conversational, sustainable for an hour.","The talk test backs up the numbers. Full sentences mean Zone 2. Short phrases mean Zone 4."],
 traps:["220 minus age is a population average. A real maximum can sit 10 to 15 beats either side.","Zone edges are soft, not exact. Treat them as guides, not cutoffs."],
 cheat:[{t:"The five zones",c:["Zone","% of max","Feels like"],r:[["Zone 1 Recovery","50-60%","Easy, warm up and cool down"],["Zone 2 Aerobic base","60-70%","Steady, can hold a conversation"],["Zone 3 Tempo","70-80%","Comfortably hard"],["Zone 4 Threshold","80-90%","Hard, short sentences only"],["Zone 5 Maximum","90-100%","All out, short bursts"]]}],
 faq:[["Why is my max different from a friend my age?","Because 220 minus age is an average. Fitness, genetics and age all shift the real number. A lab test is the exact version."],["When should I stop and seek help?","Stop and ask a clinician if you feel chest pain, dizziness or unusual breathlessness during exercise."]],
 related:["calories-burned","steps-km","bp-checker","tdee"]
};

TOOL_DOCS["calories-burned"]={
 lead:"Work out calories burned from activity, body weight and duration, using standard MET values, with the maths shown.",
 steps:["Pick the activity.","Enter your body weight in kilograms and the duration in minutes.","Press Run for the calories and the hourly rate."],
 tips:["Duration beats intensity for total burn. An hour of walking out-burns 20 minutes of running.","Use the result to compare activities, not to balance a food budget to the calorie."],
 traps:["MET values are averages from the Compendium of Physical Activities. Speed, hills and fitness move the real number.","Trackers often overstate burn. This formula is the honest baseline to check them against."],
 cheat:[{t:"Calories for 30 minutes at 70 kg",c:["Activity","MET","Calories"],r:[["Yoga","3.0","About 105 kcal"],["Walking, brisk","3.5","About 123 kcal"],["Cycling, moderate","7.5","About 263 kcal"],["Running","9.8","343 kcal"]]}],
 faq:[["What is a MET?","One MET is the energy you burn at rest. An activity at 9.8 MET burns 9.8 times your resting rate for the same time."],["Why does weight matter?","Heavier bodies burn more for the same activity. The formula multiplies MET by weight, so 20 percent heavier means about 20 percent more calories."]],
 related:["tdee","steps-km","heart-rate-zones","protein-intake"]
};

TOOL_DOCS["breathing-exercise"]={
 lead:"Follow guided box, 4-7-8 or coherent breathing, timed in this tab with no account and nothing uploaded.",
 steps:["Pick a pattern: box, 4-7-8 or coherent.","Press Start and follow the prompt on screen.","Press Pause to stop, Reset to start over. Stop if you feel dizzy."],
 tips:["Sit comfortably with your shoulders down before you start.","Box breathing is the easiest pattern to start with. 4-7-8 is the most calming."],
 traps:["Never practise breathing exercises while driving.","Feeling dizzy means stop and breathe normally. Do not push through it."],
 cheat:[{t:"The three patterns",c:["Pattern","In","Hold","Out","Hold"],r:[["Box breathing","4s","4s","4s","4s"],["4-7-8 breathing","4s","7s","8s","-"],["Coherent breathing","5s","-","5s","-"]]}],
 faq:[["Is this medical treatment?","No. It is a relaxation aid. Breathing exercises help many people calm down, but they do not treat any condition."],["How long should a session last?","A few minutes is enough to start. There is no fixed dose, and stopping early is fine."]],
 related:["eye-break-timer","heart-rate-zones","bp-checker","water-intake"]
};

TOOL_DOCS["eye-break-timer"]={
 lead:"Run the 20-20-20 rule: every 20 minutes of screen time, look at something 20 feet away for 20 seconds.",
 steps:["Press Start. The timer counts 20 minutes of work.","When it beeps, look at something about 20 feet (6 metres) away for the 20-second break.","The timer restarts the next 20 minutes on its own. Reset starts over."],
 tips:["Pick a distant object before you start, so the break is a rest and not a search.","Keep the tab open. The timer runs in this tab and stops if you switch tools."],
 traps:["This is a rest reminder, not medical advice. Eye pain, blurred vision or flashing lights need a clinician.","The beep needs sound on. The display still counts even if you miss it."],
 cheat:[{t:"The 20-20-20 rule",c:["Step","What","For"],r:[["Work","Screen time","20 minutes"],["Break","Look 20 feet away","20 seconds"],["Repeat","Next work block","20 minutes"]]}],
 faq:[["Why 20 feet?","At that distance the focusing muscle inside the eye relaxes. Six metres is the same distance."],["Does this cure eye strain?","No. It reduces strain from long screen sessions. Persistent eye problems need an eye clinician."]],
 related:["breathing-exercise","heart-rate-zones","steps-km","water-intake"]
};
