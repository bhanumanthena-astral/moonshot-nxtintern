/**
 * Demo validator queue: what the scrapers would return for six items, every detail "Not yet checked".
 * `pages` is the page text the scraper saved; quotes must appear in it for the cross-check to agree.
 * Three planted mistakes for demos:
 *  - q2 Razorpay: a CGPA rule with no quoted words
 *  - q11 Mercedes-Benz: MATLAB, which the page never mentions
 *  - q5 Sarvam AI: a coding round from a third-party page, marked official
 * Third-party pages use example.com addresses: they are made up for the demo.
 */
import type { ListingDetails } from "./details";

export interface QueuePage { url: string; title: string; text: string }
const unchecked = { status: "unchecked" as const };
const s = (url: string, quote: string, kind: "official" | "other" = "official") => ({ ...unchecked, source: { url, quote, kind, engine: "Perplexity search", foundAt: "2026-12-10T04:00:00.000Z" } });

const GRID = "https://unstop.com/hackathons/flipkart-grid-7";
const RZP = "https://internshala.com/internship/detail/frontend-razorpay";
const SARVAM = "https://linkedin.com/jobs/view/ml-intern-sarvam";
const SARVAM_NOTES = "https://interview-notes.example.com/sarvam-ml-intern";
const HUL = "https://unstop.com/competitions/hul-l-i-m-s";
const MB = "https://www.mercedes-benz.co.in/rd-internship";
const MLH = "https://mlh.io/seasons/2027/events";

export const QUEUE_DETAILS: Record<string, { details: ListingDetails; pages: QueuePage[] }> = {
  q1: {
    pages: [{ url: GRID, title: "Flipkart GRiD 7.0 on Unstop", text: "Eligibility: Engineering students (B.E./B.Tech/M.E./M.Tech) from any year or branch.\nTeam size: 1 to 3 members.\nRegistration form: team name, each member's college, graduation year and resume.\nRounds: Round 1 online quiz (60 minutes, aptitude and CS fundamentals). Round 2 online coding round (3 problems, 3 hours). Shortlisted teams build at the finale in Bengaluru." }],
    details: {
      eligibilityRules: [{ id: "r1", kind: "degree", value: "B.E,B.Tech,M.E,M.Tech", text: "Engineering students (B.E., B.Tech, M.E. or M.Tech), any year or branch", ...s(GRID, "Engineering students (B.E./B.Tech/M.E./M.Tech) from any year or branch.") }],
      skillNeeds: [{ skill: "Data structures and algorithms", level: "required", ...s(GRID, "Round 2 online coding round (3 problems, 3 hours)") }, { skill: "Aptitude", level: "nice", ...s(GRID, "aptitude and CS fundamentals") }],
      formQuestions: [
        { id: "f1", label: "Team name", type: "short", required: true, answerFrom: "custom", ...s(GRID, "team name, each member's college, graduation year and resume") },
        { id: "f2", label: "College", type: "short", required: true, answerFrom: "college", ...s(GRID, "team name, each member's college, graduation year and resume") },
        { id: "f3", label: "Graduation year", type: "short", required: true, answerFrom: "gradYear", ...s(GRID, "team name, each member's college, graduation year and resume") },
        { id: "f4", label: "Resume", type: "file", required: true, answerFrom: "resume", ...s(GRID, "team name, each member's college, graduation year and resume") },
      ],
      prepRounds: [
        { id: "o1", order: 1, name: "Online quiz", format: "60 minutes, aptitude and CS fundamentals.", topics: ["Aptitude", "Operating systems", "DBMS"], practice: ["Two pipes fill a tank in 6 and 9 hours. How long together?", "What is the difference between a process and a thread?"], basis: "official", ...s(GRID, "Round 1 online quiz (60 minutes, aptitude and CS fundamentals).") },
        { id: "o2", order: 2, name: "Online coding round", format: "3 problems in 3 hours.", topics: ["Arrays and strings", "Graphs", "Dynamic programming"], practice: ["Find the longest substring without repeating characters."], basis: "official", ...s(GRID, "Round 2 online coding round (3 problems, 3 hours).") },
        { id: "o3", order: 3, name: "Finale", format: "Shortlisted teams build at the finale in Bengaluru.", topics: ["Building under time pressure", "Presenting a demo"], practice: [], basis: "official", ...s(GRID, "Shortlisted teams build at the finale in Bengaluru.") },
      ],
    },
  },
  q2: {
    pages: [{ url: RZP, title: "Frontend Developer Intern at Razorpay on Internshala", text: "Frontend Developer Intern at Razorpay\nLocation: Bangalore (In office)\nStipend: 40K/month\nDuration: 6 months\nSkills: React, TypeScript\nOnly pre-final and final year students of CSE/IT.\nApplication asks: resume, GitHub profile link, and 'Why do you want to join Razorpay?' (150 words).\nSelection: take-home frontend task, then two interviews with the team." }],
    details: {
      eligibilityRules: [
        { id: "r1", kind: "year", value: "2", text: "Pre-final or final year", ...s(RZP, "Only pre-final and final year students of CSE/IT.") },
        { id: "r2", kind: "branch", value: "Computer Science,Information Technology", text: "CSE or IT", ...s(RZP, "Only pre-final and final year students of CSE/IT.") },
        { id: "r3", kind: "cgpa", value: "8", text: "CGPA 8.0 or above", ...unchecked, source: { url: RZP, quote: "", kind: "official", engine: "Perplexity search" } },
      ],
      skillNeeds: [{ skill: "React", level: "required", ...s(RZP, "Skills: React, TypeScript") }, { skill: "TypeScript", level: "required", ...s(RZP, "Skills: React, TypeScript") }],
      formQuestions: [
        { id: "f1", label: "Resume", type: "file", required: true, answerFrom: "resume", ...s(RZP, "Application asks: resume, GitHub profile link") },
        { id: "f2", label: "GitHub profile link", type: "link", required: true, answerFrom: "links", ...s(RZP, "Application asks: resume, GitHub profile link") },
        { id: "f3", label: "Why do you want to join Razorpay?", type: "long", limit: "150 words", required: true, answerFrom: "why", ...s(RZP, "'Why do you want to join Razorpay?' (150 words)") },
      ],
      prepRounds: [
        { id: "o1", order: 1, name: "Take-home frontend task", format: "A small frontend task done at home.", topics: ["React components and state", "TypeScript types", "Clean, tested code"], practice: [], basis: "official", ...s(RZP, "Selection: take-home frontend task, then two interviews with the team.") },
        { id: "o2", order: 2, name: "Two team interviews", format: "Two interviews with the team.", topics: ["Your take-home task", "JavaScript fundamentals", "Web performance"], practice: ["What re-renders a React component, and how do you stop unnecessary re-renders?"], basis: "official", ...s(RZP, "Selection: take-home frontend task, then two interviews with the team.") },
      ],
    },
  },
  q5: {
    pages: [
      { url: SARVAM, title: "ML Research Intern at Sarvam AI on LinkedIn", text: "Machine Learning Research Intern — Sarvam AI\nRemote (India)\nStipend: ₹60k\nDeadline: 5 days\nLooking for students with publications or strong ML projects.\nEligibility: 3rd or 4th year students in CS, EE or Mathematics.\nApply with your resume and links to papers or projects.\nProcess: research discussion call, then a technical interview." },
      { url: SARVAM_NOTES, title: "Interview notes (third-party blog, made up for the demo)", text: "My Sarvam ML intern interview: Round 1 was a 90-minute coding test on HackerRank, then two interviews." },
    ],
    details: {
      eligibilityRules: [
        { id: "r1", kind: "year", value: "2", text: "3rd or 4th year", ...s(SARVAM, "3rd or 4th year students in CS, EE or Mathematics.") },
        { id: "r2", kind: "branch", value: "Computer Science,Electrical,Mathematics", text: "CS, EE or Mathematics", ...s(SARVAM, "3rd or 4th year students in CS, EE or Mathematics.") },
      ],
      skillNeeds: [{ skill: "Machine learning", level: "required", ...s(SARVAM, "students with publications or strong ML projects") }],
      formQuestions: [
        { id: "f1", label: "Resume", type: "file", required: true, answerFrom: "resume", ...s(SARVAM, "Apply with your resume and links to papers or projects.") },
        { id: "f2", label: "Links to papers or projects", type: "long", required: true, answerFrom: "projects", ...s(SARVAM, "Apply with your resume and links to papers or projects.") },
      ],
      prepRounds: [
        { id: "x1", order: 1, name: "Coding test on HackerRank", format: "90-minute coding test.", topics: ["Data structures and algorithms"], practice: [], basis: "official", ...s(SARVAM_NOTES, "Round 1 was a 90-minute coding test on HackerRank", "other") },
        { id: "o1", order: 2, name: "Research discussion call", format: "A call about your research or projects.", topics: ["Your papers or ML projects", "Indian-language AI"], practice: ["Pick one result from your project and explain what would change if the data doubled."], basis: "official", ...s(SARVAM, "Process: research discussion call, then a technical interview.") },
        { id: "o2", order: 3, name: "Technical interview", format: "Technical interview.", topics: ["Transformers", "Training and evaluation"], practice: ["Why does attention scale badly with sequence length, and what helps?"], basis: "official", ...s(SARVAM, "Process: research discussion call, then a technical interview.") },
      ],
    },
  },
  q8: {
    pages: [{ url: HUL, title: "HUL L.I.M.E. Season 16 on Unstop", text: "HUL L.I.M.E Season 16 — Business case competition\nRegistrations close in 7 days\nPrize pool ₹6 lakh + PPIs\nEligibility: MBA and undergraduate business students; teams of 3.\nRegistration: team name, college, and each member's resume.\nRounds: Round 1 case deck submission; campus finals; national finals in Mumbai." }],
    details: {
      eligibilityRules: [{ id: "r1", kind: "degree", value: "MBA,BBA,BCom", text: "MBA or undergraduate business students", ...s(HUL, "MBA and undergraduate business students; teams of 3.") }],
      skillNeeds: [],
      formQuestions: [
        { id: "f1", label: "Team name", type: "short", required: true, answerFrom: "custom", ...s(HUL, "Registration: team name, college, and each member's resume.") },
        { id: "f2", label: "Resume", type: "file", required: true, answerFrom: "resume", ...s(HUL, "Registration: team name, college, and each member's resume.") },
      ],
      prepRounds: [
        { id: "o1", order: 1, name: "Case deck submission", format: "Submit a case deck.", topics: ["Market sizing", "Consumer insight", "Clear storyline"], practice: ["Estimate the yearly market for bathing soap in Andhra Pradesh, step by step."], basis: "official", ...s(HUL, "Round 1 case deck submission") },
        { id: "o2", order: 2, name: "Campus and national finals", format: "Campus finals, then national finals in Mumbai.", topics: ["Presenting to a panel", "Answering challenges"], practice: [], basis: "official", ...s(HUL, "campus finals; national finals in Mumbai.") },
      ],
    },
  },
  q11: {
    pages: [{ url: MB, title: "MBRDI internship programme", text: "MBRDI internship programme — Mechanical / EEE / ECE students. Bengaluru. Applications close in 12 days.\nOpen to B.E./B.Tech students in Mechanical, EEE or ECE, pre-final year.\nSkills: CAD tools, basic programming in C or Python.\nUpload resume and latest transcript.\nSelection: online test, then technical interview." }],
    details: {
      eligibilityRules: [
        { id: "r1", kind: "degree", value: "B.E,B.Tech", text: "B.E. or B.Tech", ...s(MB, "Open to B.E./B.Tech students in Mechanical, EEE or ECE, pre-final year.") },
        { id: "r2", kind: "branch", value: "Mechanical,Electrical,Electronics", text: "Mechanical, EEE or ECE", ...s(MB, "Open to B.E./B.Tech students in Mechanical, EEE or ECE, pre-final year.") },
        { id: "r3", kind: "year", value: "2", text: "Pre-final year", ...s(MB, "Open to B.E./B.Tech students in Mechanical, EEE or ECE, pre-final year.") },
      ],
      skillNeeds: [
        { skill: "C", level: "nice", ...s(MB, "basic programming in C or Python") },
        { skill: "Python", level: "nice", ...s(MB, "basic programming in C or Python") },
        { skill: "CAD tools", level: "required", ...s(MB, "Skills: CAD tools") },
        { skill: "MATLAB", level: "required", ...s(MB, "MATLAB and Simulink experience") },
      ],
      formQuestions: [
        { id: "f1", label: "Resume", type: "file", required: true, answerFrom: "resume", ...s(MB, "Upload resume and latest transcript.") },
        { id: "f2", label: "Latest transcript", type: "file", required: true, answerFrom: "transcript", ...s(MB, "Upload resume and latest transcript.") },
      ],
      prepRounds: [
        { id: "o1", order: 1, name: "Online test", format: "Online test.", topics: ["Engineering fundamentals", "Aptitude"], practice: [], basis: "official", ...s(MB, "Selection: online test, then technical interview.") },
        { id: "o2", order: 2, name: "Technical interview", format: "Technical interview.", topics: ["Your projects", "Core subjects of your branch"], practice: [], basis: "official", ...s(MB, "Selection: online test, then technical interview.") },
      ],
    },
  },
  q12: {
    pages: [{ url: MLH, title: "MLH Global Hack Week: AI", text: "Global Hack Week: AI — a week of beginner-friendly workshops and challenges. Register in next 10 days.\nOpen to everyone, beginners welcome.\nRegister on mlh.io and join the Discord." }],
    details: {
      eligibilityRules: [],
      skillNeeds: [],
      formQuestions: [{ id: "f1", label: "Register on mlh.io", type: "short", required: true, answerFrom: "email", ...s(MLH, "Register on mlh.io and join the Discord.") }],
      prepRounds: [{ id: "o1", order: 1, name: "Week of workshops and challenges", format: "Beginner-friendly workshops and daily challenges for a week.", topics: ["Prompting basics", "Building a small AI app"], practice: [], basis: "official", ...s(MLH, "a week of beginner-friendly workshops and challenges.") }],
    },
  },
};
