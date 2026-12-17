#!/usr/bin/env python3
"""Turn Nxtintern bulk-upload CSVs into the demo's live listings.

Usage: python3 scripts/import-live-listings.py <folder with nxtintern-upload-*.csv> [posted YYYY-MM-DD]

Writes src/lib/live-listings.json. Rows are cleaned (organisation names, titles,
summaries, eligibility, interest tags) and merged when the same role is posted for
several cities. The uploads carry no posting date, so each listing gets one: a
hackathon's submission start when its summary gives one, otherwise a date spread
over the two months before the upload (most
postings stay up that long). Rerun it whenever a new batch arrives.
"""
import csv
from urllib.parse import urlparse
import glob
import hashlib
import json
import os
import re
import sys
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src", "lib", "live-listings.json")
IST = timezone(timedelta(hours=5, minutes=30))

BRANCHES = ["Computer Science", "Electronics", "Mechanical", "Civil", "Electrical", "Information Technology", "Chemical", "Business"]

# Scraped organisation names -> the name students know. Keys are lower-case.
ORG = {
    "1072-28 target india (non-usa)": "Target India", "12542 citicorp services india private limited": "Citi",
    "30360 conde nast (india) pvt ltd - 30360": "Condé Nast India", "540006 motorola solutions kodiak networks india private limited": "Motorola Solutions",
    "21kschool": "21K School", "aaraainfrastructure": "Aaraa Infrastructure", "accessednpo": "AccessED", "accorhotel": "Accor",
    "adityabirlacapital": "Aditya Birla Capital", "ai skills lab kiet": "AI Skills Lab, KIET", "algindia": "ALG India Law Offices",
    "ansibytecode": "AnsiByte Code", "aparaindia": "Apara India", "arbormobility": "Arbor Mobility", "arcmodular": "Arc Modular",
    "autodesk india": "Autodesk", "avature": "Synopsys", "avidorganics": "Avid Organics", "basf": "BASF", "boomlive": "BOOM Live",
    "caravanmagazine": "The Caravan", "cleanmax": "CleanMax", "co": "Škoda Auto Volkswagen India",
    "comprinttechsolutions": "Comprint Tech Solutions", "coperion ideal pvt. ltd.": "Coperion Ideal", "credhive": "CredHive",
    "cushman & wakefield india private limited": "Cushman & Wakefield", "cushmanwakefield": "Cushman & Wakefield",
    "dareaisearch": "Dare AI", "deutsche india private limited": "Deutsche Bank", "dow chemical international pvt. ltd.": "Dow",
    "eli lilly services india pvt ltd": "Eli Lilly", "esb-jones lang lasalle property consultants (india) pvt ltd)": "JLL",
    "evoqua water technologies india private limited": "Evoqua Water Technologies", "fampay": "FamPay", "ge precision healthcare llc": "GE HealthCare",
    "gbdconstructions": "GBD Constructions", "generalicentralinsurance": "Generali Central Insurance", "genmills": "General Mills",
    "get2chip- india": "Cadence", "gevernova": "GE Vernova", "gillette divsf op pvt ltd": "Procter & Gamble",
    "globalinnovationleague": "Global Innovation League", "grassi india": "Grassi", "guvi": "GUVI", "hevodata": "Hevo Data",
    "hitachi energy india limited": "Hitachi Energy", "hitachienergy": "Hitachi Energy", "hp": "HP", "hpe": "HPE", "hsbc": "HSBC",
    "hsfkramer": "Herbert Smith Freehills Kramer", "icims": "SAS", "iisc-inew": "IISc", "inabb abb india limited": "ABB India",
    "ind aptiv connection systems india private ltd.": "Aptiv", "india pdc": "Analog Devices", "interview-kickstart": "Interview Kickstart",
    "iocl": "Indian Oil (IOCL)", "iqvia analytics services private limited (in03)": "IQVIA", "irco": "Ingersoll Rand",
    "johnson matthey india private limited": "Johnson Matthey", "kaleideo": "KaleidEO", "kharbconstruction": "Kharb Construction",
    "kidzoniapreschool": "Kidzonia Preschool", "kla": "KLA", "kpmg india": "KPMG", "kredx": "KredX", "krmrsolutions": "KRMR Solutions",
    "kubenine": "KubeNine", "kula": "Aramya", "leightonasia": "Leighton Asia", "lummustechnology": "Lummus Technology",
    "magna automotive india private limited": "Magna", "marvell india pvt ltd, bangalore": "Marvell", "marvell india pvt ltd, hyderabad": "Marvell",
    "merklescience": "Merkle Science", "mitindia": "MIT India", "mulearn mbccet": "μLearn MBCCET", "mountblue technologies pvt ltd": "MountBlue Technologies",
    "nab innovation centre india": "NAB", "navis software india private limited": "Navis", "nvidia graphics bengaluru": "NVIDIA",
    "nxp india pvt. ltd. - noida": "NXP", "pentair water india private": "Pentair", "piramal pharma limited": "Piramal Pharma",
    "pramaana-labs": "Pramaana Labs", "pratishthan software ventures pvt. ltd.": "Pratishthan Software Ventures", "puma sports india pvt ltd.": "PUMA",
    "pwc": "PwC", "res": "ICTS-TIFR", "ril": "Reliance Industries", "safran-group": "Safran", "smeclabs": "SMEClabs",
    "statestreet global advisors india private limited": "State Street Global Advisors", "stt global data centres india pvt. ltd.": "STT GDC India",
    "stayvista": "StayVista", "tatamotors": "Tata Motors", "tcs": "TCS", "technipfmc": "TechnipFMC", "techhybr": "TechHybr",
    "tgbpl tp india - gbs": "Teleperformance", "thewholetruthfoods": "The Whole Truth Foods", "titancompany": "Titan Company",
    "unilever industries private limited (uipl)": "Unilever", "usatii": "USATII", "valeo india private limited": "Valeo",
    "valisinfratech": "Valis Infratech", "vealthx": "VealthX", "volvogroup": "Volvo Group", "walterpmoore": "Walter P Moore",
    "wishtreetech": "Wishtree Technologies", "zs": "ZS", "colgate": "Colgate-Palmolive", "simranboparai": "Simran Boparai",
    "nill": "Independent organisers", "independent student organizer": "Independent organisers", "student organization": "Student organisers",
    "zynga": "Zynga", "comprinno": "Comprinno", "ucf": "UCF", "iwu": "IWU", "osc": "OSC", "mars": "Mars", "span": "Span", "sure": "Sure",
}
# Organisation names that only make sense with the apply link's site.
BY_HOST = [("cni.iisc.ac.in", "IISc (CNI)"), ("ias.ac.in", "Indian Academy of Sciences"), ("jncasr.ac.in", "JNCASR"),
           ("idfcfirst", "IDFC FIRST Bank"), ("axis.bank", "Axis Bank")]
DROP_ORGS = {"na", "oraclecloud"}  # no way to tell who is hiring
ACRONYMS = {"Ai": "AI", "Ml": "ML", "Ui": "UI", "Ux": "UX", "Hr": "HR", "Qa": "QA", "Sde": "SDE", "Iot": "IoT", "Vlsi": "VLSI", "It": "IT", "Ca": "CA", "R&d": "R&D", "Savw": "SAVW", "Llm": "LLM", "Sdr": "SDR"}

INTEREST_RULES = [
    ("Competitive programming", r"codeforces|codechef|leetcode|\bcontest\b|\bround\b|starters"),
    ("Web development", r"front[- ]?end|web dev|\breact\b|full[- ]?stack|ui developer"),
    ("AI and machine learning", r"\bai\b|a\.i\.|machine learning|\bml\b|deep learning|\bllm|gen ?ai|generative|computer vision|\bnlp\b|artificial intelligence|neuro|inference"),
    ("Data science", r"data scien|data analy|analytics|data engineer|business intelligence|\bdata\b"),
    ("Cybersecurity", r"security|cyber|penetration|\bsoc analyst"),
    ("Electronics and VLSI", r"vlsi|asic|silicon|semiconductor|analog|\brtl\b|verification|\bchip|\beda\b|fpga|electronic|hardware|\bhw\b|design evaluation"),
    ("Embedded and IoT", r"embedded|firmware|\biot\b|microcontroller"),
    ("Robotics", r"robot"),
    ("Software development", r"software|\bsde\b|developer|back[- ]?end|devops|\bsre\b|\bqa\b|quality assurance|\btest(ing)? engineer|\bsw\b|engineering intern|forward-deployed|\bcod(e|ing)\b|open source|hack|programm(er|ing)"),
    ("Mechanical design", r"mechanical|\bcad\b|manufactur|production|automotive|hvac|thermal|graduate engineer trainee"),
    ("Civil and construction", r"\bcivil\b|construction|structural|site engineer|infrastructure|architect|interior design|urban|cities"),
    ("Biotech", r"biotech|pharma|biolog|\bbio|chemi|clinical|life science|genom|health"),
    ("Finance", r"financ|account|audit|\btax\b|investment|banking|treasury|\bcredit\b|\brisk\b|actuar|fintech|\bca\b|chartered"),
    ("Marketing", r"marketing|\bbrand|social media|content|\bseo\b|communications|\bpr\b|merchandis|copywrit|editorial|journalis"),
    ("Product and design", r"product manage|product intern|product design|\bux\b|\bui\b|designer|design(?!\s*(engineer|verification|evaluation))|graphic|drawing|\bart\b|artist"),
    ("Research", r"research|fellowship|\bphd\b|scientist|academ|mathematician"),
    ("Business", r"business|operations|\bsales\b|\bhr\b|human resource|talent acquisition|recruit|management trainee|consult|strategy|supply chain|procurement|legal|apprentice|retail|inventory|trainer|compensation|product specialist|patent|warehouse|\bwhs\b|techpub"),
    ("Social impact", r"\bngo\b|social|sustainab|climate|non-?profit|impact|humanity|education|water"),
    ("Blockchain", r"blockchain|web3|crypto"),
]


def clean_org(raw, url):
    o = raw.strip()
    key = o.lower()
    if key in DROP_ORGS:
        return None
    for host, name in BY_HOST:
        if host in url:
            return name
    if key in ORG:
        return ORG[key]
    o = re.sub(r"^\d[\d-]*\s+", "", o)
    o = re.sub(r"\s+-\s+\d+$", "", o)
    o = re.sub(r",?\s*(India\s+)?(Private|Pvt\.?)\s+(Limited|Ltd\.?)\)?$", "", o, flags=re.I).strip()
    if o == o.lower():
        o = o.title()
    return o


def tidy_case(s):
    if s.isupper() and len(s) > 6:
        s = s.title()
        for a, b in ACRONYMS.items():
            s = re.sub(rf"\b{re.escape(a)}\b", b, s)
    return s


def clean_title(raw, raw_org, org):
    t = re.sub(r"\s+", " ", raw).strip()
    t = re.sub(r"^(Apply to [^-–]+ - |We're looking for )", "", t, flags=re.I)
    t = re.sub(r"\s+-\s+\d+(\s+-\s+\d+)*\s+-\s+.*$", "", t)  # "Apprentice - 19778 - 19778 - Synopsys"
    t = t.replace("||", "–")
    if " | " in t:
        head = t.split(" | ")[0].strip()
        if len(head) >= 6:
            t = head
    t = re.sub(r"\s+Job (Details|at .*)$", "", t)
    t = re.sub(r"\s+-\s+Jobs at .*$", "", t)
    t = re.sub(r"(\S)\(\s*", r"\1 (", t)
    t = re.sub(r"\s+[—–-]\s+Careers at .*$", "", t)
    t = re.sub(r"\s*[—–·|-]\s+[^—–·|]{0,40}\bCareers$", "", t)  # "… — Google Careers", "Intern- Payoneer Careers"
    for name in {raw_org.strip(), org}:
        if not name:
            continue
        m = re.search(r"\s+[—–-]\s+(\S.*)$", t)
        if m and (name.lower().startswith(m.group(1).lower()) or m.group(1).lower() in name.lower()) and len(m.group(1)) >= 3:
            t = t[: m.start()]
    t = re.sub(r"([\w)])- ", r"\1 – ", t)
    t = t.replace(" - ", " – ")
    t = t.replace("_", " – ")
    t = re.sub(r",\s*[A-Z][a-z]+(,\s*[A-Z][a-z]+)*,\s*India$", "", t)
    t = re.sub(r"\s+·\s+Team Registration$", "", t)
    t = re.sub(r"^\[([^\]]+)\]\s*(.+)$", r"\2 (\1)", t)  # "[Backend, Onsite] SWE Intern" -> "SWE Intern (Backend, Onsite)"
    return tidy_case(t.strip(" -–|"))


def sentences(text, limit):
    text = re.sub(r"https?://\S+", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    out = ""
    for s in re.split(r"(?<=[.!?])\s+", text):
        if len(out) + len(s) + 1 > limit:
            break
        out = f"{out} {s}".strip()
    if not out:
        cut = text[:limit].rsplit(" ", 1)[0].rstrip(",;:")
        out = cut + ("…" if len(text) > limit else "")
    return out


def clean_about(raw, raw_org, raw_title, org, title, category):
    a = raw.strip()
    tmpl = re.match(rf"^{re.escape(raw_org.strip())} is hiring for the .* role\. Apply directly on .*careers page\.$", a)
    if tmpl or not a:
        return f"{org} is hiring for {title}. Apply on {org}'s own careers page."
    a = a.replace(f"by {raw_org.strip()}.", f"by {org}.")
    a = a.replace("**", "")
    a = re.sub(r"^(Who we are\s+)?(About (the company|us|[A-Z][\w&.]+)\s+)?", "", a)
    a = re.sub(r"^Job Title .*? Job Description( Summary)?\s+", "", a)
    for _ in range(3):
        a = re.sub(r"^((Job )?Description|Summary|Overview|Role|Position)\s*:?\s+", "", a, flags=re.I)
        a = re.sub(r"^([A-Z]{2,}\s+){1,4}(?=[A-Z][a-z])", "", a)
    return sentences(a, 260)


def stages(raw):
    out = []
    for p in [x.strip() for x in raw.split(",") if x.strip()]:
        m = re.match(r"Year (\d)", p)
        if m:
            out.append(int(m.group(1)))
        elif p.lower().startswith("after"):
            out.append(5)
        elif p.lower().startswith("before"):
            out.append(0)
    return sorted(set(out))


def degrees(raw):
    return [d.strip() for d in raw.split(",") if d.strip()]


def pg_only(degs):
    return bool(degs) and not any(re.search(r"bachelor|b\.?tech|b\.?e\b|\bbe\b|bba|bcom|b\.?com|b\.?sc|diploma|any|\bug\b|\bb\.|\bca\b|commerce", d, re.I) for d in degs)


def eligibility(who, years, branches, degs):
    w = re.sub(r"\s+", " ", who).strip()
    good = (len(w) >= 30 and w[0].isupper() and not re.match(r"^(And|On|From|Or|That|Drafting|So,)\b", w)
            and re.search(r"student|degree|pursuing|bachelor|master|graduat|enrolled|b\.?tech|\bb\.?e\b|\byear|phd|diploma|\bug\b|\bpg\b", w, re.I))
    if good:
        return sentences(w, 300)
    parts = []
    if years == [5]:
        parts.append("Graduates and postgraduate students")
    elif years:
        parts.append(" and ".join(f"Year {y}" if y < 5 else "recent graduates" for y in years) + " students")
    else:
        parts.append("Students from any year")
    parts[-1] += f" in {' or '.join(branches)}" if branches else (" from any branch" if years else " and branch")
    text = parts[0] + "."
    if degs:
        text += f" Degrees: {', '.join(degs)}."
    return text + " Check the official page for the full criteria."


def interests(title, about, tags, category):
    hay = f"{title} {about}".lower()
    found = [name for name, rx in INTEREST_RULES if re.search(rx, title.lower())]
    if re.search(r"\bIT\b", title):
        found = ["Software development"] + [f for f in found if f not in ("Software development", "Civil and construction")]
    csv_tags = [t.strip() for t in tags.split(",") if t.strip()]
    if category != "Internship":  # events: only tags that suit a build or coding event
        csv_tags = [t for t in csv_tags if t in {"Software development", "AI and machine learning", "Data science", "Web development", "Cybersecurity", "Blockchain", "Product and design", "Social impact", "Competitive programming"}]
    if not found:  # the title says nothing: trust the uploader's first tags, then the summary
        found = csv_tags[:2]
    if not found:
        found = [name for name, rx in INTEREST_RULES if re.search(rx, hay)]
    if not found and category != "Internship":
        found = ["Software development"]
    # A hackathon tagged only "Business" by the uploader is almost always a coding event.
    return found[:3]


def location(raw, mode, category):
    loc = re.sub(r"\s+", " ", raw).strip()
    if not loc:
        return "Online" if category != "Internship" else ("Remote" if mode == "Remote" else "India")
    loc = tidy_case(loc) if loc.isupper() else loc
    loc = re.sub(r"\bBANGALORE\b", "Bengaluru", loc, flags=re.I)
    loc = re.sub(r"\bBangalore\b", "Bengaluru", loc)
    cities = ["Bengaluru", "Hyderabad", "Chennai", "Mumbai", "Pune", "Gurugram", "Noida", "New Delhi", "Delhi", "Kolkata", "Ahmedabad", "Kochi", "Coimbatore",
              "Jaipur", "Indore", "Vadodara", "Chandigarh", "Bhubaneswar", "Thiruvananthapuram", "Visakhapatnam", "Mysuru", "Nagpur", "Goa", "Vijayawada", "Lucknow", "Surat"]
    alias = {"GGN": "Gurugram", "BLR": "Bengaluru", "HYD": "Hyderabad", "Gurgaon": "Gurugram", "Bombay": "Mumbai", "Mysore": "Mysuru"}
    drop = re.compile(r"^(india|in|ind|karnataka|telangana|maharashtra|tamil nadu|haryana|uttar pradesh|west bengal|gujarat|kerala|andhra pradesh|delhi ncr|[a-z]{2}|\d+)$", re.I)
    import unicodedata
    loc = unicodedata.normalize("NFKD", loc).encode("ascii", "ignore").decode()
    found = [c for c in cities if re.search(rf"\b{c}\b", loc, re.I) or any(re.search(rf"\b{a}\b", loc) for a, b in alias.items() if b == c)]
    if found:
        return " / ".join([c for c in found if not (c == "Delhi" and "New Delhi" in found)][:2])
    parts = []
    for p in [x.strip() for x in loc.split(",")]:
        for a, b in alias.items():
            p = re.sub(rf"\b{a}\b", b, p)
        city = next((c for c in cities if re.search(rf"\b{c}\b", p, re.I)), None)
        p = city or re.sub(r"^(IN|INT|Local Office)\s*-?\s*|\s+offsite$", "", p).strip()
        if p and not drop.match(p) and p not in parts:
            parts.append(p)
    loc = ", ".join(parts[:2]) or "India"
    return loc.title() if loc.islower() else loc


def stipend(pay, cur, amount, category):
    amount = amount.strip()
    if amount and not re.sub(r"[^\d]", "", amount).strip("0"):
        amount = ""  # "0" means the uploader did not know the amount
    sym = "$" if cur.strip().upper() == "USD" else "₹"

    def indian(m):
        d = m.group(0).replace(",", "")
        head, tail = d[:-3], d[-3:]
        return (re.sub(r"(\d)(?=(\d\d)+$)", r"\1,", head) + "," if head else "") + tail
    if sym == "₹":
        amount = re.sub(r"\d[\d,]*", indian, amount)
    if pay == "Prize":
        if int(re.sub(r"[^\d]", "", amount) or 0) * (85 if sym == "$" else 1) > MAX_PRIZE:
            amount = ""
        return f"{sym}{amount} prize" if amount else "Prizes"
    if pay == "Paid":
        n = int(re.sub(r"[^\d]", "", amount) or 0)
        # Tiny or six-figure "monthly" amounts are typos or yearly pay: say Paid rather than a wrong number.
        return f"{sym}{amount} / month" if 1000 <= n <= 200000 else "Paid"
    return None


def deadline_iso(date, time):
    t = time.strip() or "23:59"
    d = datetime.strptime(f"{date.strip()} {t}", "%Y-%m-%d %H:%M").replace(tzinfo=IST)
    return d.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")


def slug(s, n):
    s = re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
    return s[:n].rstrip("-")


# Job boards, news sites and other middlemen. Students must land on the employer's own careers page (or its
# applicant system, such as Workday or Greenhouse) or the organiser's own event page, so a row that links here
# needs an entry in OFFICIAL or is left out.
REPOST_HOSTS = {
    "elitmus.com", "internshala.com", "naukri.com", "linkedin.com", "indeed.com", "foundit.in", "glassdoor.com", "glassdoor.co.in",
    "jagranjosh.com", "hiretoday.in", "joinsaarthi.com", "freshersworld.com", "freshersnow.com", "cutshort.io", "wellfound.com",
    "instahyre.com", "hirist.tech", "apna.co", "shine.com", "timesjobs.com", "monsterindia.com", "enggwave.com", "offcampusjobs4u.com",
    "jobsnet.in", "myinternships.in", "unojobs.com", "ziprecruiter.in", "builtin.com", "themuse.com", "weekday.works", "echojobs.io",
}
# The employer's own page for a role first seen on a job board, checked by our team on 16 Dec 2026.
OFFICIAL = {
    "https://www.elitmus.com/jobs/33274-fission-labs-associate-software-engineer-hyderabad?e_id=5328": {"url": "https://fclpl.keka.com/careers/jobdetails/45655"},
    "https://www.elitmus.com/jobs/33235-mountblue-technologies-software-engineer-trainee-bangalore-delhi-mumbai-pune-hyderabad-chennai?e_id=5326": {"url": "https://careers.mountblue.io/sde", "title": "Software Development Engineer (entry level)", "location": "Bengaluru"},
}

# Total prizes from our team's checked sheet, 17 Dec 2026. They win over the amounts in the upload.
PRIZES = {
    "https://www.techhybr.com/hackathon.html": "₹50,000 prize",
    "https://intuition-v13-0-32403.devpost.com/": "$4,600 prize",
    "https://ss-hacker-team-2-0.devpost.com/": "₹2,40,000 prize (non-cash)",
    "https://qnh.quantumard.com/": "₹10,000 prize",
    "https://hackathon.odoo.com/event/odoo-x-gitam-visakhapatnam-hackathon-27-43/register": "₹1,05,000 prize + goodies",
    "https://hackathon.odoo.com/event/odoo-x-jg-university-hackathon-2027-41/register": "₹1,05,000 prize + goodies",
    "https://www.mitindia.com/events/2027/indore/hackathon/": "₹51,00,000 prize pool (proposed)",
    "https://makeathon-9.devfolio.co/": "$12,300 prize",
    "https://hacktu-8.devfolio.co/": "₹1,70,000 prize",
    "https://women-in-data-2026.devpost.com/": "€500 prize",
    "https://ryzehacks.devpost.com/": "$3,260 prize (non-cash)",
    "https://doubleslash5.devfolio.co/": "$550 prize",
    "https://slayy-hacks.devpost.com/": "$4,500 prize",
    "https://zyrelyx-global-ai-hackathon.devpost.com/": "$15,000 prize",
    "https://pico-space-program.devpost.com/": "$65,000 prize",
    "https://defy-27.devpost.com/": "₹1,00,000 prize",
    "https://knightlytics.devpost.com/": "$100 prize",
    "https://twilio.devpost.com/": "$30,000 prize",
    "https://techacks.tech": "₹60,000 prize",
    "https://inceptrix-hackathon.devpost.com/": "₹2,50,000 prize (shared)",
    "https://syntax-hacks-2026.devpost.com/": "$9,420 prize",
    "https://susegad-sprint-1.devfolio.co/": "$1,000 prize",
    "https://sunnyhacks-jan-2027.devpost.com/": "Non-cash prizes",
    "https://students-in-ai-build-challenge.devpost.com/": "Non-cash prizes",
    "https://genhacks-open.devpost.com/": "CA$1,050 prize",
    "https://larpathon1.devpost.com/": "Non-cash prizes",
    "https://perceive-drawing-challenge.devpost.com/": "$50 prize",
    "https://machineage.devpost.com/": "$10,000 prize",
    "https://build-beyond.devpost.com/": "$5,000 prize",
    "https://neuroai-hackathon.devpost.com/": "$50 prize",
    "https://hackrise-26.devpost.com/": "₹1,000 prize",
    "https://moss-inference-hackathon-blb.devpost.com/": "₹50,000 prize",
    "https://launchlyapp.devpost.com/": "$1,500 prize",
    "https://constructed-2026.devpost.com/": "$500 prize",
    "https://janhacks-2027.devpost.com/": "$720 prize (non-cash)",
    "https://interloop-ai-hackathon.devpost.com/": "₹65,000 prize",
    "https://agentra-2k26.devpost.com/": "Non-cash prizes",
    "https://innerve-11.devfolio.co/": "₹1,25,000 prize",
    "https://morocco-dev-challenge-2027.devpost.com/": "Non-cash prizes",
    "https://hacktitan.devpost.com/": "$10,000 prize",
    "https://cracklehacks.devpost.com/": "$335 prize",
    "https://evensonarisnord.devpost.com/": "$150 prize",
    "https://hackstead.devpost.com/": "$2,930 prize",
    "https://hackcelerate27.devfolio.co/": "₹1,00,000 prize",
    "https://hack4service-neurohack.devpost.com/": "$35 prize",
    "https://hack-with-gdg-s4.devfolio.co/": "Cash prizes",
    "https://hack-nexus.devfolio.co/": "$52,242 prize",
    "https://ai-agents-founders-hetic-26.devpost.com/": "€1,000 prize",
    "https://brewing-codes-4-0.devpost.com/": "₹1,00,000 prize",
    "https://hack-1736.devfolio.co/": "$1,000 prize",
    "https://goa-buildathon.devfolio.co/": "₹10,00,000 prize",
    "https://stem-for-tomorrow.devpost.com/": "$100 prize",
    "https://gnec-hackathon-2027-winter.devpost.com/": "$700 prize",
    "https://frost-byte.devpost.com/": "$525 prize",
    "https://forgehacks-december-2026.devpost.com/": "$93 prize",
    "https://diversion2k27.devfolio.co/": "$550 prize",
    "https://devnexus-3.devfolio.co/": "$500 prize",
    "https://cosmohacks.devpost.com/": "$705 prize",
    "https://csaic-hackaithon.devpost.com/": "₹10,000 prize",
    "https://cognizant-agenticweb.devpost.com/": "$10,000 prize",
    "https://cloud9.devpost.com/": "$25,000 prize",
    "https://checkpoint-1.devpost.com/": "$15,560 prize",
    "https://checkpoint-x-lineage.devpost.com/": "$19,600 prize",
    "https://csai-research-winter-26.devpost.com/": "$1,000 prize",
    "https://burhacks.devpost.com/": "$4,590 prize (non-cash)",
    "https://hackout-branchout.devpost.com/": "$3,000 prize",
    "https://codegeist2026.devpost.com/": "$120,000 prize",
    "https://arbiter-hacks-v1.devpost.com/": "$7,800 prize",
    "https://awspartnerautomation.devpost.com/": "$40,000 prize",
    "https://hackthefashion-global-26.devpost.com/": "$5,000 prize",
    "https://accessed-hacks.devpost.com/": "$225 prize",
    "https://aiforhumanimpact.devpost.com/": "$10,200 prize",
    "https://skyvex.devfolio.co/": "₹1,00,000 prize",
}
MAX_PRIZE = 100_000_000  # ₹10 crore: anything above is a typing mistake, so show "Prizes" until someone checks it


def middleman(url):
    host = (urlparse(url).hostname or "").lower()
    return any(host == h or host.endswith("." + h) for h in REPOST_HOSTS)


def main():
    folder = sys.argv[1]
    posted = datetime.strptime(sys.argv[2] if len(sys.argv) > 2 else datetime.now(IST).strftime("%Y-%m-%d"), "%Y-%m-%d").replace(tzinfo=IST)
    rows = []
    for f in sorted(glob.glob(os.path.join(folder, "*.csv"))):
        with open(f, newline="", encoding="utf-8-sig") as fh:
            rows += list(csv.reader(fh))[1:]
    groups, order, skipped = {}, [], {"no organisation": 0, "no title": 0, "only on a job board": 0}
    for r in rows:
        r = (r + [""] * 20)[:20]
        raw_title, raw_org, cat, about, mode, loc, dl, dt, pay, cur, amt, intl, stg, br, who, deg, steps, tags, _aud, url = r
        url = url.strip()
        if url in OFFICIAL:
            fix = OFFICIAL[url]
            url, raw_title, loc = fix["url"], fix.get("title", raw_title), fix.get("location", loc)
        elif middleman(url):
            skipped["only on a job board"] += 1
            continue
        org = clean_org(raw_org, url)
        if not org:
            skipped["no organisation"] += 1
            continue
        title = clean_title(raw_title, raw_org, org)
        if not title or title.upper() in {"N/A", "NA"}:
            skipped["no title"] += 1
            continue
        key = (org.lower(), title.lower())
        loc_clean = location(loc, mode, cat)
        if key in groups:
            if loc_clean not in groups[key]["locs"]:
                groups[key]["locs"].append(loc_clean)
            continue
        category = "Internship" if cat == "Internship" else "Hackathon" if cat == "Hackathon" else (
            "Coding contest" if re.search(r"codeforces|codechef|leetcode|atcoder", f"{raw_org} {url}", re.I) or re.search(r"round|contest|starters", raw_title, re.I) else "Competition")
        years = stages(stg)
        degs = degrees(deg)
        if (pg_only(degs) and not years) or re.search(r"\bph\.?d\b", title, re.I):
            years = [5]
        branches = [b.strip() for b in br.split(",") if b.strip() in BRANCHES]
        desc = clean_about(about, raw_org, raw_title, org, title, category)
        step_list = [s.strip().rstrip(".") + "." for s in re.split(r";|\n", steps) if s.strip()]
        dl_iso = deadline_iso(dl, dt)
        h = int(hashlib.sha1(url.encode()).hexdigest()[:6], 16)
        listed = posted - timedelta(days=1 + h % 60, hours=h % 9)
        m = re.search(r"Submission period: (\w{3}) (\d{1,2}),? (\d{4})?", about)
        if m:
            try:
                start = datetime.strptime(f"{m.group(1)} {m.group(2)} {m.group(3) or posted.year}", "%b %d %Y").replace(tzinfo=IST, hour=10)
                if start < posted:
                    listed = max(start, posted - timedelta(days=60))
            except ValueError:
                pass
        dl_at = datetime.fromisoformat(dl_iso.replace("Z", "+00:00"))
        if listed >= dl_at:
            listed = dl_at - timedelta(days=3)
        groups[key] = {
            "locs": [loc_clean],
            "o": {
                "id": f"{slug(org, 22)}-{slug(title, 34)}-{hashlib.sha1(url.encode()).hexdigest()[:4]}",
                "title": title, "company": org, "category": category, "status": "Open now",
                "mode": mode if mode in ("Remote", "On-site", "Hybrid") else "On-site",
                "international": intl.strip().lower() == "yes", "years": years, "branches": branches,
                **({"stipend": s} if (s := PRIZES.get(url) or stipend(pay, cur, amt, category)) else {}),
                "deadline": dl_iso, "postedAt": listed.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z"),
                "description": desc, "eligibility": eligibility(who, years, branches, degs),
                "howToApply": "\n".join(step_list) or "Apply on the official page.",
                "applyUrl": url.strip(), "interests": interests(title, desc, tags, category),
            },
        }
        order.append(key)
    out = []
    for key in order:
        g = groups[key]
        locs = g["locs"]
        o = g["o"]
        o["location"] = locs[0] if len(locs) == 1 else " / ".join(locs[:3]) + (f" +{len(locs) - 3} more" if len(locs) > 3 else "")
        out.append({k: o[k] for k in ["id", "title", "company", "category", "status", "mode", "location", "international", "years", "branches"] + (["stipend"] if "stipend" in o else []) + ["deadline", "postedAt", "description", "eligibility", "howToApply", "applyUrl", "interests"]})
    ids = [o["id"] for o in out]
    assert len(ids) == len(set(ids)), "duplicate ids"
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(rows)} rows -> {len(out)} listings ({sum(len(g['locs']) - 1 for g in groups.values())} merged as extra cities); skipped {skipped}; wrote {os.path.relpath(OUT, ROOT)} ({os.path.getsize(OUT) // 1024} KB)")


if __name__ == "__main__":
    main()
