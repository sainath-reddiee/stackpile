"use strict";
/* Curated tool docs: Money batch 1. Same shape as docs/business-design.js.
   Calculator outputs are estimates. Rates, slabs and tax rules change: confirm them with an
   official source or an adviser before relying on a figure. */
var TOOL_DOCS=window.TOOL_DOCS||{};

TOOL_DOCS["income-tax"]={
 lead:"Compare income tax under the old and new regimes for FY 2026-27, with the rebate, marginal relief and 4% cess included.",
 steps:["Enter your gross annual salary.","Enter the deductions you can claim only under the old regime.","Pick your age group and press Run."],
 tips:["The old regime wins only when your deductions are large. Run the figure you can prove, not the figure you hope for.","A salary up to Rs 12.75 lakh pays nil tax under the new regime once the Rs 75,000 standard deduction is counted."],
 traps:["The Rs 12 lakh rebate applies to resident individuals only, and only to slab-rate income, not to capital gains.","Surcharge above Rs 50 lakh is not included in the result."],
 cheat:[{t:"New regime slabs, FY 2026-27",c:["Taxable income","Rate",""],r:[["Up to Rs 4 lakh","Nil",""],["Rs 4 to 8 lakh","5%",""],["Rs 8 to 12 lakh","10%",""],["Rs 12 to 16 lakh","15%",""],["Rs 16 to 20 lakh","20%",""],["Rs 20 to 24 lakh","25%",""],["Above Rs 24 lakh","30%",""]]},
  {t:"Old regime slabs",c:["Taxable income","Rate",""],r:[["Up to Rs 2.5 lakh","Nil","Rs 3 lakh at 60 to 80, Rs 5 lakh above 80"],["Rs 2.5 to 5 lakh","5%",""],["Rs 5 to 10 lakh","20%",""],["Above Rs 10 lakh","30%",""]]},
  {t:"Rebates and deductions",c:["Item","New regime","Old regime"],r:[["Standard deduction","Rs 75,000","Rs 50,000"],["Rebate","Up to Rs 60,000 if taxable income is Rs 12 lakh or less","Up to Rs 12,500 if taxable income is Rs 5 lakh or less"],["Cess","4% on tax","4% on tax"]]}],
 faq:[["Which regime should I pick?","The one with the lower total tax on your real figures. For most salaried people without large deductions, that is the new regime."],["Does the rebate apply to capital gains?","No. The rebate covers tax at slab rates only."]],
 related:["hra-calc","gratuity-calc","leave-encashment","ppf-calc"]
};

TOOL_DOCS["rd-calc"]={
 lead:"Work out what a Post Office Recurring Deposit matures to: monthly deposits compounding quarterly at the notified rate.",
 steps:["Enter your monthly deposit.","Enter the term in years.","Check the rate and press Run."],
 tips:["The first deposit earns for the full term and the last for one month, so interest is much less than rate times total deposited.","Compare the maturity with a fixed deposit of the same total before choosing."],
 traps:["RD interest is taxable in the year it accrues, and RD deposits get no 80C benefit.","The rate is set by the government every quarter and can change for new deposits."],
 cheat:[{t:"Reading the result",c:["Line","Meaning",""],r:[["Total invested","Monthly deposit x 12 x years",""],["Interest earned","Maturity less what you put in",""],["Maturity value","What the post office pays at the end of the term",""]]}],
 faq:[["What is the post office RD term?","Five years, extendable. The calculator accepts 1 to 10 years."],["What is the minimum deposit?","Rs 100 a month, in multiples of Rs 10."]],
 related:["fd-calc","ppf-calc","compound-interest","savings-goal"]
};

TOOL_DOCS["scss-calc"]={
 lead:"Work out the quarterly interest payout and total return on a Senior Citizen Savings Scheme deposit.",
 steps:["Enter your deposit, up to Rs 30 lakh.","Check the rate and press Run."],
 tips:["At Rs 15 lakh the payout is Rs 30,750 every quarter: plan the budget on that figure, not on the total.","SCSS deposits up to Rs 1.5 lakh qualify under 80C."],
 traps:["The interest is fully taxable, so the spendable quarterly figure is lower than the headline.","The rate is locked only for the deposit term, not forever."],
 cheat:[{t:"The maths",c:["Item","Formula",""],r:[["Quarterly interest","Deposit x rate / 4",""],["Yearly interest","Deposit x rate",""],["Total interest","Deposit x rate x 5",""],["Back at maturity","Deposit + total interest",""]]}],
 faq:[["Who can open SCSS?","Investors aged 60 and above, and in some cases 55 and above on retirement."],["Can I extend it?","Yes, by 3 more years after the 5-year term."]],
 related:["mis-calc","fd-calc","retirement-plan","ppf-calc"]
};

TOOL_DOCS["mis-calc"]={
 lead:"Work out the monthly payout on a Post Office Monthly Income Scheme deposit, and what comes back at maturity.",
 steps:["Enter your deposit, up to Rs 15 lakh joint or Rs 9 lakh single.","Check the rate and press Run."],
 tips:["Rs 9 lakh pays Rs 5,550 a month at 7.4%: a top-up income, not a salary replacement.","MIS suits money you will not need as a lump sum for five years."],
 traps:["The monthly payout is taxable income, and it is not reinvested, so the monthly figure is the whole return.","Premature closure is allowed only after one year, with a penalty."],
 cheat:[{t:"The maths",c:["Item","Formula",""],r:[["Monthly payout","Deposit x rate / 12",""],["Yearly payout","Deposit x rate",""],["Total payout","Deposit x rate x 5",""],["Back at maturity","Deposit + total payout",""]]}],
 faq:[["What is the deposit limit?","Rs 9 lakh for a single account, Rs 15 lakh for a joint account."],["Is the payout fixed?","Yes, for the 5-year term, at the rate in force when you deposit."]],
 related:["scss-calc","fd-calc","retirement-plan","nsc-calc"]
};

TOOL_DOCS["nsc-calc"]={
 lead:"Work out what a National Savings Certificate matures to after its fixed 5-year term at the notified rate.",
 steps:["Enter your investment.","Check the rate and press Run."],
 tips:["The investment qualifies under 80C, and the interest is deemed reinvested each year, so it qualifies too except in the final year.","Rs 10,000 at 7.7% matures to about Rs 14,490: use that as a cross-check."],
 traps:["The interest is taxable each year even though you only receive it at maturity.","There is no early exit except on death or court order."],
 cheat:[{t:"The maths",c:["Item","Formula",""],r:[["Maturity value","Principal x (1 + rate)^5",""],["Interest earned","Maturity less principal",""],["Rs 10,000 at 7.7%","About Rs 14,490",""]]}],
 faq:[["What is the minimum investment?","Rs 1,000, with no maximum limit."],["Is NSC better than a 5-year FD?","Usually for taxpayers, because of the 80C deduction. Compare both after tax."]],
 related:["ppf-calc","kvp-calc","fd-calc","compound-interest"]
};

TOOL_DOCS["kvp-calc"]={
 lead:"Work out how a Kisan Vikas Patra lump sum grows, and how long it takes to double at the notified rate.",
 steps:["Enter your investment.","Enter the months you will hold it.","Check the rate and press Run."],
 tips:["Doubling time is ln(2) divided by ln(1 + rate): at 7.5% that is 115 months, the notified maturity.","There is no maximum investment, so KVP suits large lump sums."],
 traps:["KVP interest is fully taxable with no 80C benefit, so compare it after tax against NSC or a 5-year FD.","A rate change resets the doubling period for new deposits."],
 cheat:[{t:"The maths",c:["Item","Formula",""],r:[["Value","Principal x (1 + rate)^(months / 12)",""],["Doubling time","ln(2) / ln(1 + rate), in years",""],["At 7.5%","Doubles in 115 months",""]]}],
 faq:[["Can I exit early?","Yes, after 2 years and 6 months."],["What is the minimum investment?","Rs 1,000, with no maximum limit."]],
 related:["nsc-calc","fd-calc","compound-interest","rule72"]
};

TOOL_DOCS["ssy-calc"]={
 lead:"Work out what a Sukanya Samriddhi account matures to: yearly deposits for 15 years, with interest running to year 21.",
 steps:["Enter your yearly deposit, up to Rs 1,50,000.","Check the rate and press Run."],
 tips:["Deposit every year for the full 15 years: the last six years add nearly Rs 27 lakh on a full deposit, with no new money going in.","SSY is the only small savings scheme where deposit, interest and maturity are all tax-free."],
 traps:["Missing deposit years cannot be made up cheaply, and the account must be opened before the girl turns 10.","The rate is reviewed quarterly, so the maturity figure is a projection, not a guarantee."],
 cheat:[{t:"The shape",c:["Phase","What happens",""],r:[["Years 1 to 15","Deposit each year; interest compounds annually",""],["Years 16 to 21","No new deposits; the balance keeps compounding",""],["Year 21","Maturity, fully tax-free",""]]}],
 faq:[["What is the minimum deposit?","Rs 250 a year."],["How many accounts can a family open?","One per girl child, up to two girls, with an exception for twins or triplets."]],
 related:["ppf-calc","compound-interest","savings-goal","fd-calc"]
};

TOOL_DOCS["epf-calc"]={
 lead:"Project your EPF corpus at retirement from monthly contributions on basic plus DA, compounding monthly at the EPFO rate.",
 steps:["Enter your monthly basic plus DA.","Enter the years left and your current balance.","Check the rate and press Run."],
 tips:["The monthly deposit is 15.67% of basic: your 12% plus the employer's 3.67% EPF share.","The calculator holds your basic flat, so treat the result as a floor if your pay rises."],
 traps:["The employer's other 8.33% goes to EPS pension, not into your EPF balance.","EPF interest on employee contributions above Rs 2.5 lakh a year is taxable."],
 cheat:[{t:"The maths",c:["Item","Formula",""],r:[["Monthly EPF deposit","15.67% of basic + DA",""],["Corpus","Deposit x (((1 + r/12)^n - 1) / (r/12)) x (1 + r/12), plus balance grown the same way",""],["Tax on withdrawal","Nil after 5 years of continuous service",""]]}],
 faq:[["What rate is used?","8.25% for FY 2025-26, recommended by the EPFO Central Board of Trustees on 2 Mar 2026."],["Is EPF tax-free?","Withdrawal is tax-free after 5 years of continuous service."]],
 related:["nps-calc","gratuity-calc","retirement-plan","ppf-calc"]
};

TOOL_DOCS["nps-calc"]={
 lead:"Project your NPS corpus at 60, the lump sum and annuity split at exit, and the monthly pension the annuity buys.",
 steps:["Enter your monthly contribution and years to age 60.","Enter your expected return and annuity rate.","Pick the lump-sum share and press Run."],
 tips:["Only the first 60% of the corpus is tax-free as a lump sum, even if you take 80%.","Employee contributions get an extra Rs 50,000 deduction under 80CCD(1B) in the old regime."],
 traps:["The return is an assumption, not a promise: NPS is market-linked, and 8% instead of 10% cuts a 25-year corpus by about a quarter.","The annuity rate is set by the insurer at retirement, so the pension is an estimate."],
 cheat:[{t:"Exit rules",c:["Subscriber","Lump sum","Annuity"],r:[["Government","Up to 60%","At least 40%"],["Non-government","Up to 80% since Dec 2025","At least 20%"],["Tax-free lump sum","First 60% of corpus","The rest of the lump sum is taxable"]]}],
 faq:[["When does NPS mature?","At 60, with deferral allowed to 75."],["Is the pension taxable?","Yes, the monthly pension is taxed as income when received."]],
 related:["epf-calc","gratuity-calc","retirement-plan","sip-calc"]
};

TOOL_DOCS["gratuity-calc"]={
 lead:"Work out gratuity under the Payment of Gratuity Act formula, and how much of it is tax-free.",
 steps:["Enter your last drawn basic plus DA per month.","Enter your years of service.","Pick your sector and press Run."],
 tips:["A part-year over 6 months counts as a full year, so check the exact service period.","Gratuity is payable within 30 days of it becoming due, with interest if the employer is late."],
 traps:["The Rs 20 lakh cap is a lifetime limit across all employers, not per job.","You qualify only after 5 years of continuous service, waived on death or disablement."],
 cheat:[{t:"The maths",c:["Item","Formula",""],r:[["Gratuity","Last basic + DA x 15 x years / 26",""],["Tax-free, private","Least of gratuity and Rs 20 lakh",""],["Tax-free, government","Full amount",""]]}],
 faq:[["What does 15/26 mean?","15 days' wages per year of service, on a 26-day month."],["What if my gratuity is above Rs 20 lakh?","The excess is added to salary income and taxed at your slab rate."]],
 related:["epf-calc","nps-calc","leave-encashment","income-tax"]
};

TOOL_DOCS["hra-calc"]={
 lead:"Work out your HRA exemption under section 10(13A): the least of HRA received, rent less 10% of salary, and 50% or 40% of salary.",
 steps:["Enter your basic plus DA for the year.","Enter the HRA received and the rent paid.","Pick metro or non-metro and press Run."],
 tips:["Salary here means basic plus DA only, not gross salary.","If your rent is low, the rent leg binds and no amount of HRA raises the exemption."],
 traps:["Bengaluru, Hyderabad, Pune and Gurugram are non-metro for HRA at 40%: treating them as metros is the classic over-claim.","This exemption exists only under the old regime; under the new regime the full HRA is taxable."],
 cheat:[{t:"The three numbers",c:["Leg","Amount",""],r:[["HRA received","What your employer actually pays",""],["Rent less 10% of salary","Rent paid less 10% of basic + DA",""],["Salary share","50% in a metro, 40% elsewhere",""]]}],
 faq:[["Which cities are metro for HRA?","Delhi, Mumbai, Chennai and Kolkata only."],["Must I actually pay rent?","Yes, and you must live in rented accommodation to claim anything."]],
 related:["income-tax","gratuity-calc","leave-encashment","simple-interest"]
};

TOOL_DOCS["leave-encashment"]={
 lead:"Work out the exempt part of leave encashment at retirement under section 10(10AA), and the taxable balance.",
 steps:["Enter your average monthly salary for the last 10 months.","Enter unused leave days, years of service and the amount received.","Press Run."],
 tips:["Only up to 30 days of leave per year of service counts toward the exemption.","Government employees are fully exempt with no cap."],
 traps:["Leave encashed while still in service is fully taxable.","The Rs 25 lakh cap is a lifetime limit across all employers."],
 cheat:[{t:"The four numbers",c:["Leg","Amount",""],r:[["Amount received","What your employer actually pays",""],["Statutory cap","Rs 25 lakh",""],["10 months' salary","10 x average monthly salary",""],["Cash value of leave","Unused days / 30 x average monthly salary",""]]}],
 faq:[["What salary is used?","Basic plus DA averaged over the 10 months before retirement."],["What if I have more than 30 days a year of leave?","Only 30 days per year of service counts for the exemption."]],
 related:["gratuity-calc","epf-calc","income-tax","retirement-plan"]
};
