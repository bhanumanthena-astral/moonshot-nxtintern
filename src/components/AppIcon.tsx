import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Custom line icons drawn for NextIntern (24px grid, 1.75 stroke, currentColor). */
const P: Record<string, ReactNode> = {
  saved: <><path d="M7 3.5h10a1 1 0 0 1 1 1V20l-6-3.6L6 20V4.5a1 1 0 0 1 1-1Z" /><path d="M9.5 8h5" /></>,
  applied: <><path d="M8 11V4.5h8V11" /><path d="M10.5 7.5h3" /><path d="M3.5 10.5h4.5l1.5 2.5h5l1.5-2.5h4.5V19a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1Z" /></>,
  shortlist: <><path d="m4 6.5 1.6 1.6L8.8 5" /><path d="M11.5 6.5H20" /><path d="M5 12h1.5M5 17.5h1.5" /><path d="M11.5 12H20M11.5 17.5H17" /></>,
  interview: <><path d="M3.5 5.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H8l-3 2.5v-2.5h-.5a1 1 0 0 1-1-1Z" /><path d="M17.5 9h2a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-.5v2.5l-3-2.5h-4.5a1 1 0 0 1-1-1v-1" /></>,
  offer: <><circle cx="12" cy="9" r="5.5" /><path d="m10 11 1.3 1.2L14.2 7" /><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7" /></>,
  closing: <><path d="M6.5 3.5h11M6.5 20.5h11" /><path d="M7.5 3.5c0 4.5 4.5 5.5 4.5 8.5s-4.5 4-4.5 8.5M16.5 3.5c0 4.5-4.5 5.5-4.5 8.5s4.5 4 4.5 8.5" /><path d="M10 18h4" /></>,
  planner: <><path d="M5.5 3.5h10a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-10Z" /><path d="M8.5 3.5v17M11 8h3M11 11.5h2.5" /><path d="m20.5 7-3 9-1 1.5.2-1.8 3-9Z" /></>,
  news: <><path d="M3.5 7a1 1 0 0 1 1-1h11M3.5 7v10a1 1 0 0 0 1 1h8" /><path d="m3.8 7 6.7 5 4-3" /><circle cx="17.5" cy="15.5" r="4" /><path d="M17.5 13.5v2l1.3 1" /></>,
  scheduled: <><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 9.5h17M8 3v4M16 3v4" /><path d="M8 14.5h.01M12 14.5h.01M16 14.5h.01" strokeWidth={2.6} /></>,
  plane: <><path d="M6 4v4a4 4 0 0 0 4 4h8" /><path d="m15 9 3 3-3 3" /><path d="M6 20v-4a4 4 0 0 1 4-4" /></>,
  compass: <><circle cx="12" cy="12" r="8.5" /><path d="m15.5 8.5-2 5-5 2 2-5Z" /></>,
  forward: <><path d="M3.5 20.5h5v-4h5v-4h5v-4" /><path d="M18.5 8.5V3.5l3 1.5-3 1.5" /></>,
};

export const ICONS = P as Record<"applied" | "closing" | "compass" | "forward" | "interview" | "news" | "offer" | "plane" | "planner" | "saved" | "scheduled" | "shortlist", ReactNode>;
export type IconName = keyof typeof ICONS;

export function AppIcon({ name, size = 24, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cn("shrink-0", className)}>
      {ICONS[name]}
    </svg>
  );
}
