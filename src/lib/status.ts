import type { AppStatus } from "@/lib/store";

/** One source for stage labels/tones shown on detail pages. */
export const STATUS_OPTIONS: { v: AppStatus | "none"; l: string }[] = [
  { v: "none", l: "Not applied" },
  { v: "applied", l: "Applied" },
  { v: "shortlisted", l: "Shortlisted" },
  { v: "interview", l: "Interview" },
  { v: "offer", l: "Offer" },
  { v: "rejected", l: "Not selected" },
];

export const statusLabel = (s?: AppStatus) => STATUS_OPTIONS.find((o) => o.v === (s && s !== "not-yet" ? s : "none"))!.l;

export type StatusTone = "teal" | "gold" | "muted" | "navy";
export const statusTone = (s?: AppStatus): StatusTone =>
  s === "offer" ? "gold" : s === "rejected" ? "muted" : s === "shortlisted" || s === "interview" ? "teal" : "navy";

/** 0-3 position on Applied → Shortlist → Interview → Offer; -1 if not applied/rejected. */
export const statusStep = (s?: AppStatus) => ["applied", "shortlisted", "interview", "offer"].indexOf(s ?? "");
