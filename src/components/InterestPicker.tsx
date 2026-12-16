import { Chip } from "@/components/TypeChips";
import { INTERESTS, OPPORTUNITIES, EMPTY_FILTERS, isClosed, matches } from "@/lib/data";

export const matchCount = (year: number, branch: string, interests: string[]) =>
  OPPORTUNITIES.filter((o) => !isClosed(o) && matches(o, { ...EMPTY_FILTERS, year, branch }) && (!interests.length || (o.interests ?? []).some((i) => interests.includes(i)))).length;

export function InterestPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {INTERESTS.map((i) => <Chip key={i} on={value.includes(i)} onClick={() => onChange(value.includes(i) ? value.filter((x) => x !== i) : [...value, i])}>{i}</Chip>)}
    </div>
  );
}
