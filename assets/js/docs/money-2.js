"use strict";
/* Curated tool docs: Money (Batch M2). Same shape as docs/business-design.js.
   Calculator outputs are estimates. Rates, slabs and tax rules change: confirm them with an
   official source or an adviser before relying on a figure. */
var TOOL_DOCS=window.TOOL_DOCS||{};

/* ---------- Money ---------- */
TOOL_DOCS["gold-price"]={
 "lead": "Work out what a gold jewellery piece costs in full: gold value at the rate you enter, making charges, and the coded 3% GST.",
 "steps": [
  "Enter Weight (grams) and pick Purity: 22K (916, jewellery), 24K (999, pure) or 18K (750).",
  "Set Rate per gram (Rs.) to the current rate for that purity, then enter Making charges (%).",
  "Press Run and read Gold value, Making charges, Subtotal, GST (3%), Total to pay and All-in cost per gram."
 ],
 "tips": [
  "Worked fictional example: 8 g at an invented rate of Rs. 10,000 per gram with 12% making gives Gold value Rs. 80,000, Making charges Rs. 9,600, Subtotal Rs. 89,600, GST Rs. 2,688, Total to pay Rs. 92,288 and Rs. 11,536 per gram all-in.",
  "Compare two jewellers by All-in cost per gram at the same weight, purity and rate. That single line folds making charges and GST into the headline rate, so a lower rate with heavy making charges cannot hide.",
  "Ask whether a quoted making charge is a percentage of gold value or a flat amount per gram. This tool only accepts a percentage, so convert a flat quote first: divide it by the rate per gram and multiply by 100."
 ],
 "traps": [
  "Symptom: changing Purity from 22K to 24K leaves the total unchanged. Cause: the menu only labels the result; it does not look up or scale the rate. Fix: type the current rate for the purity you selected into Rate per gram yourself.",
  "Symptom: the tool shows Enter a weight above 0 grams. Cause: Weight is blank, zero or negative. Fix: enter the net gold weight in grams, using a decimal such as 8.5 for a part-gram piece.",
  "Symptom: the tool shows Enter a rate per gram above ₹0. Cause: the rate field is blank or zero. Fix: enter today's rate for your purity; the coded starting rate of 12,026 is stamped 11 Dec 2026 in the output and must be verified before buying.",
  "Symptom: the tool shows Making charges cannot be negative. Cause: a minus sign or blank making field was read as invalid. Fix: enter 0 if there is genuinely no making charge, or the quoted percentage as a positive number.",
  "Symptom: the estimate differs from the shop bill. Cause: stones, wastage, hallmarking or other charges are not fields here, and every line is rounded to whole rupees. Fix: use the total as the gold-plus-making-plus-GST part only, then add the jeweller's other line items."
 ],
 "cheat": [
  {
   "t": "The build-up",
   "c": [
    "Line",
    "How it is worked out"
   ],
   "r": [
    [
     "Gold value",
     "Weight x rate per gram"
    ],
    [
     "Making charges",
     "Gold value x making % / 100"
    ],
    [
     "Subtotal",
     "Gold value + making charges"
    ],
    [
     "GST",
     "Coded at 3% of subtotal; verify current tax"
    ],
    [
     "Total to pay",
     "Subtotal + GST"
    ]
   ]
  },
  {
   "t": "Field behaviour",
   "c": [
    "Input",
    "What happens"
   ],
   "r": [
    [
     "Purity menu",
     "Labels the result; rate does not change"
    ],
    [
     "Making 0%",
     "Allowed; GST still applies"
    ],
    [
     "Decimal weight",
     "Accepted, such as 8.5 g"
    ],
    [
     "Blank rate",
     "Error; no default is substituted at run time"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Why is the total higher than weight times rate?",
   "Making charges are added to the gold value first, then the coded 3% GST is charged on that subtotal. In the fictional example, Rs. 80,000 of gold became Rs. 92,288 after Rs. 9,600 making and Rs. 2,688 GST, so compare all-in figures."
  ],
  [
   "Does picking 24K update the rate for me?",
   "No. The purity menu only changes the label printed beside the rate, while the arithmetic always uses the number in Rate per gram. Enter the current verified rate for 22K, 24K or 18K yourself before trusting the total for a purchase."
  ],
  [
   "What rate does the tool start with?",
   "It starts coded at 12,026 per gram, and the output describes that as an indicative IBJA-based rate dated 11 Dec 2026. Gold rates move, so treat that starting value as a placeholder and replace it with a current rate from your jeweller."
  ],
  [
   "Are stones and wastage included?",
   "No. There are no fields for stones, wastage, hallmarking, buyback terms or other shop charges. The result covers gold value, percentage making charges and coded GST only, so add any extra invoice lines separately when comparing a real quotation."
  ],
  [
   "Is the figure advice on whether to buy?",
   "No, it is an arithmetic estimate from inputs you supply. It cannot judge purity, resale value, making-charge fairness or whether the purchase suits your budget, so verify the rate, tax and invoice details with the jeweller before paying."
  ]
 ],
 "related": [
  "emi",
  "lumpsum-calc",
  "budget-503020",
  "take-home-salary"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["lakh-crore"]={
 "lead": "Convert an amount between rupees, lakh, crore, thousand, million and billion, with the Indian and international systems side by side.",
 "steps": [
  "Enter Amount as a plain number, using a decimal point if needed.",
  "Pick the unit it is in: Crore, Lakh, Rupees, Thousand, Million or Billion.",
  "Press Run and read Rupees, Lakh, Crore, Thousand, Million and Billion together."
 ],
 "tips": [
  "Worked fictional example: 2.5 crore prints Rupees Rs. 2,50,00,000, Lakh 250 lakh, Crore 2.5 crore, Thousand 25,000 thousand, Million 25 million and Billion 0.025 billion. Check the crore line first to confirm the input unit was read as intended.",
  "Move between systems with two anchors: 1 million equals 10 lakh, and 1 billion equals 100 crore. If a converted figure breaks either anchor by a factor of ten, the starting unit was probably chosen wrongly.",
  "Copy the unit word with every figure you quote. A bare 2.5 could mean lakh or crore, and the Indian comma grouping in the Rupees line is often the quickest visual check for a reader."
 ],
 "traps": [
  "Symptom: the tool shows Enter an amount of 0 or more. Cause: the amount is negative, blank or not a number. Fix: enter a non-negative amount; zero is allowed and converts to zero in every unit.",
  "Symptom: a tiny amount such as 0.00001 rupees prints as 0 everywhere. Cause: converted values are rounded to at most four decimal places. Fix: scale the input up first, for example convert 1 rupee and divide mentally, or use a spreadsheet for paise-level work.",
  "Symptom: 12,34,567 rupees shows 0.1235 crore rather than a longer decimal. Cause: the same four-decimal rounding trims the tail. Fix: quote the Rupees or Lakh line when exactness matters, since those lines keep more useful precision here.",
  "Symptom: the result is ten times larger than expected. Cause: million was selected where lakh was meant, or crore where million was meant. Fix: re-check the In menu; 1 million is 10 lakh, while 1 crore is 10 million.",
  "Symptom: commas look unfamiliar in the Rupees line. Cause: amounts use Indian digit grouping, so 2,50,00,000 groups by lakh and crore. Fix: read the Lakh and Crore lines beside it instead of regrouping the digits by thousands."
 ],
 "cheat": [
  {
   "t": "The units",
   "c": [
    "Unit",
    "Rupees",
    "In lakh"
   ],
   "r": [
    [
     "1 thousand",
     "1,000",
     "0.01"
    ],
    [
     "1 lakh",
     "1,00,000",
     "1"
    ],
    [
     "10 lakh",
     "10,00,000",
     "10"
    ],
    [
     "1 crore",
     "1,00,00,000",
     "100"
    ],
    [
     "1 million",
     "10,00,000",
     "10"
    ],
    [
     "1 billion",
     "1,00,00,00,000",
     "10,000"
    ]
   ]
  },
  {
   "t": "Quick anchors",
   "c": [
    "Convert",
    "Multiply or divide"
   ],
   "r": [
    [
     "Lakh to crore",
     "Divide by 100"
    ],
    [
     "Crore to lakh",
     "Multiply by 100"
    ],
    [
     "Million to lakh",
     "Multiply by 10"
    ],
    [
     "Billion to crore",
     "Multiply by 100"
    ],
    [
     "Thousand to lakh",
     "Divide by 100"
    ]
   ]
  }
 ],
 "faq": [
  [
   "How many lakh are in one crore?",
   "One crore contains 100 lakh, because a lakh is 1,00,000 rupees and a crore is 1,00,00,000 rupees. The fictional example shows the same relationship scaled up: 2.5 crore converts to 250 lakh and also to 25 million."
  ],
  [
   "Is one million the same as ten lakh?",
   "Yes. One million rupees is 10,00,000 rupees, which is exactly ten lakh. This is the most common bridge between Indian and international reporting, and it also means one crore equals ten million, not one million."
  ],
  [
   "Why does a very small amount show zero?",
   "Converted lines are rounded to a maximum of four decimal places, so a fraction of a rupee disappears in every unit. Enter a larger amount for the conversion, then scale the answer back down if you need the tiny value."
  ],
  [
   "Can I enter a negative amount?",
   "No. The tool rejects anything below zero with Enter an amount of 0 or more, because it is built for amounts of money rather than signed balances. Convert the positive size of the figure and add the minus sign in your own notes."
  ],
  [
   "Which line should I quote in a report?",
   "Quote the line matching your audience, and always keep its unit word attached. Indian readers usually parse lakh and crore fastest, while international readers expect million and billion; the Rupees line settles any dispute between the two."
  ]
 ],
 "related": [
  "number-words",
  "percentage",
  "budget-503020",
  "salary-hike"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["ev-charging"]={
 "lead": "Estimate what charging an EV costs from battery size, charge range, your tariff and charging loss, including cost per 100 km.",
 "steps": [
  "Enter Battery capacity (kWh), Charge from (%) and Charge to (%).",
  "Enter Tariff (Rs. per unit/kWh), Charging loss (%) and Full-charge range (km).",
  "Press Run and read Units drawn from the wall, Cost of this charge, Distance added and Running cost per 100 km."
 ],
 "tips": [
  "Worked fictional example: a 50 kWh battery charged from 30% to 70%, at an invented tariff of Rs. 8 per unit with 20% loss and 500 km full range, stores 20 kWh, draws 25 kWh, costs Rs. 200, adds about 200 km and runs at Rs. 100 per 100 km.",
  "Compare chargers by Running cost per 100 km using the same charge range and loss each time. Changing only the tariff isolates the price difference, while changing the range as well mixes two effects into one number.",
  "Enter the tariff from your own bill or the charger screen, including any per-unit charges that apply to you. The coded starting tariff of 7 is described in the output as indicative, so verify your current slab before relying on it."
 ],
 "traps": [
  "Symptom: the tool shows Enter a charge range like 20% to 80%: the 'to' level must be above the 'from' level. Cause: Charge to is equal to or below Charge from, or a level sits outside 0 to 100. Fix: enter a rising range within those bounds.",
  "Symptom: the tool shows Charging loss must be between 0% and 50%. Cause: loss is 50 or more, negative or blank, despite the wording suggesting 50 might pass. Fix: enter a value from 0 up to but not including 50.",
  "Symptom: the note still mentions a Rs. 7 tariff after you entered a different price. Cause: that note is fixed text about the coded starting value. Fix: trust the Cost of this charge line, which uses your tariff, and verify the real tariff separately.",
  "Symptom: units drawn exceed the energy stored. Cause: the formula divides stored energy by one minus the loss fraction, because you pay for wall units. Fix: that gap is intended; set loss to 0 only if you want the no-loss comparison.",
  "Symptom: cost per 100 km looks too good for your driving. Cause: Distance added assumes range scales linearly with charge percentage from the full-charge range you entered. Fix: enter a realistic range for your conditions, and treat the result as an estimate, not a meter reading."
 ],
 "cheat": [
  {
   "t": "The maths",
   "c": [
    "Item",
    "Formula"
   ],
   "r": [
    [
     "Energy into the battery",
     "Battery x (to% - from%) / 100"
    ],
    [
     "Units drawn",
     "Energy / (1 - loss% / 100)"
    ],
    [
     "Cost of this charge",
     "Units drawn x tariff"
    ],
    [
     "Distance added",
     "(to% - from%) / 100 x full-charge range"
    ],
    [
     "Running cost",
     "Cost / distance added x 100"
    ]
   ]
  },
  {
   "t": "Coded starting values",
   "c": [
    "Field",
    "Starts at",
    "Action"
   ],
   "r": [
    [
     "Battery capacity",
     "40 kWh",
     "Replace with your car"
    ],
    [
     "Charge range",
     "20% to 80%",
     "Replace with your session"
    ],
    [
     "Tariff",
     "7 per unit, indicative",
     "Verify your current slab"
    ],
    [
     "Charging loss",
     "10%",
     "Adjust if you know better"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Why do I pay for more units than the battery stores?",
   "Charging loss means some wall energy becomes heat instead of stored charge, and billing follows the units drawn. In the fictional example, 20 kWh stored needed 25 kWh drawn at 20% loss, so the bill used 25 units."
  ],
  [
   "What tariff should I enter?",
   "Enter the per-unit price that applies to that session, from your electricity bill for home charging or the charger display for public charging. The coded starting value of 7 is only indicative, so verify the current rate before comparing costs."
  ],
  [
   "Does the full-charge line mean 0 to 100%?",
   "Yes. Full 0-100% charge applies your tariff and loss to the whole battery capacity, regardless of the from and to levels. In the fictional example it printed Rs. 500, while the partial 30% to 70% charge cost Rs. 200."
  ],
  [
   "Why is distance added only approximate?",
   "It scales your entered full-charge range by the percentage charged, assuming every percent gives the same kilometres. Weather, speed, load and battery condition change real range, so use a range figure that matches how you actually drive."
  ],
  [
   "Are fixed charges and taxes included?",
   "Only if you fold them into the tariff you enter. The tool multiplies units drawn by one per-unit price and adds nothing else, so session fees, parking, fixed bill charges or taxes must be added separately for a full cost."
  ]
 ],
 "related": [
  "budget-503020",
  "take-home-salary",
  "unit-price",
  "percentage"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["budget-503020"]={
 "lead": "Split monthly take-home pay the 50/30/20 way: 50% needs, 30% wants, and 20% savings and debt repayment.",
 "steps": [
  "Enter Monthly take-home pay (Rs.), the amount that actually lands in your account.",
  "Press Run.",
  "Read Needs, Wants and Savings and debt repayment as monthly figures with an approximate daily figure beside each."
 ],
 "tips": [
  "Worked fictional example: take-home pay of Rs. 80,000 splits into Needs Rs. 40,000 a month, about Rs. 1,333 a day; Wants Rs. 24,000, about Rs. 800 a day; and Savings Rs. 16,000, about Rs. 533 a day. The Check line adds back to Rs. 80,000.",
  "Move the savings share on salary day rather than waiting for month end. The tool only draws the lines, but paying the 20% bucket first stops wants spending from quietly borrowing against it later in the month.",
  "Start from take-home pay, never CTC. CTC can include employer contributions and benefits that never arrive as monthly cash, so splitting CTC invents money in every bucket and makes the plan fail on first contact with rent."
 ],
 "traps": [
  "Symptom: the tool shows Enter a monthly take-home pay above ₹0. Cause: the field is blank, zero or negative. Fix: enter the monthly amount credited to you, after deductions, as a positive number.",
  "Symptom: daily figures do not multiply back exactly. Cause: each daily figure is the monthly bucket divided by a fixed 30 days, then rounded to whole rupees. Fix: budget from the monthly lines and treat the daily lines as pacing guides.",
  "Symptom: needs alone exceed half your pay. Cause: rent, essential EMIs or family costs can push needs beyond the template, which the output note acknowledges. Fix: shrink wants first, protect some savings, and treat 50/30/20 as a starting split, not a verdict.",
  "Symptom: an EMI seems to belong in two buckets. Cause: essential loan payments sit in needs, while extra prepayments count as debt repayment in the 20% bucket. Fix: split the payment that way in your own tracking so the buckets stay honest.",
  "Symptom: the split ignores irregular yearly bills. Cause: the tool sees one monthly income figure and no expenses at all. Fix: set aside a monthly slice for insurance, fees and festivals inside needs before judging whether the split fits."
 ],
 "cheat": [
  {
   "t": "The split",
   "c": [
    "Bucket",
    "Share",
    "Covers"
   ],
   "r": [
    [
     "Needs",
     "50%",
     "Rent, groceries, bills, transport, essential EMIs"
    ],
    [
     "Wants",
     "30%",
     "Eating out, streaming, travel, upgrades"
    ],
    [
     "Savings",
     "20%",
     "Emergency fund, investments, extra EMI payments"
    ]
   ]
  },
  {
   "t": "How figures are derived",
   "c": [
    "Line",
    "Derivation"
   ],
   "r": [
    [
     "Monthly bucket",
     "Take-home pay x bucket share"
    ],
    [
     "Daily figure",
     "Monthly bucket / 30, rounded"
    ],
    [
     "Check line",
     "Three monthly buckets added back"
    ],
    [
     "Expenses entered",
     "None; this is a target split only"
    ]
   ]
  }
 ],
 "faq": [
  [
   "What if my needs are more than 50%?",
   "Then the template does not fit your city or commitments yet, which is common with high rent. Shrink wants first, keep whatever savings share you can, and revisit the split when income rises or a big fixed cost falls away."
  ],
  [
   "Does the 20% bucket include debt repayment?",
   "Yes. The bucket is labelled savings and debt repayment, covering emergency funds, investments and extra EMI payments. The regular EMI for an essential loan still sits in needs; only payments above the required amount belong in the 20%."
  ],
  [
   "Should I enter CTC or take-home pay?",
   "Enter take-home pay, the monthly amount actually credited after deductions. CTC bundles employer contributions, gratuity and benefits you cannot spend each month, so using it overstates every bucket and produces a budget your bank balance cannot support."
  ],
  [
   "Why divide by 30 for the daily figure?",
   "The code uses a fixed 30-day month for every bucket, then rounds to whole rupees. That keeps months comparable, but it means daily figures are pacing guides rather than exact allowances for February or a 31-day month."
  ],
  [
   "Is this financial advice for my situation?",
   "No. It applies one popular percentage template to a single income number, without seeing your debts, dependants or goals. Use it to spot imbalance, then adapt the shares, or take advice, before making commitments based on the split."
  ]
 ],
 "related": [
  "take-home-salary",
  "salary-hike",
  "expense-tracker",
  "savings-goal"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["cc-payoff"]={
 "lead": "See how long a credit card balance takes to clear at a fixed monthly payment, and how much interest the wait costs.",
 "steps": [
  "Enter Card balance (Rs.), APR - annual interest (%) from your statement, and Monthly payment (Rs.).",
  "Press Run.",
  "Read First month's interest, Time to clear, Total paid and Total interest before deciding the payment."
 ],
 "tips": [
  "Worked fictional example: balance Rs. 60,000 at an invented 24% APR with Rs. 6,000 paid monthly shows first month's interest of Rs. 1,200, clears in 12 months, and costs Rs. 67,622 in total, of which Rs. 7,622 is interest.",
  "Test two payments on the same balance and APR before choosing. Because interest is charged on the shrinking balance each month, a higher early payment removes principal sooner and cuts total interest by more than the extra cash alone suggests.",
  "Enter APR as a yearly percentage, such as 24 for 24% a year. The simulation divides it by 1200 for the monthly rate, so typing a monthly figure or a decimal understates the interest and flatters the payoff time."
 ],
 "traps": [
  "Symptom: the tool says your payment does not cover the first month's interest and the balance would never fall. Cause: payment is at or below balance times APR divided by 1200. Fix: raise the payment above that first interest figure; equality is rejected too.",
  "Symptom: the tool shows APR cannot be negative. Cause: a negative or blank APR was entered. Fix: enter the yearly APR from your statement, or 0 for a genuinely interest-free balance, which the simulation accepts.",
  "Symptom: total interest is far above a simple balance-times-rate guess. Cause: interest compounds monthly on whatever balance remains, and small payments leave that balance high for longer. Fix: compare the Total interest line across payment sizes, not just the months.",
  "Symptom: the real card clears more slowly than shown. Cause: the model assumes no new spending, no fees and a fixed APR, and each month's payment is capped at balance plus interest. Fix: stop new purchases on the card, or rerun with the higher balance they create.",
  "Symptom: Time to clear reads 1 months for a small balance. Cause: the label does not singularise a single month. Fix: read it as one month; the Total paid line still reflects one month of interest added before payment."
 ],
 "cheat": [
  {
   "t": "Fictional example: Rs. 50,000 at 36% APR",
   "c": [
    "Monthly payment",
    "Months",
    "Total interest"
   ],
   "r": [
    [
     "Rs. 2,500",
     "31",
     "Rs. 27,497"
    ],
    [
     "Rs. 5,000",
     "13",
     "Rs. 10,338"
    ],
    [
     "Rs. 10,000",
     "6",
     "Rs. 5,019"
    ]
   ]
  },
  {
   "t": "How the simulation runs",
   "c": [
    "Step",
    "Rule"
   ],
   "r": [
    [
     "Monthly rate",
     "APR / 1200"
    ],
    [
     "Each month",
     "Interest added, then payment taken"
    ],
    [
     "Final month",
     "Payment capped at balance plus interest"
    ],
    [
     "Assumptions",
     "No new spending, fees or rate changes"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Why does a small payment cost so much interest?",
   "Interest is charged every month on the balance that remains, so a payment barely above the interest removes very little principal. The balance stays high, keeps generating interest, and total interest grows far beyond a one-off percentage of the starting amount."
  ],
  [
   "What APR should I enter?",
   "Enter the annual percentage rate printed on your card statement, as a plain yearly percentage. Verify it on the current statement rather than memory, because the coded starting value of 36 is only an example and your card may differ."
  ],
  [
   "What happens if I keep spending on the card?",
   "The projection no longer holds, because it assumes the balance only falls. New purchases add principal that also attracts interest, so rerun the tool with the new balance, or clear the card before using it again for spending."
  ],
  [
   "Can I model an interest-free balance?",
   "Yes. Enter 0 as the APR and the simulation simply divides the balance by the monthly payment, with total interest of zero. Any fees, or interest that starts after a promotional period, must be modelled separately by rerunning the tool."
  ],
  [
   "Is paying more than the minimum worthwhile?",
   "Usually the arithmetic favours it, because extra principal removed early stops future interest on that amount. Compare Total interest at your minimum and at a higher payment, then choose the highest payment your monthly budget can sustain."
  ]
 ],
 "related": [
  "emi",
  "loan-payoff",
  "loan-compare",
  "budget-503020"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["expense-splitter"]={
 "lead": "Split a bill evenly between friends, tip included: each person's exact share, rounded up to whole rupees.",
 "steps": [
  "Enter Total bill (Rs.) and Tip (%).",
  "Enter People splitting, counting everyone who shares, including the payer.",
  "Press Run and read Tip, Total to split, Exact share each and Rounded-up share each."
 ],
 "tips": [
  "Worked fictional example: bill Rs. 1,750 with a 10% tip between 4 people gives Tip Rs. 175, Total to split Rs. 1,925, Exact share Rs. 481.25 each and Rounded-up share Rs. 482 each, so rounding adds Rs. 3 in total.",
  "Decide who keeps the rounding extra before collecting. The output suggests the payer keeps the change or the extra goes to the tip; naming it upfront prevents a three-rupee argument after everyone has paid.",
  "Use the rounded share for UPI collection and the exact share for fairness checks. If one person ordered far more than others, an even split is the wrong tool, however tidy the rounded figure looks."
 ],
 "traps": [
  "Symptom: the tool shows Splitting needs at least 2 people. Cause: People splitting is 1, zero or blank. Fix: enter the full headcount sharing the bill, including the person who paid it.",
  "Symptom: the tool shows Tip cannot be negative. Cause: a negative or blank tip percentage was entered. Fix: enter 0 for no tip, or the percentage you intend to add to the bill before splitting.",
  "Symptom: shares collect slightly more than the bill plus tip. Cause: each exact share is rounded up to whole rupees, and the output states the overpayment. Fix: let the payer keep it, add it to the tip, or collect exact paise instead.",
  "Symptom: entering 4.9 people still splits four ways. Cause: the headcount is read as a whole number and the fraction is dropped. Fix: enter the true integer headcount; part-people cannot be modelled here.",
  "Symptom: the tip looks larger than expected. Cause: the percentage applies to the whole bill before splitting, not to each share after. Fix: check whether the bill already includes a service charge, and set Tip to 0 if it does."
 ],
 "cheat": [
  {
   "t": "The steps",
   "c": [
    "Step",
    "How it is worked out"
   ],
   "r": [
    [
     "Tip",
     "Bill x tip % / 100"
    ],
    [
     "Total to split",
     "Bill + tip"
    ],
    [
     "Exact share each",
     "Total / people"
    ],
    [
     "Rounded share",
     "Exact share rounded up to whole rupees"
    ],
    [
     "Rounding adds",
     "Rounded share x people - total"
    ]
   ]
  },
  {
   "t": "Field behaviour",
   "c": [
    "Input",
    "What happens"
   ],
   "r": [
    [
     "Tip 0%",
     "Allowed; bill splits as entered"
    ],
    [
     "People 4.9",
     "Read as 4 people"
    ],
    [
     "Exact division",
     "Output says no rounding needed"
    ],
    [
     "Uneven orders",
     "Not modelled; split is always equal"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Why round the share up instead of to nearest?",
   "Rounding up guarantees the collected amount covers the bill plus tip, so the payer is never left short by paise. The tool states exactly how much extra the rounding collects, and that small surplus can stay with the payer or join the tip."
  ],
  [
   "What if one person paid the whole bill?",
   "Everyone else pays the rounded-up share to that person, and the payer's own share is simply the part they do not collect. The output phrases this as settling by UPI, but any payment method works with the same figures."
  ],
  [
   "Does the tip apply before or after splitting?",
   "Before. The tip percentage is calculated on the full bill, added to it, and only then divided between people. In the fictional example, 10% of Rs. 1,750 added Rs. 175, making Rs. 1,925 to split four ways."
  ],
  [
   "Can it handle unequal shares?",
   "No. Every person is assigned the same exact share, so different orders, drinks or a host covering someone must be adjusted outside the tool. Split sub-bills separately, or settle the differences manually after collecting the even share."
  ],
  [
   "Is anything about our bill stored?",
   "No. The bill, tip and headcount are calculated on the page and nothing is saved, so a refresh restores the starting values. Share a screenshot or message the rounded share if the group needs a record."
  ]
 ],
 "related": [
  "cash-counter",
  "upi-qr",
  "tip-calc",
  "percentage"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["cash-counter"]={
 "lead": "Count cash in hand by denomination: how many notes and coins of each kind, what each stack is worth, and the total.",
 "steps": [
  "Enter how many notes and coins you have of each denomination, from Rs. 500 down to Rs. 1.",
  "Leave a field blank or at 0 when you hold none of that denomination.",
  "Press Run and read each stack line, Total pieces and Total cash."
 ],
 "tips": [
  "Worked fictional example: 4 x Rs. 500, 3 x Rs. 200, 2 x Rs. 100, 1 x Rs. 50, 2 x Rs. 20, 3 x Rs. 10, 4 x Rs. 5, 1 x Rs. 2 and 3 x Rs. 1 gives 23 pieces totalling Rs. 2,945. Each stack line lets you re-add it by hand.",
  "Count the largest denomination first and enter it before touching smaller notes. A one-note slip in the Rs. 500 stack moves the total more than every coin field combined, so it deserves the slowest count.",
  "For a till, run the counter at opening and closing with the same fields. The difference between the two totals is the cash movement, provided card and UPI sales are tracked somewhere else."
 ],
 "traps": [
  "Symptom: the tool shows Counts cannot be negative: check the Rs. 500 field, naming the offending denomination. Cause: that count is negative or not a number. Fix: correct the named field; blank is accepted and treated as zero.",
  "Symptom: entering 2.9 in a field counts only 2 pieces. Cause: counts are read as whole numbers and fractions are dropped without warning. Fix: enter integer counts of physical notes and coins only.",
  "Symptom: there is no Rs. 2,000 field. Cause: the coded denomination list stops at Rs. 500, and the output note says Rs. 2,000 notes were withdrawn from circulation. Fix: handle any such note through your bank rather than this counter.",
  "Symptom: Total cash is Rs. 0 with no error. Cause: every field is blank or zero, which the tool accepts as an empty count. Fix: check you entered counts in the denomination fields, not values; three Rs. 100 notes means entering 3, not 300.",
  "Symptom: the total disagrees with a hand count by a round amount. Cause: a stack was miscounted or a count typed into the wrong denomination row. Fix: compare each printed stack line against the physical pile beside it, largest first."
 ],
 "cheat": [
  {
   "t": "Denominations counted",
   "c": [
    "Denomination",
    "Type"
   ],
   "r": [
    [
     "Rs. 500",
     "Note"
    ],
    [
     "Rs. 200",
     "Note"
    ],
    [
     "Rs. 100",
     "Note"
    ],
    [
     "Rs. 50",
     "Note"
    ],
    [
     "Rs. 20",
     "Note"
    ],
    [
     "Rs. 10",
     "Note or coin"
    ],
    [
     "Rs. 5",
     "Coin"
    ],
    [
     "Rs. 2",
     "Coin"
    ],
    [
     "Rs. 1",
     "Coin"
    ]
   ]
  },
  {
   "t": "Field behaviour",
   "c": [
    "Input",
    "What happens"
   ],
   "r": [
    [
     "Blank field",
     "Counted as zero"
    ],
    [
     "Count 2.9",
     "Read as 2 pieces"
    ],
    [
     "Zero stack",
     "Line omitted from output"
    ],
    [
     "Rs. 2,000 notes",
     "No field; see output note"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Why is there no Rs. 2,000 field?",
   "The coded denomination list runs from Rs. 500 down to Rs. 1, and its output note gives the withdrawal of that denomination as the reason. If you still hold one, your bank is the route for it, not a cash count."
  ],
  [
   "Should I enter counts or values?",
   "Enter counts: how many physical notes or coins of each denomination you hold. The tool multiplies each count by its denomination and prints the stack value, so entering 300 for three Rs. 100 notes would inflate the total badly."
  ],
  [
   "Can I count a shop till with this?",
   "Yes. Count at opening and again at closing, then compare Total cash between the two runs. Keep card and UPI takings in a separate record, because this counter only sees the physical notes and coins you enter."
  ],
  [
   "What does Total pieces tell me?",
   "It adds every count you entered, so you can sanity-check the count against the pile in front of you. In the fictional example, 23 pieces produced Rs. 2,945, and a mismatch in pieces usually reveals a missed stack."
  ],
  [
   "Is my cash count stored anywhere?",
   "No. Counts are totalled on the page and nothing is saved, so a refresh returns the starting values. Note the total in your own records if the count matters for accounts, a handover or a till reconciliation."
  ]
 ],
 "related": [
  "number-words",
  "percentage",
  "expense-splitter",
  "budget-503020"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["lumpsum-calc"]={
 "lead": "See what a one-time investment could grow to at a steady assumed yearly return: amount invested, maturity value and gain.",
 "steps": [
  "Enter Amount invested (Rs.), invested once.",
  "Enter Expected return per year (%) as your own assumption.",
  "Enter Years invested and press Run to read Value halfway, Maturity value, Gain and doubling time."
 ],
 "tips": [
  "Worked fictional example: Rs. 2,00,000 at an invented steady 10% a year for 5 years shows Value halfway Rs. 2,53,812, Maturity value Rs. 3,22,102 and Gain Rs. 1,22,102, growing 1.61x with a Rule of 72 doubling time of about 7.2 years.",
  "Run a cautious and an optimistic return side by side before judging any product. The gap between the two maturity values shows how much of the story depends on the assumption rather than the amount invested.",
  "Compare options only at the same years and with fees and tax handled consistently. This projection is pre-tax with no fees, so a product with charges needs those deducted elsewhere before a fair comparison."
 ],
 "traps": [
  "Symptom: the tool shows Expected return cannot be negative. Cause: a negative or blank return was entered. Fix: enter 0 or a positive assumed return; modelling a falling investment needs a different calculator.",
  "Symptom: maturity equals the amount invested and no doubling line appears. Cause: the return is 0%, so growth is 1x and doubling time is undefined. Fix: that is correct arithmetic; enter a positive assumption to see growth.",
  "Symptom: the halfway value is more than halfway to the gain. Cause: compounding is exponential, so later years grow a larger base. Fix: read Value halfway as the balance at half the years, not half the profit.",
  "Symptom: a fractional period such as 2.5 years is accepted silently. Cause: years feeds the exponent directly. Fix: treat part-year results as a smooth illustration, since real products credit returns on their own schedule.",
  "Symptom: the projection reads like a promise. Cause: it assumes one steady return every year, with no tax, fees, withdrawals or inflation. Fix: treat it as an illustration, verify product terms, and consider a lower assumed return."
 ],
 "cheat": [
  {
   "t": "Fictional example: Rs. 1 lakh for 10 years",
   "c": [
    "Assumed return",
    "Maturity",
    "Gain"
   ],
   "r": [
    [
     "8%",
     "Rs. 2,15,892",
     "Rs. 1,15,892"
    ],
    [
     "12%",
     "Rs. 3,10,585",
     "Rs. 2,10,585"
    ],
    [
     "15%",
     "Rs. 4,04,556",
     "Rs. 3,04,556"
    ]
   ]
  },
  {
   "t": "Formula and assumptions",
   "c": [
    "Item",
    "Detail"
   ],
   "r": [
    [
     "Maturity",
     "Amount x (1 + return/100)^years"
    ],
    [
     "Gain",
     "Maturity - amount invested"
    ],
    [
     "Doubling time",
     "About 72 / return in percent"
    ],
    [
     "Not included",
     "Tax, fees, inflation, withdrawals"
    ]
   ]
  }
 ],
 "faq": [
  [
   "What return should I assume?",
   "Use a rate you can defend for the product and period, then test a lower one as well. The tool assumes nothing for you: the coded starting return is just a field value, and every result is only as honest as that assumption."
  ],
  [
   "How is doubling time worked out?",
   "By the Rule of 72: divide 72 by the return in percent. At the fictional 10% assumption that gives about 7.2 years, matching the output line. It is a mental shortcut, close for moderate rates, not an exact date."
  ],
  [
   "Does it include tax and fees?",
   "No. The output states the assumption plainly: steady return, no tax, no fees and no withdrawals. Deduct product charges and likely tax separately, or lower the assumed return, before comparing against a deposit or another fund."
  ],
  [
   "Can I add monthly investments?",
   "No. This tool compounds a single amount invested once, with nothing added later. For monthly investing at an assumed return, use the SIP Calculator, which matches that pattern and separates amount invested from estimated gains."
  ],
  [
   "Is this investment advice?",
   "No. It is a compound-growth illustration from your inputs, not a recommendation or a forecast. Real returns vary and can be negative, so check product documents and consider regulated advice before investing money you cannot afford to lose."
  ]
 ],
 "related": [
  "sip-calc",
  "compound-interest",
  "swp-calc",
  "retirement-plan"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["swp-calc"]={
 "lead": "See how long a corpus could last when you withdraw a fixed amount every month, and what is left at the end.",
 "steps": [
  "Enter Corpus (Rs.) and Monthly withdrawal (Rs.).",
  "Enter Expected return per year (%) for the balance that remains invested.",
  "Enter Years of withdrawal and press Run to read Total withdrawn and Corpus left, or the month it runs out."
 ],
 "tips": [
  "Worked fictional example: corpus Rs. 30,00,000 withdrawing Rs. 25,000 a month at an invented steady 6% a year for 5 years withdraws Rs. 15,00,000 in total and still leaves Rs. 23,02,300. The monthly return on the starting corpus is Rs. 15,000, below the withdrawal, so the corpus falls.",
  "Find your break-even withdrawal first: corpus times assumed return divided by 1200. Withdrawing near that figure roughly holds the corpus steady in this model, while withdrawing well above it spends capital every month.",
  "Test a lower return assumption than you hope for. A plan that only survives at the optimistic rate is fragile, and the output note warns that poor early years shorten a real corpus faster than a steady average suggests."
 ],
 "traps": [
  "Symptom: the output says the corpus runs out in a named month. Cause: monthly withdrawals outpaced growth until the balance hit zero before your planned years ended. Fix: lower the withdrawal, shorten the period, or revisit the return assumption honestly.",
  "Symptom: Total withdrawn before it runs out exceeds the corpus you started with. Cause: the final month adds a full withdrawal to the total even when the remaining balance was smaller. Fix: treat that total as approximate in the exhaustion case and check the run-out month instead.",
  "Symptom: withdrawals stop with Expected return cannot be negative. Cause: the return assumption was below zero or left blank. Fix: use 0 for a no-growth model, or enter the positive yearly return you are assuming.",
  "Symptom: a period such as 0.04 years withdraws nothing. Cause: years is converted to whole months by rounding, and 0.04 years rounds to zero months. Fix: enter at least one month as about 0.08 years, or use whole years.",
  "Symptom: the plan looks safer than real life. Cause: the model uses one steady return with no tax, fees or inflation, and credits growth before each withdrawal. Fix: stress-test with a lower return and keep near-term withdrawals in something stable."
 ],
 "cheat": [
  {
   "t": "Fictional example: Rs. 50 lakh, 8% assumed, 10 years",
   "c": [
    "Withdrawal a month",
    "Corpus left"
   ],
   "r": [
    [
     "Rs. 30,000",
     "Rs. 56,09,820"
    ],
    [
     "Rs. 40,000",
     "Rs. 37,80,360"
    ],
    [
     "Rs. 60,000",
     "Rs. 1,21,439"
    ]
   ]
  },
  {
   "t": "Monthly mechanics",
   "c": [
    "Step",
    "Rule"
   ],
   "r": [
    [
     "Each month",
     "Balance x (1 + return/1200) - withdrawal"
    ],
    [
     "Months simulated",
     "Years x 12, rounded to whole months"
    ],
    [
     "Exhaustion",
     "Stops and names the run-out month"
    ],
    [
     "Not included",
     "Tax, fees, inflation, varying returns"
    ]
   ]
  }
 ],
 "faq": [
  [
   "What happens if the corpus runs out early?",
   "The tool says so directly, naming the month it runs out and the total withdrawn before then. Lower the monthly withdrawal or the planned years and rerun, because a plan that exhausts early needs changing before it starts."
  ],
  [
   "Is an SWP just an SIP in reverse?",
   "Nearly. An SIP adds a fixed amount monthly while an SWP withdraws one, and both compound whatever balance remains. The difference is direction and risk: withdrawals during falling markets lock in losses that contributions would have bought through."
  ],
  [
   "Which return assumption is sensible here?",
   "Assume a rate you can defend for where the corpus actually sits, then rerun with a lower figure. The coded starting return is only a field value, and the steady-return model flatters any plan that depends on volatile assets."
  ],
  [
   "Does inflation change the withdrawal?",
   "Not in this tool. The monthly withdrawal stays fixed in rupees for the whole period, so its buying power falls over time. If you need rising withdrawals, rerun with a higher figure for later years to approximate the effect."
  ],
  [
   "Is this retirement advice?",
   "No. It is a deterministic illustration with no tax, fees, inflation or market sequence. Use it to compare withdrawal sizes, then verify product terms and consider regulated advice before depending on a corpus for essential income."
  ]
 ],
 "related": [
  "lumpsum-calc",
  "sip-calc",
  "retirement-plan",
  "compound-interest"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["home-loan-eligibility"]={
 "lead": "Estimate how much home loan your income could support, using the FOIR rule, existing EMIs, and the rate and tenure you enter.",
 "steps": [
  "Enter Monthly income (Rs.) and Existing EMIs a month (Rs.).",
  "Enter Interest rate (% a year), Tenure (years) and FOIR, the max EMI as a percentage of income.",
  "Press Run and read FOIR share, Maximum EMI you can take, Eligible home loan and Total interest."
 ],
 "tips": [
  "Worked fictional example: income of Rs. 1,20,000 with Rs. 10,000 existing EMIs, an invented 9% rate, 15 years and 50% FOIR gives a FOIR share of Rs. 60,000, maximum EMI of Rs. 50,000, an eligible loan of Rs. 49,29,670 and total interest of Rs. 40,70,330.",
  "Close or reduce a small existing loan before applying and rerun the figures. Every rupee of existing EMI removes a rupee of maximum EMI, which removes many rupees of loan over a long tenure.",
  "Enter the rate your lender actually quotes you, not the coded starting rate. The output calls its rate indicative, and eligibility moves with rate and tenure, so verify both with the lender before house-hunting on the number."
 ],
 "traps": [
  "Symptom: the tool says existing EMIs already use up the whole FOIR share. Cause: existing EMIs equal or exceed income times FOIR percentage, leaving no room for a new EMI. Fix: raise income in the model only if real, lower FOIR expectations, or close an old loan first.",
  "Symptom: the tool shows FOIR must be between 1% and 90%. Cause: FOIR is above 90, zero, negative or blank, although values below 1 such as 0.5 are accepted. Fix: enter a realistic percentage your lender uses, and verify it with them.",
  "Symptom: eligible loan prints as Rs. 0 for a tiny tenure. Cause: tenure in years is rounded to whole months, so 0.04 years becomes zero months. Fix: enter tenure in whole years, or at least about 0.08 years for one month.",
  "Symptom: eligibility exceeds what the property allows. Cause: this model checks income only, while the output notes lenders also assess credit, age and property value. Fix: treat the figure as an income ceiling and confirm loan-to-value limits with the lender.",
  "Symptom: a longer tenure raises eligibility but total interest balloons. Cause: the same EMI stretched over more months supports more principal while interest accrues longer. Fix: compare Total interest across tenures, not just the eligible loan headline."
 ],
 "cheat": [
  {
   "t": "Fictional example: Rs. 1 lakh income, 8.5% assumed, 20 years",
   "c": [
    "FOIR",
    "Max EMI",
    "Eligible loan"
   ],
   "r": [
    [
     "40%",
     "Rs. 40,000",
     "Rs. 46,09,234"
    ],
    [
     "50%",
     "Rs. 50,000",
     "Rs. 57,61,542"
    ],
    [
     "60%",
     "Rs. 60,000",
     "Rs. 69,13,850"
    ]
   ]
  },
  {
   "t": "Formula and limits",
   "c": [
    "Item",
    "Detail"
   ],
   "r": [
    [
     "Maximum EMI",
     "Income x FOIR% - existing EMIs"
    ],
    [
     "Loan supported",
     "EMI annuity formula at rate/1200"
    ],
    [
     "Months",
     "Tenure years x 12, rounded"
    ],
    [
     "Not checked",
     "Credit score, age, property value"
    ]
   ]
  }
 ],
 "faq": [
  [
   "What is FOIR?",
   "FOIR is the Fixed Obligations to Income Ratio: the share of monthly income a lender allows for all EMIs combined. This tool subtracts your existing EMIs from that share, and the remainder is the largest new EMI it will model."
  ],
  [
   "Does a longer tenure raise eligibility?",
   "Yes, because the same maximum EMI spread over more months supports a larger loan in the annuity formula. The trade-off is total interest, which the output prints, so compare both lines before choosing the longest tenure available."
  ],
  [
   "Is the eligible figure a sanction?",
   "No. It is an income-based estimate using your rate, tenure and FOIR inputs. Lenders also check credit history, age, employment, property value and documents, and their quoted rate may differ, so verify eligibility with the lender directly."
  ],
  [
   "Should I borrow the maximum shown?",
   "Treat it as a ceiling, not a target. Borrowing the maximum leaves little room for rate rises, income gaps or other goals, and total interest over a long tenure can approach the loan amount itself, as the example shows."
  ],
  [
   "What about down payment and registration?",
   "They sit outside this calculation. The tool estimates the loan your income supports, not the property price you can buy, so add your down payment and budget separately for stamp duty, registration and other purchase costs."
  ]
 ],
 "related": [
  "emi",
  "mortgage-calc",
  "loan-compare",
  "take-home-salary"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["salary-hike"]={
 "lead": "Turn a hike percentage into real numbers: the new monthly pay, the extra per month and per year, and the new annual figure.",
 "steps": [
  "Enter Current monthly salary (Rs.), before the hike.",
  "Enter Hike (%) as a plain percentage, such as 12 for 12%.",
  "Press Run and read Increase per month, New monthly salary, Increase per year and New annual salary."
 ],
 "tips": [
  "Worked fictional example: a current salary of Rs. 75,000 a month with a 12% hike gives an increase of Rs. 9,000 a month, new monthly salary of Rs. 84,000, increase of Rs. 1,08,000 a year and new annual salary of Rs. 10,08,000.",
  "Compare two offers by new annual salary, not hike percentage. A large percentage on a smaller base can still land below a modest percentage on a larger base, and the annual line makes that visible immediately.",
  "Check which part of pay the percentage applies to before celebrating. A hike on fixed pay and a hike on variable pay produce different bank credits, while this tool applies one percentage to the whole figure you enter."
 ],
 "traps": [
  "Symptom: the tool shows Hike cannot be negative. Cause: a pay cut was entered as a negative percentage, or the field is blank. Fix: this tool models rises and 0% only; work out a cut by entering the reduced salary directly.",
  "Symptom: the tool shows Enter a current monthly salary above ₹0. Cause: the salary field is blank, zero or negative. Fix: enter current monthly gross pay as a positive number, not annual CTC.",
  "Symptom: the bank credit rises by less than Increase per month. Cause: figures here are gross before tax and deductions, and a higher salary can change tax. Fix: run the new annual figure through the Take-Home Salary Calculator for an after-tax estimate.",
  "Symptom: annual figures look twelve times too large. Cause: annual CTC was typed into the monthly salary field. Fix: divide by 12 first, or enter the monthly gross from your payslip.",
  "Symptom: a 0% hike still prints full output. Cause: zero is accepted as a valid hike. Fix: read it as a baseline showing current monthly and annual pay unchanged, useful before testing positive percentages."
 ],
 "cheat": [
  {
   "t": "Fictional example: on Rs. 1,00,000 a month",
   "c": [
    "Hike",
    "New monthly pay",
    "Extra a year"
   ],
   "r": [
    [
     "5%",
     "Rs. 1,05,000",
     "Rs. 60,000"
    ],
    [
     "10%",
     "Rs. 1,10,000",
     "Rs. 1,20,000"
    ],
    [
     "20%",
     "Rs. 1,20,000",
     "Rs. 2,40,000"
    ]
   ]
  },
  {
   "t": "Formula and scope",
   "c": [
    "Item",
    "Detail"
   ],
   "r": [
    [
     "Increase per month",
     "Current salary x hike / 100"
    ],
    [
     "New annual salary",
     "New monthly salary x 12"
    ],
    [
     "Tax and deductions",
     "Not applied; gross figures"
    ],
    [
     "Negative hike",
     "Rejected with an error"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is the new pay before or after tax?",
   "Before tax. Every figure is gross, so income tax, provident fund and other deductions still come out afterwards. Use the new annual salary in a take-home calculator to estimate what actually reaches your account each month."
  ],
  [
   "Can I model a pay cut?",
   "Not with a negative percentage, because the tool rejects hikes below zero. Enter the reduced monthly salary as the current figure instead, or calculate the cut manually; a 0% hike is accepted and simply repeats current pay."
  ],
  [
   "Should I enter CTC or monthly gross?",
   "Enter current monthly gross salary, because the hike percentage is applied to that figure and annualised by multiplying by twelve. Entering CTC mixes employer contributions and benefits into the base and inflates every line that follows."
  ],
  [
   "How do I judge whether a hike is good?",
   "Compare the new annual figure against inflation, your market rate and the fixed-versus-variable split, not the percentage alone. A rise below inflation loses buying power even though the monthly number grows, so check all three together."
  ],
  [
   "Is my salary stored anywhere?",
   "No. The salary and hike are calculated on the page and nothing is saved, so a refresh restores the starting values. Copy the new annual figure into your own notes if you are comparing offers over several days."
  ]
 ],
 "related": [
  "take-home-salary",
  "budget-503020",
  "percentage",
  "lakh-crore"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["upi-qr"]={
 "lead": "Make a QR code anyone can scan with a UPI app to pay you, carrying your UPI ID, name, and an optional fixed amount and note.",
 "steps": [
  "Enter Your UPI ID, like yourname@example, and the Payee name shown to the payer.",
  "Add Amount (Rs.) only if the payment is fixed, and a Note if you want one attached.",
  "Press Run: the QR appears with its Payload printed underneath, ready to check before printing or sharing."
 ],
 "tips": [
  "Worked fictional example: the invented ID asha.example@okbank, payee name Asha Example, amount 499 and note Dinner share produce the payload upi://pay?pa=asha.example%40okbank&pn=Asha%20Example&cu=INR&am=499&tn=Dinner%20share, and the output confirms the amount is fixed at Rs. 499.",
  "Leave Amount blank for a counter or tip jar where each payer chooses. The payload then carries no am field, the output says no amount is fixed, and the payer's app asks them to type the amount.",
  "Scan your own printed code with a second phone before displaying it. Confirm the payee name your banking app shows matches you, because the QR faithfully encodes whatever ID was typed, right or wrong."
 ],
 "traps": [
  "Symptom: the tool shows Enter a valid UPI ID like yourname@example. Cause: the ID is blank, has no @, or ends with @. Fix: enter the full ID exactly as your bank or UPI app shows it, with text on both sides of @.",
  "Symptom: the tool shows Enter the payee name shown to the payer. Cause: Payee name is blank, even though the ID was valid. Fix: enter the name payers should recognise; it is encoded into the payload as the pn field.",
  "Symptom: the tool shows Amount must be above ₹0, or leave it blank for any amount. Cause: amount is zero, negative or not a number. Fix: enter a positive fixed amount, or clear the field completely for an open payment.",
  "Symptom: the payload looks garbled, with %40 and %20 in it. Cause: the ID, name and note are URL-encoded, so @ and spaces travel safely. Fix: that is expected; scanning apps decode it, and the amount field is carried as typed.",
  "Symptom: the output says The QR library didn't load. Cause: the QRCode library was unavailable when Run was pressed. Fix: check your connection and reload the page, as the message suggests, then generate the code again."
 ],
 "cheat": [
  {
   "t": "The payload",
   "c": [
    "Field",
    "What it carries"
   ],
   "r": [
    [
     "pa",
     "Your UPI ID, URL-encoded"
    ],
    [
     "pn",
     "Payee name, URL-encoded"
    ],
    [
     "cu",
     "INR, always included"
    ],
    [
     "am",
     "Amount, only if you fixed one"
    ],
    [
     "tn",
     "Note, only if you gave one"
    ]
   ]
  },
  {
   "t": "Privacy as coded",
   "c": [
    "Behaviour",
    "Detail"
   ],
   "r": [
    [
     "Generation",
     "QR built in this tab"
    ],
    [
     "Upload",
     "None in this tool's code"
    ],
    [
     "Storage",
     "ID and name are not saved"
    ],
    [
     "Sharing",
     "Whoever sees the QR can pay that ID"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Does this need my bank account linked?",
   "No. The QR only encodes your UPI ID, name and optional amount and note; the payer's app and the banking system handle the payment itself. Nothing here connects to, checks or changes your bank account."
  ],
  [
   "Can I set a fixed amount?",
   "Yes. Enter an amount and it is carried in the payload as the am field, so the payer cannot change it in their app. Leave the field blank instead and each payer types their own amount when scanning."
  ],
  [
   "Is my UPI ID uploaded or stored?",
   "As coded, no. The payload is assembled and the QR drawn in this tab, the output states your UPI ID never leaves the tab, and nothing is saved for a later visit. Anyone you show the QR to can still pay that ID."
  ],
  [
   "Why does the payload contain percent signs?",
   "The ID, name and note are URL-encoded so characters like @, spaces and ampersands survive inside the payment link. Scanning apps decode them back, so asha.example%40okbank in the payload is read as the original UPI ID."
  ],
  [
   "What if I print a code with a wrong ID?",
   "Payments will go to whoever that ID belongs to, because the QR cannot verify ownership. Test-scan the printed code, confirm your name appears in the payer app, and reprint immediately if anything looks unfamiliar."
  ]
 ],
 "related": [
  "qr-code",
  "wifi-qr",
  "expense-splitter",
  "cash-counter"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["take-home-salary"]={
 "lead": "Estimate monthly take-home pay from annual gross salary, using the coded new-regime slabs with deduction, rebate, surcharge and cess shown.",
 "steps": [
  "Enter Annual gross salary (Rs.), before deductions.",
  "Press Run.",
  "Read Taxable income, the slab lines, any rebate or marginal relief, cess, Total income tax and Monthly take-home pay."
 ],
 "tips": [
  "Worked fictional example: gross salary of Rs. 18,00,000 less the coded Rs. 75,000 standard deduction gives taxable income of Rs. 17,25,000, slab tax of Rs. 1,45,000, cess of Rs. 5,800, total tax of Rs. 1,50,800 and monthly take-home of Rs. 1,37,433.",
  "Compare job offers on Monthly take-home pay at the same gross assumptions, not on CTC. CTC includes employer contributions and benefits, while this estimate starts from gross salary and deducts only income tax.",
  "Verify the coded slabs against current official rates before acting. The output labels them FY 2026-27 new-regime slabs and warns that rates change with the Budget, so a figure for another year needs fresh inputs elsewhere."
 ],
 "traps": [
  "Symptom: the tool shows Enter an annual gross salary above ₹0. Cause: annual gross salary is blank, zero or negative. Fix: enter it as a positive number; monthly pay must be multiplied by 12 first.",
  "Symptom: tax is zero on a salary above Rs. 12 lakh. Cause: the coded Rs. 75,000 standard deduction can pull taxable income to Rs. 12,00,000, where the coded rebate wipes out slab tax. Fix: check the Taxable income and rebate lines before assuming an error.",
  "Symptom: total tax exceeds the amount by which income passes Rs. 12 lakh. Cause: marginal relief caps slab tax at that excess, then coded 4% cess is added on top. Fix: read the relief and cess lines together; the cap does not include cess here.",
  "Symptom: payslip take-home is lower than this estimate. Cause: EPF, professional tax and labour welfare fund are explicitly not deducted. Fix: subtract your payslip deductions from Monthly take-home pay for a closer figure.",
  "Symptom: old-regime deductions make no difference. Cause: 80C, HRA and home-loan interest are not fields and the output says they are not applied. Fix: use an old-regime calculation elsewhere if you claim those deductions."
 ],
 "cheat": [
  {
   "t": "Coded new-regime slabs, verify current rates",
   "c": [
    "Taxable income",
    "Coded rate"
   ],
   "r": [
    [
     "Up to Rs. 4,00,000",
     "Nil"
    ],
    [
     "Rs. 4,00,001 - Rs. 8,00,000",
     "5%"
    ],
    [
     "Rs. 8,00,001 - Rs. 12,00,000",
     "10%"
    ],
    [
     "Rs. 12,00,001 - Rs. 16,00,000",
     "15%"
    ],
    [
     "Rs. 16,00,001 - Rs. 20,00,000",
     "20%"
    ],
    [
     "Rs. 20,00,001 - Rs. 24,00,000",
     "25%"
    ],
    [
     "Above Rs. 24,00,000",
     "30%"
    ]
   ]
  },
  {
   "t": "Coded adjustments, verify before acting",
   "c": [
    "Item",
    "As coded"
   ],
   "r": [
    [
     "Standard deduction",
     "Rs. 75,000"
    ],
    [
     "Rebate",
     "Up to Rs. 60,000 at taxable income up to Rs. 12 lakh"
    ],
    [
     "Marginal relief",
     "Slab tax capped at excess over Rs. 12 lakh"
    ],
    [
     "Cess",
     "4% of tax plus surcharge"
    ],
    [
     "Not deducted",
     "EPF, professional tax, labour welfare fund"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Which tax regime and year does it use?",
   "As coded, it applies new-regime slabs labelled FY 2026-27, with a Rs. 75,000 standard deduction and no old-regime deductions. Tax rules change, so verify the current official slabs for your year before relying on the estimate."
  ],
  [
   "What is the rebate line?",
   "When taxable income is up to Rs. 12 lakh, the code subtracts a rebate of up to Rs. 60,000 from slab tax. At gross salary of Rs. 12,75,000, taxable income is Rs. 12,00,000 and the coded tax falls to zero."
  ],
  [
   "Why is monthly take-home just annual divided by 12?",
   "The code computes annual take-home as gross salary minus total income tax, then divides by twelve and rounds. Real payslips vary with deductions, arrears and employer TDS timing, so treat the monthly line as a smoothed estimate."
  ],
  [
   "Are surcharge and cess included?",
   "Yes, as coded. Surcharge applies above coded taxable-income thresholds of Rs. 50 lakh, Rs. 1 crore and Rs. 2 crore, and 4% cess is added on tax plus surcharge. Verify current thresholds and rates officially."
  ],
  [
   "Is this tax advice for my return?",
   "No. It is an estimate from one salary figure and coded slabs, ignoring other income, deductions, exemptions and regime choice. Confirm your position against official guidance or a tax adviser before filing or accepting an offer."
  ]
 ],
 "related": [
  "salary-hike",
  "budget-503020",
  "emi",
  "lumpsum-calc"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["loan-compare"]={
 "lead": "Compare two loan offers side by side on total interest, with each EMI and total payable shown so tenure cannot hide the cost.",
 "steps": [
  "Enter Loan A amount, rate (% a year) and tenure (years).",
  "Enter the same three numbers for Loan B, ideally the same amount.",
  "Press Run and compare EMI, total interest and total payable, then read the Verdict line."
 ],
 "tips": [
  "Worked fictional example: borrowing Rs. 5,00,000 over 3 years at an invented 10% gives EMI Rs. 16,134 and total interest Rs. 80,809, while 9% gives EMI Rs. 15,900 and interest Rs. 72,395. The verdict states Loan B costs Rs. 8,414 less in interest.",
  "Hold the amount equal and change one variable at a time. Comparing rate against rate at the same tenure isolates price, while comparing tenure against tenure shows what a lower EMI really costs in interest.",
  "Add processing fees, insurance and foreclosure charges to each total payable yourself. The output warns these are excluded, and a lower rate with heavy fees can lose to a slightly higher rate without them."
 ],
 "traps": [
  "Symptom: the tool shows Enter a rate above 0% for both loans. Cause: either rate is zero, negative or blank, so interest-free loans cannot be compared here. Fix: enter both yearly rates as positive percentages.",
  "Symptom: the tool shows Enter a loan amount above ₹0 for both loans, or the tenure equivalent. Cause: one of the six fields is blank or not positive. Fix: fill amount, rate and tenure for both Loan A and Loan B.",
  "Symptom: EMI prints as infinity and interest as NaN. Cause: a tenure under about half a month rounds to zero months, breaking the EMI formula. Fix: enter tenure in whole years, or at least roughly 0.08 years for one month.",
  "Symptom: the verdict favours the loan with the higher EMI. Cause: verdicts compare total interest, and a shorter tenure raises EMI while cutting interest. Fix: decide whether monthly cash flow or total cost matters more, using both lines.",
  "Symptom: comparing different amounts gives a misleading verdict. Cause: a smaller loan naturally pays less interest even at a worse rate. Fix: enter the same amount for both offers, or compare interest per lakh borrowed instead."
 ],
 "cheat": [
  {
   "t": "Fictional example: Rs. 10 lakh, 5 years",
   "c": [
    "Offer",
    "EMI",
    "Total interest"
   ],
   "r": [
    [
     "A: 9% assumed",
     "Rs. 20,758",
     "Rs. 2,45,501"
    ],
    [
     "B: 8.5% assumed",
     "Rs. 20,517",
     "Rs. 2,30,992"
    ],
    [
     "A at 9%, 7 years",
     "Rs. 16,089",
     "Rs. 3,51,483"
    ]
   ]
  },
  {
   "t": "Formula and exclusions",
   "c": [
    "Item",
    "Detail"
   ],
   "r": [
    [
     "EMI",
     "P x r x (1+r)^n / ((1+r)^n - 1)"
    ],
    [
     "Monthly rate r",
     "Yearly rate / 1200"
    ],
    [
     "Months n",
     "Tenure years x 12, rounded"
    ],
    [
     "Not included",
     "Fees, insurance, foreclosure charges"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Why compare total interest instead of EMI?",
   "EMI mixes price with tenure, so stretching a loan lowers the monthly figure while raising total interest. Total interest isolates what borrowing costs, and the verdict line is based on it, while EMI still tells you monthly affordability."
  ],
  [
   "What is not included in the comparison?",
   "Processing fees, insurance bundling, foreclosure or prepayment charges, and any rate changes on floating loans. Add known fees to each total payable before deciding, and verify current lender terms, because the coded inputs are only amount, rate and tenure."
  ],
  [
   "Can I compare different loan amounts?",
   "The fields allow it, but the verdict then mostly rewards the smaller loan, since less principal means less interest. For a fair rate comparison, enter the same amount and tenure for both offers and change only the rate."
  ],
  [
   "Does a lower EMI ever win?",
   "It can win on cash flow while losing on cost, which is a legitimate trade-off if the higher EMI strains your budget. Read EMI for affordability and total interest for price, then choose knowingly rather than by headline."
  ],
  [
   "Is this advice on which loan to take?",
   "No. It is arithmetic on two sets of inputs you supply, with fees and lender terms excluded. Verify rates, charges and prepayment rules in the actual offer documents before signing, and consider advice for large commitments."
  ]
 ],
 "related": [
  "emi",
  "loan-payoff",
  "mortgage-calc",
  "home-loan-eligibility"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["expense-tracker"]={
 "lead": "Log everyday spending and watch totals build by category and month, stored in this browser only as coded.",
 "steps": [
  "Enter What did you spend on?, Amount (Rs.), Category and Date, or leave Date blank for today.",
  "Press Add expense: the entry joins the list, newest first, and the totals update.",
  "Delete a single entry with the x beside it, or press Clear all and confirm to wipe the log."
 ],
 "tips": [
  "Worked fictional example: adding Groceries example at Rs. 1,200 in Food and Bus pass example at Rs. 800 in Transport, both dated today, prints Total logged Rs. 2,000 across 2 expenses, This month Rs. 2,000 and Biggest category Food (Rs. 1,200).",
  "Log spending the same day, with a description you will recognise later. The summary only knows description, amount, category and date, so vague entries make the biggest-category line hard to act on at month end.",
  "Pick categories consistently from the coded list: Food, Transport, Shopping, Bills, Entertainment, Health or Other. Splitting similar spending across categories hides the true biggest category and weakens the one insight the summary offers."
 ],
 "traps": [
  "Symptom: the summary area shows Enter a short description and an amount above ₹0. Cause: description is blank, or amount is blank, zero or negative, and nothing was added. Fix: fill both fields and press Add expense again.",
  "Symptom: entries vanish after clearing browser data or switching devices. Cause: as coded, the log lives in this browser's localStorage under one key, with no account or sync. Fix: keep your own copy of anything important; there is no export button.",
  "Symptom: an old entry counts in Total but not This month. Cause: This month only sums entries whose date falls in the current calendar month. Fix: that split is intended; check the Date field if an entry landed in the wrong month.",
  "Symptom: a paise amount displays rounded in totals. Cause: amounts are stored rounded to paise, but every displayed total is rounded to whole rupees. Fix: expect small display differences and keep exact records elsewhere if paise matter.",
  "Symptom: Clear all appears to do nothing. Cause: it asks Delete all logged expenses? This cannot be undone, and cancelling keeps every entry. Fix: confirm only when you mean to wipe the whole log; use the x buttons for single entries."
 ],
 "cheat": [
  {
   "t": "What it keeps, as coded",
   "c": [
    "Field",
    "Detail"
   ],
   "r": [
    [
     "Description",
     "Free text you type"
    ],
    [
     "Amount",
     "Rupees, stored to paise, shown rounded"
    ],
    [
     "Category",
     "Food, Transport, Shopping, Bills, Entertainment, Health, Other"
    ],
    [
     "Date",
     "Your date, or today if left blank"
    ],
    [
     "Order",
     "Newest entry first"
    ]
   ]
  },
  {
   "t": "Storage behaviour, as coded",
   "c": [
    "Behaviour",
    "Detail"
   ],
   "r": [
    [
     "Where",
     "localStorage in this browser"
    ],
    [
     "Account or upload",
     "None"
    ],
    [
     "Sync or export",
     "None coded"
    ],
    [
     "Clearing browser data",
     "Clears the log"
    ],
    [
     "Clear all",
     "Asks for confirmation first"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Where are my expenses stored?",
   "As coded, entries are saved in this browser's localStorage on your device, under a single tracker key. No account is created and nothing is uploaded, which also means the log does not follow you to another browser or device."
  ],
  [
   "Can I export or recover my entries?",
   "No export or recovery is coded. Clearing browser data, or confirming Clear all, removes the log permanently from this browser, so copy important entries into your own records if you need them beyond casual tracking."
  ],
  [
   "What does This month include?",
   "It sums entries whose stored date falls in the current calendar month, while Total logged includes every entry regardless of date. Backdating an expense therefore raises the total without changing this month's figure."
  ],
  [
   "Why did my amount display differently?",
   "Amounts are stored rounded to the nearest paise, but the list and summary display whole rupees. An entry of Rs. 10.56 therefore shows inside totals rounded to the nearest rupee, which can shift a displayed total by a rupee."
  ],
  [
   "Does it read my bank account or statements?",
   "No. It only records what you type into description, amount, category and date fields, and summarises those entries. It cannot import statements, detect payments or verify that a logged expense actually happened."
  ]
 ],
 "related": [
  "budget-503020",
  "expense-splitter",
  "cc-payoff",
  "savings-goal"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};
