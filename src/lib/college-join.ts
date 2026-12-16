import { collegesStore, couponsStore, rosterStore, audit } from "./demo-stores";
import { INDEPENDENT, checkCoupon, resolveCollege } from "./college-tagging";

const data = () => ({ roster: rosterStore.get(), coupons: couponsStore.get(), colleges: collegesStore.get() });
export const previewCollege = (email: string, code?: string) => resolveCollege(email, code, data());
export const previewCode = (code: string) => checkCoupon(code, couponsStore.get(), collegesStore.get());

/** Resolve and record: marks a listed email as joined and logs a code redemption. Returns the college name. */
export function joinCollege(email: string, code?: string): string {
  const r = previewCollege(email, code); const e = email.trim().toLowerCase(); const at = new Date().toISOString();
  if (r.via === "roster") rosterStore.set((l) => l.map((x) => (x.email.toLowerCase() === e && !x.joinedAt ? { ...x, joinedAt: at } : x)));
  if (r.via === "code" && code) {
    const k = previewCode(code);
    if (k.ok) { couponsStore.set((l) => l.map((x) => (x.id === k.coupon.id && !x.redemptions.some((y) => y.email === e) ? { ...x, redemptions: [...x.redemptions, { email: e, at }] } : x))); audit(e, "Student", "Redeemed college code", `${k.coupon.code} — ${r.college}`); }
  }
  return r.college;
}

/** Batch from the college's student email list, if the email is listed with one. */
export const rosterBatch = (email: string): string | undefined => rosterStore.get().find((x) => x.email.toLowerCase() === email.trim().toLowerCase())?.batch;

export function useCollegeNames(current?: string) {
  const names = collegesStore.use().filter((c) => c.active && c.name !== INDEPENDENT).map((c) => c.name);
  return [INDEPENDENT, ...names, ...(current && current !== INDEPENDENT && !names.includes(current) ? [current] : [])];
}
