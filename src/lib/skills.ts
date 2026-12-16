/**
 * One shared skill list. Scrapers, validators, My Story and the eligibility check all map
 * skill names to these, so "ReactJS", "React.js" and "React" count as one skill.
 * Each skill can carry one free resource; Super Admin edits the list (resourcesStore).
 */
export interface FreeResource { title: string; url: string; provider: string; note?: string | undefined }
export interface SkillEntry {
  skill: string;
  synonyms: string[];
  resource?: FreeResource | undefined;
  /** Set when someone on the team opened the link and checked it. */
  checkedBy?: string | undefined;
  checkedAt?: string | undefined;
}

export const SKILLS_SEED: SkillEntry[] = [
  { skill: "Python", synonyms: ["py", "python3"], resource: { title: "The Python Tutorial", url: "https://docs.python.org/3/tutorial/", provider: "Python docs" } },
  { skill: "Java", synonyms: ["core java", "java se"], resource: { title: "Learn Java", url: "https://dev.java/learn/", provider: "dev.java" } },
  { skill: "C", synonyms: ["c language", "c programming"], resource: { title: "CS50x lectures on C", url: "https://cs50.harvard.edu/x/", provider: "Harvard CS50" } },
  { skill: "C++", synonyms: ["cpp", "c/c++", "c / c++"], resource: { title: "LearnCpp", url: "https://www.learncpp.com/", provider: "LearnCpp.com" } },
  { skill: "JavaScript", synonyms: ["js", "es6", "ecmascript"], resource: { title: "JavaScript Guide", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide", provider: "MDN" } },
  { skill: "TypeScript", synonyms: ["ts"], resource: { title: "The TypeScript Handbook", url: "https://www.typescriptlang.org/docs/handbook/intro.html", provider: "TypeScript docs" } },
  { skill: "HTML and CSS", synonyms: ["html", "css", "html5", "css3", "html/css"], resource: { title: "Learn web development", url: "https://developer.mozilla.org/en-US/docs/Learn", provider: "MDN" } },
  { skill: "React", synonyms: ["reactjs", "react.js", "react js"], resource: { title: "Learn React", url: "https://react.dev/learn", provider: "react.dev" } },
  { skill: "Node.js", synonyms: ["node", "nodejs", "node js", "express"] },
  { skill: "SQL", synonyms: ["mysql", "postgresql", "postgres", "sql server", "sqlite"], resource: { title: "SQLBolt interactive lessons", url: "https://sqlbolt.com/", provider: "SQLBolt" } },
  { skill: "Git", synonyms: ["github", "version control"], resource: { title: "Pro Git book", url: "https://git-scm.com/book/en/v2", provider: "git-scm.com" } },
  { skill: "Docker", synonyms: ["containers"], resource: { title: "Get started with Docker", url: "https://docs.docker.com/get-started/", provider: "Docker docs" } },
  { skill: "Kubernetes", synonyms: ["k8s"], resource: { title: "Kubernetes basics tutorial", url: "https://kubernetes.io/docs/tutorials/kubernetes-basics/", provider: "kubernetes.io" } },
  { skill: "Linux", synonyms: ["unix", "linux command line"], resource: { title: "The Linux Command Line (free book)", url: "https://linuxcommand.org/tlcl.php", provider: "LinuxCommand.org" } },
  { skill: "Scripting", synonyms: ["shell scripting", "bash", "perl", "tcl"] },
  { skill: "Data structures and algorithms", synonyms: ["dsa", "data structures", "algorithms", "competitive programming"], resource: { title: "USACO Guide", url: "https://usaco.guide/", provider: "USACO Guide" } },
  { skill: "Object-oriented design", synonyms: ["oop", "oops", "object oriented programming", "object-oriented programming"], resource: { title: "Learn Java (classes and objects)", url: "https://dev.java/learn/", provider: "dev.java" } },
  { skill: "Machine learning", synonyms: ["ml", "machine learning fundamentals"], resource: { title: "Machine Learning Crash Course", url: "https://developers.google.com/machine-learning/crash-course", provider: "Google" } },
  { skill: "PyTorch", synonyms: ["torch"], resource: { title: "Learn the Basics", url: "https://pytorch.org/tutorials/beginner/basics/intro.html", provider: "PyTorch tutorials" } },
  { skill: "Statistics", synonyms: ["probability", "statistics and probability"], resource: { title: "Statistics and probability", url: "https://www.khanacademy.org/math/statistics-probability", provider: "Khan Academy" } },
  { skill: "Pandas", synonyms: ["data analysis", "dataframes"], resource: { title: "Getting started with pandas", url: "https://pandas.pydata.org/docs/getting_started/index.html", provider: "pandas docs" } },
  { skill: "NLP and generative AI", synonyms: ["nlp", "natural language processing", "generative ai", "genai", "llms", "large language models", "information retrieval"], resource: { title: "Hugging Face courses", url: "https://huggingface.co/learn", provider: "Hugging Face" } },
  { skill: "Verilog", synonyms: ["systemverilog", "verilog hdl"], resource: { title: "HDLBits Verilog practice", url: "https://hdlbits.01xz.net/", provider: "HDLBits" } },
  { skill: "VHDL", synonyms: [], resource: { title: "VHDL and FPGA tutorials", url: "https://nandland.com/", provider: "Nandland" } },
  { skill: "Digital electronics", synonyms: ["digital logic", "digital design", "digital circuits"], resource: { title: "Lessons in Electric Circuits: Digital", url: "https://www.allaboutcircuits.com/textbook/digital/", provider: "All About Circuits" } },
  { skill: "Embedded C", synonyms: ["embedded systems", "microcontrollers", "arduino"], resource: { title: "Arduino documentation", url: "https://docs.arduino.cc/", provider: "Arduino" } },
  { skill: "MATLAB", synonyms: ["simulink"], resource: { title: "MATLAB Onramp", url: "https://matlabacademy.mathworks.com/details/matlab-onramp/gettingstarted", provider: "MathWorks" } },
  { skill: "Aptitude", synonyms: ["quantitative aptitude", "logical reasoning", "aptitude test"], resource: { title: "Aptitude questions and answers", url: "https://www.indiabix.com/aptitude/questions-and-answers/", provider: "IndiaBix" } },
  { skill: "Networking", synonyms: ["computer networks", "tcp/ip", "networks"] },
  { skill: "Accessibility", synonyms: ["a11y", "web accessibility"], resource: { title: "Learn Accessibility", url: "https://web.dev/learn/accessibility", provider: "web.dev" } },
  { skill: "Go", synonyms: ["golang"], resource: { title: "A Tour of Go", url: "https://go.dev/tour/", provider: "The Go team" } },
  { skill: "Excel", synonyms: ["ms excel", "microsoft excel", "spreadsheets"], resource: { title: "Excel tutorials", url: "https://edu.gcfglobal.org/en/excel/", provider: "GCFGlobal" } },
  { skill: "Cloud", synonyms: ["aws", "azure", "gcp", "google cloud", "cloud computing"], resource: { title: "AWS Skill Builder", url: "https://skillbuilder.aws/", provider: "Amazon Web Services" } },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#/.]+/g, " ").trim();

/** The shared name for a skill, or undefined when it is not on the list. */
export function canonicalSkill(name: string, list: SkillEntry[] = SKILLS_SEED): string | undefined {
  const n = norm(name);
  if (!n) return undefined;
  const hit = list.find((e) => norm(e.skill) === n || e.synonyms.some((s) => norm(s) === n));
  return hit?.skill;
}

/** Closest shared skill for a "Did you mean" hint: same start or contained word. */
export function suggestSkill(name: string, list: SkillEntry[] = SKILLS_SEED): string | undefined {
  const n = norm(name);
  if (n.length < 2 || canonicalSkill(name, list)) return undefined;
  const words = (e: SkillEntry) => [e.skill, ...e.synonyms].map(norm);
  return list.find((e) => words(e).some((w) => w.startsWith(n) || (n.length >= 4 && w.includes(n)) || (w.length >= 4 && n.includes(w))))?.skill;
}

export const resourceFor = (skill: string, list: SkillEntry[] = SKILLS_SEED) => list.find((e) => e.skill === (canonicalSkill(skill, list) ?? skill))?.resource;
