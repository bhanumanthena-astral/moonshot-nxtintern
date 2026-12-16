// Hand-made sample listings (with checked details) and the journey Riya had on them before the live uploads.
// Unit tests use these because their deadlines are offsets from today, so the checks hold on any day.
import { DEMO_LISTINGS, type Opportunity } from "@/lib/data";
import type { AppStatus } from "@/lib/store";

export const SAMPLE: Opportunity[] = DEMO_LISTINGS;
export const sample = (id: string) => DEMO_LISTINGS.find((o) => o.id === id);
export const SAMPLE_TRACK: [string, AppStatus | "saved"][] = [
  ["cdot-intern", "saved"], ["codevita", "saved"], ["paypal-swe", "saved"], ["learningpanda", "saved"],
  ["hack4hack-ml", "applied"], ["lseg-aiml", "applied"], ["ea-swe", "applied"], ["capone-ba", "applied"],
  ["visa-swe", "shortlisted"], ["cme-sre", "shortlisted"], ["fampay-backend", "interview"], ["amazon-students", "interview"],
  ["razorpay-ai", "offer"], ["mondelez-tech", "rejected"],
];
