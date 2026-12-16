/**
 * WhatsApp reminders (demo preview): 24 hours before a saved listing closes, a Sunday summary, and a
 * Friday nudge to log the week's internship hours. Built from the student's own data. Pure.
 */
import { deadlineLabel, isClosed, type Opportunity } from "./data";
import type { AppStatus } from "./store";

export interface ReminderPrefs { deadline: boolean; weekly: boolean; log: boolean }
export const DEFAULT_REMINDERS: ReminderPrefs = { deadline: true, weekly: true, log: true };
/** Where the student is with their internship hours, for the Friday nudge. */
export interface LogNudge { org: string; hours: number; target: number; daysLeft: number }
export interface WaMessage { kind: keyof ReminderPrefs; when: string; text: string[]; link?: string | undefined }

const DAY = 86400000;
const IST = { timeZone: "Asia/Kolkata" } as const;
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { ...IST, hour: "numeric", minute: "2-digit" }).toUpperCase();
const dayName = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { ...IST, weekday: "long", day: "numeric", month: "short" });

export function reminderPreview(input: {
  opps: Opportunity[]; saved: string[]; appStatus: Record<string, AppStatus>; prefs: ReminderPrefs; remindOff?: string[];
  kitReady?: (o: Opportunity) => { ready: number; total: number } | undefined; log?: LogNudge | undefined; now?: number;
}): WaMessage[] {
  const { opps, saved, appStatus, prefs, remindOff = [], kitReady, log, now = Date.now() } = input;
  const out: WaMessage[] = [];
  if (prefs.deadline) {
    // The next saved listing whose reminder is still to come (it closes more than a day from now).
    const next = opps
      .filter((o) => saved.includes(o.id) && !remindOff.includes(o.id) && (!appStatus[o.id] || appStatus[o.id] === "not-yet") && o.deadline && +new Date(o.deadline) - now > DAY)
      .sort((a, b) => +new Date(a.deadline!) - +new Date(b.deadline!))[0];
    if (next) {
      const k = kitReady?.(next);
      const sendAt = new Date(+new Date(next.deadline!) - DAY).toISOString();
      out.push({ kind: "deadline", when: `${dayName(sendAt)}, 24 hours before it closes`, link: `nxtintern.com/o/${next.id}`,
        text: [`⏰ ${next.title} at ${next.company} closes tomorrow at ${clock(next.deadline!)}.`, k ? `${k.ready} of ${k.total} answers are ready in your Application kit.` : "You saved this and haven't applied yet."] });
    }
  }
  if (prefs.weekly) {
    const week = opps.filter((o) => o.deadline && !isClosed(o, now) && +new Date(o.deadline) - now <= 7 * DAY && (!appStatus[o.id] || appStatus[o.id] === "not-yet"));
    const top = week.sort((a, b) => +new Date(a.deadline!) - +new Date(b.deadline!)).slice(0, 2);
    out.push({ kind: "weekly", when: "Sunday, 9:00 AM", link: "nxtintern.com/home",
      text: [`📌 ${week.length} open to you close this week.`, ...top.map((o) => `• ${o.title}, ${o.company} (${deadlineLabel(o, now).text.replace(/^Closes /, "")})`)] });
  }
  if (prefs.log && log && log.hours < log.target) {
    out.push({ kind: "log", when: "Friday, 6:00 PM", link: "nxtintern.com/internship",
      text: [`📝 Log this week's internship hours for ${log.org}.`, `You're at ${log.hours} of ${log.target} hours, ${log.daysLeft} days before the deadline. It takes a few seconds.`] });
  }
  return out;
}
