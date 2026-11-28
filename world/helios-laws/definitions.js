// Measure labels are public-domain catalog text; directions are scenario assumptions.
// An explicit ID and exact measure pair prevents wording changes from silently
// acquiring an old interpretation. These directions are not welfare judgments.
const definitions = {

  // Economic security and freedom from desperation
  'HGA-001': { metric: "Eligible residents receiving benefits", direction: 1 },
  'HGA-002': { metric: "Child poverty rate", direction: -1 },
  'HGA-003': { metric: "After-tax income of low-wage workers", direction: 1 },
  'HGA-004': { metric: "Median filing time", direction: -1 },
  'HGA-005': { metric: "Households with emergency reserves", direction: 1 },
  'HGA-006': { metric: "Repeat high-cost borrowing", direction: -1 },
  'HGA-007': { metric: "Fine-related defaults", direction: -1 },
  'HGA-008': { metric: "Medical-debt delinquency", direction: -1 },
  'HGA-009': { metric: "Benefit coverage across job transitions", direction: 1 },
  'HGA-010': { metric: "Median business registration time", direction: -1 },

  // Housing and livable cities
  'HGA-011': { metric: "Homes permitted", direction: 1 },
  'HGA-012': { metric: "Accessory units completed", direction: 1 },
  'HGA-013': { metric: "Median permit processing days", direction: -1 },
  'HGA-014': { metric: "Affordable homes delivered", direction: 1 },
  'HGA-015': { metric: "Chronic homelessness", direction: -1 },
  'HGA-016': { metric: "Disclosed all-in rents", direction: 1 },
  'HGA-017': { metric: "Evictions avoided", direction: 1 },
  'HGA-018': { metric: "Hazard remediation rates", direction: 1 },
  'HGA-019': { metric: "Residents with safe walking access to services", direction: 1 },
  'HGA-020': { metric: "Homes retrofitted", direction: 1 },

  // Physical and mental health
  'HGA-021': { metric: "Care delayed due to cost", direction: -1 },
  'HGA-022': { metric: "Primary care appointment waits", direction: -1 },
  'HGA-023': { metric: "Mental-health claim denials", direction: -1 },
  'HGA-024': { metric: "Safe crisis resolutions", direction: 1 },
  'HGA-025': { metric: "Maternal morbidity", direction: -1 },
  'HGA-026': { metric: "Treatment initiation and retention", direction: 1 },
  'HGA-027': { metric: "Preventive service uptake", direction: 1 },
  'HGA-028': { metric: "Travel time to essential services", direction: -1 },
  'HGA-029': { metric: "Out-of-pocket medicine spending", direction: -1 },
  'HGA-030': { metric: "Food insecurity", direction: -1 },

  // Education and human development
  'HGA-031': { metric: "Childcare costs as share of income", direction: -1 },
  'HGA-032': { metric: "Paid leave uptake", direction: 1 },
  'HGA-033': { metric: "Preschool access", direction: 1 },
  'HGA-034': { metric: "Time to developmental support", direction: -1 },
  'HGA-035': { metric: "Grade-level reading proficiency", direction: 1 },
  'HGA-036': { metric: "Student food insecurity", direction: -1 },
  'HGA-037': { metric: "Counselor caseloads", direction: -1 },
  'HGA-038': { metric: "Critical-thinking assessments", direction: 1 },
  'HGA-039': { metric: "Apprenticeship completions", direction: 1 },
  'HGA-040': { metric: "Credential completion", direction: 1 },

  // Meaningful work, autonomy, and time
  'HGA-041': { metric: "Schedule changes with short notice", direction: -1 },
  'HGA-042': { metric: "Paid sick leave coverage", direction: 1 },
  'HGA-043': { metric: "Caregiver leave coverage", direction: 1 },
  'HGA-044': { metric: "Recovered unpaid wages", direction: 1 },
  'HGA-045': { metric: "Time to licensure", direction: -1 },
  'HGA-046': { metric: "Job mobility", direction: 1 },
  'HGA-047': { metric: "Heat-related illness at work", direction: -1 },
  'HGA-048': { metric: "Employee ownership participation", direction: 1 },
  'HGA-049': { metric: "Productivity per hour", direction: 1 },
  'HGA-050': { metric: "Unpaid after-hours work", direction: -1 },

  // Friendship, community, and belonging
  'HGA-051': { metric: "Access to free gathering spaces", direction: 1 },
  'HGA-052': { metric: "Evening hours", direction: 1 },
  'HGA-053': { metric: "Residents within a short walk of a park", direction: 1 },
  'HGA-054': { metric: "Attendance diversity", direction: 1 },
  'HGA-055': { metric: "Number of active clubs", direction: 1 },
  'HGA-056': { metric: "Mentoring relationship retention", direction: 1 },
  'HGA-057': { metric: "Cross-age program participation", direction: 1 },
  'HGA-058': { metric: "Follow-through on referrals", direction: 1 },
  'HGA-059': { metric: "Community arts participation", direction: 1 },
  'HGA-060': { metric: "Volunteer participation", direction: 1 },

  // Justice, dignity, and second chances
  'HGA-061': { metric: "Unrepresented case share", direction: -1 },
  'HGA-062': { metric: "Employment after record sealing", direction: 1 },
  'HGA-063': { metric: "Defender caseloads", direction: -1 },
  'HGA-064': { metric: "Victim satisfaction", direction: 1 },
  'HGA-065': { metric: "Juror hardship exemptions", direction: -1 },
  'HGA-066': { metric: "Survivor access to safe housing", direction: 1 },
  'HGA-067': { metric: "Accessibility compliance", direction: 1 },
  'HGA-068': { metric: "Avoidable institutionalization", direction: -1 },
  'HGA-069': { metric: "Stable housing after foster care", direction: 1 },
  'HGA-070': { metric: "Mediation resolution rate", direction: 1 },

  // Democracy, wisdom, and government
  'HGA-071': { metric: "Eligible voter participation", direction: 1 },
  'HGA-072': { metric: "Eligible petitions heard", direction: 1 },
  'HGA-073': { metric: "Assembly completion", direction: 1 },
  'HGA-074': { metric: "Disclosure timeliness", direction: 1 },
  'HGA-075': { metric: "Summary availability", direction: 1 },
  'HGA-076': { metric: "Coverage of validated well-being indicators", direction: 1 },
  'HGA-077': { metric: "Public contract transparency", direction: 1 },
  'HGA-078': { metric: "Median service time", direction: -1 },
  'HGA-079': { metric: "Evaluations published", direction: 1 },
  'HGA-080': { metric: "Projects completed", direction: 1 },

  // Technology, AI, and digital freedom
  'HGA-081': { metric: "Privacy complaints", direction: -1 },
  'HGA-082': { metric: "Appeal time", direction: -1 },
  'HGA-083': { metric: "Audits completed", direction: 1 },
  'HGA-084': { metric: "Feed control adoption", direction: 1 },
  'HGA-085': { metric: "Youth privacy incidents", direction: -1 },
  'HGA-086': { metric: "Households with affordable reliable broadband", direction: 1 },
  'HGA-087': { metric: "Repair costs", direction: -1 },
  'HGA-088': { metric: "Repeated form fields eliminated", direction: 1 },
  'HGA-089': { metric: "Impersonation complaints", direction: -1 },
  'HGA-090': { metric: "Models reproducible", direction: 1 },

  // Nature, safety, and future generations
  'HGA-091': { metric: "Lead lines replaced", direction: 1 },
  'HGA-092': { metric: "School air quality", direction: 1 },
  'HGA-093': { metric: "Heat-related illness", direction: -1 },
  'HGA-094': { metric: "Traffic fatalities and serious injuries", direction: -1 },
  'HGA-095': { metric: "Transit wait time", direction: -1 },
  'HGA-096': { metric: "Warning reach", direction: 1 },
  'HGA-097': { metric: "Grid reliability", direction: 1 },
  'HGA-098': { metric: "Habitat restored", direction: 1 },
  'HGA-099': { metric: "Edible food recovered", direction: 1 },
  'HGA-100': { metric: "Long-term assessments published", direction: 1 },
};

// HGA-065 assumes compensation reduces hardship-driven exemptions.
// This does not rate an individual exemption or limit the right to request one.
for (const definition of Object.values(definitions)) Object.freeze(definition);
export const LAW_DEFINITIONS = Object.freeze(definitions);
