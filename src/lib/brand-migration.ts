import { INDEPENDENT, INDEPENDENT_ID } from "./college-tagging";

// Older browsers may have a saved student and linked college records under the former spelling.
export const LEGACY_STUDENT_KEY = "nextintern-student";
export const currentCollegeId = (id: string) => id === "nextintern" ? INDEPENDENT_ID : id;

/** Update app-owned labels and references without renaming students, notes or uploaded files. */
export function parseStored<T>(key: string, raw: string): T {
  if (!/nextintern|NxtIntern|NextIntern/.test(raw)) return JSON.parse(raw);
  return JSON.parse(raw, function (field, value) {
    if (typeof value !== "string") return value;
    if (field === "collegeId" || (key === "ni-colleges-v5" && field === "id")) return currentCollegeId(value);
    if (field === "college" || field === "institution" || field === "audience" || (key === "ni-colleges-v5" && field === "name")) {
      if (/^NextIntern University$/i.test(value)) return INDEPENDENT;
    }
    if (key === "ni-colleges-v5" && field === "domain" && value === "nextintern.in") return "nxtintern.in";
    if (key === "ni-accounts-v2" && field === "email" && this.role === "Validator" && /^v\d+$/.test(this.id)) {
      return value.replace(/@nextintern\.com$/, "@nxtintern.com");
    }
    if (key === "ni-templates" && field === "body" && this.id === "t3") return value.replace("🎯 NextIntern:", "🎯 Nxtintern:");
    if (key === "ni-materials" && field === "addedBy" && value === "NxtIntern content team") return "Nxtintern content team";
    return value;
  });
}
