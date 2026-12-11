"use strict";
/* Curated tool docs: Business & Finance, Design. Same shape as docs/developer.js.
   Calculator outputs are estimates. Rates, slabs and tax rules change: confirm them with an
   official source or an adviser before relying on a figure. */
var TOOL_DOCS=window.TOOL_DOCS||{};

/* ---------- Business & Finance ---------- */
TOOL_DOCS["percentage"]={
 lead:"Answer the three everyday percentage questions: a percent of a number, what percent one number is of another, and the change between two numbers.",
 steps:["Enter A and B.","Press Run.","Read all three results together."],
 tips:["Name the base before you calculate. Nearly every percentage mistake is a wrong base."],
 traps:["A rise of 100 percent is undone by a fall of 50 percent, not 100.","Chained percentages multiply. 20 percent off, then 10 percent off, is 28 percent off, not 30."],
 cheat:[{t:"Formulas",c:["Question","Formula",""],r:[["X percent of Y","X / 100 x Y",""],["X is what percent of Y","X / Y x 100",""],["Change from A to B","(B - A) / A x 100",""],["Add X percent","value x (1 + X/100)",""],["Take off X percent","value x (1 - X/100)",""]]}],
 recipes:[{t:"25 percent of 1000",input:"",set:{pctA:"25",pctB:"1000"}},{t:"A price rise from 80 to 100",note:"The change line reads 25 percent.",input:"",set:{pctA:"80",pctB:"100"}}],
 faq:[["Why is a 50 percent fall not undone by a 50 percent rise?","Because the second percentage applies to a smaller base."]],
 related:["margin-calc","discount-calc","ratio-calc","cagr"]
};

TOOL_DOCS["emi"]={
 lead:"Estimate the monthly instalment, total interest and total payment on a loan.",
 steps:["Enter the loan amount, the yearly interest rate and the tenure in months.","Press Run."],
 tips:["A longer tenure lowers the instalment but raises the total interest sharply.","Compare the total payment, not just the monthly figure."],
 traps:["The rate is a yearly percentage. The tool converts it to a monthly rate for you.","Fees, insurance and a floating rate are not included. Your lender's schedule is the final word."],
 cheat:[{t:"The formula",c:["Symbol","Meaning",""],r:[["EMI","P x r x (1+r)^n / ((1+r)^n - 1)",""],["P","Loan amount",""],["r","Monthly rate = yearly rate / 12 / 100",""],["n","Number of monthly payments",""]]}],
 recipes:[{t:"10 lakh at 9 percent for 5 years",input:"",set:{emiP:"1000000",emiR:"9",emiN:"60"}},{t:"Same loan over 10 years",note:"Compare the total interest with the 5 year case.",input:"",set:{emiP:"1000000",emiR:"9",emiN:"120"}}],
 faq:[["Is this the exact bank figure?","It is an estimate. Banks may round differently or add charges."]],
 related:["amortization","loan-payoff","mortgage-calc","compound-interest"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
};

TOOL_DOCS["compound-interest"]={
 lead:"See how a lump sum grows when interest earns interest each year.",
 steps:["Enter the principal, yearly rate and number of years.","Press Run for the future value and the interest earned."],
 tips:["Time matters more than rate. Starting early beats a higher return started late.","The Rule of 72 gives a quick doubling time: 72 divided by the rate."],
 traps:["This assumes the rate is steady and compounds yearly. Real returns vary."],
 cheat:[{t:"Formula and rule of thumb",c:["Item","Detail",""],r:[["Future value","P x (1 + r)^t",""],["Doubling time","About 72 / rate in percent",""],["8 percent","Doubles in about 9 years",""],["12 percent","Doubles in about 6 years",""]]}],
 recipes:[{t:"1 lakh at 8 percent for 10 years",input:"",set:{ciP:"100000",ciR:"8",ciY:"10"}},{t:"Same money for 30 years",note:"Look at how much of the result is interest.",input:"",set:{ciP:"100000",ciR:"8",ciY:"30"}}],
 faq:[["Is the result a promise?","No. It is a projection under a constant rate."]],
 related:["sip-calc","cagr","rule72","inflation-calc","simple-interest"]
};

TOOL_DOCS["gst-calc"]={
 lead:"Add GST to a price, or work out the GST and base price hidden inside a GST-inclusive amount.",
 steps:["Enter the amount.","Choose the GST rate.","Press Run to see both directions: amount without GST, and amount with GST included."],
 tips:["Use the rate printed on your invoice or the official schedule for the item."],
 traps:["GST rates and slabs are revised by the GST Council. Confirm the current rate for your item on the official GST portal before filing or invoicing.","Do not apply the rate twice. Decide first whether your amount already includes GST."],
 cheat:[{t:"The two directions",c:["Your amount is","Calculation",""],r:[["Without GST","GST = amount x rate / 100, total = amount + GST",""],["With GST included","Base = amount / (1 + rate / 100), GST = amount - base",""]]},
  {t:"CGST and SGST",c:["Sale type","Tax split",""],r:[["Within one state","Half CGST and half SGST",""],["Between states","IGST for the full rate",""]]}],
 recipes:[{t:"GST on 10,000",input:"",set:{gcAmt:"10000",gcRate:"18"}},{t:"Strip GST from 11,800",note:"Read the second block, the GST-included view.",input:"",set:{gcAmt:"11800",gcRate:"18"}}],
 faq:[["Which rate should I pick?","The one that applies to your goods or service today. Check the official rate schedule."]],
 related:["gst-invoice","vat-calc","invoice-gen","gst-filing"]
};

TOOL_DOCS["margin-calc"]={
 lead:"Work out margin and markup from cost and price, so you set prices on the right basis.",
 steps:["Pick the mode.","Fill the matching fields.","Press Run."],
 tips:["Margin is measured against the selling price. Markup is measured against the cost.","Say which one you mean in every pricing conversation."],
 traps:["A 25 percent markup is only a 20 percent margin. Mixing them up under-prices your product."],
 cheat:[{t:"Margin versus markup",c:["Cost","Price","Markup","Margin"],r:[["800","1000","25%","20%"],["50","100","100%","50%"],["60","100","66.7%","40%"]]},
  {t:"Formulas",c:["Measure","Formula",""],r:[["Margin","(price - cost) / price",""],["Markup","(price - cost) / cost",""]]}],
 recipes:[{t:"Cost 800, price 1000",note:"Margin 20 percent, markup 25 percent.",input:"",set:{mgMode:"cp",mgCost:"800",mgPrice:"1000"}}],
 faq:[["Which should I quote?","Margin for profitability reports, markup for setting a price from cost. Just be explicit."]],
 related:["percentage","breakeven","discount-calc","roi-calc"]
};

TOOL_DOCS["sip-calc"]={
 lead:"Project what a monthly investment could grow to over time at an assumed annual return.",
 steps:["Enter the monthly amount, an expected yearly return and the number of years.","Press Run to see invested amount, estimated gains and the total."],
 tips:["Try a conservative return as well as an optimistic one. Real markets move around."],
 traps:["This is a projection, not a forecast. Returns are not guaranteed and can be negative.","The tool does not account for taxes, fees or inflation."],
 cheat:[{t:"Reading the result",c:["Line","Meaning",""],r:[["Invested","Monthly amount x number of months",""],["Est. gains","Projected growth above what you put in",""],["Total","Invested plus gains",""]]}],
 recipes:[{t:"10,000 a month, 12 percent, 10 years",input:"",set:{sipM:"10000",sipR:"12",sipY:"10"}},{t:"A more cautious 8 percent",input:"",set:{sipM:"10000",sipR:"8",sipY:"10"}}],
 faq:[["Is this financial advice?","No. It is an arithmetic illustration. Speak to a licensed adviser for decisions."]],
 related:["compound-interest","cagr","retirement-plan","inflation-calc"]
};

TOOL_DOCS["roi-calc"]={
 lead:"Measure the return on an investment, with the annualised rate when you give the years held.",
 steps:["Enter the amount invested, the final value and the years held.","Press Run."],
 tips:["Compare investments on the annualised figure, not the raw percentage, when holding periods differ."],
 traps:["A 50 percent return over 10 years is much weaker than 50 percent over 1 year."],
 cheat:[{t:"Formulas",c:["Measure","Formula",""],r:[["ROI","(final - invested) / invested x 100",""],["Annualised","(final / invested)^(1/years) - 1",""]]}],
 recipes:[{t:"1 lakh grows to 1.35 lakh in 2 years",input:"",set:{roiIn:"100000",roiOut:"135000",roiY:"2"}}],
 faq:[["Does it include costs?","Only if you include them in the amounts you enter."]],
 related:["cagr","compound-interest","breakeven","margin-calc"]
};

TOOL_DOCS["cagr"]={
 lead:"Find the steady yearly growth rate that links a starting value to an ending value.",
 steps:["Enter the beginning value, the ending value and the number of years.","Press Run."],
 tips:["Use CAGR to compare things that grew over different periods, such as revenue or users."],
 traps:["CAGR smooths out the ups and downs, so it can hide a volatile path."],
 cheat:[{t:"Formula",c:["Item","Detail",""],r:[["CAGR","(ending / beginning)^(1 / years) - 1",""],["Rule of thumb","Doubling in 5 years is about 14.9 percent a year",""]]}],
 recipes:[{t:"1 lakh to 2.5 lakh in 5 years",input:"",set:{cgB:"100000",cgE:"250000",cgY:"5"}},{t:"Revenue that doubled in 3 years",input:"",set:{cgB:"100",cgE:"200",cgY:"3"}}],
 faq:[["Can it be negative?","Yes, when the ending value is lower than the start. This tool needs positive values, so use a ratio for losses."]],
 related:["roi-calc","compound-interest","rule72","percentage"]
};

/* ---------- Design ---------- */
TOOL_DOCS["contrast"]={
 lead:"Check whether a text colour on a background meets WCAG accessibility contrast ratios.",
 steps:["Enter the foreground and background as two HEX colours, separated by a comma.","Press Run for the ratio and the pass or fail for each level."],
 tips:["Aim for AA on everything. Reach for AAA on long reading text."],
 traps:["Passing the ratio does not guarantee readability. Thin fonts and tiny sizes still need care.","Check hover, focus, disabled and placeholder states too, not just the default."],
 cheat:[{t:"WCAG thresholds",c:["Content","AA","AAA"],r:[["Normal text","4.5 to 1","7 to 1"],["Large text (18pt, or 14pt bold)","3 to 1","4.5 to 1"],["Icons and UI controls","3 to 1","not defined"]]}],
 recipes:[{t:"Dark text on warm paper",input:"#161616, #FAF8F1"},{t:"White on a brand pink",note:"A common failure on bright colors.",input:"#FFFFFF, #F2517C"},{t:"Grey on white",input:"#999999, #FFFFFF"}],
 faq:[["Why does black on white give 21?","That is the maximum possible contrast ratio."]],
 related:["color-full","palette-gen","colorblind-sim","color-ops"]
};

TOOL_DOCS["px-rem"]={
 lead:"Convert pixel sizes to rem units, relative to a base font size.",
 steps:["Set the base font size, usually 16.","Enter pixel values separated by commas.","Press Run to get a rem table."],
 tips:["Use rem for font sizes and spacing so the layout respects the user's browser font setting."],
 traps:["Changing the root font size changes every rem value on the page."],
 cheat:[{t:"At a 16px base",c:["px","rem",""],r:[["8","0.5",""],["12","0.75",""],["14","0.875",""],["16","1",""],["20","1.25",""],["24","1.5",""],["32","2",""],["48","3",""]]}],
 recipes:[{t:"Common sizes",input:"@sample",set:{pxBase:"16"}},{t:"A 10px root for easy math",input:"12, 14, 16, 24",set:{pxBase:"10"}}],
 faq:[["rem or em?","rem is relative to the root and is predictable. em is relative to the parent and compounds as you nest."]],
 related:["clamp-gen","type-scale","viewport-units","css-unit-convert"]
};

TOOL_DOCS["palette-gen"]={
 lead:"Build a full set of shades, tints and harmonies from one HEX colour.",
 steps:["Enter a base colour such as #0B7668.","Press Run.","Copy the values you want."],
 tips:["Start from your brand colour and pick the lighter and darker steps for backgrounds and borders."],
 traps:["Always test the text-on-background pairs for contrast. A palette can look good and still fail accessibility."],
 cheat:[{t:"Harmony types",c:["Name","Idea",""],r:[["Complementary","Opposite on the colour wheel",""],["Analogous","Neighbours on the wheel",""],["Triadic","Three evenly spaced hues",""],["Shades and tints","The same hue, darker or lighter",""]]}],
 recipes:[{t:"A teal palette",input:"#0B7668"},{t:"A warm accent",input:"#F2517C"}],
 faq:[["Why only a HEX input?","HEX is the most portable format. Use Color Picker to convert from RGB or HSL."]],
 related:["contrast","color-picker","gradient","color-ops"]
};

TOOL_DOCS["shadow-gen"]={
 lead:"Generate a CSS box-shadow, plus a softer layered version for a more natural look.",
 steps:["Set the horizontal and vertical offset and the blur.","Set the shadow colour, for example rgba(22,22,22,0.12).","Press Run and copy the CSS."],
 tips:["Soft, low-opacity shadows look more natural than dark, tight ones.","Layer two shadows, a small tight one and a larger soft one, for depth."],
 traps:["Heavy shadows on many elements hurt rendering performance on low-end devices."],
 cheat:[{t:"Shadow syntax",c:["Part","Meaning",""],r:[["x offset","Positive moves right",""],["y offset","Positive moves down",""],["blur","Higher means softer",""],["colour","Use rgba for transparency",""]]}],
 recipes:[{t:"A soft card shadow",input:"",set:{shX:"0",shY:"6",shBlur:"18",shColor:"rgba(22,22,22,0.12)"}},{t:"A crisp hard shadow",input:"",set:{shX:"4",shY:"4",shBlur:"0",shColor:"rgba(22,22,22,1)"}}],
 faq:[["How do I make an inset shadow?","Add the inset keyword at the start of the value in your own CSS."]],
 related:["neumorphism","neobrutalism","glass-css","radius-gen"]
};

TOOL_DOCS["cubic-bezier"]={
 lead:"Check a CSS easing curve and get the ready-to-paste timing function.",
 steps:["Enter four numbers: x1, y1, x2, y2.","Press Run."],
 tips:["Use ease-out for things entering, ease-in for things leaving and ease-in-out for moves on screen."],
 traps:["x1 and x2 must stay between 0 and 1. The y values may go outside that range for an overshoot or bounce."],
 cheat:[{t:"CSS keywords as curves",c:["Keyword","cubic-bezier",""],r:[["ease","0.25, 0.1, 0.25, 1",""],["ease-in","0.42, 0, 1, 1",""],["ease-out","0, 0, 0.58, 1",""],["ease-in-out","0.42, 0, 0.58, 1",""],["linear","0, 0, 1, 1",""]]}],
 recipes:[{t:"The default ease",input:"0.25, 0.1, 0.25, 1"},{t:"A gentle ease-out",input:"0, 0, 0.58, 1"},{t:"A small overshoot",note:"The y value above 1 pushes past the end before settling.",input:"0.34, 1.56, 0.64, 1"}],
 faq:[["How long should an animation last?","Most interface motion feels right between 150 and 300 milliseconds."]],
 related:["css-playground","clamp-gen","gradient"]
};

TOOL_DOCS["type-scale"]={
 lead:"Generate a harmonious set of font sizes from a base size and a ratio.",
 steps:["Set the base size and pick a ratio.","Press Run for CSS custom properties from small to h1."],
 tips:["Smaller ratios suit dense interfaces. Larger ratios suit editorial and marketing pages."],
 traps:["A big ratio makes the top heading enormous on small screens. Combine it with clamp()."],
 cheat:[{t:"Common ratios",c:["Ratio","Name",""],r:[["1.125","Major second",""],["1.2","Minor third",""],["1.25","Major third",""],["1.333","Perfect fourth",""],["1.5","Perfect fifth",""],["1.618","Golden ratio",""]]}],
 recipes:[{t:"A balanced web scale",input:"",set:{tsBase:"16",tsRatio:"1.25"}},{t:"A dramatic editorial scale",input:"",set:{tsBase:"18",tsRatio:"1.5"}}],
 faq:[["Which ratio should I start with?","1.25 is a safe, readable default for most products."]],
 related:["clamp-gen","px-rem","font-pairing","viewport-units"]
};

TOOL_DOCS["clamp-gen"]={
 lead:"Create a fluid CSS clamp() value that scales smoothly between two screen widths.",
 steps:["Enter the smallest and largest size in pixels.","Enter the viewport widths where scaling starts and stops.","Press Run and paste the result."],
 tips:["Fluid type removes most media queries for font sizes and spacing."],
 traps:["Keep a rem part in the middle value so text still responds to the user's zoom and font settings."],
 cheat:[{t:"Anatomy",c:["Part","Role",""],r:[["clamp(min, preferred, max)","Never below min, never above max",""],["preferred","A mix of rem and vw that grows with the screen",""]]}],
 recipes:[{t:"Heading from 18 to 34 px",input:"",set:{clMin:"18",clMax:"34",clVw1:"360",clVw2:"1200"}},{t:"Body text from 16 to 20 px",input:"",set:{clMin:"16",clMax:"20",clVw1:"360",clVw2:"1440"}}],
 faq:[["Why does it need two viewport widths?","They fix the line the preferred value follows between the minimum and maximum sizes."]],
 related:["type-scale","px-rem","viewport-units","css-unit-convert"]
};
window.TOOL_DOCS=TOOL_DOCS;
