// Students apply on the employer's own careers page (or its applicant system, such as Workday, Greenhouse or
// Keka) or on the organiser's own event page, never through a job board, news site or other middleman.
// Keep this list in step with REPOST_HOSTS in scripts/import-live-listings.py.
export const MIDDLEMAN_HOSTS = [
  "elitmus.com", "internshala.com", "naukri.com", "linkedin.com", "indeed.com", "foundit.in", "glassdoor.com", "glassdoor.co.in",
  "jagranjosh.com", "hiretoday.in", "joinsaarthi.com", "freshersworld.com", "freshersnow.com", "cutshort.io", "wellfound.com",
  "instahyre.com", "hirist.tech", "apna.co", "shine.com", "timesjobs.com", "monsterindia.com", "enggwave.com", "offcampusjobs4u.com",
  "jobsnet.in", "myinternships.in", "unojobs.com", "ziprecruiter.in", "builtin.com", "themuse.com", "weekday.works", "echojobs.io",
];

/** True when the link goes to a job board or news site rather than the employer or organiser. */
export function isMiddleman(url: string | undefined): boolean {
  if (!url) return false;
  let host: string;
  try { host = new URL(url).hostname.toLowerCase(); } catch { return false; }
  return MIDDLEMAN_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
}
