import { useMemo } from "react";
import { LOST_IDS, OPPORTUNITIES } from "./data";
import { useStore } from "./store";
import { EMPTY_STORY, storyCompleteness } from "./story";
import { toast } from "sonner";
import { audit } from "./demo-stores";
import { clampToPosted, deptPools, exportRow, liveStudent, metrics, seedStudents, summary, type Row } from "./institution";

// Anchored to the start of the UTC day so server and browser render the same seed.
// History runs on the listings students see (minus the closed ones nobody acted on), each department on its own
// kind of listing, and never on a listing before it went up.
const DAY0 = Math.floor(Date.now() / 864e5) * 864e5;
const POOL = OPPORTUNITIES.filter((o) => o.status !== "Opening soon" && !LOST_IDS.includes(o.id));
const POOLS = deptPools(POOL);
const SEEDED = clampToPosted(seedStudents(POOL.map((o) => o.id), 6146, DAY0, POOLS), Object.fromEntries(POOL.map((o) => [o.id, o.postedAt])), POOLS);

/** Seeded SRM students plus this browser's Student Portal user when tagged to SRM. */
export function useInstRows(): Row[] {
  const s = useStore();
  return useMemo(() => {
    const me = s.student ? liveStudent(s, storyCompleteness(s.story ?? EMPTY_STORY, s.student)) : null;
    return [...(me ? [me] : []), ...SEEDED].map((x) => ({ ...x, m: metrics(x) }));
  }, [s]);
}

export async function downloadXlsx(file: string, sheets: Record<string, Record<string, unknown>[]>) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), name);
  XLSX.writeFile(wb, file);
}

export function exportStudents(rows: Row[], label: string) {
  const s = summary(rows);
  void downloadXlsx(`srmap-students-${new Date().toISOString().slice(0, 10)}.xlsx`, {
    Students: rows.map(exportRow),
    Summary: [{ Metric: "Students", Value: s.students }, { Metric: "Active (7 days)", Value: s.active }, { Metric: "At risk", Value: s.atRisk }, { Metric: "Inactive", Value: s.inactive }, { Metric: "Saved", Value: s.saved }, { Metric: "Applied", Value: s.applied }, { Metric: "Shortlisted", Value: s.shortlisted }, { Metric: "Interviews", Value: s.interviews }, { Metric: "Offers", Value: s.offers }, { Metric: "Apply clicks", Value: s.clicks }],
  }).then(() => { toast.success(`Exported ${rows.length} students to Excel`); audit("Institution admin", "Institution admin", "Exported students", `${rows.length} rows (${label})`); });
}

