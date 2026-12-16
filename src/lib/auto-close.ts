import { isClosed, type Opportunity } from "./data";
import type { AutoCloseRule } from "./seed";

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Which open opportunities a rule would close right now. Link/page checks are simulated until the backend runs them. */
export function wouldClose(rule: AutoCloseRule, list: Opportunity[], closed: Record<string, string>, now = Date.now()): Opportunity[] {
  const open = list.filter((o) => !closed[o.id]);
  const p = rule.param ?? 0;
  switch (rule.kind) {
    case "deadline": return open.filter((o) => o.deadline && +new Date(o.deadline) + p * 3600000 < now);
    case "stale": return open.filter((o) => !o.deadline && now - +new Date(o.postedAt) > p * 864e5);
    case "dead-link": return open.filter((o) => !isClosed(o, now) && hash(o.id) % 29 === 0);
    case "closed-text": return open.filter((o) => !isClosed(o, now) && hash(o.id) % 31 === 1);
    default: return [];
  }
}
