/**
 * Printable pages for internship credits: the student's summary for the college, and the NOC the
 * college issues. Built as plain HTML so the browser can print them or save them as PDF.
 */
import { DOC_LABEL, creditHours, fmtDay, forCredit, internHours, mentorCovers, type CreditFile, type CreditInternship, type CreditRule } from "./credits";

const refOf = (seed: string) => { let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0; return String(1000 + (h % 9000)); };

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const STYLE = `body{font:14px/1.5 system-ui,sans-serif;margin:40px;color:#111;max-width:820px}h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:20px 0 6px}p{margin:2px 0}
table{border-collapse:collapse;width:100%;margin-top:8px}td,th{border:1px solid #ccc;padding:6px 8px;text-align:left;vertical-align:top}th{background:#f3f3f3}.n{text-align:right;white-space:nowrap}
.foot{margin-top:24px;color:#555;font-size:12px}.sign{margin-top:48px;display:flex;gap:80px}.sign div{border-top:1px solid #333;padding-top:4px;min-width:200px}.ok{color:#0a6b55}.no{color:#b3261e}
.demo{position:fixed;top:12px;right:12px;font-size:11px;color:#888;border:1px solid #ccc;padding:2px 8px;border-radius:99px}`;
const page = (title: string, body: string) => `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${STYLE}</style></head><body><span class="demo">Sample from the Nxtintern demo</span>${body}<script>window.onload=()=>window.print()</script></body></html>`;

export interface Who { name: string; rollNo: string; programme: string; year: number; college: string }

/** One summary for the college: every credit internship, its weekly log, documents and mentor confirmation. */
export function summaryHtml(who: Who, f: CreditFile, rule: CreditRule) {
  const parts = forCredit(f).map((i) => {
    const rows = [...i.entries].sort((a, b) => a.date.localeCompare(b.date)).map((e) => `<tr><td>${esc(fmtDay(e.date))}</td><td class="n">${e.hours}</td><td>${esc(e.note)}</td></tr>`).join("");
    const docs = rule.docs.map((d) => `${DOC_LABEL[d]}: ${i.docs[d] ? esc(i.docs[d]!.name) : '<span class="no">missing</span>'}`).join(" · ");
    return `<h2>${esc(i.role)}, ${esc(i.org)}</h2>
<p>${esc(fmtDay(i.start))} to ${esc(fmtDay(i.end))} · ${esc(i.mode)} · Mentor: ${esc(i.mentor)} (${esc(i.mentorEmail)})</p>
<p>${internHours(i)} hours · ${mentorCovers(i) ? `<span class="ok">Confirmed by the mentor on ${esc(fmtDay(i.mentorOk!.at))}</span>` : '<span class="no">Not yet confirmed by the mentor</span>'}</p>
<p>${docs}</p>${i.learned ? `<p><b>What I learned:</b> ${esc(i.learned)}</p>` : ""}
<table><thead><tr><th>Week ending</th><th class="n">Hours</th><th>What I did</th></tr></thead><tbody>${rows || '<tr><td colspan="3">No hours logged</td></tr>'}</tbody></table>`;
  }).join("");
  const decision = f.review?.decision === "approved" ? `<p class="ok"><b>Approved:</b> ${f.review.credits ?? rule.credits} credits on ${esc(fmtDay(f.review.at))} by ${esc(f.review.by)}</p>` : "";
  return page(`Internship credits – ${who.name}`, `<h1>Internship credits</h1>
<p><b>${esc(who.name)}</b>${who.rollNo ? ` · Roll no. ${esc(who.rollNo)}` : ""} · ${esc(who.programme)}, Year ${who.year} · ${esc(who.college)}</p>
<p>Requirement: ${rule.hours} hours after Semester ${rule.afterSemester} for ${rule.credits} credits · Total logged: <b>${creditHours(f, rule)} hours</b>${f.submittedAt ? ` · Submitted ${esc(fmtDay(f.submittedAt))}` : ""}</p>${decision}
${parts}
<div class="sign"><div>Student</div><div>Mentor</div><div>Placement cell</div></div>
<p class="foot">Logged by the student on Nxtintern and checked by the college's placement cell.</p>`);
}

/** The No Objection Certificate the placement cell issues for an outside internship. */
export function nocHtml(who: Who, i: CreditInternship) {
  const n = i.noc!;
  return page(`NOC – ${who.name}`, `<p style="text-align:right">Ref: ${esc(n.ref ?? "")}<br>${esc(fmtDay(n.at))}</p>
<h1>No Objection Certificate</h1><p>${esc(who.college)}, Training and Placement Cell</p><br>
<p>This is to certify that <b>${esc(who.name)}</b>${who.rollNo ? ` (Roll no. ${esc(who.rollNo)})` : ""}, a Year ${who.year} ${esc(who.programme)} student of ${esc(who.college)}, is permitted to take up the position of <b>${esc(i.role)}</b> at <b>${esc(i.org)}</b> from ${esc(fmtDay(i.start))} to ${esc(fmtDay(i.end))}.</p><br>
<p>The college has no objection to this internship, provided the student keeps up with academic requirements during this period.</p>
<div class="sign"><div>Training and Placement Officer<br>${esc(who.college)}</div></div>`);
}

/** The college's letter confirming the credits, for the student to keep. */
export function creditLetterHtml(who: Who, f: CreditFile, rule: CreditRule) {
  const r = f.review!;
  const rows = forCredit(f).map((i) => `<tr><td>${esc(i.role)}, ${esc(i.org)}</td><td>${esc(fmtDay(i.start))} to ${esc(fmtDay(i.end))}</td><td class="n">${internHours(i)}</td></tr>`).join("");
  return page(`Credit letter – ${who.name}`, `<p style="text-align:right">Ref: CR/${r.at.slice(0, 4)}/${refOf(who.name + r.at)}<br>${esc(fmtDay(r.at))}</p>
<h1>Internship credits approved</h1><p>${esc(who.college)}, Training and Placement Cell</p><br>
<p>This is to confirm that <b>${esc(who.name)}</b>${who.rollNo ? ` (Roll no. ${esc(who.rollNo)})` : ""}, a Year ${who.year} ${esc(who.programme)} student, has completed <b>${creditHours(f, rule)} hours</b> of internship, against the ${rule.hours} hours the college requires after Semester ${rule.afterSemester}.</p>
<p>The placement cell has checked the weekly log, the documents and the mentor's confirmation, and approves <b>${r.credits ?? rule.credits} credits</b>.</p>
<table><thead><tr><th>Internship</th><th>Dates</th><th class="n">Hours</th></tr></thead><tbody>${rows}</tbody></table>
<div class="sign"><div>Training and Placement Officer<br>${esc(who.college)}</div></div>`);
}

/** An internship report to fill in, already holding the student's details and weekly log. Opens in Word. */
export function reportDocHtml(who: Who, i: CreditInternship) {
  const prompt = (t: string) => `<p style="color:#777;font-style:italic">${esc(t)}</p>`;
  const log = [...i.entries].sort((a, b) => a.date.localeCompare(b.date));
  const rows = log.map((e, k) => `<tr><td>Week ${k + 1}</td><td>${esc(fmtDay(e.date))}</td><td>${e.hours}</td><td>${esc(e.note)}</td></tr>`).join("");
  return `<html xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Internship report</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt}h1{font-size:20pt}h2{font-size:14pt;margin-top:18pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4pt 6pt;vertical-align:top}th{background:#eee}</style></head><body>
<h1>Internship report</h1>
<p><b>${esc(i.role)}, ${esc(i.org)}</b><br>${esc(fmtDay(i.start))} to ${esc(fmtDay(i.end))} · ${internHours(i)} hours</p>
<p>${esc(who.name)}${who.rollNo ? ` · Roll no. ${esc(who.rollNo)}` : ""}<br>${esc(who.programme)}, Year ${who.year} · ${esc(who.college)}<br>Mentor: ${esc(i.mentor)} (${esc(i.mentorEmail)})</p>
<h2>1. About the organisation</h2>${prompt("What the organisation or lab does, and the team you worked in.")}
<h2>2. What I worked on</h2>${prompt("The problem you worked on and what you built or found. Your weekly log is below to start from.")}
<ul>${log.map((e) => `<li>${esc(e.note)}</li>`).join("")}</ul>
<h2>3. Weekly log</h2><table><tr><th>Week</th><th>Week ending</th><th>Hours</th><th>What I did</th></tr>${rows}</table>
<h2>4. What I learned</h2>${i.learned ? `<p>${esc(i.learned)}</p>` : prompt("Skills, tools and lessons you'll take with you.")}
<h2>5. Challenges and how I handled them</h2>${prompt("One or two problems you ran into and what you did about them.")}
<h2>6. Mentor's remarks</h2>${prompt("For your mentor to fill in.")}
<br><br><table style="border:none"><tr><td style="border:none;border-top:1px solid #333;width:45%">Student</td><td style="border:none;width:10%"></td><td style="border:none;border-top:1px solid #333;width:45%">Mentor</td></tr></table>
</body></html>`;
}

/** Saves text as a file through the browser's download. */
export function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/** Opens a printable page in a new tab; the page prints itself. Returns false if pop-ups are blocked. */
export function openPrintable(html: string) {
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  const w = window.open(url, "_blank");
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return !!w;
}
