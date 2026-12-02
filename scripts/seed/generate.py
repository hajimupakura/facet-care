"""Generate FICTIONAL demonstration data for the Facet Care platform.

No real people: every name, date and record here is invented. Run

    python3 scripts/seed/generate.py && python3 scripts/build-legacy.py

to rebuild the demo facility (100 residents, four halls of 25) and embed it in
legacy/app.source.html, from which public/facet/seed.json is generated."""
import json, random, hashlib, os, re, datetime as dt

random.seed(20261104)
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DOCS = {}
NOW = int(dt.datetime(2026, 11, 4, 16, 0, tzinfo=dt.timezone.utc).timestamp() * 1000)  # 11:00 ET
H = 3600_000
TODAY = "2026-11-04"

def w(col, did, data):
    DOCS.setdefault(col, {})[did] = data

# ---------- facility config (data-driven: halls can be added) ----------
# kind drives the clinical mix; ids are stable keys, names and colours are display only.
HALLS = [
    {"id": "100", "name": "Ruby Hall", "color": "#c8264e", "unit": "Long-term care", "kind": "ltc", "rooms": list(range(101, 126))},
    {"id": "200", "name": "Emerald Hall", "color": "#0f9d6b", "unit": "Memory care", "kind": "memory", "rooms": list(range(201, 226))},
    {"id": "300", "name": "Sapphire Hall", "color": "#2d5bd7", "unit": "Long-term care", "kind": "ltc", "rooms": list(range(301, 326))},
    {"id": "400", "name": "Diamond Hall", "color": "#6f8fa8", "unit": "Skilled rehab", "kind": "rehab", "rooms": list(range(401, 426))},
]
KIND = {h["id"]: h["kind"] for h in HALLS}
w("config", "facility", {
    "name": "Gemstone Gardens Senior Care", "short": "Gemstone Gardens", "state": "OH", "product": "Facet Care",
    # 25 private rooms per hall; the last room on each hall can take a second bed, which keeps one bed open for admissions.
    "halls": [{"id": h["id"], "name": h["name"], "unit": h["unit"], "kind": h["kind"], "capacity": len(h["rooms"]) + 1, "color": h["color"],
               "rooms": [str(x) for x in h["rooms"]], "extraBeds": [f"{h['rooms'][-1]}-B"]} for h in HALLS],
    "shifts": [{"id": "day", "name": "Day", "start": "07:00"}, {"id": "eve", "name": "Evening", "start": "15:00"}, {"id": "night", "name": "Night", "start": "23:00"}],
    "passTimes": ["06:00", "08:00", "12:00", "17:00", "20:00", "21:00"],
    "demo": True, "seededAt": NOW,
})

# ---------- staff (demo accounts) ----------
PW = "Facet!2026"
def ph(email): return hashlib.sha256((email.lower() + "|" + PW).encode()).hexdigest()
STAFF = [
    ("admin", "Dana Whitfield", "Administrator", None),
    ("don", "Monique Hargrove, RN", "DON", None),
    ("adon", "Peter Okafor, RN", "ADON", None),
    ("rn", "Grace Lindqvist, RN", "RN", "100"),
    ("lpn", "Tasha Brennan, LPN", "LPN", "400"),
    ("lpn2", "Miguel Arroyo, LPN", "LPN", "200"),
    ("medtech", "Corinne Vale, CMT", "Med Tech", "300"),
    ("cna", "Jordan Ellis, STNA", "CNA", "100"),
    ("therapy", "Renee Castillo, PT", "Clinical Staff", None),
]
# Usual rota per person (0 = Sunday). Leaders keep a calendar instead. The schedule page reads this from the staff record.
SCHED = {"rn": ([1, 2, 3, 4, 5], "Day"), "lpn": ([0, 1, 2, 4, 5], "Day"), "lpn2": ([2, 3, 4, 5, 6], "Day"), "medtech": ([1, 3, 4, 5, 6], "Day"), "cna": ([1, 2, 3, 4, 5], "Day"), "therapy": ([1, 2, 3, 4, 5], "Day"),
         "s-aisha": ([1, 2, 3, 6, 0], "Evening"), "s-marcus": ([0, 2, 3, 4, 6], "Evening"), "s-lena": ([1, 2, 4, 5, 6], "Day"), "s-devon": ([1, 2, 3, 4, 5], "Day"), "s-keisha": ([0, 1, 2, 5, 6], "Evening"),
         "s-omar": ([0, 1, 3, 4, 5], "Evening"), "s-ruth": ([0, 1, 2, 3, 4], "Night"), "s-paul": ([2, 3, 4, 5, 6], "Night"), "s-hannah": ([1, 2, 3, 4, 5], "Day"), "s-jade": ([0, 3, 4, 5, 6], "Night")}
def sched(sid): return {"sched": {"days": SCHED[sid][0], "shift": SCHED[sid][1]}} if sid in SCHED else {}
staff_ids = []
for sid, name, role, hall in STAFF:
    email = f"{sid}@facet.demo"
    w("staff", sid, {"email": email, "name": name, "role": role, "hall": hall, "pw": ph(email), "active": True, "demo": True, **sched(sid)})
    staff_ids.append(sid)
def EXTRA_STAFF(sid, name, role, hall):
    return {"email": f"{sid}@facet.demo", "name": name, "role": role, "hall": hall, "pw": "", "active": True, "demo": False}
# more of the team (no sign-in button; they appear in messages, schedules and recognition)
for sid, name, role, hall in [("s-aisha", "Aisha Bello, LPN", "LPN", "400"), ("s-marcus", "Marcus Hale, STNA", "CNA", "100"), ("s-lena", "Lena Ortiz, STNA", "CNA", "200"),
                              ("s-devon", "Devon Price, RN", "RN", "300"), ("s-keisha", "Keisha Tran, CMT", "Med Tech", "400"), ("s-omar", "Omar Siddiq, LPN", "LPN", "200"),
                              ("s-ruth", "Ruth Kimani, STNA", "CNA", "300"), ("s-paul", "Paul Nguyen, RN", "RN", "100"), ("s-hannah", "Hannah Brooks, STNA", "CNA", "400"),
                              ("s-jade", "Jade Morrison, LPN", "LPN", "300")]:
    w("staff", sid, {**EXTRA_STAFF(sid, name, role, hall), **sched(sid)})
NURSE_BY_HALL = {"100": "Grace Lindqvist, RN", "200": "Miguel Arroyo, LPN", "300": "Corinne Vale, CMT", "400": "Tasha Brennan, LPN"}
LICENSED_BY_HALL = {**NURSE_BY_HALL, "300": "Devon Price, RN"}   # notes, assessments and order verification need a licensed nurse

# ---------- name pools (fictional) ----------
FIRST_F = "Margaret Dorothy Evelyn Ruth Helen Betty Lois Shirley Joan Frances Marilyn Phyllis Norma Gloria Arlene Beverly Carol Delores Edna Fern Geraldine Hazel Irene June Lorraine Mae Opal Pearl Rosalie Thelma Vera Wilma Agnes Bernice Clara".split()
FIRST_M = "Harold Walter Eugene Raymond Donald Kenneth Gerald Lloyd Clarence Earl Floyd Herbert Leonard Melvin Norman Ralph Roy Vernon Wendell Alvin Bernard Chester Dale Elmer Francis Howard Ivan Lester Marvin Orville".split()
LAST = "Abernathy Bauer Caldwell Dorsey Eckert Fenwick Garber Hollis Ingram Jessup Kowalski Lindell Mercer Nadler Ostrowski Pruitt Quarles Ramsey Sutter Tolliver Underwood Vickers Waverly Yoder Zimmer Ashby Bramwell Crandall Dunmore Ellsworth Fairchild Gentry Halverson Ivers Kincaid Lockhart Mattingly Northcutt Oberlin Pennington Rutledge Stroud Thackeray Upton Vandermeer Whitlock Albright Beckett Cordell Delacroix Emory Farrow Goodwin Hensley Isley Kettering Lambert Marchetti Nolan Overby Prescott Radford Sheffield Tremont Voss Winslow Barlow Cheswick Dempsey Esterly Fulton Grissom Huxley Keller Langdon Moberly".split()
LAST += "Ellery Fairbanks Greer Hadley Iverson Jarvis Kessler Lockhart Maddox Norwood Oakley Pemberton Quimby Radford Sinclair Thackeray Upton Vance Whitlock Yates Ackerman Bellamy Corbin Dunmore Easton Faulkner Garrison Holloway Ives Jennings Kendrick Langley Merritt Northcutt Overby Prescott".split()
LAST = list(dict.fromkeys(LAST))
assert len(LAST) >= 100
random.shuffle(LAST)

PHYS = [("Dr. Alan Pryor, MD", "(513) 555-0142"), ("Dr. Sunita Rao, DO", "(513) 555-0187"), ("Dr. Marcus Hale, MD", "(513) 555-0119"), ("Kelly Dunn, CNP", "(513) 555-0164")]
PHARM = "Riverbend LTC Pharmacy · (513) 555-0100 (fictional)"

# ---------- med library ----------
M = {
 "amlo": ("Amlodipine", "amlodipine", "CCB", "5 mg", "PO", ["08:00"], "Hypertension"),
 "lisi": ("Lisinopril", "lisinopril", "ACE inhibitor", "10 mg", "PO", ["08:00"], "Hypertension"),
 "meto": ("Metoprolol tartrate", "metoprolol", "Beta blocker", "25 mg", "PO", ["08:00", "20:00"], "HTN / rate control"),
 "furo": ("Furosemide", "furosemide", "Loop diuretic", "20 mg", "PO", ["08:00"], "CHF / edema"),
 "metf": ("Metformin", "metformin", "Biguanide", "500 mg", "PO", ["08:00", "17:00"], "Type 2 diabetes"),
 "glar": ("Insulin glargine", "insulin glargine", "Insulin", "14 units", "SubQ", ["21:00"], "Diabetes — hold if BG < 80"),
 "lisp": ("Insulin lispro sliding scale", "insulin lispro", "Insulin", "per scale", "SubQ", ["08:00", "12:00", "17:00"], "Diabetes — per BG scale"),
 "ator": ("Atorvastatin", "atorvastatin", "Statin", "20 mg", "PO", ["20:00"], "Hyperlipidemia"),
 "apix": ("Apixaban", "apixaban", "Anticoagulant", "5 mg", "PO", ["08:00", "20:00"], "Atrial fibrillation"),
 "asa": ("Aspirin EC", "aspirin", "Antiplatelet", "81 mg", "PO", ["08:00"], "CAD prophylaxis"),
 "levo": ("Levothyroxine", "levothyroxine", "Thyroid", "50 mcg", "PO", ["06:00"], "Hypothyroidism"),
 "panto": ("Pantoprazole", "pantoprazole", "PPI", "40 mg", "PO", ["06:00"], "GERD"),
 "done": ("Donepezil", "donepezil", "Cholinesterase inhibitor", "10 mg", "PO", ["20:00"], "Dementia"),
 "mema": ("Memantine", "memantine", "NMDA antagonist", "10 mg", "PO", ["08:00", "20:00"], "Dementia"),
 "sert": ("Sertraline", "sertraline", "SSRI", "50 mg", "PO", ["08:00"], "Depression"),
 "quet": ("Quetiapine", "quetiapine", "Antipsychotic", "25 mg", "PO", ["20:00"], "Behavioral symptoms — GDR review due"),
 "gaba": ("Gabapentin", "gabapentin", "Anticonvulsant", "100 mg", "PO", ["08:00", "20:00"], "Neuropathy"),
 "tams": ("Tamsulosin", "tamsulosin", "Alpha blocker", "0.4 mg", "PO", ["20:00"], "BPH"),
 "vitd": ("Vitamin D3", "cholecalciferol", "Supplement", "1000 IU", "PO", ["08:00"], "Supplement"),
 "senn": ("Senna-docusate", "senna", "Laxative", "8.6/50 mg", "PO", ["20:00"], "Constipation prevention"),
 "albu": ("Albuterol neb", "albuterol", "Bronchodilator", "2.5 mg/3 mL", "Neb", ["08:00", "12:00", "17:00", "21:00"], "COPD"),
 "tiot": ("Tiotropium", "tiotropium", "Anticholinergic inh", "18 mcg", "Inh", ["08:00"], "COPD"),
 "pred": ("Prednisone", "prednisone", "Corticosteroid", "10 mg", "PO", ["08:00"], "COPD exacerbation taper"),
 "amox": ("Amoxicillin", "amoxicillin", "Penicillin antibiotic", "500 mg", "PO", ["08:00", "17:00", "21:00"], "UTI — 7-day course"),
 "cipro": ("Cephalexin", "cephalexin", "Cephalosporin", "500 mg", "PO", ["08:00", "20:00"], "Cellulitis — 5-day course"),
 "carb": ("Carbidopa-levodopa", "carbidopa-levodopa", "Antiparkinson", "25/100 mg", "PO", ["08:00", "12:00", "17:00"], "Parkinson's disease"),
 "warf": ("Warfarin", "warfarin", "Anticoagulant", "3 mg", "PO", ["17:00"], "A-fib — INR goal 2–3"),
}
PRN = {
 "apap": ("Acetaminophen", "acetaminophen", "Analgesic (APAP)", "650 mg", "PO", "q6h PRN pain 1–5 or temp > 100.4°F"),
 "norco": ("Hydrocodone-APAP 5/325", "hydrocodone-acetaminophen", "Opioid (contains APAP)", "1 tab", "PO", "q6h PRN pain 6–10"),
 "ondan": ("Ondansetron", "ondansetron", "Antiemetic", "4 mg", "PO", "q8h PRN nausea"),
 "mom": ("Milk of magnesia", "magnesium hydroxide", "Laxative", "30 mL", "PO", "daily PRN no BM x 2 days"),
 "albprn": ("Albuterol neb", "albuterol", "Bronchodilator", "2.5 mg/3 mL", "Neb", "q4h PRN SOB / wheezing"),
 "loraz": ("Lorazepam", "lorazepam", "Benzodiazepine", "0.5 mg", "PO", "q8h PRN acute anxiety"),
 "glucg": ("Glucose gel 15 g", "glucose", "Antihypoglycemic", "15 g", "PO", "PRN BG < 70 if alert"),
}

PROFILES = {
 "htn_dm": (["Type 2 diabetes mellitus", "Hypertension", "Hyperlipidemia", "Peripheral neuropathy"], ["metf", "lisp", "glar", "lisi", "ator", "gaba"], ["apap", "glucg"], "Consistent carbohydrate (CCHO)"),
 "chf": (["Congestive heart failure (HFrEF)", "Atrial fibrillation", "Hypertension", "CKD stage 3"], ["furo", "meto", "apix", "lisi", "ator"], ["apap"], "2 g sodium, 1500 mL fluid restriction"),
 "copd": (["COPD", "Hypertension", "Osteoporosis"], ["tiot", "albu", "amlo", "vitd", "panto"], ["albprn", "apap"], "Regular"),
 "dementia": (["Alzheimer's dementia, moderate", "Hypertension", "Depression"], ["done", "mema", "sert", "amlo", "senn"], ["apap", "loraz"], "Mechanical soft, thin liquids"),
 "dementia_bpsd": (["Vascular dementia with behavioral disturbance", "Atrial fibrillation", "Hypothyroidism"], ["done", "quet", "levo", "warf", "senn"], ["apap"], "Regular, finger foods"),
 "rehab_hip": (["S/p right hip ORIF (fall)", "Osteoarthritis", "Hypertension", "GERD"], ["apix", "amlo", "panto", "vitd", "senn"], ["norco", "apap", "ondan"], "Regular"),
 "rehab_knee": (["S/p left total knee arthroplasty", "Type 2 diabetes mellitus", "Obesity"], ["metf", "asa", "lisi", "gaba"], ["norco", "apap", "mom"], "CCHO"),
 "stroke": (["CVA with left hemiparesis", "Dysphagia", "Hypertension", "Hyperlipidemia"], ["asa", "ator", "meto", "panto"], ["apap"], "Pureed, nectar-thick liquids"),
 "parkinson": (["Parkinson's disease", "Orthostatic hypotension", "BPH"], ["carb", "tams", "senn", "vitd"], ["apap", "mom"], "Regular, high fiber"),
 "general": (["Hypertension", "Hypothyroidism", "Osteoarthritis", "Generalized weakness"], ["amlo", "levo", "vitd", "senn"], ["apap", "mom"], "Regular"),
}
KIND_PROFILES = {
 "ltc": ["htn_dm", "chf", "copd", "general", "stroke", "parkinson", "htn_dm", "general"],
 "rehab": ["rehab_hip", "rehab_knee", "stroke", "chf", "copd", "rehab_hip", "htn_dm"],
 "memory": ["dementia", "dementia_bpsd", "dementia", "parkinson"],
}
LIKES = ["Big band music", "Cincinnati Reds games", "Crossword puzzles", "Gardening talk", "Gospel hymns", "Old westerns", "Bingo", "Knitting", "Bird watching at the window", "Card games", "Baking shows", "Classic country radio", "Family photo albums", "Daily newspaper", "Sitting on the patio", "Pet therapy visits"]
COMFORT = ["A warm blanket and the door left ajar", "Soft music at bedtime", "A cup of decaf coffee and conversation", "Holding a family photo", "A short walk in the hall", "Quiet room, lights low", "Hand massage with lotion"]
FOOD = ["Dislikes fish; loves oatmeal", "Coffee with every meal", "Prefers small portions, seconds if hungry", "Sweet tooth; offer fruit first", "No spicy food", "Likes soup at lunch", "Tea, not coffee"]
APPTS = [("Cardiology follow-up", "Riverbend Heart Clinic (fictional)"), ("Podiatry", "In-house clinic, Tuesday"), ("Ophthalmology", "Lakeside Eye Center (fictional)"), ("Orthopedic follow-up", "Riverbend Orthopedics (fictional)"),
         ("Dental cleaning", "Mobile dentist, activity room"), ("Nephrology", "Riverbend Kidney Care (fictional)"), ("Audiology", "In-house clinic"), ("Wound clinic", "Riverbend Wound Center (fictional)")]
ALLERGY_POOL = ["Penicillin", "Sulfa drugs", "Codeine", "Latex", "Shellfish", "Morphine", "Iodine contrast", "Aspirin"]
CODE = ["Full Code", "DNR-CC", "DNR-CCA", "Full Code", "Full Code", "DNR-CCA"]
FALLRISK = ["Low", "Moderate", "High"]
REL = ["Daughter", "Son", "Spouse", "Niece", "Nephew", "Granddaughter", "Grandson", "Sister", "Brother"]
CFIRST = "Laura Kevin Amanda Brian Stacy Derek Monica Trevor Heather Gregory Nicole Shawn Melissa Curtis Angela".split()

def mk_med(key, idx, prn=False, **over):
    if prn:
        n, g, c, d, r, f = PRN[key]; times = []; freq = f
    else:
        n, g, c, d, r, times, ind = M[key]; f = ind; freq = {1: "Daily", 2: "BID", 3: "TID", 4: "QID"}[len(times)]
    med = {"id": f"m{idx}", "key": key, "name": n, "generic": g, "cls": c, "dose": d, "route": r, "freq": freq,
           "times": times, "prn": prn, "indication": f, "start": "2026-09-01", "expires": "2027-03-01", "status": "active"}
    med.update(over); return med

residents = []
rid_n = 0
used_last = 0
for h in HALLS:
    kind = h["kind"]
    for i, room in enumerate(h["rooms"]):
        bed = "A"
        rid_n += 1
        rid = f"r{rid_n:03d}"
        sex = random.choice("FFFM")
        first = random.choice(FIRST_F if sex == "F" else FIRST_M)
        last = LAST[used_last % len(LAST)]; used_last += 1
        age = random.randint(68, 97)
        dob = f"{2026-age}-{random.randint(1,12):02d}-{random.randint(1,28):02d}"
        prof_key = KIND_PROFILES[kind][i % len(KIND_PROFILES[kind])]
        dx, meds_k, prn_k, diet = PROFILES[prof_key]
        allergies = random.sample(ALLERGY_POOL, k=random.choice([0, 0, 1, 1, 2])) or ["NKDA"]
        meds = [mk_med(k, j + 1) for j, k in enumerate(meds_k)] + [mk_med(k, 50 + j, prn=True) for j, k in enumerate(prn_k)]
        copd = prof_key == "copd"
        base = {
            "sbp": random.randint(118, 142), "dbp": random.randint(64, 84), "hr": random.randint(64, 86),
            "rr": random.randint(15, 19), "temp": round(random.uniform(97.4, 98.6), 1),
            "spo2": random.randint(89, 93) if copd else random.randint(94, 98),
            "bg": random.randint(120, 170) if prof_key in ("htn_dm", "rehab_knee") else None,
            "wt": round(random.uniform(118, 212), 1), "pain": random.choice([0, 0, 1, 2, 3]),
            "loc": "Alert, oriented x3" if "dementia" not in prof_key else "Alert, oriented x1 (baseline confusion)",
        }
        params = {"sbpLo": 90, "sbpHi": 160, "hrLo": 50, "hrHi": 110, "rrHi": 24, "tempHi": 100.4,
                  "spo2Lo": 88 if copd else 92, "bgLo": 70, "bgHi": 300, "wtPct": 5}
        if prof_key == "parkinson": params["sbpLo"] = 95
        # vitals history: 5 readings over last 5 days + today early
        vit = []
        for k in range(6):
            ts = NOW - (5 - k) * 24 * H - random.randint(1, 4) * H
            v = {"ts": ts, "sbp": base["sbp"] + random.randint(-8, 8), "dbp": base["dbp"] + random.randint(-5, 5),
                 "hr": base["hr"] + random.randint(-5, 6), "rr": base["rr"] + random.randint(-1, 1),
                 "temp": round(base["temp"] + random.uniform(-0.3, 0.3), 1), "spo2": min(100, base["spo2"] + random.randint(-1, 1)),
                 "pain": max(0, base["pain"] + random.randint(-1, 1)), "by": NURSE_BY_HALL[h["id"]]}
            if base["bg"]: v["bg"] = base["bg"] + random.randint(-25, 30)
            if k in (0, 5): v["wt"] = round(base["wt"] + random.uniform(-0.8, 0.8), 1)
            vit.append(v)
        phys = PHYS[rid_n % len(PHYS)]
        cfn = random.choice(CFIRST)
        r = {
            "id": rid, "first": first, "last": last, "sex": sex, "dob": dob, "hall": h["id"], "room": str(room), "bed": bed,
            "admit": f"2026-{random.randint(1,10):02d}-{random.randint(1,28):02d}" if kind != "rehab" else f"2026-10-{random.randint(1,30):02d}",
            "payer": "Medicare A (skilled)" if kind == "rehab" else random.choice(["Medicaid", "Private pay", "Medicare Advantage"]),
            "code": random.choice(CODE), "allergies": allergies, "dx": dx, "profile": prof_key,
            "history": "Fictional demonstration history. " + "; ".join(dx[1:]) + ". Prior hospitalization 2025 for " + random.choice(["pneumonia", "UTI", "dehydration", "CHF exacerbation", "fall with injury"]) + ".",
            "physician": {"name": phys[0], "phone": phys[1]}, "pharmacy": PHARM, "diet": diet,
            "mobility": random.choice(["Independent with walker", "Extensive assist x1, wheelchair", "Ambulates with assist x1 and gait belt", "Mechanical lift x2", "Independent"]),
            "fallRisk": random.choice(FALLRISK) if kind != "memory" else random.choice(["Moderate", "High"]),
            "cognition": "BIMS " + (str(random.randint(3, 9)) + "/15 — severe to moderate impairment" if "dementia" in prof_key else str(random.randint(12, 15)) + "/15 — cognitively intact"),
            "behavior": random.choice(["No behaviors noted", "Exit-seeking in late afternoon; redirect with music", "Resists care at times; re-approach in 15 minutes", "Calls out at night; offer toileting and reassurance", "No behaviors noted"]) if "dementia" in prof_key else "No behaviors noted",
            "adl": {"bathing": random.choice(["Assist x1", "Total assist", "Setup only"]), "dressing": random.choice(["Assist x1", "Supervision", "Total assist"]),
                    "toileting": random.choice(["Assist x1", "Incontinent — brief changes q2h", "Independent"]), "eating": random.choice(["Independent", "Setup", "Feed assist"]),
                    "transfers": random.choice(["Assist x1", "Mechanical lift x2", "Stand-by assist"])},
            "contacts": [{"name": f"{cfn} {last}", "rel": random.choice(REL), "phone": f"(513) 555-01{random.randint(10,99)}", "primary": True, "poa": True},
                         {"name": f"{random.choice([c for c in CFIRST if c != cfn])} {random.choice(LAST)}", "rel": random.choice(REL), "phone": f"(513) 555-01{random.randint(10,99)}", "primary": False}],
            "prefs": {"name": first if random.random() < .7 else ("Mr. " if sex == "M" else "Mrs. ") + last,
                      "wake": random.choice(["Early riser, up by 6", "Likes to sleep until 8", "Up around 7"]), "bedtime": random.choice(["In bed by 8", "Night owl, bed after 10", "Bed around 9"]),
                      "bathing": random.choice(["Shower, mornings", "Shower, evenings", "Bed bath", "Tub bath twice a week"]),
                      "likes": random.sample(LIKES, k=3), "comfort": random.choice(COMFORT), "food": random.choice(FOOD)},
            "appointments": [], "therapy": None,
            "carePlan": [
                {"problem": "Risk for falls", "goal": "Free from fall with injury through next review", "interventions": "Bed in low position, call light within reach, non-skid socks, toileting every 2 hours"},
                {"problem": dx[0], "goal": "Condition managed without hospitalization", "interventions": "Medications as ordered, monitor and report changes to provider"},
            ],
            "treatments": [], "orders": [], "labs": [],
            "baseline": base, "params": params, "meds": meds, "vitals": vit,
            "photo": False, "fictional": True,
        }
        if kind == "rehab":
            pt = random.choice(["09:00", "09:30", "10:00", "10:30", "11:00"]); ot = random.choice(["13:00", "13:30", "14:00", "14:30"])
            r["therapy"] = {"disciplines": ["PT", "OT"] + (["ST"] if prof_key == "stroke" else []), "minutes": random.choice([75, 90, 105, 120]),
                            "schedule": [{"d": "PT", "time": pt}, {"d": "OT", "time": ot}] + ([{"d": "ST", "time": "11:30"}] if prof_key == "stroke" else []),
                            "goal": random.choice(["Home with family and a walker", "Home alone with home health", "Assisted living", "Home with spouse"]),
                            "target": f"2026-11-{random.randint(10, 28):02d}", "precautions": "Posterior hip precautions, WBAT" if prof_key == "rehab_hip" else "Fall precautions"}
        elif prof_key in ("stroke", "parkinson") and i % 2 == 0:
            r["therapy"] = {"disciplines": ["PT"], "minutes": 30, "schedule": [{"d": "PT", "time": "10:00"}], "goal": "Maintain current mobility (restorative)", "target": None, "precautions": "Fall precautions"}
        if rid_n % 4 == 0:
            what, where = random.choice(APPTS)
            r["appointments"].append({"id": f"ap{rid_n}", "date": f"2026-11-{random.randint(5, 26):02d}", "time": random.choice(["09:15", "10:30", "13:00", "14:45"]), "what": what, "where": where,
                                      "transport": random.choice(["Facility van", "Family will drive", "Wheelchair transport booked"]), "escort": random.choice(["STNA escort", "Family", "None needed"])})
        residents.append(r)

# ---------- scenario injections (make the census clinically interesting) ----------
# Scenario numbers below are stable "story ids" from the first version of the demo (when halls had 22/25/16/16 beds).
# STORY maps each one onto the same position in the hall of the same kind in today's 4 x 25 layout.
def STORY(n):
    if n <= 22: return n            # Ruby (long-term care)
    if n <= 47: return n + 53       # Diamond (skilled rehab), now hall 400
    if n <= 63: return n - 22       # Emerald (memory care), now hall 200
    return n - 13                   # Sapphire (long-term care), now hall 300
def R(n): return residents[STORY(n) - 1]
def latest(r, **kv):
    v = dict(r["vitals"][-1]); v.update(kv); v["ts"] = NOW - random.randint(30, 90) * 60 * 1000
    r["vitals"] = [x for x in r["vitals"] if x["ts"] < v["ts"]] + [v]

# Emergency: low SpO2 + RR high, hall 100
latest(R(3), spo2=85, rr=30, hr=118, temp=100.9)
# Critical hypoglycemia, hall 100
R(1)["baseline"]["bg"] = R(1)["baseline"]["bg"] or 140; latest(R(1), bg=52, hr=104)
# High BP hall 400
latest(R(66), sbp=192, dbp=104)
# Fever hall 200 (UTI suspicion) + new antibiotic needs verification
latest(R(25), temp=101.6, hr=112)
R(25)["orders"].append({"id": "o1", "text": "UA with C&S; start amoxicillin 500 mg PO TID x 7 days after specimen collected", "by": PHYS[1][0], "ts": NOW - 2 * H, "verified": False})
R(25)["labs"].append({"id": "l1", "test": "Urinalysis with culture & sensitivity", "ordered": NOW - 2 * H, "status": "Pending", "result": None})
# Allergy conflict: penicillin allergy + amoxicillin order (hall 200)
R(28)["allergies"] = ["Penicillin"]; R(28)["meds"].append(mk_med("amox", 30, start="2026-11-03", expires="2026-11-10"))
# Duplicate APAP: hall 200 rehab resident with scheduled acetaminophen + norco PRN already
M["apap_s"] = ("Acetaminophen", "acetaminophen", "Analgesic (APAP)", "650 mg", "PO", ["08:00", "20:00"], "Scheduled pain control")
R(24)["meds"].append(mk_med("apap_s", 31))
# Expired order: hall 100
for m in R(7)["meds"]:
    if m["key"] == "senn": m["expires"] = "2026-11-01"
R(40)["meds"].append(mk_med("cipro", 32, start="2026-10-28", expires="2026-11-02"))
# Weight gain CHF (hall 100, resident 2 is chf)
r2 = R(2); r2["vitals"] = [x for x in r2["vitals"] if x["ts"] < NOW - 25 * 60 * 1000]; r2["vitals"].append({**r2["vitals"][-1], "ts": NOW - 25 * 60 * 1000, "wt": round(r2["baseline"]["wt"] * 1.06, 1)})
# Worsening pain post-op hall 200
latest(R(23), pain=8)
# Low BP Parkinson hall 100 (resident 6 is parkinson)
latest(R(6), sbp=86, dbp=52, hr=96)
# Memory care mental status change
r50 = R(48); latest(r50, temp=100.6, loc="Lethargic, more confused than baseline")
# Tachycardia hall 400
latest(R(71), hr=126)
# Elevated BG hall 400
if not R(65)["baseline"]["bg"]: R(65)["baseline"]["bg"] = 150
latest(R(65), bg=342)

# Treatments
TX = [(5, "Stage 2 pressure injury, sacrum: cleanse with NS, apply hydrocolloid dressing q3 days and PRN", "09:00"),
      (23, "Surgical incision R hip: assess daily, dry dressing change daily", "10:00"),
      (24, "Surgical incision L knee: staples intact, assess daily", "10:00"),
      (12, "Venous ulcer L lower leg: apply medihoney + foam dressing daily", "14:00"),
      (44, "Skin tear R forearm: steri-strips, assess each shift", "15:00"),
      (60, "Diabetic foot ulcer R heel: wound care per wound nurse daily", "13:00"),
      (70, "Moisture barrier cream to perineum each brief change", "08:00"),
      (2, "Daily weight before breakfast — notify provider if gain ≥ 3 lb/day or 5 lb/week", "06:30")]
for n, t, tm in TX:
    R(n)["treatments"].append({"id": f"t{n}", "text": t, "time": tm, "active": True})

for r in residents:
    w("residents", r["id"], r)

# ---------- tasks ----------
tasks = []
tn = 0
def task(rnum, title, typ, due, pri, hall=None, recurring=True, assignee=None):
    global tn; tn += 1
    r = R(rnum)
    t = {"id": f"k{tn:03d}", "rid": r["id"], "hall": r["hall"], "title": title, "type": typ, "due": due,
         "priority": pri, "assignee": assignee or NURSE_BY_HALL[r["hall"]], "recurring": recurring,
         "date": None if recurring else TODAY, "done": {}, "createdBy": "System (care plan)", "createdAt": NOW - 24 * H}
    tasks.append(t); w("tasks", t["id"], t)

for n, t, tm in TX:
    task(n, "Treatment: " + t.split(":")[0], "Treatment", tm, "Routine")
for n in [1, 4, 9, 17, 24, 27, 33, 51, 59, 65, 68]:
    if R(n)["baseline"]["bg"]: task(n, "Blood glucose check (AC)", "Blood glucose", "11:30", "Routine")
for n in [3, 25, 48, 66, 71, 6]:
    task(n, "Vital signs recheck — abnormal reading", "Vital signs", "10:30", "High", recurring=False)
for n in [5, 15, 47, 60, 73]:
    task(n, "Reposition every 2 hours (turning schedule)", "Repositioning", "12:00", "Routine", assignee="Jordan Ellis, STNA" if R(n)["hall"] == "100" else None)
for n in [2, 30]:
    task(n, "Intake & output — shift total", "Intake and output", "14:30", "Routine")
task(23, "Pain reassessment after PRN", "Pain reassessment", "11:15", "High", recurring=False)
task(35, "Post-fall follow-up assessment (72-hour)", "Fall follow-up", "13:00", "High", recurring=False)
task(54, "Post-fall follow-up assessment (72-hour)", "Fall follow-up", "14:00", "High", recurring=False)
task(25, "Call provider re: fever and UA order clarification", "Physician call", "09:30", "Urgent", recurring=False)
task(28, "Clarify amoxicillin order — documented penicillin allergy", "Physician call", "10:00", "Urgent", recurring=False)
task(48, "Family notification: change in condition", "Family notification", "12:30", "High", recurring=False)
task(19, "Complete quarterly MDS nursing assessment", "Documentation", "15:00", "Routine", recurring=False)
task(41, "Admission skin assessment documentation", "Documentation", "14:00", "High", recurring=False)
task(62, "Weekly skin assessment", "Assessment", "13:30", "Routine")

# ---------- task outcomes already recorded this shift (so the nurse review list has something in it) ----------
def find_task(n, title): return next(t for t in tasks if t["rid"] == R(n)["id"] and t["title"].startswith(title))
find_task(5, "Reposition")["done"][TODAY] = {"status": "Declined", "reason": "Resident declined", "by": "Jordan Ellis, STNA", "ts": NOW - int(1.5 * H), "doc": "Declined turning at 9:30, said her hip is sore. Re-offered once."}
find_task(15, "Reposition")["done"][TODAY] = {"status": "Unable to complete", "reason": "Resident at therapy or an appointment", "by": "Jordan Ellis, STNA", "ts": NOW - 1 * H, "doc": ""}
find_task(2, "Intake")["started"] = {TODAY: {"by": "Jordan Ellis, STNA", "ts": NOW - 2 * H}}
find_task(62, "Weekly skin")["escalated"] = {TODAY: {"by": "Ruth Kimani, STNA", "ts": NOW - 40 * 60000, "reason": "New red area on the left heel seen during morning care"}}
find_task(19, "Complete quarterly")["defer"] = {TODAY: {"by": "Grace Lindqvist, RN", "ts": NOW - 3 * H, "to": "16:30", "from": "15:00", "reason": "Resident out at an appointment until 4"}}

# ---------- events (recent clinical history) ----------
ev = []
en = 0
def event(typ, rnum, ts, data, by=None):
    global en; en += 1
    r = R(rnum) if rnum else None
    e = {"id": f"seed{en:03d}", "type": typ, "rid": r["id"] if r else None, "hall": r["hall"] if r else None, "ts": ts,
         "by": by or (LICENSED_BY_HALL[r["hall"]] if r else "System"), "data": data, "seed": True}
    w("events", e["id"], e); ev.append(e)

event("incident", 35, NOW - 30 * H, {"kind": "Fall", "title": "Unwitnessed fall in room", "findings": "Found sitting on floor beside bed. No visible injury. Denies hitting head. ROM within baseline.", "vitals": "BP 138/80, HR 82, RR 18, T 97.9, SpO2 96%", "interventions": "Assisted to bed with 2-person assist. Neuro checks initiated. Bed lowered, fall mat placed.", "notified": {"provider": True, "family": True, "don": True}, "followup": "Neuro checks per protocol x 72 h; therapy screen", "outcome": "Resting comfortably, no injury identified", "severity": "attention"})
event("incident", 54, NOW - 20 * H, {"kind": "Fall", "title": "Witnessed fall during transfer", "findings": "Lowered to floor by CNA during pivot transfer. Small abrasion L knee 1 cm.", "vitals": "BP 128/76, HR 88, RR 18, T 98.1, SpO2 95%", "interventions": "First aid to abrasion, transfer method reviewed, therapy referral.", "notified": {"provider": True, "family": False, "don": True}, "followup": "Skin check each shift; family to be notified", "outcome": "Stable", "severity": "attention"})
event("incident", 54, NOW - 9 * 24 * H, {"kind": "Fall", "title": "Found on floor in bathroom", "findings": "No injury.", "vitals": "WNL", "interventions": "Toileting plan updated.", "notified": {"provider": True, "family": True, "don": True}, "followup": "Toileting q2h", "outcome": "No injury", "severity": "attention"})
event("incident", 48, NOW - 3 * H, {"kind": "Altered mental status", "title": "Increased confusion and lethargy", "findings": "More lethargic than baseline, low-grade temp 100.6°F, decreased oral intake this morning.", "vitals": "BP 132/78, HR 94, RR 20, T 100.6, SpO2 94%", "interventions": "Encouraged fluids, HOB elevated, increased observation.", "notified": {"provider": False, "family": False, "don": True}, "followup": "Recheck vitals in 1 hour; notify provider", "outcome": "Pending", "severity": "urgent"})
event("notify", 48, NOW - 3 * H + 600000, {"to": "Provider", "name": R(48)["physician"]["name"], "reason": "Change in mental status with low-grade temp", "status": "pending", "sbar": "S: Increased confusion and lethargy. B: Dementia with baseline confusion. A: T 100.6, HR 94. R: Request evaluation and orders."})
event("notify", 25, NOW - 2 * H - 1800000, {"to": "Provider", "name": R(25)["physician"]["name"], "reason": "Fever 101.6°F, tachycardia", "status": "acknowledged", "response": "UA C&S ordered; start amoxicillin after specimen.", "sbar": ""})
event("notify", 66, NOW - 1 * H, {"to": "Provider", "name": R(66)["physician"]["name"], "reason": "BP 192/104, asymptomatic", "status": "pending", "sbar": ""})
event("notify", 54, NOW - 19 * H, {"to": "Family", "name": R(54)["contacts"][0]["name"], "reason": "Witnessed fall with minor abrasion", "status": "pending", "sbar": ""})
event("note", 3, NOW - 2 * H, {"kind": "Change in condition", "text": "Resident noted with increased work of breathing. SpO2 85% on room air, RR 30. Resident placed in high Fowler's position. Provider notification in progress.", "ai": False})
event("note", 23, NOW - 90 * 60000, {"kind": "PRN effectiveness", "text": "Resident reported pain 8/10 to right hip at incision site. PRN hydrocodone-APAP administered as ordered. Reassessment due.", "ai": False})
event("note", 12, NOW - 26 * H, {"kind": "Wound documentation", "text": "Venous ulcer left lower leg measures 3.1 x 2.0 x 0.2 cm. Wound bed 80% granulation, scant serous drainage. Dressing applied per order.", "ai": False})
event("handoff", None, NOW - 8 * H, {"scope": "all", "shift": "Night → Day", "text": f"Night shift: quiet overall. Rm {R(35)['room']} fall follow-up continuing. Rm {R(25)['room']} to watch for fever. One return from hospital on Diamond.", "ack": {"by": "Grace Lindqvist, RN", "ts": NOW - 7.5 * H}}, by="Night Supervisor (fictional)")

# ---------- returns from hospital (readmission follow-through) ----------
def N(n): return residents[n - 1]   # by today's resident number (1-25 Ruby, 26-50 Emerald, 51-75 Sapphire, 76-100 Diamond)
def task_n(n, title, typ, due, pri, recurring=True):
    global tn; tn += 1
    r = N(n)
    t = {"id": f"k{tn:03d}", "rid": r["id"], "hall": r["hall"], "title": title, "type": typ, "due": due, "priority": pri, "assignee": LICENSED_BY_HALL[r["hall"]],
         "recurring": recurring, "date": None if recurring else TODAY, "done": {}, "createdBy": "System (care plan)", "createdAt": NOW - 24 * H}
    tasks.append(t); w("tasks", t["id"], t)
for n, days, reason, changes, note in [
    (79, 1, "CHF exacerbation", "furosemide increased to 40 mg daily; daily weights; BMP in 3 days", "Returned from hospital by stretcher at 14:10. Alert, lungs with fine crackles at bases, 1+ ankle edema. Skin intact. Discharge orders reviewed; medication reconciliation started."),
    (14, 3, "Pneumonia", "completed IV antibiotics; continue incentive spirometer; chest X-ray in 2 weeks", "Returned from hospital. Afebrile, SpO2 94% on room air, cough improving. Family updated."),
    (61, 2, "Fall with wrist fracture", "left wrist splint, non-weight-bearing left hand; orthopedic follow-up in 1 week", "Returned from hospital with left wrist splint in place. CMS intact, pain 3/10. Fall care plan reviewed with resident and family."),
]:
    r = N(n)
    r["hospital"] = {"returned": NOW - days * 24 * H, "from": "Riverbend General Hospital (fictional)", "reason": reason, "changes": changes, "followUp": "Provider visit within 7 days; medication reconciliation on return"}
    r["orders"].append({"id": f"oh{n}", "text": "Hospital discharge orders: " + changes, "by": r["physician"]["name"], "ts": NOW - days * 24 * H + H, "verified": days > 1, **({"verifiedBy": LICENSED_BY_HALL[r["hall"]]} if days > 1 else {})})
    w("residents", r["id"], r)
    en += 1
    e = {"id": f"seed{en:03d}", "type": "note", "rid": r["id"], "hall": r["hall"], "ts": NOW - days * 24 * H + 2 * H, "by": LICENSED_BY_HALL[r["hall"]], "data": {"kind": "Readmission note", "text": note, "ai": False}, "seed": True}
    w("events", e["id"], e); ev.append(e)
task_n(79, "Medication reconciliation — return from hospital", "Documentation", "13:00", "High", recurring=False)
task_n(79, "Daily weight — report gain of 3 lb or more", "Assessment", "06:30", "Routine")
task_n(61, "Neurovascular check, left hand (splint)", "Assessment", "12:00", "High", recurring=False)

# prn admin seeded for R(23) so PRN effectiveness is pending
w("mar", f"{TODAY}_{R(23)['id']}_m50_prn{NOW - 90*60000}", {"rid": R(23)["id"], "hall": R(23)["hall"], "medId": "m50", "med": "Hydrocodone-APAP 5/325 1 tab PO", "date": TODAY, "slot": "PRN", "status": "Administered", "prn": True, "reason": "Pain 8/10 R hip", "pain": 8, "ts": NOW - 90 * 60000, "by": NURSE_BY_HALL["200"], "effect": None})
# morning passes: 06:00 documented everywhere (one dose held, one refused for realism);
# 08:00 documented on Emerald and Sapphire; Ruby/Diamond 08:00 still open for the live demo
NIGHT = "Night nurse (fictional)"
for r in residents:
    for m in r["meds"]:
        for slot, ts, by, ok in (("06:00", NOW - 5 * H, NIGHT, True), ("08:00", NOW - int(2.5 * H), NURSE_BY_HALL.get(r["hall"], NIGHT), r["hall"] in ("200", "300"))):
            if slot not in m["times"] or not ok: continue
            did = f"{TODAY}_{r['id']}_{m['id']}_{slot.replace(':', '')}"
            st, extra = "Administered", {}
            if r["id"] == R(31)["id"] and slot == "06:00": st, extra = "Held", {"reason": "Resident asleep; re-approach after breakfast"}
            if r["id"] == R(58)["id"] and slot == "08:00": st, extra = "Refused", {"reason": "Resident declined; educated on purpose, physician to be notified if repeated"}
            w("mar", did, {"rid": r["id"], "hall": r["hall"], "medId": m["id"], "med": f"{m['name']} {m['dose']} {m['route']}", "date": TODAY, "slot": slot, "status": st, "prn": False, "ts": ts, "by": by, **extra})

# ---------- write: one JSON object, embedded in the app source ----------
assert len(residents) == 100 and all(sum(1 for r in residents if r["hall"] == h["id"]) == 25 for h in HALLS)
assert len({(r["first"], r["last"]) for r in residents}) == 100 and len({r["hall"] + r["room"] + r["bed"] for r in residents}) == 100
assert all(r["fictional"] for r in residents)
seed = {"__now": NOW, "__day": TODAY, **{c: DOCS.get(c, {}) for c in ["config", "staff", "residents", "tasks", "events", "mar"]}}
blob = json.dumps(seed, separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/")
src_path = os.path.join(ROOT, "legacy", "app.source.html")
src = open(src_path, encoding="utf-8").read()
pat = re.compile(r'(<script type="application/json" id="demo-seed">)(.*?)(</script>)', re.S)
assert len(pat.findall(src)) == 1
open(src_path, "w", encoding="utf-8").write(pat.sub(lambda m: m.group(1) + blob + m.group(3), src))
print("residents", len(residents), "| tasks", len(tasks), "| events", len(ev), "| mar", len(DOCS["mar"]), "| staff", len(DOCS["staff"]), "| bytes", len(blob))
print("by hall", {h["name"]: sum(1 for r in residents if r["hall"] == h["id"]) for h in HALLS})
for label, n in [("emergency SpO2", 3), ("fever/UTI", 25), ("allergy conflict", 28), ("post-op pain", 23), ("memory care change", 48), ("high BP", 66)]:
    r = R(n); print(f"  {label}: {r['first']} {r['last']} rm {r['room']} hall {r['hall']} [{r['profile']}]")
