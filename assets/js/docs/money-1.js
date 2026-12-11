"use strict";
/* Curated tool docs: Money batch 1. Same shape as docs/business-design.js.
   Calculator outputs are estimates. Rates, slabs and tax rules change: confirm them with an
   official source or an adviser before relying on a figure. */
var TOOL_DOCS=window.TOOL_DOCS||{};

TOOL_DOCS["income-tax"]={
 "lead": "Compare income tax under the old and new regimes using the slabs coded for FY 2026-27, with rebate, marginal relief and 4% cess. Verify current tax law before filing or choosing.",
 "steps": [
  "Enter Gross annual salary (Rs) for the full year, not a monthly figure.",
  "Enter Deductions under old regime (Rs): only deductions you can actually claim there.",
  "Pick Age group: Below 60 years, 60 to 80 years, or Above 80 years.",
  "Press Run and compare TOTAL TAX and the VERDICT line for both regimes."
 ],
 "tips": [
  "Worked fictional example: salary Rs 15,00,000, old-regime deductions Rs 1,50,000, Below 60 years. New regime taxable income is Rs 14,25,000 and TOTAL TAX Rs 97,500; old regime taxable income is Rs 13,00,000 and TOTAL TAX Rs 2,10,600, so the verdict says New regime saves Rs 1,13,100.",
  "Test the rebate edge with your own numbers before deciding. In a fictional run, salary Rs 12,75,000 with no deductions gives new-regime TOTAL TAX Rs 0, while Rs 13,00,000 gives Rs 26,000 because marginal relief caps slab tax and then 4% cess is added on top.",
  "Enter deductions you can document, not amounts you merely hope to claim. A deduction typed here lowers only the old-regime side, so an inflated entry can flip the verdict without changing the tax you would really owe."
 ],
 "traps": [
  "Symptom: the tool shows Enter your gross annual salary. Cause: the salary field is blank, zero or negative. Fix: type the full-year gross salary as a positive number, adding monthly pay across twelve months first if needed.",
  "Symptom: the tool shows Deductions cannot be negative. Cause: a minus sign was typed in the deductions field. Fix: enter deductions as a positive amount, or leave the field blank, which the code reads as zero deductions.",
  "Symptom: the verdict reads Old regime saves Rs 0 a year. Cause: both totals are equal and the code names the old regime on a tie. Fix: treat that as no difference on these inputs and decide on other grounds, such as deductions you may gain later.",
  "Symptom: tax looks too low on a salary above Rs 50 lakh. Cause: surcharge is not coded; a fictional Rs 60,00,000 salary still prints new-regime TOTAL TAX Rs 14,11,800 with no surcharge line. Fix: add any surcharge that current law requires, or ask an adviser before relying on the figure.",
  "Symptom: the result ignores shares, property or other special-rate income. Cause: only salary, one deductions total and age group are fields, and the coded rebate is aimed at slab-rate income for resident individuals. Fix: keep capital gains out of the salary box and compute that tax separately under current rules."
 ],
 "cheat": [
  {
   "t": "Coded slabs, FY 2026-27 (verify current law)",
   "c": [
    "Taxable income",
    "New regime",
    "Old regime"
   ],
   "r": [
    [
     "Up to Rs 2.5 lakh",
     "Nil",
     "Nil (Rs 3 lakh at 60 to 80, Rs 5 lakh above 80)"
    ],
    [
     "Rs 2.5 to 4 lakh",
     "Nil",
     "5% above the nil band"
    ],
    [
     "Rs 4 to 8 lakh",
     "5%",
     "5% to Rs 5 lakh, then 20%"
    ],
    [
     "Rs 8 to 12 lakh",
     "10%",
     "20% to Rs 10 lakh, then 30%"
    ],
    [
     "Rs 12 to 16 lakh",
     "15%",
     "30%"
    ],
    [
     "Rs 16 to 20 lakh",
     "20%",
     "30%"
    ],
    [
     "Rs 20 to 24 lakh",
     "25%",
     "30%"
    ],
    [
     "Above Rs 24 lakh",
     "30%",
     "30%"
    ]
   ]
  },
  {
   "t": "Coded rebates and deductions",
   "c": [
    "Item",
    "New regime",
    "Old regime"
   ],
   "r": [
    [
     "Standard deduction",
     "Rs 75,000",
     "Rs 50,000"
    ],
    [
     "Rebate",
     "Up to Rs 60,000 at taxable income Rs 12 lakh or less, marginal relief just above",
     "Up to Rs 12,500 at taxable income Rs 5 lakh or less"
    ],
    [
     "Cess",
     "4% after rebate",
     "4% after rebate"
    ],
    [
     "Age group effect",
     "None in this tool",
     "Widens the nil band only"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Which regime should I pick?",
   "Pick the side with the lower TOTAL TAX on figures you can support with documents, then recheck against current law before filing. The coded FY 2026-27 slabs may not match the year or rules that apply to you, so this estimate is not tax advice."
  ],
  [
   "Does the rebate cover capital gains?",
   "No, not in this calculator. It has no field for capital gains or other special-rate income, and its notes limit the rebates to resident individuals. Work out tax on such income separately under the rules in force when you file."
  ],
  [
   "What if I leave deductions blank?",
   "The code reads a blank deductions field as zero, so the old regime then gets only its coded Rs 50,000 standard deduction. That is a fair run if you truly claim nothing else, but it understates the old regime if you have real deductions."
  ],
  [
   "Why is there no surcharge line?",
   "Surcharge above Rs 50 lakh of income is simply not coded, as the output notes state. High earners therefore see a total that can be materially understated, and they should add the surcharge required by current law or take professional advice."
  ],
  [
   "Does age change the new-regime result?",
   "Not in this tool. The Age group menu only widens the old-regime nil band, to Rs 3 lakh for 60 to 80 years and Rs 5 lakh above 80 in the coded slabs. Verify those bands against current law before acting."
  ]
 ],
 "related": [
  "hra-calc",
  "gratuity-calc",
  "leave-encashment",
  "ppf-calc"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["rd-calc"]={
 "lead": "Work out what a Post Office Recurring Deposit matures to: monthly deposits compounding quarterly at the rate you enter. Its prefilled rate carries a Q1 FY2026-27 stamp, so confirm the current notified rate before opening an account.",
 "steps": [
  "Enter Monthly deposit (Rs), the amount paid in every month.",
  "Enter Years for the term you want to model.",
  "Check Rate (% p.a.): it is prefilled at 6.7 with a Q1 FY2026-27 stamp, so replace it with the verified current rate if that differs.",
  "Press Run and read Total invested, Interest earned and MATURITY VALUE."
 ],
 "tips": [
  "Worked fictional example: Rs 5,000 a month for 5 years at the rate prefilled in the tool, 6.7% (Q1 FY2026-27 stamp), gives Total invested Rs 3,00,000, Interest earned Rs 56,829 and MATURITY VALUE Rs 3,56,829. Verify the current rate before treating that maturity as a promise.",
  "Remember that later deposits earn for less time than early ones. The final monthly payment is in the account only briefly, which is why interest on a recurring deposit is far below the headline rate multiplied by everything you paid in.",
  "Compare like with like before choosing: run the same monthly amount and term here, then price a fixed deposit for the lump sum you would otherwise lock away. The two suit different cash flow, so compare maturity and flexibility together."
 ],
 "traps": [
  "Symptom: the tool shows Enter a monthly deposit above zero. Cause: Monthly deposit is blank, zero or negative. Fix: enter the amount you will actually pay each month as a positive number.",
  "Symptom: the tool shows Enter a term between 1 and 10 years (post office RD is 5 years). Cause: Years is above 10 or not positive. Fix: enter a term up to 10, and remember the coded note says the post office term itself is 5 years, extendable.",
  "Symptom: a term of 0.5 years is accepted and prints MATURITY VALUE Rs 30,588 on fictional Rs 5,000 deposits. Cause: the code only rejects terms above 10 or not positive, despite its own error wording. Fix: use whole years that match a real account, normally 5, for a meaningful figure.",
  "Symptom: after you change the rate, the footnote still calls your entered rate the rate notified for 1 Apr to 30 Jun 2026. Cause: that sentence is fixed text with your rate inserted. Fix: trust only a rate you verified from the current official notification, not the footnote wording.",
  "Symptom: the maturity looks like tax-free money. Cause: no tax, penalty for missed deposits or premature closure charge is coded. Fix: allow for tax on the interest under current rules and check account conditions before opening or closing early."
 ],
 "cheat": [
  {
   "t": "Reading the result",
   "c": [
    "Line",
    "Meaning"
   ],
   "r": [
    [
     "Total invested",
     "Monthly deposit x 12 x years"
    ],
    [
     "Interest earned",
     "Maturity less what you put in"
    ],
    [
     "MATURITY VALUE",
     "Estimated amount at the end of the term"
    ],
    [
     "Compounding",
     "Quarterly, in the coded formula"
    ]
   ]
  },
  {
   "t": "Field behaviour",
   "c": [
    "Field",
    "Coded behaviour"
   ],
   "r": [
    [
     "Monthly deposit",
     "Any positive amount; no scheme minimum enforced"
    ],
    [
     "Years",
     "Above 10 rejected; fractions accepted"
    ],
    [
     "Rate (% p.a.)",
     "Prefilled 6.7, Q1 FY2026-27 stamp; verify current rate"
    ],
    [
     "Tax and penalties",
     "Not modelled"
    ]
   ]
  }
 ],
 "faq": [
  [
   "What term should I enter?",
   "Enter 5 for the standard account the tool describes, since its note calls the post office RD term 5 years and extendable. Longer entries up to 10 model an extension at the same rate, which may not match the rate offered when you extend."
  ],
  [
   "Is there a minimum monthly deposit?",
   "The calculator enforces none: any positive amount runs. Scheme minimums and multiples are set by the post office and can change, so confirm the current minimum, deposit rules and extension terms with the official source before opening an account."
  ],
  [
   "Is the prefilled 6.7% rate current?",
   "Do not assume so. It is the rate prefilled in the tool with a Q1 FY2026-27 stamp, and later quarters are unverified here. Check the latest Finance Ministry notification or post office rate chart, then type the verified rate over it."
  ],
  [
   "Why is interest less than rate times deposits?",
   "Because deposits arrive month by month rather than all on day one. Early payments compound for years while the last payment earns almost nothing, so the average balance is roughly half of the final total you paid in."
  ],
  [
   "Is this figure financial advice?",
   "No, it is an arithmetic estimate at a rate you supply or accept from the prefilled stamp. It ignores tax, missed-deposit penalties and rate changes for new accounts, so verify current terms before committing money you may need sooner."
  ]
 ],
 "related": [
  "fd-calc",
  "ppf-calc",
  "compound-interest",
  "savings-goal"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["scss-calc"]={
 "lead": "Work out the quarterly interest payout and total return on a Senior Citizen Savings Scheme deposit at the rate you enter. The prefilled rate is stamped Q1 FY2026-27; check the latest official notification before placing a senior-citizen deposit.",
 "steps": [
  "Enter Deposit (Rs), up to the coded cap of Rs 30,00,000.",
  "Check Rate (% p.a.): it is prefilled at 8.2 with a Q1 FY2026-27 stamp, so replace it with the verified current rate if that differs.",
  "Press Run and read Interest per quarter, Interest per year and Total interest (5 years)."
 ],
 "tips": [
  "Worked fictional example: a deposit of Rs 15,00,000 at the rate prefilled in the tool, 8.2% (Q1 FY2026-27 stamp), gives Interest per quarter Rs 30,750, Interest per year Rs 1,23,000 and Total interest (5 years) Rs 6,15,000. Verify the current rate before planning spending around it.",
  "Budget on the quarterly payout, not the five-year total. Interest arrives in instalments through the term, so the spendable rhythm is the quarterly line, and tax on that interest still has to come out of it under current rules.",
  "The coded term is fixed at 5 years with no extension field. If you might extend, rerun the deposit at a cautious assumed rate for the extra years rather than assuming today's prefilled rate survives into an extension."
 ],
 "traps": [
  "Symptom: the tool shows SCSS caps deposits at Rs 30 lakh per person - enter Rs 30,00,000 or less. Cause: the deposit exceeds the coded cap. Fix: enter Rs 30,00,000 or less, and confirm the current scheme cap before depositing.",
  "Symptom: an SCSS run shows Enter a deposit amount above zero. Cause: the SCSS Deposit field is blank, zero or negative. Fix: type the lump sum you plan to place, in rupees rather than lakhs.",
  "Symptom: SCSS stops with Enter an interest rate above zero. Cause: its rate field was cleared or set to zero. Fix: re-enter a verified current rate; the prefilled 8.2 is only the Q1 FY2026-27 stamped default, not a live quote.",
  "Symptom: Amount back at maturity reads Rs 21,15,000 on a fictional Rs 15,00,000 deposit, suggesting a huge final payment. Cause: the code adds all five years of interest to the deposit, although that interest is paid quarterly along the way. Fix: read it as total cash over the term; only the deposit itself returns at maturity.",
  "Symptom: you type a different rate and the footnote still calls it the rate notified for 1 Apr to 30 Jun 2026. Cause: the sentence is fixed text with your number inserted. Fix: rely on the current official notification for the rate, and ignore that footnote phrasing."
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
     "Interest per quarter",
     "Deposit x rate / 4"
    ],
    [
     "Interest per year",
     "Deposit x rate"
    ],
    [
     "Total interest (5 years)",
     "Deposit x rate x 5"
    ],
    [
     "Amount back at maturity line",
     "Deposit + total interest, meaning total cash over the term"
    ]
   ]
  },
  {
   "t": "Field behaviour",
   "c": [
    "Field",
    "Coded behaviour"
   ],
   "r": [
    [
     "Deposit",
     "Positive, capped at Rs 30,00,000"
    ],
    [
     "Rate (% p.a.)",
     "Prefilled 8.2, Q1 FY2026-27 stamp; verify current rate"
    ],
    [
     "Term",
     "Fixed 5 years; extension not modelled"
    ],
    [
     "Tax",
     "Not deducted from the payout"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Who can open an SCSS account?",
   "The tool note describes it for investors aged 60 and above, and 55 and above on retirement in some cases. Eligibility, joint holding and deposit limits are scheme rules that can change, so confirm them with the post office or bank before applying."
  ],
  [
   "Can the deposit run beyond five years?",
   "The coded note says the 5-year tenure is extendable by 3 more years, but this calculator models only the first five. An extension would earn whatever rate applies then, so rerun with a verified or cautious rate instead of extending the total."
  ],
  [
   "Is the prefilled 8.2% rate current?",
   "Treat it only as the rate prefilled in the tool with a Q1 FY2026-27 stamp. Later quarters are unverified here, so check the latest official small-savings notification and overwrite the field with the verified current rate before depositing."
  ],
  [
   "Does the payout arrive as one lump sum?",
   "No. Interest is paid out every quarter during the term, and the deposit comes back at maturity. The final line adds both together, so use Interest per quarter for budgeting and keep the deposit separate in your plans."
  ],
  [
   "Is the interest taxed?",
   "The calculator deducts no tax, so its payout is a gross figure. Interest from such deposits is generally taxable under current rules, and any deduction for the deposit itself depends on your regime and limits; verify both before acting."
  ]
 ],
 "related": [
  "mis-calc",
  "fd-calc",
  "retirement-plan",
  "ppf-calc"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["mis-calc"]={
 "lead": "Work out the monthly payout on a Post Office Monthly Income Scheme deposit at the rate you enter. Prefilled with a Q1 FY2026-27 stamped rate, it needs the verified current rate typed in before you rely on the payout.",
 "steps": [
  "Enter Deposit (Rs), keeping single and joint account limits in mind.",
  "Check Rate (% p.a.): it is prefilled at 7.4 with a Q1 FY2026-27 stamp, so replace it with the verified current rate if that differs.",
  "Press Run and read Monthly payout, Payout per year and Total payout (5 years)."
 ],
 "tips": [
  "Worked fictional example: a deposit of Rs 9,00,000 at the rate prefilled in the tool, 7.4% (Q1 FY2026-27 stamp), gives Monthly payout Rs 5,550, Payout per year Rs 66,600 and Total payout (5 years) Rs 3,33,000. Verify the current rate before counting on that income.",
  "Treat the monthly line as a top-up, not a salary replacement, and set it against the bills it must cover. Because the payout is not reinvested by the scheme, idle cash in a savings account quietly drags the real return down.",
  "Only park money you can leave untouched for the coded 5-year term. Premature closure conditions and penalties are not modelled here, so keep an emergency fund outside this deposit rather than planning to break it."
 ],
 "traps": [
  "Symptom: the tool shows MIS caps deposits at Rs 15 lakh for a joint account (Rs 9 lakh for a single account) - enter Rs 15,00,000 or less. Cause: the deposit exceeds the coded joint cap. Fix: reduce the amount and confirm current account limits officially.",
  "Symptom: a fictional Rs 12,00,000 deposit runs happily and prints Monthly payout Rs 7,400. Cause: only the Rs 15 lakh joint cap is enforced, never the Rs 9 lakh single-account limit in the note. Fix: if the account is single, keep the deposit within the verified current single limit yourself.",
  "Symptom: an MIS run shows Enter a deposit amount above zero. Cause: the MIS Deposit field is blank, zero or negative. Fix: enter the lump sum in rupees, not in lakhs, as a positive number.",
  "Symptom: MIS stops with Enter an interest rate above zero. Cause: the MIS rate field is blank or zero. Fix: enter a verified current rate; the prefilled 7.4 carries a Q1 FY2026-27 stamp and may no longer be the notified rate.",
  "Symptom: Amount back at maturity reads Rs 12,33,000 on a fictional Rs 9,00,000 deposit. Cause: the code adds all monthly payouts to the deposit, although they were already paid to you month by month. Fix: read that line as total cash over five years, with only the deposit returning at the end."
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
     "Monthly payout",
     "Deposit x rate / 12"
    ],
    [
     "Payout per year",
     "Deposit x rate"
    ],
    [
     "Total payout (5 years)",
     "Deposit x rate x 5"
    ],
    [
     "Amount back at maturity line",
     "Deposit + total payout, meaning total cash over the term"
    ]
   ]
  },
  {
   "t": "Field behaviour",
   "c": [
    "Field",
    "Coded behaviour"
   ],
   "r": [
    [
     "Deposit",
     "Positive, capped at Rs 15,00,000; single limit not enforced"
    ],
    [
     "Rate (% p.a.)",
     "Prefilled 7.4, Q1 FY2026-27 stamp; verify current rate"
    ],
    [
     "Term",
     "Fixed 5 years; early closure not modelled"
    ],
    [
     "Tax",
     "Not deducted from the payout"
    ]
   ]
  }
 ],
 "faq": [
  [
   "What deposit limit applies?",
   "The coded error message states Rs 15 lakh for a joint account and Rs 9 lakh for a single account, but only the joint figure is enforced. Limits can be revised, so confirm the current single and joint caps with the post office."
  ],
  [
   "Is the monthly payout fixed for the term?",
   "In this model, yes: one rate is applied for all five years, matching the idea that your deposit earns the rate in force when you invest. Confirm that treatment and the current rate in the official notification before depositing."
  ],
  [
   "Is the prefilled 7.4% rate current?",
   "It is only the rate prefilled in the tool with a Q1 FY2026-27 stamp, and later quarters are unverified here. Check the latest Finance Ministry small-savings notification, then overwrite the field with the verified current rate."
  ],
  [
   "Can I close the account early?",
   "This calculator assumes the full five years and models no early exit, penalty or interest adjustment. Scheme rules on premature closure change from time to time, so ask the post office for current conditions before relying on an early exit."
  ],
  [
   "Is the payout taxed or reinvested?",
   "The tool note says the interest is taxable income and is not reinvested, and no tax is deducted in the result. Plan on the after-tax monthly amount under current rules, and sweep payouts somewhere useful if you do not spend them."
  ]
 ],
 "related": [
  "scss-calc",
  "fd-calc",
  "retirement-plan",
  "nsc-calc"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["nsc-calc"]={
 "lead": "Work out what a National Savings Certificate matures to after its fixed 5-year term at the rate you enter. The starting rate in the field carries a Q1 FY2026-27 stamp; verify the current certificate rate before buying.",
 "steps": [
  "Enter Investment (Rs), the lump sum you plan to place.",
  "Check Rate (% p.a.): it is prefilled at 7.7 with a Q1 FY2026-27 stamp, so replace it with the verified current rate if that differs.",
  "Press Run and read Interest earned and MATURITY VALUE."
 ],
 "tips": [
  "Worked fictional example: Rs 1,00,000 at the rate prefilled in the tool, 7.7% (Q1 FY2026-27 stamp), gives Interest earned Rs 44,903 and MATURITY VALUE Rs 1,44,903 after five years. Verify the current rate before treating that maturity as the amount you will receive.",
  "Use the small cross-check to sanity-test your entry: at the prefilled rate, Rs 10,000 grows to about Rs 14,490, and the executed run prints MATURITY VALUE Rs 14,490. A wildly different ratio usually means an extra zero crept into the investment.",
  "Compare after tax, not on headline rate alone. Interest here is taxable and only arrives at maturity, so set the result beside a bank deposit of the same term once your slab and any deduction you can actually claim are counted."
 ],
 "traps": [
  "Symptom: an NSC run shows Enter an investment amount above zero. Cause: the NSC Investment field is blank, zero or negative. Fix: type the lump sum in rupees as a positive number.",
  "Symptom: NSC stops with Enter an interest rate above zero. Cause: the certificate rate field was cleared or set to zero. Fix: enter a verified current rate instead of relying on the prefilled 7.7, which carries a Q1 FY2026-27 stamp.",
  "Symptom: at a fictional 10% rate the maturity is Rs 1,61,051, yet the cross-check still says Rs 10,000 grows to about Rs 14,490 at this rate. Cause: that cross-check sentence is fixed text tied to the prefilled rate. Fix: ignore it whenever you change the rate and trust the maturity line.",
  "Symptom: the footnote calls your typed rate the rate notified for 1 Apr to 30 Jun 2026. Cause: fixed wording with your number inserted, whatever you enter. Fix: take the rate only from the current official notification, then type that verified figure in.",
  "Symptom: no tax appears anywhere in the result. Cause: tax on the yearly deemed-reinvested interest, and any deduction for the investment, are outside the coded maths. Fix: allow for tax each year under current rules even though cash arrives only at maturity."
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
     "MATURITY VALUE",
     "Principal x (1 + rate)^5"
    ],
    [
     "Interest earned",
     "Maturity less principal"
    ],
    [
     "Term",
     "Fixed 5 years, compounded annually"
    ],
    [
     "Rs 10,000 at prefilled 7.7%",
     "Rs 14,490, Q1 FY2026-27 stamp; verify current rate"
    ]
   ]
  },
  {
   "t": "Field behaviour",
   "c": [
    "Field",
    "Coded behaviour"
   ],
   "r": [
    [
     "Investment",
     "Any positive amount; no maximum or minimum enforced"
    ],
    [
     "Rate (% p.a.)",
     "Prefilled 7.7, Q1 FY2026-27 stamp; verify current rate"
    ],
    [
     "Early exit",
     "Not modelled"
    ],
    [
     "Tax and deduction",
     "Not modelled"
    ]
   ]
  }
 ],
 "faq": [
  [
   "What is the minimum investment?",
   "The calculator enforces none and runs on any positive amount, so it cannot tell you the scheme minimum. Certificate denominations and minimums are set officially and can change; confirm the current terms with the post office before investing."
  ],
  [
   "Is the prefilled 7.7% rate current?",
   "Treat it as the rate prefilled in the tool with a Q1 FY2026-27 stamp, nothing more. Later quarters are unverified here, so check the latest small-savings notification and overwrite the field with the verified current rate."
  ],
  [
   "How is the interest taxed?",
   "The tool note says interest is deemed reinvested each year, except the last, and that the interest itself is taxable. No tax is deducted in the result, so plan for yearly tax under current rules despite receiving cash only at maturity."
  ],
  [
   "Can I exit before five years?",
   "This model has no early-exit field and assumes the full term. Premature encashment conditions are restrictive scheme rules that can change, so confirm current conditions with the post office before locking money away."
  ],
  [
   "Is NSC better than a five-year bank deposit?",
   "Only an after-tax comparison can say, and it depends on your slab, any deduction you can claim and the deposit rate actually offered. Run both at verified current rates, then judge liquidity and tax timing alongside the maturity figures."
  ]
 ],
 "related": [
  "ppf-calc",
  "kvp-calc",
  "fd-calc",
  "compound-interest"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["kvp-calc"]={
 "lead": "Work out how a Kisan Vikas Patra lump sum grows, and how long it takes to double at the rate you enter. Its rate field starts from a Q1 FY2026-27 stamp, so confirm the current rate and maturity period before investing.",
 "steps": [
  "Enter Investment (Rs) for the KVP lump sum you are considering.",
  "Enter Months held, between 1 and 240, for the period you want to model.",
  "Check Rate (% p.a.): it is prefilled at 7.5 with a Q1 FY2026-27 stamp, so replace it with the verified current rate if that differs.",
  "Press Run and read Interest earned, VALUE and the doubling time line."
 ],
 "tips": [
  "Worked fictional example: Rs 1,00,000 held 115 months at the rate prefilled in the tool, 7.5% (Q1 FY2026-27 stamp), gives Interest earned Rs 99,985 and VALUE Rs 1,99,985, with doubling time 115.0 months. Verify the current rate and notified maturity before investing.",
  "Shorter holds grow less than intuition suggests because compounding needs time. The same fictional Rs 1,00,000 at the prefilled rate is worth Rs 1,43,563 after 60 months, well short of doubling, so check VALUE at your real horizon.",
  "Judge KVP after tax against alternatives such as NSC or a bank deposit. The tool note flags fully taxable interest with no 80C benefit in its coded description, so a similar headline rate can leave quite different money in hand."
 ],
 "traps": [
  "Symptom: a KVP run shows Enter an investment amount above zero. Cause: the KVP Investment field is blank, zero or negative. Fix: enter the lump sum in rupees as a positive number.",
  "Symptom: the tool shows Enter the months held, between 1 and 240. Cause: Months held is zero, blank or above 240. Fix: enter a period within that range, using 115 only if that matches the currently notified maturity you verified.",
  "Symptom: KVP stops with Enter an interest rate above zero. Cause: the KVP rate field is blank or zero. Fix: type a verified current rate; the prefilled 7.5 carries a Q1 FY2026-27 stamp and may be stale.",
  "Symptom: you change the rate, yet the output still says the notified maturity is 115 months and the footnote ties your rate to 1 Apr to 30 Jun 2026. Cause: both phrases are fixed text. Fix: confirm the current rate and maturity period from the official notification instead.",
  "Symptom: VALUE at an in-between month looks like a guaranteed encashment amount. Cause: the code compounds smoothly by formula, with no encashment table, penalty or tax. Fix: treat mid-term values as estimates and check current premature encashment terms before exiting."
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
     "VALUE",
     "Principal x (1 + rate)^(months / 12)"
    ],
    [
     "Interest earned",
     "Value less principal"
    ],
    [
     "Doubling time",
     "ln(2) / ln(1 + rate), in years"
    ],
    [
     "At prefilled 7.5%",
     "Doubling time 115.0 months, Q1 FY2026-27 stamp; verify current rate"
    ]
   ]
  },
  {
   "t": "Field behaviour",
   "c": [
    "Field",
    "Coded behaviour"
   ],
   "r": [
    [
     "Investment",
     "Any positive amount; no maximum enforced"
    ],
    [
     "Months held",
     "1 to 240; fractions accepted"
    ],
    [
     "Rate (% p.a.)",
     "Prefilled 7.5, Q1 FY2026-27 stamp; verify current rate"
    ],
    [
     "Tax and encashment table",
     "Not modelled"
    ]
   ]
  }
 ],
 "faq": [
  [
   "When does the money double?",
   "At the prefilled 7.5% rate the coded formula gives a doubling time of 115.0 months, and a fictional Rs 1,00,000 reaches Rs 1,99,985 then. That rate carries a Q1 FY2026-27 stamp, so verify the current rate and notified maturity first."
  ],
  [
   "Is the prefilled 7.5% rate current?",
   "Do not assume so. The 7.5 in the field is a Q1 FY2026-27 stamped default, and later quarters are unverified here. Check the latest Finance Ministry notification and overwrite the field with the verified current rate."
  ],
  [
   "Can I exit early?",
   "The calculator will value any holding period from 1 to 240 months by formula, but that is not an encashment quote. Earliest exit, value tables and penalties are scheme rules; confirm the current conditions with the post office before relying on them."
  ],
  [
   "What are the investment limits?",
   "No minimum or maximum is enforced here: any positive amount runs. Certificate denominations and limits are set officially and can change, so confirm current terms before planning a large lump sum around this estimate."
  ],
  [
   "How is KVP interest taxed?",
   "No tax is deducted in the result, and the tool note describes the interest as fully taxable with no 80C benefit. Allow for tax under current rules when comparing it with alternatives, rather than comparing headline rates alone."
  ]
 ],
 "related": [
  "nsc-calc",
  "fd-calc",
  "compound-interest",
  "rule72"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["ssy-calc"]={
 "lead": "Work out what a Sukanya Samriddhi account matures to: yearly deposits for 15 years, interest running to year 21, at the rate you enter. The prefilled rate carries a Q1 FY2026-27 stamp; verify the current rate before starting or topping up an account.",
 "steps": [
  "Enter Yearly deposit (Rs), up to the coded cap of Rs 1,50,000.",
  "Check Rate (% p.a.): 8.2 is prefilled with a Q1 FY2026-27 stamp, so overwrite it with the verified current rate if that has moved.",
  "Press Run and read Total deposited (15 years), Value after 15 years and MATURITY VALUE (21 years)."
 ],
 "tips": [
  "Worked fictional example: Rs 1,50,000 a year at the rate prefilled in the tool, 8.2% (Q1 FY2026-27 stamp), gives Total deposited Rs 22,50,000, Value after 15 years Rs 44,75,989 and MATURITY VALUE (21 years) Rs 71,82,119. Verify the current rate; the projection holds it fixed for 21 years.",
  "Deposit timing matters in this model: each yearly amount is assumed paid at the start of its year, earning a full year of interest. Paying late in the year would leave the real balance below the printed path, so deposit early when you can.",
  "Scale the example down before committing: a fictional Rs 1,00,000 a year at the same prefilled rate matures at Rs 47,88,079. The result moves in proportion to the deposit, which makes it easy to pick a yearly amount your budget can sustain."
 ],
 "traps": [
  "Symptom: the tool shows SSY caps deposits at Rs 1,50,000 per financial year - enter Rs 1,50,000 or less. Cause: the yearly deposit exceeds the coded cap. Fix: enter Rs 1,50,000 or less and confirm the current yearly cap officially.",
  "Symptom: the tool shows Enter a yearly deposit above zero. Cause: Yearly deposit is blank, zero or negative. Fix: enter the amount you will pay each year, not a monthly figure multiplied wrongly.",
  "Symptom: SSY stops with Enter an interest rate above zero. Cause: the SSY rate field is blank or zero. Fix: enter a verified current rate; the prefilled 8.2 carries a Q1 FY2026-27 stamp and later quarters are unverified here.",
  "Symptom: the maturity assumes a perfect record you may not keep. Cause: the code deposits the same amount at the start of all 15 years, with no missed year, revival fee or partial withdrawal. Fix: model a lower yearly deposit if some years might be skipped, and check current account rules.",
  "Symptom: one rate is applied across 21 years as if guaranteed. Cause: the formula holds your entered rate constant, while scheme rates are reviewed and the footnote wording stays fixed even if you change the rate. Fix: treat the maturity as a projection and rerun at a cautious rate."
 ],
 "cheat": [
  {
   "t": "The shape",
   "c": [
    "Phase",
    "What the code assumes"
   ],
   "r": [
    [
     "Years 1 to 15",
     "Deposit at the start of each year; interest compounds annually"
    ],
    [
     "Years 16 to 21",
     "No new deposits; balance keeps compounding"
    ],
    [
     "Year 21",
     "MATURITY VALUE printed"
    ],
    [
     "Rate",
     "Prefilled 8.2, Q1 FY2026-27 stamp; verify current rate"
    ]
   ]
  },
  {
   "t": "Field behaviour",
   "c": [
    "Field",
    "Coded behaviour"
   ],
   "r": [
    [
     "Yearly deposit",
     "Positive, capped at Rs 1,50,000"
    ],
    [
     "Missed years",
     "Not modelled"
    ],
    [
     "Partial withdrawal",
     "Not modelled"
    ],
    [
     "Tax",
     "None deducted in the result"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Who is the account for?",
   "The tool note describes it for a girl child under 10, with one account per girl and a minimum deposit of Rs 250 a year. Those are scheme rules that can change, so confirm current eligibility, account limits and minimums officially."
  ],
  [
   "Is the prefilled 8.2% SSY rate still current?",
   "It is only the rate prefilled in the tool with a Q1 FY2026-27 stamp. Rates are reviewed over the account life and later quarters are unverified here, so check the latest notification and treat the maturity as a projection."
  ],
  [
   "Why does interest run six years after deposits stop?",
   "The coded shape deposits for 15 years, then lets the balance compound untouched to year 21. In the fictional full-deposit example that quiet phase lifts Rs 44,75,989 to Rs 71,82,119, which is why starting early matters so much."
  ],
  [
   "What if I miss a deposit year?",
   "The calculator cannot show it: it assumes the same deposit at the start of every one of the 15 years. A missed year lowers the real balance and may involve revival conditions, so check current rules and model a smaller deposit."
  ],
  [
   "Is the maturity tax-free?",
   "The tool note describes deposits, interest and maturity as all tax-free, and no tax is deducted in the result. Tax treatment is law that can change over 21 years, so verify the current position before relying on it."
  ]
 ],
 "related": [
  "ppf-calc",
  "compound-interest",
  "savings-goal",
  "fd-calc"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["epf-calc"]={
 "lead": "Project your EPF corpus at retirement from monthly contributions on basic plus DA, compounding monthly at the rate you enter. The rate prefilled in the tool is stamped for FY 2025-26; verify the current EPFO rate before relying on the projection.",
 "steps": [
  "Enter Monthly basic + DA (Rs), not your full gross salary.",
  "Enter Years to retirement and Current EPF balance (Rs).",
  "Check EPF rate (% p.a.): it is prefilled at 8.25 with an FY 2025-26 stamp, so replace it with the verified current rate if that differs.",
  "Press Run and read Monthly EPF deposit, Total contributed and EPF CORPUS."
 ],
 "tips": [
  "Worked fictional example: basic plus DA Rs 50,000, 20 years, current balance Rs 5,00,000, at the rate prefilled in the tool, 8.25% (FY 2025-26 stamp), gives Monthly EPF deposit Rs 7,835, Total contributed Rs 23,80,400 and EPF CORPUS Rs 73,82,582. Verify the current rate before planning on it.",
  "Your basic pay is held flat for the whole run, so treat the corpus as a floor if pay rises are likely. Rerun with a higher basic figure to bracket the outcome, rather than reading one number as a forecast.",
  "Only part of the employer contribution reaches this balance: the coded deposit is 15.67% of basic plus DA, your 12% plus the employer EPF share of 3.67%. The pension share sits outside the corpus, so do not add it again."
 ],
 "traps": [
  "Symptom: the tool shows Enter your monthly basic plus DA. Cause: that field is blank, zero or negative. Fix: enter basic plus DA only, since using gross salary inflates the coded 15.67% deposit.",
  "Symptom: the tool shows Enter years to retirement between 1 and 45. Cause: Years is above 45 or not positive. Fix: enter a span within that range; fractions are accepted and converted to whole months by rounding.",
  "Symptom: the tool shows Current balance cannot be negative. Cause: a minus sign was typed in the balance field. Fix: enter the balance as a positive amount, or leave it blank, which the code reads as zero and drops the corpus accordingly.",
  "Symptom: the corpus looks generous for a high basic salary. Cause: the 15.67% deposit is applied to the full basic plus DA with no wage ceiling in the maths, whatever the note says about the pension cap. Fix: check how your employer actually splits contributions before trusting the deposit line.",
  "Symptom: one rate compounds untouched for decades. Cause: your entered rate is held constant, and the footnote still calls it the FY 2025-26 rate even after you change it. Fix: rerun at a cautious rate and verify the current EPFO rate officially."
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
     "Monthly EPF deposit",
     "15.67% of basic + DA (12% employee + 3.67% employer)"
    ],
    [
     "Total contributed",
     "Monthly deposit x months + current balance"
    ],
    [
     "EPF CORPUS",
     "Deposits and balance compounded monthly at the entered rate"
    ],
    [
     "Rate",
     "Prefilled 8.25, FY 2025-26 stamp; verify current rate"
    ]
   ]
  },
  {
   "t": "Field behaviour",
   "c": [
    "Field",
    "Coded behaviour"
   ],
   "r": [
    [
     "Monthly basic + DA",
     "Positive; no wage ceiling applied"
    ],
    [
     "Years to retirement",
     "1 to 45; fractions rounded to months"
    ],
    [
     "Current EPF balance",
     "Blank read as zero; negative rejected"
    ],
    [
     "Pay rises and withdrawals",
     "Not modelled"
    ]
   ]
  }
 ],
 "faq": [
  [
   "What rate is prefilled?",
   "The field starts at 8.25, described in the output as the EPF rate for FY 2025-26 recommended on 2 Mar 2026. That is a stamped default, not a live rate, so verify the current EPFO rate and overwrite it before relying on the corpus."
  ],
  [
   "Why is the deposit 15.67% and not 24%?",
   "Because the code counts your 12% plus only the employer EPF share of 3.67% of basic plus DA. The remaining employer share goes toward pension in the coded description and never enters this balance, so it is excluded from the corpus."
  ],
  [
   "What if I leave the balance blank?",
   "Blank is read as zero. In a fictional run with basic plus DA Rs 50,000 over 20 years, that prints EPF CORPUS Rs 47,93,750 instead of Rs 73,82,582 with a Rs 5,00,000 balance, so enter your real balance for a useful figure."
  ],
  [
   "Is withdrawal tax-free?",
   "The tool note says withdrawal is tax-free after 5 years of continuous service, and no tax is deducted here. Tax rules, interest taxation on large contributions and service counting can change, so verify the current position before withdrawing."
  ],
  [
   "Does the projection allow for pay rises?",
   "No, basic plus DA stays at the figure you type for every month of the run. If increments are expected, bracket the answer by rerunning with higher basic pay, and remember withdrawals or breaks would pull the corpus down."
  ]
 ],
 "related": [
  "nps-calc",
  "gratuity-calc",
  "retirement-plan",
  "ppf-calc"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["nps-calc"]={
 "lead": "Project your NPS corpus at 60, the lump sum and annuity split at exit, and the monthly pension the annuity buys, using return and annuity rates you assume. Verify current NPS exit and tax rules before acting; this is an estimate, not advice.",
 "steps": [
  "Enter Monthly contribution (Rs) and Years to age 60.",
  "Enter Expected return (% p.a.) and Annuity rate (% p.a.) as assumptions you choose.",
  "Pick Lump sum at exit (%): 60% lump sum, 40% annuity, or 80% lump sum, 20% annuity.",
  "Press Run and read CORPUS AT 60, the lump sum and annuity amounts, and Monthly pension."
 ],
 "tips": [
  "Worked fictional example: Rs 10,000 a month for 25 years at an assumed 10% return, 60% lump sum and an assumed 6% annuity rate, gives Total contributed Rs 30,00,000, CORPUS AT 60 Rs 1,33,78,903, lump sum Rs 80,27,342, annuity Rs 53,51,561 and Monthly pension Rs 26,758.",
  "Stress-test the return assumption before believing the corpus. The same fictional contribution at an assumed 8% return instead prints CORPUS AT 60 Rs 95,73,666 and Monthly pension Rs 19,147, so a two-point return gap changes the retirement picture completely.",
  "Taking more lump sum trades pension for cash and may add tax. In the fictional example, the 80% option prints lump sum Rs 1,07,03,123 with only Rs 80,27,342 tax-free, and Monthly pension falls to Rs 13,379; verify current exit rules first."
 ],
 "traps": [
  "Symptom: the tool shows Enter a monthly contribution above zero. Cause: Monthly contribution is blank, zero or negative. Fix: enter the amount you will actually contribute each month, not a yearly total.",
  "Symptom: the tool shows Enter years to age 60 between 1 and 45. Cause: Years to age 60 is above 45 or not positive. Fix: enter the years remaining until 60 within that range; deferral beyond 60 is not modelled.",
  "Symptom: the tool shows Enter an expected return above zero. Cause: the return field is blank or zero, and the formula needs a positive rate. Fix: enter a cautious assumed return, remembering NPS is market-linked and nothing here is promised.",
  "Symptom: the tool shows Enter an annuity rate above zero. Cause: the annuity field is blank or zero. Fix: enter an assumed annuity rate, and remember the insurer sets the real rate at retirement, so the pension stays an estimate.",
  "Symptom: the 80% lump sum option is selectable even for a government subscriber. Cause: there is no subscriber-type field; the menu offers both splits to everyone. Fix: choose only a split current rules allow for your subscriber type, and verify those rules before deciding."
 ],
 "cheat": [
  {
   "t": "Exit split as coded (verify current rules)",
   "c": [
    "Choice",
    "Lump sum",
    "Annuity"
   ],
   "r": [
    [
     "60% lump sum, 40% annuity",
     "60% of corpus, tax-free up to 60% of corpus",
     "40% of corpus"
    ],
    [
     "80% lump sum, 20% annuity",
     "80% of corpus, tax-free only up to 60% of corpus",
     "20% of corpus"
    ],
    [
     "Monthly pension",
     "Not applicable",
     "Annuity amount x annuity rate / 12"
    ]
   ]
  },
  {
   "t": "Field behaviour",
   "c": [
    "Field",
    "Coded behaviour"
   ],
   "r": [
    [
     "Monthly contribution",
     "Positive; held flat for the whole run"
    ],
    [
     "Years to age 60",
     "1 to 45; fractions rounded to months"
    ],
    [
     "Expected return",
     "Your assumption; no upper bound coded"
    ],
    [
     "Annuity rate",
     "Your assumption; insurer sets the real rate"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Are the return and annuity rates real quotes?",
   "No. Both are assumptions you type, prefilled at 10% expected return and 6% annuity rate in the tool, and neither is a promise. NPS returns are market-linked and annuity rates are set at retirement, so rerun with cautious figures."
  ],
  [
   "How much of the lump sum is tax-free?",
   "The code caps the tax-free part at 60% of the corpus even when you pick the 80% lump sum option, and labels the rest accordingly. Tax law can change, so verify the current treatment before choosing a split."
  ],
  [
   "When can I exit, and can I defer?",
   "The calculator projects to age 60 only, with years capped at 45 and no deferral field. Exit age, deferral and partial withdrawal are governed by current NPS rules, so confirm them with the official source before planning around this figure."
  ],
  [
   "Is the monthly pension taxed?",
   "The output labels the pension as taxed as income when received, and no tax is deducted from the printed amount. Your slab at retirement decides the net pension, so budget below the gross figure and verify current tax rules."
  ],
  [
   "Which lump sum split should I pick?",
   "Compare the cash, the tax-free cap and the pension side by side, then check which splits your subscriber type may actually take under current rules. A bigger lump sum always means a smaller annuity and pension in this model."
  ]
 ],
 "related": [
  "epf-calc",
  "gratuity-calc",
  "retirement-plan",
  "sip-calc"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["gratuity-calc"]={
 "lead": "Work out gratuity under the coded Payment of Gratuity Act formula, and how much of it is tax-free, using the caps built into the tool. Verify current gratuity and tax law before relying on the amount.",
 "steps": [
  "Enter Last drawn basic + DA per month (Rs), not gross monthly pay.",
  "Enter Years of service, rounding a part-year yourself as described in the tips.",
  "Pick Sector: Private sector or Government.",
  "Press Run and read GRATUITY PAYABLE, Tax-free and Taxable part."
 ],
 "tips": [
  "Worked fictional example: last basic plus DA Rs 80,000 a month, 20 years of service, Private sector, gives GRATUITY PAYABLE Rs 9,23,077, Tax-free Rs 9,23,077 and Taxable part Rs 0. The coded formula is basic plus DA x 15 x years / 26.",
  "Watch the coded private-sector cap bite at higher pay: a fictional Rs 1,50,000 basic plus DA over 30 years gives GRATUITY PAYABLE Rs 25,96,154, but Tax-free stops at Rs 20,00,000 and Taxable part is Rs 5,96,154. Verify the current cap before acting.",
  "Round service years before typing them. The output note says a part-year over 6 months counts as a full year, so enter the rounded whole years yourself and keep your joining and leaving dates handy to justify the count."
 ],
 "traps": [
  "Symptom: the tool shows Enter your last drawn basic plus DA per month. Cause: the last basic plus DA field is blank, zero or negative. Fix: enter monthly basic plus DA only; gross pay or annual pay will inflate the result badly.",
  "Symptom: the tool shows Enter years of service between 1 and 50. Cause: Years is above 50 or not positive. Fix: enter service years within that range, counted with one employer for eligibility purposes.",
  "Symptom: entering 20.6 years prints GRATUITY PAYABLE Rs 9,50,769 on fictional Rs 80,000 basic plus DA, not the 21-year figure of Rs 9,69,231. Cause: the code multiplies by the fraction as typed and never rounds a part-year up. Fix: apply the over-6-months rounding yourself and enter whole years.",
  "Symptom: a fictional 3 years of service still prints GRATUITY PAYABLE Rs 1,38,462. Cause: eligibility is not checked, although the note says gratuity normally needs 5 years of continuous service, waived on death or disablement. Fix: confirm you qualify before counting the money.",
  "Symptom: the tax-free amount ignores gratuity from an earlier employer. Cause: there is no field for past exemptions, while the note calls the Rs 20 lakh cap a lifetime limit across employers. Fix: subtract exemptions already used, and verify the current cap and rules."
 ],
 "cheat": [
  {
   "t": "The maths as coded",
   "c": [
    "Item",
    "Formula"
   ],
   "r": [
    [
     "GRATUITY PAYABLE",
     "Last basic + DA x 15 x years / 26"
    ],
    [
     "Tax-free, Private sector",
     "Least of gratuity and Rs 20,00,000 coded cap"
    ],
    [
     "Tax-free, Government",
     "Full amount"
    ],
    [
     "Taxable part",
     "Gratuity less tax-free part"
    ]
   ]
  },
  {
   "t": "Field behaviour",
   "c": [
    "Field",
    "Coded behaviour"
   ],
   "r": [
    [
     "Last drawn basic + DA",
     "Positive monthly amount"
    ],
    [
     "Years of service",
     "1 to 50; fractions used as typed, not rounded"
    ],
    [
     "Sector",
     "Private sector or Government"
    ],
    [
     "Eligibility and past exemptions",
     "Not checked or entered"
    ]
   ]
  }
 ],
 "faq": [
  [
   "What does 15/26 mean?",
   "It is 15 days of wages for each year of service, with a month counted as 26 days, applied to last drawn basic plus DA. That is the formula coded here; verify it against current law and your employer rules before relying on it."
  ],
  [
   "What happens above the coded Rs 20 lakh cap?",
   "For Private sector the excess prints as Taxable part, described as added to salary income at your slab rate. In a fictional 30-year example that taxable part is Rs 5,96,154; confirm the current cap, which the note calls a lifetime limit."
  ],
  [
   "How many years must I serve to qualify?",
   "The output note says 5 years of continuous service with one employer, waived on death or disablement, but the calculator still computes shorter service. Treat any figure under five years as arithmetic only until eligibility is confirmed."
  ],
  [
   "Does Government sector change the payable amount?",
   "No, the payable formula is identical; only the tax-free line changes, printing the full amount as exempt for Government. Pick the sector that matches your employment and verify the current exemption rules before filing."
  ],
  [
   "When should gratuity be paid?",
   "The coded note says within 30 days of it becoming due. Payment timing, interest for delay and claim process are legal matters that can change, so check current law or your HR policy if payment is late."
  ]
 ],
 "related": [
  "epf-calc",
  "nps-calc",
  "leave-encashment",
  "income-tax"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["hra-calc"]={
 "lead": "Work out your HRA exemption under the coded section 10(13A) formula: the least of HRA received, rent less 10% of salary, and 50% or 40% of salary. Verify current tax law and your regime before claiming.",
 "steps": [
  "Enter Basic + DA per year (Rs) for the full year.",
  "Enter HRA received per year (Rs) and Rent paid per year (Rs).",
  "Pick City: Metro (Delhi, Mumbai, Chennai, Kolkata) or Non-metro (all other cities).",
  "Press Run and compare the three numbered legs with EXEMPT HRA and TAXABLE HRA."
 ],
 "tips": [
  "Worked fictional example: basic plus DA Rs 6,00,000, HRA received Rs 2,40,000, rent paid Rs 1,80,000, Non-metro. The legs print Rs 2,40,000, Rs 1,20,000 and Rs 2,40,000, so EXEMPT HRA is Rs 1,20,000 and TAXABLE HRA is Rs 1,20,000.",
  "Find which leg binds before negotiating HRA. In the fictional example the rent leg is smallest, so switching to Metro changes nothing; only higher rent, within real payments you can prove, would lift the exemption there.",
  "Salary in every leg means basic plus DA only, on a yearly basis. Convert monthly payslip figures to annual amounts first, and keep rent receipts and your agreement ready, since the exemption depends on rent actually paid."
 ],
 "traps": [
  "Symptom: the tool shows Enter your basic plus DA for the year. Cause: the annual basic plus DA field is blank, zero or negative. Fix: enter annual basic plus DA, not monthly pay and not gross salary.",
  "Symptom: the tool shows Enter the HRA you receive for the year. Cause: HRA received is blank or zero. Fix: enter the annual HRA from your salary structure; with no HRA component there is nothing to exempt.",
  "Symptom: EXEMPT HRA and TAXABLE HRA both print Rs NaN. Cause: Rent paid was left blank, and the code turns a blank rent into a not-a-number result instead of an error. Fix: type the annual rent, using 0 only if you genuinely pay none.",
  "Symptom: the tool shows HRA and rent cannot be negative. Cause: a minus sign appears in either field. Fix: enter both amounts as positive annual figures, exactly as paid and received.",
  "Symptom: the exemption jumps when you pick Metro for Bengaluru, Hyderabad, Pune or Gurugram. Cause: the coded metro list is only Delhi, Mumbai, Chennai and Kolkata, at 50%, with 40% elsewhere. Fix: pick Non-metro for every other city and verify the current list before claiming."
 ],
 "cheat": [
  {
   "t": "The three legs as coded",
   "c": [
    "Leg",
    "Amount"
   ],
   "r": [
    [
     "(1) HRA received",
     "What your employer actually pays in a year"
    ],
    [
     "(2) Rent less 10% of salary",
     "Rent paid less 10% of basic + DA, floored at zero"
    ],
    [
     "(3) Salary share",
     "50% of basic + DA in a coded metro, 40% elsewhere"
    ],
    [
     "EXEMPT HRA",
     "Least of the three legs"
    ]
   ]
  },
  {
   "t": "Field behaviour",
   "c": [
    "Field",
    "Coded behaviour"
   ],
   "r": [
    [
     "Basic + DA per year",
     "Positive annual amount"
    ],
    [
     "HRA received per year",
     "Blank or zero rejected"
    ],
    [
     "Rent paid per year",
     "Blank prints Rs NaN; zero gives zero exemption"
    ],
    [
     "City",
     "Metro list coded as Delhi, Mumbai, Chennai, Kolkata"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Which cities count as metro here?",
   "Only Delhi, Mumbai, Chennai and Kolkata, exactly as the City menu labels them, giving the 50% salary leg. Every other city, including Bengaluru and Hyderabad, uses 40% in this tool; verify the current list in tax law before claiming."
  ],
  [
   "Must I actually pay rent to claim?",
   "Yes, the coded note requires rent actually paid and living in rented accommodation, and entering zero rent prints EXEMPT HRA Rs 0. Keep receipts and agreement evidence, and check current documentation rules for your claim amount."
  ],
  [
   "Does the exemption work under the new regime?",
   "The tool note says this exemption exists only under the old tax regime, with full HRA taxable under the new regime. Compare regimes with the income tax calculator and verify current law before choosing based on HRA alone."
  ],
  [
   "My payslip is monthly; what do I enter?",
   "Multiply basic plus DA, HRA received and rent paid by twelve, or total the actual amounts for the year if they changed mid-year. Mixing monthly salary with annual rent is the fastest way to a meaningless exemption figure."
  ],
  [
   "Why did Metro not change my result?",
   "Because another leg was already the smallest. When rent less 10% of salary binds, raising the salary-share leg from 40% to 50% cannot lift the least of the three, as the fictional worked example shows."
  ]
 ],
 "related": [
  "income-tax",
  "gratuity-calc",
  "leave-encashment",
  "simple-interest"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};

TOOL_DOCS["leave-encashment"]={
 "lead": "Work out the exempt part of leave encashment at retirement under the coded section 10(10AA) formula, and the taxable balance. Verify current tax law, the coded cap and your employment type before relying on the split.",
 "steps": [
  "Enter Average monthly salary, last 10 months (Rs): basic plus DA averaged over that period.",
  "Enter Unused leave days and Years of service.",
  "Enter Amount received (Rs), the encashment your employer will pay.",
  "Press Run and compare the four numbered legs with EXEMPT AMOUNT and TAXABLE AMOUNT."
 ],
 "tips": [
  "Worked fictional example: average monthly salary Rs 1,00,000, unused leave 240 days, 20 years of service, amount received Rs 8,00,000. The cash value of leave is Rs 8,00,000, so EXEMPT AMOUNT prints Rs 8,00,000 and TAXABLE AMOUNT Rs 0.",
  "See which leg binds when the amount is large: a fictional Rs 40,00,000 received with 900 unused days over 20 years caps leave at 600 days, cash value Rs 20,00,000, yet EXEMPT AMOUNT is Rs 10,00,000 because 10 months salary is smallest, leaving TAXABLE AMOUNT Rs 30,00,000.",
  "Government employees need care with this tool: its note describes them as fully exempt with no cap, but there is no sector field, so the coded caps are applied to everyone. Use the result only for the capped private-sector style calculation."
 ],
 "traps": [
  "Symptom: the tool shows Enter your unused leave days (zero or more). Cause: Unused leave days is blank or exactly zero, despite the wording promising zero is allowed. Fix: enter at least 1 day to run the maths, and treat a true zero balance as no encashment to exempt.",
  "Symptom: the tool shows Enter your average monthly salary for the last 10 months. Cause: the average monthly salary field is blank, zero or negative. Fix: average basic plus DA over the last 10 months; do not enter annual salary or gross pay.",
  "Symptom: the tool shows Enter your years of service. Cause: Years of service is blank, zero or negative. Fix: enter completed service years, since the leave cap of 30 days per year is built from this figure.",
  "Symptom: the tool shows Enter the leave encashment amount you received. Cause: Amount received is blank, zero or negative. Fix: enter the gross amount your employer will pay, before any tax deduction at source.",
  "Symptom: the exemption ignores encashment already claimed from a previous employer, or leave encashed mid-service. Cause: neither is a field, while the note calls the Rs 25 lakh cap a lifetime limit and mid-service encashment fully taxable. Fix: adjust for past exemptions and verify current rules before filing."
 ],
 "cheat": [
  {
   "t": "The four legs as coded",
   "c": [
    "Leg",
    "Amount"
   ],
   "r": [
    [
     "(1) Amount received",
     "What your employer actually pays"
    ],
    [
     "(2) Statutory cap",
     "Rs 25,00,000 coded cap; verify current law"
    ],
    [
     "(3) 10 months salary",
     "10 x average monthly salary"
    ],
    [
     "(4) Cash value of leave",
     "Capped unused days / 30 x average monthly salary"
    ],
    [
     "EXEMPT AMOUNT",
     "Least of the four legs"
    ]
   ]
  },
  {
   "t": "Field behaviour",
   "c": [
    "Field",
    "Coded behaviour"
   ],
   "r": [
    [
     "Average monthly salary",
     "Positive; basic + DA basis described in output"
    ],
    [
     "Unused leave days",
     "Zero rejected despite error wording"
    ],
    [
     "Years of service",
     "Positive; caps leave at 30 days per year"
    ],
    [
     "Sector",
     "No field; coded caps applied to everyone"
    ]
   ]
  }
 ],
 "faq": [
  [
   "What salary figure should I enter?",
   "Basic plus DA averaged over the 10 months before retirement, as the output formula states. Using gross pay or a single final month distorts both the 10-month leg and the cash value of leave, so average the ten months properly."
  ],
  [
   "What if my leave exceeds 30 days per service year?",
   "Only 30 days per year of service counts in the coded cash-value leg. A fictional 900 days over 20 years is capped to 600 days, printing cash value Rs 20,00,000 at Rs 1,00,000 monthly salary; verify current rules."
  ],
  [
   "Are government employees treated differently?",
   "The coded note says government employees are fully exempt with no cap, but the calculator has no sector field and applies its caps regardless. Government staff should not rely on the printed exempt amount without checking current law."
  ],
  [
   "Is the coded Rs 25 lakh cap per employer?",
   "The output note calls it a lifetime limit across all employers, yet past exemptions cannot be entered here. If you claimed exemption before, reduce the available cap yourself and verify the current statutory limit before filing."
  ],
  [
   "Does this cover leave encashed during service?",
   "No. The note limits the exemption to encashment on retirement or resignation and calls mid-service encashment fully taxable, but the tool will still compute a split for any inputs. Check the timing of your payment against current law."
  ]
 ],
 "related": [
  "gratuity-calc",
  "epf-calc",
  "income-tax",
  "retirement-plan"
 ],
 "compare": [
  [
   "Stackpile vs Calculator.net",
   "vs-calculator-net"
  ]
 ]
};
