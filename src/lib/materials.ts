/**
 * Prep materials: HTML lessons and cheat sheets the Super Admin uploads, shown on the listings they fit.
 * Pure: matching, file checks and the demo library. Files themselves live in public/materials (built-in)
 * or in the browser's IndexedDB (uploaded, see material-files.ts) until the backend lands.
 */
import { canonicalSkill, type SkillEntry } from "./skills";

export type MaterialKind = "interactive" | "cheatsheet" | "guide";
export const KIND_LABEL: Record<MaterialKind, string> = { interactive: "Interactive tutorial", cheatsheet: "Cheat sheet", guide: "Guide" };
export type Accent = "teal" | "navy" | "coral" | "gold";

export interface Material {
  id: string;
  title: string;
  summary: string;
  kind: MaterialKind;
  minutes: number;
  /** Names from the shared skill list. */
  skills: string[];
  /** Role and topic words matched against a listing's title, description and interests. */
  keywords: string[];
  /** Listings the team pinned it to; these always show it. */
  oppIds: string[];
  /** `url` for built-in files; an uploaded file's HTML is stored under the material's id. */
  file: { name: string; size: number; url?: string | undefined };
  status: "published" | "draft";
  accent: Accent;
  addedBy: string;
  addedAt: string;
  updatedAt?: string | undefined;
  /** Times students opened it (demo count). */
  opens: number;
}

export interface MaterialMatch { m: Material; score: number; pinned: boolean; skills: string[]; why: string }

interface ListingLike {
  id: string; title: string; description: string; interests?: string[] | undefined;
  details?: { skillNeeds?: { skill: string; status?: string }[] | undefined; prepRounds?: { topics: string[] }[] | undefined } | undefined;
}

const words = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9+#]+/g, " ")} `;
const hasWord = (text: string, kw: string) => text.includes(` ${kw.toLowerCase().replace(/[^a-z0-9+#]+/g, " ").trim()} `);
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** Published materials that fit a listing, best first, each with a one-line reason. */
export function materialsFor(o: ListingLike, all: Material[], library: SkillEntry[]): MaterialMatch[] {
  const topics = (o.details?.prepRounds ?? []).flatMap((r) => r.topics);
  const needed = new Set([...(o.details?.skillNeeds ?? []).filter((s) => s.status !== "removed").map((s) => s.skill), ...topics]
    .map((s) => canonicalSkill(s, library)).filter((s): s is string => !!s));
  const text = words(`${o.title} ${o.description} ${(o.interests ?? []).join(" ")} ${topics.join(" ")}`);
  const out: MaterialMatch[] = [];
  for (const m of all) {
    if (m.status !== "published") continue;
    const pinned = m.oppIds.includes(o.id);
    const skills = m.skills.filter((s) => needed.has(s));
    const kws = m.keywords.filter((k) => hasWord(text, k));
    const score = (pinned ? 100 : 0) + skills.length * 10 + kws.length * 4;
    if (score < 8) continue;
    const why = pinned ? "Picked for this role by our team" : skills.length ? `Covers ${list(skills.slice(0, 2))}` : `About ${list(kws.slice(0, 2))}`;
    out.push({ m, score, pinned, skills, why });
  }
  return out.sort((a, b) => b.score - a.score || a.m.title.localeCompare(b.m.title));
}

/** Listings a material shows on (for the admin's "Shows on N listings"). */
export const listingsFor = <T extends ListingLike>(m: Material, opps: T[], library: SkillEntry[]) =>
  opps.filter((o) => materialsFor(o, [{ ...m, status: "published" }], library).length > 0);

// ---------- uploaded files ----------
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const fileSize = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** Why an uploaded file can't be used, or null when it's fine. */
export function fileProblem(name: string, size: number, html: string): string | null {
  if (!/\.html?$/i.test(name)) return "Upload an .html file. Other formats can't open inside the platform yet.";
  if (size > MAX_FILE_BYTES) return `This file is ${fileSize(size)}. Keep it under ${fileSize(MAX_FILE_BYTES)}.`;
  if (!/<(!doctype html|html|body|head)\b/i.test(html)) return "This doesn't look like a web page. Check it opens in a browser first.";
  return null;
}

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
/** Title, description and a reading-time estimate read from the file, to prefill the form. */
export function readHtmlMeta(html: string) {
  const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  const summary = decode(html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1] ?? html.match(/<meta[^>]+content=["']([^"']*)["'][^>]*name=["']description["']/i)?.[1] ?? "");
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ");
  const count = text.split(/\s+/).filter((w) => /[a-z]/i.test(w)).length;
  const interactive = /<(canvas|input|button)\b/i.test(html);
  return { title, summary, minutes: Math.max(3, Math.round(count / 180) + (interactive ? 5 : 0)), interactive };
}

/**
 * The page as it runs inside the locked frame: links to other sites open in a new tab instead of
 * replacing the material (many sites refuse to be shown in a frame).
 */
export function frameHtml(html: string) {
  const helper = `<script>document.addEventListener("click",function(e){var a=e.target&&e.target.closest&&e.target.closest("a[href]");if(!a)return;var h=a.getAttribute("href")||"";if(/^(https?:)?\\/\\//i.test(h)){a.setAttribute("target","_blank");a.setAttribute("rel","noopener noreferrer");}},true);</script>`;
  const head = html.match(/<head[^>]*>/i);
  return head ? html.replace(head[0], `${head[0]}${helper}`) : `${helper}${html}`;
}

/** Sandbox for material frames: scripts run, but with no access to the app, its storage or the student's session. */
export const FRAME_SANDBOX = "allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms";

// ---------- demo library ----------
const at = (d: string) => `${d}T05:30:00.000Z`;

/** Built-in materials up to this date shipped with the first library; later ones are added to saved libraries once. */
export const FIRST_LIBRARY_AT = "2026-12-12T23:59:59.000Z";
/**
 * Built-ins added after `seenAt` that a saved library doesn't have yet. Pass the latest `addedAt` this browser
 * was offered, so a built-in the Super Admin deleted isn't added back.
 */
export const newBuiltIns = (saved: Material[], seenAt: string, builtIns: Material[] = DEMO_MATERIALS) =>
  builtIns.filter((d) => d.addedAt > seenAt && !saved.some((m) => m.id === d.id));

/**
 * Brings built-ins the Super Admin never edited (no updatedAt) up to date with the shipped version: new file,
 * title, tags and pins. Keeps their open count. Edited ones keep the edits, but a built-in file that moved is
 * followed to its new address. Returns the same array when nothing changed.
 */
export function refreshBuiltIns(saved: Material[], builtIns: Material[] = DEMO_MATERIALS): Material[] {
  let changed = false;
  const out = saved.map((m) => {
    const d = builtIns.find((b) => b.id === m.id);
    if (!d) return m;
    if (m.updatedAt) {
      if (!m.file.url || m.file.url === d.file.url) return m;
      changed = true;
      return { ...m, file: d.file };
    }
    const next = { ...d, opens: m.opens, status: m.status };
    if (JSON.stringify(next) === JSON.stringify(m)) return m;
    changed = true;
    return next;
  });
  return changed ? out : saved;
}
// Files are folder pages (name/index.html): the live host redirects name.html to name, which then returns a 404.
export const DEMO_MATERIALS: Material[] = [
  {
    id: "gig-payments", title: "Paying gig workers through your app", kind: "interactive", minutes: 25, accent: "navy",
    summary: "How marketplace payments work end to end: escrow-style holds, payouts, refunds and webhooks with Razorpay Route, played on a money machine where each coin is ₹100.",
    skills: ["Python"], keywords: ["payments", "payment", "fintech", "upi", "razorpay", "webhooks", "backend"], oppIds: ["fampay-security-engineer-intern-e233", "kotak-mahindra-management-trainee-sde1-digital-ba-68fb", "coinbase-forward-deployed-engineer-intern-h-c345"],
    file: { name: "paying-gig-workers.html", size: 150722, url: "/materials/paying-gig-workers/index.html" },
    status: "published", addedBy: "NxtIntern content team", addedAt: at("2026-12-09"), opens: 97,
  },
  {
    id: "pr-threshold", title: "Precision, recall and the decision threshold", kind: "interactive", minutes: 14, accent: "teal",
    summary: "Drag the threshold of a fraud model across 200 payments and watch the confusion matrix, precision, recall, F1 and the accuracy trap move with you.",
    skills: ["Machine learning", "Statistics"], keywords: ["ml", "machine learning", "ai", "data science", "model"], oppIds: ["enterpret-machine-learning-intern-2707", "apple-machine-learning-and-artificial-in-5c4d", "karya-research-engineering-intern-ai-eva-38f4", "teleperformance-data-science-intern-0d8e"],
    file: { name: "precision-recall.html", size: 79528, url: "/materials/precision-recall/index.html" },
    status: "published", addedBy: "NxtIntern content team", addedAt: at("2026-12-11"), opens: 214,
  },
  {
    id: "bigo-patterns", title: "Big-O and the patterns behind coding rounds", kind: "interactive", minutes: 15, accent: "coral",
    summary: "Race six complexities against a one-second judge limit, read the constraint to pick your approach, and step through binary search.",
    skills: ["Data structures and algorithms"], keywords: ["software engineering", "software engineer", "sde", "software development", "coding", "developer"],
    oppIds: ["visa-software-engineering-intern-4de0", "amazon-software-engineering-intern-0a3c", "wayground-software-engineer-intern-5038", "hevo-data-associate-software-development-eng-61b0", "codeforces-good-bye-2026-74e2"],
    file: { name: "big-o-patterns.html", size: 80109, url: "/materials/big-o-patterns/index.html" },
    status: "published", addedBy: "NxtIntern content team", addedAt: at("2026-12-12"), opens: 389,
  },  {
    id: "lab-hash-map", title: "Inside a hash map: the bucket machine", kind: "interactive", minutes: 15, accent: "navy",
    summary: "Drop keys into a hash wheel and watch collisions, chains, load factor and resizing. Ends with the Two Sum and O(1) questions coding rounds love.",
    skills: ["Data structures and algorithms"], keywords: ["hashing", "hash map", "software engineering", "sde", "coding", "developer"],
    oppIds: ["visa-software-engineering-intern-4de0", "amazon-software-engineering-intern-0a3c", "apple-software-engineer-intern-core-os-8685", "thales-software-intern-bb1d", "codechef-starters-270-16f8", "leetcode-weekly-contest-533-7de9"],
    file: { name: "lab-hash-map.html", size: 84451, url: "/materials/lab-hash-map/index.html" },
    status: "published", addedBy: "NxtIntern content team", addedAt: at("2026-12-13"), opens: 146,
  },
  {
    id: "lab-traffic", title: "Keeping a service up: load balancers, queues and caches", kind: "interactive", minutes: 18, accent: "teal",
    summary: "Pour requests into servers, watch queues and p95 latency explode near full load, then fix it with more servers, a cache and health checks.",
    skills: ["Cloud", "Networking"], keywords: ["backend", "sre", "devops", "microservices", "latency", "scalability", "reliability", "system design"],
    oppIds: ["enterpret-software-engineering-intern-backen-7c01", "hevo-data-associate-software-development-eng-61b0", "merkle-science-software-engineer-intern-backend-2d00", "interview-kickstart-intern-software-development-engine-6811", "pointo-software-development-engineer-back-c900"],
    file: { name: "lab-traffic.html", size: 83383, url: "/materials/lab-traffic/index.html" },
    status: "published", addedBy: "NxtIntern content team", addedAt: at("2026-12-13"), opens: 118,
  },
  {
    id: "lab-sql-joins", title: "SQL joins and GROUP BY, by hand", kind: "interactive", minutes: 15, accent: "gold",
    summary: "Run inner, left, full and anti joins through a press, watch NULLs appear, then group and filter the result with GROUP BY and HAVING.",
    skills: ["SQL"], keywords: ["analyst", "analytics", "business analyst", "dashboard", "sql", "reporting"],
    oppIds: ["teleperformance-intern-data-engineer-4702", "comprinno-data-science-intern-ca2d", "motorola-solutions-business-analyst-intern-7359", "sas-technical-intern-ai-industrial-ana-b32d"],
    file: { name: "lab-sql-joins.html", size: 80620, url: "/materials/lab-sql-joins/index.html" },
    status: "published", addedBy: "NxtIntern content team", addedAt: at("2026-12-13"), opens: 203,
  },
  {
    id: "lab-gradient-descent", title: "Gradient descent: roll the ball downhill", kind: "interactive", minutes: 16, accent: "coral",
    summary: "Drop a ball on a loss landscape and train it: learning rate, divergence, ravines, momentum, local minima and mini-batch noise.",
    skills: ["Machine learning", "PyTorch"], keywords: ["ml", "machine learning", "model training", "deep learning", "data science", "neural"],
    oppIds: ["enterpret-machine-learning-intern-2707", "apple-machine-learning-and-artificial-in-5c4d", "valeo-intern-ai-d138", "motorola-solutions-genai-machine-learning-intern-ce6a"],
    file: { name: "lab-gradient-descent.html", size: 80951, url: "/materials/lab-gradient-descent/index.html" },
    status: "published", addedBy: "NxtIntern content team", addedAt: at("2026-12-14"), opens: 131,
  },
  {
    id: "lab-llm-agent", title: "Inside an LLM app: sampling, retrieval and agent loops", kind: "interactive", minutes: 18, accent: "navy",
    summary: "Spin the next-token wheel with temperature and top-p, retrieve documents for RAG, and watch an agent loop call tools, retry and hand over.",
    skills: ["NLP and generative AI"], keywords: ["ai agent", "agents", "agentic", "llm", "generative ai", "genai", "chatbot", "rag"],
    oppIds: ["interview-kickstart-intern-agentic-ai-540a", "karya-research-engineering-intern-ai-eva-38f4", "atlassian-codegeist-2026-build-with-context-eaa8", "cognizant-open-agentic-web-challenge-f92d", "twilio-twilio-voice-ai-hackathon-c790"],
    file: { name: "lab-llm-agent.html", size: 88778, url: "/materials/lab-llm-agent/index.html" },
    status: "published", addedBy: "NxtIntern content team", addedAt: at("2026-12-14"), opens: 227,
  },
  {
    id: "lab-ab-test", title: "A/B testing: run an experiment without fooling yourself", kind: "interactive", minutes: 15, accent: "teal",
    summary: "Two visitor dispensers, live confidence intervals and a p-value meter: sample size, peeking and broken splits, with the product interview answers.",
    skills: ["Statistics"], keywords: ["product", "experiment", "experimentation", "growth", "a/b", "conversion"],
    oppIds: ["workato-intern-product-management-1696", "rubrik-product-management-intern-265c", "zanskar-intern-product-management-5716", "ketto-product-intern-6bc7"],
    file: { name: "lab-ab-test.html", size: 80658, url: "/materials/lab-ab-test/index.html" },
    status: "published", addedBy: "NxtIntern content team", addedAt: at("2026-12-14"), opens: 88,
  },
  {
    id: "lab-logic-gates", title: "From logic gates to a 4-bit adder", kind: "interactive", minutes: 16, accent: "gold",
    summary: "Flip switches on real gate symbols, build a full adder, watch the carry ripple through four stages and see why it sets the clock. Verilog included.",
    skills: ["Digital electronics", "Verilog"], keywords: ["vlsi", "hardware", "soc", "fpga", "chip", "electronics"],
    oppIds: ["marvell-analog-design-intern-e29b", "thales-hardware-intern-446d", "apple-software-engineering-intern-ai-too-8b50", "kaleideo-electronics-hardware-intern-d2df"],
    file: { name: "lab-logic-gates.html", size: 82047, url: "/materials/lab-logic-gates/index.html" },
    status: "published", addedBy: "NxtIntern content team", addedAt: at("2026-12-14"), opens: 64,
  },
  {
    id: "lab-signals", title: "Sending bits over the air: modulation, noise and SNR", kind: "interactive", minutes: 16, accent: "coral",
    summary: "An oscilloscope and a constellation side by side: BPSK, QPSK and 16-QAM, signal-to-noise ratio, bit errors and Shannon's limit.",
    skills: ["MATLAB"], keywords: ["5g", "6g", "telecom", "rf", "wireless", "signal", "communication"],
    oppIds: ["marvell-solutions-intern-systems-modeling-d3e2", "thales-embedded-software-intern-73ec", "analog-devices-design-evaluation-intern-c6a2", "kla-intern-co-op-technical-dd4e"],
    file: { name: "lab-signals.html", size: 79593, url: "/materials/lab-signals/index.html" },
    status: "published", addedBy: "NxtIntern content team", addedAt: at("2026-12-14"), opens: 57,
  },
  {
    id: "lab-hiring-pipeline", title: "The hiring funnel: fill 10 roles on time", kind: "interactive", minutes: 14, accent: "teal",
    summary: "Run a hiring drive through screening, interviews and offers. Change the channel, interview slots and offer speed and watch time to hire and cost per hire move.",
    skills: [], keywords: ["talent acquisition", "recruiting", "recruitment", "hiring", "sourcing", "hr"],
    oppIds: ["paytm-talent-acquisition-intern-product-d93a", "paytm-talent-acquisition-intern-0cdb", "fampay-people-operations-intern-8580", "zeta-intern-people-partner-edd5", "ketto-intern-talent-acquisition-ac0e"],
    file: { name: "lab-hiring-pipeline.html", size: 80270, url: "/materials/lab-hiring-pipeline/index.html" },
    status: "published", addedBy: "NxtIntern content team", addedAt: at("2026-12-15"), opens: 29,
  },
  {
    id: "lab-gratuity-valuation", title: "Valuing a gratuity promise: the actuarial balance", kind: "interactive", minutes: 18, accent: "navy",
    summary: "Project a gratuity, discount it back on a conveyor, apply attrition and the projected unit credit method, then weigh it against plan assets.",
    skills: [], keywords: ["actuarial", "actuary", "valuation", "pension", "gratuity", "insurance", "retirement"],
    oppIds: ["unilever-finance-intern-group-reporting-acc-f61c", "sprinto-finance-intern-remote-7b3a", "span-intern-finance-6a9b"],
    file: { name: "lab-gratuity-valuation.html", size: 79570, url: "/materials/lab-gratuity-valuation/index.html" },
    status: "published", addedBy: "NxtIntern content team", addedAt: at("2026-12-15"), opens: 34,
  },
  {
    id: "lab-order-book", title: "Inside an exchange: the limit order book", kind: "interactive", minutes: 15, accent: "gold",
    summary: "Send market and limit orders into a live price ladder: price-time priority, spread, slippage in thin books, and the data structures inside a matching engine.",
    skills: [], keywords: ["trading", "exchange", "markets", "clearing", "low latency", "fintech"],
    oppIds: ["kotak-mahindra-management-trainee-treasury-forex-8a5a", "kotak-mahindra-management-trainee-risk-analyst-su-9e04", "coinbase-forward-deployed-engineer-intern-h-c345"],
    file: { name: "lab-order-book.html", size: 80160, url: "/materials/lab-order-book/index.html" },
    status: "published", addedBy: "NxtIntern content team", addedAt: at("2026-12-15"), opens: 72,
  },
  {
    id: "lab-git", title: "Git on rails: branches, merges, rebases and pull requests", kind: "interactive", minutes: 14, accent: "coral",
    summary: "Drive commits along branch tracks, merge and rebase, hit a real conflict and resolve it, then take a pull request through CI and review.",
    skills: ["Git"], keywords: ["open source", "git", "github", "hackathon", "pull request", "ci/cd"],
    oppIds: ["winter-of-code-6-0-winter-of-code-6-0-1598", "elite-coders-global-open-source-competition-eli-62ff", "atlassian-codegeist-2026-build-with-context-eaa8", "odoo-odoo-x-gitam-visakhapatnam-hackath-4a44"],
    file: { name: "lab-git.html", size: 83933, url: "/materials/lab-git/index.html" },
    status: "published", addedBy: "NxtIntern content team", addedAt: at("2026-12-15"), opens: 161,
  },
];
