"use strict";
/* Curated tool docs: Civil & Construction Wave 1 (13 Dec 2026).
   Preliminary estimation only - not structural design. Rates are user-entered;
   no market rate is supplied. IS references stated per tool. */
var TOOL_DOCS=window.TOOL_DOCS||{};

TOOL_DOCS["civil-concrete-quantity"]={
 "lead": "Nominal-mix concrete quantity: cement bags, sand and aggregate for a slab, beam or footing volume, with wastage and your own rates. IS 456 nominal proportions; preliminary estimate only.",
 "steps": [
  "Enter the dimensions/values in the units labelled on each field.",
  "Set wastage/allowance to your site practice; leave rate fields at 0 if you only want quantities.",
  "Press Run and read the formula line first, then the quantity lines.",
  "Check the worked example below against your inputs before ordering anything."
 ],
 "tips": [
  "Worked example: 10 m x 10 m x 0.15 m M20 slab, 0% wastage: wet 15 m3, dry 23.10 m3, cement 120.96 bags, sand 6.30 m3, aggregate 12.60 m3.",
  "Formula: Dry volume = wet x 1.54; split by mix parts; bags = cement m3 x 1440 / 50.",
  "Rates are yours. This tool supplies no market rate; a cost line appears only for rates you type in."
 ],
 "traps": [
  "Symptom: quantity looks double. Cause: both sides/floors counted twice, or openings not deducted. Fix: re-check the area/volume inputs against the drawing.",
  "Symptom: total cost is missing. Cause: rate fields left at 0. Fix: enter your contractor/supplier rate; Stackpile will not invent one.",
  "Symptom: site quantity differs. Cause: wastage, bulking, lap or coverage assumptions differ from your site. Fix: adjust the assumption fields and verify with your engineer."
 ],
 "cheat": [
  {
   "t": "Formula and worked example",
   "c": [
    "Item",
    "Value"
   ],
   "r": [
    [
     "Formula",
     "Dry volume = wet x 1.54; split by mix parts; bags = cement m3 x 1440 / 50."
    ],
    [
     "Worked example",
     "10 m x 10 m x 0.15 m M20 slab, 0% wastage: wet 15 m3, dry 23.10 m3, cement 120.96 bags, sand 6.30 m3, aggregate 12.60 m3."
    ]
   ]
  },
  {
   "t": "Before you order",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Drawing dimensions",
     "Estimation follows the drawing, not the other way round"
    ],
    [
     "Wastage allowance",
     "Cutting, breakage and laps are site-specific"
    ],
    [
     "Your rates",
     "No market rate is supplied or implied"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is this a structural design?",
   "No. It is a preliminary quantity estimate. Structural design, mix design and detailing must come from a licensed engineer using current IS codes and your drawings."
  ],
  [
   "Where do rates come from?",
   "Only from you. Rate fields start at 0 and cost lines appear only for rates you enter, so no stale or invented market rate can slip into an estimate."
  ],
  [
   "Which IS references apply?",
   "The tool output states its references and assumptions (for example IS 456 nominal mixes and lap/development clauses, IS 1200 measurement, IS 1786/2502 for steel). Confirm the current code edition for your contract."
  ],
  [
   "Can I use feet instead of metres?",
   "Civil tools here use metres/mm as labelled, except plot/land tools which offer feet. Convert first if your drawing is in feet: 1 ft = 0.3048 m."
  ],
  [
   "What should I check before ordering?",
   "Re-measure from the drawing, confirm wastage and laps with your site team, and get supplier quotes in writing. See related tools: [[tool:civil-pcc-quantity]] [[tool:civil-rebar-weight]] [[tool:civil-house-cost]]."
  ]
 ],
 "related": [
  "civil-pcc-quantity",
  "civil-rebar-weight",
  "civil-house-cost"
 ],
 "limits": [
  "Preliminary estimation only, not structural design.",
  "No market rates are supplied; costs use only rates you enter."
 ],
 "updated": "2026-12-13"
};

TOOL_DOCS["civil-brick-masonry"]={
 "lead": "Bricks, mortar cement and sand for a wall, with openings, mortar ratio, wastage and your own rates. Preliminary estimate only.",
 "steps": [
  "Enter the dimensions/values in the units labelled on each field.",
  "Set wastage/allowance to your site practice; leave rate fields at 0 if you only want quantities.",
  "Press Run and read the formula line first, then the quantity lines.",
  "Check the worked example below against your inputs before ordering anything."
 ],
 "tips": [
  "Worked example: 10 m x 3 m x 0.23 m wall, no openings, 1:6 mortar, 0% wastage: volume 6.90 m3, 3450 bricks, cement 8.51 bags, sand 1.77 m3.",
  "Formula: Bricks = wall m3 / 0.002; mortar dry = wet mortar x 1.30, split by ratio.",
  "Rates are yours. This tool supplies no market rate; a cost line appears only for rates you type in."
 ],
 "traps": [
  "Symptom: quantity looks double. Cause: both sides/floors counted twice, or openings not deducted. Fix: re-check the area/volume inputs against the drawing.",
  "Symptom: total cost is missing. Cause: rate fields left at 0. Fix: enter your contractor/supplier rate; Stackpile will not invent one.",
  "Symptom: site quantity differs. Cause: wastage, bulking, lap or coverage assumptions differ from your site. Fix: adjust the assumption fields and verify with your engineer."
 ],
 "cheat": [
  {
   "t": "Formula and worked example",
   "c": [
    "Item",
    "Value"
   ],
   "r": [
    [
     "Formula",
     "Bricks = wall m3 / 0.002; mortar dry = wet mortar x 1.30, split by ratio."
    ],
    [
     "Worked example",
     "10 m x 3 m x 0.23 m wall, no openings, 1:6 mortar, 0% wastage: volume 6.90 m3, 3450 bricks, cement 8.51 bags, sand 1.77 m3."
    ]
   ]
  },
  {
   "t": "Before you order",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Drawing dimensions",
     "Estimation follows the drawing, not the other way round"
    ],
    [
     "Wastage allowance",
     "Cutting, breakage and laps are site-specific"
    ],
    [
     "Your rates",
     "No market rate is supplied or implied"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is this a structural design?",
   "No. It is a preliminary quantity estimate. Structural design, mix design and detailing must come from a licensed engineer using current IS codes and your drawings."
  ],
  [
   "Where do rates come from?",
   "Only from you. Rate fields start at 0 and cost lines appear only for rates you enter, so no stale or invented market rate can slip into an estimate."
  ],
  [
   "Which IS references apply?",
   "The tool output states its references and assumptions (for example IS 456 nominal mixes and lap/development clauses, IS 1200 measurement, IS 1786/2502 for steel). Confirm the current code edition for your contract."
  ],
  [
   "Can I use feet instead of metres?",
   "Civil tools here use metres/mm as labelled, except plot/land tools which offer feet. Convert first if your drawing is in feet: 1 ft = 0.3048 m."
  ],
  [
   "What should I check before ordering?",
   "Re-measure from the drawing, confirm wastage and laps with your site team, and get supplier quotes in writing. See related tools: [[tool:civil-plaster-quantity]] [[tool:civil-concrete-quantity]] [[tool:civil-paint-quantity]]."
  ]
 ],
 "related": [
  "civil-plaster-quantity",
  "civil-concrete-quantity",
  "civil-paint-quantity"
 ],
 "limits": [
  "Preliminary estimation only, not structural design.",
  "No market rates are supplied; costs use only rates you enter."
 ],
 "updated": "2026-12-13"
};

TOOL_DOCS["civil-plaster-quantity"]={
 "lead": "Cement bags and sand for wall/ceiling plaster by area, thickness and mortar ratio, with wastage and your own rates.",
 "steps": [
  "Enter the dimensions/values in the units labelled on each field.",
  "Set wastage/allowance to your site practice; leave rate fields at 0 if you only want quantities.",
  "Press Run and read the formula line first, then the quantity lines.",
  "Check the worked example below against your inputs before ordering anything."
 ],
 "tips": [
  "Worked example: 100 m2 at 12 mm, 1:6, 0% wastage: wet mortar 1.20 m3, dry 1.56 m3, cement 6.42 bags, sand 1.34 m3.",
  "Formula: Wet = area x thickness; dry = wet x 1.30; split by mortar ratio.",
  "Rates are yours. This tool supplies no market rate; a cost line appears only for rates you type in."
 ],
 "traps": [
  "Symptom: quantity looks double. Cause: both sides/floors counted twice, or openings not deducted. Fix: re-check the area/volume inputs against the drawing.",
  "Symptom: total cost is missing. Cause: rate fields left at 0. Fix: enter your contractor/supplier rate; Stackpile will not invent one.",
  "Symptom: site quantity differs. Cause: wastage, bulking, lap or coverage assumptions differ from your site. Fix: adjust the assumption fields and verify with your engineer."
 ],
 "cheat": [
  {
   "t": "Formula and worked example",
   "c": [
    "Item",
    "Value"
   ],
   "r": [
    [
     "Formula",
     "Wet = area x thickness; dry = wet x 1.30; split by mortar ratio."
    ],
    [
     "Worked example",
     "100 m2 at 12 mm, 1:6, 0% wastage: wet mortar 1.20 m3, dry 1.56 m3, cement 6.42 bags, sand 1.34 m3."
    ]
   ]
  },
  {
   "t": "Before you order",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Drawing dimensions",
     "Estimation follows the drawing, not the other way round"
    ],
    [
     "Wastage allowance",
     "Cutting, breakage and laps are site-specific"
    ],
    [
     "Your rates",
     "No market rate is supplied or implied"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is this a structural design?",
   "No. It is a preliminary quantity estimate. Structural design, mix design and detailing must come from a licensed engineer using current IS codes and your drawings."
  ],
  [
   "Where do rates come from?",
   "Only from you. Rate fields start at 0 and cost lines appear only for rates you enter, so no stale or invented market rate can slip into an estimate."
  ],
  [
   "Which IS references apply?",
   "The tool output states its references and assumptions (for example IS 456 nominal mixes and lap/development clauses, IS 1200 measurement, IS 1786/2502 for steel). Confirm the current code edition for your contract."
  ],
  [
   "Can I use feet instead of metres?",
   "Civil tools here use metres/mm as labelled, except plot/land tools which offer feet. Convert first if your drawing is in feet: 1 ft = 0.3048 m."
  ],
  [
   "What should I check before ordering?",
   "Re-measure from the drawing, confirm wastage and laps with your site team, and get supplier quotes in writing. See related tools: [[tool:civil-brick-masonry]] [[tool:civil-paint-quantity]] [[tool:civil-tiles-flooring]]."
  ]
 ],
 "related": [
  "civil-brick-masonry",
  "civil-paint-quantity",
  "civil-tiles-flooring"
 ],
 "limits": [
  "Preliminary estimation only, not structural design.",
  "No market rates are supplied; costs use only rates you enter."
 ],
 "updated": "2026-12-13"
};

TOOL_DOCS["civil-tiles-flooring"]={
 "lead": "Floor/wall tiles and boxes to order from room size, tile size, wastage and tiles per box, with your own box rate.",
 "steps": [
  "Enter the dimensions/values in the units labelled on each field.",
  "Set wastage/allowance to your site practice; leave rate fields at 0 if you only want quantities.",
  "Press Run and read the formula line first, then the quantity lines.",
  "Check the worked example below against your inputs before ordering anything."
 ],
 "tips": [
  "Worked example: 5 m x 4 m room, 600x600 mm tiles, 10% wastage, 4 per box: 62 tiles, 16 boxes.",
  "Formula: Tiles = area / tile area x (1 + wastage), rounded up to whole boxes.",
  "Rates are yours. This tool supplies no market rate; a cost line appears only for rates you type in."
 ],
 "traps": [
  "Symptom: quantity looks double. Cause: both sides/floors counted twice, or openings not deducted. Fix: re-check the area/volume inputs against the drawing.",
  "Symptom: total cost is missing. Cause: rate fields left at 0. Fix: enter your contractor/supplier rate; Stackpile will not invent one.",
  "Symptom: site quantity differs. Cause: wastage, bulking, lap or coverage assumptions differ from your site. Fix: adjust the assumption fields and verify with your engineer."
 ],
 "cheat": [
  {
   "t": "Formula and worked example",
   "c": [
    "Item",
    "Value"
   ],
   "r": [
    [
     "Formula",
     "Tiles = area / tile area x (1 + wastage), rounded up to whole boxes."
    ],
    [
     "Worked example",
     "5 m x 4 m room, 600x600 mm tiles, 10% wastage, 4 per box: 62 tiles, 16 boxes."
    ]
   ]
  },
  {
   "t": "Before you order",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Drawing dimensions",
     "Estimation follows the drawing, not the other way round"
    ],
    [
     "Wastage allowance",
     "Cutting, breakage and laps are site-specific"
    ],
    [
     "Your rates",
     "No market rate is supplied or implied"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is this a structural design?",
   "No. It is a preliminary quantity estimate. Structural design, mix design and detailing must come from a licensed engineer using current IS codes and your drawings."
  ],
  [
   "Where do rates come from?",
   "Only from you. Rate fields start at 0 and cost lines appear only for rates you enter, so no stale or invented market rate can slip into an estimate."
  ],
  [
   "Which IS references apply?",
   "The tool output states its references and assumptions (for example IS 456 nominal mixes and lap/development clauses, IS 1200 measurement, IS 1786/2502 for steel). Confirm the current code edition for your contract."
  ],
  [
   "Can I use feet instead of metres?",
   "Civil tools here use metres/mm as labelled, except plot/land tools which offer feet. Convert first if your drawing is in feet: 1 ft = 0.3048 m."
  ],
  [
   "What should I check before ordering?",
   "Re-measure from the drawing, confirm wastage and laps with your site team, and get supplier quotes in writing. See related tools: [[tool:civil-paint-quantity]] [[tool:civil-plaster-quantity]] [[tool:civil-plot-area]]."
  ]
 ],
 "related": [
  "civil-paint-quantity",
  "civil-plaster-quantity",
  "civil-plot-area"
 ],
 "limits": [
  "Preliminary estimation only, not structural design.",
  "No market rates are supplied; costs use only rates you enter."
 ],
 "updated": "2026-12-13"
};

TOOL_DOCS["civil-paint-quantity"]={
 "lead": "Paint litres, primer and putty from wall area, coats and the coverage printed on your product, with your own rates.",
 "steps": [
  "Enter the dimensions/values in the units labelled on each field.",
  "Set wastage/allowance to your site practice; leave rate fields at 0 if you only want quantities.",
  "Press Run and read the formula line first, then the quantity lines.",
  "Check the worked example below against your inputs before ordering anything."
 ],
 "tips": [
  "Worked example: 100 m2 less 10 m2 openings, 2 coats at 10 m2/L/coat: 18.0 litres.",
  "Formula: Litres = net area x coats / coverage.",
  "Rates are yours. This tool supplies no market rate; a cost line appears only for rates you type in."
 ],
 "traps": [
  "Symptom: quantity looks double. Cause: both sides/floors counted twice, or openings not deducted. Fix: re-check the area/volume inputs against the drawing.",
  "Symptom: total cost is missing. Cause: rate fields left at 0. Fix: enter your contractor/supplier rate; Stackpile will not invent one.",
  "Symptom: site quantity differs. Cause: wastage, bulking, lap or coverage assumptions differ from your site. Fix: adjust the assumption fields and verify with your engineer."
 ],
 "cheat": [
  {
   "t": "Formula and worked example",
   "c": [
    "Item",
    "Value"
   ],
   "r": [
    [
     "Formula",
     "Litres = net area x coats / coverage."
    ],
    [
     "Worked example",
     "100 m2 less 10 m2 openings, 2 coats at 10 m2/L/coat: 18.0 litres."
    ]
   ]
  },
  {
   "t": "Before you order",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Drawing dimensions",
     "Estimation follows the drawing, not the other way round"
    ],
    [
     "Wastage allowance",
     "Cutting, breakage and laps are site-specific"
    ],
    [
     "Your rates",
     "No market rate is supplied or implied"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is this a structural design?",
   "No. It is a preliminary quantity estimate. Structural design, mix design and detailing must come from a licensed engineer using current IS codes and your drawings."
  ],
  [
   "Where do rates come from?",
   "Only from you. Rate fields start at 0 and cost lines appear only for rates you enter, so no stale or invented market rate can slip into an estimate."
  ],
  [
   "Which IS references apply?",
   "The tool output states its references and assumptions (for example IS 456 nominal mixes and lap/development clauses, IS 1200 measurement, IS 1786/2502 for steel). Confirm the current code edition for your contract."
  ],
  [
   "Can I use feet instead of metres?",
   "Civil tools here use metres/mm as labelled, except plot/land tools which offer feet. Convert first if your drawing is in feet: 1 ft = 0.3048 m."
  ],
  [
   "What should I check before ordering?",
   "Re-measure from the drawing, confirm wastage and laps with your site team, and get supplier quotes in writing. See related tools: [[tool:civil-plaster-quantity]] [[tool:civil-tiles-flooring]] [[tool:civil-brick-masonry]]."
  ]
 ],
 "related": [
  "civil-plaster-quantity",
  "civil-tiles-flooring",
  "civil-brick-masonry"
 ],
 "limits": [
  "Preliminary estimation only, not structural design.",
  "No market rates are supplied; costs use only rates you enter."
 ],
 "updated": "2026-12-13"
};

TOOL_DOCS["civil-excavation"]={
 "lead": "Bank volume, loose volume after bulking and truck loads for a pit, trench or footing excavation.",
 "steps": [
  "Enter the dimensions/values in the units labelled on each field.",
  "Set wastage/allowance to your site practice; leave rate fields at 0 if you only want quantities.",
  "Press Run and read the formula line first, then the quantity lines.",
  "Check the worked example below against your inputs before ordering anything."
 ],
 "tips": [
  "Worked example: 10 m x 5 m x 1.5 m, 25% bulking, 6 m3 truck: bank 75 m3, loose 93.75 m3, 16 loads.",
  "Formula: Bank = L x W x D; loose = bank x (1 + bulking).",
  "Rates are yours. This tool supplies no market rate; a cost line appears only for rates you type in."
 ],
 "traps": [
  "Symptom: quantity looks double. Cause: both sides/floors counted twice, or openings not deducted. Fix: re-check the area/volume inputs against the drawing.",
  "Symptom: total cost is missing. Cause: rate fields left at 0. Fix: enter your contractor/supplier rate; Stackpile will not invent one.",
  "Symptom: site quantity differs. Cause: wastage, bulking, lap or coverage assumptions differ from your site. Fix: adjust the assumption fields and verify with your engineer."
 ],
 "cheat": [
  {
   "t": "Formula and worked example",
   "c": [
    "Item",
    "Value"
   ],
   "r": [
    [
     "Formula",
     "Bank = L x W x D; loose = bank x (1 + bulking)."
    ],
    [
     "Worked example",
     "10 m x 5 m x 1.5 m, 25% bulking, 6 m3 truck: bank 75 m3, loose 93.75 m3, 16 loads."
    ]
   ]
  },
  {
   "t": "Before you order",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Drawing dimensions",
     "Estimation follows the drawing, not the other way round"
    ],
    [
     "Wastage allowance",
     "Cutting, breakage and laps are site-specific"
    ],
    [
     "Your rates",
     "No market rate is supplied or implied"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is this a structural design?",
   "No. It is a preliminary quantity estimate. Structural design, mix design and detailing must come from a licensed engineer using current IS codes and your drawings."
  ],
  [
   "Where do rates come from?",
   "Only from you. Rate fields start at 0 and cost lines appear only for rates you enter, so no stale or invented market rate can slip into an estimate."
  ],
  [
   "Which IS references apply?",
   "The tool output states its references and assumptions (for example IS 456 nominal mixes and lap/development clauses, IS 1200 measurement, IS 1786/2502 for steel). Confirm the current code edition for your contract."
  ],
  [
   "Can I use feet instead of metres?",
   "Civil tools here use metres/mm as labelled, except plot/land tools which offer feet. Convert first if your drawing is in feet: 1 ft = 0.3048 m."
  ],
  [
   "What should I check before ordering?",
   "Re-measure from the drawing, confirm wastage and laps with your site team, and get supplier quotes in writing. See related tools: [[tool:civil-pcc-quantity]] [[tool:civil-concrete-quantity]] [[tool:civil-plot-area]]."
  ]
 ],
 "related": [
  "civil-pcc-quantity",
  "civil-concrete-quantity",
  "civil-plot-area"
 ],
 "limits": [
  "Preliminary estimation only, not structural design.",
  "No market rates are supplied; costs use only rates you enter."
 ],
 "updated": "2026-12-13"
};

TOOL_DOCS["civil-pcc-quantity"]={
 "lead": "Cement, sand and aggregate for PCC bedding/levelling concrete (M7.5/M10/M15 nominal mixes), with wastage and your rates.",
 "steps": [
  "Enter the dimensions/values in the units labelled on each field.",
  "Set wastage/allowance to your site practice; leave rate fields at 0 if you only want quantities.",
  "Press Run and read the formula line first, then the quantity lines.",
  "Check the worked example below against your inputs before ordering anything."
 ],
 "tips": [
  "Worked example: 10 m x 10 m x 0.10 m M10 PCC, 0% wastage: wet 10 m3, cement 44.35 bags, sand 4.62 m3, aggregate 9.24 m3.",
  "Formula: Dry = wet x 1.54; split by nominal mix parts.",
  "Rates are yours. This tool supplies no market rate; a cost line appears only for rates you type in."
 ],
 "traps": [
  "Symptom: quantity looks double. Cause: both sides/floors counted twice, or openings not deducted. Fix: re-check the area/volume inputs against the drawing.",
  "Symptom: total cost is missing. Cause: rate fields left at 0. Fix: enter your contractor/supplier rate; Stackpile will not invent one.",
  "Symptom: site quantity differs. Cause: wastage, bulking, lap or coverage assumptions differ from your site. Fix: adjust the assumption fields and verify with your engineer."
 ],
 "cheat": [
  {
   "t": "Formula and worked example",
   "c": [
    "Item",
    "Value"
   ],
   "r": [
    [
     "Formula",
     "Dry = wet x 1.54; split by nominal mix parts."
    ],
    [
     "Worked example",
     "10 m x 10 m x 0.10 m M10 PCC, 0% wastage: wet 10 m3, cement 44.35 bags, sand 4.62 m3, aggregate 9.24 m3."
    ]
   ]
  },
  {
   "t": "Before you order",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Drawing dimensions",
     "Estimation follows the drawing, not the other way round"
    ],
    [
     "Wastage allowance",
     "Cutting, breakage and laps are site-specific"
    ],
    [
     "Your rates",
     "No market rate is supplied or implied"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is this a structural design?",
   "No. It is a preliminary quantity estimate. Structural design, mix design and detailing must come from a licensed engineer using current IS codes and your drawings."
  ],
  [
   "Where do rates come from?",
   "Only from you. Rate fields start at 0 and cost lines appear only for rates you enter, so no stale or invented market rate can slip into an estimate."
  ],
  [
   "Which IS references apply?",
   "The tool output states its references and assumptions (for example IS 456 nominal mixes and lap/development clauses, IS 1200 measurement, IS 1786/2502 for steel). Confirm the current code edition for your contract."
  ],
  [
   "Can I use feet instead of metres?",
   "Civil tools here use metres/mm as labelled, except plot/land tools which offer feet. Convert first if your drawing is in feet: 1 ft = 0.3048 m."
  ],
  [
   "What should I check before ordering?",
   "Re-measure from the drawing, confirm wastage and laps with your site team, and get supplier quotes in writing. See related tools: [[tool:civil-concrete-quantity]] [[tool:civil-excavation]] [[tool:civil-brick-masonry]]."
  ]
 ],
 "related": [
  "civil-concrete-quantity",
  "civil-excavation",
  "civil-brick-masonry"
 ],
 "limits": [
  "Preliminary estimation only, not structural design.",
  "No market rates are supplied; costs use only rates you enter."
 ],
 "updated": "2026-12-13"
};

TOOL_DOCS["civil-house-cost"]={
 "lead": "Budget estimate from built-up area and YOUR rate per sq ft, with contingency and GST you enter. No market rate is supplied or implied.",
 "steps": [
  "Enter the dimensions/values in the units labelled on each field.",
  "Set wastage/allowance to your site practice; leave rate fields at 0 if you only want quantities.",
  "Press Run and read the formula line first, then the quantity lines.",
  "Check the worked example below against your inputs before ordering anything."
 ],
 "tips": [
  "Worked example: 1000 sq ft at YOUR entered Rs 2,000/sq ft with 5% contingency: base Rs 20,00,000, total Rs 21,00,000. The Rs 2,000 is an arithmetic example, not a market rate.",
  "Formula: Total = area x your rate x (1 + contingency) x (1 + GST).",
  "Rates are yours. This tool supplies no market rate; a cost line appears only for rates you type in."
 ],
 "traps": [
  "Symptom: quantity looks double. Cause: both sides/floors counted twice, or openings not deducted. Fix: re-check the area/volume inputs against the drawing.",
  "Symptom: total cost is missing. Cause: rate fields left at 0. Fix: enter your contractor/supplier rate; Stackpile will not invent one.",
  "Symptom: site quantity differs. Cause: wastage, bulking, lap or coverage assumptions differ from your site. Fix: adjust the assumption fields and verify with your engineer."
 ],
 "cheat": [
  {
   "t": "Formula and worked example",
   "c": [
    "Item",
    "Value"
   ],
   "r": [
    [
     "Formula",
     "Total = area x your rate x (1 + contingency) x (1 + GST)."
    ],
    [
     "Worked example",
     "1000 sq ft at YOUR entered Rs 2,000/sq ft with 5% contingency: base Rs 20,00,000, total Rs 21,00,000. The Rs 2,000 is an arithmetic example, not a market rate."
    ]
   ]
  },
  {
   "t": "Before you order",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Drawing dimensions",
     "Estimation follows the drawing, not the other way round"
    ],
    [
     "Wastage allowance",
     "Cutting, breakage and laps are site-specific"
    ],
    [
     "Your rates",
     "No market rate is supplied or implied"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is this a structural design?",
   "No. It is a preliminary quantity estimate. Structural design, mix design and detailing must come from a licensed engineer using current IS codes and your drawings."
  ],
  [
   "Where do rates come from?",
   "Only from you. Rate fields start at 0 and cost lines appear only for rates you enter, so no stale or invented market rate can slip into an estimate."
  ],
  [
   "Which IS references apply?",
   "The tool output states its references and assumptions (for example IS 456 nominal mixes and lap/development clauses, IS 1200 measurement, IS 1786/2502 for steel). Confirm the current code edition for your contract."
  ],
  [
   "Can I use feet instead of metres?",
   "Civil tools here use metres/mm as labelled, except plot/land tools which offer feet. Convert first if your drawing is in feet: 1 ft = 0.3048 m."
  ],
  [
   "What should I check before ordering?",
   "Re-measure from the drawing, confirm wastage and laps with your site team, and get supplier quotes in writing. See related tools: [[tool:civil-concrete-quantity]] [[tool:civil-plot-area]] [[tool:civil-brick-masonry]]."
  ]
 ],
 "related": [
  "civil-concrete-quantity",
  "civil-plot-area",
  "civil-brick-masonry"
 ],
 "limits": [
  "Preliminary estimation only, not structural design.",
  "No market rates are supplied; costs use only rates you enter."
 ],
 "updated": "2026-12-13"
};

TOOL_DOCS["civil-rebar-weight"]={
 "lead": "Weight per metre, per bar and total steel quantity from bar diameter, length and count, with your rate per kg.",
 "steps": [
  "Enter the dimensions/values in the units labelled on each field.",
  "Set wastage/allowance to your site practice; leave rate fields at 0 if you only want quantities.",
  "Press Run and read the formula line first, then the quantity lines.",
  "Check the worked example below against your inputs before ordering anything."
 ],
 "tips": [
  "Worked example: 12 mm bar: 0.888 kg/m; one 12 m bar = 10.65 kg.",
  "Formula: kg/m = D x D / 162.2.",
  "Rates are yours. This tool supplies no market rate; a cost line appears only for rates you type in."
 ],
 "traps": [
  "Symptom: quantity looks double. Cause: both sides/floors counted twice, or openings not deducted. Fix: re-check the area/volume inputs against the drawing.",
  "Symptom: total cost is missing. Cause: rate fields left at 0. Fix: enter your contractor/supplier rate; Stackpile will not invent one.",
  "Symptom: site quantity differs. Cause: wastage, bulking, lap or coverage assumptions differ from your site. Fix: adjust the assumption fields and verify with your engineer."
 ],
 "cheat": [
  {
   "t": "Formula and worked example",
   "c": [
    "Item",
    "Value"
   ],
   "r": [
    [
     "Formula",
     "kg/m = D x D / 162.2."
    ],
    [
     "Worked example",
     "12 mm bar: 0.888 kg/m; one 12 m bar = 10.65 kg."
    ]
   ]
  },
  {
   "t": "Before you order",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Drawing dimensions",
     "Estimation follows the drawing, not the other way round"
    ],
    [
     "Wastage allowance",
     "Cutting, breakage and laps are site-specific"
    ],
    [
     "Your rates",
     "No market rate is supplied or implied"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is this a structural design?",
   "No. It is a preliminary quantity estimate. Structural design, mix design and detailing must come from a licensed engineer using current IS codes and your drawings."
  ],
  [
   "Where do rates come from?",
   "Only from you. Rate fields start at 0 and cost lines appear only for rates you enter, so no stale or invented market rate can slip into an estimate."
  ],
  [
   "Which IS references apply?",
   "The tool output states its references and assumptions (for example IS 456 nominal mixes and lap/development clauses, IS 1200 measurement, IS 1786/2502 for steel). Confirm the current code edition for your contract."
  ],
  [
   "Can I use feet instead of metres?",
   "Civil tools here use metres/mm as labelled, except plot/land tools which offer feet. Convert first if your drawing is in feet: 1 ft = 0.3048 m."
  ],
  [
   "What should I check before ordering?",
   "Re-measure from the drawing, confirm wastage and laps with your site team, and get supplier quotes in writing. See related tools: [[tool:civil-cutting-length]] [[tool:civil-stirrup-length]] [[tool:civil-lap-development]]."
  ]
 ],
 "related": [
  "civil-cutting-length",
  "civil-stirrup-length",
  "civil-lap-development"
 ],
 "limits": [
  "Preliminary estimation only, not structural design.",
  "No market rates are supplied; costs use only rates you enter."
 ],
 "updated": "2026-12-13"
};

TOOL_DOCS["civil-cutting-length"]={
 "lead": "Cutting length of a straight bar with end hooks and bend deductions, ready to check against your BBS.",
 "steps": [
  "Enter the dimensions/values in the units labelled on each field.",
  "Set wastage/allowance to your site practice; leave rate fields at 0 if you only want quantities.",
  "Press Run and read the formula line first, then the quantity lines.",
  "Check the worked example below against your inputs before ordering anything."
 ],
 "tips": [
  "Worked example: 5000 mm member, 25 mm cover, 12 mm bar, 2 hooks, 2 bends at 90 degrees: 4950 + 216 - 48 = 5118 mm.",
  "Formula: Cut = L - 2cover + 9D/hooks - 2D per 90-degree bend.",
  "Rates are yours. This tool supplies no market rate; a cost line appears only for rates you type in."
 ],
 "traps": [
  "Symptom: quantity looks double. Cause: both sides/floors counted twice, or openings not deducted. Fix: re-check the area/volume inputs against the drawing.",
  "Symptom: total cost is missing. Cause: rate fields left at 0. Fix: enter your contractor/supplier rate; Stackpile will not invent one.",
  "Symptom: site quantity differs. Cause: wastage, bulking, lap or coverage assumptions differ from your site. Fix: adjust the assumption fields and verify with your engineer."
 ],
 "cheat": [
  {
   "t": "Formula and worked example",
   "c": [
    "Item",
    "Value"
   ],
   "r": [
    [
     "Formula",
     "Cut = L - 2cover + 9D/hooks - 2D per 90-degree bend."
    ],
    [
     "Worked example",
     "5000 mm member, 25 mm cover, 12 mm bar, 2 hooks, 2 bends at 90 degrees: 4950 + 216 - 48 = 5118 mm."
    ]
   ]
  },
  {
   "t": "Before you order",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Drawing dimensions",
     "Estimation follows the drawing, not the other way round"
    ],
    [
     "Wastage allowance",
     "Cutting, breakage and laps are site-specific"
    ],
    [
     "Your rates",
     "No market rate is supplied or implied"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is this a structural design?",
   "No. It is a preliminary quantity estimate. Structural design, mix design and detailing must come from a licensed engineer using current IS codes and your drawings."
  ],
  [
   "Where do rates come from?",
   "Only from you. Rate fields start at 0 and cost lines appear only for rates you enter, so no stale or invented market rate can slip into an estimate."
  ],
  [
   "Which IS references apply?",
   "The tool output states its references and assumptions (for example IS 456 nominal mixes and lap/development clauses, IS 1200 measurement, IS 1786/2502 for steel). Confirm the current code edition for your contract."
  ],
  [
   "Can I use feet instead of metres?",
   "Civil tools here use metres/mm as labelled, except plot/land tools which offer feet. Convert first if your drawing is in feet: 1 ft = 0.3048 m."
  ],
  [
   "What should I check before ordering?",
   "Re-measure from the drawing, confirm wastage and laps with your site team, and get supplier quotes in writing. See related tools: [[tool:civil-rebar-weight]] [[tool:civil-stirrup-length]] [[tool:civil-lap-development]]."
  ]
 ],
 "related": [
  "civil-rebar-weight",
  "civil-stirrup-length",
  "civil-lap-development"
 ],
 "limits": [
  "Preliminary estimation only, not structural design.",
  "No market rates are supplied; costs use only rates you enter."
 ],
 "updated": "2026-12-13"
};

TOOL_DOCS["civil-stirrup-length"]={
 "lead": "Centreline cutting length and weight of a rectangular stirrup/link from beam size, cover and stirrup diameter.",
 "steps": [
  "Enter the dimensions/values in the units labelled on each field.",
  "Set wastage/allowance to your site practice; leave rate fields at 0 if you only want quantities.",
  "Press Run and read the formula line first, then the quantity lines.",
  "Check the worked example below against your inputs before ordering anything."
 ],
 "tips": [
  "Worked example: 230x450 mm beam, 25 mm cover, 8 mm stirrup: centreline 172x392 mm, hook 80 mm, cutting length 1288 mm.",
  "Formula: Cut = 2[(b-2c-d)+(d-2c-d)] + 2 x max(10D, 75).",
  "Rates are yours. This tool supplies no market rate; a cost line appears only for rates you type in."
 ],
 "traps": [
  "Symptom: quantity looks double. Cause: both sides/floors counted twice, or openings not deducted. Fix: re-check the area/volume inputs against the drawing.",
  "Symptom: total cost is missing. Cause: rate fields left at 0. Fix: enter your contractor/supplier rate; Stackpile will not invent one.",
  "Symptom: site quantity differs. Cause: wastage, bulking, lap or coverage assumptions differ from your site. Fix: adjust the assumption fields and verify with your engineer."
 ],
 "cheat": [
  {
   "t": "Formula and worked example",
   "c": [
    "Item",
    "Value"
   ],
   "r": [
    [
     "Formula",
     "Cut = 2[(b-2c-d)+(d-2c-d)] + 2 x max(10D, 75)."
    ],
    [
     "Worked example",
     "230x450 mm beam, 25 mm cover, 8 mm stirrup: centreline 172x392 mm, hook 80 mm, cutting length 1288 mm."
    ]
   ]
  },
  {
   "t": "Before you order",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Drawing dimensions",
     "Estimation follows the drawing, not the other way round"
    ],
    [
     "Wastage allowance",
     "Cutting, breakage and laps are site-specific"
    ],
    [
     "Your rates",
     "No market rate is supplied or implied"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is this a structural design?",
   "No. It is a preliminary quantity estimate. Structural design, mix design and detailing must come from a licensed engineer using current IS codes and your drawings."
  ],
  [
   "Where do rates come from?",
   "Only from you. Rate fields start at 0 and cost lines appear only for rates you enter, so no stale or invented market rate can slip into an estimate."
  ],
  [
   "Which IS references apply?",
   "The tool output states its references and assumptions (for example IS 456 nominal mixes and lap/development clauses, IS 1200 measurement, IS 1786/2502 for steel). Confirm the current code edition for your contract."
  ],
  [
   "Can I use feet instead of metres?",
   "Civil tools here use metres/mm as labelled, except plot/land tools which offer feet. Convert first if your drawing is in feet: 1 ft = 0.3048 m."
  ],
  [
   "What should I check before ordering?",
   "Re-measure from the drawing, confirm wastage and laps with your site team, and get supplier quotes in writing. See related tools: [[tool:civil-cutting-length]] [[tool:civil-rebar-weight]] [[tool:civil-lap-development]]."
  ]
 ],
 "related": [
  "civil-cutting-length",
  "civil-rebar-weight",
  "civil-lap-development"
 ],
 "limits": [
  "Preliminary estimation only, not structural design.",
  "No market rates are supplied; costs use only rates you enter."
 ],
 "updated": "2026-12-13"
};

TOOL_DOCS["civil-lap-development"]={
 "lead": "Development length Ld and lap length from bar diameter, steel grade, concrete grade and lap condition, per IS 456 clause 26.2.",
 "steps": [
  "Enter the dimensions/values in the units labelled on each field.",
  "Set wastage/allowance to your site practice; leave rate fields at 0 if you only want quantities.",
  "Press Run and read the formula line first, then the quantity lines.",
  "Check the worked example below against your inputs before ordering anything."
 ],
 "tips": [
  "Worked example: 12 mm Fe500 in M20: tau_bd = 1.92 N/mm2, Ld = 680 mm (56.6D).",
  "Formula: Ld = phi x 0.87fy / (4 x tau_bd), deformed-bar tau_bd = plain + 60%.",
  "Rates are yours. This tool supplies no market rate; a cost line appears only for rates you type in."
 ],
 "traps": [
  "Symptom: quantity looks double. Cause: both sides/floors counted twice, or openings not deducted. Fix: re-check the area/volume inputs against the drawing.",
  "Symptom: total cost is missing. Cause: rate fields left at 0. Fix: enter your contractor/supplier rate; Stackpile will not invent one.",
  "Symptom: site quantity differs. Cause: wastage, bulking, lap or coverage assumptions differ from your site. Fix: adjust the assumption fields and verify with your engineer."
 ],
 "cheat": [
  {
   "t": "Formula and worked example",
   "c": [
    "Item",
    "Value"
   ],
   "r": [
    [
     "Formula",
     "Ld = phi x 0.87fy / (4 x tau_bd), deformed-bar tau_bd = plain + 60%."
    ],
    [
     "Worked example",
     "12 mm Fe500 in M20: tau_bd = 1.92 N/mm2, Ld = 680 mm (56.6D)."
    ]
   ]
  },
  {
   "t": "Before you order",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Drawing dimensions",
     "Estimation follows the drawing, not the other way round"
    ],
    [
     "Wastage allowance",
     "Cutting, breakage and laps are site-specific"
    ],
    [
     "Your rates",
     "No market rate is supplied or implied"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is this a structural design?",
   "No. It is a preliminary quantity estimate. Structural design, mix design and detailing must come from a licensed engineer using current IS codes and your drawings."
  ],
  [
   "Where do rates come from?",
   "Only from you. Rate fields start at 0 and cost lines appear only for rates you enter, so no stale or invented market rate can slip into an estimate."
  ],
  [
   "Which IS references apply?",
   "The tool output states its references and assumptions (for example IS 456 nominal mixes and lap/development clauses, IS 1200 measurement, IS 1786/2502 for steel). Confirm the current code edition for your contract."
  ],
  [
   "Can I use feet instead of metres?",
   "Civil tools here use metres/mm as labelled, except plot/land tools which offer feet. Convert first if your drawing is in feet: 1 ft = 0.3048 m."
  ],
  [
   "What should I check before ordering?",
   "Re-measure from the drawing, confirm wastage and laps with your site team, and get supplier quotes in writing. See related tools: [[tool:civil-rebar-weight]] [[tool:civil-cutting-length]] [[tool:civil-stirrup-length]]."
  ]
 ],
 "related": [
  "civil-rebar-weight",
  "civil-cutting-length",
  "civil-stirrup-length"
 ],
 "limits": [
  "Preliminary estimation only, not structural design.",
  "No market rates are supplied; costs use only rates you enter."
 ],
 "updated": "2026-12-13"
};

TOOL_DOCS["civil-plot-area"]={
 "lead": "Plot area in sq ft, sq m, cents, gunthas and acres - rectangle, or an irregular four-sided plot split by a diagonal.",
 "steps": [
  "Enter the dimensions/values in the units labelled on each field.",
  "Set wastage/allowance to your site practice; leave rate fields at 0 if you only want quantities.",
  "Press Run and read the formula line first, then the quantity lines.",
  "Check the worked example below against your inputs before ordering anything."
 ],
 "tips": [
  "Worked example: 30 ft x 40 ft plot: 1200 sq ft = 111.48 sq m = 2.755 cent = 1.102 guntha = 0.0275 acre.",
  "Formula: Rectangle L x W, or Heron on two diagonal triangles.",
  "Rates are yours. This tool supplies no market rate; a cost line appears only for rates you type in."
 ],
 "traps": [
  "Symptom: quantity looks double. Cause: both sides/floors counted twice, or openings not deducted. Fix: re-check the area/volume inputs against the drawing.",
  "Symptom: total cost is missing. Cause: rate fields left at 0. Fix: enter your contractor/supplier rate; Stackpile will not invent one.",
  "Symptom: site quantity differs. Cause: wastage, bulking, lap or coverage assumptions differ from your site. Fix: adjust the assumption fields and verify with your engineer."
 ],
 "cheat": [
  {
   "t": "Formula and worked example",
   "c": [
    "Item",
    "Value"
   ],
   "r": [
    [
     "Formula",
     "Rectangle L x W, or Heron on two diagonal triangles."
    ],
    [
     "Worked example",
     "30 ft x 40 ft plot: 1200 sq ft = 111.48 sq m = 2.755 cent = 1.102 guntha = 0.0275 acre."
    ]
   ]
  },
  {
   "t": "Before you order",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Drawing dimensions",
     "Estimation follows the drawing, not the other way round"
    ],
    [
     "Wastage allowance",
     "Cutting, breakage and laps are site-specific"
    ],
    [
     "Your rates",
     "No market rate is supplied or implied"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is this a structural design?",
   "No. It is a preliminary quantity estimate. Structural design, mix design and detailing must come from a licensed engineer using current IS codes and your drawings."
  ],
  [
   "Where do rates come from?",
   "Only from you. Rate fields start at 0 and cost lines appear only for rates you enter, so no stale or invented market rate can slip into an estimate."
  ],
  [
   "Which IS references apply?",
   "The tool output states its references and assumptions (for example IS 456 nominal mixes and lap/development clauses, IS 1200 measurement, IS 1786/2502 for steel). Confirm the current code edition for your contract."
  ],
  [
   "Can I use feet instead of metres?",
   "Civil tools here use metres/mm as labelled, except plot/land tools which offer feet. Convert first if your drawing is in feet: 1 ft = 0.3048 m."
  ],
  [
   "What should I check before ordering?",
   "Re-measure from the drawing, confirm wastage and laps with your site team, and get supplier quotes in writing. See related tools: [[tool:civil-land-unit-converter]] [[tool:civil-house-cost]] [[tool:civil-slope-gradient]]."
  ]
 ],
 "related": [
  "civil-land-unit-converter",
  "civil-house-cost",
  "civil-slope-gradient"
 ],
 "limits": [
  "Preliminary estimation only, not structural design.",
  "No market rates are supplied; costs use only rates you enter."
 ],
 "updated": "2026-12-13"
};

TOOL_DOCS["civil-land-unit-converter"]={
 "lead": "Convert land area between sq ft, sq m, sq yd, cent, guntha, acre and hectare. Bigha is excluded because it varies by state.",
 "steps": [
  "Enter the dimensions/values in the units labelled on each field.",
  "Set wastage/allowance to your site practice; leave rate fields at 0 if you only want quantities.",
  "Press Run and read the formula line first, then the quantity lines.",
  "Check the worked example below against your inputs before ordering anything."
 ],
 "tips": [
  "Worked example: 1 acre = 43560 sq ft = 4046.86 sq m = 100 cent = 40 guntha = 0.4047 hectare.",
  "Formula: Convert through sq ft with fixed factors.",
  "Rates are yours. This tool supplies no market rate; a cost line appears only for rates you type in."
 ],
 "traps": [
  "Symptom: quantity looks double. Cause: both sides/floors counted twice, or openings not deducted. Fix: re-check the area/volume inputs against the drawing.",
  "Symptom: total cost is missing. Cause: rate fields left at 0. Fix: enter your contractor/supplier rate; Stackpile will not invent one.",
  "Symptom: site quantity differs. Cause: wastage, bulking, lap or coverage assumptions differ from your site. Fix: adjust the assumption fields and verify with your engineer."
 ],
 "cheat": [
  {
   "t": "Formula and worked example",
   "c": [
    "Item",
    "Value"
   ],
   "r": [
    [
     "Formula",
     "Convert through sq ft with fixed factors."
    ],
    [
     "Worked example",
     "1 acre = 43560 sq ft = 4046.86 sq m = 100 cent = 40 guntha = 0.4047 hectare."
    ]
   ]
  },
  {
   "t": "Before you order",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Drawing dimensions",
     "Estimation follows the drawing, not the other way round"
    ],
    [
     "Wastage allowance",
     "Cutting, breakage and laps are site-specific"
    ],
    [
     "Your rates",
     "No market rate is supplied or implied"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is this a structural design?",
   "No. It is a preliminary quantity estimate. Structural design, mix design and detailing must come from a licensed engineer using current IS codes and your drawings."
  ],
  [
   "Where do rates come from?",
   "Only from you. Rate fields start at 0 and cost lines appear only for rates you enter, so no stale or invented market rate can slip into an estimate."
  ],
  [
   "Which IS references apply?",
   "The tool output states its references and assumptions (for example IS 456 nominal mixes and lap/development clauses, IS 1200 measurement, IS 1786/2502 for steel). Confirm the current code edition for your contract."
  ],
  [
   "Can I use feet instead of metres?",
   "Civil tools here use metres/mm as labelled, except plot/land tools which offer feet. Convert first if your drawing is in feet: 1 ft = 0.3048 m."
  ],
  [
   "What should I check before ordering?",
   "Re-measure from the drawing, confirm wastage and laps with your site team, and get supplier quotes in writing. See related tools: [[tool:civil-plot-area]] [[tool:civil-slope-gradient]] [[tool:civil-house-cost]]."
  ]
 ],
 "related": [
  "civil-plot-area",
  "civil-slope-gradient",
  "civil-house-cost"
 ],
 "limits": [
  "Preliminary estimation only, not structural design.",
  "No market rates are supplied; costs use only rates you enter."
 ],
 "updated": "2026-12-13"
};

TOOL_DOCS["civil-slope-gradient"]={
 "lead": "Gradient percent, 1-in-x ratio, angle and slope length from rise and run - for ramps, roads, drains and roofs.",
 "steps": [
  "Enter the dimensions/values in the units labelled on each field.",
  "Set wastage/allowance to your site practice; leave rate fields at 0 if you only want quantities.",
  "Press Run and read the formula line first, then the quantity lines.",
  "Check the worked example below against your inputs before ordering anything."
 ],
 "tips": [
  "Worked example: Rise 1 over run 20: 5.00% gradient, 1 in 20, 2.86 degrees, slope length 20.025.",
  "Formula: Gradient = rise/run; angle = atan(rise/run).",
  "Rates are yours. This tool supplies no market rate; a cost line appears only for rates you type in."
 ],
 "traps": [
  "Symptom: quantity looks double. Cause: both sides/floors counted twice, or openings not deducted. Fix: re-check the area/volume inputs against the drawing.",
  "Symptom: total cost is missing. Cause: rate fields left at 0. Fix: enter your contractor/supplier rate; Stackpile will not invent one.",
  "Symptom: site quantity differs. Cause: wastage, bulking, lap or coverage assumptions differ from your site. Fix: adjust the assumption fields and verify with your engineer."
 ],
 "cheat": [
  {
   "t": "Formula and worked example",
   "c": [
    "Item",
    "Value"
   ],
   "r": [
    [
     "Formula",
     "Gradient = rise/run; angle = atan(rise/run)."
    ],
    [
     "Worked example",
     "Rise 1 over run 20: 5.00% gradient, 1 in 20, 2.86 degrees, slope length 20.025."
    ]
   ]
  },
  {
   "t": "Before you order",
   "c": [
    "Check",
    "Why"
   ],
   "r": [
    [
     "Drawing dimensions",
     "Estimation follows the drawing, not the other way round"
    ],
    [
     "Wastage allowance",
     "Cutting, breakage and laps are site-specific"
    ],
    [
     "Your rates",
     "No market rate is supplied or implied"
    ]
   ]
  }
 ],
 "faq": [
  [
   "Is this a structural design?",
   "No. It is a preliminary quantity estimate. Structural design, mix design and detailing must come from a licensed engineer using current IS codes and your drawings."
  ],
  [
   "Where do rates come from?",
   "Only from you. Rate fields start at 0 and cost lines appear only for rates you enter, so no stale or invented market rate can slip into an estimate."
  ],
  [
   "Which IS references apply?",
   "The tool output states its references and assumptions (for example IS 456 nominal mixes and lap/development clauses, IS 1200 measurement, IS 1786/2502 for steel). Confirm the current code edition for your contract."
  ],
  [
   "Can I use feet instead of metres?",
   "Civil tools here use metres/mm as labelled, except plot/land tools which offer feet. Convert first if your drawing is in feet: 1 ft = 0.3048 m."
  ],
  [
   "What should I check before ordering?",
   "Re-measure from the drawing, confirm wastage and laps with your site team, and get supplier quotes in writing. See related tools: [[tool:civil-plot-area]] [[tool:civil-land-unit-converter]] [[tool:civil-excavation]]."
  ]
 ],
 "related": [
  "civil-plot-area",
  "civil-land-unit-converter",
  "civil-excavation"
 ],
 "limits": [
  "Preliminary estimation only, not structural design.",
  "No market rates are supplied; costs use only rates you enter."
 ],
 "updated": "2026-12-13"
};
