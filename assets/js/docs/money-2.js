"use strict";
/* Curated tool docs: Money (Batch M2). Same shape as docs/business-design.js.
   Calculator outputs are estimates. Rates, slabs and tax rules change: confirm them with an
   official source or an adviser before relying on a figure. */
var TOOL_DOCS=window.TOOL_DOCS||{};

/* ---------- Money ---------- */
TOOL_DOCS["gold-price"]={
 lead:"Work out what a gold jewellery piece costs in full: gold value at the day's rate, making charges, and 3% GST.",
 steps:["Enter the weight in grams and pick the purity.","Set the rate per gram to today's rate for that purity.","Enter the making charges percentage and press Run."],
 tips:["Negotiate the making charges percentage, not the gold rate: the rate is set by the market, the making charge is set by the jeweller.","Compare jewellers on the all-in cost per gram, not the headline rate."],
 traps:["The default rate is the indicative IBJA-based 22K rate of Rs. 12,026 per gram on 11 Dec 2026. Rates move daily: check today's rate before buying.","Making charges are a percent of the gold value, so a small-looking 20% is Rs. 24,000 on a 10 g piece."],
 cheat:[{t:"The build-up",c:["Line","How it is worked out",""],r:[["Gold value","Weight x rate per gram",""],["Making charges","Gold value x making %",""],["GST","3% of gold value + making",""],["Total","Gold value + making + GST",""]]}],
 faq:[["Why is the total higher than weight x rate?","Because making charges and 3% GST are added on top of the gold value. On a 10 g piece at 10% making, they add about Rs. 16,000."],["Which purity is 22K?","22K is 916 fineness, the usual jewellery gold in India. 24K is pure gold and too soft for daily wear."]],
 related:["emi","lumpsum-calc","budget-503020","take-home-salary"]
};

TOOL_DOCS["lakh-crore"]={
 lead:"Convert an amount between rupees, lakh, crore, thousand, million and billion, with the Indian and international systems side by side.",
 steps:["Enter the amount.","Pick the unit it is in.","Press Run to see it in every other unit."],
 tips:["Read the unit before the number: 1.25 crore and 1.25 million differ by a factor of 10.","Indian grouping puts commas after lakh and crore; international grouping puts them after million and billion."],
 traps:["A crore is 100 lakh, not 10 lakh. A million is 10 lakh, not 1 lakh.","Property prices are quoted in lakh, company values in crore, and government budgets in lakh crore: the same digits mean very different money."],
 cheat:[{t:"The units",c:["Unit","Rupees","In lakh"],r:[["1 thousand","1,000","0.01"],["1 lakh","1,00,000","1"],["10 lakh","10,00,000","10"],["1 crore","1,00,00,000","100"],["1 million","10,00,000","10"],["1 billion","1,00,00,00,000","10,000"]]}],
 faq:[["How many lakh is 1 crore?","100 lakh. One crore is Rs. 1,00,00,000."],["Is 1 million the same as 10 lakh?","Yes. One million is Rs. 10,00,000, which is 10 lakh."]],
 related:["number-words","percentage","budget-503020","salary-hike"]
};

TOOL_DOCS["ev-charging"]={
 lead:"Work out what charging an EV costs: the units drawn from the wall, the bill at your tariff, and the cost per 100 km.",
 steps:["Enter the battery size and the charge range, for example 20% to 80%.","Enter your tariff per unit and the charging loss.","Press Run to see the cost of this charge and the cost per 100 km."],
 tips:["Home charging is usually the cheapest: public fast charging at Rs. 12-18 a unit roughly doubles or triples the same charge.","Compare running cost per 100 km, not per charge: that is the number petrol cars are judged by."],
 traps:["You pay for the units drawn from the wall, not the units stored: about 10% is lost as heat on AC home charging.","The Rs. 7 tariff in the defaults is an indicative home-charging figure, not a verified rate. Check your DISCOM slab."],
 cheat:[{t:"The maths",c:["Item","Formula",""],r:[["Energy into the battery","Battery x (to% - from%)",""],["Units drawn","Energy / (1 - loss%)",""],["Cost","Units drawn x tariff",""],["Cost per 100 km","Cost / km added x 100",""]]}],
 faq:[["Why is the bill higher than battery size x tariff?","Because charging loss means the wall supplies more units than the battery stores, and you pay for the units drawn."],["What tariff should I enter?","Your home electricity rate for home charging, or the per-unit price shown at the public charger."]],
 related:["budget-503020","take-home-salary","unit-price","percentage"]
};

TOOL_DOCS["budget-503020"]={
 lead:"Split monthly take-home pay the 50/30/20 way: 50% needs, 30% wants, 20% savings and debt repayment.",
 steps:["Enter your monthly take-home pay, the amount that actually lands in your account.","Press Run to see the three buckets in rupees per month and per day."],
 tips:["Pay the 20% savings line first, on salary day, before the month spends it.","Use take-home pay, not CTC: CTC includes EPF, gratuity and benefits you never see monthly."],
 traps:["In a high-rent city, needs often run 60% or more. When the split does not fit, shrink wants first and protect the savings line.","An EMI for a car or personal loan sits in needs and squeezes everything else."],
 cheat:[{t:"The split",c:["Bucket","Share","Covers"],r:[["Needs","50%","Rent, groceries, bills, transport, essential EMIs"],["Wants","30%","Eating out, streaming, travel, upgrades"],["Savings","20%","Emergency fund, investments, extra EMI payments"]]}],
 faq:[["What if my needs are more than 50%?","The split is a starting point, not a law. In a metro, rent alone can break it: the fix is income or rent, not skipping small wants."],["Does the 20% include debt repayment?","Yes. Extra EMI payments and loan prepayments count in the 20% bucket."]],
 related:["take-home-salary","salary-hike","expense-tracker","savings-goal"]
};

TOOL_DOCS["cc-payoff"]={
 lead:"See how long a credit card balance takes to clear at a fixed monthly payment, and how much interest the wait costs.",
 steps:["Enter the card balance and the APR from your statement.","Enter the monthly payment you can make.","Press Run to see the months to clear, the total paid and the total interest."],
 tips:["Doubling the payment more than halves the interest, because early payments mostly feed interest.","If the payment does not cover the month's interest, the balance never falls: raise the payment or move the debt to a cheaper loan."],
 traps:["The minimum due, usually 5% of the balance, is the slowest way out: Rs. 50,000 at 36% takes 31 months at Rs. 2,500 a month.","This assumes no new spending on the card. New purchases restart the clock."],
 cheat:[{t:"Rs. 50,000 at 36% APR",c:["Monthly payment","Months","Total interest"],r:[["Rs. 2,500","31","Rs. 27,497"],["Rs. 5,000","13","Rs. 10,338"],["Rs. 10,000","6","Rs. 5,019"]]}],
 faq:[["Why does a small payment cost so much interest?","At 36% a year the balance grows 3% a month, so a small payment mostly covers interest and barely touches the principal."],["What is APR?","Annual Percentage Rate: the yearly interest rate on the card, printed on your statement. Indian cards commonly charge 36-42%."]],
 related:["emi","loan-payoff","loan-compare","budget-503020"]
};

TOOL_DOCS["expense-splitter"]={
 lead:"Split a bill evenly between friends, tip included: each person's exact share, rounded up to whole rupees.",
 steps:["Enter the bill total and the tip percentage.","Enter how many people are splitting.","Press Run to see each share and what the rounding adds."],
 tips:["Round the share up to whole rupees so nobody owes paise: the tool shows exactly how much the rounding adds in total.","Settle by UPI straight away: the payer's share is the rounded figure, and the extra from rounding goes to the tip."],
 traps:["A tip percentage applies to the bill before the split, not after: 10% on Rs. 2,500 is Rs. 250, then the total is split.","If the total does not divide evenly, the rounded-up shares overpay by a few rupees in total."],
 cheat:[{t:"The steps",c:["Step","How it is worked out",""],r:[["Tip","Bill x tip %",""],["Total","Bill + tip",""],["Share each","Total / people",""],["Rounded share","Share rounded up to whole rupees",""]]}],
 faq:[["Why round the share up?","So everyone pays whole rupees and the payer is not left short by paise. The tool shows the overpayment, so it stays transparent."],["What if one person paid the whole bill?","Everyone else pays the rounded share to that person by UPI."]],
 related:["cash-counter","upi-qr","tip-calc","percentage"]
};

TOOL_DOCS["cash-counter"]={
 lead:"Count cash in hand by denomination: how many notes and coins of each kind, what each stack is worth, and the total.",
 steps:["Enter how many notes and coins you have of each denomination.","Press Run to see each stack's value and the total."],
 tips:["Count the Rs. 500 notes first: a one-note error there is a Rs. 500 error in the total.","Count twice, in two passes, and recount the Rs. 500 and Rs. 100 stacks if the totals disagree."],
 traps:["Rs. 2,000 notes are not counted here: they were withdrawn from circulation.","Leave a field blank or at 0 when you have none of that denomination."],
 cheat:[{t:"Denominations counted",c:["Denomination","Type",""],r:[["Rs. 500","Note",""],["Rs. 200","Note",""],["Rs. 100","Note",""],["Rs. 50","Note",""],["Rs. 20","Note",""],["Rs. 10","Note or coin",""],["Rs. 5","Coin",""],["Rs. 2","Coin",""],["Rs. 1","Coin",""]]}],
 faq:[["Why is there no Rs. 2,000 field?","Rs. 2,000 notes were withdrawn from circulation, so they are not part of a current cash count."],["Can I count a shop till with this?","Yes. Count at open and close: cash in hand minus the day's bills should equal the till float."]],
 related:["number-words","percentage","expense-splitter","budget-503020"]
};

TOOL_DOCS["lumpsum-calc"]={
 lead:"See what a one-time investment grows to at a steady yearly return: invested amount, maturity value and the gain.",
 steps:["Enter the amount invested once.","Enter the yearly return you are assuming.","Enter the years and press Run."],
 tips:["Time matters more than the rate: the last five years of a 10-year run add more than the first five.","Use the same rate and years to compare two options: the ranking comes from the rate."],
 traps:["The return is an illustration, not a promise: real returns vary year to year, and the projection is pre-tax with no fees.","A 1% yearly fee costs far more than 1% over 20 years, because it compounds too."],
 cheat:[{t:"Rs. 1 lakh for 10 years",c:["Return","Maturity","Gain"],r:[["8%","Rs. 2,15,893","Rs. 1,15,893"],["12%","Rs. 3,10,585","Rs. 2,10,585"],["15%","Rs. 4,04,556","Rs. 3,04,556"]]}],
 faq:[["What return should I assume?","A deposit-like 7-8%, or a long-run equity 12%. The tool assumes nothing: you enter the rate, and the result shows it."],["How is the doubling time worked out?","The Rule of 72: 72 divided by the rate in percent. At 12%, money roughly doubles in 6 years."]],
 related:["sip-calc","compound-interest","swp-calc","retirement-plan"]
};

TOOL_DOCS["swp-calc"]={
 lead:"See how long a corpus lasts when you withdraw a fixed amount every month, and what is left at the end.",
 steps:["Enter the corpus and the monthly withdrawal.","Enter the yearly return the remaining corpus keeps earning.","Enter the years and press Run."],
 tips:["The safe line is roughly the monthly return: at 8%, a Rs. 50 lakh corpus earns about Rs. 33,000 a month.","Keep a year of withdrawals in something stable: a bad first few years shortens the corpus faster than the average suggests."],
 traps:["Withdrawing more than the monthly return shrinks the corpus every month, and the fall is steepest at the end.","The projection assumes a steady return with no tax and no fees. Real returns vary."],
 cheat:[{t:"Rs. 50 lakh, 8%, 10 years",c:["Withdrawal a month","Corpus left",""],r:[["Rs. 30,000","Rs. 56,09,820",""],["Rs. 40,000","Rs. 37,80,360",""],["Rs. 60,000","Rs. 1,21,439",""]]}],
 faq:[["What happens if the corpus runs out early?","The tool says so plainly: the month it runs out and the total withdrawn before then."],["Is this the same as an SIP in reverse?","Nearly: an SIP adds money every month, an SWP takes it out. Both compound the balance that remains."]],
 related:["lumpsum-calc","sip-calc","retirement-plan","compound-interest"]
};

TOOL_DOCS["home-loan-eligibility"]={
 lead:"Work out how much home loan your income supports, using the FOIR rule, your existing EMIs, and the rate and tenure you enter.",
 steps:["Enter your monthly income and any existing EMIs.","Enter the interest rate, tenure and FOIR percentage.","Press Run to see the maximum EMI and the loan it supports."],
 tips:["Close a small loan before applying: Rs. 5,000 of existing EMI removes about Rs. 5.8 lakh of eligibility at 8.5% over 20 years.","Eligibility is a ceiling, not a target: borrowing the maximum leaves no room for a rate rise or a bad year."],
 traps:["The 8.5% rate is indicative: your lender's actual rate decides the loan, so check it before relying on the figure.","Banks lend 75-90% of the property value, so the down payment, stamp duty and registration still come from you."],
 cheat:[{t:"Rs. 1 lakh income, 8.5%, 20 years",c:["FOIR","Max EMI","Eligible loan"],r:[["40%","Rs. 40,000","Rs. 46,09,234"],["50%","Rs. 50,000","Rs. 57,61,542"],["60%","Rs. 60,000","Rs. 69,13,850"]]}],
 faq:[["What is FOIR?","Fixed Obligations to Income Ratio: the share of your income banks allow for all EMIs together. 50% is the common ceiling."],["Does a longer tenure raise eligibility?","Yes: the same EMI stretches over more months, so it supports a bigger loan. It also means much more total interest."]],
 related:["emi","mortgage-calc","loan-compare","take-home-salary"]
};

TOOL_DOCS["salary-hike"]={
 lead:"Turn a hike percentage into real numbers: the new monthly pay, the extra per month and per year, and the new annual figure.",
 steps:["Enter your current monthly salary.","Enter the hike percentage.","Press Run to see the new pay and the increase."],
 tips:["Judge a hike against inflation: 10% when prices rise 6% is a 4% real rise.","Compare offers on the new annual figure, not the percentage: 20% of a small base can lose to 10% of a big one."],
 traps:["These are gross figures before tax. A hike that pushes taxable income past Rs. 12 lakh starts attracting tax under the new regime.","A variable-pay hike is not the same as a fixed-pay hike: check which part of pay the percentage applies to."],
 cheat:[{t:"On Rs. 1,00,000 a month",c:["Hike","New monthly pay","Extra a year"],r:[["5%","Rs. 1,05,000","Rs. 60,000"],["10%","Rs. 1,10,000","Rs. 1,20,000"],["20%","Rs. 1,20,000","Rs. 2,40,000"]]}],
 faq:[["Is the new pay before or after tax?","Before tax. The take-home rise is smaller, because a higher salary can mean a higher tax slab."],["What is a good hike?","One that beats inflation by a clear margin. A hike below inflation is a pay cut in real terms."]],
 related:["take-home-salary","budget-503020","percentage","lakh-crore"]
};

TOOL_DOCS["upi-qr"]={
 lead:"Make a QR code anyone can scan with any UPI app to pay you, with your UPI ID, name, and an optional fixed amount and note.",
 steps:["Enter your UPI ID, like yourname@example, and the payee name.","Add an amount only if the payment is fixed, and a note if you want one.","Press Run: the QR appears, ready to print or share."],
 tips:["Leave the amount blank for open payments, like a shop counter: the payer types the amount.","Print it and stick it at the counter: one code works with GPay, PhonePe, Paytm and BHIM."],
 traps:["Double-check the UPI ID before printing: payments to a wrong ID go to the wrong person.","The code is built in this tab. Your UPI ID never leaves your device."],
 cheat:[{t:"The payload",c:["Field","What it carries",""],r:[["pa","Your UPI ID",""],["pn","Payee name",""],["am","Amount, only if fixed",""],["tn","Note, only if given",""],["cu","INR",""]]}],
 faq:[["Does this need a bank account link?","No. The QR only carries your UPI ID: the payer's app handles the payment, and your bank handles the credit."],["Can I set a fixed amount?","Yes. Enter the amount and the payer cannot change it. Leave it blank and the payer types the amount."]],
 related:["qr-code","wifi-qr","expense-splitter","cash-counter"]
};

TOOL_DOCS["take-home-salary"]={
 lead:"Work out monthly take-home pay under the new income-tax regime for FY 2026-27, with every slab, the rebate and the cess shown.",
 steps:["Enter your annual gross salary.","Press Run to see the standard deduction, taxable income, slab tax, rebate, cess and monthly take-home."],
 tips:["Compare jobs on take-home pay, not CTC: CTC includes EPF, gratuity and benefits you never see monthly.","A gross salary up to Rs. 12.75 lakh pays no tax under the new regime, after the Rs. 75,000 standard deduction and the rebate."],
 traps:["Old-regime deductions like 80C and HRA are NOT applied here: the new regime does not allow them.","EPF, professional tax and labour welfare fund are not deducted in this figure, so your payslip take-home will be lower."],
 cheat:[{t:"New regime slabs, FY 2026-27",c:["Taxable income","Rate",""],r:[["Up to Rs. 4,00,000","Nil",""],["Rs. 4,00,001 - Rs. 8,00,000","5%",""],["Rs. 8,00,001 - Rs. 12,00,000","10%",""],["Rs. 12,00,001 - Rs. 16,00,000","15%",""],["Rs. 16,00,001 - Rs. 20,00,000","20%",""],["Rs. 20,00,001 - Rs. 24,00,000","25%",""],["Above Rs. 24,00,000","30%",""]]}],
 faq:[["What is the rebate?","A resident with taxable income up to Rs. 12 lakh gets a rebate of up to Rs. 60,000, so the tax is nil. Just above Rs. 12 lakh, marginal relief caps the tax at the amount above Rs. 12 lakh."],["Is this for FY 2026-27 only?","Yes. Slabs are set by the Finance Act each year: verify them before acting on a figure."]],
 related:["salary-hike","budget-503020","emi","lumpsum-calc"]
};

TOOL_DOCS["loan-compare"]={
 lead:"Compare two loan offers side by side on the number that matters: total interest, not the monthly EMI.",
 steps:["Enter the amount, rate and tenure for loan A.","Enter the same three numbers for loan B.","Press Run to see each EMI and total interest, and which loan costs less."],
 tips:["A lower EMI usually just means a longer tenure and more interest: always compare the total interest.","Add processing fees to each total before you decide: a cheaper rate with a big fee can still lose."],
 traps:["The EMIs can differ by a few hundred rupees while the interest differs by thousands: the EMI hides the difference.","A slightly dearer loan that allows free prepayment can end up cheaper than a cheap loan that charges for it."],
 cheat:[{t:"Rs. 10 lakh, 5 years",c:["Offer","EMI","Total interest"],r:[["A: 9%","Rs. 20,758","Rs. 2,45,501"],["B: 8.5%","Rs. 20,517","Rs. 2,30,992"],["A at 9%, 7 years","Rs. 16,089","Rs. 3,51,483"]]}],
 faq:[["Why compare total interest instead of EMI?","Because the EMI is set by the tenure as much as the rate. Two loans with nearly the same EMI can differ by tens of thousands in interest."],["What is not included?","Processing fees, insurance bundling and foreclosure charges. Add them to the total before you sign."]],
 related:["emi","loan-payoff","mortgage-calc","home-loan-eligibility"]
};

TOOL_DOCS["expense-tracker"]={
 lead:"Log everyday spending and watch the total build up: by category, by month, stored in this browser only.",
 steps:["Enter what you spent on, the amount and a category.","Press Add expense: the entry joins the list and the totals update.","Delete a single entry with the x beside it, or clear everything with Clear all."],
 tips:["Log spending the same day: a week's worth of receipts entered on Sunday is a week's worth of guessing.","Check the biggest category first: that is where a small change saves the most."],
 traps:["Entries live in this browser only. Clearing browser data clears the log, and entries do not sync to another device.","This tracks spending only. It does not read your bank account or import statements."],
 cheat:[{t:"What it keeps",c:["Field","Why it matters",""],r:[["Description","What the money went on",""],["Amount","How much, in rupees",""],["Category","Where the total builds up",""],["Date","Which month it counts in",""]]}],
 faq:[["Where are my expenses stored?","In this browser only, using localStorage on your device. No account, nothing is uploaded."],["Can I get my entries back on another device?","No. The log stays in this browser, so export or note down anything you need to keep."]],
 related:["budget-503020","expense-splitter","cc-payoff","savings-goal"]
};
