"use strict";
/* Curated tool docs: Business & Finance, Design. Same shape as docs/developer.js.
   Calculator outputs are estimates. Rates, slabs and tax rules change: confirm them with an
   official source or an adviser before relying on a figure. */
var TOOL_DOCS=window.TOOL_DOCS||{};

/* ---------- Business & Finance ---------- */
TOOL_DOCS["percentage"]={
 lead:"Answer the three everyday percentage questions from two numbers: a percent of a number, what percent one number is of another, and the percentage change between them.",
 steps:["Enter First number (X) and Second number (Y).", "Press Run.", "Read all three lines together, and pick the line that matches your question."],
 tips:["Worked example: with X 80 and Y 200 the tool prints 80% of 200 = 160, then 80 is 40.00% of 200, then Change from 80 to 200: 150.00%. All three are correct answers to different questions, so quote the line you mean.",
  "Name the base before you calculate. In the second line Y is the base, in the change line X is the base, and swapping them changes the answer even though the numbers stay the same.",
  "For a discount or a rise, use the first line as a check: 20% of a 500 price is 100, so the reduced price is 400. The tool gives the percentage amount, not the final price, so do that last subtraction yourself."],
 traps:["Symptom: the tool shows Enter two numbers; the second cannot be zero. Cause: Y is blank, non-numeric or zero, and the second line would divide by it. Fix: enter a non-zero Y, and check X too, since a blank X triggers the same message.",
  "Symptom: the change line reads Infinity%. Cause: X is 0, so the change formula divides by zero while the other two lines still print normally. Fix: describe a move away from zero in absolute terms instead, because no finite percentage covers it.",
  "Symptom: a 50% fall is not undone by a 50% rise. Cause: the rise applies to the smaller fallen base, so 100 falling to 50 then rising 50% only reaches 75. Fix: to return from 50 to 100 you need a 100% rise.",
  "Symptom: two discounts add up to less than expected. Cause: chained percentages multiply rather than add, so 20% off then 10% off leaves 0.8 x 0.9 = 0.72 of the price, which is 28% off. Fix: multiply the remaining fractions, never add the rates.",
  "Symptom: a negative change looks larger than the move feels, such as -350.00% from -20 to 50. Cause: the formula divides by a negative starting value. Fix: for values that cross zero, report the absolute difference and avoid percentage change entirely."],
 cheat:[{t:"Formulas",c:["Question", "Formula"],r:[["X percent of Y", "X / 100 x Y"], ["X is what percent of Y", "X / Y x 100"], ["Change from X to Y", "(Y - X) / X x 100"], ["Add X percent", "value x (1 + X/100)"], ["Take off X percent", "value x (1 - X/100)"]]},
  {t:"Reading the three lines",c:["Line", "Use it when"],r:[["X% of Y = ...", "You need an amount, such as tax or a discount"], ["X is ...% of Y", "You need a share or proportion"], ["Change from X to Y", "You need growth or decline over time"], ["Rounding", "First line unrounded, other two to 2 decimals"]]}],
 recipes:[{t:"25 percent of 1000",input:"",set:{pctA:"25",pctB:"1000"}},{t:"A price rise from 80 to 100",note:"The change line reads 25 percent.",input:"",set:{pctA:"80",pctB:"100"}}],
 faq:[["Which of the three results should I quote?","Quote the line that matches your question in words. Use the first for an amount, the second for a share of a whole, and the third for growth from an earlier value. Naming the base in your sentence stops readers applying the figure to the wrong number."],
  ["Why is a 50 percent fall not undone by a 50 percent rise?","Because each percentage applies to a different base. A fall from 100 to 50 removes half of 100, but a 50% rise on 50 adds only 25, reaching 75. Recovering the full 100 from 50 takes a 100% rise."],
  ["Can X or Y be a decimal or negative?","Yes. Both fields accept decimals and negatives, and the formulas still run. A negative X can produce a strange change figure, such as -350.00% from -20 to 50, so treat percentage change across zero as meaningless and use the absolute difference."],
  ["Does the tool work out a final price after discount?","No. It prints the percentage amount, the share and the change, but never adds or subtracts for you. For 20% off 500, read the 100 from the first line and subtract it yourself to get the 400 selling price."],
  ["Is anything I type stored or sent anywhere?","No. The two numbers are calculated on this page and nothing is saved, so a refresh returns the starting values of 250 and 1000. Copy the line you need before leaving if the figure belongs in a document or message."]],
 related:["margin-calc", "discount-calc", "ratio-calc", "cagr"],
 compare:[["Stackpile vs Calculator.net", "vs-calculator-net"]]
};

TOOL_DOCS["emi"]={
 lead:"Estimate the monthly instalment, total payable and total interest on a loan from its amount, yearly interest rate and tenure in months.",
 steps:["Enter Loan amount, Annual interest (%) and Tenure (months).", "Press Run.", "Compare Monthly EMI with Total payable and Total interest before judging the loan."],
 tips:["Worked example: a fictional loan of 6,00,000 at an example rate of 10% a year over 36 months gives Monthly EMI 19,360, Total payable 6,96,971 and Total interest 96,971. The interest is the real cost of borrowing, so compare that line between offers.",
  "Try the same amount at two tenures. Stretching the months lowers each instalment but keeps the balance outstanding longer, so total interest climbs even though the monthly figure looks kinder.",
  "Enter the rate as a yearly percentage, such as 10 for 10% a year. The tool divides by 1200 to get the monthly rate, so typing a monthly rate or a decimal like 0.10 understates the instalment badly."],
 traps:["Symptom: the tool shows Enter a loan amount and tenure. Cause: the amount or tenure is blank or zero. Fix: fill both fields; the rate may be left blank, but then the loan is treated as interest free.",
  "Symptom: total interest is exactly zero on a loan that should cost money. Cause: a blank or negative rate is not used, and the tool simply divides the amount by the months. Fix: enter a positive yearly rate, for example 10, not 0.10.",
  "Symptom: the instalment is enormous. Cause: tenure was entered in years, so 5 means five monthly payments, not five years. Fix: multiply years by 12 first, entering 60 for a five year loan.",
  "Symptom: a tenure of 36.9 months gives the 36 month answer. Cause: the tenure is read as a whole number and the fraction is dropped. Fix: round the months yourself before entering, and treat part months as a lender schedule question.",
  "Symptom: the estimate differs from the bank schedule. Cause: fees, insurance, processing charges, a floating rate and the lender rounding each instalment are all outside this formula. Fix: use this figure to compare offers, then rely on the lender amortisation schedule for exact payments."],
 cheat:[{t:"The formula",c:["Symbol", "Meaning"],r:[["EMI", "P x r x (1+r)^n / ((1+r)^n - 1)"], ["P", "Loan amount"], ["r", "Monthly rate = yearly rate / 1200"], ["n", "Number of monthly payments"], ["Total interest", "EMI x n - P"]]},
  {t:"What moves the result",c:["Change", "Effect"],r:[["Longer tenure", "Lower EMI, higher total interest"], ["Higher rate", "Higher EMI and total interest"], ["Larger amount", "EMI scales in proportion"], ["Zero or blank rate", "Amount divided by months, no interest"]]}],
 recipes:[{t:"10 lakh at 9 percent for 5 years",input:"",set:{emiP:"1000000",emiR:"9",emiN:"60"}},{t:"Same loan over 10 years",note:"Compare the total interest with the 5 year case.",input:"",set:{emiP:"1000000",emiR:"9",emiN:"120"}}],
 faq:[["Is this the exact bank figure?","It is a close estimate from the standard reducing balance formula, rounded to whole rupees. Banks may round each instalment differently, add fees or insurance, or change a floating rate mid loan, so their schedule remains the final word on what you pay."],
  ["Should I choose the longest tenure to keep the EMI low?","Only if the monthly budget demands it. A longer tenure spreads principal over more months, so interest accrues for longer and total payable rises. Compare total interest at each tenure, then pick the shortest term whose instalment you can pay comfortably."],
  ["What rate should I type in?","Type the yearly rate quoted for the loan as a plain percentage, so 10 means 10% a year. Do not type the monthly rate or a decimal fraction. If the rate floats, run the tool at a higher example rate too, to see the instalment you might face later."],
  ["Does prepaying part of the loan change this estimate?","Yes, but the tool cannot model it. A part payment cuts the outstanding balance, so later interest falls. Run the tool again with the reduced balance and remaining months for a rough new instalment, and ask the lender how they apply prepayments."],
  ["Is my loan information stored anywhere?","No. The amount, rate and tenure are worked out on this page and nothing is saved, so a refresh returns the starting values. That makes it safe to test sensitive figures, but copy any result you want to keep."]],
 related:["amortization", "loan-payoff", "mortgage-calc", "compound-interest"],
 compare:[["Stackpile vs Calculator.net", "vs-calculator-net"]]
};

TOOL_DOCS["compound-interest"]={
 lead:"See how a lump sum grows when interest itself earns interest, with yearly compounding at a steady assumed rate, plus the Rule of 72 doubling estimate.",
 steps:["Enter Principal, Rate (% / year) and Years.", "Press Run.", "Read Future value, Interest earned and Growth, then the Rule of 72 line."],
 tips:["Worked example: a fictional principal of 50,000 at an example rate of 10% a year for 3 years grows to 66,550, with interest earned of 16,550 and growth of 33.1%. Check it by hand: 50,000 x 1.1 x 1.1 x 1.1 = 66,550.",
  "Time usually matters more than a small rate difference, because each year compounds on all previous growth. Run the same principal for 10 and then 30 years and watch how much of the final figure is interest rather than deposits.",
  "Use the Rule of 72 line as a sanity check on any claim. At an example 10% a year money roughly doubles in 7.2 years; if a projection doubles much faster, its assumed rate must be far higher."],
 traps:["Symptom: growth is tiny, such as 0.3% over 3 years on 50,000. Cause: the rate was typed as a decimal, 0.10, instead of a percentage, 10. Fix: enter the rate in percent per year, and check the Rule of 72 line, which balloons to 720.0 years when this mistake is made.",
  "Symptom: every line shows zero with no error. Cause: a blank principal, rate or years field is read as zero rather than rejected. Fix: fill all three fields, and distrust a zero result until you have checked each box.",
  "Symptom: interest earned is negative, printed like a minus after the rupee sign. Cause: a negative rate shrinks the principal each year, and the doubling line shows a dash instead of a time. Fix: that is the arithmetic of losses; for a falling value use the CAGR calculator.",
  "Symptom: the result ignores monthly deposits you plan to make. Cause: this tool compounds one lump sum once a year, with no contributions. Fix: use the SIP Calculator for monthly investing, or add each deposit as its own lump sum here.",
  "Symptom: the projection looks like a promise. Cause: it assumes one steady rate, no tax, no fees and no inflation, none of which real returns obey. Fix: run a lower example rate as well, and treat the output as an illustration, not a forecast."],
 cheat:[{t:"Formula and rule of thumb",c:["Item", "Detail"],r:[["Future value", "P x (1 + r)^t, compounded yearly"], ["Interest earned", "Future value - principal"], ["Doubling time", "About 72 / rate in percent"], ["Example 8 percent", "Doubles in about 9 years"], ["Example 12 percent", "Doubles in about 6 years"]]},
  {t:"Field behaviour",c:["Input", "What happens"],r:[["Blank field", "Read as zero, no error"], ["Rate 0.10", "Treated as 0.10 percent, not 10 percent"], ["Fractional years", "Accepted, such as 2.5"], ["Negative rate", "Value shrinks, doubling time shows a dash"]]}],
 recipes:[{t:"1 lakh at 8 percent for 10 years",input:"",set:{ciP:"100000",ciR:"8",ciY:"10"}},{t:"Same money for 30 years",note:"Look at how much of the result is interest.",input:"",set:{ciP:"100000",ciR:"8",ciY:"30"}}],
 faq:[["Is the result a promise of what I will get?","No. It is a projection that assumes the same rate every year, with no tax, fees or inflation taken off. Real returns vary and can be negative, so run a cautious example rate alongside an optimistic one before relying on any figure."],
  ["How often does the interest compound here?","Once a year. The formula raises one plus the yearly rate to the power of the years, so there is no monthly or daily compounding and no extra deposits. For monthly investing at an assumed return, the SIP Calculator matches that pattern better."],
  ["What does the Rule of 72 line mean?","It estimates doubling time by dividing 72 by the rate in percent. At an example 10% a year that gives about 7.2 years. It is a mental shortcut, close for moderate rates, and the tool shows a dash when the rate is zero or negative."],
  ["Can I enter part years, such as 2.5?","Yes. Years accepts decimals, and the exponent handles them directly: 50,000 at an example 10% for 2.5 years gives 63,453. That is a smooth mathematical curve, though, not how a deposit that credits interest yearly would actually pay out."],
  ["Is my principal or rate stored anywhere?","No. The figures are calculated on this page and nothing is saved, so a refresh returns the starting values. Copy the future value into your own notes if you want to compare it with a later run."]],
 related:["sip-calc", "cagr", "rule72", "inflation-calc", "simple-interest"],
 compare:[["Stackpile vs Calculator.net", "vs-calculator-net"]]
};

TOOL_DOCS["gst-calc"]={
 lead:"Add GST to a price, or work out the GST and base price hidden inside a GST-inclusive amount, with the CGST and SGST halves shown both ways.",
 steps:["Enter the amount in rupees.","Choose the GST rate: the tool offers 5%, 12%, 18% and 28%, with 18% selected at first.","Press Run and read both blocks, one for an amount without GST and one for an amount that already includes it."],
 tips:["Worked example: 25,000 without GST at 18% gives GST of 4,500, split as CGST 2,250 plus SGST 2,250, and a total of 29,500. Reading the second block for 29,500 returns the same base of 25,000 and GST of 4,500.",
  "Decide which block matches your figure before copying anything. A quoted price before tax belongs in the first block; a bill total you already paid belongs in the second.",
  "Use the rate printed on your invoice or the official schedule for the item. The four rates in the menu are the set built into this tool, so re-verify the slab for your goods or service before invoicing."],
 traps:["Symptom: the tax looks doubled. Cause: you added GST to a total that already contained it. Fix: read the INCLUDES GST block instead, which divides by 1 plus the rate rather than adding the rate on top.",
  "Symptom: every line shows zero. Cause: a blank or non-numeric amount is read as 0, with no error message. Fix: type a plain number such as 25000, without commas, spaces or a rupee sign.",
  "Symptom: your rate is missing from the menu. Cause: only 5%, 12%, 18% and 28% are built in, with no custom or zero rate. Fix: use VAT / GST Add and Remove Calculator, which accepts any rate you type."],
 cheat:[{t:"The two directions",c:["Your amount is","Calculation",""],r:[["Without GST","GST = amount x rate / 100, total = amount + GST",""],["With GST included","Base = amount / (1 + rate / 100), GST = amount - base",""]]},
  {t:"CGST and SGST",c:["Sale type","Tax split",""],r:[["Within one state","Half CGST and half SGST",""],["Between states","IGST for the full rate",""]]}],
 recipes:[{t:"GST on 10,000",input:"",set:{gcAmt:"10000",gcRate:"18"}},{t:"Strip GST from 11,800",note:"Read the second block, the GST-included view.",input:"",set:{gcAmt:"11800",gcRate:"18"}}],
 faq:[["When is it CGST plus SGST, and when is it IGST?","The tool always prints the two equal halves, which is the split shown for a sale within one state. For a sale between states, the same total tax is charged as IGST instead, so add the halves together and label the sum IGST."],
  ["Which rate should I pick from the menu?","Pick the rate that applies to your goods or service on the day you invoice, not the 18% the tool starts on. Rates and slabs change, so confirm the current rate on the official GST portal or rate schedule before you bill or file."],
  ["My price already includes GST. Which numbers do I use?","Use the second block, headed INCLUDES GST. It works backwards: 29,500 at 18% divides by 1.18 to give a base of 25,000, leaving 4,500 of GST inside the total, shown as two halves of 2,250 each."],
  ["Does anything I type leave my browser?","No. The amount and rate are calculated on this page and nothing is stored, so closing the tab clears them. That also means there is no saved history to reopen later, so copy the result before you leave."],
  ["GST Calculator or VAT Calculator, which one do I need?","Use this tool for Indian GST at one of its four built-in rates when you also want the CGST and SGST halves. Use the VAT calculator for any other rate, or when you only need one direction, net to gross or gross to net. The head decision is explained in [[blog:cgst-sgst-vs-igst|CGST plus SGST vs IGST]]."]],
 related:["gst-invoice","vat-calc","invoice-gen","gst-filing"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"],["CGST plus SGST vs IGST","cgst-sgst-vs-igst"]]
};

TOOL_DOCS["margin-calc"]={
 lead:"Work out margin and markup from cost and price, or work backwards from a target markup or margin to the price or cost you can afford.",
 steps:["Pick the mode: Cost + selling price, Cost + markup %, or Price + margin %.","Fill the matching fields. The Markup / margin % field is only read in the second and third modes.","Press Run and read the profit, the percentage and the equivalent figure on the other basis."],
 tips:["Worked example: cost 800 and price 1,000 give profit of 200. That is a 20% margin, because 200 is a fifth of the price, and a 25% markup, because 200 is a quarter of the cost.",
  "Choose Cost + markup % when you start from what an item costs you and want a shelf price. Choose Price + margin % when the market fixes your price and you need the highest cost that still leaves your margin.",
  "Say which basis you mean in every pricing conversation. A buyer asking for 25% and a seller hearing the other basis will land on two different prices from the same cost."],
 traps:["Symptom: the tool shows Enter cost and selling price. Cause: in the first mode a blank or zero cost or price stops the run. Fix: fill both fields, or switch mode if you only know one of them plus a percentage.",
  "Symptom: the price came out lower than expected. Cause: a 25% markup is only a 20% margin, so pricing for 25% on cost under-prices against a 25% margin target. Fix: use Price + margin % mode and read the cost you can afford.",
  "Symptom: a margin of 100% or more gives a zero or negative affordable cost. Cause: the tool does not block it, and profit cannot exceed the whole price. Fix: keep margin below 100% and check the equivalent markup line for a dash."],
 cheat:[{t:"Margin versus markup",c:["Cost","Price","Markup","Margin"],r:[["800","1000","25%","20%"],["50","100","100%","50%"],["60","100","66.7%","40%"]]},
  {t:"Formulas",c:["Measure","Formula",""],r:[["Margin","(price - cost) / price",""],["Markup","(price - cost) / cost",""],["Price from markup","cost x (1 + markup / 100)",""],["Cost from margin","price x (1 - margin / 100)",""]]}],
 recipes:[{t:"Cost 800, price 1000",note:"Margin 20 percent, markup 25 percent.",input:"",set:{mgMode:"cp",mgCost:"800",mgPrice:"1000"}}],
 faq:[["What is the difference between margin and markup?","Both describe the same profit against different bases. Margin divides profit by the selling price, markup divides it by the cost. On cost 800 and price 1,000 the profit is 200, which reads as 20% margin but 25% markup."],
  ["Which mode should I use to set a price?","Use Cost + markup % when your cost is known and the price is yours to set. Use Price + margin % when competitors or a contract fix the price and you need to know what cost you can afford underneath it."],
  ["Does the margin here include tax, fees and overheads?","No. It is gross margin on the two numbers you enter, so delivery, payment fees, returns, rent and tax are outside it unless you fold them into the cost field yourself before running the calculation."],
  ["Can margin be negative, and what does that mean?","Yes. If the selling price is below cost in the first mode, profit, margin and markup all print as negative values. That is a loss on every unit, and selling more units only makes the total loss larger."],
  ["Is my pricing data stored anywhere?","No. The figures are worked out on this page and are not saved, so a refresh returns the sample values of cost 800 and price 1,000. Copy the result into your pricing sheet if you need to keep it."]],
 related:["percentage","breakeven","discount-calc","roi-calc"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["sip-calc"]={
 lead:"Project what a fixed monthly investment could grow to at an assumed yearly return, showing the amount invested, estimated gains and maturity value.",
 steps:["Enter Monthly SIP, Expected return (% / year) and Years.", "Press Run.", "Compare Invested with Est. gains and Maturity value, then try a lower assumed return."],
 tips:["Worked example: a fictional 5,000 a month for 5 years at an example return of 10% a year invests 3,00,000 and projects gains of 90,412, for a maturity value of 3,90,412. Each monthly deposit is treated as invested at the start of its month.",
  "Always run a cautious return next to an optimistic one. The assumed rate is the single biggest lever in the projection, and a small change compounds across every one of the monthly deposits.",
  "Lengthening the period usually beats raising the monthly amount late, because early deposits compound longest. Compare starting now at a smaller amount with starting years later at a larger one before deciding you cannot begin."],
 traps:["Symptom: gains are exactly zero despite a return being entered. Cause: a negative expected return is not applied; the tool falls back to monthly amount times months. Fix: this calculator cannot model losses, so use ROI or CAGR on real values to see a fall.",
  "Symptom: invested amount is lower than expected for a part year. Cause: years are converted to whole months by rounding, so 1.04 years becomes 12 deposits, not 12.48. Fix: enter years that land on whole months, such as 1.5 for 18 deposits.",
  "Symptom: gains look far too small, such as 764 on 3,00,000 invested. Cause: the return was typed as a decimal, 0.10, instead of a percentage, 10. Fix: enter the expected return in percent per year.",
  "Symptom: every line shows zero with no warning. Cause: blank fields are read as zero rather than rejected. Fix: fill monthly amount, return and years, and check the invested line equals monthly amount times months before trusting gains.",
  "Symptom: the maturity value feels guaranteed. Cause: the formula assumes a smooth, constant return with no tax, fees, inflation or missed instalments, and the tool itself prints that it is an illustration only. Fix: treat it as arithmetic for planning, never as a forecast or advice."],
 cheat:[{t:"Reading the result",c:["Line", "Meaning"],r:[["Invested", "Monthly amount x number of months"], ["Est. gains", "Projected growth above what you put in"], ["Maturity value", "Invested plus estimated gains"], ["Months", "Years x 12, rounded to a whole number"]]},
  {t:"Assumptions built in",c:["Item", "Treatment"],r:[["Deposit timing", "Start of each month"], ["Return", "Constant, split into monthly rate"], ["Step-up deposits", "Not included"], ["Tax, fees, inflation", "Not included"], ["Negative return", "Ignored, gains show zero"]]}],
 recipes:[{t:"10,000 a month, 12 percent, 10 years",input:"",set:{sipM:"10000",sipR:"12",sipY:"10"}},{t:"A more cautious 8 percent",input:"",set:{sipM:"10000",sipR:"8",sipY:"10"}}],
 faq:[["Is this financial advice?","No. It is an arithmetic illustration at a return you assume, and the result says so on screen. Markets vary, returns are not guaranteed and can be negative, so speak to a licensed adviser before making investment decisions with real money."],
  ["What return should I assume?","That choice is yours, and it drives the whole answer. Run at least two example rates, one cautious and one optimistic, and plan around the cautious figure. Never type a return just because it makes the maturity value reach a target."],
  ["Does it allow for increasing my SIP each year?","No. The monthly amount stays fixed for the whole period, with no annual step-up. To approximate a step-up, run separate periods at each monthly amount, or accept that this projection understates a rising contribution plan."],
  ["Why are gains zero when I enter a negative return?","The formula only applies growth when the monthly rate is above zero, so a negative return falls back to deposits with no gains at all. That hides losses rather than showing them, so check a falling investment with the ROI calculator instead."],
  ["Are my investment figures stored or sent anywhere?","No. The monthly amount, return and years are calculated on this page and nothing is saved, so a refresh returns the starting values. Copy the maturity value if you want to compare scenarios later."]],
 related:["compound-interest", "cagr", "retirement-plan", "inflation-calc"],
 compare:[["Stackpile vs Calculator.net", "vs-calculator-net"]]
};

TOOL_DOCS["roi-calc"]={
 lead:"Measure the return on an investment from the amount invested and its final value, with an annualised rate when you give the years held.",
 steps:["Enter Invested, Final value and Years held.", "Press Run.", "Read Gain and ROI, then Annualised (CAGR) for comparing different holding periods."],
 tips:["Worked example: a fictional 40,000 growing to 50,000 over 4 years gives Gain 10,000, ROI 25.00% and Annualised (CAGR) 5.74% per year. The annualised figure is the one to compare against other investments held for different lengths of time.",
  "Include every cost in the amounts you enter. Brokerage, fees and tax paid reduce the real return, so subtract them from the final value, or add them to the amount invested, before running the calculation.",
  "Enter part years as decimals, such as 0.5 for six months. Annualising a short holding period magnifies it, so a quick gain can print a huge yearly rate that nobody should expect to repeat."],
 traps:["Symptom: the tool shows Enter the amount invested. Cause: the invested field is blank or zero, and ROI would divide by it. Fix: enter what you actually put in, including costs you want counted.",
  "Symptom: ROI shows -100.00% on an investment that still has value. Cause: a blank final value is read as zero, wiping out the whole amount on paper. Fix: fill the final value field; blank does not mean unchanged.",
  "Symptom: the annualised line reads NaN% per year. Cause: a negative final value makes the growth ratio negative, and a fractional power of a negative number is undefined. Fix: a loss beyond the amount invested needs absolute figures, not an annualised rate.",
  "Symptom: no annualised line appears at all. Cause: years held is blank or zero, so only gain and ROI print. Fix: enter the holding period in years, using decimals for part years, if you want the yearly rate.",
  "Symptom: two investments look equal at 50% ROI but performed very differently. Cause: plain ROI ignores time, so 50% over ten years is far weaker than 50% over one year. Fix: compare the annualised line whenever holding periods differ."],
 cheat:[{t:"Formulas",c:["Measure", "Formula"],r:[["Gain", "Final value - invested"], ["ROI", "(final - invested) / invested x 100"], ["Annualised", "(final / invested)^(1/years) - 1"], ["Loss example", "40,000 to 30,000 is -25.00% ROI"]]},
  {t:"Field behaviour",c:["Input", "What happens"],r:[["Blank invested", "Error, nothing calculates"], ["Blank final value", "Read as zero, ROI -100.00%"], ["Blank or zero years", "Annualised line omitted"], ["Negative final value", "Annualised shows NaN%"]]}],
 recipes:[{t:"1 lakh grows to 1.35 lakh in 2 years",input:"",set:{roiIn:"100000",roiOut:"135000",roiY:"2"}}],
 faq:[["Does it include costs and tax?","Only if you include them in the amounts you enter. The tool sees just two numbers, so fold brokerage, fees and tax into the invested or final value yourself. Leaving them out flatters the return, sometimes by several percentage points."],
  ["What is the difference between ROI and the annualised figure?","ROI is the total percentage gain over the whole holding period, however long that was. The annualised figure converts it into an equivalent steady yearly rate, so investments held for different periods can be compared on equal terms."],
  ["Can ROI be negative?","Yes. When the final value is below the amount invested, gain, ROI and the annualised rate all print negative, such as -25.00% ROI and -13.40% per year for 40,000 falling to 30,000 over two years. That is a real loss, stated plainly."],
  ["Does it handle extra deposits or withdrawals midway?","No. It assumes one amount in at the start and one value at the end. Money added or taken out during the period distorts both figures, so use a portfolio statement or a money-weighted return for that situation."],
  ["Is my investment data stored anywhere?","No. The amounts are worked out on this page and nothing is saved, so a refresh returns the starting values. Copy the ROI and annualised lines if you need them for a comparison table."]],
 related:["cagr", "compound-interest", "breakeven", "margin-calc"],
 compare:[["Stackpile vs Calculator.net", "vs-calculator-net"]]
};

TOOL_DOCS["cagr"]={
 lead:"Find the steady yearly growth rate that links a beginning value to an ending value over a number of years, with total growth and doubling time.",
 steps:["Enter Beginning value, Ending value and Years.", "Press Run.", "Read CAGR per year, then Total growth, Multiple and the doubling line."],
 tips:["Worked example: a fictional value growing from 50,000 to 80,000 over 4 years gives CAGR 12.47% per year, total growth of 60.0%, a multiple of 1.60 and doubling about every 5.9 years. Growing 50,000 by 12.47% four times lands back near 80,000.",
  "Use CAGR whenever periods differ, such as revenue over three years against users over five. The yearly rate puts both on the same footing, while total growth alone rewards whichever period ran longer.",
  "Check the multiple line as a quick sense test. A multiple below 1 means the value shrank, exactly 2 means it doubled, and the doubling time only prints when growth is positive."],
 traps:["Symptom: the tool shows Beginning, ending and years must all be positive. Cause: one field is blank, zero or negative, and the formula needs a positive ratio and period. Fix: enter all three as positive numbers; a value that fell to zero has no meaningful CAGR.",
  "Symptom: CAGR is negative and the doubling line shows a dash. Cause: the ending value is below the beginning, such as 80,000 falling to 50,000 over 4 years, giving -11.09% per year. Fix: that is correct for a decline; the dash simply means it never doubles at that rate.",
  "Symptom: a short burst annualises into a huge rate, such as doubling in 0.5 years printing 300.00% per year. Cause: fractional years are accepted and the exponent magnifies short periods. Fix: quote the total growth and period alongside any annualised figure from under a year.",
  "Symptom: CAGR looks smooth while the actual path was wild. Cause: only the two endpoints and the period enter the formula, so crashes and recoveries in between are invisible. Fix: look at year by year values before calling growth steady.",
  "Symptom: growth looks better than the cash you actually added. Cause: deposits or withdrawals during the period are counted as growth, because the tool cannot tell them apart. Fix: adjust the ending value for money put in or taken out, or use a return measure that handles cash flows."],
 cheat:[{t:"Formula",c:["Item", "Detail"],r:[["CAGR", "(ending / beginning)^(1 / years) - 1"], ["Total growth", "(ending / beginning - 1) x 100"], ["Multiple", "Ending / beginning"], ["Doubling in 5 years", "About 14.9 percent a year"], ["Doubling time", "ln(2) / ln(1 + CAGR), growth only"]]},
  {t:"Reading the output",c:["Line", "Watch for"],r:[["CAGR per year", "Compare across different periods"], ["Total growth", "Rewards longer periods, use with care"], ["Multiple below 1", "The value shrank"], ["Doubling dash", "Growth is zero or negative"]]}],
 recipes:[{t:"1 lakh to 2.5 lakh in 5 years",input:"",set:{cgB:"100000",cgE:"250000",cgY:"5"}},{t:"Revenue that doubled in 3 years",input:"",set:{cgB:"100",cgE:"200",cgY:"3"}}],
 faq:[["Can CAGR be negative?","Yes, whenever the ending value is positive but lower than the beginning. A fall from 80,000 to 50,000 over four years gives -11.09% per year and total growth of -37.5%. Both values must still be above zero for the calculation to run."],
  ["How is CAGR different from average yearly growth?","CAGR is the single steady rate that compounds from start to finish, so it accounts for growth building on growth. A simple average of yearly percentages ignores that compounding and usually overstates the rate that actually links the endpoints."],
  ["Does it matter what happened in the middle years?","Not to this tool. Only the beginning value, ending value and years are used, so a crash followed by a recovery can print the same CAGR as calm steady growth. Check the path separately if volatility matters to your decision."],
  ["Can I use it for revenue, users or traffic, not just money?","Yes. Any positive quantity measured at two points works, such as monthly users or website visits. Keep the units identical at both ends, and remember that one-off spikes at either endpoint will bend the yearly rate."],
  ["Is anything I enter stored or sent anywhere?","No. The values are calculated on this page and nothing is saved, so a refresh returns the starting figures. Copy the CAGR line if you are building a comparison across several periods."]],
 related:["roi-calc", "compound-interest", "rule72", "percentage"],
 compare:[["Stackpile vs Calculator.net", "vs-calculator-net"]]
};

/* Business documents. These entries sit after more-7.js in index.html load order,
   so they are the versions that render for these ids. */
TOOL_DOCS["gst-invoice"]={
 lead:"Build a complete GST tax invoice with seller, buyer, invoice and item sections, GSTIN checksum validation, the CGST plus SGST or IGST split decided by state and place of supply, a live A4 preview, and PDF or print export. Everything runs in your browser.",
 steps:["Fill the Seller section: business name, GSTIN (checked for format and checksum as you type), state, address and contact details.","Fill the Buyer section. Leave the buyer GSTIN blank for an unregistered buyer; a valid GSTIN fills the buyer state for you.","In the Invoice section set the number, date, due date, place of supply, theme, and the reverse charge and round off options.","Add item rows with description, HSN or SAC code, quantity, unit, price, discount and GST rate (0, 5, 12, 18 or 28 percent).","Add payment details, notes, terms, logo and signature if you want them, then check the preview and the compliance checklist.","Download the PDF, print it, or save a JSON backup you can import later."],
 tips:["Worked example: the fictional demo sells design at 50,000 and hosting at 12,000 less 10 percent discount, so taxable value is 60,800. Seller in Telangana, place of supply Karnataka, so IGST at 18 percent is 10,944 and the total payable is 71,744, written out in words on the invoice.",
  "The tax head follows the place of supply, not the buyer address alone. Same state as the seller gives CGST plus SGST halves; a different state gives one IGST line. The Invoice section states which head is active and why.",
  "Add your UPI id in Payment and notes and the invoice carries a QR code for the exact total payable. Check the id character by character: the QR pays exactly what is typed."],
 traps:["Symptom: the GSTIN message says the check character does not match. Cause: one of the 15 characters is mistyped, even though the shape looks right. Fix: compare against the registration certificate; the message names the expected check character.",
  "Symptom: the invoice shows IGST when you expected CGST plus SGST. Cause: the place of supply differs from the seller state, or one of them is not chosen yet. Fix: set both states in the Seller and Invoice sections and read the tax head note.",
  "Symptom: Download PDF is disabled. Cause: the invoice total is zero because no item has a price yet. Fix: add at least one priced item row; the button explains itself on hover.",
  "Symptom: templates and history buttons are disabled. Cause: saving is off by default, so nothing is kept on the device. Fix: turn on Remember on this device first; turning it off again deletes the saved data."],
 cheat:[{t:"Formulas used",c:["Item","Formula"],r:[["Line taxable","Qty x Price x (1 - Discount / 100)"],["CGST and SGST","Each half of Taxable x Rate / 100, same-state supply"],["IGST","Taxable x Rate / 100, inter-state supply"],["Total payable","Taxable + tax + other charges, rounded if ticked"],["Reverse charge","Tax shown, not added to the amount payable"]]},
  {t:"What the invoice carries",c:["Field","Present?"],r:[["Seller and buyer GSTIN with checksum check","Yes"],["HSN or SAC per item, per-item rate","Yes"],["Place of supply, reverse charge flag","Yes"],["Amount in words and tax summary","Yes"],["UPI QR, bank details, logo, signature","Yes, optional"],["Saved profile, templates, history","Only with opt-in saving"]]}],
 faq:[["When do I charge CGST plus SGST instead of IGST?","When the place of supply is in the same state as the seller, GST splits into CGST and SGST halves. When it is a different state, the same tax is charged as one IGST line. The tool decides from the states you choose and shows its reasoning in the Invoice section."],
  ["Does the tool check my GSTIN or decide the rate?","It checks GSTIN format, state code and the mod-36 check character for both parties, and it fills state and PAN from a valid GSTIN. It does not decide your rate: pick the slab for your goods or service and confirm it on the official GST portal before issuing."],
  ["Is my invoice data uploaded or saved?","Nothing is uploaded. Saving is off by default; only if you turn on Remember on this device are your profile, templates, history and next invoice number kept in this browser, where Settings Clear data and the tool clear button can remove them."],
  ["What does reverse charge change on the invoice?","The tax is still calculated and shown in the tax summary, with a reverse charge note, but it is not added to the total payable because the recipient pays it directly. Confirm that reverse charge applies to your supply before using it."],
  ["GST Invoice, Invoice Generator or GST Filing Prep?","Use GST Invoice for a formal Indian tax invoice with GSTIN checks and the correct tax head. Use Invoice Generator for quotes, receipts and purchase orders in other currencies. Use GST Filing Prep to summarise many invoices before filing. Before you send it, run the [[blog:gst-invoice-checklist|GST invoice checklist]]."]],
 related:["gst-calc","gst-filing","invoice-gen","proforma-invoice","upi-qr"]
,compare:[["GST invoice checklist","gst-invoice-checklist"],["CGST plus SGST vs IGST","cgst-sgst-vs-igst"]]};

TOOL_DOCS["invoice-gen"]={
 lead:"A live document studio for invoices, receipts, quotes and purchase orders. The paper preview updates as you type, and you export a PDF or print.",
 steps:["Pick the document type and one of the three templates, then fill From, Bill to, number, date, due date and currency.","Add line items with quantity, price and an optional per-line discount percentage, using + Add line for more rows.","Choose Single tax or Split tax (CGST + SGST), then set the full tax rate, overall discount and shipping.","Replace the sample payment link with your own UPI or payment details, or clear it, and add a logo, signature, stamp and notes.","Check the preview, then Download PDF or Print / Save as PDF."],
 tips:["Worked example: 2 x 30,000 plus 10 x 2,000 with 10% line discount gives a subtotal of 78,000. A 5% overall discount leaves 74,100 taxable; 18% split tax adds 6,669 plus 6,669, and 500 shipping makes the total 87,938.",
  "In Split tax mode type the full rate, such as 18, even though the field label mentions each half. The studio halves it for display, printing GST 9% plus GST 9% with the same total tax as single mode.",
  "Use JSON backup before clearing browser data or moving devices. The backup file holds the document fields and items, and Restore JSON brings that draft back into the studio."],
 traps:["Symptom: split tax shows 4.5% plus 4.5% when you wanted 9% each. Cause: you typed 9, and the studio halves the rate you enter for the two lines. Fix: enter the full 18% rate and let it print 9% plus 9%.",
  "Symptom: the QR code points to a stranger. Cause: the payment field starts with a sample UPI link and the QR encodes that text exactly, with no amount added. Fix: paste your own payment link, or clear the field to drop the QR.",
  "Symptom: a new invoice reuses an old number. Cause: your draft auto-saves in this browser and reopens with its number; the INV sequence only advances when no draft exists. Fix: edit the Number field yourself for each document you issue."],
 cheat:[{t:"Formulas used",c:["Item","Formula"],r:[["Line amount","Qty x Price x (1 - line discount / 100)"],["Subtotal","Sum of line amounts"],["Discount","Subtotal x overall discount / 100"],["Taxable","Subtotal - Discount, never below zero"],["Tax","Taxable x Tax % / 100"],["Total","Taxable + Tax + Shipping"]]},
  {t:"Settings worth knowing",c:["Setting","Behaviour"],r:[["Line discount","Capped at 90% per line"],["Shipping","Added after tax, not taxed"],["Currencies","USD, INR, EUR, GBP, JPY, AUD, CAD, SGD, AED, CHF"],["PDF description","Cut at 48 characters per line"],["Draft and clients","Saved in this browser only"]]}],
 faq:[["How do I show CGST and SGST instead of one tax line?","Choose Split tax (CGST + SGST) and type the full rate, for example 18. The preview and PDF then print two equal halves of 9% each with the same total. Rename the tax in the Tax name field if you need different labels."],
  ["Does the invoice show the total in words or my GSTIN?","No. There is no amount-in-words line and no GSTIN field; your details line under From is free text, so type your GSTIN there if it must appear. For a text invoice with the IGST note, use the GST Invoice Generator."],
  ["What does the payment QR code contain?","It encodes exactly the text in the Payment link / UPI field, and the studio does not insert the invoice total into it. Build a link with the amount in the UPI QR Generator if the payer should see a fixed amount."],
  ["Where is my draft kept, and who can see it?","The draft, saved clients and invoice sequence are kept in this browser's local storage on this device, not uploaded. Clearing site data removes them, which is why the JSON backup button matters before you clean up."],
  ["Invoice Generator, GST Invoice or Quote Generator?","Use this studio for a designed PDF with logo, stamp and QR. Use GST Invoice Generator for plain text with the CGST, SGST and IGST figures. Use Quote Generator for a quick text quotation with a validity date and no tax."]],
 related:["receipt-gen","quote-gen","purchase-order","proforma-invoice","gst-invoice","upi-qr"]
};

TOOL_DOCS["quote-gen"]={
 lead:"Create a clean text quotation from item lines, with a validity date, ready to paste into email or chat. Tax is left out and noted as extra.",
 steps:["Fill From, Prepared for and Valid for (days), which starts at 30.","Enter one item per line as Item | Qty | Rate, using plain numbers without commas.","Press Run, check every line survived, then copy the quote and edit the text before sending."],
 tips:["Worked example: setup at 1 x 85,000 plus a workshop at 2 x 30,000 totals 145,000. With Valid for set to 30, the quote prints today's date and a valid-until date 30 days later, and closes by saying taxes are extra as applicable.",
  "State the tax position in your covering message as well. The quote total carries no GST, so a client comparing it with a tax-inclusive rival quote needs that said plainly.",
  "Keep the item wording close to what the final invoice will say. Reusing the same descriptions makes the quote-to-invoice step a copy rather than a rewrite."],
 traps:["Symptom: the tool shows Add lines like: Item | Qty | Rate. Cause: no line had three pipe-separated fields with numeric quantity and rate. Fix: write each item as Item | Qty | Rate, for example Workshop | 2 | 30000.",
  "Symptom: an item is missing from the quote with no warning. Cause: lines with a missing field or a non-numeric quantity or rate are skipped silently. Fix: count the numbered lines in the output against your input before sending.",
  "Symptom: the valid-until date is today or in the past. Cause: a blank or zero validity falls back to 30 days, but a negative number is used as typed. Fix: enter a positive whole number of days."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Line amount","Qty x Rate"],["Total","Sum of line amounts"],["Valid until","Today + validity days"],["Tax","Not added; noted as extra"]]}],
 faq:[["Does the quote add GST or show CGST and SGST?","No. The total is the sum of quantity times rate, and the closing line says taxes are extra as applicable. Work out the tax with the GST Calculator and state it separately, or move to the Invoice Generator when the job is confirmed."],
  ["Is there a quote number or amount in words?","Neither is generated. The output carries your name, the client name, the date and the valid-until date only, so add your own reference number at the top if your records or the client need one to quote back."],
  ["Can I send this as a PDF with my logo?","Not from this tool, which produces plain text for pasting. Open the Invoice Generator, switch its document type to Quote, and you get the same items on a designed page with logo, signature and PDF export."],
  ["What happens to my client details after I run it?","Nothing is uploaded or stored. The names and rates exist only on this page, so refreshing restores the sample text. Save the copied quote with the client thread if you may need to honour or revise it later."],
  ["Quote, proforma or invoice: which should I send?","Send a quote while the client is deciding, since it carries a validity date and no tax. Send a proforma when you want payment or an advance before delivery, and a tax invoice once the sale is made."]],
 related:["invoice-gen","proforma-invoice","purchase-order","email-signature","gst-calc"]
};

TOOL_DOCS["receipt-gen"]={
 lead:"The same document studio as the Invoice Generator, opening in Receipt mode with a thermal-paper look. You can switch it to an invoice, quote or purchase order.",
 steps:["Confirm the Receipt document type is selected, then enter your store details, number, date and currency.","Add line items with quantity, price and an optional line discount.","Set tax, overall discount and shipping, and pick a stamp such as PAID if the receipt proves payment.","Check the thermal-style preview, then print it or export a PDF."],
 tips:["Worked example: coffee at 2 x 150 plus a sandwich at 1 x 220 gives a subtotal of 520. With tax set to 5% in single mode the receipt adds 26 and prints a total of 546, with the PAID stamp across the paper.",
  "Switch the document type to Invoice to reuse the same items, client and totals as a full invoice. The number and dates carry over, so update them before issuing the second document.",
  "Write what the receipt proves in the Notes field, such as the payment method or the invoice it settles. The note prints under the number and date on the receipt preview."],
 traps:["Symptom: the downloaded PDF does not look like the thermal preview. Cause: PDF export always builds an A4 document with the receipt labels, while the narrow paper look is the on-screen preview. Fix: use Print / Save as PDF for the preview layout.",
  "Symptom: there is no cash tendered or change line. Cause: this studio receipt totals items, discount, tax and shipping only. Fix: note cash and change in the Notes field, or use POS Bill Generator for a quick till-style text bill.",
  "Symptom: the receipt number starts with INV. Cause: the studio shares one draft and number sequence with the Invoice Generator. Fix: edit the Number field to your receipt series, such as RCPT-1042, before printing."],
 cheat:[{t:"Totals",c:["Item","Formula"],r:[["Line amount","Qty x Price x (1 - line discount / 100)"],["Taxable","Subtotal - overall discount, never below zero"],["Tax","Taxable x Tax % / 100"],["Total","Taxable + Tax + Shipping"]]},
  {t:"Receipt mode versus invoice mode",c:["Part","Receipt preview"],r:[["Bill to block","Not shown"],["Logo, signature, payment QR","Not shown"],["Stamp, number, date, note","Shown"],["Draft storage","Shared with Invoice Generator"]]}],
 faq:[["Can the receipt show CGST and SGST as two lines?","Yes. Choose Split tax (CGST + SGST) and enter the full rate, such as 5 or 18; the totals print two equal halves. Single tax mode prints one combined tax line instead, with the same total either way."],
  ["Is this receipt a GST tax invoice?","No. It has no GSTIN field, buyer GSTIN, HSN codes or amount in words, so it works as proof of payment rather than a tax document. Issue a GST invoice as well when the buyer needs one for their records."],
  ["Where do my store details and items go?","They auto-save as a draft in this browser's local storage, shared with the Invoice Generator, and are not uploaded. Clearing site data wipes the draft and saved clients, so keep a JSON backup of anything you reuse."],
  ["How do I add a UPI QR for the customer to scan?","The receipt preview does not draw the payment QR even when the payment field is filled. Switch to Invoice mode for a document with the QR, or make a standalone code with the UPI QR Generator for the counter."],
  ["Receipt Generator or POS Bill Generator for my shop?","Use this studio when you want a designed, printable receipt with a PAID stamp and saved draft. Use POS Bill Generator when you want fast monospace text with the GST line, ready to paste into a printer app or message."]],
 related:["invoice-gen","pos-bill","quote-gen","tip-calc","upi-qr"]
};

TOOL_DOCS["pos-bill"]={
 lead:"Run a point-of-sale billing counter in your browser: catalogue with categories, search, SKU and barcode lookup, camera barcode scanning with fallbacks, stock, cart with steppers and discounts, Cash, UPI, Card and split payments, hold and resume, thermal and A4 receipts by print, PDF or ESC/POS printer, history, day totals and reports.",
 steps:["In the Catalogue tab, replace the fictional starter products with your own: name, category, SKU, barcode, price, GST rate and stock if you track it.","On the Bill tab, tap products, search by name, SKU or barcode and press Enter on an exact code, or Start camera scan and point at a barcode. Without a camera detector, scan from an image, type the code, or use a hardware scanner.","Adjust quantities with the steppers, set line discounts and a bill discount, and add customer details if needed.","Enter Cash, UPI or Card amounts (split across modes if needed), or use an Exact button. Change due is shown before you complete.","Complete the bill, then print on 58mm, 80mm or A4, download the receipt PDF, or Send to printer (ESC/POS) using the printer method chosen in Settings: .bin file, WebUSB or Web Serial, with optional paper cut and drawer kick.","Check History and day totals for reprint, void, payment split and tax reports."],
 tips:["Worked example: two masala dosas at 120 and one water at 20 less 10 percent line discount give a subtotal of 258 with prices including GST. A 10 percent bill discount takes off 25.80 and rounding settles the total at 232.",
  "Set the tax-inclusive switch to match your price list. With it on, GST is backed out of the price for the CGST and SGST split; with it off, GST is added on top. The totals line states which mode is active.",
  "Hold a bill when a customer steps away, serve the next person, then resume it from the Held bills list. Held bills survive only if saving is on or you download a backup."],
 traps:["Symptom: Complete bill is disabled. Cause: the bill is empty, or payment entered so far is short of the total. Fix: add a product and complete the payment; the button title and payment line name the shortfall.",
  "Symptom: a product cannot be added. Cause: its tracked stock has reached zero. Fix: restock it in the Catalogue tab, or clear the stock field if you do not track that item.",
  "Symptom: totals look higher than the shelf price. Cause: the tax-inclusive switch is off, so GST is being added on top of catalogue prices. Fix: turn it on in Settings if your prices already include GST.",
  "Symptom: catalogue and history vanished after a refresh. Cause: saving is off by default. Fix: turn on Remember on this device in Settings, or keep a backup JSON and restore it."],
 cheat:[{t:"Bill maths",c:["Item","Formula"],r:[["Line amount","Qty x Price x (1 - line discount / 100)"],["Taxable, inclusive prices","Amount / (1 + rate / 100)"],["Taxable, exclusive prices","Amount, with tax added on top"],["CGST and SGST","Each half of the line tax"],["Total","Subtotal less bill discount, rounded to the rupee"]]},
  {t:"Receipts and reports",c:["Output","Use"],r:[["Thermal 58mm or 80mm","Counter receipt printers"],["ESC/POS .bin / WebUSB / Web Serial","Direct thermal printing, optional cut and drawer kick"],["A4","Full-page receipt or PDF"],["Day report CSV","Sales, tax, payment split and bill list"],["Backup JSON","Move catalogue and history between devices"]]}],
 faq:[["Can one bill mix GST rates and discounts?","Yes. Each product carries its own rate, each cart line can carry its own discount, and a bill discount applies on top. The receipt and day report break tax down by rate."],
  ["How do split payments and change work?","Enter the amount taken by each mode. The payment line shows what is still due, or the change to return when cash overpays. A bill can only complete once payment covers the total."],
  ["What happens when a bill is voided?","It stays in history marked VOID, leaves the day totals, and tracked stock comes back. Voiding is for genuine mistakes; the record is kept rather than deleted."],
  ["Is my shop data uploaded or saved?","Nothing is uploaded. Saving is off by default; turn on Remember on this device to keep catalogue, settings, held bills and history in this browser, removable with the clear button or Settings Clear data."],
  ["POS Bill or GST Invoice Generator?","Use POS Bill for fast counter sales and receipts. Use the GST Invoice Generator when a customer needs a formal tax invoice with buyer GSTIN, place of supply and the full tax summary."],["Why will the camera not scan?","Camera scanning needs the browser BarcodeDetector and camera permission. The tool says which is missing and offers Scan from image, typing the code, or a hardware scanner, which types the code and Enter for you."],["Which printer method should I pick?","Browser print for any printer the system knows. ESC/POS .bin to prove the bytes or feed a printer utility. WebUSB for USB thermal printers and Web Serial for serial or Bluetooth-SPP models, in browsers that expose them; test one small bill first."]],
 related:["receipt-gen","gst-invoice","gst-calc","invoice-gen","upi-qr"]
};

TOOL_DOCS["gst-filing"]={
 lead:"Prepare GST filing data in editable review tables: import outward invoices from CSV, JSON, pasted lines or batch OCR of up to 20 invoice images, catch duplicates, GSTIN checksum errors and tax-maths mismatches, view annexure schedules by place of supply and rate, keep a purchase register with ITC marks you decide, then export GSTR-1 style B2B and B2C sheets, a GSTR-3B style summary, annexure and purchase register. Prep only, verify before filing.",
 steps:["Enter your seller GSTIN (checksum-checked) and the return period.","Add invoices: type rows, import a CSV or JSON file, paste Invoice | Buyer GSTIN | Taxable | Rate lines, or Batch OCR up to 20 invoice images into draft rows with duplicate and error flags.","Review the table. Flagged rows name the exact problem: duplicate, bad GSTIN checksum, tax that does not match the rate, wrong tax head, or invoice value that is not taxable plus tax.","Use Fill tax split from rate if CGST, SGST and IGST columns are empty, then check them against the actual invoices.","Check the Annexure tab schedules cross-foot to the summary, record purchases in the Purchase register and mark ITC eligible, ineligible or review yourself.",
  "Export the Excel workbook (B2B, B2C, 3B, Annexure and Purchase register sheets), individual CSVs, or a JSON backup.","Verify every figure against your books and the GST portal before filing."],
 tips:["Worked example: the fictional demo has an inter-state B2B invoice at 50,000 taxable and 18 percent IGST 9,000, a same-state B2B invoice at 20,000 with CGST and SGST 1,800 each, and a B2C sale at 1,200 and 5 percent. Taxable totals 71,200 and tax 12,660.",
  "Import CSV with clear headers (Invoice number, Date, Buyer, GSTIN, Place of supply, Taxable, Rate, CGST, SGST, IGST, Invoice value) and the columns map themselves. A place of supply written as a state name or a two-digit code both work.",
  "OCR is a draft, not a reading you can file from. It pulls the GSTIN, invoice number, largest amount and rate it can find, and the review checks then test those values like any typed row."],
 traps:["Symptom: a row is flagged as a possible duplicate. Cause: another row has the same invoice number and buyer GSTIN. Fix: check whether the invoice was imported twice or genuinely reissued, then delete or renumber.",
  "Symptom: tax charged does not match the rate. Cause: the CGST, SGST and IGST columns do not add up to rate percent of taxable value, often because invoice value including tax was entered as taxable. Fix: enter taxable value before tax, or use Fill tax split from rate and verify.",
  "Symptom: the wrong tax head is flagged. Cause: place of supply and your state imply IGST but CGST and SGST were entered, or the reverse. Fix: correct the place of supply if it is wrong; otherwise move the tax to the right head.",
  "Symptom: export buttons are disabled. Cause: the table has no invoice rows yet. Fix: add, import or paste at least one invoice."],
 cheat:[{t:"Checks run on every row",c:["Check","Rule"],r:[["Duplicate","Same invoice number and buyer GSTIN as an earlier row"],["GSTIN","Format, state code and mod-36 check character"],["Tax maths","CGST plus SGST plus IGST equals rate percent of taxable, within 1 rupee"],["Tax head","Same state means CGST plus SGST, different state means IGST"],["Invoice value","Taxable plus tax, within 1 rupee"]]},
  {t:"Exports",c:["File","Contents"],r:[["Excel workbook","GSTR-1 B2B, B2C, GSTR-3B summary, Annexure and Purchase register sheets"],["Annexure CSV","B2B/B2C by place of supply and rate, cross-footed"],["Purchase register CSV","Supplier rows with your ITC marks and totals"],["B2B and B2C CSV","One row per invoice with place of supply and tax heads"],["3B summary CSV","3.1(a) outward taxable supplies with rate-wise split"],["JSON backup","Rows and settings, restorable in this tool"]]}],
 faq:[["Does this file my GSTR-1 or GSTR-3B?","No. It is a preparation aid with no portal connection. It checks and summarises the rows you enter and exports sheets you can reconcile against your books; filing itself happens on the official GST portal."],
  ["Which rate should each row carry?","The rate actually charged on that invoice. The tool never decides rates or rules for you; it only tests whether the tax columns match the rate you selected. Confirm slabs on the official portal."],
  ["How are B2B and B2C decided?","A row with a buyer GSTIN counts as B2B; a blank GSTIN or URD counts as B2C. The GSTIN is also checksum-checked, so a mistyped B2B GSTIN is flagged rather than silently accepted."],
  ["Is my invoice data uploaded or stored?","No. Rows live in the tab only, OCR runs on your device, and closing the tab discards everything. Download the JSON backup if you want to resume later."],
  ["GST Filing Prep or GST Invoice Generator?","Create individual tax invoices with the GST Invoice Generator. Bring the finished invoices here at period end to review, de-duplicate and summarise them before filing."],["Who decides ITC eligibility?","You do, row by row in the purchase register. Imported purchases start at review, and the tool only totals the marks you set."],["What does the annexure check prove?","That the place-of-supply and rate schedules add back to the summary taxable and tax exactly. It proves internal consistency, not that the rows match your books."]],
 related:["gst-invoice","gst-calc","vat-calc","invoice-gen"]
};

TOOL_DOCS["credit-note"]={
 lead:"Issue a text credit note against an invoice for returned or over-billed items, with the credited total. The credit is applied in your own accounts.",
 steps:["Enter the invoice reference and a Reason, replacing the sample values the fields start with.","Enter one credited item per line as Item | Qty | Rate, at the rate originally billed.","Press Run, check every line appears, then copy the note and record it against the invoice."],
 tips:["Worked example: damaged units returned at 2 x 1,499 plus an over-billed licence at 1 x 5,000 gives a total credited of 7,998. The note names the invoice it sits against and states that the credit reduces the amount payable.",
  "Credit at the original invoice rate, not today's price. Matching the billed rate keeps the customer's ledger and your sales register telling the same story.",
  "Write a specific reason, such as goods returned on a date or a duplicated line. A vague reason invites the customer, and later an auditor, to ask what the credit was for."],
 traps:["Symptom: running it stops with the message Add lines like: Item | Qty | Rate. Cause: no line had three fields with numeric quantity and rate. Fix: write each credited item as Item | Qty | Rate with plain numbers.",
  "Symptom: the credited total does not match the invoice reduction. Cause: the tool adds no tax line, so crediting tax-inclusive rates and tax-exclusive rates gives different totals. Fix: decide which basis the original invoice used and credit on that same basis.",
  "Symptom: an item is missing from the note. Cause: lines with a non-numeric quantity or rate are skipped without a warning. Fix: count the numbered lines in the output against your input before issuing."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Line credit","Qty x Rate"],["Total credited","Sum of line credits"],["Tax","Not added or split"],["Date","Today, filled in for you"]]}],
 faq:[["Does the credit note adjust GST or my filing by itself?","No. It is a text document with no tax split, GSTIN fields or portal connection, so any tax adjustment and return reporting remain yours to make. Confirm how credit notes must be reported for your case before issuing one."],
  ["Is there a credit note number?","No number is generated; the note carries the invoice reference, reason and today's date only. Add your own sequential credit note number at the top so the document can be traced in both ledgers later."],
  ["Should the rate include the tax I charged?","Use the same basis as the invoice you are correcting, and say so in the reason or a covering line. The tool simply multiplies quantity by rate, so mixing bases is the fastest way to over-credit or under-credit a customer."],
  ["Is anything stored or sent when I run it?","No. The note is built on this page and nothing is saved, so a refresh restores the sample invoice reference and reason. File the copied note with the original invoice in your own records."],
  ["Credit note or a fresh corrected invoice?","Use a credit note when part of an issued invoice is being reversed, such as returns or an over-billed line, so the original stays on record. Reissue only where your process and rules allow cancelling the first document."]],
 related:["invoice-gen","gst-invoice","packing-slip","quote-gen","gst-filing"]
};

TOOL_DOCS["proforma-invoice"]={
 lead:"Build a text proforma invoice from seller, buyer and item lines, with GST at a fixed 18% shown separately. A proforma is not a tax invoice.",
 steps:["Type the seller on the first line and the buyer on the second line.","Add items as Description | Qty | Rate on the following lines, using plain numbers without commas.","Press Run and copy the result, then add payment terms, validity and your reference number."],
 tips:["Worked example: website design at 1 x 80,000 plus hosting setup at 1 x 12,000 gives a subtotal of 92,000. The fixed 18% GST line adds 16,560, for a total of 108,560, under a closing line that says proforma, not a tax invoice.",
  "Use a proforma to request payment or an advance before delivery, when the client needs a document to process internally. Follow it with a real tax invoice once the sale is made.",
  "Put the advance percentage and due date in your covering message, since the document itself carries only the agreed-terms line at the foot."],
 traps:["Symptom: the tool shows Need seller, buyer, then at least one item line. Cause: fewer than three non-empty lines were entered. Fix: seller first, buyer second, then at least one item line.",
  "Symptom: the seller and buyer are wrong. Cause: blank lines are ignored, so an extra heading line at the top shifts everything down one place. Fix: start directly with the seller name on the first line you type.",
  "Symptom: GST is charged at 18% on goods taxed at another rate. Cause: the rate is fixed in this tool with no menu. Fix: edit the copied text and recompute, or use the GST Invoice Generator where the rate is selectable."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Line amount","Qty x Rate"],["Subtotal","Sum of lines"],["GST","Subtotal x 18%, fixed"],["Total","Subtotal + GST"]]}],
 faq:[["Why is GST fixed at 18% with no rate choice?","That is how this quick text tool is built, and the 18% is not split into CGST and SGST or shown as IGST. If your supply carries another rate or needs the split, build the document in the GST Invoice Generator instead."],
  ["Can the buyer claim input tax credit on a proforma?","The document itself states it is not a tax invoice, so treat it as a payment request rather than a tax document. Issue the proper tax invoice when the supply happens, and let the buyer rely on that."],
  ["Is there a proforma number, GSTIN or validity date?","None are generated. The output carries seller, buyer, today's date, items and totals only, so add your reference number, GSTIN and how long the prices hold before you send it to the client."],
  ["Where does my pricing go when I run this?","Nowhere. The proforma is assembled on this page and nothing is stored, so a refresh clears it back to the sample. Save the copied text with the client thread if the advance terms may be questioned later."],
  ["Proforma or quote: which fits an advance payment?","A quote suits the decision stage, with a validity date and tax noted as extra. A proforma suits the payment stage, showing the GST-inclusive total the client is being asked to pay or advance against."]],
 related:["gst-invoice","invoice-gen","quote-gen","purchase-order","gst-calc"]
};

TOOL_DOCS["timesheet-invoice"]={
 lead:"Turn timesheet lines into a text invoice with per-line amounts, total hours and total due, using a default hourly rate where a line has none.",
 steps:["Set the Default rate per hour and your From details.","Enter one line per day as Date | Hours | Rate, leaving Rate blank to use the default.","Press Run, check the total hours against your timesheet, then copy the invoice."],
 tips:["Worked example: 6.5 hours, 7 hours and 4 hours, all at 1,500 an hour with the last line using the default rate, gives line amounts of 9,750, 10,500 and 6,000. The invoice totals 17.5 hours and 26,250 due.",
  "Use decimal hours such as 6.5 for six and a half. Writing 6:30 makes the hours field non-numeric and the line is dropped from the invoice.",
  "Mix rates by filling the Rate field only on lines that differ, such as weekend or on-call work. Blank-rate lines fall back to the default you set at the top."],
 traps:["Symptom: the tool shows Add lines like: 2026-12-01 | 6.5 | 1500. Cause: no line had a label plus numeric hours. Fix: give each day a date, decimal hours and an optional rate, separated by pipe characters.",
  "Symptom: total hours are short of your timesheet. Cause: lines with non-numeric hours, such as 6:30 or a note in the hours field, are skipped silently. Fix: convert times to decimals and count output lines against input lines.",
  "Symptom: a day bills at zero. Cause: a rate typed as 0 is honoured as free work, while a blank rate uses the default, and a blank default is also zero. Fix: leave the rate empty for the default, or set the default before running."],
 cheat:[{t:"Formulas",c:["Term","Formula"],r:[["Line amount","Hours x Rate"],["Total hours","Sum of hours"],["Total due","Sum of line amounts"],["Tax","Not added; noted as extra"]]}],
 faq:[["Does the invoice add GST on my hours?","No. The total due is hours times rate, closing with a note that taxes are extra as applicable. Work out GST with the GST Calculator and add the tax line yourself, or rebuild the bill in the Invoice Generator."],
  ["Is there an invoice number, client name or due date?","None are generated. The output carries your From line, today's date, the day lines and the totals, so add the client, your invoice number and payment terms at the top before sending it."],
  ["Can one invoice carry two different hourly rates?","Yes. Set the common rate as the default, then type the other rate on the lines that differ, such as a higher weekend rate. Each line multiplies its own hours by its own rate before the totals are summed."],
  ["Are my hours or rates uploaded or saved?","No. The invoice is built on this page and nothing is stored, so a refresh restores the sample lines. Keep the copied invoice with the timesheet it came from in case the client queries a day."],
  ["Timesheet invoice or the Invoice Generator studio?","Use this tool when the bill is really a list of days and hours that the client may audit line by line. Use the studio when you want a designed PDF with tax split, stamp, logo and payment QR."]],
 related:["invoice-gen","freelance-rate","salary-convert","expense-report","gst-calc"]
};

TOOL_DOCS["vat-calc"]={
 lead:"Add tax to a net amount, or remove tax from a gross amount, at any rate you type, for GST, VAT or sales tax. One direction at a time.",
 steps:["Enter the Amount and the Tax rate (%), which starts at 18.","Choose the mode: Amount is NET, add tax, or Amount is GROSS, remove tax.","Press Run and read the net, tax and gross figures."],
 tips:["Worked example: a net 10,000 at 18% gives tax of 1,800 and a gross of 11,800. Switching to remove mode with 11,800 returns the same pair, net 10,000 with 1,800 of tax inside it, because the gross is divided by 1.18.",
  "Check which figure you are holding before choosing the mode. A supplier quote before tax is net; a shelf price or paid bill total is usually gross.",
  "Type fractional rates when you need them, such as 2.5. Unlike the GST Calculator menu, this rate field accepts any number, including zero for a tax-free check."],
 traps:["Symptom: removing tax gives a lower net than expected. Cause: subtracting 18% from 11,800 gives 9,676, but the correct net is 10,000. Fix: use remove mode, which divides by 1 plus the rate instead of subtracting the rate.",
  "Symptom: the tax line shows zero. Cause: a blank amount or blank rate is read as zero here, with no fallback rate. Fix: fill both fields, remembering the rate is a percentage such as 18, not a decimal such as 0.18.",
  "Symptom: the result has no CGST and SGST halves. Cause: this calculator reports one combined tax figure for any tax system. Fix: use the GST Calculator when you need the Indian split shown."],
 cheat:[{t:"Formulas",c:["Mode","Formula"],r:[["Add tax (net given)","Gross = Net x (1 + rate/100)"],["Tax on net","Net x rate / 100"],["Remove tax (gross given)","Net = Gross / (1 + rate/100)"],["Tax inside gross","Gross - Net"]]}],
 faq:[["When do I add tax and when do I remove it?","Add tax when your figure is the price before tax and you need the amount to charge. Remove tax when your figure already includes tax, such as a paid total, and you need the base value and the tax hidden inside it."],
  ["VAT Calculator or GST Calculator for an Indian invoice?","Use the GST Calculator for the built-in 5%, 12%, 18% and 28% rates with CGST and SGST halves and both directions at once. Use this tool for any other rate, or for VAT and sales tax outside India."],
  ["Why is dividing by 1.18 different from taking 18% off?","Because the 18% was charged on the smaller net amount, not on the gross. Taking 18% off 11,800 removes 2,124, while the tax actually inside is 1,800, which dividing by 1.18 recovers exactly."],
  ["Does the tool round to whole rupees or paise?","Figures print with up to two decimal places and no forced rounding to whole rupees. If your invoice rounds each line or the total, apply that rule yourself after copying, since rounding practice varies by place and system."],
  ["Is my amount stored or sent anywhere?","No. The calculation happens on this page and nothing is saved, so a refresh returns the sample amount of 10,000 at 18%. Copy the result into your invoice or spreadsheet before you close the tab."]],
 related:["gst-calc","gst-invoice","percentage","invoice-gen"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

/* ---------- Design ---------- */
TOOL_DOCS["contrast"]={
 lead:"Check whether a text colour on a background meets WCAG contrast ratios, with pass or fail for AA normal text, AA large text and AAA normal text.",
 steps:["Enter the foreground and background as two six digit HEX colours, separated by a comma or space.", "Press Run.", "Read the contrast ratio and the three PASS or FAIL lines."],
 tips:["Worked example: #7A1F3D on #FFF7ED gives a contrast ratio of 9.46 : 1, passing AA normal text, AA large text and AAA normal text. Darkening the text or lightening the background is what moves a failing pair like this into safety.",
  "Aim for AA on everything, and reach for AAA on long reading text, small labels and anything shown in bright sunlight. A pair that only just passes on your monitor may fail on a dim phone outdoors.",
  "Test every state, not just the default: hover, focus, disabled, placeholder and selected text often use lighter colours. Run each foreground and background pair separately, since the tool checks one pair at a time."],
 traps:["Symptom: the tool shows Enter two HEX colours, e.g. #161616, #FAF8F1. Cause: fewer than two values were found. Fix: enter both colours separated by a comma or a space, foreground first or background first, since order does not change the ratio.",
  "Symptom: the ratio reads NaN : 1 and every line fails. Cause: shorthand like #FFF, named colours like red, or rgb() values cannot be parsed, because the tool reads exactly three pairs of hex digits. Fix: expand shorthand to six digits, so #FFF becomes #FFFFFF.",
  "Symptom: an eight digit hex passes more easily than expected. Cause: only the first six digits are read and the alpha pair is ignored, so #16161680 is judged as solid #161616. Fix: blend transparent colours onto their real background first, then test the blended colour.",
  "Symptom: extra colours in the input seem to be ignored. Cause: only the first two values are used and the rest are discarded without warning. Fix: run the tool once per pair when checking a whole palette.",
  "Symptom: text passes the ratio but still reads badly. Cause: the ratio says nothing about thin font weights, tiny sizes, letter spacing or busy backgrounds. Fix: treat PASS as a floor, then judge real rendered text at real sizes on a real screen."],
 cheat:[{t:"WCAG thresholds",c:["Content", "AA", "AAA"],r:[["Normal text", "4.5 to 1", "7 to 1"], ["Large text (18pt, or 14pt bold)", "3 to 1", "4.5 to 1"], ["Icons and UI controls", "3 to 1", "not defined"]]},
  {t:"What the tool prints",c:["Line", "Needs"],r:[["WCAG AA normal text", "Ratio of 4.5 or more"], ["WCAG AA large text", "Ratio of 3.0 or more"], ["WCAG AAA normal text", "Ratio of 7.0 or more"], ["AAA large text", "Not printed, check 4.5 yourself"]]}],
 recipes:[{t:"Dark text on warm paper",input:"#161616, #FAF8F1"},{t:"White on a brand pink",note:"A common failure on bright colors.",input:"#FFFFFF, #F2517C"},{t:"Grey on white",input:"#999999, #FFFFFF"}],
 faq:[["Why does black on white give 21?","That is the maximum possible ratio. White has the highest relative luminance and black the lowest, and the formula divides one plus 0.05 by the other plus 0.05, which works out to 21 : 1. No colour pair can score higher."],
  ["Does the order of the two colours matter?","No. The tool always divides the lighter luminance by the darker one, so text on background and background on text give the identical ratio. What matters is the pair itself, not which one you type first."],
  ["Can I enter shorthand, rgb or named colours?","No. Only six digit hex values parse correctly. Shorthand such as #FFF, names such as red and rgb() notation all produce a NaN ratio with every line failing, so convert them to full hex first, for example with the Colour Picker."],
  ["What counts as large text for the lower threshold?","WCAG treats text at 18pt or larger, or 14pt and bold, as large, needing 3 : 1 for AA instead of 4.5 : 1. Body copy, captions and labels are normal text, so judge them against the stricter line."],
  ["Is my colour pair stored or sent anywhere?","No. The ratio is calculated on this page and nothing is saved, so a refresh returns the sample pair. Keep a note of passing pairs in your design tokens if the palette will be reused."]],
 related:["color-full", "palette-gen", "colorblind-sim", "color-ops"],
 compare:[["Stackpile vs IT Tools", "vs-it-tools"]]
};

TOOL_DOCS["px-rem"]={
 lead:"Convert a list of pixel sizes to rem units against a base font size, so type and spacing scale with the root font size setting.",
 steps:["Set Base font size (px), usually 16.", "Enter pixel values separated by commas or spaces.", "Press Run and copy the rem values you need."],
 tips:["Worked example: at a base of 16, entering 10, 18, 28 prints 10px to 0.625rem, 18px to 1.125rem and 28px to 1.75rem. Each result is simply the pixel value divided by the base, rounded to four decimal places.",
  "Use rem for font sizes and spacing so the layout respects the reader root font size setting, and keep px for one pixel borders and hairlines that should never scale. That split is the accessibility point of the unit.",
  "Convert a whole type scale in one run by pasting every size at once. Keeping one base for the whole list guarantees the steps stay in proportion when the root size changes."],
 traps:["Symptom: the tool shows Enter pixel values, separated by commas or spaces. Cause: no numbers were found in the input, because words are filtered out silently. Fix: enter plain numbers such as 12, 14, 16, with commas or spaces between them.",
  "Symptom: the base ignores what you typed and prints Base: 16px. Cause: a blank or zero base falls back to 16. Fix: enter a positive base; if your design system truly uses a 10px root, type 10 and every result divides by 10.",
  "Symptom: results use a base far outside the suggested range. Cause: the field hints at 8 to 24, but nothing enforces it, so a base of 100 happily converts 50px to 0.5rem. Fix: check the Base line in the output before copying values into CSS.",
  "Symptom: a small size loses precision, such as 1px at base 24 printing 0.0417rem. Cause: results round to four decimal places. Fix: that rounding is invisible in layout, but avoid chaining conversions back and forth through rounded values.",
  "Symptom: changing the root font size breaks a component. Cause: every rem value on the page scales together, including ones you meant to stay fixed. Fix: reserve rem for type and spacing, and use px or em deliberately where fixed or parent relative sizing is intended."],
 cheat:[{t:"At a 16px base",c:["px", "rem"],r:[["8", "0.5"], ["12", "0.75"], ["14", "0.875"], ["16", "1"], ["20", "1.25"], ["24", "1.5"], ["32", "2"], ["48", "3"]]},
  {t:"Unit choice",c:["Unit", "Relative to"],r:[["rem", "Root font size, predictable"], ["em", "Parent font size, compounds when nested"], ["px", "Fixed, ignores font settings"], ["% font size", "Parent font size"]]}],
 recipes:[{t:"Common sizes",input:"@sample",set:{pxBase:"16"}},{t:"A 10px root for easy math",input:"12, 14, 16, 24",set:{pxBase:"10"}}],
 faq:[["What is the difference between rem and em?","rem is relative to the root element font size, so it means the same thing everywhere on the page. em is relative to the parent font size and compounds as elements nest, which can shrink or grow text unexpectedly deep in a layout."],
  ["What base font size should I use?","Use the root font size your CSS actually sets, which is 16px in most browsers by default. If your stylesheet sets html font-size to something else, enter that value instead, or every converted size will render larger or smaller than intended."],
  ["Can I convert several sizes at once?","Yes. Paste a comma or space separated list and each value gets its own line against the same base. Non-numeric words in the list are skipped without warning, so count the output lines against your input before copying."],
  ["Why use rem instead of px for text?","Because rem respects the reader browser font size setting, so people who enlarge text for readability actually get larger text. Pixel font sizes ignore that preference, which is an accessibility problem even when the design looks identical to you."],
  ["Are my sizes stored or sent anywhere?","No. The conversion happens on this page and nothing is saved, so a refresh returns the sample list and a base of 16. Paste the results into your stylesheet or tokens file to keep them."]],
 related:["clamp-gen", "type-scale", "viewport-units", "css-unit-convert"],
 compare:[["Stackpile vs IT Tools", "vs-it-tools"]]
};

TOOL_DOCS["palette-gen"]={
 lead:"Build tints, shades and colour harmonies from one six digit HEX base colour: complementary, analogous and triadic partners included.",
 steps:["Enter a base colour such as #2456A6.", "Press Run.", "Copy the tints, shades and harmony colours you want, then check text pairs for contrast."],
 tips:["Worked example: base #2456A6 gives tints #5B80BC, #92ABD3 and #C8D5E9, shades #1B417D, #122B53 and #09162A, a complementary #A67424, analogous #2497A6 and #3324A6, and triadic #A62456 and #56A624.",
  "Start from the brand colour and assign jobs before picking: lighter tints for backgrounds and hover fills, darker shades for text and borders, and one harmony colour as the accent. A palette with roles beats a row of pretty swatches.",
  "Analogous partners suit calm interfaces because the hues sit close together, while the complementary colour is the loudest contrast and works best in small doses such as a single call to action."],
 traps:["Symptom: the tool shows Enter a HEX colour like #0B7668. Cause: the input is not exactly six hex digits, so shorthand like #FFF, rgb() values and colour names all fail. Fix: expand to six digits first; the leading hash itself is optional.",
  "Symptom: every harmony colour equals the base, as with #808080. Cause: a grey has zero saturation, so rotating its hue changes nothing and only tints and shades vary. Fix: start from a colour with some saturation if you want harmonies.",
  "Symptom: tints look washed out rather than like a designed scale. Cause: tints mix the base straight toward white at 25, 50 and 75 percent, and shades mix toward black the same way, with no hue or saturation correction. Fix: treat them as starting points and adjust by eye for a production scale.",
  "Symptom: harmony colours share the base lightness exactly. Cause: complementary, analogous and triadic partners rotate hue by 180, 30 and 120 degrees while keeping saturation and lightness fixed. Fix: expect to rebalance lightness per colour, since equal lightness rarely looks equal across hues.",
  "Symptom: text on a tint fails accessibility. Cause: this tool never checks contrast, so a good looking pairing can still be unreadable. Fix: run each text and background pair through the Contrast Checker before shipping the palette."],
 cheat:[{t:"Harmony types",c:["Name", "Idea"],r:[["Complementary", "Opposite on the colour wheel, hue +180"], ["Analogous", "Neighbours on the wheel, hue -30 and +30"], ["Triadic", "Three evenly spaced hues, +120 and +240"], ["Shades and tints", "Same hue mixed toward black or white"]]},
  {t:"How the rows are built",c:["Row", "Method"],r:[["Tints", "Mix toward white at 25, 50, 75 percent"], ["Shades", "Mix toward black at 25, 50, 75 percent"], ["Harmonies", "Hue rotated, saturation and lightness kept"], ["Output format", "Uppercase six digit HEX"]]}],
 recipes:[{t:"A teal palette",input:"#0B7668"},{t:"A warm accent",input:"#F2517C"}],
 faq:[["Why only a HEX input?","Hex is the most portable colour format and keeps the tool to one unambiguous input. If your colour starts as RGB or HSL, convert it with the Colour Picker first, then paste the six digit hex value here."],
  ["How many colours does it generate?","Eleven in total: the base, three tints, three shades, one complementary, two analogous and two triadic colours. There is no full 50 to 950 scale, so pick the steps you need and interpolate further shades in your design tool if required."],
  ["Why do grey colours produce no harmonies?","Harmonies rotate the hue, and a pure grey has no hue to rotate because its saturation is zero. Every partner therefore comes back as the same grey, leaving only the tints and shades as useful output."],
  ["Are the harmony colours ready to use as text?","Not without checking. They keep the base saturation and lightness, which says nothing about readability on your background. Test each intended text and background pair in the Contrast Checker and darken or lighten until it passes AA."],
  ["Is my base colour stored or sent anywhere?","No. The palette is generated on this page and nothing is saved, so a refresh returns the sample colour. Copy the hex values into your design tokens before leaving if the palette matters."]],
 related:["contrast", "color-picker", "gradient", "color-ops"],
 compare:[["Stackpile vs IT Tools", "vs-it-tools"]]
};

TOOL_DOCS["shadow-gen"]={
 lead:"Generate a CSS box-shadow from x and y offsets, blur and colour, plus a softer layered version with a fixed contact shadow underneath.",
 steps:["Set X offset (px), Y offset (px) and Blur (px).", "Set Colour, for example rgba(15,23,42,0.18).", "Press Run and copy the single or layered box-shadow line."],
 tips:["Worked example: offsets 0 and 10, blur 24 and colour rgba(15,23,42,0.18) give box-shadow: 0px 10px 24px rgba(15,23,42,0.18); and the layered version prefixes a small 0 1px 2px contact shadow before that same shadow.",
  "Soft, low opacity shadows look more natural than dark, tight ones. Raise the blur and lower the alpha together, and keep the y offset larger than the x offset so light seems to come from above.",
  "Use the layered version for cards that float over a page, and the single version for small elements. Two shadows, one tight and one diffuse, read as depth rather than a grey outline."],
 traps:["Symptom: the output reads box-shadow: px px px ; and does nothing in CSS. Cause: blank fields are pasted in unchecked, with no defaults or validation. Fix: fill all four fields, remembering offsets and blur are plain numbers because the tool adds px itself.",
  "Symptom: the shadow colour is wrong in the layered version. Cause: the first layer is fixed as rgba(22,22,22,.06) whatever colour you enter, so a coloured shadow sits over a neutral contact shadow. Fix: edit that first rgba value by hand if your shadow is tinted.",
  "Symptom: the browser ignores the whole declaration. Cause: a negative blur such as -4px, or a mistyped colour, is copied verbatim and invalid CSS is dropped silently. Fix: keep blur at zero or above and check the colour value character by character.",
  "Symptom: there is no spread or inset option. Cause: the tool builds offset, offset, blur and colour only. Fix: add a fourth length for spread, or the inset keyword at the front, in your own CSS after copying.",
  "Symptom: scrolling stutters on a page full of shadowed cards. Cause: large blurred shadows are expensive to repaint, especially animated ones on low end devices. Fix: shadow fewer elements, shrink the blur, or animate transform and opacity instead of the shadow itself."],
 cheat:[{t:"Shadow syntax",c:["Part", "Meaning"],r:[["x offset", "Positive moves right, negative left"], ["y offset", "Positive moves down, negative up"], ["blur", "Higher means softer, never negative"], ["colour", "Use rgba for transparency"], ["spread", "Optional fourth length, added by hand"]]},
  {t:"Choosing values",c:["Look", "Starting point"],r:[["Soft card", "0px 10px 24px rgba(15,23,42,0.18)"], ["Crisp hard shadow", "4px 4px 0px with a solid colour"], ["Layered depth", "Small contact shadow plus large soft one"], ["Inset", "Add inset before the offsets yourself"]]}],
 recipes:[{t:"A soft card shadow",input:"",set:{shX:"0",shY:"6",shBlur:"18",shColor:"rgba(22,22,22,0.12)"}},{t:"A crisp hard shadow",input:"",set:{shX:"4",shY:"4",shBlur:"0",shColor:"rgba(22,22,22,1)"}}],
 faq:[["How do I make an inset shadow?","Add the inset keyword at the start of the value in your own CSS, before the offsets. The generator has no inset toggle, so copy its output and insert the word yourself; the shadow then falls inside the box instead of outside."],
  ["What is the difference between the two output lines?","The first is your shadow alone. The second layers a small fixed contact shadow, 0 1px 2px rgba(22,22,22,.06), under your shadow, which usually looks softer and more natural on cards. Pick one line, not both."],
  ["Can it make a text-shadow too?","The values transfer, but the tool only prints box-shadow declarations. For text, copy the offsets, blur and colour into a text-shadow property and drop any spread value, since text-shadow does not accept one."],
  ["Why does my colour need rgba instead of a hex value?","It does not; any valid CSS colour works, including hex and named colours, because the field is pasted in as typed. rgba is recommended because transparency lets the shadow blend over different backgrounds without looking muddy."],
  ["Are my shadow settings stored anywhere?","No. The CSS is assembled on this page and nothing is saved, so a refresh returns the starting offsets and colour. Copy the declaration into your stylesheet to keep it."]],
 related:["neumorphism", "neobrutalism", "glass-css", "radius-gen"],
 compare:[["Stackpile vs IT Tools", "vs-it-tools"]]
};

TOOL_DOCS["cubic-bezier"]={
 lead:"Check a CSS easing curve from its two control points, with the cubic-bezier value, ready CSS, a progress table and the curve as SVG.",
 steps:["Enter four numbers: x1, y1, x2, y2, separated by commas or spaces.", "Press Run.", "Copy the transition-timing-function line, and read the progress table to judge the feel."],
 tips:["Worked example: 0.34, 1.56, 0.64, 1 prints cubic-bezier(0.34, 1.56, 0.64, 1) and a progress table reaching 103.0% of the distance at 40% of the time, peaking at 109.7% around 60%, then settling back to 100.0%. That overshoot is the bounce.",
  "Use ease-out shapes for things entering, ease-in for things leaving and ease-in-out for moves already on screen. The progress table tells you which you have: distance racing ahead of time means a fast start.",
  "Keep interface motion short, roughly 150 to 300 milliseconds, and let the curve do the character work. A dramatic overshoot on a long duration feels sluggish and seasick rather than playful."],
 traps:["Symptom: the tool asks you to enter four numbers, x1, y1, x2, y2. Cause: it found more or fewer than four numbers, since words are filtered out but extra numbers are counted. Fix: enter exactly the four control point values and nothing else.",
  "Symptom: the tool shows x1 and x2 must be between 0 and 1 (CSS requires it); y values may overshoot for bounce effects. Cause: an x value outside that range would make time run backwards. Fix: keep x1 and x2 inside 0 to 1, and put any drama in y1 and y2.",
  "Symptom: progress passes 100% of the distance before the end. Cause: a y value above 1 overshoots the target, then the curve settles back. Fix: that is intended for bounce effects, but check the element does not clip or overlap neighbours at the peak.",
  "Symptom: the SVG curve is cut off at the top. Cause: overshoot control points map outside the 100 by 100 viewBox, such as a y coordinate of about -56 for y1 of 1.56. Fix: the CSS is still valid; widen the viewBox yourself if you reuse the SVG.",
  "Symptom: the animation still feels wrong despite a good curve. Cause: this tool sets timing only, with no duration, delay or property choice. Fix: pair the curve with a sensible duration in your CSS, and animate transform or opacity for smoothness."],
 cheat:[{t:"CSS keywords as curves",c:["Keyword", "cubic-bezier"],r:[["ease", "0.25, 0.1, 0.25, 1"], ["ease-in", "0.42, 0, 1, 1"], ["ease-out", "0, 0, 0.58, 1"], ["ease-in-out", "0.42, 0, 0.58, 1"], ["linear", "0, 0, 1, 1"]]},
  {t:"Reading the progress table",c:["Pattern", "Feel"],r:[["Distance ahead of time", "Fast start, gentle landing"], ["Distance behind time", "Slow start, fast finish"], ["Distance above 100%", "Overshoot, then settles back"], ["Distance equals time", "Linear, mechanical"]]}],
 recipes:[{t:"The default ease",input:"0.25, 0.1, 0.25, 1"},{t:"A gentle ease-out",input:"0, 0, 0.58, 1"},{t:"A small overshoot",note:"The y value above 1 pushes past the end before settling.",input:"0.34, 1.56, 0.64, 1"}],
 faq:[["What do the four numbers mean?","They are the two control points of the easing curve. The x values say when progress happens and must stay between 0 and 1, while the y values say how far it gets and may overshoot for bounce effects."],
  ["How long should an animation last?","Most interface motion feels right between 150 and 300 milliseconds, shorter for small feedback and longer for large moves. The curve shapes the motion within that time, but duration itself is set in your CSS, not here."],
  ["Why can y go above 1 but x cannot?","Because x represents time, and time cannot run backwards or beyond the duration in CSS easing. Y represents progress, so exceeding 1 simply overshoots the final position before settling, which is exactly how bounce and spring effects are faked."],
  ["Where do I paste the result?","Use the transition-timing-function line for state changes such as hover, or the animation-timing-function version inside a keyframe animation. The output includes both, with a placeholder class name you replace with your own selector."],
  ["Are my curve values stored anywhere?","No. The curve is calculated on this page and nothing is saved, so a refresh returns the sample ease values. Copy the cubic-bezier value into your stylesheet or design tokens to keep it."]],
 related:["css-playground", "clamp-gen", "gradient"],
 compare:[["Stackpile vs IT Tools", "vs-it-tools"]]
};

TOOL_DOCS["type-scale"]={
 lead:"Generate a modular type scale from a base size and a ratio, as CSS custom properties from small to h1, with px and rem values.",
 steps:["Set Base size (px).", "Pick a Ratio from the menu, from 1.125 Major second to 1.618 Golden ratio.", "Press Run and copy the :root block into your stylesheet."],
 tips:["Worked example: base 17 at ratio 1.2 gives --font-h1: 42.3px, h2 35.3px, h3 29.4px, h4 24.5px, h5 20.4px, body 17.0px and small 14.2px, each with a rem comment beside it. Every step multiplies the previous size by 1.2.",
  "Smaller ratios such as 1.125 or 1.2 suit dense interfaces and dashboards, while larger ratios such as 1.5 suit editorial and marketing pages where headings should dominate. Start at 1.25 if unsure.",
  "Pair the top steps with clamp() so headings shrink on narrow screens. A fixed h1 from a big ratio can overflow a phone, while the body and small steps rarely need fluid sizing."],
 traps:["Symptom: the scale uses a base of 16 you did not type. Cause: a blank or zero base falls back to 16, while the chosen ratio still applies. Fix: enter a positive base and check the body line, which should equal your base size.",
  "Symptom: negative font sizes appear, such as --font-h1: -48.8px. Cause: a negative base is accepted unchecked and multiplied through every step. Fix: enter a positive base; CSS would discard negative font sizes anyway.",
  "Symptom: the rem comments disagree with your root size. Cause: rem values always divide by 16, whatever base you enter, so a 17px body shows 1.063rem. Fix: if your root font size is not 16px, recompute rem against your real root.",
  "Symptom: heading sizes look slightly off from the ratio. Cause: px values round to one decimal place and rem to three, so multiplying printed steps may drift by a tenth. Fix: copy the printed values as final, or keep unrounded values in your tokens.",
  "Symptom: text still looks cramped or loose at the right sizes. Cause: the scale sets font size only, with no line height, weight, letter spacing or margins. Fix: pair each step with line height, tighter for headings and looser for body text."],
 cheat:[{t:"Common ratios",c:["Ratio", "Name"],r:[["1.125", "Major second"], ["1.2", "Minor third"], ["1.25", "Major third"], ["1.333", "Perfect fourth"], ["1.5", "Perfect fifth"], ["1.618", "Golden ratio"]]},
  {t:"How steps are built",c:["Step", "Formula"],r:[["h1", "Base x ratio^5"], ["h3", "Base x ratio^3"], ["body", "Base x ratio^0"], ["small", "Base / ratio"], ["rem comment", "px / 16, always"]]}],
 recipes:[{t:"A balanced web scale",input:"",set:{tsBase:"16",tsRatio:"1.25"}},{t:"A dramatic editorial scale",input:"",set:{tsBase:"18",tsRatio:"1.5"}}],
 faq:[["Which ratio should I start with?","1.25, the Major third, is a safe readable default for most products, and it is preselected. Drop to 1.125 or 1.2 for dense product interfaces, and rise toward 1.5 only when headings should make a strong editorial statement."],
  ["Can I enter a custom ratio?","No. The ratio is a menu of six named values from 1.125 to 1.618, with no free text field. If your design system uses another ratio, generate the closest scale here and adjust the custom properties by hand."],
  ["Why does small sit below the base size?","Small is one step down the scale, calculated as base divided by ratio, while body is the base itself and headings step upward. That gives captions and footnotes a size that still belongs to the same proportional system."],
  ["Should I use the px values or the rem comments?","Prefer rem in production CSS so text respects the reader root font size setting, but remember the comments assume a 16px root. If your stylesheet sets a different root size, convert the px values against that root instead."],
  ["Are my base and ratio stored anywhere?","No. The scale is generated on this page and nothing is saved, so a refresh returns base 16 and ratio 1.25. Copy the :root block into your stylesheet to keep the scale."]],
 related:["clamp-gen", "px-rem", "font-pairing", "viewport-units"],
 compare:[["Stackpile vs IT Tools", "vs-it-tools"]]
};

TOOL_DOCS["clamp-gen"]={
 lead:"Create a fluid CSS clamp() value that scales a size smoothly and linearly between two viewport widths, clamped outside that range.",
 steps:["Enter Min size (px) and Max size (px).", "Enter the viewport width where scaling starts and the wider width where it reaches max.", "Press Run and paste the font-size line, changing the property if needed."],
 tips:["Worked example: 16px at a 400px viewport rising to 28px at 1280px gives font-size: clamp(1rem, 0.659rem + 1.36vw, 1.75rem); with slope 1.364vw and intercept 10.55px. Halfway, at an 840px viewport, the size sits near 22px.",
  "Fluid type removes most media queries for font sizes and spacing. Choose viewport widths that match your real layout breakpoints, not the smallest and largest screens you can imagine, so scaling happens where the design actually changes.",
  "Keep the rem part in the middle value. A pure vw preferred value ignores the reader font size setting and zoom, while the rem plus vw mix still responds to both, which is the accessible way to scale."],
 traps:["Symptom: the tool shows The second viewport must be wider than the first. Cause: the reaching max width is equal to or narrower than the starting width. Fix: enter the smaller viewport first and the larger second, even if your design shrinks with width.",
  "Symptom: the output contains NaN, such as clamp(NaNrem, NaNrem + NaNvw, 2.125rem). Cause: a blank size field is not rejected when the viewports are valid. Fix: fill all four fields and check no NaN appears before pasting.",
  "Symptom: the middle value has a huge negative rem part, such as -30.625rem + 50vw. Cause: a steep size change over a narrow viewport range forces a negative intercept. Fix: the maths is valid, but widen the viewport range for gentler scaling if the jump feels abrupt.",
  "Symptom: a shrinking size prints a plus followed by a negative vw, and never shrinks. Cause: min above max gives a negative slope, and CSS clamp with min greater than max resolves to the min. Fix: this tool assumes size grows with viewport; swap the design or write that case by hand.",
  "Symptom: sizes are slightly off at the endpoints. Cause: rem values round to three decimals and the vw slope to two, and everything assumes a 16px root. Fix: small drift is normal; if your root size differs, the rem parts scale differently than intended."],
 cheat:[{t:"Anatomy",c:["Part", "Role"],r:[["clamp(min, preferred, max)", "Never below min, never above max"], ["preferred", "Rem plus vw, grows with the screen"], ["slope", "(max - min) / (viewport range)"], ["intercept", "Size where the line crosses zero width"]]},
  {t:"Field behaviour",c:["Input", "What happens"],r:[["Second viewport narrower", "Error, nothing generated"], ["Blank size", "NaN in the output"], ["Min above max", "Negative slope, clamp stuck at min"], ["Root size assumed", "16px for every rem value"]]}],
 recipes:[{t:"Heading from 18 to 34 px",input:"",set:{clMin:"18",clMax:"34",clVw1:"360",clVw2:"1200"}},{t:"Body text from 16 to 20 px",input:"",set:{clMin:"16",clMax:"20",clVw1:"360",clVw2:"1440"}}],
 faq:[["Why does it need two viewport widths?","They fix the straight line the preferred value follows: min size at the first width, max size at the second, linear between them and clamped flat outside. One width alone cannot define both the slope and where scaling stops."],
  ["Can I use the value for spacing, not just font size?","Yes. The output labels it font-size, but the clamp expression itself works for padding, margin, gap or width. Paste the clamp part after whichever property you are scaling, keeping the same min, preferred and max values."],
  ["What root font size does it assume?","Sixteen pixels. Min, max and the intercept are divided by 16 to produce rem values, so if your stylesheet sets a different root size, the rendered sizes shift. Adjust the rem figures or set the root to match."],
  ["Does clamp replace media queries completely?","For smoothly scaling sizes, mostly yes. Layout changes such as stacking columns, hiding elements or changing direction still need media queries or container queries; clamp only interpolates a single numeric value between two bounds."],
  ["Are my sizes and viewports stored anywhere?","No. The expression is calculated on this page and nothing is saved, so a refresh returns the starting values. Copy the clamp line into your stylesheet to keep it."]],
 related:["type-scale", "px-rem", "viewport-units", "css-unit-convert"],
 compare:[["Stackpile vs IT Tools", "vs-it-tools"]]
};
window.TOOL_DOCS=TOOL_DOCS;
