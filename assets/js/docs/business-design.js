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
  ["GST Calculator or VAT Calculator, which one do I need?","Use this tool for Indian GST at one of its four built-in rates when you also want the CGST and SGST halves. Use the VAT calculator for any other rate, or when you only need one direction, net to gross or gross to net."]],
 related:["gst-invoice","vat-calc","invoice-gen","gst-filing"],
 compare:[["Stackpile vs Calculator.net","vs-calculator-net"]]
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
  ["GST Invoice, Invoice Generator or GST Filing Prep?","Use GST Invoice for a formal Indian tax invoice with GSTIN checks and the correct tax head. Use Invoice Generator for quotes, receipts and purchase orders in other currencies. Use GST Filing Prep to summarise many invoices before filing."]],
 related:["gst-calc","gst-filing","invoice-gen","proforma-invoice","upi-qr"]
};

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
 lead:"Run a point-of-sale billing counter in your browser: catalogue with categories, search and stock, cart with steppers and discounts, Cash, UPI, Card and split payments, hold and resume, thermal and A4 receipts, history, day totals and reports.",
 steps:["In the Catalogue tab, replace the fictional starter products with your own: name, category, SKU, price, GST rate and stock if you track it.","On the Bill tab, tap products to add them, or search by name or SKU and press Enter on an exact SKU.","Adjust quantities with the steppers, set line discounts and a bill discount, and add customer details if needed.","Enter Cash, UPI or Card amounts (split across modes if needed), or use an Exact button. Change due is shown before you complete.","Complete the bill, then print the receipt on 58mm, 80mm or A4 paper, or download the receipt PDF.","Check History and day totals for reprint, void, payment split and tax reports."],
 tips:["Worked example: two masala dosas at 120 and one water at 20 less 10 percent line discount give a subtotal of 258 with prices including GST. A 10 percent bill discount takes off 25.80 and rounding settles the total at 232.",
  "Set the tax-inclusive switch to match your price list. With it on, GST is backed out of the price for the CGST and SGST split; with it off, GST is added on top. The totals line states which mode is active.",
  "Hold a bill when a customer steps away, serve the next person, then resume it from the Held bills list. Held bills survive only if saving is on or you download a backup."],
 traps:["Symptom: Complete bill is disabled. Cause: the bill is empty, or payment entered so far is short of the total. Fix: add a product and complete the payment; the button title and payment line name the shortfall.",
  "Symptom: a product cannot be added. Cause: its tracked stock has reached zero. Fix: restock it in the Catalogue tab, or clear the stock field if you do not track that item.",
  "Symptom: totals look higher than the shelf price. Cause: the tax-inclusive switch is off, so GST is being added on top of catalogue prices. Fix: turn it on in Settings if your prices already include GST.",
  "Symptom: catalogue and history vanished after a refresh. Cause: saving is off by default. Fix: turn on Remember on this device in Settings, or keep a backup JSON and restore it."],
 cheat:[{t:"Bill maths",c:["Item","Formula"],r:[["Line amount","Qty x Price x (1 - line discount / 100)"],["Taxable, inclusive prices","Amount / (1 + rate / 100)"],["Taxable, exclusive prices","Amount, with tax added on top"],["CGST and SGST","Each half of the line tax"],["Total","Subtotal less bill discount, rounded to the rupee"]]},
  {t:"Receipts and reports",c:["Output","Use"],r:[["Thermal 58mm or 80mm","Counter receipt printers"],["A4","Full-page receipt or PDF"],["Day report CSV","Sales, tax, payment split and bill list"],["Backup JSON","Move catalogue and history between devices"]]}],
 faq:[["Can one bill mix GST rates and discounts?","Yes. Each product carries its own rate, each cart line can carry its own discount, and a bill discount applies on top. The receipt and day report break tax down by rate."],
  ["How do split payments and change work?","Enter the amount taken by each mode. The payment line shows what is still due, or the change to return when cash overpays. A bill can only complete once payment covers the total."],
  ["What happens when a bill is voided?","It stays in history marked VOID, leaves the day totals, and tracked stock comes back. Voiding is for genuine mistakes; the record is kept rather than deleted."],
  ["Is my shop data uploaded or saved?","Nothing is uploaded. Saving is off by default; turn on Remember on this device to keep catalogue, settings, held bills and history in this browser, removable with the clear button or Settings Clear data."],
  ["POS Bill or GST Invoice Generator?","Use POS Bill for fast counter sales and receipts. Use the GST Invoice Generator when a customer needs a formal tax invoice with buyer GSTIN, place of supply and the full tax summary."]],
 related:["receipt-gen","gst-invoice","gst-calc","invoice-gen","upi-qr"]
};

TOOL_DOCS["gst-filing"]={
 lead:"Prepare GST filing data in an editable review table: import invoices from CSV, JSON, pasted lines or OCR, catch duplicates, GSTIN checksum errors and tax-maths mismatches, then export GSTR-1 style B2B and B2C sheets and a GSTR-3B style summary. Prep only, verify before filing.",
 steps:["Enter your seller GSTIN (checksum-checked) and the return period.","Add invoices: type rows, import a CSV or JSON file, paste Invoice | Buyer GSTIN | Taxable | Rate lines, or extract a draft row from an invoice image with OCR.","Review the table. Flagged rows name the exact problem: duplicate, bad GSTIN checksum, tax that does not match the rate, wrong tax head, or invoice value that is not taxable plus tax.","Use Fill tax split from rate if CGST, SGST and IGST columns are empty, then check them against the actual invoices.","Export the Excel workbook (B2B, B2C and 3B sheets), individual CSVs, or a JSON backup.","Verify every figure against your books and the GST portal before filing."],
 tips:["Worked example: the fictional demo has an inter-state B2B invoice at 50,000 taxable and 18 percent IGST 9,000, a same-state B2B invoice at 20,000 with CGST and SGST 1,800 each, and a B2C sale at 1,200 and 5 percent. Taxable totals 71,200 and tax 12,660.",
  "Import CSV with clear headers (Invoice number, Date, Buyer, GSTIN, Place of supply, Taxable, Rate, CGST, SGST, IGST, Invoice value) and the columns map themselves. A place of supply written as a state name or a two-digit code both work.",
  "OCR is a draft, not a reading you can file from. It pulls the GSTIN, invoice number, largest amount and rate it can find, and the review checks then test those values like any typed row."],
 traps:["Symptom: a row is flagged as a possible duplicate. Cause: another row has the same invoice number and buyer GSTIN. Fix: check whether the invoice was imported twice or genuinely reissued, then delete or renumber.",
  "Symptom: tax charged does not match the rate. Cause: the CGST, SGST and IGST columns do not add up to rate percent of taxable value, often because invoice value including tax was entered as taxable. Fix: enter taxable value before tax, or use Fill tax split from rate and verify.",
  "Symptom: the wrong tax head is flagged. Cause: place of supply and your state imply IGST but CGST and SGST were entered, or the reverse. Fix: correct the place of supply if it is wrong; otherwise move the tax to the right head.",
  "Symptom: export buttons are disabled. Cause: the table has no invoice rows yet. Fix: add, import or paste at least one invoice."],
 cheat:[{t:"Checks run on every row",c:["Check","Rule"],r:[["Duplicate","Same invoice number and buyer GSTIN as an earlier row"],["GSTIN","Format, state code and mod-36 check character"],["Tax maths","CGST plus SGST plus IGST equals rate percent of taxable, within 1 rupee"],["Tax head","Same state means CGST plus SGST, different state means IGST"],["Invoice value","Taxable plus tax, within 1 rupee"]]},
  {t:"Exports",c:["File","Contents"],r:[["Excel workbook","GSTR-1 B2B sheet, B2C sheet, GSTR-3B summary sheet"],["B2B and B2C CSV","One row per invoice with place of supply and tax heads"],["3B summary CSV","3.1(a) outward taxable supplies with rate-wise split"],["JSON backup","Rows and settings, restorable in this tool"]]}],
 faq:[["Does this file my GSTR-1 or GSTR-3B?","No. It is a preparation aid with no portal connection. It checks and summarises the rows you enter and exports sheets you can reconcile against your books; filing itself happens on the official GST portal."],
  ["Which rate should each row carry?","The rate actually charged on that invoice. The tool never decides rates or rules for you; it only tests whether the tax columns match the rate you selected. Confirm slabs on the official portal."],
  ["How are B2B and B2C decided?","A row with a buyer GSTIN counts as B2B; a blank GSTIN or URD counts as B2C. The GSTIN is also checksum-checked, so a mistyped B2B GSTIN is flagged rather than silently accepted."],
  ["Is my invoice data uploaded or stored?","No. Rows live in the tab only, OCR runs on your device, and closing the tab discards everything. Download the JSON backup if you want to resume later."],
  ["GST Filing Prep or GST Invoice Generator?","Create individual tax invoices with the GST Invoice Generator. Bring the finished invoices here at period end to review, de-duplicate and summarise them before filing."]],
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
