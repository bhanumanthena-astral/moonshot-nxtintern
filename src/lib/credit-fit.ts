/** Which listings are long enough for the student's internship credit (Explore filter and card badge). */
import { creditStatus, ruleForDept, type CreditRule } from "@/lib/credits";
import { creditRulesStore } from "@/lib/demo-stores";
import { useStore } from "@/lib/store";

/** The credit rule a student is still working towards (this year or later), or undefined once it's approved or past. */
export function useCreditTarget(): CreditRule | undefined {
  const { student, credits } = useStore();
  const rules = creditRulesStore.use();
  if (!student) return undefined;
  const r = ruleForDept(rules, student.branch);
  if (!r || student.year > r.year) return undefined;
  if (credits && student.year === r.year && creditStatus(credits, r) === "approved") return undefined;
  return r;
}
