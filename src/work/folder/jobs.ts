/**
 * Everything written on the Work page. Facts come from the August 2026 résumé.
 * Text in [brackets] gets the lime marker.
 *
 * After changing anything here, rerun `node scripts/work-page-turns.mjs`: pages are
 * pictures while they turn, so the pictures have to be taken again.
 */
export type Paper = "K" | "G" | "M" | "C" | "P" | "L";

export interface Job {
  id: string;
  company: string;
  tab: string;
  role: string;
  /** The badge breaks the role over two lines. */
  badge: [string, string];
  /** Left out while the job has no dates yet. */
  dates?: string;
  /** For the query: year and month, so they sort and compare. */
  started: string | null;
  ended: string | null;
  lead?: string;
  detail?: string;
  link?: { to: string; label: string };
  left: Paper;
  right: Paper;
}

export const jobs: Job[] = [
  {
    id: "ironclad",
    company: "Ironclad",
    tab: "Ironclad",
    role: "Software Engineer II",
    badge: ["Software", "Engineer II"],
    started: null,
    ended: null,
    left: "K",
    right: "M",
  },
  {
    id: "ironclad-intern",
    company: "Ironclad",
    tab: "Ironclad intern",
    role: "Software Engineering Intern",
    badge: ["Software", "Engineering Intern"],
    dates: "June 2026 – August 2026",
    started: "2026-06",
    ended: "2026-08",
    lead: "Architected a [TypeScript agent orchestration] system that executes multi-step contract workflows from natural-language requests.",
    detail:
      "Automated intake through draft generation for workflows targeting ~70% faster time-to-usable-draft. Validated execution against workflows from 2 enterprise customers.",
    link: { to: "/work/ironclad", label: "See the Ironclad project" },
    left: "P",
    right: "K",
  },
  {
    id: "vortexnet",
    company: "VortexNet",
    tab: "VortexNet",
    role: "Software Engineering Intern",
    badge: ["Software", "Engineering Intern"],
    dates: "January 2026 – June 2026",
    started: "2026-01",
    ended: "2026-06",
    lead: "Architected an AI data query platform combining [Text-to-SQL and RAG], achieving 89% accuracy on 200+ evaluation cases.",
    detail:
      "Built a Text-to-SQL engine with auto-repair recovering 72% of failed queries within two retries, and 4-layer Redis caching that cut LLM API calls 55%.",
    left: "K",
    right: "P",
  },
  {
    id: "pwc",
    company: "PwC",
    tab: "PwC",
    role: "Software Engineering Intern",
    badge: ["Software", "Engineering Intern"],
    dates: "June 2025 – August 2025",
    started: "2025-06",
    ended: "2025-08",
    lead: "Designed a [multi-agent enterprise knowledge assistant], architected to support PwC’s global workforce of 300K+ employees.",
    link: { to: "/work/pwc", label: "See the PwC project" },
    left: "G",
    right: "K",
  },
  {
    id: "tesla",
    company: "Tesla",
    tab: "Tesla",
    role: "Data Analyst Intern",
    badge: ["Data Analyst", "Intern"],
    dates: "March 2025 – June 2025",
    started: "2025-03",
    ended: "2025-06",
    lead: "Architected a [fleet-scale] brake deterioration detection platform processing telemetry from 1M+ Model 3 vehicles.",
    detail:
      "Delivered a 96.6% precision model, identifying approximately 25% of deteriorating brake systems up to two months before service.",
    link: { to: "/work/tesla", label: "See the Tesla project" },
    left: "P",
    right: "K",
  },
];

/** PwC: each question brings one sample document to the top and swaps the card. */
export const questions = [
  {
    ask: "How did it answer?",
    reply:
      "Routed each question through supervisor, retrieval and response agents, citing internal documents.",
  },
  {
    ask: "How was it tested?",
    reply:
      "Built automated evaluation pipelines across 50+ internal documents and hundreds of representative queries.",
  },
  {
    ask: "What was rebuilt?",
    reply:
      "Refactored storage and rendering to resolve inconsistent document data and cascading UI failures.",
  },
];
export const OPEN_QUESTION = 1;

export const QUERY = "select * from work where company = 'VortexNet'";

/** Invented papers, labelled as samples on the page. */
export const contract: [string, string][] = [
  [
    "1. Services",
    "Provider will perform the services described in each order form. An order form binds the parties once both have signed it.",
  ],
  ["2. Fees", "Customer will pay each undisputed invoice within forty-five (45) days of receipt."],
  [
    "3. Term",
    "This agreement runs for twelve months and renews automatically unless either party gives sixty days’ written notice.",
  ],
  [
    "4. Confidentiality",
    "Each party will protect the other’s confidential information with reasonable care and use it only to perform this agreement.",
  ],
  [
    "5. Liability",
    "[Provider’s total liability is capped at the fees paid in the prior twelve months], except for breach of section 4.",
  ],
  [
    "6. Termination",
    "Either party may terminate for material breach not cured within thirty days of notice.",
  ],
  ["7. Governing law", "This agreement is governed by the law named in the order form."],
];

export interface SampleDocument {
  title: string;
  paper: Paper;
  angle: number;
  at: [number, number];
  paragraphs: [string, string][];
}

export const documents: SampleDocument[] = [
  {
    title: "Expense policy",
    paper: "C",
    angle: -5,
    at: [782, 190],
    paragraphs: [
      [
        "Purpose",
        "This policy explains which business expenses can be claimed and how they are approved.",
      ],
      [
        "Receipts",
        "Attach a receipt for every claim. Claims without one go back to the person who sent them.",
      ],
      [
        "Approval",
        "[A manager approves each claim within five working days of receiving it.] Larger claims need a second approval.",
      ],
      ["Travel", "Book travel through the approved tool. Choose the lowest reasonable fare."],
      ["Payment", "Approved claims are paid with the next regular payroll."],
      ["Questions", "Ask the finance team before you spend if you are not sure."],
    ],
  },
  {
    title: "Records policy",
    paper: "P",
    angle: 2,
    at: [798, 136],
    paragraphs: [
      ["Scope", "This policy covers paper and electronic records kept by every team."],
      [
        "Keeping records",
        "[Keep project records for seven years after the work ends.] Keep them in the shared archive, not on a laptop.",
      ],
      [
        "Access",
        "Only people working on a project can open its records. Access ends when they leave the project.",
      ],
      ["Disposal", "Delete records when their period ends, unless legal asks for them to be held."],
      [
        "Requests",
        "Send requests for old records to the archive team with the project name and year.",
      ],
      ["Review", "This policy is reviewed once a year."],
    ],
  },
  {
    title: "Onboarding guide",
    paper: "M",
    angle: 7,
    at: [800, 172],
    paragraphs: [
      ["First day", "Collect your laptop and badge from the front desk."],
      [
        "Accounts",
        "Your accounts are ready before you arrive. Change every password on first sign-in.",
      ],
      [
        "Training",
        "Finish the security course in your first week and the ethics course in your first month.",
      ],
      [
        "Your team",
        "[Your manager sets up a weekly meeting for the first three months.] Use it to ask for help early.",
      ],
      ["Equipment", "Request extra equipment through the service desk."],
      ["Feedback", "Tell us what was missing from this guide."],
    ],
  },
];
