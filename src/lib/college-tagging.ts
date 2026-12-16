import type { College, Coupon, RosterEntry } from "./seed";

/** Direct (B2C) sign-ups with no college match join NextIntern University, which sees every opportunity. */
export const INDEPENDENT = "NextIntern University";
export const NEXTINTERN_ID = "nextintern";
export type CouponCheck = { ok: true; coupon: Coupon; college: College } | { ok: false; reason: string };

/** Validate a code (case-insensitive) against limit, expiry, paused and inactive college. */
export function checkCoupon(code: string, coupons: Coupon[], colleges: College[], now = Date.now()): CouponCheck {
  const c = coupons.find((x) => x.code.toUpperCase() === code.trim().toUpperCase());
  if (!c) return { ok: false, reason: "We don't recognise that code." };
  const college = colleges.find((x) => x.id === c.collegeId);
  if (!college || !college.active) return { ok: false, reason: "This college isn't live on NextIntern yet." };
  if (c.paused) return { ok: false, reason: "This code is paused. Ask your placement cell." };
  if (c.expiresAt && +new Date(c.expiresAt) < now) return { ok: false, reason: "This code has expired." };
  if (c.maxUses != null && c.redemptions.length >= c.maxUses) return { ok: false, reason: "This code has been used up." };
  return { ok: true, coupon: c, college };
}

export type TagSource = "roster" | "code" | "domain" | "none";
/** Order: listed email, then valid code, then email-domain match, else NextIntern University (B2C). */
export function resolveCollege(email: string, code: string | undefined, d: { roster: RosterEntry[]; coupons: Coupon[]; colleges: College[] }, now = Date.now()): { college: string; collegeId?: string; via: TagSource } {
  const e = email.trim().toLowerCase();
  const live = d.colleges.filter((c) => c.active);
  const r = d.roster.find((x) => x.email.toLowerCase() === e);
  const rc = r && live.find((c) => c.id === r.collegeId);
  if (rc) return { college: rc.name, collegeId: rc.id, via: "roster" };
  if (code?.trim()) { const k = checkCoupon(code, d.coupons, d.colleges, now); if (k.ok) return { college: k.college.name, collegeId: k.college.id, via: "code" }; }
  const dom = e.split("@")[1] ?? "";
  const dc = live.find((c) => dom === c.domain || dom.endsWith("." + c.domain));
  if (dc) return { college: dc.name, collegeId: dc.id, via: "domain" };
  return { college: INDEPENDENT, collegeId: NEXTINTERN_ID, via: "none" };
}

export const parseEmails = (text: string) => {
  const parts = text.split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
  const valid = new Set<string>(); const invalid: string[] = [];
  for (const p of parts) (/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(p) ? valid.add(p) : invalid.push(p));
  return { valid: [...valid], invalid, duplicatesInInput: parts.length - invalid.length - valid.size };
};

export const makeCode = (prefix: string) => `${prefix.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
