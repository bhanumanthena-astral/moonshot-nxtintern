/**
 * Checked details for the live demo listings (Can I apply?, Application kit, Prepare).
 *
 * Where we could read the employer's own page, quotes come from it:
 *  - C-DOT Paid Internship Scheme notification (cdot.in PDF), read 10 Dec 2026
 *  - Qualcomm India internships page (qualcomm.com), read 10 Dec 2026
 * Other quotes come from the listing pages saved when the listings were checked (30 Nov 2026).
 * Practice questions are written by our team on the topics; none is copied from another site.
 */
import type { ListingDetails } from "./details";

const BY = "Priya Menon";
const AT = "2026-12-08T06:30:00.000Z";
const ok = { status: "confirmed" as const, checkedBy: BY, checkedAt: AT, crossCheck: "agrees" as const };

const CDOT_PDF = "https://cdot.in/cdotweb/assets/docs/curr_openings/adv/Notification_PaidInternship.pdf";
const cdot = (quote: string) => ({ ...ok, source: { url: CDOT_PDF, quote, kind: "official" as const, engine: "Read by our team" } });
const QC_INDIA = "https://www.qualcomm.com/company/careers/internships-and-early-in-career-opportunities/india";
const QC_POSTING = "https://notify.careers/postings/efd066b9-5a38-4ab5-b85e-5ba6ff843c20";
const QC_REPORT = "https://job4freshers.co.in/qualcomm-engineering-intern-hw/";
const LSEG = "https://notify.careers/postings/589009a1-0330-49f0-b989-76064e8189bb";
const VISA = "https://hiretoday.in/jobdetails/10000155";
const H4H = "https://hack4hack.com/hackathons/ml-challenge-qg4o";
const CV_REPORT = "https://freshershunt.in/tcs-codevita-season-14/";
const other = (url: string, quote: string) => ({ ...ok, source: { url, quote, kind: "other" as const, engine: "Read by our team" } });
const official = (url: string, quote: string) => ({ ...ok, source: { url, quote, kind: "official" as const, engine: "Read by our team" } });

const CDOT_DOCS = "NOC from institute, application form in defined template, a photograph, marksheets and CV";
const CDOT_FIELDS = "Name, Email, Institute, Degree, Semester, CGPA/Percentage";

export const LISTING_DETAILS: Record<string, ListingDetails> = {
  "cdot-intern": {
    checkedAt: AT, checkedBy: BY,
    eligibilityRules: [
      { id: "r1", kind: "nationality", value: "Indian", text: "Indian students only", ...cdot("Indian students from top 30 Engineering Institutes") },
      { id: "r2", kind: "degree", value: "B.Tech,BE", text: "Studying a B.Tech or BE", ...cdot("B.Tech / BE") },
      { id: "r3", kind: "branch", value: "Computer Science,Electronics", text: "Computer Science or Electronics & Communication, or an equivalent branch relevant to C-DOT", ...cdot("studying Computer Science or Electronics & Communication or equivalent branch relevant to C-DOT") },
      { id: "r4", kind: "institute", value: "NIRF top 30", text: "From a top-30 engineering institute in the latest NIRF ranking", ...cdot("top 30 Engineering Institutes as per the latest NIRF Ranking") },
      { id: "r5", kind: "cgpa", value: "7", text: "CGPA 7.0 or above (or 70%)", ...cdot("Minimum CGPA 7.0 out of 10 / 70% or above in B. Tech/BE") },
      { id: "r6", kind: "year", value: "2", text: "Second-year results already declared", ...cdot("Should have completed second year exams and results for the same should have been declared.") },
      { id: "r7", kind: "other", value: "once", text: "You can apply only once during your course", ...cdot("A candidate can apply for internship only once during his/her course.") },
    ],
    skillNeeds: [],
    formQuestions: [
      { id: "f1", label: "Name", type: "short", required: true, answerFrom: "name", ...cdot(CDOT_FIELDS) },
      { id: "f2", label: "Email", type: "short", required: true, answerFrom: "email", ...cdot(CDOT_FIELDS) },
      { id: "f3", label: "Institute", type: "short", required: true, answerFrom: "college", ...cdot(CDOT_FIELDS) },
      { id: "f4", label: "Degree", type: "short", required: true, answerFrom: "degree", ...cdot(CDOT_FIELDS) },
      { id: "f5", label: "Semester", type: "short", required: true, answerFrom: "semester", ...cdot(CDOT_FIELDS) },
      { id: "f6", label: "CGPA or percentage", type: "short", required: true, answerFrom: "cgpa", ...cdot(CDOT_FIELDS) },
      { id: "f7", label: "Period you can attend, as your institute allows", type: "short", required: true, answerFrom: "custom", ...cdot("period of availability to attend internship as allowed by their institutes") },
      { id: "f8", label: "No-objection certificate (NOC) from your institute", type: "file", required: true, answerFrom: "noc", ...cdot(CDOT_DOCS) },
      { id: "f9", label: "Application form in C-DOT's template", type: "file", required: true, answerFrom: "custom", ...cdot(CDOT_DOCS) },
      { id: "f10", label: "Photograph", type: "file", required: true, answerFrom: "photo", ...cdot(CDOT_DOCS) },
      { id: "f11", label: "Marksheets", type: "file", required: true, answerFrom: "transcript", ...cdot(CDOT_DOCS) },
      { id: "f12", label: "CV", type: "file", required: true, answerFrom: "resume", ...cdot(CDOT_DOCS) },
    ],
    prepRounds: [
      { id: "o1", order: 1, name: "Shortlisting", format: "No test. C-DOT shortlists from the applications and emails the interview list.", topics: ["Academic record", "Exposure to the area you choose"], practice: [], tips: "Only one application is allowed, so pick the area that best matches your projects before you submit.", basis: "official", ...cdot("List/panel of shortlisted candidates for interview will be informed through individual emails.") },
      { id: "o2", order: 2, name: "Interview", format: "Interview with a C-DOT panel. C-DOT does not publish the format; the topics below are our team's suggestions.", topics: ["Your projects in the chosen area", "Computer networks", "Data structures", "4G and 5G basics"], practice: ["Walk us through one project: the problem, your part and one trade-off you made.", "What happens, step by step, when you open a website in a browser?", "In two or three points, how does 5G differ from 4G for a user?"], tips: "C-DOT notes that meeting the minimum rules does not guarantee a place, so link your answers to their R&D areas.", basis: "official", ...cdot("List/panel of shortlisted candidates for interview will be informed through individual emails.") },
    ],
  },

  "qualcomm-hw": {
    checkedAt: AT, checkedBy: BY,
    eligibilityRules: [
      { id: "r1", kind: "degree", value: "Bachelors,Masters,PhD", text: "Enrolled in a bachelor's, master's or PhD degree in India", ...official(QC_INDIA, "Bachelors/Masters/PhD degree") },
    ],
    skillNeeds: [
      { skill: "Verilog", level: "required", ...other(QC_POSTING, "with Verilog or VHDL and C/C++ or scripting") },
      { skill: "Digital electronics", level: "required", ...other(QC_REPORT, "Online technical test (digital electronics, VLSI basics, aptitude)") },
      { skill: "VHDL", level: "nice", ...other(QC_POSTING, "with Verilog or VHDL and C/C++ or scripting") },
      { skill: "C++", level: "nice", ...other(QC_POSTING, "with Verilog or VHDL and C/C++ or scripting") },
      { skill: "Scripting", level: "nice", ...other(QC_POSTING, "with Verilog or VHDL and C/C++ or scripting") },
    ],
    formQuestions: [
      { id: "f1", label: "Resume showing your VLSI projects, tools and coursework", type: "file", required: true, answerFrom: "resume", ...other(QC_REPORT, "Upload a resume showing your VLSI projects, tools and coursework") },
    ],
    prepRounds: [
      { id: "p1", order: 1, name: "Online technical test", format: "Online test on digital electronics, VLSI basics and aptitude.", topics: ["Digital electronics", "VLSI basics", "Aptitude"], practice: ["Design a 2-to-1 multiplexer using only NAND gates.", "What is setup time, and what happens when it is violated?", "A train covers 120 km in 1.5 hours. What is its average speed in m/s?"], tips: "Qualcomm has not published its selection process; this round is reported by another site.", basis: "reported", ...other(QC_REPORT, "Online technical test (digital electronics, VLSI basics, aptitude)") },
      { id: "p2", order: 2, name: "Technical interviews", format: "Interviews with the hardware team.", topics: ["Your VLSI or FPGA projects", "Verilog", "Static timing basics"], practice: ["Write Verilog for a 4-bit up-counter with synchronous reset.", "Blocking versus non-blocking assignments: when do you use each?", "How would you find the critical path in a design?"], basis: "reported", ...other(QC_REPORT, "Technical interviews with the hardware team") },
      { id: "p3", order: 3, name: "HR discussion", format: "HR discussion before the offer.", topics: ["Why Qualcomm", "Availability and location"], practice: ["Why semiconductors, and why Qualcomm?", "Which of Bengaluru and Hyderabad suits you, and why?"], basis: "reported", ...other(QC_REPORT, "HR discussion and internship offer") },
    ],
  },

  "lseg-aiml": {
    checkedAt: AT, checkedBy: BY,
    skillNeeds: [
      { skill: "Python", level: "required", ...other(LSEG, "with Python and ML fundamentals") },
      { skill: "Machine learning", level: "required", ...other(LSEG, "with Python and ML fundamentals") },
      { skill: "NLP and generative AI", level: "nice", ...other(LSEG, "machine learning, information retrieval and generative AI solutions") },
    ],
    formQuestions: [
      { id: "f1", label: "Resume", type: "file", required: true, answerFrom: "resume", ...other(LSEG, "Apply on the posting with your resume") },
      { id: "f2", label: "Links to ML projects or hackathon work", type: "long", required: false, answerFrom: "projects", ...other(LSEG, "links to ML projects or hackathon work") },
    ],
    prepRounds: [
      { id: "s1", order: 1, name: "Technical conversation", format: "LSEG has not published its selection rounds. Expect to talk through your ML projects.", topics: ["Your ML projects", "Model evaluation", "Retrieval and generative AI basics"], practice: ["How did you choose the metric for your last model, and why that one?", "Explain precision and recall to a non-technical manager.", "How would you let users search 10,000 company reports by meaning rather than keywords?"], basis: "suggested", status: "confirmed", checkedBy: BY, checkedAt: AT },
    ],
  },

  "visa-swe": {
    checkedAt: AT, checkedBy: BY,
    skillNeeds: [
      { skill: "HTML and CSS", level: "required", ...other(VISA, "with HTML, CSS, JavaScript and object-oriented design basics") },
      { skill: "JavaScript", level: "required", ...other(VISA, "with HTML, CSS, JavaScript and object-oriented design basics") },
      { skill: "Object-oriented design", level: "required", ...other(VISA, "with HTML, CSS, JavaScript and object-oriented design basics") },
      { skill: "Accessibility", level: "nice", ...other(VISA, "usability and accessibility") },
    ],
    formQuestions: [
      { id: "f1", label: "Resume", type: "file", required: true, answerFrom: "resume", ...other(VISA, "Apply on the posting with your resume.") },
    ],
    prepRounds: [
      { id: "p1", order: 1, name: "Online assessment", format: "Online assessment for shortlisted students.", topics: ["Data structures and algorithms", "JavaScript basics", "Object-oriented design"], practice: ["Reverse the words in a sentence without using split().", "What does `this` refer to inside an arrow function?", "Design classes for a simple card-payment flow: card, wallet, transaction."], basis: "reported", ...other(VISA, "Shortlisted students take an online assessment and interviews.") },
      { id: "p2", order: 2, name: "Interviews", format: "Technical interviews.", topics: ["Your web projects", "UI and accessibility", "Problem solving"], practice: ["How would you make a payment form usable with a screen reader?", "Walk through how you would debug a page that renders slowly on mobile."], basis: "reported", ...other(VISA, "Shortlisted students take an online assessment and interviews.") },
    ],
  },

  "hack4hack-ml": {
    checkedAt: AT, checkedBy: BY,
    skillNeeds: [
      { skill: "Machine learning", level: "required", ...official(H4H, "machine-learning challenge") },
      { skill: "Python", level: "nice", ...official(H4H, "machine-learning challenge") },
    ],
    formQuestions: [
      { id: "f1", label: "Register free on Hack4Hack", type: "short", required: true, answerFrom: "email", ...official(H4H, "Register free on Hack4Hack") },
    ],
    prepRounds: [
      { id: "o1", order: 1, name: "Round 1", format: "24-hour online round on a real dataset with a live leaderboard.", topics: ["Data cleaning", "Feature engineering", "Validation without leaking the test set"], practice: ["Your validation score is far above the leaderboard score. Name three likely causes.", "How would you handle a column that is 40% empty?"], basis: "official", ...official(H4H, "two 24-hour rounds on real datasets and a live leaderboard") },
      { id: "o2", order: 2, name: "Round 2", format: "Second 24-hour round for qualifying teams.", topics: ["Model ensembling", "Time management in a 24-hour round"], practice: ["When does averaging two models help, and when does it not?"], basis: "official", ...official(H4H, "two 24-hour rounds on real datasets and a live leaderboard") },
    ],
  },

  codevita: {
    checkedAt: AT, checkedBy: BY,
    skillNeeds: [
      { skill: "Data structures and algorithms", level: "required", ...other(CV_REPORT, "Code in C, C++, Java or Python") },
    ],
    prepRounds: [
      { id: "p1", order: 1, name: "MockVita practice rounds", format: "Practice rounds before the contest.", topics: ["Contest platform", "Input and output formats"], practice: ["Read N numbers and print the second largest, handling ties."], basis: "reported", ...other(CV_REPORT, "You register, practise on MockVitas, compete in the rounds and aim for the Grand Finale.") },
      { id: "p2", order: 2, name: "Round 1 (Pre-Qualifier)", format: "3 hours per participant, in C, C++, Java or Python.", topics: ["Greedy algorithms", "Dynamic programming", "Graphs"], practice: ["Count the ways to climb n stairs taking 1 or 2 steps, modulo 1e9+7.", "Find the shortest path in a grid with walls using BFS."], tips: "Dates and format are reported by another site; check the official CodeVita portal before the round.", basis: "reported", ...other(CV_REPORT, "Get 3 hours per participant") },
    ],
  },
};

// Skills, form questions and rounds for more of the demo listings, taken only from what each listing's text says.
const PAYPAL = "https://notify.careers/postings/73973c9f-e3dd-4abc-8dd0-b9878da0f517";
const EA = "https://notify.careers/postings/885e83fd-9eec-46ad-b92c-726d2567fa9e";
const FAMPAY = "https://notify.careers/postings/b64aa856-a0ee-4c62-9c4b-c19373b84f1a";
const CAPONE = "https://notify.careers/postings/a19c94fa-6a40-43c1-baf5-07583711068c";
const CME = "https://notify.careers/postings/a9d4bc55-d0f8-482f-a50a-ff05b0807529";
const GEV = "https://notify.careers/postings/e084e36b-d357-4773-8e39-37f32e44f163";
const LPANDA = "https://www.learningpanda.ai/hackathon";
const team = { status: "confirmed" as const, checkedBy: BY, checkedAt: AT };

Object.assign(LISTING_DETAILS, {
  "paypal-swe": {
    checkedAt: AT, checkedBy: BY,
    skillNeeds: [
      { skill: "Data structures and algorithms", level: "required", ...other(PAYPAL, "strong data structures and one backend language") },
    ],
    formQuestions: [
      { id: "f1", label: "Resume", type: "file", required: true, answerFrom: "resume", ...other(PAYPAL, "Apply on the posting") },
    ],
    prepRounds: [
      { id: "p1", order: 1, name: "Online coding test", format: "Online coding test before interviews.", topics: ["Arrays and strings", "Hash maps", "Time complexity"], practice: ["Find the first non-repeating character in a string in one pass.", "Given a list of payments, return the user with the highest total spend."], basis: "reported", ...other(PAYPAL, "online coding test then interviews") },
      { id: "p2", order: 2, name: "Interviews", format: "Technical interviews.", topics: ["Data structures", "Your backend language", "Your projects"], practice: ["How would you stop the same payment being charged twice if a request is retried?"], basis: "reported", ...other(PAYPAL, "online coding test then interviews") },
    ],
  },
  "ea-swe": {
    checkedAt: AT, checkedBy: BY,
    skillNeeds: [
      { skill: "Docker", level: "nice", ...other(EA, "Docker, Kubernetes and cloud are a bonus") },
      { skill: "Kubernetes", level: "nice", ...other(EA, "Docker, Kubernetes and cloud are a bonus") },
      { skill: "Cloud", level: "nice", ...other(EA, "Docker, Kubernetes and cloud are a bonus") },
    ],
    formQuestions: [
      { id: "f1", label: "Resume", type: "file", required: true, answerFrom: "resume", ...other(EA, "with resume and GitHub") },
      { id: "f2", label: "GitHub profile", type: "link", required: true, answerFrom: "links", ...other(EA, "with resume and GitHub") },
    ],
  },
  "fampay-backend": {
    checkedAt: AT, checkedBy: BY,
    skillNeeds: [
      { skill: "Python", level: "nice", ...other(FAMPAY, "Python or Go and AWS are a plus") },
      { skill: "Go", level: "nice", ...other(FAMPAY, "Python or Go and AWS are a plus") },
      { skill: "Cloud", level: "nice", ...other(FAMPAY, "Python or Go and AWS are a plus") },
    ],
    prepRounds: [
      { id: "p1", order: 1, name: "Take-home task", format: "A take-home coding task.", topics: ["Clean, tested code", "REST APIs", "Error handling"], practice: ["Build an endpoint that records a payment and rejects duplicates sent within 10 seconds.", "Write two tests that would catch a wrong refund amount."], basis: "reported", ...other(FAMPAY, "Expect a take-home task followed by two technical interviews.") },
      { id: "p2", order: 2, name: "Technical interview 1", format: "Technical interview.", topics: ["Your take-home solution", "Databases", "Concurrency basics"], practice: ["Two requests try to spend the last ₹100 in a wallet at the same time. What goes wrong, and how do you stop it?"], basis: "reported", ...other(FAMPAY, "Expect a take-home task followed by two technical interviews.") },
      { id: "p3", order: 3, name: "Technical interview 2", format: "Technical interview.", topics: ["System design basics", "Deploying to production"], practice: ["Sketch how you would send a payment receipt to a user without slowing the payment itself."], basis: "reported", ...other(FAMPAY, "Expect a take-home task followed by two technical interviews.") },
    ],
  },
  "capone-ba": {
    checkedAt: AT, checkedBy: BY,
    skillNeeds: [
      { skill: "SQL", level: "required", ...other(CAPONE, "strong quantitative and Excel/SQL skills") },
      { skill: "Excel", level: "required", ...other(CAPONE, "strong quantitative and Excel/SQL skills") },
      { skill: "Statistics", level: "nice", ...other(CAPONE, "Use analytics, statistics and machine learning") },
    ],
    prepRounds: [
      { id: "p1", order: 1, name: "Online test", format: "Online test.", topics: ["Quantitative aptitude", "SQL queries"], practice: ["Write a query for the top 3 customers by spend in each city."], basis: "reported", ...other(CAPONE, "Rounds: online test, case interview, HR.") },
      { id: "p2", order: 2, name: "Case interview", format: "Case interview.", topics: ["Structuring a business problem", "Quick estimates"], practice: ["Credit card sign-ups fell 15% last month. How would you find out why?"], basis: "reported", ...other(CAPONE, "Rounds: online test, case interview, HR.") },
      { id: "p3", order: 3, name: "HR", format: "HR conversation.", topics: ["Why this role", "Teamwork examples"], practice: ["Tell us about a time you changed someone's mind with data."], basis: "reported", ...other(CAPONE, "Rounds: online test, case interview, HR.") },
    ],
  },
  "cme-sre": {
    checkedAt: AT, checkedBy: BY,
    skillNeeds: [
      { skill: "Linux", level: "nice", ...other(CME, "Python, Java, C++ or Bash basics and interest in site reliability") },
      { skill: "Scripting", level: "nice", ...other(CME, "Python, Java, C++ or Bash basics and interest in site reliability") },
    ],
    prepRounds: [
      { id: "s1", order: 1, name: "Technical interview", format: "CME Group has not published its rounds. Expect questions on reliability and your code.", topics: ["Monitoring and alerts", "Linux basics", "Debugging a slow service"], practice: ["A service is fine for most users but slow for some. Where do you start looking?", "What would you put on a dashboard for a trading platform?"], basis: "suggested", ...team },
    ],
  },
  "ge-vernova": {
    checkedAt: AT, checkedBy: BY,
    skillNeeds: [
      { skill: "Data structures and algorithms", level: "required", ...other(GEV, "DSA and Git basics") },
      { skill: "Git", level: "required", ...other(GEV, "DSA and Git basics") },
    ],
  },
  learningpanda: {
    checkedAt: AT, checkedBy: BY,
    skillNeeds: [
      { skill: "NLP and generative AI", level: "nice", ...official(LPANDA, "Build an AI agent that makes learning better") },
    ],
    formQuestions: [
      { id: "f1", label: "Team name and teammates' emails", type: "short", required: true, answerFrom: "custom", ...official(LPANDA, "add your team and invite teammates by email") },
    ],
  },
} satisfies Record<string, ListingDetails>);

/** The employer's own page, when the apply link is a re-posting site. */
export const OFFICIAL_URLS: Record<string, string> = {
  "qualcomm-hw": QC_INDIA,
  "cdot-intern": CDOT_PDF,
};

// ---- Live uploads in Riya's demo journey (read 16 Dec 2026) ----
// Quotes come from each employer's own posting where we could read it; reposting sites are marked "other".
// Where an employer publishes no rounds, the rounds are our team's suggestion and say so.
const KARYA = "https://job-boards.greenhouse.io/karya/jobs/5469564008";
const ENT_ML = "https://job-boards.greenhouse.io/enterpret/jobs/7723230003";
const ENT_BE = "https://joinsaarthi.com/jobs/enterpret/backend-onsite-software-engineering-intern-bengaluru/78bea17b-6d68-4bb0-a1f9-70855198f4af";
const LIVE_AT = "2026-12-16T09:30:00.000Z";
const liveOk = { status: "confirmed" as const, checkedBy: BY, checkedAt: LIVE_AT };
const fromPage = (url: string, quote: string) => ({ ...liveOk, crossCheck: "agrees" as const, source: { url, quote, kind: "official" as const, engine: "Read by our team" } });
const fromRepost = (url: string, quote: string) => ({ ...liveOk, source: { url, quote, kind: "other" as const, engine: "Read by our team" } });
const resume = (url: string) => ({ id: "f1", label: "Resume", type: "file" as const, required: true, answerFrom: "resume" as const, ...fromRepost(url, "Apply on the company careers page") });

Object.assign(LISTING_DETAILS, {
  // Same Visa Bengaluru software internship the earlier checked listing described.
  "visa-software-engineering-intern-4de0": {
    checkedAt: LIVE_AT, checkedBy: BY,
    formQuestions: [resume("https://visa.wd5.myworkdayjobs.com/Visa_Talent_Portal/job/IN---Bengaluru-India/Software-Engineering-Intern_REF087685W")],
    prepRounds: [
      { id: "p1", order: 1, name: "Online assessment", format: "Visa has not published rounds for this posting. Expect an online coding assessment first.", topics: ["Data structures and algorithms", "Hash maps", "SQL basics"], practice: ["Find the first transaction id that appears more than once in a stream of payments.", "Given card spends per day, return the longest run of days with spending above a limit."], basis: "suggested", ...liveOk },
      { id: "p2", order: 2, name: "Technical interviews", format: "Our suggestion: a coding problem talked through out loud, then questions on your projects and object-oriented design.", topics: ["Problem solving out loud", "Object-oriented design", "Your best project"], practice: ["Design the classes for a simple wallet that supports top-up, pay and refund.", "What would you change in your best project if it had a million users?"], basis: "suggested", ...liveOk },
    ],
  },
  "karya-research-engineering-intern-ai-eva-38f4": {
    checkedAt: LIVE_AT, checkedBy: BY,
    eligibilityRules: [
      { id: "e1", kind: "degree", value: "B.Tech,BE,B.Sc,M.Tech,MS,M.Sc", text: "Pursuing or recently completed a Bachelor's or Master's in Computer Science", ...fromPage(KARYA, "Currently pursuing or recently completed a Bachelor's or Master's in Computer Science") },
    ],
    skillNeeds: [
      { skill: "Python", level: "required", ...fromPage(KARYA, "Strong Python and comfort working with data (pandas or similar).") },
      { skill: "Pandas", level: "required", ...fromPage(KARYA, "Strong Python and comfort working with data (pandas or similar).") },
      { skill: "Machine learning", level: "required", ...fromPage(KARYA, "Working knowledge of LLMs and modern ML") },
      { skill: "Statistics", level: "required", ...fromPage(KARYA, "a solid foundation in probability and statistics") },
      { skill: "NLP and generative AI", level: "nice", ...fromPage(KARYA, "Exposure to speech or multilingual NLP, especially Indian languages.") },
    ],
    formQuestions: [resume(KARYA)],
  },
  "enterpret-machine-learning-intern-2707": {
    checkedAt: LIVE_AT, checkedBy: BY,
    skillNeeds: [
      { skill: "Python", level: "required", ...fromPage(ENT_ML, "Solid engineering skills in Python") },
      { skill: "Machine learning", level: "required", ...fromPage(ENT_ML, "Demonstrated AI/ML project depth") },
      { skill: "NLP and generative AI", level: "nice", ...fromPage(ENT_ML, "Build and prototype LLM-backed features alongside senior engineers") },
    ],
    formQuestions: [resume(ENT_ML)],
  },
  "enterpret-software-engineering-intern-backen-7c01": {
    checkedAt: LIVE_AT, checkedBy: BY,
    eligibilityRules: [
      { id: "e1", kind: "other", value: "prior-internship", text: "At least one earlier internship in engineering or backend/AI", ...fromRepost(ENT_BE, "At least one prior internship in a relevant engineering or backend/AI role.") },
    ],
    skillNeeds: [
      { skill: "Distributed systems", level: "nice", ...fromRepost(ENT_BE, "Genuine interest in distributed systems, serverless computing, and AI-powered product features.") },
    ],
    formQuestions: [resume(ENT_BE)],
    prepRounds: [
      { id: "p1", order: 1, name: "Coding round", format: "Enterpret has not published its rounds. Expect a coding problem and questions on your backend projects.", topics: ["Data structures and algorithms", "APIs and databases", "Your internship project"], practice: ["Design a rate limiter that allows 100 requests per minute per user.", "Walk through the hardest bug you fixed in your last internship."], basis: "suggested", ...liveOk },
      { id: "p2", order: 2, name: "Systems conversation", format: "Our suggestion for a backend + AI team: how you would build and scale a feature.", topics: ["Queues and background jobs", "Serverless trade-offs", "Calling an LLM from a backend"], practice: ["Thousands of feedback items arrive per minute. How would you tag each with an LLM without blocking the upload?", "When would you not use serverless?"], basis: "suggested", ...liveOk },
    ],
  },
  "amazon-software-engineering-intern-0a3c": {
    checkedAt: LIVE_AT, checkedBy: BY,
    formQuestions: [resume("https://www.amazon.jobs/en-us/jobs/job/10622151")],
    prepRounds: [
      { id: "p1", order: 1, name: "Online assessment", format: "Amazon has not published rounds for this posting. Expect an online coding assessment first.", topics: ["Arrays and strings", "Hash maps", "Trees and graphs"], practice: ["Return the k most frequent words in a list, ties broken alphabetically.", "Find the number of islands in a grid of 0s and 1s."], basis: "suggested", ...liveOk },
      { id: "p2", order: 2, name: "Technical interviews", format: "Our suggestion: problem solving out loud, plus questions on Amazon's Leadership Principles.", topics: ["Problem solving out loud", "Time and space complexity", "Leadership Principles stories"], practice: ["Tell me about a time you took ownership of a problem nobody asked you to fix.", "Merge k sorted lists. What is the time complexity?"], basis: "suggested", ...liveOk },
    ],
  },
  "apple-software-engineer-intern-core-os-8685": {
    checkedAt: LIVE_AT, checkedBy: BY,
    formQuestions: [resume("https://jobs.apple.com/en-in/details/200690888-3715/software-engineer-intern-core-os?team=SFTWR")],
    prepRounds: [
      { id: "p1", order: 1, name: "Technical interviews", format: "Apple has not published rounds for this posting. Expect questions on C, memory and operating systems.", topics: ["C and pointers", "Processes and threads", "Memory management"], practice: ["What happens, step by step, when a program calls malloc and later free?", "Two threads increment the same counter. What can go wrong and how do you fix it?"], basis: "suggested", ...liveOk },
    ],
  },
} satisfies Record<string, ListingDetails>);
