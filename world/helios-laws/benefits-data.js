/**
 * Authored qualitative intentions for the pinned Helios catalog.
 * Source fields are a static contract, not derived from a caller's law object.
 * Note numbers belong to the older uploaded list, never the HGA/HFL namespace.
 * Only numbered titles are retained from that attachment; its quantitative
 * claims, private conversation link, and unrelated sections are not bundled.
 */

function freezeTree(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freezeTree(child);
    Object.freeze(value);
  }
  return value;
}

export const BENEFITS_DATA = freezeTree({
  "HGA-001": {
    "lawId": "HGA-001",
    "lawTitle": "Easy Access to Public Help",
    "sourceProposalId": "HFL-001",
    "sourceProposalTitle": "Automatic Benefits Enrollment Act",
    "category": "Economic security and freedom from desperation",
    "sharedGoal": "People can discover and receive assistance they qualify for without unnecessary paperwork or stigma.",
    "illustrativeLocalOption": "Offer automated eligibility checks and opt-in enrollment for existing benefits, with secure records and clear appeals.",
    "risksAndSafeguards": "Prevent incorrect enrollment, intrusive data sharing, and mistaken eligibility decisions.",
    "suggestedMeasures": [
      "Eligible residents receiving benefits",
      "application hours saved"
    ],
    "intendedBenefits": [
      "Help eligible residents discover and receive assistance they already qualify for.",
      "Reduce repeated paperwork and the effort needed to complete a benefits application."
    ],
    "beneficiaries": [
      "Residents eligible for public assistance",
      "People helping relatives apply"
    ],
    "howToTest": "Compare eligible residents offered opt-in eligibility checks with a comparable group using existing applications; measure successful enrollment, applicant hours, mistaken decisions, appeals, and privacy incidents.",
    "noteMatches": []
  },
  "HGA-002": {
    "lawId": "HGA-002",
    "lawTitle": "A Good Start for Every Child",
    "sourceProposalId": "HFL-002",
    "sourceProposalTitle": "Child Poverty Reduction Act",
    "category": "Economic security and freedom from desperation",
    "sharedGoal": "Every child has a realistic opportunity to grow up safe, nourished, housed, and supported.",
    "illustrativeLocalOption": "Create a refundable monthly child tax credit that reaches families with the lowest incomes.",
    "risksAndSafeguards": "Assess fiscal cost, benefit phase-outs, and interactions with other assistance.",
    "suggestedMeasures": [
      "Child poverty rate",
      "material hardship among families"
    ],
    "intendedBenefits": [
      "Give families with low incomes a steadier contribution toward children's everyday needs.",
      "Reduce the risk that a temporary income shortfall leaves children without essentials."
    ],
    "beneficiaries": [
      "Children in families with low incomes",
      "Parents and guardians"
    ],
    "howToTest": "Evaluate a phased monthly credit against comparable eligible families before rollout; measure child poverty and material hardship after other benefits, tax changes, and program costs are included.",
    "noteMatches": [
      {
        "number": 2,
        "title": "Bigger child tax credit",
        "relationship": "aligned",
        "explanation": "Both describe a child tax credit intended to ease family hardship. The canonical option specifies refundable monthly support reaching families with the lowest incomes; no historical effect size is imported.",
        "mismatchExplanation": null
      }
    ]
  },
  "HGA-003": {
    "lawId": "HGA-003",
    "lawTitle": "Work That Improves People's Lives",
    "sourceProposalId": "HFL-003",
    "sourceProposalTitle": "Make Work Pay Act",
    "category": "Economic security and freedom from desperation",
    "sharedGoal": "People who work can build financial stability without being trapped by confusing benefit rules.",
    "illustrativeLocalOption": "Expand earned-income tax credits, including support for workers without dependent children.",
    "risksAndSafeguards": "Design smooth phase-outs and guard against filing complexity and fraud.",
    "suggestedMeasures": [
      "After-tax income of low-wage workers",
      "take-up rates"
    ],
    "intendedBenefits": [
      "Increase the income that workers with low earnings retain after taxes.",
      "Extend work-related financial support to eligible workers without dependent children."
    ],
    "beneficiaries": [
      "Workers with low earnings",
      "Eligible workers without dependent children"
    ],
    "howToTest": "Use tax records and a matched comparison around eligibility changes to measure after-tax income and credit take-up; examine phase-out incentives, filing effort, errors, and fiscal cost.",
    "noteMatches": []
  },
  "HGA-004": {
    "lawId": "HGA-004",
    "lawTitle": "Simple and Understandable Taxes",
    "sourceProposalId": "HFL-004",
    "sourceProposalTitle": "Free Automatic Tax Filing Act",
    "category": "Economic security and freedom from desperation",
    "sharedGoal": "People can understand their obligations and comply without avoidable expense or effort.",
    "illustrativeLocalOption": "Provide free prefilled tax returns when government information is sufficient, with correction and opt-out routes.",
    "risksAndSafeguards": "Protect sensitive data and preserve choice of tax preparer.",
    "suggestedMeasures": [
      "Median filing time",
      "taxpayer error rate",
      "total filing cost"
    ],
    "intendedBenefits": [
      "Reduce the time and fees needed to file straightforward tax returns.",
      "Let taxpayers review and correct a prepared return instead of repeatedly entering information."
    ],
    "beneficiaries": [
      "Taxpayers whose returns can be prefilled",
      "Households facing filing costs"
    ],
    "howToTest": "Compare an opt-in prefilled-return pilot with ordinary filing for similar taxpayers; record filing time, total cost, correction rates, missed credits, opt-outs, and data-security incidents.",
    "noteMatches": [
      {
        "number": 4,
        "title": "Free pre-filled tax filing",
        "relationship": "aligned",
        "explanation": "Both describe free prefilled tax filing. The canonical option limits it to returns supported by available information and preserves correction and opt-out routes.",
        "mismatchExplanation": null
      }
    ]
  },
  "HGA-005": {
    "lawId": "HGA-005",
    "lawTitle": "Security When Life Goes Wrong",
    "sourceProposalId": "HFL-005",
    "sourceProposalTitle": "Emergency Savings Act",
    "category": "Economic security and freedom from desperation",
    "sharedGoal": "Households have practical tools to recover from financial emergencies.",
    "illustrativeLocalOption": "Match qualified savings for lower-income households up to a modest emergency reserve.",
    "risksAndSafeguards": "Ensure withdrawals remain accessible and program administration is affordable.",
    "suggestedMeasures": [
      "Households with emergency reserves",
      "high-cost borrowing incidence"
    ],
    "intendedBenefits": [
      "Help households with low incomes build a reserve for unexpected expenses.",
      "Provide an accessible alternative to emergency high-cost borrowing."
    ],
    "beneficiaries": [
      "Households with low incomes",
      "People facing unexpected bills"
    ],
    "howToTest": "Compare households offered a savings match with a suitable control group; follow balances net of other savings, emergency withdrawals, high-cost borrowing, and administration costs after the match ends.",
    "noteMatches": []
  },
  "HGA-006": {
    "lawId": "HGA-006",
    "lawTitle": "Fair and Transparent Borrowing",
    "sourceProposalId": "HFL-006",
    "sourceProposalTitle": "Anti-Predatory Lending Act",
    "category": "Economic security and freedom from desperation",
    "sharedGoal": "People can borrow without predatory terms or hidden costs.",
    "illustrativeLocalOption": "Limit exploitative financing charges, disclose total costs clearly, and expand affordable lending options.",
    "risksAndSafeguards": "Monitor credit availability so restrictions do not push borrowers into worse alternatives.",
    "suggestedMeasures": [
      "Repeat high-cost borrowing",
      "loan default rates"
    ],
    "intendedBenefits": [
      "Make total borrowing costs easier to understand before accepting a loan.",
      "Reduce exposure to exploitative financing while preserving access to affordable credit."
    ],
    "beneficiaries": [
      "Borrowers exposed to high financing charges",
      "Households seeking affordable credit"
    ],
    "howToTest": "Compare lending markets before and after the rules with similar unaffected markets; track repeat high-cost loans, defaults, total charges, denied credit, and shifts to other borrowing sources.",
    "noteMatches": []
  },
  "HGA-007": {
    "lawId": "HGA-007",
    "lawTitle": "Fairness in Fines and Penalties",
    "sourceProposalId": "HFL-007",
    "sourceProposalTitle": "Proportional Fines Act",
    "category": "Economic security and freedom from desperation",
    "sharedGoal": "Punishments are proportionate, understandable, and open to appeal.",
    "illustrativeLocalOption": "Introduce means-sensitive civil fines for suitable offenses and fair ability-to-pay hearings.",
    "risksAndSafeguards": "Protect equal treatment and avoid collecting more personal financial information than necessary.",
    "suggestedMeasures": [
      "Fine-related defaults",
      "collection costs",
      "appeals outcomes"
    ],
    "intendedBenefits": [
      "Make suitable civil penalties more proportionate to a person's ability to pay.",
      "Reduce avoidable fine defaults while giving people a fair chance to appeal."
    ],
    "beneficiaries": [
      "People assessed civil fines",
      "Households with limited ability to pay"
    ],
    "howToTest": "Pilot means-sensitive fines for defined offenses and compare defaults, collection costs, appeal outcomes, repeat violations, and unequal treatment with the prior schedule; audit the financial data collected.",
    "noteMatches": []
  },
  "HGA-008": {
    "lawId": "HGA-008",
    "lawTitle": "Protection from Medical Financial Crisis",
    "sourceProposalId": "HFL-008",
    "sourceProposalTitle": "Medical Debt Relief Act",
    "category": "Economic security and freedom from desperation",
    "sharedGoal": "Seeking necessary medical care need not destroy a family's financial security.",
    "illustrativeLocalOption": "Restrict abusive medical-debt collection and provide income-sensitive repayment and hardship protections.",
    "risksAndSafeguards": "Define eligible debts carefully and examine consequences for care prices and providers.",
    "suggestedMeasures": [
      "Medical-debt delinquency",
      "household financial distress"
    ],
    "intendedBenefits": [
      "Protect households facing medical bills from abusive collection practices.",
      "Make repayment more manageable when necessary care creates financial hardship."
    ],
    "beneficiaries": [
      "People with qualifying medical debt",
      "Families facing medical financial distress"
    ],
    "howToTest": "Compare qualifying debtors before and after collection and repayment protections with similar unaffected debtors; measure delinquency, financial distress, care access, provider costs, and subsequent prices.",
    "noteMatches": [
      {
        "number": 8,
        "title": "No medical debt on credit reports",
        "relationship": "partial",
        "explanation": "Both address harm from medical debt, but the note removes debt from credit reports. The canonical option changes collection, repayment, and hardship protections; it does not promise credit-report removal or a credit-score increase.",
        "mismatchExplanation": "Both address harm from medical debt, but the note removes debt from credit reports. The canonical option changes collection, repayment, and hardship protections; it does not promise credit-report removal or a credit-score increase."
      }
    ]
  },
  "HGA-009": {
    "lawId": "HGA-009",
    "lawTitle": "Benefits That Travel With People",
    "sourceProposalId": "HFL-009",
    "sourceProposalTitle": "Portable Benefits Act",
    "category": "Economic security and freedom from desperation",
    "sharedGoal": "People do not lose basic protections merely because they change jobs.",
    "illustrativeLocalOption": "Make retirement saving and specified worker benefits portable across employers and eligible independent work.",
    "risksAndSafeguards": "Prevent employers from replacing protected employment benefits with weaker arrangements.",
    "suggestedMeasures": [
      "Benefit coverage across job transitions",
      "retirement contributions"
    ],
    "intendedBenefits": [
      "Help people keep specified benefits when changing employers or work arrangements.",
      "Make retirement saving easier to continue across eligible jobs."
    ],
    "beneficiaries": [
      "Workers changing jobs",
      "Eligible independent workers"
    ],
    "howToTest": "Follow comparable workers through job transitions with and without portable arrangements; measure coverage gaps, retirement contributions, fees, and any replacement of stronger employment benefits.",
    "noteMatches": []
  },
  "HGA-010": {
    "lawId": "HGA-010",
    "lawTitle": "Opportunity to Start Small Enterprises",
    "sourceProposalId": "HFL-010",
    "sourceProposalTitle": "Start a Business in One Day Act",
    "category": "Economic security and freedom from desperation",
    "sharedGoal": "People can start lawful, useful enterprises without unnecessary barriers.",
    "illustrativeLocalOption": "Create a consolidated online registration process and simpler rules for genuinely low-risk businesses.",
    "risksAndSafeguards": "Retain safety, labor, tax, and consumer protections where needed.",
    "suggestedMeasures": [
      "Median business registration time",
      "startup compliance cost"
    ],
    "intendedBenefits": [
      "Reduce registration delays and repeated compliance work for low-risk enterprises.",
      "Make it easier for people to turn a lawful small-business idea into an operating enterprise."
    ],
    "beneficiaries": [
      "People starting low-risk businesses",
      "Small enterprise founders"
    ],
    "howToTest": "Pilot consolidated registration and compare median completion time, applicant costs, business starts, and later compliance with similar jurisdictions; verify that labor, consumer, and safety protections still operate.",
    "noteMatches": []
  },
  "HGA-011": {
    "lawId": "HGA-011",
    "lawTitle": "Homes People Can Afford",
    "sourceProposalId": "HFL-011",
    "sourceProposalTitle": "Freedom to Build Housing Act",
    "category": "Housing and livable cities",
    "sharedGoal": "More people can find safe homes that fit their needs and budgets.",
    "illustrativeLocalOption": "Enable more homes and mixed-use development near jobs and transit where infrastructure allows.",
    "risksAndSafeguards": "Account for displacement, utilities, local governance, and infrastructure capacity.",
    "suggestedMeasures": [
      "Homes permitted",
      "rent burden",
      "construction completion time"
    ],
    "intendedBenefits": [
      "Create opportunities for more homes near jobs and public transport.",
      "Give households a wider choice of locations and housing types they may be able to afford."
    ],
    "beneficiaries": [
      "People seeking housing",
      "Renters near jobs and transit"
    ],
    "howToTest": "Compare rezoned areas with similar unchanged areas over the construction cycle; measure permits, completed homes, rent burden, displacement, utility capacity, and infrastructure spending.",
    "noteMatches": []
  },
  "HGA-012": {
    "lawId": "HGA-012",
    "lawTitle": "Flexible Homes for Changing Families",
    "sourceProposalId": "HFL-012",
    "sourceProposalTitle": "Backyard Homes Act",
    "category": "Housing and livable cities",
    "sharedGoal": "Communities can add suitable housing without undermining safety or neighbors' legitimate interests.",
    "illustrativeLocalOption": "Allow code-compliant accessory dwelling units on residential properties.",
    "risksAndSafeguards": "Maintain fire access, habitability, and reasonable infrastructure requirements.",
    "suggestedMeasures": [
      "Accessory units completed",
      "median housing costs"
    ],
    "intendedBenefits": [
      "Allow additional code-compliant homes on existing residential properties.",
      "Give families more options for nearby relatives or rental accommodation."
    ],
    "beneficiaries": [
      "Households seeking smaller homes",
      "Families and owners adding accessory dwellings"
    ],
    "howToTest": "Compare accessory-unit permits and completions before and after rule changes with comparable areas; measure housing costs, actual occupancy, fire access, habitability, and utility constraints.",
    "noteMatches": [
      {
        "number": 53,
        "title": "Backyard units",
        "relationship": "aligned",
        "explanation": "Both enable accessory homes on existing residential properties. The canonical option explicitly retains code compliance, habitability, and infrastructure safeguards.",
        "mismatchExplanation": null
      }
    ]
  },
  "HGA-013": {
    "lawId": "HGA-013",
    "lawTitle": "Fair and Timely Building Decisions",
    "sourceProposalId": "HFL-013",
    "sourceProposalTitle": "30-Day Permit Decision Act",
    "category": "Housing and livable cities",
    "sharedGoal": "Construction approvals are consistent, transparent, and completed without needless delay.",
    "illustrativeLocalOption": "Set service deadlines for routine, complete residential permit applications without waiving safety review.",
    "risksAndSafeguards": "Fund permitting offices and define exceptions for complex proposals.",
    "suggestedMeasures": [
      "Median permit processing days",
      "reversal and safety outcomes"
    ],
    "intendedBenefits": [
      "Make the timing of routine residential permit decisions easier to plan around.",
      "Reduce avoidable approval delays while retaining safety review."
    ],
    "beneficiaries": [
      "Applicants with complete residential permit applications",
      "Households waiting for new or improved homes"
    ],
    "howToTest": "Compare complete routine applications under a staffed deadline pilot with similar applications under existing practice; track processing days, costs, reversals, safety outcomes, and complex-case exceptions.",
    "noteMatches": [
      {
        "number": 58,
        "title": "Permit decisions within 90 days",
        "relationship": "partial",
        "explanation": "The note asks for permit decisions within 90 days for homes and businesses. The source proposal is titled 30-Day Permit Decision Act, while its catalog option sets unspecified service deadlines for routine, complete residential applications without waiving safety review.",
        "mismatchExplanation": "The note asks for permit decisions within 90 days for homes and businesses. The source proposal is titled 30-Day Permit Decision Act, while its catalog option sets unspecified service deadlines for routine, complete residential applications without waiving safety review."
      }
    ]
  },
  "HGA-014": {
    "lawId": "HGA-014",
    "lawTitle": "Public Land Used for Public Benefit",
    "sourceProposalId": "HFL-014",
    "sourceProposalTitle": "Public Land for Homes Act",
    "category": "Housing and livable cities",
    "sharedGoal": "Underused public property is evaluated openly for housing and other community needs.",
    "illustrativeLocalOption": "Offer surplus public parcels through transparent processes prioritizing durable affordability and mixed-income homes.",
    "risksAndSafeguards": "Safeguard ecological, public-access, and community uses; prevent sweetheart deals.",
    "suggestedMeasures": [
      "Affordable homes delivered",
      "public land value retained"
    ],
    "intendedBenefits": [
      "Put suitable surplus public land to work delivering durable affordable homes.",
      "Make decisions about public property more transparent and accountable to community needs."
    ],
    "beneficiaries": [
      "Households needing affordable housing",
      "Communities that own public land"
    ],
    "howToTest": "Audit parcel selection and public bids, then track affordable homes delivered and retained public value against comparable disposals; account for lost ecological, access, and community uses.",
    "noteMatches": []
  },
  "HGA-015": {
    "lawId": "HGA-015",
    "lawTitle": "A Pathway Out of Homelessness",
    "sourceProposalId": "HFL-015",
    "sourceProposalTitle": "Housing First Stabilization Act",
    "category": "Housing and livable cities",
    "sharedGoal": "People experiencing homelessness can reach effective, respectful support.",
    "illustrativeLocalOption": "Expand permanent supportive housing paired with voluntary, individualized health and social services.",
    "risksAndSafeguards": "Provide long-term services and evaluate local outcomes rather than assuming one model fits all.",
    "suggestedMeasures": [
      "Chronic homelessness",
      "housing retention",
      "emergency-service use"
    ],
    "intendedBenefits": [
      "Offer people experiencing chronic homelessness a stable place to live.",
      "Make voluntary health and social support easier to access from a secure home."
    ],
    "beneficiaries": [
      "People experiencing chronic homelessness",
      "Residents needing ongoing supportive services"
    ],
    "howToTest": "Evaluate supportive-housing offers with a credible comparison and follow residents beyond initial placement; measure housing retention, emergency-service use, wellbeing, consent, and full housing and service costs.",
    "noteMatches": []
  },
  "HGA-016": {
    "lawId": "HGA-016",
    "lawTitle": "Clear Housing Costs",
    "sourceProposalId": "HFL-016",
    "sourceProposalTitle": "Honest Rent Pricing Act",
    "category": "Housing and livable cities",
    "sharedGoal": "Renters and buyers understand full housing costs before making commitments.",
    "illustrativeLocalOption": "Require rental listings to disclose the total mandatory recurring cost and key one-time fees.",
    "risksAndSafeguards": "Keep disclosures consistent without obscuring legitimate optional charges.",
    "suggestedMeasures": [
      "Disclosed all-in rents",
      "fee-related complaints"
    ],
    "intendedBenefits": [
      "Help renters compare homes using the full mandatory price.",
      "Reduce unexpected rental charges after a household has committed to a home."
    ],
    "beneficiaries": [
      "People comparing rental homes",
      "Renters facing mandatory fees"
    ],
    "howToTest": "Audit listings and signed leases before and after all-in pricing rules; compare price comprehension, undisclosed charges, fee complaints, and compliance costs with similar markets.",
    "noteMatches": [
      {
        "number": 3,
        "title": "No junk fees",
        "relationship": "partial",
        "explanation": "The shared mechanism is clearer mandatory pricing before a commitment. The note addresses broader junk-fee practices; this canonical option requires rental cost disclosures and does not ban all fees or implement ticket and hotel rules.",
        "mismatchExplanation": "The shared mechanism is clearer mandatory pricing before a commitment. The note addresses broader junk-fee practices; this canonical option requires rental cost disclosures and does not ban all fees or implement ticket and hotel rules."
      }
    ]
  },
  "HGA-017": {
    "lawId": "HGA-017",
    "lawTitle": "Prevent Housing Crises Early",
    "sourceProposalId": "HFL-017",
    "sourceProposalTitle": "Prevent Homelessness Before It Happens Act",
    "category": "Housing and livable cities",
    "sharedGoal": "Families can find help before a temporary hardship becomes displacement.",
    "illustrativeLocalOption": "Provide targeted emergency rental aid, mediation, and eviction diversion for households at acute risk.",
    "risksAndSafeguards": "Target assistance fairly and test whether interventions prevent homelessness cost-effectively.",
    "suggestedMeasures": [
      "Evictions avoided",
      "returns to stable housing"
    ],
    "intendedBenefits": [
      "Help households address a temporary rental crisis before losing their home.",
      "Offer mediation and targeted assistance that may preserve a stable tenancy."
    ],
    "beneficiaries": [
      "Households at acute risk of eviction",
      "Families facing a temporary rent shortfall"
    ],
    "howToTest": "Compare eligible households offered rental aid or mediation with a credible comparison group; measure eviction filings, completed evictions, later homelessness, housing stability, equitable access, and cost per sustained tenancy.",
    "noteMatches": []
  },
  "HGA-018": {
    "lawId": "HGA-018",
    "lawTitle": "Safe Homes for Everyone",
    "sourceProposalId": "HFL-018",
    "sourceProposalTitle": "Healthy Homes Act",
    "category": "Housing and livable cities",
    "sharedGoal": "Every resident deserves healthy air, safe structures, and essential utilities.",
    "illustrativeLocalOption": "Require effective remediation of serious hazards with assistance for qualifying property owners and tenants.",
    "risksAndSafeguards": "Avoid displacing tenants during repairs and make inspections reliable.",
    "suggestedMeasures": [
      "Hazard remediation rates",
      "housing-related illness"
    ],
    "intendedBenefits": [
      "Remove serious hazards from homes where people already live.",
      "Help qualifying tenants and owners complete repairs without avoidable displacement."
    ],
    "beneficiaries": [
      "Residents of homes with serious hazards",
      "Qualifying property owners and tenants"
    ],
    "howToTest": "Use inspections to compare verified hazard removal and housing-related illness before and after remediation with similar untreated homes; track repair quality, relocation, rent changes, and public cost.",
    "noteMatches": []
  },
  "HGA-019": {
    "lawId": "HGA-019",
    "lawTitle": "Everyday Places Within Reach",
    "sourceProposalId": "HFL-019",
    "sourceProposalTitle": "Walkable Neighborhoods Act",
    "category": "Housing and livable cities",
    "sharedGoal": "People can reach essential services, work, and community spaces safely and conveniently.",
    "illustrativeLocalOption": "Support safe sidewalks, connected crossings, mixed-use destinations, and accessible routes.",
    "risksAndSafeguards": "Adapt designs to local needs, disability access, and maintenance budgets.",
    "suggestedMeasures": [
      "Residents with safe walking access to services",
      "pedestrian injuries"
    ],
    "intendedBenefits": [
      "Make everyday destinations easier to reach on foot or with mobility aids.",
      "Provide safer, better-connected routes through neighborhoods."
    ],
    "beneficiaries": [
      "Residents making local trips",
      "People who walk or use mobility aids"
    ],
    "howToTest": "Compare treated routes with similar routes before and after accessible sidewalks and crossings are added; measure safe access to essential services, pedestrian injuries, travel burden, and maintenance needs.",
    "noteMatches": []
  },
  "HGA-020": {
    "lawId": "HGA-020",
    "lawTitle": "Homes Prepared for Local Hazards",
    "sourceProposalId": "HFL-020",
    "sourceProposalTitle": "Climate-Resilient Homes Act",
    "category": "Housing and livable cities",
    "sharedGoal": "Housing decisions anticipate heat, storms, floods, and other relevant risks.",
    "illustrativeLocalOption": "Offer targeted grants for insulation, flood protection, storm resilience, and efficient cooling.",
    "risksAndSafeguards": "Use transparent risk criteria and avoid subsidizing unsafe rebuilding repeatedly.",
    "suggestedMeasures": [
      "Homes retrofitted",
      "disaster losses",
      "indoor heat exposure"
    ],
    "intendedBenefits": [
      "Help vulnerable homes better withstand local heat, storms, and flooding.",
      "Reduce residents' exposure to dangerous indoor conditions and repeated property damage."
    ],
    "beneficiaries": [
      "Residents of homes exposed to local hazards",
      "Households eligible for resilience grants"
    ],
    "howToTest": "Compare risk-matched retrofitted and unretrofitted homes during relevant weather events; measure indoor heat, losses, displacement, energy costs, and the cost and durability of each retrofit.",
    "noteMatches": []
  },
  "HGA-021": {
    "lawId": "HGA-021",
    "lawTitle": "Care People Can Actually Reach",
    "sourceProposalId": "HFL-021",
    "sourceProposalTitle": "Affordable Essential Healthcare Act",
    "category": "Physical and mental health",
    "sharedGoal": "People can receive essential medical care when they need it.",
    "illustrativeLocalOption": "Offer affordable access to essential preventive, primary, and catastrophic care through coverage reforms.",
    "risksAndSafeguards": "Compare financing pathways, provider capacity, and fiscal sustainability.",
    "suggestedMeasures": [
      "Care delayed due to cost",
      "preventable hospitalizations"
    ],
    "intendedBenefits": [
      "Reduce financial barriers to essential preventive, primary, and catastrophic care.",
      "Give people a more dependable route to necessary medical treatment."
    ],
    "beneficiaries": [
      "People unable to afford essential care",
      "Households exposed to major medical costs"
    ],
    "howToTest": "Compare an implemented coverage reform with a credible unaffected group; measure cost-related care delays, preventable hospitalizations, waiting times, household costs, provider capacity, and financing requirements.",
    "noteMatches": [
      {
        "number": 11,
        "title": "Medicare buy-in",
        "relationship": "partial",
        "explanation": "Both aim to improve access through health-coverage reform. The note specifies a Medicare buy-in; the canonical option leaves the financing pathway open and does not promise that program or its proposed competition effects.",
        "mismatchExplanation": "Both aim to improve access through health-coverage reform. The note specifies a Medicare buy-in; the canonical option leaves the financing pathway open and does not promise that program or its proposed competition effects."
      }
    ]
  },
  "HGA-022": {
    "lawId": "HGA-022",
    "lawTitle": "Primary Care Close to Home",
    "sourceProposalId": "HFL-022",
    "sourceProposalTitle": "Primary Care Everywhere Act",
    "category": "Physical and mental health",
    "sharedGoal": "Everyone can access trusted frontline care through locally appropriate methods.",
    "illustrativeLocalOption": "Expand clinics and medical training incentives in areas with documented service shortages.",
    "risksAndSafeguards": "Avoid building facilities without a sustainable clinical workforce.",
    "suggestedMeasures": [
      "Primary care appointment waits",
      "clinician access by region"
    ],
    "intendedBenefits": [
      "Bring frontline care closer to communities with documented service shortages.",
      "Support a clinical workforce that can keep local services available."
    ],
    "beneficiaries": [
      "Residents of primary-care shortage areas",
      "Patients seeking routine frontline care"
    ],
    "howToTest": "Track clinician staffing, appointment waits, continuity, and travel before and after targeted clinic and training support; compare similar shortage areas and verify sustained staffing rather than counting buildings alone.",
    "noteMatches": []
  },
  "HGA-023": {
    "lawId": "HGA-023",
    "lawTitle": "Mental and Physical Health With Equal Respect",
    "sourceProposalId": "HFL-023",
    "sourceProposalTitle": "Mental Health Parity Enforcement Act",
    "category": "Physical and mental health",
    "sharedGoal": "Mental-health needs receive serious and effective attention alongside physical health.",
    "illustrativeLocalOption": "Audit and enforce existing mental-health parity standards, with meaningful remedies for violations.",
    "risksAndSafeguards": "Measure real appointment access, not just written insurance policies.",
    "suggestedMeasures": [
      "Mental-health claim denials",
      "wait times",
      "parity compliance"
    ],
    "intendedBenefits": [
      "Make existing mental-health coverage protections more meaningful in practice.",
      "Give patients a remedy when insurers apply unlawful barriers to mental-health care."
    ],
    "beneficiaries": [
      "People seeking covered mental-health care",
      "Patients appealing insurance denials"
    ],
    "howToTest": "Audit comparable mental and physical health claims and provider access before and after enforcement; measure denial rates, appointment waits, successful remedies, and whether corrected policies change actual access.",
    "noteMatches": []
  },
  "HGA-024": {
    "lawId": "HGA-024",
    "lawTitle": "Compassionate Crisis Response",
    "sourceProposalId": "HFL-024",
    "sourceProposalTitle": "Community Mental Health Crisis Response Act",
    "category": "Physical and mental health",
    "sharedGoal": "People in health or psychological crises receive timely, safe, dignified support.",
    "illustrativeLocalOption": "Fund trained mental-health crisis response teams and coordinated emergency pathways.",
    "risksAndSafeguards": "Protect responders and patients; ensure escalation for acute safety threats.",
    "suggestedMeasures": [
      "Safe crisis resolutions",
      "repeat emergency calls",
      "response time"
    ],
    "intendedBenefits": [
      "Connect people in psychological crises with trained health responders.",
      "Provide coordinated pathways toward safe resolution and appropriate follow-up care."
    ],
    "beneficiaries": [
      "People experiencing a mental-health crisis",
      "Families and communities requesting crisis help"
    ],
    "howToTest": "Compare safely eligible calls routed to trained crisis teams with comparable calls under existing response; measure safe resolutions, repeat calls, response time, patient experience, escalation, and costs.",
    "noteMatches": [
      {
        "number": 69,
        "title": "Mental-health responders",
        "relationship": "aligned",
        "explanation": "Both describe trained mental-health responders for appropriate crisis calls. The canonical option also requires coordinated emergency pathways and escalation for acute safety threats; no reported crime effect is imported.",
        "mismatchExplanation": null
      }
    ]
  },
  "HGA-025": {
    "lawId": "HGA-025",
    "lawTitle": "Healthy Pregnancy and Early Childhood",
    "sourceProposalId": "HFL-025",
    "sourceProposalTitle": "Healthy Mothers and Babies Act",
    "category": "Physical and mental health",
    "sharedGoal": "Parents and babies have access to evidence-based care and informed choices.",
    "illustrativeLocalOption": "Increase access to prenatal, postpartum, and voluntary family support services.",
    "risksAndSafeguards": "Respect patient choice and tailor care for rural and high-risk communities.",
    "suggestedMeasures": [
      "Maternal morbidity",
      "postpartum care access",
      "infant outcomes"
    ],
    "intendedBenefits": [
      "Improve access to care and support during pregnancy and after birth.",
      "Give parents informed, voluntary support suited to their family's needs."
    ],
    "beneficiaries": [
      "Pregnant and postpartum patients",
      "Babies and families in underserved communities"
    ],
    "howToTest": "Compare access and outcomes across a phased prenatal and postpartum expansion; track maternal morbidity, timely postpartum visits, infant outcomes, rural access, patient choice, and program costs.",
    "noteMatches": []
  },
  "HGA-026": {
    "lawId": "HGA-026",
    "lawTitle": "Help to Recover From Addiction",
    "sourceProposalId": "HFL-026",
    "sourceProposalTitle": "Addiction Recovery Access Act",
    "category": "Physical and mental health",
    "sharedGoal": "People seeking recovery can obtain trustworthy, non-stigmatizing assistance.",
    "illustrativeLocalOption": "Expand medication-assisted treatment, counseling, recovery support, and appropriate diversion programs.",
    "risksAndSafeguards": "Protect voluntary informed care and monitor treatment quality.",
    "suggestedMeasures": [
      "Treatment initiation and retention",
      "overdose deaths"
    ],
    "intendedBenefits": [
      "Make trustworthy addiction treatment and recovery support easier to start.",
      "Help people who choose treatment remain connected to appropriate care."
    ],
    "beneficiaries": [
      "People seeking addiction treatment",
      "People sustaining recovery"
    ],
    "howToTest": "Evaluate expanded treatment access against a suitable comparison; measure initiation, retention, overdose outcomes, quality, patient consent, and access by location while accounting for changes in local drug supply.",
    "noteMatches": []
  },
  "HGA-027": {
    "lawId": "HGA-027",
    "lawTitle": "Prevention Before Illness Becomes Severe",
    "sourceProposalId": "HFL-027",
    "sourceProposalTitle": "Preventive Healthcare Access Act",
    "category": "Physical and mental health",
    "sharedGoal": "Preventable disease and suffering are reduced through accessible preventive services.",
    "illustrativeLocalOption": "Reduce out-of-pocket and geographic barriers to recommended preventive care.",
    "risksAndSafeguards": "Use evidence-based recommendations and monitor unnecessary screening harms.",
    "suggestedMeasures": [
      "Preventive service uptake",
      "late-stage diagnosis rates"
    ],
    "intendedBenefits": [
      "Make recommended preventive services easier to obtain before illness becomes severe.",
      "Reduce cost and travel barriers that cause people to miss appropriate preventive care."
    ],
    "beneficiaries": [
      "People facing preventive-care barriers",
      "Communities underserved by preventive services"
    ],
    "howToTest": "Compare uptake of recommended services and later diagnosis stages across a phased access expansion; also measure false positives, unnecessary procedures, patient costs, and geographic access.",
    "noteMatches": [
      {
        "number": 19,
        "title": "Free checkup and dental cleaning",
        "relationship": "partial",
        "explanation": "Both improve access to preventive care. The note promises a free checkup and dental cleaning; the canonical option reduces barriers to recommended services without specifying a universal free package or claiming all screening is beneficial.",
        "mismatchExplanation": "Both improve access to preventive care. The note promises a free checkup and dental cleaning; the canonical option reduces barriers to recommended services without specifying a universal free package or claiming all screening is beneficial."
      }
    ]
  },
  "HGA-028": {
    "lawId": "HGA-028",
    "lawTitle": "Care Beyond Major Cities",
    "sourceProposalId": "HFL-028",
    "sourceProposalTitle": "Rural Healthcare Freedom Act",
    "category": "Physical and mental health",
    "sharedGoal": "Remote communities can reach appropriate health services without unreasonable burdens.",
    "illustrativeLocalOption": "Fund mobile services, telehealth, and emergency-care capacity where regional need is documented.",
    "risksAndSafeguards": "Address broadband, reimbursement, quality, and continuity of care.",
    "suggestedMeasures": [
      "Travel time to essential services",
      "avoidable rural transfers"
    ],
    "intendedBenefits": [
      "Reduce the travel burden of obtaining essential care in remote communities.",
      "Make suitable mobile, remote, and emergency services more available where need is documented."
    ],
    "beneficiaries": [
      "Rural and remote residents",
      "Patients far from essential health services"
    ],
    "howToTest": "Compare targeted regions with similar regions before and after service expansion; measure travel time, avoidable transfers, continuity, care quality, broadband reliability, and ongoing staffing and reimbursement costs.",
    "noteMatches": []
  },
  "HGA-029": {
    "lawId": "HGA-029",
    "lawTitle": "Medicines People Can Afford",
    "sourceProposalId": "HFL-029",
    "sourceProposalTitle": "Affordable Medicines Competition Act",
    "category": "Physical and mental health",
    "sharedGoal": "Essential treatments become more affordable while preserving safety and innovation.",
    "illustrativeLocalOption": "Improve timely generic and biosimilar competition and transparent prescription pricing.",
    "risksAndSafeguards": "Preserve drug quality, innovation incentives, and reliable supplies.",
    "suggestedMeasures": [
      "Out-of-pocket medicine spending",
      "generic uptake",
      "shortages"
    ],
    "intendedBenefits": [
      "Create more opportunities to obtain lower-cost generic and biosimilar medicines.",
      "Make prescription prices clearer when patients and purchasers compare treatment options."
    ],
    "beneficiaries": [
      "Patients using eligible medicines",
      "Households paying prescription costs"
    ],
    "howToTest": "Examine affected medicines against comparable markets around generic or biosimilar entry and pricing reforms; track out-of-pocket spending, uptake, shortages, product quality, and market responses.",
    "noteMatches": [
      {
        "number": 20,
        "title": "Faster generic approval",
        "relationship": "aligned",
        "explanation": "Both support timely generic competition to improve medicine affordability. The canonical option also includes biosimilars and transparent pricing, with quality, supply, and innovation safeguards; it is not a price-cap proposal.",
        "mismatchExplanation": null
      }
    ]
  },
  "HGA-030": {
    "lawId": "HGA-030",
    "lawTitle": "Healthy Food Within Reach",
    "sourceProposalId": "HFL-030",
    "sourceProposalTitle": "Healthy Food Access Act",
    "category": "Physical and mental health",
    "sharedGoal": "Communities make nourishing, culturally appropriate food easier to obtain.",
    "illustrativeLocalOption": "Expand nutritious-food incentives and support viable grocery access in underserved areas.",
    "risksAndSafeguards": "Avoid stigmatizing recipients and verify that retailers deliver usable access.",
    "suggestedMeasures": [
      "Food insecurity",
      "fruit and vegetable access",
      "food affordability"
    ],
    "intendedBenefits": [
      "Make nourishing food easier to buy in underserved communities.",
      "Help households afford food options that fit their needs and culture."
    ],
    "beneficiaries": [
      "Households facing food insecurity",
      "Residents of areas with poor grocery access"
    ],
    "howToTest": "Compare food-incentive and grocery-access pilots with similar communities; measure food insecurity, usable travel access, prices, purchases, retailer continuity, and participant experience.",
    "noteMatches": []
  },
  "HGA-031": {
    "lawId": "HGA-031",
    "lawTitle": "Childcare Families Can Rely On",
    "sourceProposalId": "HFL-031",
    "sourceProposalTitle": "Affordable Childcare for Every Family Act",
    "category": "Education and human development",
    "sharedGoal": "Caregivers can find safe, affordable childcare choices that work for their households.",
    "illustrativeLocalOption": "Scale quality childcare capacity and offer means-sensitive affordability assistance.",
    "risksAndSafeguards": "Prevent subsidies from simply increasing prices without expanding supply.",
    "suggestedMeasures": [
      "Childcare costs as share of income",
      "available slots"
    ],
    "intendedBenefits": [
      "Make quality childcare more affordable for families facing high costs.",
      "Expand the available places families can rely on for safe care."
    ],
    "beneficiaries": [
      "Families needing childcare",
      "Caregivers balancing work and care"
    ],
    "howToTest": "Compare eligible families and local childcare markets across a phased expansion; track net fees as a share of income, available slots, care quality, provider prices, workforce capacity, and public cost.",
    "noteMatches": []
  },
  "HGA-032": {
    "lawId": "HGA-032",
    "lawTitle": "Time to Welcome a New Child",
    "sourceProposalId": "HFL-032",
    "sourceProposalTitle": "Paid Parental Bonding Act",
    "category": "Education and human development",
    "sharedGoal": "Parents can bond with a new child without avoidable economic crisis.",
    "illustrativeLocalOption": "Establish paid, job-protected parental leave for births and adoptions through a sustainable financing model.",
    "risksAndSafeguards": "Protect smaller employers and equitable access across income groups.",
    "suggestedMeasures": [
      "Paid leave uptake",
      "parent-reported financial strain"
    ],
    "intendedBenefits": [
      "Give parents protected time to bond after a birth or adoption.",
      "Reduce the financial strain of taking that time away from paid work."
    ],
    "beneficiaries": [
      "Parents welcoming a child",
      "Families with limited access to paid parental leave"
    ],
    "howToTest": "Compare eligible parents before and after leave access with a suitable control group; measure leave uptake, financial strain, job retention, equitable access, employer adjustments, and financing sustainability.",
    "noteMatches": []
  },
  "HGA-033": {
    "lawId": "HGA-033",
    "lawTitle": "Strong Early Learning Choices",
    "sourceProposalId": "HFL-033",
    "sourceProposalTitle": "Voluntary Universal Preschool Act",
    "category": "Education and human development",
    "sharedGoal": "Young children have optional, high-quality opportunities to learn through play.",
    "illustrativeLocalOption": "Offer quality early education to families of three- and four-year-olds who choose it.",
    "risksAndSafeguards": "Preserve parental choice and avoid displacing effective existing providers.",
    "suggestedMeasures": [
      "Preschool access",
      "readiness measures",
      "parent choice"
    ],
    "intendedBenefits": [
      "Give more families the option of quality early education for their children.",
      "Create opportunities for young children to learn and play before school."
    ],
    "beneficiaries": [
      "Children of preschool age",
      "Families choosing early education"
    ],
    "howToTest": "Evaluate actual program quality and access using a phased rollout or oversubscription comparison; follow readiness and later school outcomes, parent choice, provider displacement, and cost rather than assuming durable gains.",
    "noteMatches": [
      {
        "number": 46,
        "title": "Free pre-K option",
        "relationship": "partial",
        "explanation": "Both offer optional preschool access. The note specifies a free pre-K option; the catalog specifies quality early education for children of three and four but leaves fees and financing unstated. Readiness and later outcomes require evaluation of the actual program.",
        "mismatchExplanation": "Both offer optional preschool access. The note specifies a free pre-K option; the catalog specifies quality early education for children of three and four but leaves fees and financing unstated. Readiness and later outcomes require evaluation of the actual program."
      }
    ]
  },
  "HGA-034": {
    "lawId": "HGA-034",
    "lawTitle": "Support in the Earliest Years",
    "sourceProposalId": "HFL-034",
    "sourceProposalTitle": "Early Childhood Development Act",
    "category": "Education and human development",
    "sharedGoal": "Families can access evidence-based developmental support when children need it.",
    "illustrativeLocalOption": "Offer voluntary developmental screening, home visiting, and timely early interventions.",
    "risksAndSafeguards": "Protect family privacy and avoid overdiagnosis or coercive participation.",
    "suggestedMeasures": [
      "Time to developmental support",
      "family satisfaction"
    ],
    "intendedBenefits": [
      "Help families identify developmental support their children may need.",
      "Reduce delays in reaching appropriate early interventions and voluntary home support."
    ],
    "beneficiaries": [
      "Young children needing developmental support",
      "Families seeking early-childhood guidance"
    ],
    "howToTest": "Compare offered voluntary screening and support with existing services; measure time to appropriate intervention, family satisfaction, developmental outcomes, false positives, privacy, and consent.",
    "noteMatches": []
  },
  "HGA-035": {
    "lawId": "HGA-035",
    "lawTitle": "Every Child Learns to Read",
    "sourceProposalId": "HFL-035",
    "sourceProposalTitle": "Every Child Can Read Act",
    "category": "Education and human development",
    "sharedGoal": "Every child gets the support needed to become a confident reader.",
    "illustrativeLocalOption": "Fund effective literacy instruction, educator training, and targeted tutoring.",
    "risksAndSafeguards": "Use independent evaluation and adapt instruction to each learner.",
    "suggestedMeasures": [
      "Grade-level reading proficiency",
      "progress among struggling readers"
    ],
    "intendedBenefits": [
      "Give struggling readers instruction and tutoring suited to their needs.",
      "Help educators identify and address gaps in children's reading progress."
    ],
    "beneficiaries": [
      "Children learning to read",
      "Learners needing additional literacy support"
    ],
    "howToTest": "Use a phased or randomized tutoring evaluation with independent reading assessments; track grade-level proficiency, progress of struggling readers, attendance, delivery quality, and whether effects persist as the program expands.",
    "noteMatches": [
      {
        "number": 41,
        "title": "Tutoring so every child reads by third grade",
        "relationship": "partial",
        "explanation": "Both use literacy support and tutoring. The note promises reading by third grade; the canonical option funds instruction, educator training, and targeted tutoring without guaranteeing a grade deadline or a fixed learning gain.",
        "mismatchExplanation": "Both use literacy support and tutoring. The note promises reading by third grade; the canonical option funds instruction, educator training, and targeted tutoring without guaranteeing a grade deadline or a fixed learning gain."
      }
    ]
  },
  "HGA-036": {
    "lawId": "HGA-036",
    "lawTitle": "Learning Without Hunger",
    "sourceProposalId": "HFL-036",
    "sourceProposalTitle": "Free Healthy School Meals Act",
    "category": "Education and human development",
    "sharedGoal": "Children can participate in school without preventable hunger.",
    "illustrativeLocalOption": "Provide nutritious school breakfast and lunch without means-tested stigma.",
    "risksAndSafeguards": "Measure nutritional quality, waste, and cost to districts.",
    "suggestedMeasures": [
      "Student food insecurity",
      "participation",
      "meal quality"
    ],
    "intendedBenefits": [
      "Give students access to nutritious breakfast and lunch during the school day.",
      "Remove the means-tested distinction that can discourage children from using school meals."
    ],
    "beneficiaries": [
      "School students",
      "Families facing food costs"
    ],
    "howToTest": "Compare schools as universal meals are introduced; measure student food insecurity, participation, nutritional quality, waste, district costs, and outcomes for children who previously missed meals.",
    "noteMatches": [
      {
        "number": 42,
        "title": "Free school meals",
        "relationship": "aligned",
        "explanation": "Both provide school meals without a means-tested distinction between children. The canonical option specifies nutritious breakfast and lunch and requires attention to quality, waste, and cost; no learning or discipline effect is assumed.",
        "mismatchExplanation": null
      }
    ]
  },
  "HGA-037": {
    "lawId": "HGA-037",
    "lawTitle": "Someone to Talk To at School",
    "sourceProposalId": "HFL-037",
    "sourceProposalTitle": "School Counseling Access Act",
    "category": "Education and human development",
    "sharedGoal": "Students can get appropriate guidance and wellbeing support.",
    "illustrativeLocalOption": "Increase access to qualified counselors and school mental-health professionals.",
    "risksAndSafeguards": "Avoid overloading staff and safeguard confidential student information.",
    "suggestedMeasures": [
      "Counselor caseloads",
      "wait times for student support"
    ],
    "intendedBenefits": [
      "Make qualified guidance and mental-health support easier for students to reach.",
      "Reduce the time students wait when they ask for help."
    ],
    "beneficiaries": [
      "Students seeking guidance or wellbeing support",
      "School communities with limited counseling capacity"
    ],
    "howToTest": "Compare schools receiving additional qualified staff with similar schools; track counselor caseloads, waiting time, completed support, student-reported access, confidentiality, and referrals for specialist care.",
    "noteMatches": []
  },
  "HGA-038": {
    "lawId": "HGA-038",
    "lawTitle": "Learn to Think and Disagree Well",
    "sourceProposalId": "HFL-038",
    "sourceProposalTitle": "Critical Thinking and Civic Virtue Act",
    "category": "Education and human development",
    "sharedGoal": "Education develops reasoning, empathy, inquiry, and civic understanding without ideological compulsion.",
    "illustrativeLocalOption": "Teach practical logic, media literacy, civil dialogue, empathy, and constitutional reasoning.",
    "risksAndSafeguards": "Keep curricula transparent and nonpartisan; protect freedom of conscience.",
    "suggestedMeasures": [
      "Critical-thinking assessments",
      "civic literacy",
      "student feedback"
    ],
    "intendedBenefits": [
      "Help students practice reasoning, media literacy, and constructive disagreement.",
      "Build opportunities to understand civic institutions and other people's perspectives."
    ],
    "beneficiaries": [
      "Students learning civic and reasoning skills",
      "School communities"
    ],
    "howToTest": "Independently evaluate transparent curricula against existing instruction using reasoning tasks and civic-literacy assessments; collect student feedback and audit partisan pressure or restrictions on freedom of conscience.",
    "noteMatches": []
  },
  "HGA-039": {
    "lawId": "HGA-039",
    "lawTitle": "Skills Through Real Experience",
    "sourceProposalId": "HFL-039",
    "sourceProposalTitle": "Earn While You Learn Act",
    "category": "Education and human development",
    "sharedGoal": "People can gain practical skills through accessible learning and work opportunities.",
    "illustrativeLocalOption": "Expand paid apprenticeships and employer-education partnerships in high-demand occupations.",
    "risksAndSafeguards": "Enforce training quality and prevent misuse as cheap labor.",
    "suggestedMeasures": [
      "Apprenticeship completions",
      "wages after training"
    ],
    "intendedBenefits": [
      "Let learners earn income while developing practical occupational skills.",
      "Create clearer routes from training into work in occupations with demonstrated demand."
    ],
    "beneficiaries": [
      "People entering skilled occupations",
      "Learners seeking paid alternatives to classroom-only study"
    ],
    "howToTest": "Follow comparable applicants offered apprenticeships and other training routes; measure completions, later wages, employment, training quality, employer demand, and protection against underpaid substitute labor.",
    "noteMatches": [
      {
        "number": 45,
        "title": "Apprenticeships funded like college",
        "relationship": "partial",
        "explanation": "Both expand apprenticeship routes. The note calls for funding parity with college; the canonical option expands paid apprenticeships and employer-education partnerships without specifying that funding rule or guaranteeing a debt-free outcome.",
        "mismatchExplanation": "Both expand apprenticeship routes. The note calls for funding parity with college; the canonical option expands paid apprenticeships and employer-education partnerships without specifying that funding rule or guaranteeing a debt-free outcome."
      }
    ]
  },
  "HGA-040": {
    "lawId": "HGA-040",
    "lawTitle": "Education Throughout Life",
    "sourceProposalId": "HFL-040",
    "sourceProposalTitle": "Lifetime Learning Accounts Act",
    "category": "Education and human development",
    "sharedGoal": "Adults can keep learning as technology, communities, and careers change.",
    "illustrativeLocalOption": "Create portable education credits for qualified short courses and credentials.",
    "risksAndSafeguards": "Prevent low-value training providers from capturing the subsidy.",
    "suggestedMeasures": [
      "Credential completion",
      "earnings and employment after training"
    ],
    "intendedBenefits": [
      "Help adults pay for suitable short courses and recognized credentials.",
      "Keep access to supported learning portable as jobs and circumstances change."
    ],
    "beneficiaries": [
      "Adults seeking new skills",
      "Workers changing occupations"
    ],
    "howToTest": "Compare eligible learners offered portable credits with a suitable comparison group; track credential completion, later employment and earnings, provider quality, deadweight spending, and misuse of subsidies.",
    "noteMatches": []
  },
  "HGA-041": {
    "lawId": "HGA-041",
    "lawTitle": "Predictable Time for Workers",
    "sourceProposalId": "HFL-041",
    "sourceProposalTitle": "Predictable Working Hours Act",
    "category": "Meaningful work, autonomy, and time",
    "sharedGoal": "Workers can plan their lives with reasonable notice and predictable arrangements.",
    "illustrativeLocalOption": "Require reasonable advance notice of schedules and compensation for certain late cancellations.",
    "risksAndSafeguards": "Allow genuine operational exceptions and proportionate rules for small workplaces.",
    "suggestedMeasures": [
      "Schedule changes with short notice",
      "worker income volatility"
    ],
    "intendedBenefits": [
      "Give workers more notice to arrange care, travel, and personal commitments.",
      "Reduce income uncertainty from qualifying last-minute shift cancellations."
    ],
    "beneficiaries": [
      "Workers with variable schedules",
      "Families planning around shift work"
    ],
    "howToTest": "Compare workplaces before and after scheduling rules with similar exempt workplaces; measure short-notice changes, income volatility, worker planning, staffing adjustments, and use of genuine operational exceptions.",
    "noteMatches": []
  },
  "HGA-042": {
    "lawId": "HGA-042",
    "lawTitle": "Time to Recover From Illness",
    "sourceProposalId": "HFL-042",
    "sourceProposalTitle": "Paid Sick Days Act",
    "category": "Meaningful work, autonomy, and time",
    "sharedGoal": "People can take necessary sick leave without punitive consequences.",
    "illustrativeLocalOption": "Guarantee a modest accrual of paid sick time with anti-retaliation protections.",
    "risksAndSafeguards": "Design fair accrual and administrative rules for varied job types.",
    "suggestedMeasures": [
      "Paid sick leave coverage",
      "illness-related job loss"
    ],
    "intendedBenefits": [
      "Let covered workers take necessary time to recover without losing all pay for that time.",
      "Protect workers from retaliation for using qualifying sick leave."
    ],
    "beneficiaries": [
      "Workers without adequate paid sick time",
      "Households dependent on those workers' earnings"
    ],
    "howToTest": "Compare newly covered workers with a credible comparison group; measure paid-leave coverage, leave use, illness-related job loss, workplace illness reports, employer costs, and retaliation complaints.",
    "noteMatches": [
      {
        "number": 6,
        "title": "Paid sick days",
        "relationship": "aligned",
        "explanation": "Both provide paid sick time so workers can take necessary leave. The canonical option specifies modest accrual and anti-retaliation protections; the note is number 6, not HFL-006, and no illness-reduction percentage is imported.",
        "mismatchExplanation": null
      }
    ]
  },
  "HGA-043": {
    "lawId": "HGA-043",
    "lawTitle": "Care for Family Without Losing Everything",
    "sourceProposalId": "HFL-043",
    "sourceProposalTitle": "Family Caregiving Leave Act",
    "category": "Meaningful work, autonomy, and time",
    "sharedGoal": "People can respond to major caregiving needs without needless financial harm.",
    "illustrativeLocalOption": "Offer paid caregiving leave for qualifying serious family health needs.",
    "risksAndSafeguards": "Protect program solvency and avoid punishing caregivers who work part-time.",
    "suggestedMeasures": [
      "Caregiver leave coverage",
      "job retention",
      "hardship rates"
    ],
    "intendedBenefits": [
      "Give workers protected financial support while meeting serious family care needs.",
      "Help caregivers remain connected to employment during a qualifying care episode."
    ],
    "beneficiaries": [
      "Workers caring for seriously ill family members",
      "Families facing major caregiving needs"
    ],
    "howToTest": "Follow eligible care episodes before and after paid leave expands; compare coverage, job retention, hardship, access for part-time workers, employer adjustments, and the cost of financing the program.",
    "noteMatches": []
  },
  "HGA-044": {
    "lawId": "HGA-044",
    "lawTitle": "People Are Paid What They Earn",
    "sourceProposalId": "HFL-044",
    "sourceProposalTitle": "Wage Theft Prevention Act",
    "category": "Meaningful work, autonomy, and time",
    "sharedGoal": "Workers can reliably receive wages and compensation owed to them.",
    "illustrativeLocalOption": "Improve wage enforcement, restitution speed, and protection against retaliation.",
    "risksAndSafeguards": "Keep complaint processes fair and accessible to both workers and employers.",
    "suggestedMeasures": [
      "Recovered unpaid wages",
      "case resolution time"
    ],
    "intendedBenefits": [
      "Help workers recover wages and compensation they are already owed.",
      "Make wage complaints easier to pursue without retaliation."
    ],
    "beneficiaries": [
      "Workers owed unpaid compensation",
      "Workers facing retaliation for wage complaints"
    ],
    "howToTest": "Compare wage-enforcement changes across comparable offices or jurisdictions; track recovered pay, resolution time, repeat violations, retaliation, complaint access, and fair handling of disputed claims.",
    "noteMatches": [
      {
        "number": 10,
        "title": "Wages paid within 2 weeks",
        "relationship": "partial",
        "explanation": "Both seek timely payment of earned wages. The note sets a two-week payment rule; the canonical option strengthens enforcement, restitution, and retaliation protections without setting that payroll deadline.",
        "mismatchExplanation": "Both seek timely payment of earned wages. The note sets a two-week payment rule; the canonical option strengthens enforcement, restitution, and retaliation protections without setting that payroll deadline."
      }
    ]
  },
  "HGA-045": {
    "lawId": "HGA-045",
    "lawTitle": "Fair Access to Professions",
    "sourceProposalId": "HFL-045",
    "sourceProposalTitle": "Freedom to Practice Your Profession Act",
    "category": "Meaningful work, autonomy, and time",
    "sharedGoal": "Qualified people are not blocked from lawful work by unnecessary barriers.",
    "illustrativeLocalOption": "Expand license reciprocity and remove requirements unrelated to demonstrable public safety.",
    "risksAndSafeguards": "Retain checks for competence and professions with meaningful risks.",
    "suggestedMeasures": [
      "Time to licensure",
      "interstate workforce mobility"
    ],
    "intendedBenefits": [
      "Reduce unnecessary delays when qualified people seek permission to practice.",
      "Make it easier to carry recognized skills across jurisdictional boundaries."
    ],
    "beneficiaries": [
      "Qualified workers seeking licenses",
      "Workers moving between jurisdictions"
    ],
    "howToTest": "Compare affected professions with suitable unchanged professions after reciprocity or requirement reforms; measure licensing time, mobility, workforce supply, consumer complaints, and safety outcomes.",
    "noteMatches": []
  },
  "HGA-046": {
    "lawId": "HGA-046",
    "lawTitle": "Freedom to Change Jobs",
    "sourceProposalId": "HFL-046",
    "sourceProposalTitle": "Worker Mobility Act",
    "category": "Meaningful work, autonomy, and time",
    "sharedGoal": "People can pursue better opportunities without unfair restrictions.",
    "illustrativeLocalOption": "Restrict noncompete clauses that unreasonably limit job changes or new businesses.",
    "risksAndSafeguards": "Allow legitimate protections for trade secrets and narrowly tailored confidentiality.",
    "suggestedMeasures": [
      "Job mobility",
      "wage growth",
      "startup formation"
    ],
    "intendedBenefits": [
      "Give workers more freedom to pursue better jobs or start enterprises.",
      "Reduce contractual barriers that prevent skills from moving to willing employers."
    ],
    "beneficiaries": [
      "Workers subject to unreasonable noncompetes",
      "People starting businesses or changing employers"
    ],
    "howToTest": "Compare similarly situated workers and firms around a noncompete-rule change; track job moves, wages, business formation, enforcement disputes, and trade-secret protections.",
    "noteMatches": []
  },
  "HGA-047": {
    "lawId": "HGA-047",
    "lawTitle": "Safety in Hot or Hazardous Work",
    "sourceProposalId": "HFL-047",
    "sourceProposalTitle": "Safe Work in Extreme Heat Act",
    "category": "Meaningful work, autonomy, and time",
    "sharedGoal": "Employers and workers reduce predictable risks in dangerous conditions.",
    "illustrativeLocalOption": "Require proportionate heat-safety plans including water, rest, shade, and acclimatization.",
    "risksAndSafeguards": "Adapt thresholds to actual working conditions and implementation costs.",
    "suggestedMeasures": [
      "Heat-related illness at work",
      "compliance rates"
    ],
    "intendedBenefits": [
      "Make water, rest, shade, and acclimatization part of planning for hot work.",
      "Reduce workers' exposure to preventable heat hazards."
    ],
    "beneficiaries": [
      "Workers exposed to dangerous heat",
      "Workplaces managing heat risks"
    ],
    "howToTest": "Evaluate compliance and heat-related illness in comparable workplaces across weather-adjusted periods; measure actual access to protections, reporting changes, work conditions, and implementation costs.",
    "noteMatches": []
  },
  "HGA-048": {
    "lawId": "HGA-048",
    "lawTitle": "A Fair Chance to Share in Success",
    "sourceProposalId": "HFL-048",
    "sourceProposalTitle": "Employee Ownership Expansion Act",
    "category": "Meaningful work, autonomy, and time",
    "sharedGoal": "People can access voluntary ways to share the value their work creates.",
    "illustrativeLocalOption": "Support voluntary employee ownership and transparent profit-sharing through targeted assistance.",
    "risksAndSafeguards": "Avoid concentrated retirement risk and coercive stock arrangements.",
    "suggestedMeasures": [
      "Employee ownership participation",
      "business longevity"
    ],
    "intendedBenefits": [
      "Expand voluntary opportunities for employees to share in business value.",
      "Help workplaces establish understandable ownership or profit-sharing arrangements."
    ],
    "beneficiaries": [
      "Employees choosing ownership or profit-sharing",
      "Businesses considering employee ownership"
    ],
    "howToTest": "Compare supported firms with suitable similar firms over time; measure employee participation, income and wealth distribution, business survival, transparency, and concentration of retirement risk.",
    "noteMatches": []
  },
  "HGA-049": {
    "lawId": "HGA-049",
    "lawTitle": "Better Ways to Organize Work",
    "sourceProposalId": "HFL-049",
    "sourceProposalTitle": "Four-Day Workweek Experiment Act",
    "category": "Meaningful work, autonomy, and time",
    "sharedGoal": "Communities and workplaces can test schedules that improve wellbeing and productivity.",
    "illustrativeLocalOption": "Fund opt-in shorter-workweek trials with independent measurement of output, staffing, and well-being.",
    "risksAndSafeguards": "Do not infer one work pattern suits every sector or shift worker.",
    "suggestedMeasures": [
      "Productivity per hour",
      "employee well-being",
      "service quality"
    ],
    "intendedBenefits": [
      "Give willing workplaces a structured way to test shorter working schedules.",
      "Identify arrangements that might improve staff wellbeing while maintaining useful output."
    ],
    "beneficiaries": [
      "Workers and employers volunteering for trials",
      "Service users affected by trial schedules"
    ],
    "howToTest": "Run preregistered opt-in trials with comparable control workplaces; measure total output and output per hour, staffing, wellbeing, pay, service quality, and differences between sectors and shifts.",
    "noteMatches": []
  },
  "HGA-050": {
    "lawId": "HGA-050",
    "lawTitle": "Time for Life Outside Work",
    "sourceProposalId": "HFL-050",
    "sourceProposalTitle": "Right to Disconnect Act",
    "category": "Meaningful work, autonomy, and time",
    "sharedGoal": "People can rest and maintain relationships without unreasonable always-on demands.",
    "illustrativeLocalOption": "Protect covered workers against nonessential off-duty contact demands unless compensated or genuinely on-call.",
    "risksAndSafeguards": "Define emergency exceptions and fair treatment for flexible schedules.",
    "suggestedMeasures": [
      "Unpaid after-hours work",
      "worker stress",
      "response expectations"
    ],
    "intendedBenefits": [
      "Protect time for rest, family, and community outside covered working hours.",
      "Clarify when off-duty availability requires compensation or an on-call arrangement."
    ],
    "beneficiaries": [
      "Workers facing nonessential off-duty demands",
      "Households affected by always-on work expectations"
    ],
    "howToTest": "Compare covered workplaces before and after rules with similar workplaces; measure unpaid after-hours work, stress, response expectations, compensated availability, and the handling of emergencies and flexible schedules.",
    "noteMatches": []
  },
  "HGA-051": {
    "lawId": "HGA-051",
    "lawTitle": "Welcoming Community Places",
    "sourceProposalId": "HFL-051",
    "sourceProposalTitle": "Third Places for Everyone Act",
    "category": "Friendship, community, and belonging",
    "sharedGoal": "People can find affordable places to meet, play, create, and belong.",
    "illustrativeLocalOption": "Support accessible noncommercial gathering spaces such as rec centers and community halls.",
    "risksAndSafeguards": "Provide stable operating budgets and ensure spaces welcome diverse residents.",
    "suggestedMeasures": [
      "Access to free gathering spaces",
      "repeat attendance"
    ],
    "intendedBenefits": [
      "Create more accessible places to meet or take part without having to buy something.",
      "Give residents dependable spaces for recreation, creativity, and shared activities."
    ],
    "beneficiaries": [
      "Residents needing affordable gathering spaces",
      "Community groups seeking meeting places"
    ],
    "howToTest": "Compare access and repeat attendance before and after gathering spaces receive support; measure who can participate, operating continuity, accessibility, perceived belonging, and ongoing costs across neighborhoods.",
    "noteMatches": []
  },
  "HGA-052": {
    "lawId": "HGA-052",
    "lawTitle": "Libraries for Everyone",
    "sourceProposalId": "HFL-052",
    "sourceProposalTitle": "Libraries as Community Centers Act",
    "category": "Friendship, community, and belonging",
    "sharedGoal": "Communities have trusted, inclusive places for knowledge, tools, and learning.",
    "illustrativeLocalOption": "Expand library hours, meeting rooms, and community programs where demand supports them.",
    "risksAndSafeguards": "Protect library independence and balance staffing and security needs.",
    "suggestedMeasures": [
      "Evening hours",
      "program participation",
      "free room availability"
    ],
    "intendedBenefits": [
      "Make library spaces and programs available at times more residents can use them.",
      "Provide inclusive places for learning, meetings, and access to community resources."
    ],
    "beneficiaries": [
      "Library users",
      "Residents seeking free learning and meeting spaces"
    ],
    "howToTest": "Pilot added hours and programs where demand is documented; compare evening use, program participation, room availability, unmet demand, staffing, security, and costs with similar branches.",
    "noteMatches": [
      {
        "number": 50,
        "title": "Libraries open 7 days",
        "relationship": "partial",
        "explanation": "Both extend access to libraries. The note requires opening seven days a week; the canonical option expands hours, rooms, and programs where demand supports them and does not set a universal opening schedule.",
        "mismatchExplanation": "Both extend access to libraries. The note requires opening seven days a week; the canonical option expands hours, rooms, and programs where demand supports them and does not set a universal opening schedule."
      }
    ]
  },
  "HGA-053": {
    "lawId": "HGA-053",
    "lawTitle": "Nature and Play Near Home",
    "sourceProposalId": "HFL-053",
    "sourceProposalTitle": "A Park in Every Neighborhood Act",
    "category": "Friendship, community, and belonging",
    "sharedGoal": "People have safe access to parks and everyday outdoor spaces.",
    "illustrativeLocalOption": "Prioritize safe, accessible parks and playgrounds in neighborhoods with the biggest deficits.",
    "risksAndSafeguards": "Fund maintenance, accessibility, and neighborhood input.",
    "suggestedMeasures": [
      "Residents within a short walk of a park",
      "park usage"
    ],
    "intendedBenefits": [
      "Bring safe outdoor play and recreation closer to underserved neighborhoods.",
      "Give more residents accessible places to spend time outside near home."
    ],
    "beneficiaries": [
      "Residents lacking nearby parks",
      "Children and people needing accessible outdoor space"
    ],
    "howToTest": "Map safe walking access before and after park investment and compare similar neighborhoods; measure use across resident groups, accessibility, safety, maintenance, and displacement pressures.",
    "noteMatches": [
      {
        "number": 56,
        "title": "A park within a 10-minute walk",
        "relationship": "partial",
        "explanation": "Both improve nearby park access. The note sets a ten-minute walking target; the canonical option prioritizes neighborhoods with the greatest deficits and measures a short walk without adopting that exact threshold.",
        "mismatchExplanation": "Both improve nearby park access. The note sets a ten-minute walking target; the canonical option prioritizes neighborhoods with the greatest deficits and measures a short walk without adopting that exact threshold."
      }
    ]
  },
  "HGA-054": {
    "lawId": "HGA-054",
    "lawTitle": "Opportunities to Share Meals",
    "sourceProposalId": "HFL-054",
    "sourceProposalTitle": "Community Dinner Act",
    "category": "Friendship, community, and belonging",
    "sharedGoal": "Communities can reduce isolation through voluntary, welcoming gatherings.",
    "illustrativeLocalOption": "Offer small competitive grants for free, welcoming community meals.",
    "risksAndSafeguards": "Use transparent selection and food safety practices; avoid exclusion.",
    "suggestedMeasures": [
      "Attendance diversity",
      "repeat participation",
      "participant satisfaction"
    ],
    "intendedBenefits": [
      "Create welcoming opportunities for neighbors to share a meal.",
      "Help people who want connection participate without paying for the gathering."
    ],
    "beneficiaries": [
      "Residents seeking voluntary social connection",
      "People facing cost barriers to shared meals"
    ],
    "howToTest": "Evaluate supported meals using participation records and voluntary follow-up; compare attendance diversity, repeat participation, satisfaction, connection, food safety, and cost with similar community activities.",
    "noteMatches": []
  },
  "HGA-055": {
    "lawId": "HGA-055",
    "lawTitle": "Groups Built Around Shared Interests",
    "sourceProposalId": "HFL-055",
    "sourceProposalTitle": "Community Clubs Starter Act",
    "category": "Friendship, community, and belonging",
    "sharedGoal": "People can join safe, accessible clubs and activities that reflect their interests.",
    "illustrativeLocalOption": "Provide microgrants and meeting access for recurring community groups.",
    "risksAndSafeguards": "Keep grants viewpoint-neutral and ensure simple reporting.",
    "suggestedMeasures": [
      "Number of active clubs",
      "sustained participation"
    ],
    "intendedBenefits": [
      "Help residents establish recurring clubs around shared interests.",
      "Reduce small funding and meeting-space barriers to sustained participation."
    ],
    "beneficiaries": [
      "Residents starting or joining community groups",
      "Groups lacking affordable meeting space"
    ],
    "howToTest": "Compare eligible groups receiving microgrants or rooms with similar applicants; track active clubs, sustained attendance, accessibility, viewpoint-neutral awards, reporting burden, and cost.",
    "noteMatches": []
  },
  "HGA-056": {
    "lawId": "HGA-056",
    "lawTitle": "Trusted Mentors for Young People",
    "sourceProposalId": "HFL-056",
    "sourceProposalTitle": "Youth Mentorship for All Act",
    "category": "Friendship, community, and belonging",
    "sharedGoal": "Young people can connect with supportive adults and positive opportunities.",
    "illustrativeLocalOption": "Increase access to supervised mentoring programs with vetted, trained volunteers.",
    "risksAndSafeguards": "Require child-safety checks, clear consent, and program evaluation.",
    "suggestedMeasures": [
      "Mentoring relationship retention",
      "youth-reported support"
    ],
    "intendedBenefits": [
      "Give more young people access to a supportive, vetted adult mentor.",
      "Create supervised opportunities for guidance and positive activities."
    ],
    "beneficiaries": [
      "Young people seeking mentors",
      "Families seeking supervised mentoring opportunities"
    ],
    "howToTest": "Evaluate supervised programs against a credible comparison; track relationship retention, youth-reported support, participation, safeguarding incidents, consent, and training quality over time.",
    "noteMatches": []
  },
  "HGA-057": {
    "lawId": "HGA-057",
    "lawTitle": "Friendship Across Generations",
    "sourceProposalId": "HFL-057",
    "sourceProposalTitle": "Intergenerational Friendship Act",
    "category": "Friendship, community, and belonging",
    "sharedGoal": "People of different ages have more chances to help and learn from one another.",
    "illustrativeLocalOption": "Support voluntary activities connecting older and younger residents.",
    "risksAndSafeguards": "Provide safeguarding, accessibility, and meaningful mutual participation.",
    "suggestedMeasures": [
      "Cross-age program participation",
      "loneliness indicators"
    ],
    "intendedBenefits": [
      "Create voluntary opportunities for older and younger residents to learn from each other.",
      "Help people build relationships beyond their own age group."
    ],
    "beneficiaries": [
      "Older residents choosing cross-age activities",
      "Younger residents choosing cross-age activities"
    ],
    "howToTest": "Compare participants offered accessible cross-age programs with a suitable comparison group; measure sustained participation, mutual benefit, loneliness indicators, consent, and safeguarding rather than attendance alone.",
    "noteMatches": []
  },
  "HGA-058": {
    "lawId": "HGA-058",
    "lawTitle": "Support Against Isolation",
    "sourceProposalId": "HFL-058",
    "sourceProposalTitle": "Social Connection Prescription Act",
    "category": "Friendship, community, and belonging",
    "sharedGoal": "People who want connection can access respectful, voluntary support.",
    "illustrativeLocalOption": "Pilot voluntary referrals from providers to vetted clubs, classes, and community groups.",
    "risksAndSafeguards": "Do not medicalize ordinary solitude or replace needed clinical treatment.",
    "suggestedMeasures": [
      "Follow-through on referrals",
      "perceived social support"
    ],
    "intendedBenefits": [
      "Help people who want social connection find suitable local groups.",
      "Make voluntary referrals easier to turn into meaningful participation."
    ],
    "beneficiaries": [
      "People seeking support against isolation",
      "Patients who choose community referrals"
    ],
    "howToTest": "Pilot voluntary referrals with a suitable comparison group; track follow-through, perceived social support, sustained participation, accessibility, and whether referrals supplement rather than displace needed clinical treatment.",
    "noteMatches": []
  },
  "HGA-059": {
    "lawId": "HGA-059",
    "lawTitle": "Art and Culture for Everyone",
    "sourceProposalId": "HFL-059",
    "sourceProposalTitle": "Public Arts and Music Act",
    "category": "Friendship, community, and belonging",
    "sharedGoal": "People can create and enjoy cultural life regardless of income or background.",
    "illustrativeLocalOption": "Support local arts studios, concerts, theater, and low-cost creative instruction.",
    "risksAndSafeguards": "Award funding transparently with artistic independence.",
    "suggestedMeasures": [
      "Community arts participation",
      "access by neighborhood"
    ],
    "intendedBenefits": [
      "Make local arts and creative instruction more accessible across income groups.",
      "Give communities more opportunities to create and enjoy cultural work together."
    ],
    "beneficiaries": [
      "Residents facing barriers to cultural participation",
      "Local creators and arts participants"
    ],
    "howToTest": "Compare participation and access across neighborhoods before and after arts support; evaluate affordability, sustained programming, transparent awards, artistic independence, and the cost of reaching underserved residents.",
    "noteMatches": []
  },
  "HGA-060": {
    "lawId": "HGA-060",
    "lawTitle": "Making It Easier to Help",
    "sourceProposalId": "HFL-060",
    "sourceProposalTitle": "Volunteer Without Barriers Act",
    "category": "Friendship, community, and belonging",
    "sharedGoal": "People who want to volunteer can contribute safely with fewer avoidable obstacles.",
    "illustrativeLocalOption": "Reimburse qualifying childcare, transport, and accessibility expenses for approved volunteer work.",
    "risksAndSafeguards": "Keep paperwork light and avoid displacing paid work.",
    "suggestedMeasures": [
      "Volunteer participation",
      "volunteer retention",
      "reimbursement uptake"
    ],
    "intendedBenefits": [
      "Reduce care, transport, and accessibility costs that prevent people from volunteering.",
      "Help willing volunteers continue contributing to approved community activities."
    ],
    "beneficiaries": [
      "Volunteers facing participation expenses",
      "Community organizations needing volunteers"
    ],
    "howToTest": "Compare eligible volunteers offered reimbursements with a suitable comparison group; measure participation, retention, uptake, paperwork burden, access, and any displacement of paid employment.",
    "noteMatches": []
  },
  "HGA-061": {
    "lawId": "HGA-061",
    "lawTitle": "Justice People Can Reach",
    "sourceProposalId": "HFL-061",
    "sourceProposalTitle": "Civil Justice for Everyone Act",
    "category": "Justice, dignity, and second chances",
    "sharedGoal": "People can understand and use fair legal processes regardless of wealth.",
    "illustrativeLocalOption": "Expand legal support for qualifying housing, debt, family, and other high-stakes civil matters.",
    "risksAndSafeguards": "Preserve attorney independence and set clear eligibility rules.",
    "suggestedMeasures": [
      "Unrepresented case share",
      "fair-resolution outcomes"
    ],
    "intendedBenefits": [
      "Help people with limited resources understand and use important civil legal processes.",
      "Provide qualified support when housing, debt, or family disputes carry serious consequences."
    ],
    "beneficiaries": [
      "People eligible for civil legal assistance",
      "Unrepresented parties in high-stakes civil matters"
    ],
    "howToTest": "Evaluate expanded legal support with an appropriate comparison while preserving due process; measure representation, comprehension, fair-resolution outcomes, case duration, access, and attorney independence.",
    "noteMatches": []
  },
  "HGA-062": {
    "lawId": "HGA-062",
    "lawTitle": "Meaningful Second Chances",
    "sourceProposalId": "HFL-062",
    "sourceProposalTitle": "Second Chance Records Act",
    "category": "Justice, dignity, and second chances",
    "sharedGoal": "People who have completed lawful obligations can rebuild their lives when safely appropriate.",
    "illustrativeLocalOption": "Seal eligible criminal records after suitable periods and conditions, with public-safety exceptions.",
    "risksAndSafeguards": "Balance rehabilitation, victim interests, and safety-sensitive screening.",
    "suggestedMeasures": [
      "Employment after record sealing",
      "recidivism",
      "processing time"
    ],
    "intendedBenefits": [
      "Reduce eligible record barriers faced by people rebuilding their working lives.",
      "Make lawful second-chance relief more accessible after required conditions are met."
    ],
    "beneficiaries": [
      "People eligible for criminal-record sealing",
      "Families supported by people seeking a second chance"
    ],
    "howToTest": "Compare similarly eligible people around sealing access or timing changes; measure employment, processing time, recidivism, screening exceptions, and victim interests without assuming sealed records erase every barrier.",
    "noteMatches": [
      {
        "number": 63,
        "title": "Clearing minor records",
        "relationship": "aligned",
        "explanation": "Both offer relief from eligible criminal-record barriers. The canonical mechanism seals records after suitable periods and conditions with public-safety exceptions; it does not erase every record or guarantee an earnings increase.",
        "mismatchExplanation": null
      }
    ]
  },
  "HGA-063": {
    "lawId": "HGA-063",
    "lawTitle": "Fair Defense for Every Accused Person",
    "sourceProposalId": "HFL-063",
    "sourceProposalTitle": "Effective Public Defense Act",
    "category": "Justice, dignity, and second chances",
    "sharedGoal": "People facing criminal accusations have meaningful access to legal counsel and due process.",
    "illustrativeLocalOption": "Fund public defender staffing, training, and manageable caseloads.",
    "risksAndSafeguards": "Protect independent legal representation and outcome transparency.",
    "suggestedMeasures": [
      "Defender caseloads",
      "access to counsel",
      "case delays"
    ],
    "intendedBenefits": [
      "Give accused people meaningful access to independent legal representation.",
      "Help public defenders devote adequate time and preparation to each case."
    ],
    "beneficiaries": [
      "People eligible for public defense",
      "Accused people facing overloaded defense services"
    ],
    "howToTest": "Compare defender offices as staffing and training improve; track caseloads, timely access to counsel, case delays, quality audits, client experience, funding, and preservation of independent representation.",
    "noteMatches": []
  },
  "HGA-064": {
    "lawId": "HGA-064",
    "lawTitle": "Restoration When People Choose It",
    "sourceProposalId": "HFL-064",
    "sourceProposalTitle": "Restorative Justice Choice Act",
    "category": "Justice, dignity, and second chances",
    "sharedGoal": "Victims and communities can consider safe, voluntary restorative approaches when appropriate.",
    "illustrativeLocalOption": "Provide professionally supervised, voluntary restorative processes for carefully screened cases.",
    "risksAndSafeguards": "Require informed victim consent and forbid coercive participation.",
    "suggestedMeasures": [
      "Victim satisfaction",
      "agreements completed",
      "reoffending"
    ],
    "intendedBenefits": [
      "Offer willing victims and participants a supervised opportunity to address harm.",
      "Create an additional route to agreed repair in carefully screened cases."
    ],
    "beneficiaries": [
      "Victims choosing an eligible restorative process",
      "Willing participants in suitable cases"
    ],
    "howToTest": "Evaluate carefully screened voluntary programs with a suitable comparison; measure victim satisfaction, completed agreements, later harm, reoffending, consent, and any pressure to participate.",
    "noteMatches": []
  },
  "HGA-065": {
    "lawId": "HGA-065",
    "lawTitle": "Fair and Accessible Jury Service",
    "sourceProposalId": "HFL-065",
    "sourceProposalTitle": "Fair Jury Service Act",
    "category": "Justice, dignity, and second chances",
    "sharedGoal": "People can fulfill civic legal duties without unreasonable hardship or exclusion.",
    "illustrativeLocalOption": "Increase juror compensation and reimburse essential care and travel expenses.",
    "risksAndSafeguards": "Keep selection fair and ensure genuine funding.",
    "suggestedMeasures": [
      "Juror hardship exemptions",
      "jury representativeness"
    ],
    "intendedBenefits": [
      "Reduce the financial hardship of serving on a jury.",
      "Make jury participation more feasible for people with care or travel responsibilities."
    ],
    "beneficiaries": [
      "People summoned for jury service",
      "Jurors facing lost income or essential expenses"
    ],
    "howToTest": "Compare jury pools before and after compensation and reimbursement changes; measure hardship exemptions, attendance, representativeness, claim access, selection fairness, and public cost.",
    "noteMatches": []
  },
  "HGA-066": {
    "lawId": "HGA-066",
    "lawTitle": "Safety and Independence for Survivors",
    "sourceProposalId": "HFL-066",
    "sourceProposalTitle": "Survivor Safety and Independence Act",
    "category": "Justice, dignity, and second chances",
    "sharedGoal": "People facing violence or abuse can obtain practical protection and support.",
    "illustrativeLocalOption": "Expand confidential emergency housing, protective services, and legal assistance.",
    "risksAndSafeguards": "Prioritize survivor consent, privacy, and effective safety planning.",
    "suggestedMeasures": [
      "Survivor access to safe housing",
      "repeat victimization"
    ],
    "intendedBenefits": [
      "Help survivors reach confidential safe housing and practical protection.",
      "Support survivors in making informed choices about safety and legal assistance."
    ],
    "beneficiaries": [
      "People facing violence or abuse",
      "Survivors needing housing or legal support"
    ],
    "howToTest": "Evaluate service expansion with survivor-led consent and secure data; track timely safe housing, unmet need, repeat victimization, autonomy, privacy incidents, and service continuity without exposing participants.",
    "noteMatches": []
  },
  "HGA-067": {
    "lawId": "HGA-067",
    "lawTitle": "Inclusion by Design",
    "sourceProposalId": "HFL-067",
    "sourceProposalTitle": "Disability Inclusion by Design Act",
    "category": "Justice, dignity, and second chances",
    "sharedGoal": "People with disabilities can participate with dignity in public and everyday life.",
    "illustrativeLocalOption": "Strengthen accessible public services, transit, buildings, and government websites.",
    "risksAndSafeguards": "Set achievable schedules and consult people with disabilities directly.",
    "suggestedMeasures": [
      "Accessibility compliance",
      "service access complaints"
    ],
    "intendedBenefits": [
      "Make public buildings, transport, services, and websites easier to use with a disability.",
      "Reduce exclusion from everyday civic and community participation."
    ],
    "beneficiaries": [
      "People with disabilities",
      "People assisting someone who faces access barriers"
    ],
    "howToTest": "Audit accessibility with disabled users before and after improvements; measure successful service completion, physical and digital barriers, complaints, actual use, implementation schedules, and cost.",
    "noteMatches": []
  },
  "HGA-068": {
    "lawId": "HGA-068",
    "lawTitle": "Dignity and Choice in Later Life",
    "sourceProposalId": "HFL-068",
    "sourceProposalTitle": "Aging With Dignity at Home Act",
    "category": "Justice, dignity, and second chances",
    "sharedGoal": "Older people can access support that respects their autonomy and relationships.",
    "illustrativeLocalOption": "Expand home modifications, community-based care, and respite options for carers.",
    "risksAndSafeguards": "Protect choice, quality, and fiscal sustainability.",
    "suggestedMeasures": [
      "Avoidable institutionalization",
      "caregiver burnout",
      "home care access"
    ],
    "intendedBenefits": [
      "Give older residents more options to remain at home with appropriate support.",
      "Offer carers practical relief while preserving the older person's choices."
    ],
    "beneficiaries": [
      "Older people choosing community-based support",
      "Family and unpaid carers"
    ],
    "howToTest": "Follow comparable eligible households as home support expands; measure avoidable institutionalization, home-care access, safety, personal choice, caregiver burnout, quality, and total care costs.",
    "noteMatches": []
  },
  "HGA-069": {
    "lawId": "HGA-069",
    "lawTitle": "A Stable Future for Young People in Care",
    "sourceProposalId": "HFL-069",
    "sourceProposalTitle": "Foster Youth Independence Act",
    "category": "Justice, dignity, and second chances",
    "sharedGoal": "Young people leaving care have meaningful opportunities for housing, learning, and support.",
    "illustrativeLocalOption": "Provide transition housing, education assistance, and career support for eligible young adults.",
    "risksAndSafeguards": "Center youth consent and track outcomes beyond program participation.",
    "suggestedMeasures": [
      "Stable housing after foster care",
      "education and employment outcomes"
    ],
    "intendedBenefits": [
      "Help young people leaving care secure a stable place to live.",
      "Provide support for education and work during the transition to independence."
    ],
    "beneficiaries": [
      "Eligible young adults leaving foster care",
      "Young people needing transition support"
    ],
    "howToTest": "Follow eligible young adults offered transition support and a credible comparison group beyond program exit; measure housing stability, education, employment, consent, unmet needs, and costs.",
    "noteMatches": []
  },
  "HGA-070": {
    "lawId": "HGA-070",
    "lawTitle": "Peaceful Local Conflict Resolution",
    "sourceProposalId": "HFL-070",
    "sourceProposalTitle": "Community Conflict Resolution Act",
    "category": "Justice, dignity, and second chances",
    "sharedGoal": "Communities have accessible ways to address disputes before they escalate.",
    "illustrativeLocalOption": "Make voluntary, qualified mediation accessible for suitable civil and neighborhood disagreements.",
    "risksAndSafeguards": "Do not pressure vulnerable parties to settle or undermine legal rights.",
    "suggestedMeasures": [
      "Mediation resolution rate",
      "repeated disputes",
      "participant satisfaction"
    ],
    "intendedBenefits": [
      "Give people a voluntary way to address suitable disputes before they escalate.",
      "Help participants reach workable agreements while retaining their legal rights."
    ],
    "beneficiaries": [
      "People in suitable neighborhood or civil disputes",
      "Communities affected by repeated conflicts"
    ],
    "howToTest": "Compare suitable disputes offered qualified mediation with existing resolution routes; measure completed agreements, repeat disputes, satisfaction, access, coercion complaints, and protection of vulnerable parties.",
    "noteMatches": []
  },
  "HGA-071": {
    "lawId": "HGA-071",
    "lawTitle": "Trustworthy Civic Participation",
    "sourceProposalId": "HFL-071",
    "sourceProposalTitle": "Secure and Convenient Voting Act",
    "category": "Democracy, wisdom, and government",
    "sharedGoal": "People can participate securely and meaningfully in lawful public decisions.",
    "illustrativeLocalOption": "Expand accessible voting options and require verifiable paper-backed audits and transparent security standards.",
    "risksAndSafeguards": "Respect state administration and protect eligibility, privacy, and accessibility.",
    "suggestedMeasures": [
      "Eligible voter participation",
      "audit completion",
      "access barriers"
    ],
    "intendedBenefits": [
      "Make lawful voting more accessible to eligible people.",
      "Give the public verifiable records and transparent checks on election administration."
    ],
    "beneficiaries": [
      "Eligible voters",
      "Voters facing accessibility barriers"
    ],
    "howToTest": "Evaluate access changes and independently audit election processes; measure eligible participation, access barriers, paper-backed audit completion, security incidents, privacy, and administrative cost.",
    "noteMatches": []
  },
  "HGA-072": {
    "lawId": "HGA-072",
    "lawTitle": "People Can Put Issues on the Agenda",
    "sourceProposalId": "HFL-072",
    "sourceProposalTitle": "Citizen Legislative Agenda Act",
    "category": "Democracy, wisdom, and government",
    "sharedGoal": "Residents have clear ways to raise problems and receive a response.",
    "illustrativeLocalOption": "Require public hearings for proposals exceeding verified constituent support thresholds.",
    "risksAndSafeguards": "Prevent spam, identity abuse, and disproportionate influence by organized groups.",
    "suggestedMeasures": [
      "Eligible petitions heard",
      "time to hearing",
      "participation diversity"
    ],
    "intendedBenefits": [
      "Give residents a clear route to put supported proposals before public officials.",
      "Make the response to qualifying constituent petitions more visible and timely."
    ],
    "beneficiaries": [
      "Residents organizing qualifying petitions",
      "Constituents seeking a hearing on local concerns"
    ],
    "howToTest": "Track verified petitions before and after hearing requirements; measure qualifying petitions heard, time to hearing, participation diversity, official responses, identity abuse, and unequal organizational influence.",
    "noteMatches": []
  },
  "HGA-073": {
    "lawId": "HGA-073",
    "lawTitle": "Representative Public Deliberation",
    "sourceProposalId": "HFL-073",
    "sourceProposalTitle": "Citizens' Assembly Act",
    "category": "Democracy, wisdom, and government",
    "sharedGoal": "Diverse communities can deliberate together using fair and transparent processes.",
    "illustrativeLocalOption": "Convene paid, randomly selected resident panels to study questions and publish recommendations.",
    "risksAndSafeguards": "Make sampling representative and recommendations advisory, not binding.",
    "suggestedMeasures": [
      "Assembly completion",
      "participant diversity",
      "transparency measures"
    ],
    "intendedBenefits": [
      "Bring a wider range of residents into informed discussion of public questions.",
      "Publish reasoned public recommendations through a transparent advisory process."
    ],
    "beneficiaries": [
      "Residents selected for deliberative panels",
      "Communities considering the panels' recommendations"
    ],
    "howToTest": "Audit random selection and paid participation, then assess diversity, completion, information balance, recommendation transparency, and official responses; distinguish advisory deliberation from binding decision authority.",
    "noteMatches": [
      {
        "number": 95,
        "title": "Citizen panels review major bills",
        "relationship": "aligned",
        "explanation": "Both use randomly selected residents to study public questions and make recommendations. The canonical option specifies paid, representative, transparent panels whose recommendations remain advisory.",
        "mismatchExplanation": null
      }
    ]
  },
  "HGA-074": {
    "lawId": "HGA-074",
    "lawTitle": "Visible Influence on Decisions",
    "sourceProposalId": "HFL-074",
    "sourceProposalTitle": "Transparent Political Influence Act",
    "category": "Democracy, wisdom, and government",
    "sharedGoal": "People can see who seeks to influence public policy and how.",
    "illustrativeLocalOption": "Improve timely disclosure of lobbying and significant political financing.",
    "risksAndSafeguards": "Respect constitutional speech and association protections and legitimate privacy.",
    "suggestedMeasures": [
      "Disclosure timeliness",
      "compliance rates",
      "public access"
    ],
    "intendedBenefits": [
      "Make lobbying and significant political financing easier for the public to inspect.",
      "Help residents trace declared efforts to influence public decisions."
    ],
    "beneficiaries": [
      "Residents examining political influence",
      "Journalists and civic oversight groups"
    ],
    "howToTest": "Audit disclosures against independently documented activity; measure timeliness, completeness, compliance, public usability, and justified privacy protections rather than treating disclosure alone as proof of less corruption.",
    "noteMatches": [
      {
        "number": 30,
        "title": "Lobbyist meeting log",
        "relationship": "partial",
        "explanation": "Both make lobbying influence more visible. The note specifies a lobbyist meeting log; the canonical option calls for timely lobbying and significant political-financing disclosure without requiring that exact log format.",
        "mismatchExplanation": "Both make lobbying influence more visible. The note specifies a lobbyist meeting log; the canonical option calls for timely lobbying and significant political-financing disclosure without requiring that exact log format."
      }
    ]
  },
  "HGA-075": {
    "lawId": "HGA-075",
    "lawTitle": "Laws Everyone Can Understand",
    "sourceProposalId": "HFL-075",
    "sourceProposalTitle": "Every Bill in Plain English Act",
    "category": "Democracy, wisdom, and government",
    "sharedGoal": "Rules and proposals are published in accessible language and formats.",
    "illustrativeLocalOption": "Publish accessible summaries of major bills, including costs, effects, and uncertainty, alongside full text.",
    "risksAndSafeguards": "Prevent misleading summaries and preserve access to authoritative legal language.",
    "suggestedMeasures": [
      "Summary availability",
      "comprehension testing",
      "correction rate"
    ],
    "intendedBenefits": [
      "Help residents understand major proposals without relying only on legal terminology.",
      "Make stated costs, intended effects, and uncertainty easier to examine."
    ],
    "beneficiaries": [
      "People reading proposed legislation",
      "Residents needing accessible formats"
    ],
    "howToTest": "Test reader comprehension using summaries alongside full bill text; independently check accuracy, accessibility, correction rates, availability, and whether uncertainty or important provisions are omitted.",
    "noteMatches": [
      {
        "number": 26,
        "title": "Plain-language summaries",
        "relationship": "aligned",
        "explanation": "Both publish plain-language bill summaries. The canonical option includes costs, effects, uncertainty, accessible formats, and continued access to the authoritative full text.",
        "mismatchExplanation": null
      }
    ]
  },
  "HGA-076": {
    "lawId": "HGA-076",
    "lawTitle": "Budgets That Explain Priorities",
    "sourceProposalId": "HFL-076",
    "sourceProposalTitle": "National Flourishing Budget Act",
    "category": "Democracy, wisdom, and government",
    "sharedGoal": "People can see where public money goes and what outcomes it is intended to improve.",
    "illustrativeLocalOption": "Publish privacy-preserving outcome dashboards alongside fiscal reporting for major programs.",
    "risksAndSafeguards": "Avoid simplistic happiness targets and manipulation of self-reported measures.",
    "suggestedMeasures": [
      "Coverage of validated well-being indicators",
      "public data quality"
    ],
    "intendedBenefits": [
      "Show which outcomes major public programs aim to improve alongside their spending.",
      "Make budget priorities and the quality of outcome information easier to scrutinize."
    ],
    "beneficiaries": [
      "Residents reviewing public budgets",
      "Public-program users and oversight groups"
    ],
    "howToTest": "Audit dashboard coverage, indicator validity, privacy, and data quality; test whether residents understand spending and outcomes better, and check for selective reporting or manipulation of wellbeing measures.",
    "noteMatches": [
      {
        "number": 94,
        "title": "\"State of your neighborhood\" report",
        "relationship": "partial",
        "explanation": "Both publish information for public scrutiny of outcomes. The note is a state-of-the-neighborhood report; the canonical option is outcome dashboards alongside fiscal reporting for major programs, without promising a neighborhood-specific report.",
        "mismatchExplanation": "Both publish information for public scrutiny of outcomes. The note is a state-of-the-neighborhood report; the canonical option is outcome dashboards alongside fiscal reporting for major programs, without promising a neighborhood-specific report."
      }
    ]
  },
  "HGA-077": {
    "lawId": "HGA-077",
    "lawTitle": "Public Purchasing People Can Inspect",
    "sourceProposalId": "HFL-077",
    "sourceProposalTitle": "Open Government Contracting Act",
    "category": "Democracy, wisdom, and government",
    "sharedGoal": "Public contracts can be scrutinized for fairness and value.",
    "illustrativeLocalOption": "Publish searchable public contracts, awards, and performance records with limited justified exceptions.",
    "risksAndSafeguards": "Protect legitimate security needs and commercially sensitive details.",
    "suggestedMeasures": [
      "Public contract transparency",
      "competitive bidding rates"
    ],
    "intendedBenefits": [
      "Let the public examine how contracts are awarded and performed.",
      "Make it easier to compare public purchasing and identify questions about fairness or value."
    ],
    "beneficiaries": [
      "Residents and public-contract oversight groups",
      "Potential public-sector suppliers"
    ],
    "howToTest": "Audit searchable contract coverage, award records, and performance reporting; compare competition and public usability over time, recording justified security or commercial exceptions and publication costs.",
    "noteMatches": [
      {
        "number": 29,
        "title": "Open data by default",
        "relationship": "partial",
        "explanation": "Publishing searchable contracts is a specific public-data disclosure. The note makes public data open by default across government; the canonical option covers contracts, awards, and performance records with justified exceptions, not all public data.",
        "mismatchExplanation": "Publishing searchable contracts is a specific public-data disclosure. The note makes public data open by default across government; the canonical option covers contracts, awards, and performance records with justified exceptions, not all public data."
      }
    ]
  },
  "HGA-078": {
    "lawId": "HGA-078",
    "lawTitle": "Government Responds and Explains",
    "sourceProposalId": "HFL-078",
    "sourceProposalTitle": "Government Must Respond Act",
    "category": "Democracy, wisdom, and government",
    "sharedGoal": "Residents receive meaningful, timely answers to legitimate public concerns.",
    "illustrativeLocalOption": "Set status tracking, response targets, and appeals for essential applications and requests.",
    "risksAndSafeguards": "Fund agency capacity and distinguish deadlines from automatic approvals.",
    "suggestedMeasures": [
      "Median service time",
      "unresolved backlog",
      "successful appeals"
    ],
    "intendedBenefits": [
      "Help applicants see the status of essential requests and what happens next.",
      "Provide a clearer route to responses and appeals when requests remain unresolved."
    ],
    "beneficiaries": [
      "Residents making essential public-service requests",
      "Applicants facing unresolved backlogs"
    ],
    "howToTest": "Compare agencies using status tracking and response targets with similar services; measure service time, unresolved backlog, successful appeals, response quality, staffing, and whether deadlines are misused as automatic approvals.",
    "noteMatches": []
  },
  "HGA-079": {
    "lawId": "HGA-079",
    "lawTitle": "Government Learns What Works",
    "sourceProposalId": "HFL-079",
    "sourceProposalTitle": "Evidence-Based Government Act",
    "category": "Democracy, wisdom, and government",
    "sharedGoal": "Public programs publish goals, evidence, outcomes, and revisions.",
    "illustrativeLocalOption": "Require independent evaluations and transparent continuation decisions for major programs.",
    "risksAndSafeguards": "Account for long-term outcomes that cannot be measured quickly.",
    "suggestedMeasures": [
      "Evaluations published",
      "follow-up actions",
      "program outcomes"
    ],
    "intendedBenefits": [
      "Make the goals and results of major public programs available for independent scrutiny.",
      "Create a documented basis for revising, continuing, or ending programs."
    ],
    "beneficiaries": [
      "People affected by major public programs",
      "Residents reviewing public spending decisions"
    ],
    "howToTest": "Audit the independence and publication of evaluations and follow-up decisions; assess program outcomes with credible comparison methods and sufficiently long follow-up, including outcomes that are difficult to measure quickly.",
    "noteMatches": [
      {
        "number": 25,
        "title": "Every law reviewed every 10 years",
        "relationship": "partial",
        "explanation": "Both ask government to revisit whether policies achieve their aims. The note reviews every law every ten years; the canonical option evaluates major programs independently and makes continuation decisions transparent, without that interval or coverage of every law.",
        "mismatchExplanation": "Both ask government to revisit whether policies achieve their aims. The note reviews every law every ten years; the canonical option evaluates major programs independently and makes continuation decisions transparent, without that interval or coverage of every law."
      }
    ]
  },
  "HGA-080": {
    "lawId": "HGA-080",
    "lawTitle": "Communities Help Choose Investments",
    "sourceProposalId": "HFL-080",
    "sourceProposalTitle": "Participatory Budgeting Act",
    "category": "Democracy, wisdom, and government",
    "sharedGoal": "Residents have credible opportunities to shape some local priorities and budgets.",
    "illustrativeLocalOption": "Dedicate a transparent share of qualifying local funds to resident-designed and selected projects.",
    "risksAndSafeguards": "Protect core services and guard against manipulation and unequal turnout.",
    "suggestedMeasures": [
      "Projects completed",
      "participation diversity",
      "resident satisfaction"
    ],
    "intendedBenefits": [
      "Give residents a direct role in choosing some local investment projects.",
      "Make project proposals, selection, and completion more visible to the community."
    ],
    "beneficiaries": [
      "Residents participating in local budgeting",
      "Communities receiving selected projects"
    ],
    "howToTest": "Compare participating areas and prior budgets; measure who takes part, projects completed, resident satisfaction, delivery costs, manipulation risks, and protection of essential services.",
    "noteMatches": []
  },
  "HGA-081": {
    "lawId": "HGA-081",
    "lawTitle": "Control Over Personal Information",
    "sourceProposalId": "HFL-081",
    "sourceProposalTitle": "Personal Data Privacy Act",
    "category": "Technology, AI, and digital freedom",
    "sharedGoal": "People can understand and influence how their personal information is collected and used.",
    "illustrativeLocalOption": "Create enforceable limits on collection, use, retention, and disclosure with stronger safeguards for sensitive information.",
    "risksAndSafeguards": "Protect small organizations' ability to comply and preserve useful research under safeguards.",
    "suggestedMeasures": [
      "Privacy complaints",
      "unwanted data sharing",
      "enforcement outcomes"
    ],
    "intendedBenefits": [
      "Give people stronger limits on unnecessary collection and sharing of personal information.",
      "Make use and retention of sensitive information subject to clearer safeguards."
    ],
    "beneficiaries": [
      "People whose personal information is collected",
      "People exposed to unwanted sensitive-data sharing"
    ],
    "howToTest": "Audit data practices before and after enforceable limits; measure unwanted sharing, privacy complaints, retention, remedies, compliance burden, and whether safeguarded research remains possible.",
    "noteMatches": [
      {
        "number": 33,
        "title": "Export or delete your data",
        "relationship": "partial",
        "explanation": "Both concern control of personal information. The catalog imposes limits on collection, use, retention, and disclosure; it does not explicitly establish the note's export or user-triggered deletion rights, so those particular features are not claimed here.",
        "mismatchExplanation": "Both concern control of personal information. The catalog imposes limits on collection, use, retention, and disclosure; it does not explicitly establish the note's export or user-triggered deletion rights, so those particular features are not claimed here."
      }
    ]
  },
  "HGA-082": {
    "lawId": "HGA-082",
    "lawTitle": "Human Review of Consequential AI",
    "sourceProposalId": "HFL-082",
    "sourceProposalTitle": "Human Appeal of AI Decisions Act",
    "category": "Technology, AI, and digital freedom",
    "sharedGoal": "People can challenge harmful decisions made with automated systems.",
    "illustrativeLocalOption": "Provide explanations and meaningful human review for high-impact automated decisions.",
    "risksAndSafeguards": "Define material decisions and ensure reviewers can actually reverse errors.",
    "suggestedMeasures": [
      "Appeal time",
      "error reversal rate",
      "access to explanations"
    ],
    "intendedBenefits": [
      "Help people understand consequential decisions made with automated systems.",
      "Provide access to a human reviewer who can correct harmful errors."
    ],
    "beneficiaries": [
      "People affected by high-impact automated decisions",
      "Applicants challenging errors in automated assessments"
    ],
    "howToTest": "Test actual appeal cases and explanation comprehension; measure access, time to review, corrected errors, remaining disparities, reviewer authority, and whether a person can obtain a remedy in practice.",
    "noteMatches": [
      {
        "number": 90,
        "title": "Right to an explanation",
        "relationship": "aligned",
        "explanation": "Both give people explanations of consequential automated decisions. The canonical option adds meaningful human review with authority to reverse errors; neither an explanation alone nor a simulated result proves that bias has been removed.",
        "mismatchExplanation": null
      }
    ]
  },
  "HGA-083": {
    "lawId": "HGA-083",
    "lawTitle": "Algorithms That Can Be Audited",
    "sourceProposalId": "HFL-083",
    "sourceProposalTitle": "Public Algorithm Accountability Act",
    "category": "Technology, AI, and digital freedom",
    "sharedGoal": "Public algorithms can be explained and examined without exposing private data or creating security risks.",
    "illustrativeLocalOption": "Require risk assessments, testing, and proportionate independent audits for government AI systems.",
    "risksAndSafeguards": "Publish useful oversight without exposing security vulnerabilities or personal data.",
    "suggestedMeasures": [
      "Audits completed",
      "errors identified and corrected"
    ],
    "intendedBenefits": [
      "Make risks and errors in government AI easier to identify through independent review.",
      "Give public bodies a documented route to test and correct consequential system failures."
    ],
    "beneficiaries": [
      "People affected by government AI systems",
      "Public agencies and independent oversight bodies"
    ],
    "howToTest": "Audit a defined inventory of government systems for completed risk assessments, reproducible tests, identified errors, and verified corrections; inspect oversight quality without exposing personal data or security vulnerabilities.",
    "noteMatches": []
  },
  "HGA-084": {
    "lawId": "HGA-084",
    "lawTitle": "Choice in Digital Experiences",
    "sourceProposalId": "HFL-084",
    "sourceProposalTitle": "Choose Your Algorithm Act",
    "category": "Technology, AI, and digital freedom",
    "sharedGoal": "People can choose safer, understandable digital tools and recommendation settings.",
    "illustrativeLocalOption": "Require meaningful feed controls and a non-personalized chronological option where practicable.",
    "risksAndSafeguards": "Protect platform innovation and prevent deceptive or hard-to-find settings.",
    "suggestedMeasures": [
      "Feed control adoption",
      "user understanding",
      "complaints"
    ],
    "intendedBenefits": [
      "Give users more control over how their feeds select and order content.",
      "Offer a more understandable alternative to personalized recommendations where practicable."
    ],
    "beneficiaries": [
      "Users of covered digital platforms",
      "People seeking non-personalized feed options"
    ],
    "howToTest": "Test whether users can find, understand, and retain feed settings; measure adoption, complaints, choice persistence, deceptive design, and effects on service quality using a transparent comparison.",
    "noteMatches": []
  },
  "HGA-085": {
    "lawId": "HGA-085",
    "lawTitle": "Safer Online Childhoods",
    "sourceProposalId": "HFL-085",
    "sourceProposalTitle": "Children's Digital Safety by Design Act",
    "category": "Technology, AI, and digital freedom",
    "sharedGoal": "Children can use digital services with meaningful protections and age-appropriate freedoms.",
    "illustrativeLocalOption": "Require age-appropriate privacy and safety defaults, independently audited for high-risk services.",
    "risksAndSafeguards": "Preserve minors' privacy and rights to information; avoid blanket surveillance.",
    "suggestedMeasures": [
      "Youth privacy incidents",
      "safety-control effectiveness"
    ],
    "intendedBenefits": [
      "Make age-appropriate privacy and safety protections the starting settings for children.",
      "Subject high-risk services' child-safety arrangements to independent examination."
    ],
    "beneficiaries": [
      "Children using digital services",
      "Families seeking effective online safeguards"
    ],
    "howToTest": "Independently evaluate defaults and high-risk services with privacy-preserving methods; track youth privacy incidents, control effectiveness, access to information, surveillance risks, and unintended exclusions.",
    "noteMatches": [
      {
        "number": 81,
        "title": "Children's data never sold",
        "relationship": "partial",
        "explanation": "Both protect children's personal information. The note absolutely prohibits selling children's data; the canonical option uses age-appropriate privacy and safety defaults plus audits and does not specify a categorical sale ban.",
        "mismatchExplanation": "Both protect children's personal information. The note absolutely prohibits selling children's data; the canonical option uses age-appropriate privacy and safety defaults plus audits and does not specify a categorical sale ban."
      }
    ]
  },
  "HGA-086": {
    "lawId": "HGA-086",
    "lawTitle": "Internet Access That Is Useful and Affordable",
    "sourceProposalId": "HFL-086",
    "sourceProposalTitle": "Affordable Broadband Access Act",
    "category": "Technology, AI, and digital freedom",
    "sharedGoal": "People can access reliable communications and information without unreasonable barriers.",
    "illustrativeLocalOption": "Expand reliable broadband availability and affordable service in underserved areas.",
    "risksAndSafeguards": "Target actual gaps and discourage ineffective subsidies.",
    "suggestedMeasures": [
      "Households with affordable reliable broadband",
      "outage frequency"
    ],
    "intendedBenefits": [
      "Extend dependable internet service to places with documented coverage gaps.",
      "Make reliable connectivity more affordable for underserved households."
    ],
    "beneficiaries": [
      "Households lacking affordable reliable broadband",
      "Residents of underserved areas"
    ],
    "howToTest": "Verify coverage and prices at actual addresses before and after support; compare subscription, reliability, outages, usable speeds, affordability, and subsidy cost with similar underserved areas.",
    "noteMatches": [
      {
        "number": 54,
        "title": "Broadband to every home",
        "relationship": "partial",
        "explanation": "Both expand broadband access. The note promises service to every home; the canonical option targets reliable, affordable service in underserved areas without stating universal completion or a deadline.",
        "mismatchExplanation": "Both expand broadband access. The note promises service to every home; the canonical option targets reliable, affordable service in underserved areas without stating universal completion or a deadline."
      }
    ]
  },
  "HGA-087": {
    "lawId": "HGA-087",
    "lawTitle": "The Ability to Repair What You Own",
    "sourceProposalId": "HFL-087",
    "sourceProposalTitle": "Right to Repair and Maintain Act",
    "category": "Technology, AI, and digital freedom",
    "sharedGoal": "People can maintain and repair products where it is safe and lawful to do so.",
    "illustrativeLocalOption": "Require fair access to repair parts, documentation, and tools for covered products.",
    "risksAndSafeguards": "Protect safety, cybersecurity, and genuine intellectual-property interests.",
    "suggestedMeasures": [
      "Repair costs",
      "device lifespan",
      "repair market availability"
    ],
    "intendedBenefits": [
      "Make parts, tools, and repair information more accessible to owners and repairers.",
      "Create opportunities to repair covered products and keep them useful for longer."
    ],
    "beneficiaries": [
      "Owners of covered products",
      "Independent repair shops"
    ],
    "howToTest": "Compare repair access and costs across covered and comparable products; measure repair completion, device lifespan, market availability, safety incidents, cybersecurity issues, and legitimate intellectual-property constraints.",
    "noteMatches": [
      {
        "number": 31,
        "title": "Right to repair",
        "relationship": "aligned",
        "explanation": "Both support a right to repair through access for owners and independent repairers. The canonical option specifically covers fair access to parts, documentation, and tools while retaining safety and cybersecurity safeguards.",
        "mismatchExplanation": null
      }
    ]
  },
  "HGA-088": {
    "lawId": "HGA-088",
    "lawTitle": "Less Repetition When Using Public Services",
    "sourceProposalId": "HFL-088",
    "sourceProposalTitle": "Tell the Government Once Act",
    "category": "Technology, AI, and digital freedom",
    "sharedGoal": "People do not repeatedly provide the same sensitive information without need or consent.",
    "illustrativeLocalOption": "Enable authorized, secure reuse of verified information across public services.",
    "risksAndSafeguards": "Use data minimization, consent or legal basis, and strong access controls.",
    "suggestedMeasures": [
      "Repeated form fields eliminated",
      "application time",
      "privacy incidents"
    ],
    "intendedBenefits": [
      "Reduce repeated requests for information public services already hold and may lawfully reuse.",
      "Save applicants time while making authorized information sharing more controlled."
    ],
    "beneficiaries": [
      "People applying to multiple public services",
      "Applicants repeatedly asked for the same information"
    ],
    "howToTest": "Pilot authorized reuse across specified services and compare repeated fields, application time, corrections, consent, access logs, and privacy incidents with existing processes; verify data minimization.",
    "noteMatches": []
  },
  "HGA-089": {
    "lawId": "HGA-089",
    "lawTitle": "Protection from Digital Impersonation",
    "sourceProposalId": "HFL-089",
    "sourceProposalTitle": "Protection Against Deceptive AI Impersonation Act",
    "category": "Technology, AI, and digital freedom",
    "sharedGoal": "People can trust who is communicating with them and seek remedy for deception.",
    "illustrativeLocalOption": "Create proportionate remedies for harmful deceptive impersonation and related fraud.",
    "risksAndSafeguards": "Safeguard satire, criticism, research, and lawful expression.",
    "suggestedMeasures": [
      "Impersonation complaints",
      "remedy time",
      "false-positive enforcement"
    ],
    "intendedBenefits": [
      "Give people affected by harmful deceptive impersonation a clearer path to remedy.",
      "Support responses to related fraud while preserving lawful expression."
    ],
    "beneficiaries": [
      "People harmed by deceptive AI impersonation",
      "Targets of related impersonation fraud"
    ],
    "howToTest": "Evaluate documented cases before and after remedies are introduced; measure complaint handling, remedy time, repeat harm, false-positive enforcement, and protections for satire, criticism, and research.",
    "noteMatches": [
      {
        "number": 83,
        "title": "Deepfake enforcement",
        "relationship": "partial",
        "explanation": "The note targets nonconsensual intimate deepfakes. The canonical option addresses harmful deceptive impersonation and related fraud more broadly; it does not define the same intimate-image offense or imply that every such image satisfies a deception requirement.",
        "mismatchExplanation": "The note targets nonconsensual intimate deepfakes. The canonical option addresses harmful deceptive impersonation and related fraud more broadly; it does not define the same intimate-image offense or imply that every such image satisfies a deception requirement."
      }
    ]
  },
  "HGA-090": {
    "lawId": "HGA-090",
    "lawTitle": "Explore Futures Before Making Big Decisions",
    "sourceProposalId": "HFL-090",
    "sourceProposalTitle": "Public Futures Simulation Act",
    "category": "Technology, AI, and digital freedom",
    "sharedGoal": "Communities can compare plausible policy futures, uncertainties, and costs before acting.",
    "illustrativeLocalOption": "Publish transparent scenario models for major proposals when feasible, with uncertainty and reproducible assumptions.",
    "risksAndSafeguards": "Do not treat modeled outcomes as predictions or allow opaque scoring to decide policy.",
    "suggestedMeasures": [
      "Models reproducible",
      "assumptions disclosed",
      "post-policy validation"
    ],
    "intendedBenefits": [
      "Let communities inspect alternative policy scenarios before committing to major decisions.",
      "Make scenario assumptions, uncertainty, and costs available for reproduction and challenge."
    ],
    "beneficiaries": [
      "Communities considering major proposals",
      "Residents and reviewers examining policy models"
    ],
    "howToTest": "Have independent reviewers reproduce published scenarios from versioned inputs; audit assumptions, cost coverage, uncertainty, and later validation against observed outcomes without treating modeled differences as forecasts.",
    "noteMatches": []
  },
  "HGA-091": {
    "lawId": "HGA-091",
    "lawTitle": "Safe Water People Can Trust",
    "sourceProposalId": "HFL-091",
    "sourceProposalTitle": "Lead-Free Drinking Water Infrastructure Act",
    "category": "Nature, safety, and future generations",
    "sharedGoal": "Communities can access clean water with transparent safety monitoring.",
    "illustrativeLocalOption": "Prioritize replacement of hazardous lead service lines and reliable water testing.",
    "risksAndSafeguards": "Balance cost, accurate inventories, and fair prioritization of highest exposure.",
    "suggestedMeasures": [
      "Lead lines replaced",
      "water lead test results"
    ],
    "intendedBenefits": [
      "Remove identified hazardous lead service lines from drinking-water infrastructure.",
      "Give communities clearer monitoring of water safety and remaining exposure."
    ],
    "beneficiaries": [
      "Residents served by hazardous lead lines",
      "Communities with poorly documented water infrastructure"
    ],
    "howToTest": "Verify inventories and completed replacements with repeated water testing; compare exposure trends and disruption across appropriately matched areas, prioritizing high exposure and accounting for full replacement cost.",
    "noteMatches": [
      {
        "number": 18,
        "title": "Every lead pipe replaced",
        "relationship": "partial",
        "explanation": "Both replace hazardous lead water infrastructure. The note says every lead pipe; the canonical option prioritizes hazardous lead service lines and reliable testing, which does not guarantee removal of all indoor plumbing or the note's quantified health benefits.",
        "mismatchExplanation": "Both replace hazardous lead water infrastructure. The note says every lead pipe; the canonical option prioritizes hazardous lead service lines and reliable testing, which does not guarantee removal of all indoor plumbing or the note's quantified health benefits."
      }
    ]
  },
  "HGA-092": {
    "lawId": "HGA-092",
    "lawTitle": "Cleaner Air for Healthier Lives",
    "sourceProposalId": "HFL-092",
    "sourceProposalTitle": "Clean Air for Every Child Act",
    "category": "Nature, safety, and future generations",
    "sharedGoal": "Children and adults face fewer preventable harms from air pollution.",
    "illustrativeLocalOption": "Improve school ventilation, air monitoring, and protection from excessive nearby pollution.",
    "risksAndSafeguards": "Use transparent standards and realistic funding for ongoing maintenance.",
    "suggestedMeasures": [
      "School air quality",
      "asthma-related absenteeism"
    ],
    "intendedBenefits": [
      "Improve the air children breathe at school through appropriate local measures.",
      "Make excessive nearby pollution and school air-quality problems easier to detect and address."
    ],
    "beneficiaries": [
      "Children and staff in schools with poor air quality",
      "Residents exposed to nearby pollution"
    ],
    "howToTest": "Measure school air pollutants before and after specified ventilation or pollution controls with comparable schools; track asthma-related absence, maintenance, exposure outside school, and ongoing costs.",
    "noteMatches": [
      {
        "number": 47,
        "title": "Classroom air filtration",
        "relationship": "partial",
        "explanation": "Both aim to improve school air. The note specifies classroom filters; the canonical option combines ventilation, monitoring, and nearby pollution protection without mandating filters alone or importing the note's test-score estimates.",
        "mismatchExplanation": "Both aim to improve school air. The note specifies classroom filters; the canonical option combines ventilation, monitoring, and nearby pollution protection without mandating filters alone or importing the note's test-score estimates."
      },
      {
        "number": 71,
        "title": "Clean-air zones around schools",
        "relationship": "partial",
        "explanation": "Both address pollution near schools. The note proposes clean-air zones around schools; the catalog calls for protection from excessive nearby pollution without specifying a traffic-zone policy.",
        "mismatchExplanation": "Both address pollution near schools. The note proposes clean-air zones around schools; the catalog calls for protection from excessive nearby pollution without specifying a traffic-zone policy."
      }
    ]
  },
  "HGA-093": {
    "lawId": "HGA-093",
    "lawTitle": "Safer Cities During Extreme Heat",
    "sourceProposalId": "HFL-093",
    "sourceProposalTitle": "Cooler Cities Act",
    "category": "Nature, safety, and future generations",
    "sharedGoal": "Communities reduce heat exposure, especially for vulnerable residents.",
    "illustrativeLocalOption": "Fund shade, water access, trees, and cooling infrastructure in high-risk neighborhoods.",
    "risksAndSafeguards": "Select measures for local climate and long-term maintenance.",
    "suggestedMeasures": [
      "Heat-related illness",
      "shaded pedestrian routes",
      "surface temperatures"
    ],
    "intendedBenefits": [
      "Provide shade, water, and cooling where residents face the greatest heat risk.",
      "Make walking and using public spaces safer during hot conditions."
    ],
    "beneficiaries": [
      "Residents of high-heat neighborhoods",
      "People especially vulnerable to heat exposure"
    ],
    "howToTest": "Compare weather-adjusted conditions in treated and similar untreated locations; measure heat illness, shaded routes, local temperatures, actual cooling access, tree survival, water use, and maintenance costs.",
    "noteMatches": [
      {
        "number": 72,
        "title": "A tree for every child born",
        "relationship": "partial",
        "explanation": "Both use trees for local environmental benefit. The note ties planting to each birth; the canonical option targets heat-risk neighborhoods with trees, shade, water, and cooling and has no per-child planting rule.",
        "mismatchExplanation": "Both use trees for local environmental benefit. The note ties planting to each birth; the canonical option targets heat-risk neighborhoods with trees, shade, water, and cooling and has no per-child planting rule."
      }
    ]
  },
  "HGA-094": {
    "lawId": "HGA-094",
    "lawTitle": "Fewer Deaths and Serious Injuries on Roads",
    "sourceProposalId": "HFL-094",
    "sourceProposalTitle": "No Preventable Road Deaths Act",
    "category": "Nature, safety, and future generations",
    "sharedGoal": "Streets are designed to prevent avoidable crashes while supporting access.",
    "illustrativeLocalOption": "Prioritize proven safety design for intersections, road speeds, and vulnerable road users.",
    "risksAndSafeguards": "Evaluate access and emergency response alongside safety outcomes.",
    "suggestedMeasures": [
      "Traffic fatalities and serious injuries",
      "high-risk crossings improved"
    ],
    "intendedBenefits": [
      "Reduce exposure to dangerous speeds and poorly designed crossings.",
      "Make streets safer for pedestrians, cyclists, and other vulnerable road users."
    ],
    "beneficiaries": [
      "People using high-risk streets and crossings",
      "Vulnerable road users"
    ],
    "howToTest": "Compare treated and similar untreated roads over an adequate period, accounting for traffic volumes and prior crash trends; measure serious injuries, fatalities, speeds, access, and emergency-response times.",
    "noteMatches": [
      {
        "number": 55,
        "title": "Safe routes to school",
        "relationship": "partial",
        "explanation": "Both improve safety for vulnerable road users. The note is limited to routes to school; the canonical option covers intersection design, road speeds, and vulnerable users more broadly, without specifying a school-route program.",
        "mismatchExplanation": "Both improve safety for vulnerable road users. The note is limited to routes to school; the canonical option covers intersection design, road speeds, and vulnerable users more broadly, without specifying a school-route program."
      }
    ]
  },
  "HGA-095": {
    "lawId": "HGA-095",
    "lawTitle": "Reliable Ways to Get Around",
    "sourceProposalId": "HFL-095",
    "sourceProposalTitle": "Reliable Public Transit Act",
    "category": "Nature, safety, and future generations",
    "sharedGoal": "People can reach daily destinations through accessible, context-appropriate transport.",
    "illustrativeLocalOption": "Improve bus and rail reliability and suitable demand-responsive services where needed.",
    "risksAndSafeguards": "Design service around actual rider demand and sustainable operations.",
    "suggestedMeasures": [
      "Transit wait time",
      "accessibility",
      "reliable trip completion"
    ],
    "intendedBenefits": [
      "Make bus, rail, and suitable responsive services more dependable for everyday trips.",
      "Improve access to destinations for people who rely on public transport."
    ],
    "beneficiaries": [
      "Public-transport riders",
      "People needing accessible alternatives to driving"
    ],
    "howToTest": "Compare service changes on matched routes or through a phased rollout; measure observed waiting time, reliable trip completion, accessibility, rider demand, operating cost, and effects across neighborhoods.",
    "noteMatches": []
  },
  "HGA-096": {
    "lawId": "HGA-096",
    "lawTitle": "Neighbors Prepared for Emergencies",
    "sourceProposalId": "HFL-096",
    "sourceProposalTitle": "Neighborhood Disaster Preparedness Act",
    "category": "Nature, safety, and future generations",
    "sharedGoal": "Communities can warn, assist, and recover during crises.",
    "illustrativeLocalOption": "Create accessible emergency plans, warning systems, evacuation support, and resilient local facilities.",
    "risksAndSafeguards": "Keep plans current and include people with disabilities and limited mobility.",
    "suggestedMeasures": [
      "Warning reach",
      "evacuation readiness",
      "recovery time"
    ],
    "intendedBenefits": [
      "Help residents receive and act on relevant emergency warnings.",
      "Prepare practical evacuation support and local facilities for response and recovery."
    ],
    "beneficiaries": [
      "Residents exposed to local emergencies",
      "People needing accessible evacuation support"
    ],
    "howToTest": "Test plans with accessible drills and independently review actual events when available; measure warning reach, evacuation readiness, assistance gaps, recovery time, plan currency, and facility reliability.",
    "noteMatches": [
      {
        "number": 66,
        "title": "Flood and wildfire alerts to every phone",
        "relationship": "partial",
        "explanation": "Both provide disaster warnings. The note requires flood and wildfire alerts on every phone; the canonical option includes accessible warnings, plans, evacuation support, and resilient facilities without guaranteeing phone delivery to everyone.",
        "mismatchExplanation": "Both provide disaster warnings. The note requires flood and wildfire alerts on every phone; the canonical option includes accessible warnings, plans, evacuation support, and resilient facilities without guaranteeing phone delivery to everyone."
      }
    ]
  },
  "HGA-097": {
    "lawId": "HGA-097",
    "lawTitle": "Reliable and Cleaner Energy",
    "sourceProposalId": "HFL-097",
    "sourceProposalTitle": "Clean Energy Connection Act",
    "category": "Nature, safety, and future generations",
    "sharedGoal": "People benefit from resilient energy systems that reduce pollution where feasible.",
    "illustrativeLocalOption": "Modernize grids and accelerate responsible transmission, storage, and generation permits.",
    "risksAndSafeguards": "Preserve environmental review and address ratepayer and community impacts.",
    "suggestedMeasures": [
      "Grid reliability",
      "connection queue delays",
      "emissions intensity"
    ],
    "intendedBenefits": [
      "Improve the reliability and capacity of energy networks through responsible modernization.",
      "Help suitable generation, storage, and transmission projects connect with fewer avoidable delays."
    ],
    "beneficiaries": [
      "Electricity users",
      "Communities served by constrained or unreliable grids"
    ],
    "howToTest": "Compare grid projects and connection reforms with suitable baselines; measure reliability, queue delays, emissions intensity, ratepayer costs, environmental review quality, and local community impacts.",
    "noteMatches": [
      {
        "number": 59,
        "title": "Storm-proof grid",
        "relationship": "partial",
        "explanation": "Both seek a more resilient grid. The note calls it storm-proof; the canonical option modernizes networks and responsible energy connections but does not guarantee immunity from outages or focus only on storms.",
        "mismatchExplanation": "Both seek a more resilient grid. The note calls it storm-proof; the canonical option modernizes networks and responsible energy connections but does not guarantee immunity from outages or focus only on storms."
      }
    ]
  },
  "HGA-098": {
    "lawId": "HGA-098",
    "lawTitle": "Nature That Communities Can Enjoy and Protect",
    "sourceProposalId": "HFL-098",
    "sourceProposalTitle": "Nature Within Reach Act",
    "category": "Nature, safety, and future generations",
    "sharedGoal": "Communities can access natural spaces while protecting biodiversity.",
    "illustrativeLocalOption": "Expand habitat restoration and public access to trails, green corridors, and natural sites.",
    "risksAndSafeguards": "Protect biodiversity and access for historically underserved communities.",
    "suggestedMeasures": [
      "Habitat restored",
      "residents near accessible natural space"
    ],
    "intendedBenefits": [
      "Restore habitats and connect natural spaces that communities can enjoy.",
      "Expand appropriate access to trails and green corridors in underserved areas."
    ],
    "beneficiaries": [
      "Residents lacking accessible natural space",
      "Communities caring for local habitats"
    ],
    "howToTest": "Compare ecological surveys and safe public access before and after restoration with suitable reference sites; track habitat condition, proximity and use, biodiversity, access equity, and maintenance costs.",
    "noteMatches": []
  },
  "HGA-099": {
    "lawId": "HGA-099",
    "lawTitle": "Good Food Is Not Wasted",
    "sourceProposalId": "HFL-099",
    "sourceProposalTitle": "Feed People, Not Landfills Act",
    "category": "Nature, safety, and future generations",
    "sharedGoal": "More safe, usable food reaches people rather than going to waste.",
    "illustrativeLocalOption": "Support safe food rescue, donation logistics, and transparent food-waste reduction programs.",
    "risksAndSafeguards": "Maintain food safety and avoid costly low-impact mandates.",
    "suggestedMeasures": [
      "Edible food recovered",
      "food waste per resident"
    ],
    "intendedBenefits": [
      "Help safe surplus food reach people who can use it.",
      "Reduce the amount of usable food discarded through better donation logistics."
    ],
    "beneficiaries": [
      "People receiving rescued food",
      "Organizations donating and distributing safe surplus food"
    ],
    "howToTest": "Measure edible food recovered and delivered, food waste per resident, recipient access, safety incidents, displacement of existing donations, and logistics costs against comparable programs or a phased rollout.",
    "noteMatches": [
      {
        "number": 77,
        "title": "Tax credits for donated food",
        "relationship": "partial",
        "explanation": "Both help edible surplus food reach people. The note uses donation tax credits; the canonical option supports safe rescue and donation logistics without specifying a tax credit or its value.",
        "mismatchExplanation": "Both help edible surplus food reach people. The note uses donation tax credits; the canonical option supports safe rescue and donation logistics without specifying a tax credit or its value."
      }
    ]
  },
  "HGA-100": {
    "lawId": "HGA-100",
    "lawTitle": "A Fair Inheritance for Future Generations",
    "sourceProposalId": "HFL-100",
    "sourceProposalTitle": "Future Generations Protection Act",
    "category": "Nature, safety, and future generations",
    "sharedGoal": "Today's choices account for the opportunities and risks left to future people.",
    "illustrativeLocalOption": "Require independent long-term impact reports for major legislation on fiscal, environmental, and generational outcomes.",
    "risksAndSafeguards": "Avoid speculative precision and protect democratic decision-making authority.",
    "suggestedMeasures": [
      "Long-term assessments published",
      "assumptions and revisions tracked"
    ],
    "intendedBenefits": [
      "Make long-term fiscal, environmental, and generational consequences more visible before major laws pass.",
      "Give future generations' interests a documented place in present-day deliberation."
    ],
    "beneficiaries": [
      "Future residents affected by today's decisions",
      "Current communities reviewing long-term tradeoffs"
    ],
    "howToTest": "Audit major proposals for independent long-term reports, transparent assumptions, revisions, and treatment of uncertainty; revisit assessments against later observations while preserving elected decision-making authority.",
    "noteMatches": []
  }
});

export const NOTES_DATA = freezeTree([
  {
    "number": 1,
    "title": "Citizen cash dividend"
  },
  {
    "number": 2,
    "title": "Bigger child tax credit"
  },
  {
    "number": 3,
    "title": "No junk fees"
  },
  {
    "number": 4,
    "title": "Free pre-filled tax filing"
  },
  {
    "number": 5,
    "title": "Insulin and generic price caps"
  },
  {
    "number": 6,
    "title": "Paid sick days"
  },
  {
    "number": 7,
    "title": "Overdraft fee cap"
  },
  {
    "number": 8,
    "title": "No medical debt on credit reports"
  },
  {
    "number": 9,
    "title": "One-click cancellation"
  },
  {
    "number": 10,
    "title": "Wages paid within 2 weeks"
  },
  {
    "number": 11,
    "title": "Medicare buy-in"
  },
  {
    "number": 12,
    "title": "Binding hospital prices"
  },
  {
    "number": 13,
    "title": "No surprise bills"
  },
  {
    "number": 14,
    "title": "No paying more than other rich countries"
  },
  {
    "number": 15,
    "title": "988 fully staffed"
  },
  {
    "number": 16,
    "title": "Full veterans' benefits"
  },
  {
    "number": 17,
    "title": "Naloxone in public buildings"
  },
  {
    "number": 18,
    "title": "Every lead pipe replaced"
  },
  {
    "number": 19,
    "title": "Free checkup and dental cleaning"
  },
  {
    "number": 20,
    "title": "Faster generic approval"
  },
  {
    "number": 21,
    "title": "No congressional stock trading"
  },
  {
    "number": 22,
    "title": "Term limits"
  },
  {
    "number": 23,
    "title": "Bills posted 72 hours before a vote"
  },
  {
    "number": 24,
    "title": "No shutdowns"
  },
  {
    "number": 25,
    "title": "Every law reviewed every 10 years"
  },
  {
    "number": 26,
    "title": "Plain-language summaries"
  },
  {
    "number": 27,
    "title": "Independent redistricting"
  },
  {
    "number": 28,
    "title": "No budget, no pay"
  },
  {
    "number": 29,
    "title": "Open data by default"
  },
  {
    "number": 30,
    "title": "Lobbyist meeting log"
  },
  {
    "number": 31,
    "title": "Right to repair"
  },
  {
    "number": 32,
    "title": "Robocall penalties"
  },
  {
    "number": 33,
    "title": "Export or delete your data"
  },
  {
    "number": 34,
    "title": "Opening a device doesn't void the warranty"
  },
  {
    "number": 35,
    "title": "Automatic airline refunds"
  },
  {
    "number": 36,
    "title": "Unit pricing"
  },
  {
    "number": 37,
    "title": "One-page terms of service"
  },
  {
    "number": 38,
    "title": "Gift cards never expire"
  },
  {
    "number": 39,
    "title": "Same price for new and existing customers"
  },
  {
    "number": 40,
    "title": "Recall alerts to buyers"
  },
  {
    "number": 41,
    "title": "Tutoring so every child reads by third grade"
  },
  {
    "number": 42,
    "title": "Free school meals"
  },
  {
    "number": 43,
    "title": "Personal finance class"
  },
  {
    "number": 44,
    "title": "Daily recess"
  },
  {
    "number": 45,
    "title": "Apprenticeships funded like college"
  },
  {
    "number": 46,
    "title": "Free pre-K option"
  },
  {
    "number": 47,
    "title": "Classroom air filtration"
  },
  {
    "number": 48,
    "title": "Higher teacher pay"
  },
  {
    "number": 49,
    "title": "Swimming and CPR lessons"
  },
  {
    "number": 50,
    "title": "Libraries open 7 days"
  },
  {
    "number": 51,
    "title": "Self-driving once it's safer than humans"
  },
  {
    "number": 52,
    "title": "Repair roads, bridges, ports and pipes"
  },
  {
    "number": 53,
    "title": "Backyard units"
  },
  {
    "number": 54,
    "title": "Broadband to every home"
  },
  {
    "number": 55,
    "title": "Safe routes to school"
  },
  {
    "number": 56,
    "title": "A park within a 10-minute walk"
  },
  {
    "number": 57,
    "title": "Open public restrooms"
  },
  {
    "number": 58,
    "title": "Permit decisions within 90 days"
  },
  {
    "number": 59,
    "title": "Storm-proof grid"
  },
  {
    "number": 60,
    "title": "Streetlights and potholes fixed within 7 days"
  },
  {
    "number": 61,
    "title": "Clear the rape-kit backlog"
  },
  {
    "number": 62,
    "title": "Body cameras"
  },
  {
    "number": 63,
    "title": "Clearing minor records"
  },
  {
    "number": 64,
    "title": "911 answered in under 15 seconds"
  },
  {
    "number": 65,
    "title": "Cases resolved within 6 months"
  },
  {
    "number": 66,
    "title": "Flood and wildfire alerts to every phone"
  },
  {
    "number": 67,
    "title": "Minimum marriage age of 18"
  },
  {
    "number": 68,
    "title": "Crackdown on scams targeting seniors"
  },
  {
    "number": 69,
    "title": "Mental-health responders"
  },
  {
    "number": 70,
    "title": "ID and job training on release"
  },
  {
    "number": 71,
    "title": "Clean-air zones around schools"
  },
  {
    "number": 72,
    "title": "A tree for every child born"
  },
  {
    "number": 73,
    "title": "No lead in anything children touch"
  },
  {
    "number": 74,
    "title": "Labels you can read in 5 seconds"
  },
  {
    "number": 75,
    "title": "Free national park entry for kids"
  },
  {
    "number": 76,
    "title": "Same recycling rules everywhere"
  },
  {
    "number": 77,
    "title": "Tax credits for donated food"
  },
  {
    "number": 78,
    "title": "Swimmable rivers and beaches"
  },
  {
    "number": 79,
    "title": "Pollinator protection"
  },
  {
    "number": 80,
    "title": "PFAS testing and removal"
  },
  {
    "number": 81,
    "title": "Children's data never sold"
  },
  {
    "number": 82,
    "title": "AI content labeled"
  },
  {
    "number": 83,
    "title": "Deepfake enforcement"
  },
  {
    "number": 84,
    "title": "You can always reach a human"
  },
  {
    "number": 85,
    "title": "Government forms that work on a phone in under 10 minutes"
  },
  {
    "number": 86,
    "title": "One government login"
  },
  {
    "number": 87,
    "title": "Publicly funded software is open source"
  },
  {
    "number": 88,
    "title": "Security standards for hospitals and utilities"
  },
  {
    "number": 89,
    "title": "Breaches disclosed within 72 hours"
  },
  {
    "number": 90,
    "title": "Right to an explanation"
  },
  {
    "number": 91,
    "title": "Dynamicland in every city"
  },
  {
    "number": 92,
    "title": "Maker lab in every library"
  },
  {
    "number": 93,
    "title": "Election Day holiday"
  },
  {
    "number": 94,
    "title": "\"State of your neighborhood\" report"
  },
  {
    "number": 95,
    "title": "Citizen panels review major bills"
  },
  {
    "number": 96,
    "title": "Free public museums"
  },
  {
    "number": 97,
    "title": "Cancer and Alzheimer's moonshot"
  },
  {
    "number": 98,
    "title": "Asteroid defense"
  },
  {
    "number": 99,
    "title": "Free summer pools"
  },
  {
    "number": 100,
    "title": "The Helios clause"
  }
]);
